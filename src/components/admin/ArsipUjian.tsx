import React, { useEffect, useState } from 'react';
import { KategoriUjian, Kelas, RiwayatPercobaan, Ujian } from '../../types';
import { ExamWorkspace } from '../siswa/ExamWorkspace';
import {
  Archive,
  ArchiveRestore,
  Search,
  Trash2,
  Eye,
  Copy,
  Clock,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  X,
  FileSpreadsheet,
  ArrowLeft,
  Calendar,
  Layers,
  HelpCircle,
  Lock,
  Tag,
  GraduationCap,
  ShieldCheck,
  CheckSquare,
  Square,
  Users,
  Laptop,
  Globe,
} from 'lucide-react';

interface ArsipUjianProps {
  onNavigateToUjian: () => void;
}

export const ArsipUjian: React.FC<ArsipUjianProps> = ({ onNavigateToUjian }) => {
  const [archivedUjians, setArchivedUjians] = useState<Ujian[]>([]);
  const [kategoris, setKategoris] = useState<KategoriUjian[]>([]);
  const [kelases, setKelases] = useState<Kelas[]>([]);
  const [riwayats, setRiwayats] = useState<RiwayatPercobaan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedKategori, setSelectedKategori] = useState<string>('all');
  const [selectedKelas, setSelectedKelas] = useState<string>('all');
  const [selectedModel, setSelectedModel] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'archived_desc' | 'archived_asc' | 'judul_asc'>('archived_desc');

  // Selection for batch actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Preview State
  const [previewExam, setPreviewExam] = useState<Ujian | null>(null);

  // Restore Modal State
  const [restoreModalExam, setRestoreModalExam] = useState<Ujian | null>(null);
  const [restoreStatus, setRestoreStatus] = useState<'aktif' | 'nonaktif'>('aktif');
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Batch Restore Modal State
  const [showBatchRestoreModal, setShowBatchRestoreModal] = useState<boolean>(false);
  const [batchRestoreStatus, setBatchRestoreStatus] = useState<'aktif' | 'nonaktif'>('aktif');

  // Notifications
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const fetchArchivedData = async () => {
    setLoading(true);
    try {
      const [resUjian, resKat, resKelas, resRiwayat] = await Promise.all([
        fetch('/api/ujians?archived=true'),
        fetch('/api/kategori'),
        fetch('/api/kelas'),
        fetch('/api/riwayat'),
      ]);

      const dataUjian = await resUjian.json();
      const dataKat = await resKat.json();
      const dataKelas = await resKelas.json();
      const dataRiwayat = await resRiwayat.json();

      setArchivedUjians(Array.isArray(dataUjian) ? dataUjian : []);
      setKategoris(Array.isArray(dataKat) ? dataKat : []);
      setKelases(Array.isArray(dataKelas) ? dataKelas : []);
      setRiwayats(Array.isArray(dataRiwayat) ? dataRiwayat : []);
    } catch (err) {
      console.error('Error fetching archived exams:', err);
      setErrorMsg('Gagal memuat data arsip ujian.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArchivedData();
  }, []);

  const showNotification = (msg: string, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 5000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 5000);
    }
  };

  // Restore Single Exam
  const handleRestoreExam = async (exam: Ujian, status: 'aktif' | 'nonaktif') => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/ujians/${exam.id}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok) {
        showNotification(
          `Paket Ujian "${exam.judul}" berhasil dipulihkan ke Master Ujian dengan status ${
            status === 'aktif' ? 'Aktif (dapat diakses siswa)' : 'Nonaktif'
          }!`
        );
        setRestoreModalExam(null);
        setSelectedIds((prev) => prev.filter((id) => id !== exam.id));
        fetchArchivedData();
      } else {
        showNotification(data.message || 'Gagal memulihkan ujian', true);
      }
    } catch (err) {
      console.error('Gagal memulihkan ujian:', err);
      showNotification('Terjadi kesalahan saat memulihkan ujian', true);
    } finally {
      setActionLoading(false);
    }
  };

  // Batch Restore
  const handleBatchRestore = async () => {
    if (selectedIds.length === 0) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/ujians/batch-restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, status: batchRestoreStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        showNotification(
          `${selectedIds.length} Paket Ujian berhasil dipulihkan ke Master Ujian dengan status ${
            batchRestoreStatus === 'aktif' ? 'Aktif' : 'Nonaktif'
          }!`
        );
        setSelectedIds([]);
        setShowBatchRestoreModal(false);
        fetchArchivedData();
      } else {
        showNotification(data.message || 'Gagal memulihkan ujian secara massal', true);
      }
    } catch (err) {
      console.error('Gagal batch restore:', err);
      showNotification('Terjadi kesalahan saat memulihkan ujian terpilih', true);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Single Exam
  const handleDeletePermanent = async (id: string, judul: string) => {
    if (
      !window.confirm(
        `PERINGATAN: Hapus permanen paket ujian "${judul}" dari arsip?\nData soal, kunci jawaban, dan konfigurasi ujian ini akan dihapus selamanya dari sistem.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/ujians/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showNotification(`Paket ujian "${judul}" berhasil dihapus permanen dari sistem.`);
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        fetchArchivedData();
      } else {
        showNotification('Gagal menghapus ujian', true);
      }
    } catch (err) {
      console.error('Gagal menghapus ujian:', err);
      showNotification('Terjadi kesalahan saat menghapus ujian', true);
    }
  };

  // Batch Delete
  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `PERINGATAN: Hapus permanen ${selectedIds.length} paket ujian terpilih?\nSemua data soal dan konfigurasi ujian yang dipilih akan dihapus selamanya.`
      )
    ) {
      return;
    }

    setActionLoading(true);
    try {
      await Promise.all(
        selectedIds.map((id) => fetch(`/api/ujians/${id}`, { method: 'DELETE' }))
      );
      showNotification(`${selectedIds.length} paket ujian berhasil dihapus permanen.`);
      setSelectedIds([]);
      fetchArchivedData();
    } catch (err) {
      console.error('Gagal menghapus massal:', err);
      showNotification('Terjadi kesalahan saat menghapus ujian terpilih', true);
    } finally {
      setActionLoading(false);
    }
  };

  // Duplicate from Archive to Active
  const handleDuplicateFromArchive = async (exam: Ujian) => {
    if (
      !window.confirm(
        `Duplikat paket arsip "${exam.judul}" menjadi paket ujian baru di Master Ujian Aktif?`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/ujians/${exam.id}/duplicate`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        showNotification(
          `Paket Ujian "${data.judul}" berhasil diduplikasi ke Master Ujian Aktif (Status: Nonaktif)!`
        );
      } else {
        showNotification(data.message || 'Gagal menduplikasi ujian', true);
      }
    } catch (err) {
      console.error('Gagal menduplikasi ujian:', err);
      showNotification('Terjadi kesalahan saat menduplikasi ujian', true);
    }
  };

  // Selection toggle
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredUjians.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredUjians.map((u) => u.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Filtering & Sorting
  const filteredUjians = archivedUjians
    .filter((u) => {
      const matchSearch =
        u.judul.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.mata_pelajaran.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.token.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.archived_reason && u.archived_reason.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchKategori = selectedKategori === 'all' || u.kategori_id === selectedKategori;
      const matchKelas = selectedKelas === 'all' || u.kelas_target === selectedKelas;
      const effectiveModel = u.model_ujian || (u.drive_pdf_url?.includes('drive.google.com') ? 'google' : 'cbt');
      const matchModel = selectedModel === 'all' || effectiveModel === selectedModel;

      return matchSearch && matchKategori && matchKelas && matchModel;
    })
    .sort((a, b) => {
      if (sortBy === 'archived_desc') {
        const dateA = a.archived_at ? new Date(a.archived_at).getTime() : 0;
        const dateB = b.archived_at ? new Date(b.archived_at).getTime() : 0;
        return dateB - dateA;
      }
      if (sortBy === 'archived_asc') {
        const dateA = a.archived_at ? new Date(a.archived_at).getTime() : 0;
        const dateB = b.archived_at ? new Date(b.archived_at).getTime() : 0;
        return dateA - dateB;
      }
      if (sortBy === 'judul_asc') {
        return a.judul.localeCompare(b.judul);
      }
      return 0;
    });

  // Calculate stats
  const totalArchivedExams = archivedUjians.length;
  const totalArchivedSoal = archivedUjians.reduce((acc, u) => acc + (u.total_soal || u.list_soal?.length || 0), 0);
  const totalLinkedRiwayat = riwayats.filter((r) =>
    archivedUjians.some((u) => u.id === r.ujian_id)
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Navigation */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0 shadow-xs">
            <Archive className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-800">Data Arsip Ujian</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                {totalArchivedExams} Paket Terarsip
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Daftar paket ujian yang telah selesai atau dinonaktifkan dari proses pembelajaran. Ujian di arsip <strong>tidak ditampilkan di halaman siswa</strong> dan dapat dipulihkan sewaktu-waktu kembali ke data ujian aktif.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onNavigateToUjian}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Master Ujian</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="p-1 hover:bg-emerald-100 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="p-1 hover:bg-rose-100 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Paket Terarsip</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {loading ? '...' : totalArchivedExams}
            </div>
            <div className="text-[11px] text-amber-600 font-medium mt-0.5">Disimpan aman</div>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <Archive className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Butir Soal Terarsip</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {loading ? '...' : totalArchivedSoal}
            </div>
            <div className="text-[11px] text-indigo-600 font-medium mt-0.5">PG, B/S, Kompleks, Essai</div>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Riwayat Siswa Terkait</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {loading ? '...' : totalLinkedRiwayat}
            </div>
            <div className="text-[11px] text-blue-600 font-medium mt-0.5">Pengerjaan tersimpan</div>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari judul, mapel, token arsip..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9.5 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Model Filter */}
          <div className="flex items-center gap-1.5">
            <Laptop className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer font-medium"
            >
              <option value="all">Semua Model</option>
              <option value="cbt">🖥️ Model CBT</option>
              <option value="google">📁 Model Google</option>
            </select>
          </div>

          {/* Kategori Filter */}
          <div className="flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedKategori}
              onChange={(e) => setSelectedKategori(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
            >
              <option value="all">Semua Kategori ({kategoris.length})</option>
              {kategoris.map((kat) => (
                <option key={kat.id} value={kat.id}>
                  {kat.nama} ({kat.kode})
                </option>
              ))}
            </select>
          </div>

          {/* Kelas Target Filter */}
          <div className="flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
            >
              <option value="all">Semua Target Kelas</option>
              <option value="Semua Kelas">Semua Kelas</option>
              {kelases.map((k) => (
                <option key={k.id} value={k.nama}>
                  Kelas {k.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right side Sort & Refresh */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
          >
            <option value="archived_desc">Terbaru Diarsipkan</option>
            <option value="archived_asc">Terlama Diarsipkan</option>
            <option value="judul_asc">Nama Ujian (A-Z)</option>
          </select>

          <button
            onClick={fetchArchivedData}
            title="Muat Ulang Data"
            className="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Batch Actions Bar (Visible when items selected) */}
      {selectedIds.length > 0 && (
        <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-3.5 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center justify-center">
              {selectedIds.length}
            </span>
            <span className="text-xs font-bold text-amber-900">
              Paket Ujian dipilih dari arsip
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBatchRestoreModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <ArchiveRestore className="w-3.5 h-3.5" />
              <span>Pulihkan Terpilih</span>
            </button>

            <button
              onClick={handleBatchDelete}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Permanen</span>
            </button>

            <button
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1.5 text-slate-600 hover:bg-amber-100 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Table of Archived Exams */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-slate-400">
            <RotateCcw className="w-8 h-8 animate-spin mx-auto mb-2 text-amber-500" />
            <p className="text-xs font-medium">Memuat data arsip ujian...</p>
          </div>
        ) : filteredUjians.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-100 text-amber-500 flex items-center justify-center mx-auto mb-3 shadow-xs">
              <Archive className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              {searchTerm || selectedKategori !== 'all' || selectedKelas !== 'all'
                ? 'Tidak Ada Ujian yang Cocok'
                : 'Data Arsip Ujian Kosong'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              {searchTerm || selectedKategori !== 'all' || selectedKelas !== 'all'
                ? 'Coba sesuaikan kata kunci pencarian atau filter kategori/kelas yang dipilih.'
                : 'Belum ada paket ujian yang diarsipkan. Anda dapat mengarsipkan ujian yang sudah selesai dari menu Kelola Master Ujian.'}
            </p>
            <div className="mt-5">
              <button
                onClick={onNavigateToUjian}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Buka Kelola Master Ujian</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4 w-10">
                    <button
                      onClick={toggleSelectAll}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                      title={selectedIds.length === filteredUjians.length ? 'Batalkan Semua' : 'Pilih Semua'}
                    >
                      {selectedIds.length === filteredUjians.length && filteredUjians.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-amber-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Paket Ujian & Mapel</th>
                  <th className="py-3.5 px-4">Target Kelas</th>
                  <th className="py-3.5 px-4">Token & Batas</th>
                  <th className="py-3.5 px-4">Soal & Durasi</th>
                  <th className="py-3.5 px-4">Tanggal Arsip</th>
                  <th className="py-3.5 px-4 text-right">Aksi Pemulihan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredUjians.map((exam) => {
                  const isSelected = selectedIds.includes(exam.id);
                  const examRiwayatCount = riwayats.filter((r) => r.ujian_id === exam.id).length;

                  return (
                    <tr
                      key={exam.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isSelected ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => toggleSelectOne(exam.id)}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-amber-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Judul & Detail */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-900">{exam.judul}</span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100/80 text-amber-800 border border-amber-200">
                              <Archive className="w-2.5 h-2.5" />
                              Arsip
                            </span>
                            {exam.model_ujian === 'google' || (!exam.model_ujian && exam.drive_pdf_url?.includes('drive.google.com')) ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <Globe className="w-2.5 h-2.5 text-amber-600" />
                                Google
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                                <Laptop className="w-2.5 h-2.5 text-blue-600" />
                                CBT
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 flex-wrap">
                            <span className="font-medium text-slate-700">{exam.mata_pelajaran}</span>
                            {exam.kategori_nama && (
                              <>
                                <span>•</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[10px]">
                                  {exam.kategori_nama}
                                </span>
                              </>
                            )}
                          </div>

                          {exam.archived_reason && (
                            <div className="mt-1 text-[10px] text-slate-500 italic flex items-center gap-1">
                              <span>Alasan:</span>
                              <span className="text-slate-600">{exam.archived_reason}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Kelas Target */}
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold">
                          {exam.kelas_target}
                        </span>
                      </td>

                      {/* Token & Batas Attempt */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1 font-mono text-[11px] font-bold text-slate-800">
                            <Lock className="w-3 h-3 text-slate-400" />
                            <span>{exam.token_mode === 'public' ? 'Tanpa Token (Publik)' : exam.token}</span>
                          </div>
                          <span className="text-[10px] text-slate-500">
                            {exam.max_attempts === -1
                              ? 'Batas: Bebas (Unlimited)'
                              : `Batas: ${exam.max_attempts}x Pengerjaan`}
                          </span>
                        </div>
                      </td>

                      {/* Soal & Durasi */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-slate-800">
                            {exam.total_soal || exam.list_soal?.length || 0} Butir Soal
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {exam.durasi_menit} Menit
                          </span>
                          {examRiwayatCount > 0 && (
                            <span className="text-[10px] text-blue-600 font-semibold">
                              {examRiwayatCount} Riwayat Siswa
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Tanggal Arsip */}
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {exam.archived_at
                              ? new Date(exam.archived_at).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : new Date(exam.created_at).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Pulihkan / Aktifkan Kembali Button */}
                          <button
                            onClick={() => {
                              setRestoreModalExam(exam);
                              setRestoreStatus('aktif');
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer"
                            title="Pulihkan ujian kembali ke Master Ujian Aktif"
                          >
                            <ArchiveRestore className="w-3.5 h-3.5" />
                            <span>Aktifkan Kembali</span>
                          </button>

                          {/* Pratinjau Soal & PDF */}
                          <button
                            onClick={() => setPreviewExam(exam)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                            title="Pratinjau Lembar Soal & PDF"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Duplikat dari Arsip */}
                          <button
                            onClick={() => handleDuplicateFromArchive(exam)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Duplikat sebagai Paket Ujian Baru"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          {/* Hapus Permanen */}
                          <button
                            onClick={() => handleDeletePermanent(exam.id, exam.judul)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Permanen dari Arsip"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Single Restore Option */}
      {restoreModalExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <ArchiveRestore className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Pulihkan Paket Ujian ke Master Aktif
                </h3>
              </div>
              <button
                onClick={() => setRestoreModalExam(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs text-slate-600">
                  Anda akan memulihkan paket ujian:
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {restoreModalExam.judul}
                </p>
                <p className="text-[11px] text-slate-500">
                  {restoreModalExam.mata_pelajaran} • Target: {restoreModalExam.kelas_target}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Pilih Status Setelah Dipulihkan:
                </label>

                <div
                  onClick={() => setRestoreStatus('aktif')}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                    restoreStatus === 'aktif'
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="mt-0.5">
                    <input
                      type="radio"
                      name="status_choice"
                      checked={restoreStatus === 'aktif'}
                      onChange={() => setRestoreStatus('aktif')}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>Status: Aktif (Langsung Bisa Dikerjakan Siswa)</span>
                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">
                        Rekomendasi
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Paket ujian langsung aktif dan muncul di halaman siswa sesuai target kelas.
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => setRestoreStatus('nonaktif')}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                    restoreStatus === 'nonaktif'
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="mt-0.5">
                    <input
                      type="radio"
                      name="status_choice"
                      checked={restoreStatus === 'nonaktif'}
                      onChange={() => setRestoreStatus('nonaktif')}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Status: Nonaktif (Draf / Perlu Review Admin)
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Ujian masuk ke Master Ujian dalam kondisi nonaktif sehingga Anda dapat mengedit soal atau token terlebih dahulu.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestoreModalExam(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleRestoreExam(restoreModalExam, restoreStatus)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <ArchiveRestore className="w-4 h-4" />
                  <span>{actionLoading ? 'Memulihkan...' : 'Konfirmasi Pulihkan'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Batch Restore */}
      {showBatchRestoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <ArchiveRestore className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Pulihkan {selectedIds.length} Paket Ujian Sekaligus
                </h3>
              </div>
              <button
                onClick={() => setShowBatchRestoreModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Pilih status untuk <strong>{selectedIds.length} ujian terpilih</strong> saat dipindahkan kembali ke daftar Master Ujian Aktif:
              </p>

              <div className="space-y-2">
                <div
                  onClick={() => setBatchRestoreStatus('aktif')}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                    batchRestoreStatus === 'aktif'
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="batch_status"
                    checked={batchRestoreStatus === 'aktif'}
                    onChange={() => setBatchRestoreStatus('aktif')}
                    className="mt-0.5 text-emerald-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Aktifkan Langsung (Muncul di Siswa)
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => setBatchRestoreStatus('nonaktif')}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                    batchRestoreStatus === 'nonaktif'
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="batch_status"
                    checked={batchRestoreStatus === 'nonaktif'}
                    onChange={() => setBatchRestoreStatus('nonaktif')}
                    className="mt-0.5 text-emerald-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Pulihkan sebagai Nonaktif
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBatchRestoreModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleBatchRestore}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <ArchiveRestore className="w-4 h-4" />
                  <span>{actionLoading ? 'Memulihkan...' : 'Pulihkan Semua Terpilih'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview Exam Mode Admin */}
      {previewExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4">
          <div className="bg-white w-full max-w-6xl h-[92vh] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-amber-600 px-6 py-3 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Archive className="w-5 h-5" />
                <span className="font-bold text-sm">
                  Mode Pratinjau Ujian Terarsip: {previewExam.judul}
                </span>
                <span className="px-2 py-0.5 rounded bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                  Read-Only Arsip
                </span>
              </div>
              <button
                onClick={() => setPreviewExam(null)}
                className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Tutup Pratinjau
              </button>
            </div>

            <div className="flex-1 overflow-hidden">
              <ExamWorkspace
                exam={previewExam}
                student={{
                  id: 'admin-preview-arsip',
                  nis_nip: '00000000',
                  nama: 'Admin Tester (Arsip)',
                  role: 'admin',
                  kelas: previewExam.kelas_target,
                  created_at: new Date().toISOString(),
                }}
                attemptNum={1}
                onFinishSubmit={(res) => {
                  alert(`[PRATINJAU ARSIP SELESAI]\nHasil Simulasi Ujian:\n• Skor Akhir: ${res.total_skor}\n• Skor Objektif: ${res.skor_objektif}\n\nCatatan: Hasil pratinjau ini tidak disimpan ke database.`);
                  setPreviewExam(null);
                }}
                onCancel={() => setPreviewExam(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
