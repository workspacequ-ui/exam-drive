/**
 * GOOGLE APPS SCRIPT (GAS) REALTIME DATABASE ENGINE FOR CBT PRO
 * 
 * Provides direct, serverless REST/Webhook integration between CBT Pro
 * and Google Spreadsheets via Google Apps Script Web App Deployment.
 * 
 * Capabilities:
 * - Realtime CRUD (Create, Read, Update, Delete) across all 12 database tables
 * - No OAuth popup required for end-users
 * - Zero page-refresh architecture with e.preventDefault()
 * - Full CORS compatibility with ContentService JSON output
 * - Robust error handling with try-catch and console diagnostics
 */

export const GAS_WEBAPP_URL_KEY = 'cbt_gas_webapp_url';
export const GAS_AUTOSYNC_ENABLED_KEY = 'cbt_gas_autosync_enabled';

export interface GasResponse<T = any> {
  status: 'success' | 'error';
  message: string;
  data?: T;
  recordsCount?: number;
  timestamp?: string;
}

export type CBTTableName =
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
  | 'CONFIG_SISTEM';

let inMemoryGasUrl = '';

/**
 * Retrieve saved Google Apps Script Web App URL from localStorage or in-memory cache
 */
export const getGasWebAppUrl = (): string => {
  const local = typeof window !== 'undefined' ? localStorage.getItem(GAS_WEBAPP_URL_KEY) : '';
  return local || inMemoryGasUrl || '';
};

/**
 * Fetch and sync Google Apps Script config from server
 */
export const syncGasConfigFromServer = async (): Promise<string> => {
  try {
    const res = await fetch('/api/config/system');
    if (res.ok) {
      const data = await res.json();
      if (data.gas_webapp_url) {
        inMemoryGasUrl = data.gas_webapp_url;
        if (typeof window !== 'undefined') {
          localStorage.setItem(GAS_WEBAPP_URL_KEY, data.gas_webapp_url);
        }
        return data.gas_webapp_url;
      }
    }
  } catch (err) {
    console.warn('Failed to fetch system config from server:', err);
  }
  return getGasWebAppUrl();
};

/**
 * Save Google Apps Script Web App URL to localStorage and Backend Server
 */
export const setGasWebAppUrl = (url: string): void => {
  const cleanUrl = url.trim();
  inMemoryGasUrl = cleanUrl;
  if (typeof window !== 'undefined') {
    if (cleanUrl) {
      localStorage.setItem(GAS_WEBAPP_URL_KEY, cleanUrl);
    } else {
      localStorage.removeItem(GAS_WEBAPP_URL_KEY);
    }
  }

  // Persist to backend server so it stays alive across republish & devices
  fetch('/api/config/system', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gas_webapp_url: cleanUrl }),
  }).catch((err) => {
    console.warn('Failed to persist GAS Web App URL to server:', err);
  });
};

/**
 * Check if realtime auto-sync to GAS is enabled
 */
export const isGasAutoSyncEnabled = (): boolean => {
  const val = localStorage.getItem(GAS_AUTOSYNC_ENABLED_KEY);
  return val === null ? true : val === 'true';
};

/**
 * Set realtime auto-sync status
 */
export const setGasAutoSyncEnabled = (enabled: boolean): void => {
  localStorage.setItem(GAS_AUTOSYNC_ENABLED_KEY, enabled ? 'true' : 'false');
};

/**
 * Test connectivity with Google Apps Script Web App URL
 */
export const testGasConnection = async (customUrl?: string): Promise<{
  success: boolean;
  message: string;
  latencyMs: number;
  tables?: string[];
}> => {
  const url = (customUrl || getGasWebAppUrl()).trim();
  if (!url) {
    return {
      success: false,
      message: 'URL Google Apps Script Web App belum diisi.',
      latencyMs: 0,
    };
  }

  const startTime = Date.now();
  console.log('[GAS Engine] Menguji koneksi ke Google Apps Script URL:', url);

  try {
    const res = await fetch(`${url}?action=ping&t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    const latencyMs = Date.now() - startTime;
    console.log(`[GAS Engine] Respon diterima dalam ${latencyMs}ms, HTTP status: ${res.status}`);

    if (!res.ok) {
      throw new Error(`HTTP Error ${res.status}: ${res.statusText}`);
    }

    const data: GasResponse = await res.json();
    console.log('[GAS Engine] Payload respon tes:', data);

    if (data.status === 'success') {
      return {
        success: true,
        message: data.message || 'Koneksi ke Google Spreadsheet berhasil!',
        latencyMs,
        tables: (data.data && data.data.tables) || [],
      };
    } else {
      return {
        success: false,
        message: data.message || 'Apps Script merespon dengan status error.',
        latencyMs,
      };
    }
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    console.error('[GAS Engine] Gagal menguji koneksi Google Apps Script:', err);
    return {
      success: false,
      message:
        err.message ||
        'Gagal menghubungi Google Apps Script. Pastikan URL benar dan izin diset ke "Anyone" (Siapa saja).',
      latencyMs,
    };
  }
};

/**
 * Send a generic action (insert, update, delete, append) to Google Apps Script
 */
export const sendToGasWebhook = async (
  action: 'insert' | 'update' | 'delete' | 'append' | 'batch_sync',
  table: CBTTableName,
  payload: any,
  e?: { preventDefault?: () => void }
): Promise<GasResponse> => {
  // Prevent default form submit action if event is passed
  if (e && typeof e.preventDefault === 'function') {
    e.preventDefault();
  }

  const webAppUrl = getGasWebAppUrl();
  if (!webAppUrl) {
    console.warn('[GAS Engine] Web App URL tidak tersedia. Operasi lokal tetap berjalan.');
    return {
      status: 'error',
      message: 'Google Apps Script URL belum dikonfigurasi.',
    };
  }

  if (!isGasAutoSyncEnabled() && action !== 'batch_sync') {
    console.log('[GAS Engine] Auto-sync dinonaktifkan oleh pengguna.');
    return {
      status: 'success',
      message: 'Auto-sync dimatikan.',
    };
  }

  const requestBody = {
    action,
    table,
    data: payload,
    timestamp: new Date().toISOString(),
    id_unik: payload?.id || payload?.id_unik || `rec_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
  };

  console.log(`[GAS Engine] Mengirim [${action}] ke tabel [${table}]:`, requestBody);

  try {
    const res = await fetch(webAppUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', // Uses text/plain to avoid CORS preflight issues with GAS
      },
      body: JSON.stringify(requestBody),
    });

    const result = await res.json();
    console.log(`[GAS Engine] Berhasil menyimpan data ke ${table}:`, result);
    return result;
  } catch (err: any) {
    console.error(`[GAS Engine] Error saat mengirim data ke Google Sheets (${table}):`, err);
    return {
      status: 'error',
      message: err.message || 'Gagal menyimpan ke Google Spreadsheet.',
    };
  }
};

/**
 * Read data from a specific table in Google Spreadsheet via Google Apps Script
 */
export const readTableFromGas = async (table: CBTTableName): Promise<any[]> => {
  const webAppUrl = getGasWebAppUrl();
  if (!webAppUrl) {
    throw new Error('Google Apps Script Web App URL belum dikonfigurasi.');
  }

  console.log(`[GAS Engine] Membaca data tabel ${table} dari Google Sheets...`);
  try {
    const res = await fetch(`${webAppUrl}?action=read&table=${table}&t=${Date.now()}`);
    if (!res.ok) {
      throw new Error(`HTTP Error ${res.status}: ${res.statusText}`);
    }

    const json: GasResponse = await res.json();
    if (json.status === 'success' && Array.isArray(json.data)) {
      console.log(`[GAS Engine] Berhasil memuat ${json.data.length} baris dari ${table}`);
      return json.data;
    } else {
      throw new Error(json.message || 'Gagal membaca data dari Google Sheets.');
    }
  } catch (err: any) {
    console.error(`[GAS Engine] Error membaca ${table}:`, err);
    throw err;
  }
};

/**
 * Batch sync all system entities to Google Spreadsheet via Google Apps Script
 */
export const batchSyncAllToGas = async (params: {
  students: any[];
  gurus: any[];
  admins: any[];
  ujians: any[];
  riwayats: any[];
  materis: any[];
  kelases: any[];
  kategoris: any[];
  programs: any[];
}): Promise<GasResponse> => {
  const webAppUrl = getGasWebAppUrl();
  if (!webAppUrl) {
    throw new Error('URL Google Apps Script belum diisi. Silakan masukkan Web App URL terlebih dahulu.');
  }

  console.log('[GAS Engine] Memulai Full Batch Synchronization ke Google Spreadsheet...');

  const batchPayload = {
    DB_SISWA: params.students,
    DB_GURU: params.gurus,
    DB_ADMIN: params.admins,
    DB_UJIAN: params.ujians,
    DB_HASIL_UJIAN: params.riwayats,
    DB_MATERI: params.materis,
    DB_KELAS: params.kelases,
    DB_KATEGORI_UJIAN: params.kategoris,
    DB_PROGRAM_UNGGULAN: params.programs,
  };

  try {
    const res = await fetch(webAppUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'batch_sync',
        database: batchPayload,
        timestamp: new Date().toISOString(),
      }),
    });

    const result = await res.json();
    console.log('[GAS Engine] Hasil Batch Synchronization:', result);
    return result;
  } catch (err: any) {
    console.error('[GAS Engine] Gagal melakukan batch synchronization:', err);
    throw err;
  }
};

/**
 * Generates the complete, production-grade Google Apps Script Code.gs
 * for deployment on Google Spreadsheets.
 */
export const generateCompleteGoogleAppsScriptCode = (): string => {
  return `/**
 * =========================================================================
 * CBT PRO - GOOGLE APPS SCRIPT REALTIME DATABASE BACKEND (Code.gs)
 * =========================================================================
 * 
 * Skrip ini bertindak sebagai API Serverless Webhook dan Realtime CRUD Database
 * untuk Aplikasi CBT Pro.
 * 
 * FITUR:
 * 1. Mendukung 12 Tabel Terpisah (DB_SISWA, DB_GURU, DB_ADMIN, DB_UJIAN, 
 *    DB_BANK_SOAL, DB_HASIL_UJIAN, DB_MATERI, DB_KELAS, DB_KATEGORI_UJIAN,
 *    DB_PROGRAM_UNGGULAN, DB_MARKETPLACE, CONFIG_SISTEM)
 * 2. Otomatis membuat Worksheet & Header Baris 1 jika belum ada
 * 3. Kolom Wajib: ID_Unik & Timestamp_Waktu di setiap tabel
 * 4. Mendukung method doPost(e) dan doGet(e) dengan header CORS ramah browser
 * 5. Operasi: ping, insert, update, delete, append, read, readAll, batch_sync
 * =========================================================================
 */

// DEFINISI SKEMA TABEL & HEADER BARIS 1
var TABLE_SCHEMAS = {
  DB_SISWA: [
    'ID_Unik', 'Timestamp_Waktu', 'NIS_NIP', 'Nama_Lengkap', 'Kelas',
    'Email', 'Nomor_Telepon', 'Status_Akses', 'Role', 'Password_Default',
    'Total_Ujian', 'Rata_Rata_Nilai', 'Jumlah_Tuntas', 'Jumlah_Remedial', 'Tags'
  ],
  DB_GURU: [
    'ID_Unik', 'Timestamp_Waktu', 'NIP', 'Nama_Lengkap', 'Gelar',
    'Mata_Pelajaran', 'Kelas_Ajar', 'Status_Wali_Kelas', 'Wali_Kelas_Di',
    'Email', 'Nomor_Telepon', 'Pendidikan_Terakhir', 'Status_Akses', 'Password_Default'
  ],
  DB_ADMIN: [
    'ID_Unik', 'Timestamp_Waktu', 'NIP_Username', 'Nama_Lengkap', 'Jabatan',
    'Hak_Akses', 'Email', 'Nomor_Telepon', 'Status_Akses', 'Is_Master_Admin'
  ],
  DB_UJIAN: [
    'ID_Unik', 'Timestamp_Waktu', 'Judul_Ujian', 'Mata_Pelajaran', 'Kelas_Target',
    'Durasi_Menit', 'KKM', 'Total_Soal', 'Token_Akses', 'Token_Mode',
    'Max_Attempts', 'Drive_PDF_URL', 'Status', 'Author_Nama', 'Kategori'
  ],
  DB_BANK_SOAL: [
    'ID_Unik', 'Timestamp_Waktu', 'Ujian_ID', 'Nomor_Soal', 'Tipe_Soal',
    'Bobot_Nilai', 'Teks_Soal', 'Kunci_Jawaban', 'Pilihan_A', 'Pilihan_B',
    'Pilihan_C', 'Pilihan_D', 'Pilihan_E', 'Rubrik_Essai', 'Pembahasan', 'Gambar_URL'
  ],
  DB_HASIL_UJIAN: [
    'ID_Unik', 'Timestamp_Waktu', 'Ujian_ID', 'Judul_Ujian', 'Siswa_ID',
    'Siswa_NIS', 'Siswa_Nama', 'Siswa_Kelas', 'Skor_Objektif', 'Skor_Essai',
    'Total_Skor', 'KKM', 'Status_Kelulusan', 'Predikat', 'Durasi_Detik',
    'Status_Essai', 'Catatan_Guru', 'Percobaan_Ke'
  ],
  DB_MATERI: [
    'ID_Unik', 'Timestamp_Waktu', 'Judul_Materi', 'Mata_Pelajaran', 'Kelas_Target',
    'Tipe_Materi', 'Link_URL', 'Deskripsi', 'Author_Nama', 'Author_Role'
  ],
  DB_KELAS: [
    'ID_Unik', 'Timestamp_Waktu', 'Kode_Kelas', 'Nama_Kelas', 'Tingkat',
    'Jurusan', 'Wali_Kelas', 'Deskripsi'
  ],
  DB_KATEGORI_UJIAN: [
    'ID_Unik', 'Timestamp_Waktu', 'Kode_Kategori', 'Nama_Kategori', 'Deskripsi'
  ],
  DB_PROGRAM_UNGGULAN: [
    'ID_Unik', 'Timestamp_Waktu', 'Judul_Program', 'Subjudul', 'Kategori',
    'Badge', 'Deskripsi', 'Link_Pendaftaran', 'Teks_Tombol', 'Status_Aktif', 'Urutan'
  ],
  DB_MARKETPLACE: [
    'ID_Unik', 'Timestamp_Waktu', 'Nama_Produk', 'Harga_Rupiah', 'Kategori',
    'Stok', 'Link_Pembelian', 'Deskripsi'
  ],
  CONFIG_SISTEM: [
    'Kunci_Pengaturan', 'Nilai_Pengaturan', 'Keterangan', 'Terakhir_Diperbarui'
  ]
};

/**
 * Helper untuk membuat response JSON berstandar CORS
 */
function createJsonResponse(data) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

/**
 * Memastikan sheet dan header baris 1 tersedia
 */
function getOrCreateSheet(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  var headers = TABLE_SCHEMAS[sheetName];

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (headers) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E2E8F0');
      sheet.setFrozenRows(1);
    }
  } else {
    // Jika sheet kosong, isi header
    if (sheet.getLastRow() === 0 && headers) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E2E8F0');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

/**
 * Inisialisasi seluruh 12 tabel sekaligus
 */
function setupAllTables() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  for (var tableName in TABLE_SCHEMAS) {
    getOrCreateSheet(ss, tableName);
  }
  return { status: 'success', message: 'Semua 12 tabel relasional berhasil disiapkan di Spreadsheet!' };
}

/**
 * -------------------------------------------------------------------------
 * HANDLER GET (doGet): Tes Ping & Pembacaan Data Realtime
 * -------------------------------------------------------------------------
 */
function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || 'ping';

    // 1. Action: PING / TEST KONEKSI
    if (action === 'ping') {
      var sheetNames = [];
      var sheets = ss.getSheets();
      for (var i = 0; i < sheets.length; i++) {
        sheetNames.push(sheets[i].getName());
      }
      return createJsonResponse({
        status: 'success',
        message: 'Koneksi Google Apps Script Aktif & Terhubung ke Spreadsheet: ' + ss.getName(),
        data: {
          spreadsheetId: ss.getId(),
          spreadsheetName: ss.getName(),
          tables: sheetNames,
          timestamp: new Date().toISOString()
        }
      });
    }

    // 2. Action: SETUP SEMUA TABEL
    if (action === 'setup') {
      var res = setupAllTables();
      return createJsonResponse(res);
    }

    // 3. Action: BACA DATA PER TABEL
    if (action === 'read') {
      var tableName = params.table;
      if (!tableName) {
        return createJsonResponse({ status: 'error', message: 'Parameter table wajib diisi.' });
      }

      var sheet = getOrCreateSheet(ss, tableName);
      var lastRow = sheet.getLastRow();
      var lastCol = sheet.getLastColumn();

      if (lastRow <= 1 || lastCol === 0) {
        return createJsonResponse({
          status: 'success',
          table: tableName,
          recordsCount: 0,
          data: []
        });
      }

      var rangeValues = sheet.getRange(1, 1, lastRow, lastCol).getValues();
      var headers = rangeValues[0];
      var rows = [];

      for (var r = 1; r < rangeValues.length; r++) {
        var rowData = {};
        for (var c = 0; c < headers.length; c++) {
          var headerKey = String(headers[c]).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
          rowData[headerKey] = rangeValues[r][c];
          rowData[headers[c]] = rangeValues[r][c]; // Direct header match
        }
        rows.push(rowData);
      }

      return createJsonResponse({
        status: 'success',
        table: tableName,
        recordsCount: rows.length,
        data: rows
      });
    }

    return createJsonResponse({
      status: 'error',
      message: 'Action GET tidak dikenali: ' + action
    });
  } catch (err) {
    return createJsonResponse({
      status: 'error',
      message: 'Terjadi kesalahan pada doGet: ' + err.toString()
    });
  }
}

/**
 * -------------------------------------------------------------------------
 * HANDLER POST (doPost): Penambahan, Pembaruan, Penghapusan & Batch Sync
 * -------------------------------------------------------------------------
 */
function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // Parsing request payload
    var postData = '';
    if (e && e.postData && e.postData.contents) {
      postData = e.postData.contents;
    } else {
      return createJsonResponse({ status: 'error', message: 'Data POST kosong atau tidak valid.' });
    }

    var payload;
    try {
      payload = JSON.parse(postData);
    } catch (parseErr) {
      return createJsonResponse({ status: 'error', message: 'Format JSON tidak valid: ' + parseErr.toString() });
    }

    var action = payload.action || 'insert';
    var tableName = payload.table || 'DB_HASIL_UJIAN';
    var data = payload.data || {};
    var idUnik = payload.id_unik || data.id || data.ID_Unik || ('rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4));
    var nowIso = new Date().toISOString();

    // 1. Action: PING via POST
    if (action === 'ping') {
      return createJsonResponse({
        status: 'success',
        message: 'Ping POST berhasil!',
        timestamp: nowIso
      });
    }

    // 2. Action: BATCH SYNC DATABASE PENUH
    if (action === 'batch_sync') {
      var database = payload.database || {};
      var syncedSummary = {};

      for (var targetTable in database) {
        var items = database[targetTable];
        if (Array.isArray(items) && items.length > 0) {
          var targetSheet = getOrCreateSheet(ss, targetTable);
          var headers = TABLE_SCHEMAS[targetTable] || [];

          // Kosongkan data lama (sisakan header baris 1)
          if (targetSheet.getLastRow() > 1) {
            targetSheet.deleteRows(2, targetSheet.getLastRow() - 1);
          }

          var rowsToAppend = [];
          for (var i = 0; i < items.length; i++) {
            var item = items[i];
            var mappedRow = mapObjectToRow(targetTable, headers, item, nowIso);
            rowsToAppend.push(mappedRow);
          }

          if (rowsToAppend.length > 0) {
            targetSheet.getRange(2, 1, rowsToAppend.length, headers.length).setValues(rowsToAppend);
          }
          syncedSummary[targetTable] = rowsToAppend.length;
        }
      }

      return createJsonResponse({
        status: 'success',
        message: 'Batch sync berhasil diperbarui di seluruh tabel Spreadsheet.',
        synced: syncedSummary,
        timestamp: nowIso
      });
    }

    // 3. Action: INSERT / APPEND KE TABEL
    if (action === 'insert' || action === 'append') {
      var sheet = getOrCreateSheet(ss, tableName);
      var headers = TABLE_SCHEMAS[tableName] || [];
      
      var rowValues = mapObjectToRow(tableName, headers, data, nowIso, idUnik);
      sheet.appendRow(rowValues);

      return createJsonResponse({
        status: 'success',
        message: 'Data berhasil disimpan ke sheet ' + tableName,
        id_unik: idUnik,
        timestamp: nowIso,
        data: data
      });
    }

    // 4. Action: UPDATE BERDASARKAN ID_UNIK
    if (action === 'update') {
      var sheet = getOrCreateSheet(ss, tableName);
      var lastRow = sheet.getLastRow();
      var lastCol = sheet.getLastColumn();

      if (lastRow <= 1) {
        // Jika tabel kosong, masukkan saja sebagai baris baru
        var headers = TABLE_SCHEMAS[tableName] || [];
        var rowValues = mapObjectToRow(tableName, headers, data, nowIso, idUnik);
        sheet.appendRow(rowValues);
        return createJsonResponse({ status: 'success', message: 'Tabel kosong, data baru dimasukkan.', id_unik: idUnik });
      }

      var idColumnValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      var targetRowIndex = -1;

      for (var r = 0; r < idColumnValues.length; r++) {
        if (String(idColumnValues[r][0]) === String(idUnik)) {
          targetRowIndex = r + 2; // offset header dan 1-indexed
          break;
        }
      }

      var headers = TABLE_SCHEMAS[tableName] || [];
      var updatedRowValues = mapObjectToRow(tableName, headers, data, nowIso, idUnik);

      if (targetRowIndex > 0) {
        sheet.getRange(targetRowIndex, 1, 1, headers.length).setValues([updatedRowValues]);
        return createJsonResponse({
          status: 'success',
          message: 'Data dengan ID ' + idUnik + ' berhasil diperbarui di baris ' + targetRowIndex,
          id_unik: idUnik
        });
      } else {
        // Jika ID belum ada, append baru
        sheet.appendRow(updatedRowValues);
        return createJsonResponse({
          status: 'success',
          message: 'ID tidak ditemukan, data baru berhasil ditambahkan.',
          id_unik: idUnik
        });
      }
    }

    // 5. Action: DELETE BERDASARKAN ID_UNIK
    if (action === 'delete') {
      var sheet = getOrCreateSheet(ss, tableName);
      var lastRow = sheet.getLastRow();

      if (lastRow <= 1) {
        return createJsonResponse({ status: 'success', message: 'Tabel sudah kosong.' });
      }

      var idColumnValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      var deleted = false;

      for (var r = idColumnValues.length - 1; r >= 0; r--) {
        if (String(idColumnValues[r][0]) === String(idUnik)) {
          sheet.deleteRow(r + 2);
          deleted = true;
          break;
        }
      }

      return createJsonResponse({
        status: deleted ? 'success' : 'error',
        message: deleted ? 'Data ID ' + idUnik + ' berhasil dihapus.' : 'ID ' + idUnik + ' tidak ditemukan.'
      });
    }

    return createJsonResponse({
      status: 'error',
      message: 'Action POST tidak dikenali: ' + action
    });
  } catch (err) {
    return createJsonResponse({
      status: 'error',
      message: 'Terjadi kesalahan pada doPost: ' + err.toString()
    });
  }
}

/**
 * Pemetaan Objek JSON ke Baris Array Spreadsheet sesuai urutan kolom Header
 */
function mapObjectToRow(tableName, headers, obj, timestamp, customId) {
  var id = customId || obj.id || obj.ID_Unik || ('rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4));
  var time = obj.created_at || obj.Timestamp_Waktu || timestamp;
  var row = [];

  for (var i = 0; i < headers.length; i++) {
    var header = headers[i];
    var val = '';

    if (header === 'ID_Unik') {
      val = id;
    } else if (header === 'Timestamp_Waktu') {
      val = time;
    } else {
      // Cari nilai dari berbagai kemungkinan format key objek
      var directVal = obj[header];
      if (directVal !== undefined && directVal !== null) {
        val = directVal;
      } else {
        // Coba camelCase atau snake_case
        var snakeKey = header.toLowerCase();
        var altKey1 = header.toLowerCase().replace(/_/g, '');
        
        for (var k in obj) {
          if (k.toLowerCase() === snakeKey || k.toLowerCase().replace(/_/g, '') === altKey1) {
            val = obj[k];
            break;
          }
        }
      }

      // Format array atau objek agar tersimpan rapi sebagai string
      if (Array.isArray(val)) {
        val = val.join(', ');
      } else if (typeof val === 'object' && val !== null) {
        val = JSON.stringify(val);
      } else if (val === undefined || val === null) {
        val = '';
      }
    }
    row.push(val);
  }
  return row;
}
`;
};
