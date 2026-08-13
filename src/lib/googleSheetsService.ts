import { getAccessToken, isGoogleConnected, googleSignIn } from './googleAuth';
import { User, Ujian, Soal, RiwayatPercobaan, Materi, Kelas, KategoriUjian, ProgramUnggulan } from '../types';
import { INITIAL_USERS, INITIAL_KELAS, INITIAL_KATEGORI, INITIAL_PROGRAM_UNGGULAN } from './initialData';

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  iconLink?: string;
  size?: string;
}

export interface SheetMetadata {
  id: string;
  title: string;
  sheets: {
    sheetId: number;
    title: string;
    rowCount?: number;
    columnCount?: number;
  }[];
  spreadsheetUrl: string;
}

/**
 * Ensure valid access token is available or prompt user to connect
 */
export const ensureGoogleToken = async (): Promise<string> => {
  const token = await getAccessToken();
  if (token) return token;

  const result = await googleSignIn();
  if (!result || !result.accessToken) {
    throw new Error('Gagal menghubungkan akun Google. Akses token tidak tersedia.');
  }
  return result.accessToken;
};

/**
 * List Google Spreadsheet files from user's Google Drive
 */
export const listSpreadsheets = async (): Promise<GoogleDriveFile[]> => {
  const token = await ensureGoogleToken();
  const q = encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
  const fields = encodeURIComponent('files(id, name, mimeType, modifiedTime, webViewLink, iconLink)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&pageSize=50&fields=${fields}`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gagal mengambil daftar file Google Drive (${response.status})`);
  }

  const data = await response.json();
  return data.files || [];
};

/**
 * Fetch spreadsheet metadata and list of sheet tabs
 */
export const getSpreadsheetMetadata = async (spreadsheetId: string): Promise<SheetMetadata> => {
  const token = await ensureGoogleToken();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,properties.title,spreadsheetUrl,sheets.properties(sheetId,title,gridProperties)`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gagal memuat detail Google Sheets (${response.status})`);
  }

  const data = await response.json();
  return {
    id: data.spreadsheetId,
    title: data.properties?.title || 'Spreadsheet Tanpa Judul',
    spreadsheetUrl: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheets: (data.sheets || []).map((s: any) => ({
      sheetId: s.properties?.sheetId || 0,
      title: s.properties?.title || 'Sheet1',
      rowCount: s.properties?.gridProperties?.rowCount,
      columnCount: s.properties?.gridProperties?.columnCount,
    })),
  };
};

/**
 * Read values from a specific range in a Google Sheet
 */
export const readSheetValues = async (spreadsheetId: string, range: string): Promise<any[][]> => {
  const token = await ensureGoogleToken();
  const encodedRange = encodeURIComponent(range);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodedRange}`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gagal membaca sel Google Sheets (${response.status})`);
  }

  const data = await response.json();
  return data.values || [];
};

/**
 * Create a brand new Google Spreadsheet in the user's Google Drive with custom sheets and values
 */
export const createSpreadsheetWithData = async (
  title: string,
  sheets: { title: string; rows: any[][] }[]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> => {
  const token = await ensureGoogleToken();

  // 1. Create spreadsheet structure
  const createPayload = {
    properties: {
      title,
    },
    sheets: sheets.map((s) => ({
      properties: {
        title: s.title,
        gridProperties: {
          rowCount: Math.max(s.rows.length + 20, 50),
          columnCount: Math.max(s.rows[0]?.length || 10, 15),
          frozenRowCount: 1,
        },
      },
    })),
  };

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(createPayload),
  });

  if (!createRes.ok) {
    const errorData = await createRes.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gagal membuat Google Spreadsheet baru (${createRes.status})`);
  }

  const created = await createRes.json();
  const spreadsheetId = created.spreadsheetId;
  const spreadsheetUrl = created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  // 2. Populate values for each sheet
  const valueData = sheets.map((s) => ({
    range: `'${s.title}'!A1`,
    values: s.rows,
  }));

  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: valueData,
      }),
    }
  );

  if (!updateRes.ok) {
    console.warn('Batch update values warning:', await updateRes.text());
  }

  return { spreadsheetId, spreadsheetUrl };
};

/**
 * Append rows to an existing spreadsheet
 */
export const appendSheetRows = async (
  spreadsheetId: string,
  sheetName: string,
  rows: any[][]
): Promise<void> => {
  const token = await ensureGoogleToken();
  const range = encodeURIComponent(`'${sheetName}'!A1`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: rows }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gagal menambahkan baris ke Google Sheets (${response.status})`);
  }
};

/* =========================================================================
   SPECIALIZED EXPORT ENGINES FOR CBT SYSTEM
   ========================================================================= */

/**
 * Export Siswa database to Google Sheets
 */
export const exportSiswaToGoogleSheets = async (
  students: User[],
  customTitle?: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; count: number }> => {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const title = customTitle || `CBT - Data Siswa (${dateStr})`;

  const headers = [
    'No',
    'NIS / NIP',
    'Nama Lengkap Siswa',
    'Kelas',
    'Email Siswa',
    'Status Akses',
    'Total Ujian',
    'Rata-rata Nilai',
    'Jumlah Tuntas',
    'Jumlah Remedial',
    'Tanggal Terdaftar',
  ];

  const rows = [
    headers,
    ...students.map((s, idx) => [
      idx + 1,
      s.nis_nip || '',
      s.nama || '',
      s.kelas || 'Umum',
      s.email || '',
      s.status_akses === 'pending' ? 'Pending' : 'Aktif',
      s.total_ujian_diikuti || 0,
      s.rata_rata_nilai !== undefined ? s.rata_rata_nilai : '-',
      s.jumlah_tuntas || 0,
      s.jumlah_remedial || 0,
      s.created_at ? new Date(s.created_at).toLocaleString('id-ID') : '-',
    ]),
  ];

  const result = await createSpreadsheetWithData(title, [
    { title: 'Daftar Siswa', rows },
  ]);

  return { ...result, count: students.length };
};

/**
 * Export Exam Results / Nilai Ujian to Google Sheets
 */
export const exportHasilUjianToGoogleSheets = async (
  ujianJudul: string,
  kkm: number,
  results: RiwayatPercobaan[],
  customTitle?: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; count: number }> => {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const title = customTitle || `CBT - Nilai ${ujianJudul} (${dateStr})`;

  // Summary Sheet
  const headersSummary = [
    'No',
    'NIS Siswa',
    'Nama Siswa',
    'Kelas',
    'Skor Objektif',
    'Skor Essai',
    'Total Nilai',
    'KKM',
    'Status Kelulusan',
    'Predikat',
    'Percobaan Ke',
    'Waktu Selesai',
    'Durasi (Menit)',
    'Koreksi Essai',
  ];

  const rowsSummary = [
    headersSummary,
    ...results.map((r, idx) => {
      const isTuntas = r.total_skor >= (kkm || 75);
      const predikat =
        r.total_skor >= 90 ? 'A' : r.total_skor >= 80 ? 'B' : r.total_skor >= 70 ? 'C' : 'D';
      const durasiMenit = Math.round(r.durasi_detik / 60);

      return [
        idx + 1,
        r.siswa_nis || '',
        r.siswa_nama || '',
        r.siswa_kelas || '',
        r.skor_objektif || 0,
        r.skor_essai || 0,
        r.total_skor || 0,
        kkm || 75,
        isTuntas ? 'TUNTAS' : 'REMEDIAL',
        predikat,
        r.percobaan_ke || 1,
        r.waktu_selesai ? new Date(r.waktu_selesai).toLocaleString('id-ID') : '-',
        durasiMenit,
        r.status_essai === 'dikoreksi'
          ? 'Selesai Dikoreksi'
          : r.status_essai === 'menunggu'
          ? 'Menunggu Koreksi'
          : 'Tanpa Essai',
      ];
    }),
  ];

  // Statistical Overview Sheet
  const totalPeserta = results.length;
  const tuntasCount = results.filter((r) => r.total_skor >= (kkm || 75)).length;
  const remedialCount = totalPeserta - tuntasCount;
  const avgScore = totalPeserta > 0
    ? (results.reduce((acc, curr) => acc + (curr.total_skor || 0), 0) / totalPeserta).toFixed(1)
    : 0;
  const highestScore = totalPeserta > 0
    ? Math.max(...results.map((r) => r.total_skor || 0))
    : 0;
  const lowestScore = totalPeserta > 0
    ? Math.min(...results.map((r) => r.total_skor || 0))
    : 0;

  const statsRows = [
    ['METRIK ANALISIS HASIL UJIAN', 'NILAI'],
    ['Judul Ujian', ujianJudul],
    ['Standar KKM', kkm || 75],
    ['Total Peserta Mengerjakan', totalPeserta],
    ['Jumlah Siswa Tuntas', tuntasCount],
    ['Jumlah Siswa Remedial', remedialCount],
    ['Persentase Ketuntasan', totalPeserta > 0 ? `${((tuntasCount / totalPeserta) * 100).toFixed(1)}%` : '0%'],
    ['Nilai Rata-rata Kelas', avgScore],
    ['Nilai Tertinggi', highestScore],
    ['Nilai Terendah', lowestScore],
    ['Waktu Ekspor', new Date().toLocaleString('id-ID')],
  ];

  const result = await createSpreadsheetWithData(title, [
    { title: 'Rekap Nilai Siswa', rows: rowsSummary },
    { title: 'Statistik & Ketuntasan', rows: statsRows },
  ]);

  return { ...result, count: results.length };
};

/**
 * Export Bank Soal / Exam Questions to Google Sheets
 */
export const exportBankSoalToGoogleSheets = async (
  ujian: Ujian,
  customTitle?: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; count: number }> => {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const title = customTitle || `CBT - Bank Soal ${ujian.judul} (${dateStr})`;

  const headers = [
    'No Soal',
    'Tipe Soal',
    'Bobot Poin',
    'Teks Pertanyaan / Soal',
    'Kunci Jawaban',
    'Pilihan A',
    'Pilihan B',
    'Pilihan C',
    'Pilihan D',
    'Pilihan E',
    'Pernyataan Benar-Salah (Khusus Tipe B/S)',
    'Rubrik / Pedoman Essai',
    'Pembahasan Soal',
  ];

  const rows = [
    headers,
    ...(ujian.list_soal || []).map((s) => {
      let kunciFormatted = '';
      if (typeof s.kunci_jawaban === 'string') {
        kunciFormatted = s.kunci_jawaban;
      } else if (Array.isArray(s.kunci_jawaban)) {
        kunciFormatted = s.kunci_jawaban.join(', ');
      } else if (typeof s.kunci_jawaban === 'object' && s.kunci_jawaban !== null) {
        kunciFormatted = JSON.stringify(s.kunci_jawaban);
      }

      let bsFormatted = '';
      if (Array.isArray(s.pernyataan_bs) && s.pernyataan_bs.length > 0) {
        bsFormatted = s.pernyataan_bs
          .map((item, idx) => `[${idx + 1}] (${item.kunci}) ${item.teks}`)
          .join('\n');
      }

      const opsi = s.opsi_teks_detail || {};

      return [
        s.nomor_soal,
        s.tipe_soal === 'pg_standard'
          ? 'Pilihan Ganda'
          : s.tipe_soal === 'benar_salah'
          ? 'Benar / Salah'
          : s.tipe_soal === 'mc_kompleks'
          ? 'Pilihan Ganda Kompleks'
          : 'Essai / Uraian',
        s.bobot_nilai || 1,
        s.teks_soal || '',
        kunciFormatted,
        opsi['A'] || '',
        opsi['B'] || '',
        opsi['C'] || '',
        opsi['D'] || '',
        opsi['E'] || '',
        bsFormatted,
        s.rubrik_essai || '',
        s.pembahasan || '',
      ];
    }),
  ];

  const metaRows = [
    ['INFORMASI UJIAN', 'KETERANGAN'],
    ['Judul Ujian', ujian.judul],
    ['Mata Pelajaran', ujian.mata_pelajaran],
    ['Kelas Target', ujian.kelas_target],
    ['Durasi (Menit)', ujian.durasi_menit],
    ['Standar KKM', ujian.kkm || 75],
    ['Total Soal', ujian.total_soal],
    ['Token Akses', ujian.token || '-'],
    ['Status Ujian', ujian.status],
    ['Dibuat Oleh', ujian.author_nama || 'Guru'],
  ];

  const result = await createSpreadsheetWithData(title, [
    { title: 'Daftar Butir Soal', rows },
    { title: 'Informasi Ujian', rows: metaRows },
  ]);

  return { ...result, count: (ujian.list_soal || []).length };
};

/**
 * Export Materi Pembelajaran to Google Sheets
 */
export const exportMateriToGoogleSheets = async (
  materis: Materi[],
  customTitle?: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; count: number }> => {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const title = customTitle || `CBT - Materi Pembelajaran (${dateStr})`;

  const headers = [
    'No',
    'Judul Materi',
    'Mata Pelajaran',
    'Kelas Target',
    'Tipe Dokumen',
    'Tautan URL Materi',
    'Deskripsi Singkat',
    'Pengunggah / Guru',
    'Tanggal Unggah',
  ];

  const rows = [
    headers,
    ...materis.map((m, idx) => [
      idx + 1,
      m.judul || '',
      m.mata_pelajaran || '',
      m.kelas_target || 'Semua Kelas',
      m.tipe_materi.toUpperCase(),
      m.link_url || '',
      m.deskripsi || '',
      m.author_nama || 'Admin / Guru',
      m.created_at ? new Date(m.created_at).toLocaleString('id-ID') : '-',
    ]),
  ];

  const result = await createSpreadsheetWithData(title, [
    { title: 'Daftar Materi', rows },
  ]);

  return { ...result, count: materis.length };
};

/* =========================================================================
   PARSERS & IMPORTERS FROM GOOGLE SHEETS
   ========================================================================= */

/**
 * Parse raw 2D array from Google Sheets into Siswa objects
 */
export const parseSiswaFromSheetValues = (values: any[][]): {
  success: boolean;
  validStudents: Partial<User>[];
  errors: string[];
} => {
  if (!values || values.length < 2) {
    return {
      success: false,
      validStudents: [],
      errors: ['Data Google Sheet kosong atau tidak memiliki baris data (hanya header).'],
    };
  }

  // Detect header row index
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(values.length, 5); i++) {
    const rowStr = values[i].map((c) => String(c).toLowerCase()).join(' ');
    if (rowStr.includes('nis') || rowStr.includes('nama') || rowStr.includes('kelas')) {
      headerRowIdx = i;
      break;
    }
  }

  const headers = values[headerRowIdx].map((h) => String(h).trim().toLowerCase());
  const nisIdx = headers.findIndex((h) => h.includes('nis') || h.includes('nip') || h.includes('nomor'));
  const namaIdx = headers.findIndex((h) => h.includes('nama') || h.includes('student'));
  const kelasIdx = headers.findIndex((h) => h.includes('kelas') || h.includes('class') || h.includes('tingkat'));
  const emailIdx = headers.findIndex((h) => h.includes('email') || h.includes('surel'));
  const statusIdx = headers.findIndex((h) => h.includes('status') || h.includes('akses'));
  const passIdx = headers.findIndex((h) => h.includes('password') || h.includes('sandi'));

  if (nisIdx === -1 && namaIdx === -1) {
    return {
      success: false,
      validStudents: [],
      errors: ['Kolom "NIS" atau "Nama Siswa" tidak ditemukan pada baris header Google Sheet.'],
    };
  }

  const validStudents: Partial<User>[] = [];
  const errors: string[] = [];

  for (let i = headerRowIdx + 1; i < values.length; i++) {
    const row = values[i];
    if (!row || row.length === 0 || row.every((c) => !c || String(c).trim() === '')) {
      continue;
    }

    const nis = nisIdx !== -1 ? String(row[nisIdx] || '').trim() : '';
    const nama = namaIdx !== -1 ? String(row[namaIdx] || '').trim() : '';
    const kelas = kelasIdx !== -1 ? String(row[kelasIdx] || '').trim() : 'Umum';
    const email = emailIdx !== -1 ? String(row[emailIdx] || '').trim() : '';
    const rawStatus = statusIdx !== -1 ? String(row[statusIdx] || '').trim().toLowerCase() : 'aktif';
    const password = passIdx !== -1 ? String(row[passIdx] || '').trim() : 'siswa123';

    if (!nis && !nama) {
      continue;
    }

    if (!nama) {
      errors.push(`Baris ${i + 1}: Nama siswa kosong untuk NIS ${nis}`);
      continue;
    }

    const status_akses = rawStatus.includes('pending') || rawStatus.includes('non') ? 'pending' : 'aktif';

    validStudents.push({
      nis_nip: nis || `NIS-${Date.now().toString().slice(-6)}`,
      nama,
      kelas: kelas || 'Umum',
      email: email || `${nis || 'siswa'}@sekolah.sch.id`,
      password: password || 'siswa123',
      role: 'siswa',
      status_akses,
    });
  }

  return {
    success: validStudents.length > 0,
    validStudents,
    errors,
  };
};

/**
 * Parse raw 2D array from Google Sheets into Soal objects
 */
export const parseSoalFromSheetValues = (
  values: any[][],
  ujianId: string
): {
  success: boolean;
  validSoals: Soal[];
  errors: string[];
} => {
  if (!values || values.length < 2) {
    return {
      success: false,
      validSoals: [],
      errors: ['Data Google Sheet kosong atau tidak memiliki butir soal.'],
    };
  }

  // Find header row
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(values.length, 5); i++) {
    const rowStr = values[i].map((c) => String(c).toLowerCase()).join(' ');
    if (rowStr.includes('soal') || rowStr.includes('pertanyaan') || rowStr.includes('kunci')) {
      headerRowIdx = i;
      break;
    }
  }

  const headers = values[headerRowIdx].map((h) => String(h).trim().toLowerCase());
  const noIdx = headers.findIndex((h) => h.includes('no') || h.includes('nomor'));
  const tipeIdx = headers.findIndex((h) => h.includes('tipe') || h.includes('jenis'));
  const teksIdx = headers.findIndex((h) => h.includes('soal') || h.includes('teks') || h.includes('pertanyaan'));
  const kunciIdx = headers.findIndex((h) => h.includes('kunci') || h.includes('jawaban') || h.includes('key'));
  const bobotIdx = headers.findIndex((h) => h.includes('bobot') || h.includes('poin') || h.includes('skor'));
  const opsiAIdx = headers.findIndex((h) => h === 'a' || h.includes('pilihan a') || h.includes('opsi a'));
  const opsiBIdx = headers.findIndex((h) => h === 'b' || h.includes('pilihan b') || h.includes('opsi b'));
  const opsiCIdx = headers.findIndex((h) => h === 'c' || h.includes('pilihan c') || h.includes('opsi c'));
  const opsiDIdx = headers.findIndex((h) => h === 'd' || h.includes('pilihan d') || h.includes('opsi d'));
  const opsiEIdx = headers.findIndex((h) => h === 'e' || h.includes('pilihan e') || h.includes('opsi e'));
  const rubrikIdx = headers.findIndex((h) => h.includes('rubrik') || h.includes('pedoman'));
  const pembahasanIdx = headers.findIndex((h) => h.includes('bahas') || h.includes('penjelasan'));

  const validSoals: Soal[] = [];
  const errors: string[] = [];

  for (let i = headerRowIdx + 1; i < values.length; i++) {
    const row = values[i];
    if (!row || row.length === 0 || row.every((c) => !c || String(c).trim() === '')) {
      continue;
    }

    const nomorSoal = noIdx !== -1 && Number(row[noIdx]) > 0 ? Number(row[noIdx]) : validSoals.length + 1;
    const rawTipe = tipeIdx !== -1 ? String(row[tipeIdx] || '').toLowerCase() : 'pg';
    const teksSoal = teksIdx !== -1 ? String(row[teksIdx] || '').trim() : '';
    const rawKunci = kunciIdx !== -1 ? String(row[kunciIdx] || '').trim() : '';
    const bobot = bobotIdx !== -1 && Number(row[bobotIdx]) > 0 ? Number(row[bobotIdx]) : 1;
    const rubrik = rubrikIdx !== -1 ? String(row[rubrikIdx] || '').trim() : '';
    const pembahasan = pembahasanIdx !== -1 ? String(row[pembahasanIdx] || '').trim() : '';

    let tipe_soal: 'pg_standard' | 'benar_salah' | 'mc_kompleks' | 'essai' = 'pg_standard';
    if (rawTipe.includes('essai') || rawTipe.includes('uraian')) {
      tipe_soal = 'essai';
    } else if (rawTipe.includes('benar') || rawTipe.includes('b/s') || rawTipe.includes('bs')) {
      tipe_soal = 'benar_salah';
    } else if (rawTipe.includes('kompleks') || rawTipe.includes('mc')) {
      tipe_soal = 'mc_kompleks';
    }

    const opsiDetail: Record<string, string> = {};
    if (opsiAIdx !== -1 && row[opsiAIdx]) opsiDetail['A'] = String(row[opsiAIdx]).trim();
    if (opsiBIdx !== -1 && row[opsiBIdx]) opsiDetail['B'] = String(row[opsiBIdx]).trim();
    if (opsiCIdx !== -1 && row[opsiCIdx]) opsiDetail['C'] = String(row[opsiCIdx]).trim();
    if (opsiDIdx !== -1 && row[opsiDIdx]) opsiDetail['D'] = String(row[opsiDIdx]).trim();
    if (opsiEIdx !== -1 && row[opsiEIdx]) opsiDetail['E'] = String(row[opsiEIdx]).trim();

    let kunci_jawaban: string | string[] = rawKunci.toUpperCase();
    if (tipe_soal === 'mc_kompleks') {
      kunci_jawaban = rawKunci
        .split(/[,;\s]+/)
        .map((k) => k.trim().toUpperCase())
        .filter((k) => k.length > 0);
    }

    validSoals.push({
      id: `soal-${ujianId}-${nomorSoal}-${Date.now().toString().slice(-4)}`,
      ujian_id: ujianId,
      nomor_soal: nomorSoal,
      tipe_soal,
      teks_soal: teksSoal || `Pertanyaan nomor ${nomorSoal}`,
      bobot_nilai: bobot,
      opsi_jawaban: ['A', 'B', 'C', 'D', 'E'],
      opsi_teks_detail: Object.keys(opsiDetail).length > 0 ? opsiDetail : undefined,
      kunci_jawaban: kunci_jawaban || 'A',
      rubrik_essai: rubrik || undefined,
      pembahasan: pembahasan || undefined,
    });
  }

  return {
    success: validSoals.length > 0,
    validSoals,
    errors,
  };
};

/* =========================================================================
   MASTER CBT DATABASE SYSTEM (BIDIRECTIONAL RELATIONAL GOOGLE SHEETS)
   ========================================================================= */

export const MASTER_SHEET_STORAGE_KEY = 'cbt_master_sheets_id';
export const MASTER_SHEET_URL_KEY = 'cbt_master_sheets_url';

export const getMasterSheetId = (): string | null => {
  return localStorage.getItem(MASTER_SHEET_STORAGE_KEY);
};

export const setMasterSheetId = (id: string, url?: string): void => {
  localStorage.setItem(MASTER_SHEET_STORAGE_KEY, id);
  if (url) localStorage.setItem(MASTER_SHEET_URL_KEY, url);
};

/**
 * Creates a fully relational Master CBT Database spreadsheet containing all 12 distinct tables:
 * DB_SISWA, DB_GURU, DB_ADMIN, DB_UJIAN, DB_BANK_SOAL, DB_HASIL_UJIAN, DB_MATERI, DB_KELAS, DB_KATEGORI_UJIAN, DB_PROGRAM_UNGGULAN, DB_MARKETPLACE, and CONFIG_SISTEM.
 * Each table contains row 1 headers with mandatory ID_Unik and Timestamp_Waktu.
 */
export const createCompleteMasterCBTDatabase = async (params: {
  students?: User[];
  ujians?: Ujian[];
  riwayats?: RiwayatPercobaan[];
  materis?: Materi[];
  kelasList?: Kelas[];
  kategoriList?: KategoriUjian[];
  programList?: ProgramUnggulan[];
  customTitle?: string;
}): Promise<{ spreadsheetId: string; spreadsheetUrl: string; summary: Record<string, number> }> => {
  const allUsers = INITIAL_USERS;
  const rawStudents = params.students || allUsers.filter((u) => u.role === 'siswa');
  const rawGurus = allUsers.filter((u) => u.role === 'guru');
  const rawAdmins = allUsers.filter((u) => u.role === 'admin');

  const ujians = params.ujians || [];
  const riwayats = params.riwayats || [];
  const materis = params.materis || [];
  const kelasList = params.kelasList || INITIAL_KELAS;
  const kategoriList = params.kategoriList || INITIAL_KATEGORI;
  const programList = params.programList || INITIAL_PROGRAM_UNGGULAN;

  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const title = params.customTitle || `CBT Pro - Database Utama (${dateStr})`;

  // 1. DB_SISWA
  const siswaHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'NIS_NIP',
    'Nama_Lengkap',
    'Kelas',
    'Email',
    'Nomor_Telepon',
    'Status_Akses',
    'Role',
    'Password_Default',
    'Total_Ujian',
    'Rata_Rata_Nilai',
    'Jumlah_Tuntas',
    'Jumlah_Remedial',
    'Tags',
  ];
  const siswaRows = [
    siswaHeaders,
    ...rawStudents.map((s) => [
      s.id || `siswa_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      s.created_at || new Date().toISOString(),
      s.nis_nip || '',
      s.nama || '',
      s.kelas || 'Umum',
      s.email || '',
      s.nomor_telepon || '',
      s.status_akses || 'aktif',
      s.role || 'siswa',
      s.password || 'siswa123',
      s.total_ujian_diikuti || 0,
      s.rata_rata_nilai ?? 0,
      s.jumlah_tuntas || 0,
      s.jumlah_remedial || 0,
      Array.isArray(s.tags) ? s.tags.join(', ') : '',
    ]),
  ];

  // 2. DB_GURU
  const guruHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'NIP',
    'Nama_Lengkap',
    'Gelar',
    'Mata_Pelajaran',
    'Kelas_Ajar',
    'Status_Wali_Kelas',
    'Wali_Kelas_Di',
    'Email',
    'Nomor_Telepon',
    'Pendidikan_Terakhir',
    'Status_Akses',
    'Password_Default',
  ];
  const guruRows = [
    guruHeaders,
    ...rawGurus.map((g) => [
      g.id || `guru_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      g.created_at || new Date().toISOString(),
      g.nis_nip || '',
      g.nama || '',
      g.gelar || '',
      g.mata_pelajaran || '',
      Array.isArray(g.kelas_ajar) ? g.kelas_ajar.join(', ') : '',
      g.is_wali_kelas ? 'Ya' : 'Tidak',
      g.wali_kelas_di || '',
      g.email || '',
      g.nomor_telepon || '',
      g.pendidikan_terakhir || 'S1',
      g.status_akses || 'aktif',
      g.password || 'guru123',
    ]),
  ];

  // 3. DB_ADMIN
  const adminHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'NIP_Username',
    'Nama_Lengkap',
    'Jabatan',
    'Hak_Akses',
    'Email',
    'Nomor_Telepon',
    'Status_Akses',
    'Is_Master_Admin',
  ];
  const adminRows = [
    adminHeaders,
    ...rawAdmins.map((a) => [
      a.id || `admin_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      a.created_at || new Date().toISOString(),
      a.nis_nip || '',
      a.nama || '',
      a.jabatan_admin || 'Administrator',
      Array.isArray(a.hak_akses_admin) ? a.hak_akses_admin.join(', ') : 'Semua Akses',
      a.email || '',
      a.nomor_telepon || '',
      a.status_akses || 'aktif',
      a.is_master_admin ? 'Ya' : 'Tidak',
    ]),
  ];

  // 4. DB_UJIAN
  const ujianHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Judul_Ujian',
    'Mata_Pelajaran',
    'Kelas_Target',
    'Durasi_Menit',
    'KKM',
    'Total_Soal',
    'Token_Akses',
    'Token_Mode',
    'Max_Attempts',
    'Drive_PDF_URL',
    'Status',
    'Author_Nama',
    'Kategori',
  ];
  const ujianRows = [
    ujianHeaders,
    ...ujians.map((u) => [
      u.id || `ujian_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      u.created_at || new Date().toISOString(),
      u.judul || '',
      u.mata_pelajaran || '',
      u.kelas_target || 'Semua Kelas',
      u.durasi_menit || 60,
      u.kkm || 75,
      u.total_soal || (u.list_soal ? u.list_soal.length : 0),
      u.token || '',
      u.token_mode || 'public',
      u.max_attempts || 1,
      u.drive_pdf_url || '',
      u.status || 'aktif',
      u.author_nama || 'Guru',
      u.kategori_nama || 'Umum',
    ]),
  ];

  // 5. DB_BANK_SOAL (Flattened questions across all exams)
  const allSoals: any[] = [];
  ujians.forEach((u) => {
    (u.list_soal || []).forEach((s) => {
      let kunciStr = '';
      if (typeof s.kunci_jawaban === 'string') kunciStr = s.kunci_jawaban;
      else if (Array.isArray(s.kunci_jawaban)) kunciStr = s.kunci_jawaban.join(', ');
      else if (s.kunci_jawaban) kunciStr = JSON.stringify(s.kunci_jawaban);

      const opt = s.opsi_teks_detail || {};
      allSoals.push([
        s.id || `soal_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        new Date().toISOString(),
        u.id || '',
        s.nomor_soal || 1,
        s.tipe_soal || 'pg_standard',
        s.bobot_nilai || 1,
        s.teks_soal || '',
        kunciStr,
        opt['A'] || '',
        opt['B'] || '',
        opt['C'] || '',
        opt['D'] || '',
        opt['E'] || '',
        s.rubrik_essai || '',
        s.pembahasan || '',
        s.gambar_url || '',
      ]);
    });
  });

  const soalHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Ujian_ID',
    'Nomor_Soal',
    'Tipe_Soal',
    'Bobot_Nilai',
    'Teks_Soal',
    'Kunci_Jawaban',
    'Pilihan_A',
    'Pilihan_B',
    'Pilihan_C',
    'Pilihan_D',
    'Pilihan_E',
    'Rubrik_Essai',
    'Pembahasan',
    'Gambar_URL',
  ];
  const soalRows = [soalHeaders, ...allSoals];

  // 6. DB_HASIL_UJIAN
  const ujianMap = new Map<string, string>();
  ujians.forEach((u) => {
    ujianMap.set(u.id, u.judul);
  });

  const hasilHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Ujian_ID',
    'Judul_Ujian',
    'Siswa_ID',
    'Siswa_NIS',
    'Siswa_Nama',
    'Siswa_Kelas',
    'Skor_Objektif',
    'Skor_Essai',
    'Total_Skor',
    'KKM',
    'Status_Kelulusan',
    'Predikat',
    'Durasi_Detik',
    'Status_Essai',
    'Catatan_Guru',
    'Percobaan_Ke',
  ];
  const hasilRows = [
    hasilHeaders,
    ...riwayats.map((r) => {
      const isTuntas = (r.total_skor || 0) >= (r.kkm || 75);
      const predikat = (r.total_skor || 0) >= 90 ? 'A' : (r.total_skor || 0) >= 80 ? 'B' : (r.total_skor || 0) >= 70 ? 'C' : 'D';
      const judul = ujianMap.get(r.ujian_id) || (r as any).ujian_judul || 'Ujian CBT';
      return [
        r.id || `hasil_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        r.waktu_selesai || new Date().toISOString(),
        r.ujian_id || '',
        judul,
        r.siswa_id || '',
        r.siswa_nis || '',
        r.siswa_nama || '',
        r.siswa_kelas || '',
        r.skor_objektif || 0,
        r.skor_essai || 0,
        r.total_skor || 0,
        r.kkm || 75,
        isTuntas ? 'TUNTAS' : 'REMEDIAL',
        predikat,
        r.durasi_detik || 0,
        r.status_essai || 'selesai',
        r.catatan_guru || '',
        r.percobaan_ke || 1,
      ];
    }),
  ];

  // 7. DB_MATERI
  const materiHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Judul_Materi',
    'Mata_Pelajaran',
    'Kelas_Target',
    'Tipe_Materi',
    'Link_URL',
    'Deskripsi',
    'Author_Nama',
    'Author_Role',
  ];
  const materiRows = [
    materiHeaders,
    ...materis.map((m) => [
      m.id || `materi_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      m.created_at || new Date().toISOString(),
      m.judul || '',
      m.mata_pelajaran || '',
      m.kelas_target || 'Semua Kelas',
      m.tipe_materi || 'pdf',
      m.link_url || '',
      m.deskripsi || '',
      m.author_nama || 'Guru',
      m.author_role || 'guru',
    ]),
  ];

  // 8. DB_KELAS
  const kelasHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Kode_Kelas',
    'Nama_Kelas',
    'Tingkat',
    'Jurusan',
    'Wali_Kelas',
    'Deskripsi',
  ];
  const kelasRows = [
    kelasHeaders,
    ...kelasList.map((k) => [
      k.id || `kls_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      k.created_at || new Date().toISOString(),
      k.kode || '',
      k.nama || '',
      k.tingkat || '',
      k.jurusan || '',
      k.wali_kelas || '',
      k.deskripsi || '',
    ]),
  ];

  // 9. DB_KATEGORI_UJIAN
  const kategoriHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Kode_Kategori',
    'Nama_Kategori',
    'Deskripsi',
  ];
  const kategoriRows = [
    kategoriHeaders,
    ...kategoriList.map((kat) => [
      kat.id || `kat_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      kat.created_at || new Date().toISOString(),
      kat.kode || '',
      kat.nama || '',
      kat.deskripsi || '',
    ]),
  ];

  // 10. DB_PROGRAM_UNGGULAN
  const programHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Judul_Program',
    'Subjudul',
    'Kategori',
    'Badge',
    'Deskripsi',
    'Link_Pendaftaran',
    'Teks_Tombol',
    'Status_Aktif',
    'Urutan',
  ];
  const programRows = [
    programHeaders,
    ...programList.map((p) => [
      p.id || `prog_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      p.created_at || new Date().toISOString(),
      p.judul || '',
      p.subjudul || '',
      p.kategori || '',
      p.badge || '',
      p.deskripsi || '',
      p.link_pendaftaran || '',
      p.teks_tombol || 'Daftar Sekarang',
      p.status_aktif ? 'Aktif' : 'Nonaktif',
      p.urutan || 1,
    ]),
  ];

  // 11. DB_MARKETPLACE
  const marketHeaders = [
    'ID_Unik',
    'Timestamp_Waktu',
    'Nama_Produk',
    'Harga_Rupiah',
    'Kategori',
    'Stok',
    'Link_Pembelian',
    'Deskripsi',
  ];
  const marketRows = [
    marketHeaders,
    [
      'prod_1',
      new Date().toISOString(),
      'Buku Bedah Soal UTBK-SNBT 2026',
      125000,
      'Buku UTBK',
      50,
      'https://tokopedia.com',
      'Kumpulan ribuan soal TPS dan Penalaran Matematika terlengkap.',
    ],
    [
      'prod_2',
      new Date().toISOString(),
      'Modul Master Biologi SMA Kelas 10-12',
      85000,
      'Modul Belajar',
      35,
      'https://shopee.co.id',
      'Rangkuman materi biologi komprehensif bergaris kurikulum merdeka.',
    ],
    [
      'prod_3',
      new Date().toISOString(),
      'Paket Tryout CBT SNBT 10x Percobaan',
      49000,
      'Voucher CBT',
      100,
      'https://wa.me/?text=Beli%20Voucher%20CBT',
      'Voucher token pengerjaan tryout CBT dengan analisis IRT real-time.',
    ],
  ];

  // 12. CONFIG_SISTEM
  const configRows = [
    ['Kunci_Pengaturan', 'Nilai_Pengaturan', 'Keterangan', 'Terakhir_Diperbarui'],
    ['nama_aplikasi', 'Sistem Ujian Online CBT & Google Workspace', 'Nama resmi platform CBT', new Date().toISOString()],
    ['kkm_default', '75', 'Kriteria Ketuntasan Minimal default', new Date().toISOString()],
    ['durasi_default_menit', '60', 'Durasi pengerjaan ujian standar', new Date().toISOString()],
    ['status_sinkronisasi', 'AKTIF_DUA_ARAH_12_TABEL', 'Sinkronisasi real-time multi-sheet Google Drive', new Date().toISOString()],
    ['versi_database_schema', '2.0.0', 'Skema relasional 12 entitas database', new Date().toISOString()],
  ];

  const sheetsPayload = [
    { title: 'DB_SISWA', rows: siswaRows },
    { title: 'DB_GURU', rows: guruRows },
    { title: 'DB_ADMIN', rows: adminRows },
    { title: 'DB_UJIAN', rows: ujianRows },
    { title: 'DB_BANK_SOAL', rows: soalRows },
    { title: 'DB_HASIL_UJIAN', rows: hasilRows },
    { title: 'DB_MATERI', rows: materiRows },
    { title: 'DB_KELAS', rows: kelasRows },
    { title: 'DB_KATEGORI_UJIAN', rows: kategoriRows },
    { title: 'DB_PROGRAM_UNGGULAN', rows: programRows },
    { title: 'DB_MARKETPLACE', rows: marketRows },
    { title: 'CONFIG_SISTEM', rows: configRows },
  ];

  const result = await createSpreadsheetWithData(title, sheetsPayload);
  setMasterSheetId(result.spreadsheetId, result.spreadsheetUrl);

  return {
    ...result,
    summary: {
      totalSiswa: rawStudents.length,
      totalGuru: rawGurus.length,
      totalAdmin: rawAdmins.length,
      totalUjian: ujians.length,
      totalSoal: allSoals.length,
      totalHasil: riwayats.length,
      totalMateri: materis.length,
      totalKelas: kelasList.length,
      totalKategori: kategoriList.length,
      totalProgram: programList.length,
      totalMarketplace: marketRows.length - 1,
      totalTabel: sheetsPayload.length,
    },
  };
};

/**
 * Append row to an active table in the connected Master Database spreadsheet
 */
export const appendRowToMasterDatabase = async (
  tableName:
    | 'DB_SISWA'
    | 'DB_GURU'
    | 'DB_ADMIN'
    | 'DB_UJIAN'
    | 'DB_BANK_SOAL'
    | 'DB_HASIL_UJIAN'
    | 'DB_MATERI'
    | 'DB_KELAS'
    | 'DB_KATEGORI_UJIAN'
    | 'DB_PROGRAM_UNGGULAN'
    | 'DB_MARKETPLACE'
    | 'CONFIG_SISTEM',
  rowData: any[]
): Promise<boolean> => {
  const masterId = getMasterSheetId();
  if (!masterId) return false;

  try {
    const fullRow = [
      `rec_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      new Date().toISOString(),
      ...rowData,
    ];
    await appendSheetRows(masterId, tableName, [fullRow]);
    return true;
  } catch (err) {
    console.warn(`Failed to auto-append row to master sheet ${tableName}:`, err);
    return false;
  }
};

