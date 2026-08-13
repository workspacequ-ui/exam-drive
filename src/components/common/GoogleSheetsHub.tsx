import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Cloud,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Download,
  Upload,
  FolderOpen,
  Plus,
  Table,
  Sparkles,
  Users,
  Award,
  BookOpen,
  LogOut,
  Layers,
  ArrowRight,
  Clock,
  Eye,
  Search,
  Check,
  X,
  FileCheck,
  Database,
  Code,
  Zap,
  Copy,
  Play,
  Send,
  Terminal,
  Settings,
  ShieldCheck,
  Activity,
  Flame,
  Link2,
} from 'lucide-react';
import {
  subscribeGoogleAuth,
  googleSignIn,
  logoutGoogle,
  isGoogleConnected,
  GoogleAuthState,
} from '../../lib/googleAuth';
import {
  listSpreadsheets,
  getSpreadsheetMetadata,
  readSheetValues,
  createSpreadsheetWithData,
  exportSiswaToGoogleSheets,
  exportHasilUjianToGoogleSheets,
  exportBankSoalToGoogleSheets,
  exportMateriToGoogleSheets,
  parseSiswaFromSheetValues,
  parseSoalFromSheetValues,
  createCompleteMasterCBTDatabase,
  getMasterSheetId,
  setMasterSheetId,
  MASTER_SHEET_URL_KEY,
  GoogleDriveFile,
  SheetMetadata,
} from '../../lib/googleSheetsService';
import {
  getGasWebAppUrl,
  setGasWebAppUrl,
  syncGasConfigFromServer,
  isGasAutoSyncEnabled,
  setGasAutoSyncEnabled,
  testGasConnection,
  sendToGasWebhook,
  readTableFromGas,
  batchSyncAllToGas,
  generateCompleteGoogleAppsScriptCode,
  CBTTableName,
} from '../../lib/googleAppsScriptService';
import { User, Ujian, RiwayatPercobaan, Materi, Kelas, KategoriUjian, ProgramUnggulan } from '../../types';

interface GoogleSheetsHubProps {
  onSyncComplete?: () => void;
  defaultTab?: 'explorer' | 'gas_webhook' | 'export' | 'import' | 'templates';
}

export const GoogleSheetsHub: React.FC<GoogleSheetsHubProps> = ({
  onSyncComplete,
  defaultTab = 'explorer',
}) => {
  const [authState, setAuthState] = useState<GoogleAuthState>({
    isConnected: false,
    googleUser: null,
    email: null,
    displayName: null,
    photoURL: null,
  });

  const [activeTab, setActiveTab] = useState<'explorer' | 'gas_webhook' | 'export' | 'import' | 'templates'>(defaultTab);
  const [driveFiles, setDriveFiles] = useState<GoogleDriveFile[]>([]);
  const [loadingDrive, setLoadingDrive] = useState<boolean>(false);
  const [connecting, setConnecting] = useState<boolean>(false);
  const [searchDrive, setSearchDrive] = useState<string>('');

  // Data sources from CBT System
  const [students, setStudents] = useState<User[]>([]);
  const [ujians, setUjians] = useState<Ujian[]>([]);
  const [riwayats, setRiwayats] = useState<RiwayatPercobaan[]>([]);
  const [materis, setMateris] = useState<Materi[]>([]);
  const [gurus, setGurus] = useState<User[]>([]);
  const [admins, setAdmins] = useState<User[]>([]);
  const [kelases, setKelases] = useState<Kelas[]>([]);
  const [kategoris, setKategoris] = useState<KategoriUjian[]>([]);
  const [programs, setPrograms] = useState<ProgramUnggulan[]>([]);

  // Master Database State
  const [masterSheetId, setMasterSheetIdState] = useState<string | null>(() => getMasterSheetId());
  const [masterSheetUrl, setMasterSheetUrl] = useState<string | null>(() => localStorage.getItem(MASTER_SHEET_URL_KEY));
  const [creatingMaster, setCreatingMaster] = useState<boolean>(false);
  const [syncingMaster, setSyncingMaster] = useState<boolean>(false);

  // Google Apps Script (GAS) Webhook State
  const [gasUrl, setGasUrlState] = useState<string>(() => getGasWebAppUrl());
  const [gasAutoSync, setGasAutoSyncState] = useState<boolean>(() => isGasAutoSyncEnabled());
  const [testingGas, setTestingGas] = useState<boolean>(false);
  const [gasTestResult, setGasTestResult] = useState<{
    success: boolean;
    message: string;
    latencyMs: number;
    tables?: string[];
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [batchSyncingGas, setBatchSyncingGas] = useState<boolean>(false);
  const [gasSyncMsg, setGasSyncMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Test Submission State
  const [testRecordType, setTestRecordType] = useState<CBTTableName>('DB_HASIL_UJIAN');
  const [testSending, setTestSending] = useState<boolean>(false);
  const [testSendResult, setTestSendResult] = useState<any>(null);

  const handleCreateMasterDb = async () => {
    setCreatingMaster(true);
    setActionError(null);
    setExportSuccess(null);
    try {
      const res = await createCompleteMasterCBTDatabase({
        students,
        ujians,
        riwayats,
        materis,
      });
      setMasterSheetIdState(res.spreadsheetId);
      setMasterSheetUrl(res.spreadsheetUrl);
      setExportSuccess({
        title: `Database Master CBT Berhasil Dibuat di Google Drive! (${res.summary.totalSiswa} Siswa, ${res.summary.totalUjian} Ujian, ${res.summary.totalSoal} Butir Soal, ${res.summary.totalHasil} Nilai)`,
        url: res.spreadsheetUrl,
      });
      fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal membuat Master Database di Google Sheets.');
    } finally {
      setCreatingMaster(false);
    }
  };

  const handleSyncPushMaster = async () => {
    if (!masterSheetId) return;
    setSyncingMaster(true);
    setActionError(null);
    try {
      const res = await createCompleteMasterCBTDatabase({
        students,
        ujians,
        riwayats,
        materis,
      });
      setExportSuccess({
        title: `Sinkronisasi Live Berhasil! Semua data CBT telah diperbarui di Google Sheets.`,
        url: res.spreadsheetUrl,
      });
    } catch (err: any) {
      setActionError(err.message || 'Gagal menyinkronkan data ke Master Database.');
    } finally {
      setSyncingMaster(false);
    }
  };

  // Export State
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<{ title: string; url: string } | null>(null);

  // Import State
  const [importSource, setImportSource] = useState<'picker' | 'url'>('picker');
  const [selectedDriveFile, setSelectedDriveFile] = useState<GoogleDriveFile | null>(null);
  const [sheetUrlOrId, setSheetUrlOrId] = useState<string>('');
  const [importTargetType, setImportTargetType] = useState<'siswa' | 'soal'>('siswa');
  const [importTargetExamId, setImportTargetExamId] = useState<string>('');
  const [previewMetadata, setPreviewMetadata] = useState<SheetMetadata | null>(null);
  const [selectedSheetTab, setSelectedSheetTab] = useState<string>('');
  const [previewRows, setPreviewRows] = useState<any[][]>([]);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(false);
  const [parsedPreviewSiswa, setParsedPreviewSiswa] = useState<Partial<User>[]>([]);
  const [parsedPreviewSoal, setParsedPreviewSoal] = useState<any[]>([]);
  const [importing, setImporting] = useState<boolean>(false);
  const [importResultMsg, setImportResultMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // General Notification
  const [actionError, setActionError] = useState<string | null>(null);

  // Subscribe to Google Auth changes
  useEffect(() => {
    const unsub = subscribeGoogleAuth((state) => {
      setAuthState(state);
      if (state.isConnected) {
        fetchDriveFiles();
      }
    });
    return () => unsub();
  }, []);

  // Fetch local CBT data
  useEffect(() => {
    loadCBTData();
  }, []);

  const loadCBTData = async () => {
    try {
      // Sync Google Apps Script URL from server if not set locally
      syncGasConfigFromServer().then((serverUrl) => {
        if (serverUrl && !gasUrl) {
          setGasUrlState(serverUrl);
        }
      });

      const [resSiswa, resUjian, resRiwayat, resMateri, resKelas, resKategori, resProgram] = await Promise.all([
        fetch('/api/users').then((r) => r.json()).catch(() => []),
        fetch('/api/ujians').then((r) => r.json()).catch(() => []),
        fetch('/api/riwayat').then((r) => r.json()).catch(() => []),
        fetch('/api/materi').then((r) => r.json()).catch(() => []),
        fetch('/api/kelas').then((r) => r.json()).catch(() => []),
        fetch('/api/kategori').then((r) => r.json()).catch(() => []),
        fetch('/api/program-unggulan').then((r) => r.json()).catch(() => []),
      ]);

      const allUsers: User[] = Array.isArray(resSiswa) ? resSiswa : [];
      const siswaList = allUsers.filter((u) => u.role === 'siswa');
      const guruList = allUsers.filter((u) => u.role === 'guru');
      const adminList = allUsers.filter((u) => u.role === 'admin');
      setStudents(siswaList);
      setGurus(guruList);
      setAdmins(adminList);

      const ujianList: Ujian[] = Array.isArray(resUjian) ? resUjian : [];
      setUjians(ujianList);
      if (ujianList.length > 0) {
        setSelectedExamId(ujianList[0].id);
        setImportTargetExamId(ujianList[0].id);
      }

      setRiwayats(Array.isArray(resRiwayat) ? resRiwayat : []);
      setMateris(Array.isArray(resMateri) ? resMateri : []);
      setKelases(Array.isArray(resKelas) ? resKelas : []);
      setKategoris(Array.isArray(resKategori) ? resKategori : []);
      setPrograms(Array.isArray(resProgram) ? resProgram : []);
    } catch (e) {
      console.error('Error loading CBT local data:', e);
    }
  };

  // Google Apps Script Handlers
  const handleSaveGasUrl = (url: string) => {
    setGasUrlState(url);
    setGasWebAppUrl(url);
    setGasTestResult(null);
  };

  const handleToggleGasAutoSync = () => {
    const next = !gasAutoSync;
    setGasAutoSyncState(next);
    setGasAutoSyncEnabled(next);
  };

  const handleTestGasConnection = async () => {
    setTestingGas(true);
    setGasTestResult(null);
    try {
      const res = await testGasConnection(gasUrl);
      setGasTestResult(res);
    } catch (err: any) {
      setGasTestResult({
        success: false,
        message: err.message || 'Gagal menghubungi Google Apps Script.',
        latencyMs: 0,
      });
    } finally {
      setTestingGas(false);
    }
  };

  const handleCopyGasCode = () => {
    const code = generateCompleteGoogleAppsScriptCode();
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 3000);
  };

  const handleBatchSyncToGas = async () => {
    setBatchSyncingGas(true);
    setGasSyncMsg(null);
    try {
      const res = await batchSyncAllToGas({
        students,
        gurus,
        admins,
        ujians,
        riwayats,
        materis,
        kelases,
        kategoris,
        programs,
      });
      if (res.status === 'success') {
        setGasSyncMsg({
          type: 'success',
          text: `Batch Sync Berhasil! Semua data CBT (${students.length} Siswa, ${gurus.length} Guru, ${ujians.length} Ujian, ${riwayats.length} Nilai) telah disinkronkan ke Spreadsheet.`,
        });
      } else {
        setGasSyncMsg({
          type: 'error',
          text: res.message || 'Gagal sinkronisasi data.',
        });
      }
    } catch (err: any) {
      setGasSyncMsg({
        type: 'error',
        text: err.message || 'Gagal melakukan sinkronisasi massal ke Google Apps Script.',
      });
    } finally {
      setBatchSyncingGas(false);
    }
  };

  const handleSendTestRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestSending(true);
    setTestSendResult(null);
    try {
      let sampleData: any = {};
      if (testRecordType === 'DB_HASIL_UJIAN') {
        sampleData = {
          id: `hasil_test_${Date.now()}`,
          created_at: new Date().toISOString(),
          ujian_id: ujians[0]?.id || 'ujian_demo_1',
          judul_ujian: ujians[0]?.judul || 'Simulasi Ujian Realtime CBT',
          siswa_id: students[0]?.id || 'siswa_demo_1',
          siswa_nis: students[0]?.nis_nip || '2026001',
          siswa_nama: students[0]?.nama || 'Ahmad Fauzi (Tes Realtime)',
          siswa_kelas: students[0]?.kelas || 'XII MIPA 1',
          skor_objektif: 85,
          skor_essai: 10,
          total_skor: 95,
          kkm: 75,
          status_kelulusan: 'TUNTAS',
          predikat: 'A',
          durasi_detik: 1800,
          status_essai: 'selesai',
          catatan_guru: 'Hasil tes pengiriman realtime otomatis dari panel CBT Pro.',
          percobaan_ke: 1,
        };
      } else {
        sampleData = {
          id: `siswa_test_${Date.now()}`,
          created_at: new Date().toISOString(),
          nis_nip: `NIS-${Math.floor(100000 + Math.random() * 900000)}`,
          nama: 'Budi Santoso (Tes Realtime)',
          kelas: 'XII MIPA 2',
          email: 'budi.realtime@sekolah.sch.id',
          nomor_telepon: '081234567890',
          status_akses: 'aktif',
          role: 'siswa',
          password_default: 'siswa123',
          total_ujian: 1,
          rata_rata_nilai: 88,
          jumlah_tuntas: 1,
          jumlah_remedial: 0,
          tags: 'Pendaftar Baru, Tes Realtime',
        };
      }

      const res = await sendToGasWebhook('insert', testRecordType, sampleData, e);
      setTestSendResult(res);
    } catch (err: any) {
      setTestSendResult({
        status: 'error',
        message: err.message || 'Gagal mengirim data tes.',
      });
    } finally {
      setTestSending(false);
    }
  };

  const fetchDriveFiles = async () => {
    setLoadingDrive(true);
    setActionError(null);
    try {
      const files = await listSpreadsheets();
      setDriveFiles(files);
    } catch (err: any) {
      console.error('Error fetching spreadsheets:', err);
      setActionError(err.message || 'Gagal mengambil daftar Google Sheets dari Drive.');
    } finally {
      setLoadingDrive(false);
    }
  };

  const handleConnectGoogle = async () => {
    setConnecting(true);
    setActionError(null);
    try {
      await googleSignIn();
      await fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal menghubungkan Google Account.');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    const confirm = window.confirm('Apakah Anda yakin ingin memutuskan sambungan dari Google Sheets?');
    if (!confirm) return;
    await logoutGoogle();
    setDriveFiles([]);
  };

  // Helper to extract Spreadsheet ID from standard Google Sheet URL or raw ID
  const extractSpreadsheetId = (input: string): string => {
    const match = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) return match[1];
    return input.trim();
  };

  /* =========================================================================
     EXPORTERS
     ========================================================================= */

  const handleExportSiswa = async () => {
    setExporting('siswa');
    setActionError(null);
    setExportSuccess(null);
    try {
      const res = await exportSiswaToGoogleSheets(students);
      setExportSuccess({
        title: `Data ${res.count} Siswa Berhasil Diekspor ke Google Sheets`,
        url: res.spreadsheetUrl,
      });
      fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal mengekspor data siswa ke Google Sheets.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportHasilUjian = async () => {
    const ujian = ujians.find((u) => u.id === selectedExamId);
    if (!ujian) {
      setActionError('Pilih ujian yang ingin diekspor hasilnya.');
      return;
    }

    setExporting('hasil');
    setActionError(null);
    setExportSuccess(null);
    try {
      const examResults = riwayats.filter((r) => r.ujian_id === ujian.id);
      const res = await exportHasilUjianToGoogleSheets(ujian.judul, ujian.kkm || 75, examResults);
      setExportSuccess({
        title: `Hasil & Nilai Ujian "${ujian.judul}" (${res.count} Peserta) Diekspor`,
        url: res.spreadsheetUrl,
      });
      fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal mengekspor hasil ujian ke Google Sheets.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportBankSoal = async () => {
    const ujian = ujians.find((u) => u.id === selectedExamId);
    if (!ujian) {
      setActionError('Pilih paket ujian untuk diekspor butir soalnya.');
      return;
    }

    setExporting('soal');
    setActionError(null);
    setExportSuccess(null);
    try {
      const res = await exportBankSoalToGoogleSheets(ujian);
      setExportSuccess({
        title: `Bank Soal "${ujian.judul}" (${res.count} Butir Soal) Berhasil Diekspor`,
        url: res.spreadsheetUrl,
      });
      fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal mengekspor bank soal ke Google Sheets.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportMateri = async () => {
    setExporting('materi');
    setActionError(null);
    setExportSuccess(null);
    try {
      const res = await exportMateriToGoogleSheets(materis);
      setExportSuccess({
        title: `Daftar ${res.count} Materi Pembelajaran Diekspor ke Google Sheets`,
        url: res.spreadsheetUrl,
      });
      fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal mengekspor materi pembelajaran ke Google Sheets.');
    } finally {
      setExporting(null);
    }
  };

  /* =========================================================================
     TEMPLATES CREATOR
     ========================================================================= */

  const handleCreateStudentTemplate = async () => {
    setExporting('template_siswa');
    setActionError(null);
    try {
      const headers = ['No', 'NIS', 'Nama Siswa', 'Kelas', 'Email', 'Status Akses', 'Password'];
      const sampleRows = [
        headers,
        [1, '2024001', 'Ahmad Fauzi', 'XII MIPA 1', 'ahmad.fauzi@sekolah.sch.id', 'aktif', 'siswa123'],
        [2, '2024002', 'Bella Safitri', 'XII MIPA 1', 'bella.safitri@sekolah.sch.id', 'aktif', 'siswa123'],
        [3, '2024003', 'Citra Kirana', 'XII MIPA 2', 'citra.kirana@sekolah.sch.id', 'aktif', 'siswa123'],
        [4, '2024004', 'Doni Pratama', 'XII IPS 1', 'doni.pratama@sekolah.sch.id', 'pending', 'siswa123'],
      ];

      const res = await createSpreadsheetWithData('Template Impor Data Siswa CBT', [
        { title: 'Data Siswa', rows: sampleRows },
      ]);

      setExportSuccess({
        title: 'Template Data Siswa Baru Berhasil Dibuat di Google Drive Anda!',
        url: res.spreadsheetUrl,
      });
      fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal membuat template siswa.');
    } finally {
      setExporting(null);
    }
  };

  const handleCreateSoalTemplate = async () => {
    setExporting('template_soal');
    setActionError(null);
    try {
      const headers = [
        'No',
        'Tipe Soal',
        'Bobot Poin',
        'Pertanyaan',
        'Kunci Jawaban',
        'Pilihan A',
        'Pilihan B',
        'Pilihan C',
        'Pilihan D',
        'Pilihan E',
        'Rubrik Essai',
        'Pembahasan',
      ];
      const sampleRows = [
        headers,
        [
          1,
          'Pilihan Ganda',
          2,
          'Organel sel yang berfungsi sebagai tempat respirasi sel dan penghasil energi utama adalah...',
          'B',
          'Ribosom',
          'Mitokondria',
          'Badan Golgi',
          'Lisosom',
          'Retikulum Endoplasma',
          '',
          'Mitokondria merupakan powerhouse of the cell tempat sintesis ATP.',
        ],
        [
          2,
          'Pilihan Ganda Kompleks',
          3,
          'Manakah dari pernyataan berikut yang merupakan ciri-ciri Kingdom Fungi? (Pilih semua yang benar)',
          'A, C, D',
          'Bersifat Eukariotik',
          'Memiliki klorofil untuk fotosintesis',
          'Dinding sel tersusun dari zat kitin',
          'Bersifat heterotrof',
          'Bisa bergerak aktif dengan flagela',
          '',
          'Fungi eukariotik, berdinding kitin, tidak berklorofil (heterotrof).',
        ],
        [
          3,
          'Essai',
          5,
          'Jelaskan perbedaan mendasar antara pembelahan sel secara Mitosis dan Meiosis beserta fungsinya!',
          '',
          '',
          '',
          '',
          '',
          '',
          'Poin 5: Menjelaskan jumlah sel anakan, sifat kromosom (2n vs n), lokasi terjadi, dan fungsi reproduksi/pertumbuhan.',
          'Mitosis menghasilkan 2 sel diploid untuk regenerasi; Meiosis menghasilkan 4 sel haploid untuk gametogenesis.',
        ],
      ];

      const res = await createSpreadsheetWithData('Template Impor Bank Soal CBT', [
        { title: 'Butir Soal', rows: sampleRows },
      ]);

      setExportSuccess({
        title: 'Template Bank Soal Berhasil Dibuat di Google Drive Anda!',
        url: res.spreadsheetUrl,
      });
      fetchDriveFiles();
    } catch (err: any) {
      setActionError(err.message || 'Gagal membuat template bank soal.');
    } finally {
      setExporting(null);
    }
  };

  /* =========================================================================
     IMPORTER LOGIC
     ========================================================================= */

  const handleInspectSpreadsheet = async (sheetId: string) => {
    setLoadingPreview(true);
    setActionError(null);
    setPreviewMetadata(null);
    setPreviewRows([]);
    setParsedPreviewSiswa([]);
    setParsedPreviewSoal([]);
    setImportResultMsg(null);

    try {
      const meta = await getSpreadsheetMetadata(sheetId);
      setPreviewMetadata(meta);
      if (meta.sheets.length > 0) {
        const firstTab = meta.sheets[0].title;
        setSelectedSheetTab(firstTab);
        await loadSheetTabValues(sheetId, firstTab);
      }
    } catch (err: any) {
      setActionError(err.message || 'Gagal membaca metadata Google Spreadsheet.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const loadSheetTabValues = async (sheetId: string, tabName: string) => {
    setLoadingPreview(true);
    try {
      const values = await readSheetValues(sheetId, `'${tabName}'!A1:Z100`);
      setPreviewRows(values);

      if (importTargetType === 'siswa') {
        const parsed = parseSiswaFromSheetValues(values);
        setParsedPreviewSiswa(parsed.validStudents);
      } else {
        const parsed = parseSoalFromSheetValues(values, importTargetExamId || 'preview');
        setParsedPreviewSoal(parsed.validSoals);
      }
    } catch (err: any) {
      setActionError(err.message || 'Gagal mengambil baris nilai dari tab spreadsheet.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmImport = async () => {
    const confirmed = window.confirm(
      importTargetType === 'siswa'
        ? `Apakah Anda yakin ingin mengimpor ${parsedPreviewSiswa.length} data siswa dari Google Sheets ke dalam sistem CBT?`
        : `Apakah Anda yakin ingin mengimpor ${parsedPreviewSoal.length} butir soal ke dalam ujian terpilih?`
    );
    if (!confirmed) return;

    setImporting(true);
    setImportResultMsg(null);

    try {
      if (importTargetType === 'siswa') {
        if (parsedPreviewSiswa.length === 0) {
          throw new Error('Tidak ada data siswa valid yang ditemukan untuk diimpor.');
        }

        // Send to backend batch register / import API
        const res = await fetch('/api/admin/siswa/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ students: parsedPreviewSiswa }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Gagal menyimpan data siswa ke database.');
        }

        setImportResultMsg({
          type: 'success',
          text: `Berhasil mengimpor ${parsedPreviewSiswa.length} siswa langsung dari Google Sheets!`,
        });
        loadCBTData();
        if (onSyncComplete) onSyncComplete();
      } else {
        if (parsedPreviewSoal.length === 0) {
          throw new Error('Tidak ada butir soal valid yang ditemukan untuk diimpor.');
        }
        if (!importTargetExamId) {
          throw new Error('Pilih paket ujian tujuan terlebih dahulu.');
        }

        // Fetch current exam first to append or replace
        const examRes = await fetch(`/api/ujians/${importTargetExamId}`);
        const currentExam: Ujian = await examRes.json();

        const combinedSoal = [...(currentExam.list_soal || []), ...parsedPreviewSoal].map((s, idx) => ({
          ...s,
          ujian_id: importTargetExamId,
          nomor_soal: idx + 1,
        }));

        const updateRes = await fetch(`/api/ujians/${importTargetExamId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...currentExam,
            total_soal: combinedSoal.length,
            list_soal: combinedSoal,
          }),
        });

        if (!updateRes.ok) {
          throw new Error('Gagal memperbarui butir soal pada ujian.');
        }

        setImportResultMsg({
          type: 'success',
          text: `Berhasil mengimpor ${parsedPreviewSoal.length} butir soal ke ujian "${currentExam.judul}"!`,
        });
        loadCBTData();
        if (onSyncComplete) onSyncComplete();
      }
    } catch (err: any) {
      setImportResultMsg({
        type: 'error',
        text: err.message || 'Gagal melakukan sinkronisasi impor data.',
      });
    } finally {
      setImporting(false);
    }
  };

  const filteredDriveFiles = driveFiles.filter((f) =>
    f.name.toLowerCase().includes(searchDrive.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* HEADER INTEGRATION STATUS BANNER */}
      <div className="bg-linear-to-r from-emerald-600 via-teal-600 to-cyan-700 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-lg shrink-0">
              <FileSpreadsheet className="w-8 h-8 text-emerald-200" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/30 backdrop-blur-md text-emerald-100 text-xs font-semibold mb-2">
                <Cloud className="w-3.5 h-3.5" />
                <span>Google Workspace Sheets & Drive Integration</span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white">
                Pusat Sinkronisasi Google Sheets
              </h2>
              <p className="text-emerald-100 text-xs md:text-sm mt-1 max-w-2xl leading-relaxed">
                Kelola, ekspor nilai ujian siswa, impor butir bank soal, dan sinkronkan data sekolah secara langsung ke spreadsheet Google Drive Anda.
              </p>
            </div>
          </div>

          {/* Account Status Badge / Connect Button */}
          <div className="shrink-0">
            {authState.isConnected ? (
              <div className="bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl p-3.5 flex items-center gap-3">
                {authState.photoURL ? (
                  <img
                    src={authState.photoURL}
                    alt={authState.displayName || 'Google'}
                    className="w-10 h-10 rounded-full border border-white/40 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-white text-sm">
                    {authState.displayName?.charAt(0) || 'G'}
                  </div>
                )}
                <div className="text-left">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Terhubung ke Google</span>
                  </div>
                  <div className="text-[11px] text-emerald-100 font-mono truncate max-w-[180px]">
                    {authState.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDisconnectGoogle}
                  title="Putuskan sambungan Google"
                  className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all ml-1 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={connecting}
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-white text-slate-900 font-bold text-xs shadow-lg hover:bg-slate-50 transition-all transform active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>{connecting ? 'Menghubungkan Akun...' : 'Hubungkan Google Account'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ERROR ALERT */}
      {actionError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUCCESS EXPORT POPUP NOTIFICATION */}
      {exportSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3 animate-in fade-in duration-200 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="font-bold">{exportSuccess.title}</div>
              <div className="text-emerald-700 text-[11px]">
                Spreadsheet baru telah disimpan otomatis pada Google Drive Anda.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={exportSuccess.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 shadow-xs transition-all cursor-pointer"
            >
              <span>Buka di Google Sheets</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setExportSuccess(null)}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MASTER DATABASE CREATOR & SYNC CARD */}
      <div className="bg-white rounded-3xl p-6 border-2 border-emerald-500/30 shadow-lg shadow-emerald-500/5 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Full-Stack Master Database Spreadsheet</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">
              Database Utama CBT di Google Sheets (12 Tabel Relasional Terpisah)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Membuat satu file Google Spreadsheet terstruktur di Google Drive Anda dengan 12 worksheet terpisah:
              <strong className="text-slate-800 ml-1">DB_SISWA</strong>, <strong className="text-slate-800">DB_GURU</strong>, <strong className="text-slate-800">DB_ADMIN</strong>, <strong className="text-slate-800">DB_UJIAN</strong>, <strong className="text-slate-800">DB_BANK_SOAL</strong>, <strong className="text-slate-800">DB_HASIL_UJIAN</strong>, <strong className="text-slate-800">DB_MATERI</strong>, <strong className="text-slate-800">DB_KELAS</strong>, <strong className="text-slate-800">DB_KATEGORI_UJIAN</strong>, <strong className="text-slate-800">DB_PROGRAM_UNGGULAN</strong>, <strong className="text-slate-800">DB_MARKETPLACE</strong>, dan <strong className="text-slate-800">CONFIG_SISTEM</strong>. Setiap tabel memiliki kolom wajib <code className="bg-slate-100 px-1 py-0.5 rounded text-emerald-700 font-mono">ID_Unik</code> &amp; <code className="bg-slate-100 px-1 py-0.5 rounded text-emerald-700 font-mono">Timestamp_Waktu</code> pada Baris 1.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold">
                <Users className="w-3 h-3 text-emerald-600" />
                <span>{students.length} Siswa</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold">
                <BookOpen className="w-3 h-3 text-blue-600" />
                <span>{ujians.length} Paket Ujian</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold">
                <Award className="w-3 h-3 text-amber-600" />
                <span>{riwayats.length} Rekap Nilai</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold">
                <Layers className="w-3 h-3 text-purple-600" />
                <span>{materis.length} Materi</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-lg text-[11px] font-bold">
                <Database className="w-3 h-3 text-emerald-600" />
                <span>12 Worksheet Relasional</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0 w-full lg:w-auto">
            {masterSheetUrl && (
              <a
                href={masterSheetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-all cursor-pointer"
              >
                <span>Buka Master Database</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              </a>
            )}

            <button
              type="button"
              onClick={handleCreateMasterDb}
              disabled={creatingMaster || !authState.isConnected}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition-all transform active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className={`w-4 h-4 ${creatingMaster ? 'animate-spin' : ''}`} />
              <span>{creatingMaster ? 'Membuat Master Database...' : masterSheetId ? 'Buat Ulang / Sinkron Master' : '⚡ Buat Master Database di Drive'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* NAVIGATION SUB-TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('explorer')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === 'explorer'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <FolderOpen className="w-4 h-4" />
          <span>Drive Sheets Explorer ({driveFiles.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gas_webhook')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer relative ${
            activeTab === 'gas_webhook'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
              : 'bg-white text-indigo-700 hover:bg-indigo-50 border border-indigo-200'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
          <span>⚡ Apps Script Realtime API &amp; Webhook</span>
          {gasUrl && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('export')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === 'export'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Ekspor ke Google Sheets</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('import')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === 'import'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Impor dari Google Sheets</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('templates')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === 'templates'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Template Spreadsheet</span>
        </button>
      </div>

      {/* TAB: GOOGLE APPS SCRIPT (GAS) REALTIME WEBHOOK & ENGINE */}
      {activeTab === 'gas_webhook' && (
        <div className="space-y-6">
          {/* Main GAS Header Banner */}
          <div className="bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-indigo-800/40 relative overflow-hidden">
            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-bold">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Real-time REST &amp; Webhook Synchronization Engine</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Koneksi Real-time Google Apps Script (GAS)
                </h2>
                <p className="text-xs sm:text-sm text-indigo-200/90 leading-relaxed">
                  Hubungkan CBT Pro ke Google Spreadsheet secara realtime menggunakan <strong>Google Apps Script Web App</strong>. Seluruh proses input data siswa, hasil ujian, bank soal, materi, dan rekap otomatis tersimpan ke spreadsheet tanpa perlu reload halaman (<code className="bg-indigo-900/60 px-1 py-0.5 rounded text-amber-300 font-mono">e.preventDefault()</code>).
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-900/50 border border-indigo-700/60 rounded-xl text-xs font-bold text-indigo-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Tanpa Kuota OAuth Pop-up</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-900/50 border border-indigo-700/60 rounded-xl text-xs font-bold text-indigo-200">
                    <Activity className="w-3.5 h-3.5 text-amber-400" />
                    <span>CORS-Ready ContentService</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-900/50 border border-indigo-700/60 rounded-xl text-xs font-bold text-indigo-200">
                    <Database className="w-3.5 h-3.5 text-blue-400" />
                    <span>12 Tabel Relasional Otomatis</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={handleCopyGasCode}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all transform active:scale-95 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-950" /> : <Copy className="w-4 h-4 text-slate-950" />}
                  <span>{copiedCode ? '✓ KODE DISALIN KE CLIPBOARD!' : '1-Klik Salin Kode Google Apps Script (Code.gs)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleBatchSyncToGas}
                  disabled={batchSyncingGas || !gasUrl}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all transform active:scale-95 cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw className={`w-4 h-4 ${batchSyncingGas ? 'animate-spin' : ''}`} />
                  <span>{batchSyncingGas ? 'Menyinkronkan Semua Data...' : '⚡ Full Batch Sync ke Spreadsheet'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Sync notification message */}
          {gasSyncMsg && (
            <div
              className={`p-4 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 animate-fadeIn ${
                gasSyncMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border-rose-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {gasSyncMsg.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <span>{gasSyncMsg.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setGasSyncMsg(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 2-COLUMN GRID: CONFIGURATION & LIVE TESTER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN: URL CONFIGURATION & STATUS */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                      <Link2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">URL Google Apps Script Web App</h3>
                      <p className="text-[11px] text-slate-500">Deployment URL berakhiran <code className="text-indigo-600 font-mono">/exec</code></p>
                    </div>
                  </div>

                  {/* Auto-sync Switch */}
                  <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-600">Auto-Sync on Submit:</span>
                    <button
                      type="button"
                      onClick={handleToggleGasAutoSync}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                        gasAutoSync ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          gasAutoSync ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={gasUrl}
                      onChange={(e) => handleSaveGasUrl(e.target.value)}
                      placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                      className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 focus:border-indigo-500 focus:bg-white rounded-xl text-xs font-mono text-slate-800 transition-all outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleTestGasConnection}
                      disabled={testingGas || !gasUrl.trim()}
                      className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Activity className={`w-3.5 h-3.5 ${testingGas ? 'animate-spin' : ''}`} />
                      <span>{testingGas ? 'Menguji...' : 'Tes Koneksi'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Setiap kali Anda menekan tombol submit form (pendaftaran siswa, penyerahan jawaban ujian CBT, simpan materi), data langsung dikirimkan ke URL ini.
                  </p>
                </div>

                {/* Connection Test Result Box */}
                {gasTestResult && (
                  <div
                    className={`p-4 rounded-2xl border text-xs space-y-2 animate-fadeIn ${
                      gasTestResult.success
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-rose-50 border-rose-200 text-rose-950'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold">
                        {gasTestResult.success ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-600" />
                        )}
                        <span>{gasTestResult.success ? 'Status: TERHUBUNG PRIMA' : 'Status: GAGAL TERHUBUNG'}</span>
                      </div>
                      {gasTestResult.latencyMs > 0 && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/80 border font-bold">
                          ⚡ {gasTestResult.latencyMs} ms
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed opacity-90">{gasTestResult.message}</p>

                    {gasTestResult.tables && gasTestResult.tables.length > 0 && (
                      <div className="pt-2 border-t border-emerald-200/80">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-1">
                          Worksheet Terdeteksi di Spreadsheet ({gasTestResult.tables.length}):
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {gasTestResult.tables.map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 bg-white rounded-md text-[10px] font-mono font-bold text-emerald-800 border border-emerald-200"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP-BY-STEP DEPLOYMENT GUIDE */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Panduan 4 Langkah Pasang Google Apps Script</span>
                  </h4>

                  <div className="space-y-2.5 text-xs text-slate-600">
                    <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <div>
                        <p className="font-bold text-slate-800">Buka Spreadsheet &amp; Apps Script Editor</p>
                        <p className="text-[11px] text-slate-500">
                          Buka Google Spreadsheet target Anda &rarr; Klik menu <strong>Ekstensi (Extensions)</strong> &rarr; <strong>Apps Script</strong>.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <div>
                        <p className="font-bold text-slate-800">Tempel Kode Google Apps Script</p>
                        <p className="text-[11px] text-slate-500">
                          Hapus kode default di file <code className="font-mono bg-white px-1 border rounded">Code.gs</code>, lalu klik tombol <strong>Salin Kode GAS</strong> di atas dan Paste seluruh kode. Tekan <strong>Simpan (Ctrl+S)</strong>.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <div>
                        <p className="font-bold text-slate-800">Terapkan Sebagai Web App (New Deployment)</p>
                        <p className="text-[11px] text-slate-500">
                          Klik tombol biru <strong>Deploy (Terapkan)</strong> di kanan atas &rarr; Pilih <strong>New deployment (Penerapan baru)</strong> &rarr; Pilih jenis: <strong>Web app (Aplikasi web)</strong>.
                        </p>
                        <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                          <span className="p-1.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-lg">
                            <strong>Execute as:</strong> Me (email@gmail.com)
                          </span>
                          <span className="p-1.5 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg">
                            <strong>Who has access:</strong> Anyone (Siapa saja)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        4
                      </span>
                      <div>
                        <p className="font-bold text-slate-800">Salin Web App URL ke Kolom Input di Atas</p>
                        <p className="text-[11px] text-slate-500">
                          Salin URL Web App yang dihasilkan (berakhiran <code className="font-mono bg-white px-1 border rounded">/exec</code>), tempel di kolom atas, lalu tekan <strong>Tes Koneksi</strong>.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: LIVE DATA TESTER & SCRIPT PREVIEW */}
            <div className="lg:col-span-5 space-y-6">
              {/* LIVE TESTER FORM (e.preventDefault test) */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                    <Play className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Uji Coba Pengiriman Data Realtime</h3>
                    <p className="text-[11px] text-slate-500">Kirim data simulasi tanpa reload halaman (e.preventDefault)</p>
                  </div>
                </div>

                <form onSubmit={handleSendTestRecord} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Pilih Tabel Tujuan Spreadsheet:
                    </label>
                    <select
                      value={testRecordType}
                      onChange={(e) => setTestRecordType(e.target.value as CBTTableName)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:border-indigo-500 outline-none"
                    >
                      <option value="DB_HASIL_UJIAN">DB_HASIL_UJIAN (Simulasi Rekap Nilai Ujian Siswa)</option>
                      <option value="DB_SISWA">DB_SISWA (Simulasi Pendaftaran Akun Siswa Baru)</option>
                      <option value="DB_MATERI">DB_MATERI (Simulasi Publikasi Modul Pembelajaran)</option>
                      <option value="DB_BANK_SOAL">DB_BANK_SOAL (Simulasi Input Butir Soal Baru)</option>
                    </select>
                  </div>

                  <div className="p-3 bg-slate-950 rounded-xl text-slate-300 font-mono text-[11px] space-y-1">
                    <div className="text-slate-500">// Payload yang akan dikirim secara asynchronous:</div>
                    <div className="text-amber-400 font-bold">action: "insert"</div>
                    <div className="text-blue-400">table: "{testRecordType}"</div>
                    <div className="text-emerald-400">method: POST (fetch with text/plain)</div>
                    <div className="text-slate-400">behavior: e.preventDefault() (Zero Page Refresh)</div>
                  </div>

                  <button
                    type="submit"
                    disabled={testSending || !gasUrl}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Send className={`w-4 h-4 ${testSending ? 'animate-bounce' : ''}`} />
                    <span>{testSending ? 'Mengirim Data ke Spreadsheet...' : `Kirim Data Tes ke ${testRecordType}`}</span>
                  </button>
                </form>

                {/* Test Result Output Box */}
                {testSendResult && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs space-y-1.5 animate-fadeIn ${
                      testSendResult.status === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-rose-50 border-rose-200 text-rose-950'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      {testSendResult.status === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                      )}
                      <span>
                        {testSendResult.status === 'success'
                          ? '✓ Data Berhasil Masuk ke Google Spreadsheet!'
                          : 'Gagal Mengirim Data'}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed">{testSendResult.message}</p>
                    {testSendResult.id_unik && (
                      <div className="text-[10px] font-mono text-emerald-800">
                        ID Record Tersimpan: <strong>{testSendResult.id_unik}</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* CODE.GS QUICK SNIPPET PREVIEW */}
              <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 text-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Code className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Preview Code.gs (doPost &amp; doGet)</h4>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyGasCode}
                    className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedCode ? 'Tersalin!' : 'Salin'}</span>
                  </button>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl font-mono text-[10px] text-slate-300 max-h-56 overflow-y-auto leading-relaxed border border-slate-800 space-y-1">
                  <div className="text-slate-500">// Penanganan POST Realtime &amp; CORS</div>
                  <div className="text-blue-400">function doPost(e) &#123;</div>
                  <div className="text-slate-300 pl-3">var payload = JSON.parse(e.postData.contents);</div>
                  <div className="text-slate-300 pl-3">var sheet = getOrCreateSheet(ss, payload.table);</div>
                  <div className="text-emerald-400 pl-3">sheet.appendRow(mapObjectToRow(payload.data));</div>
                  <div className="text-amber-400 pl-3">return ContentService.createTextOutput(JSON.stringify(&#123; status: 'success' &#125;));</div>
                  <div className="text-blue-400">&#125;</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: GOOGLE DRIVE SHEETS EXPLORER */}
      {activeTab === 'explorer' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari file Google Spreadsheet di Drive Anda..."
                value={searchDrive}
                onChange={(e) => setSearchDrive(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={fetchDriveFiles}
                disabled={loadingDrive || !authState.isConnected}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingDrive ? 'animate-spin' : ''}`} />
                <span>Refresh Drive</span>
              </button>
              <a
                href="https://docs.google.com/spreadsheets/u/0/create"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Buat Sheet Baru</span>
              </a>
            </div>
          </div>

          {!authState.isConnected ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                <FileSpreadsheet className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Google Drive Belum Terhubung</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-6">
                Hubungkan Google Account Anda untuk melihat, membuka, dan mengelola semua file Google Spreadsheet CBT di Google Drive secara langsung.
              </p>
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={connecting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                <Cloud className="w-4 h-4" />
                <span>{connecting ? 'Menghubungkan...' : 'Hubungkan Akun Google Sekarang'}</span>
              </button>
            </div>
          ) : loadingDrive ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500">Memuat berkas spreadsheet dari Google Drive...</p>
            </div>
          ) : filteredDriveFiles.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs">
              Tidak ditemukan file Google Spreadsheet di akun Drive Anda yang sesuai dengan pencarian.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDriveFiles.map((file) => (
                <div
                  key={file.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 text-xs truncate" title={file.name}>
                        {file.name}
                      </h4>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
                        <Clock className="w-3 h-3" />
                        <span>
                          {file.modifiedTime
                            ? new Date(file.modifiedTime).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '-'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDriveFile(file);
                        setActiveTab('import');
                        handleInspectSpreadsheet(file.id);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Impor Data</span>
                    </button>

                    <a
                      href={file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      <span>Buka Sheet</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXPORT CBT DATA TO GOOGLE SHEETS */}
      {activeTab === 'export' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Ekspor Hasil & Nilai Ujian */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Ekspor Nilai & Hasil Ujian Siswa
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Buat laporan spreadsheet komprehensif berisi rekap nilai, durasi, status ketuntasan KKM, dan ringkasan statistik kelas.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Pilih Paket Ujian
                  </label>
                  <select
                    value={selectedExamId}
                    onChange={(e) => setSelectedExamId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
                  >
                    {ujians.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.judul} ({u.mata_pelajaran} - {u.kelas_target})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-[11px] text-blue-800 space-y-1">
                  <div>
                    Total Peserta: <strong>{riwayats.filter((r) => r.ujian_id === selectedExamId).length} Siswa</strong>
                  </div>
                  <div>Format Sheet: Rekap Siswa + Tab Analisis Statistik KKM</div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportHasilUjian}
              disabled={exporting === 'hasil' || !selectedExamId}
              className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exporting === 'hasil' ? 'Mengekspor ke Google Sheets...' : 'Ekspor Rekap Nilai ke Google Sheets'}</span>
            </button>
          </div>

          {/* Card 2: Ekspor Data Siswa */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Ekspor Database Siswa
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Simpan seluruh data profil siswa terdaftar, NIS, kelas, email, status akun, dan ringkasan keaktifan ujian ke spreadsheet.
              </p>

              <div className="mt-4 p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl text-[11px] text-emerald-800 space-y-1">
                <div>
                  Total Siswa Terdaftar: <strong>{students.length} Siswa</strong>
                </div>
                <div>Status: {students.filter((s) => s.status_akses !== 'pending').length} Aktif, {students.filter((s) => s.status_akses === 'pending').length} Pending</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportSiswa}
              disabled={exporting === 'siswa' || students.length === 0}
              className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exporting === 'siswa' ? 'Mengekspor Siswa...' : `Ekspor ${students.length} Siswa ke Google Sheets`}</span>
            </button>
          </div>

          {/* Card 3: Ekspor Bank Soal */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Ekspor Butir Bank Soal Ujian
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Ekspor butir pertanyaan, opsi pilihan ganda A-E, kunci jawaban, rubrik penilaian essai, dan pembahasan ujian ke Google Sheets.
              </p>

              <div className="mt-4">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Pilih Paket Ujian
                </label>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500"
                >
                  {ujians.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.judul} ({(u.list_soal || []).length} Soal)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportBankSoal}
              disabled={exporting === 'soal' || !selectedExamId}
              className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exporting === 'soal' ? 'Mengekspor Bank Soal...' : 'Ekspor Bank Soal ke Google Sheets'}</span>
            </button>
          </div>

          {/* Card 4: Ekspor Materi Pembelajaran */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Ekspor Materi Pembelajaran
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Buat daftar katalog bahan ajar, modul PDF, slide PPT, dan video materi ke dalam Google Spreadsheet.
              </p>

              <div className="mt-4 p-3 bg-amber-50/70 border border-amber-100 rounded-xl text-[11px] text-amber-800 space-y-1">
                <div>Total Modul & Materi: <strong>{materis.length} Modul</strong></div>
                <div>Format: Tautan URL, Guru Pengunggah, Kelas Target</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportMateri}
              disabled={exporting === 'materi' || materis.length === 0}
              className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exporting === 'materi' ? 'Mengekspor Materi...' : `Ekspor ${materis.length} Materi ke Google Sheets`}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: IMPORT DATA FROM GOOGLE SHEETS */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Konfigurasi Sumber Impor Google Sheets
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Pilih spreadsheet dari Google Drive Anda atau masukkan tautan Google Spreadsheet publik / dibagikan.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Type Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  1. Pilih Jenis Data yang Ingin Diimpor
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setImportTargetType('siswa')}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      importTargetType === 'siswa'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Data Siswa</div>
                      <div className="text-[10px] text-slate-500">NIS, Nama, Kelas, Email</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImportTargetType('soal')}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      importTargetType === 'soal'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Layers className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Butir Bank Soal</div>
                      <div className="text-[10px] text-slate-500">PG, Essai, Kunci, Bobot</div>
                    </div>
                  </button>
                </div>

                {importTargetType === 'soal' && (
                  <div className="mt-4">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Paket Ujian Tujuan Soal
                    </label>
                    <select
                      value={importTargetExamId}
                      onChange={(e) => setImportTargetExamId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                    >
                      {ujians.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.judul} ({u.mata_pelajaran})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Source Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  2. Sumber Berkas Google Spreadsheet
                </label>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setImportSource('picker')}
                      className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                        importSource === 'picker'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Pilih dari Drive
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportSource('url')}
                      className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                        importSource === 'url'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Tautan URL Sheet
                    </button>
                  </div>

                  {importSource === 'picker' ? (
                    <div>
                      {driveFiles.length > 0 ? (
                        <select
                          value={selectedDriveFile?.id || ''}
                          onChange={(e) => {
                            const found = driveFiles.find((f) => f.id === e.target.value);
                            setSelectedDriveFile(found || null);
                            if (found) handleInspectSpreadsheet(found.id);
                          }}
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                        >
                          <option value="">-- Pilih Berkas dari Google Drive --</option>
                          {driveFiles.map((file) => (
                            <option key={file.id} value={file.id}>
                              {file.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="text-xs text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                          {authState.isConnected
                            ? 'Tidak ada file spreadsheet di Drive atau klik Refresh Drive.'
                            : 'Hubungkan Google Account untuk memilih berkas dari Drive.'}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                        value={sheetUrlOrId}
                        onChange={(e) => setSheetUrlOrId(e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const id = extractSpreadsheetId(sheetUrlOrId);
                          if (id) handleInspectSpreadsheet(id);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                      >
                        Buka
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SPREADSHEET PREVIEW AND IMPORT CONFIRMATION */}
          {loadingPreview && (
            <div className="p-8 text-center bg-white rounded-3xl border border-slate-200">
              <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-600 font-medium">Membaca struktur tab & sel Google Sheets...</p>
            </div>
          )}

          {previewMetadata && !loadingPreview && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                    Pratinjau Spreadsheet
                  </div>
                  <h4 className="text-base font-black text-slate-900">{previewMetadata.title}</h4>
                </div>

                {/* Tab Selector */}
                {previewMetadata.sheets.length > 1 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-600">Pilih Lembar Tab:</span>
                    <select
                      value={selectedSheetTab}
                      onChange={(e) => {
                        setSelectedSheetTab(e.target.value);
                        loadSheetTabValues(previewMetadata.id, e.target.value);
                      }}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                    >
                      {previewMetadata.sheets.map((s) => (
                        <option key={s.sheetId} value={s.title}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Data Parsing Summary */}
              {importTargetType === 'siswa' ? (
                <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileCheck className="w-6 h-6 text-emerald-600" />
                    <div>
                      <div className="text-xs font-bold text-emerald-900">
                        {parsedPreviewSiswa.length} Data Siswa Valid Terdeteksi
                      </div>
                      <div className="text-[11px] text-emerald-700">
                        Kolom NIS, Nama, Kelas, dan Surel telah dipetakan secara otomatis.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    disabled={importing || parsedPreviewSiswa.length === 0}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {importing ? 'Mengimpor Data...' : `Impor ${parsedPreviewSiswa.length} Siswa ke CBT`}
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileCheck className="w-6 h-6 text-indigo-600" />
                    <div>
                      <div className="text-xs font-bold text-indigo-900">
                        {parsedPreviewSoal.length} Butir Soal Valid Terdeteksi
                      </div>
                      <div className="text-[11px] text-indigo-700">
                        Pilihan ganda, opsi A-E, kunci jawaban, dan bobot siap dimasukkan ke ujian.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    disabled={importing || parsedPreviewSoal.length === 0}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {importing ? 'Mengimpor Soal...' : `Impor ${parsedPreviewSoal.length} Soal ke Ujian`}
                  </button>
                </div>
              )}

              {/* Status Message */}
              {importResultMsg && (
                <div
                  className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
                    importResultMsg.type === 'success'
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      : 'bg-rose-100 text-rose-900 border border-rose-300'
                  }`}
                >
                  {importResultMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                  )}
                  <span>{importResultMsg.text}</span>
                </div>
              )}

              {/* Table Data Preview */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      {previewRows[0]?.map((cell, cIdx) => (
                        <th key={cIdx} className="px-3 py-2 border-r border-slate-200 last:border-0 truncate max-w-[200px]">
                          {String(cell || `Kolom ${cIdx + 1}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    {previewRows.slice(1, 15).map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 border-r border-slate-100 last:border-0 truncate max-w-[200px]">
                            {String(cell || '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Template Impor Data Siswa</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Buat spreadsheet template resmi berisi kolom NIS, Nama Siswa, Kelas, Email, dan Status yang siap diisi oleh staf tata usaha / guru.
              </p>
              <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-mono text-slate-600">
                NIS | Nama Siswa | Kelas | Email | Status | Password
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreateStudentTemplate}
              disabled={exporting === 'template_siswa'}
              className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{exporting === 'template_siswa' ? 'Membuat Template...' : 'Buat Template Siswa di Google Drive'}</span>
            </button>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Template Impor Bank Soal</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Buat template spreadsheet untuk penulisan soal pilihan ganda, pilihan ganda kompleks, benar-salah, dan uraian lengkap dengan kunci jawaban.
              </p>
              <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-mono text-slate-600">
                No | Tipe Soal | Bobot | Pertanyaan | Kunci | Opsi A-E
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreateSoalTemplate}
              disabled={exporting === 'template_soal'}
              className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{exporting === 'template_soal' ? 'Membuat Template...' : 'Buat Template Bank Soal di Google Drive'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
