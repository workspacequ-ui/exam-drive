import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { KategoriUjian, Kelas, ModelUjian, Soal, Ujian } from '../../types';
import { SoalEditorModal } from './SoalEditorModal';
import { ExamWorkspace } from '../siswa/ExamWorkspace';
import { transformGoogleDriveUrl } from '../../lib/utils';
import {
  FileSpreadsheet,
  Plus,
  Search,
  Edit2,
  Trash2,
  ListOrdered,
  Key,
  KeyRound,
  ExternalLink,
  X,
  AlertCircle,
  Clock,
  RotateCcw,
  CheckCircle,
  Layers,
  Sparkles,
  Tag,
  Eye,
  BookOpen,
  Copy,
  Archive,
  GraduationCap,
  Laptop,
  Globe,
  RefreshCw,
} from 'lucide-react';

interface KelolaUjianProps {
  onNavigateToArsip?: () => void;
}

export const KelolaUjian: React.FC<KelolaUjianProps> = ({ onNavigateToArsip }) => {
  const { user } = useAuth();
  const [ujians, setUjians] = useState<Ujian[]>([]);
  const [kategoriList, setKategoriList] = useState<KategoriUjian[]>([]);
  const [kelases, setKelases] = useState<Kelas[]>([]);
  const [archivedCount, setArchivedCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedKategori, setSelectedKategori] = useState<string>('all');
  const [selectedKelas, setSelectedKelas] = useState<string>('all');
  const [selectedModel, setSelectedModel] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal Ujian Form State
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);

  // Modal Preview Ujian State
  const [previewExam, setPreviewExam] = useState<Ujian | null>(null);

  // Modal Archive State
  const [archiveTargetExam, setArchiveTargetExam] = useState<Ujian | null>(null);
  const [showBatchArchiveModal, setShowBatchArchiveModal] = useState<boolean>(false);
  const [archiveReason, setArchiveReason] = useState<string>('Ujian Telah Selesai / Arsip Master');

  const [judul, setJudul] = useState('');
  const [modelUjian, setModelUjian] = useState<ModelUjian>('cbt');
  const [kategoriId, setKategoriId] = useState('');
  const [mataPelajaran, setMataPelajaran] = useState('');
  const [kelasTarget, setKelasTarget] = useState('XII IPA 1');
  const [durasiMenit, setDurasiMenit] = useState(45);
  const [drivePdfUrl, setDrivePdfUrl] = useState('');
  const [token, setToken] = useState('');
  const [tokenMode, setTokenMode] = useState<'public' | 'private'>('private');
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [kkm, setKkm] = useState<number>(75);
  const [status, setStatus] = useState<'aktif' | 'nonaktif' | 'arsip'>('aktif');
  const [currentSoalList, setCurrentSoalList] = useState<Soal[]>([]);

  // Modal Soal Editor State
  const [showSoalModal, setShowSoalModal] = useState<boolean>(false);
  const [activeExamForSoal, setActiveExamForSoal] = useState<Ujian | null>(null);

  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchUjians = async () => {
    setLoading(true);
    try {
      const ujianUrl =
        user?.role === 'guru'
          ? `/api/ujians?archived=false&guru_id=${user.id}`
          : '/api/ujians?archived=false';
      const archivedUrl =
        user?.role === 'guru'
          ? `/api/ujians?archived=true&guru_id=${user.id}`
          : '/api/ujians?archived=true';

      const [resUjian, resKat, resKelas, resArchived] = await Promise.all([
        fetch(ujianUrl),
        fetch('/api/kategori'),
        fetch('/api/kelas'),
        fetch(archivedUrl),
      ]);
      const dataUjian = await resUjian.json();
      const dataKat = await resKat.json();
      const dataKelas = await resKelas.json();
      const dataArchived = await resArchived.json();
      setUjians(Array.isArray(dataUjian) ? dataUjian : []);
      setKategoriList(Array.isArray(dataKat) ? dataKat : []);
      setKelases(Array.isArray(dataKelas) ? dataKelas : []);
      setArchivedCount(Array.isArray(dataArchived) ? dataArchived.length : 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUjians();
  }, [user]);

  const generateRandomToken = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let res = '';
    for (let i = 0; i < 6; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setToken(res);
  };

  const handleOpenAddModal = () => {
    setEditingExamId(null);
    setJudul('');
    setModelUjian('cbt');
    setKategoriId(kategoriList[0]?.id || '');
    setMataPelajaran(user?.mata_pelajaran || '');
    setKelasTarget(
      Array.isArray(user?.kelas_ajar) && user.kelas_ajar.length > 0
        ? user.kelas_ajar[0]
        : (user?.wali_kelas_di || 'XII IPA 1')
    );
    setDurasiMenit(45);
    setDrivePdfUrl('https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs/view?usp=sharing');
    generateRandomToken();
    setTokenMode('private');
    setMaxAttempts(1);
    setKkm(75);
    setStatus('aktif');
    setCurrentSoalList([
      {
        id: `s-${Date.now()}-1`,
        ujian_id: '',
        nomor_soal: 1,
        tipe_soal: 'pg_standard',
        teks_soal: '',
        opsi_jawaban: ['A', 'B', 'C', 'D', 'E'],
        kunci_jawaban: 'A',
        bobot_nilai: 10,
      },
    ]);
    setFormError('');
    setShowFormModal(true);
  };

  const handleOpenEditModal = (exam: Ujian) => {
    setEditingExamId(exam.id);
    setJudul(exam.judul);
    setModelUjian(exam.model_ujian || (exam.drive_pdf_url?.includes('drive.google.com') ? 'google' : 'cbt'));
    setKategoriId(exam.kategori_id || '');
    setMataPelajaran(exam.mata_pelajaran);
    setKelasTarget(exam.kelas_target);
    setDurasiMenit(exam.durasi_menit);
    setDrivePdfUrl(exam.drive_pdf_url);
    setToken(exam.token);
    setTokenMode(exam.token_mode || 'private');
    setMaxAttempts(exam.max_attempts);
    setKkm(exam.kkm !== undefined ? exam.kkm : 75);
    setStatus(exam.status);
    setCurrentSoalList(exam.list_soal || []);
    setFormError('');
    setShowFormModal(true);
  };

  const handleSubmitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim() || !mataPelajaran.trim() || !token.trim()) {
      setFormError('Judul, Mata Pelajaran, dan Token wajib diisi!');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const selectedCategory = kategoriList.find((k) => k.id === kategoriId);
      const transformedDriveUrl = transformGoogleDriveUrl(drivePdfUrl);
      const payload = {
        judul,
        model_ujian: modelUjian,
        kategori_id: selectedCategory?.id || '',
        kategori_nama: selectedCategory?.nama || '',
        mata_pelajaran: mataPelajaran,
        kelas_target: kelasTarget,
        durasi_menit: Number(durasiMenit),
        drive_pdf_url: transformedDriveUrl,
        token: token.toUpperCase().trim(),
        token_mode: tokenMode,
        max_attempts: Number(maxAttempts),
        kkm: Number(kkm) || 75,
        status,
        list_soal: currentSoalList,
        author_id: user?.id,
        author_nama: user?.nama,
        author_role: user?.role,
      };

      const url = editingExamId ? `/api/ujians/${editingExamId}` : '/api/ujians';
      const method = editingExamId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan ujian');
      }

      setShowFormModal(false);
      fetchUjians();
    } catch (err: any) {
      setFormError(err.message || 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExam = async (id: string, judulUjian: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus ujian "${judulUjian}"?`)) return;

    try {
      const res = await fetch(`/api/ujians/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchUjians();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenSoalEditor = (exam: Ujian) => {
    setActiveExamForSoal(exam);
    setShowSoalModal(true);
  };

  const handleSaveSoalFromEditor = async (updatedSoal: Soal[]) => {
    if (!activeExamForSoal) return;

    try {
      const res = await fetch(`/api/ujians/${activeExamForSoal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          list_soal: updatedSoal,
        }),
      });

      if (res.ok) {
        fetchUjians();
      }
    } catch (err) {
      console.error('Gagal update soal', err);
    }
  };

  const handleDuplicateExam = async (exam: Ujian) => {
    if (!window.confirm(`Duplikat paket ujian "${exam.judul}"?\nSeluruh nomor soal, kunci jawaban, dan konfigurasi akan disalin ke paket ujian baru.`)) {
      return;
    }

    setDuplicatingId(exam.id);
    try {
      const res = await fetch(`/api/ujians/${exam.id}/duplicate`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(`Paket Ujian "${data.judul}" berhasil diduplikasi!`);
        fetchUjians();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        alert(data.message || 'Gagal menduplikasi paket ujian');
      }
    } catch (err) {
      console.error('Gagal menduplikasi ujian:', err);
      alert('Terjadi kesalahan saat menduplikasi ujian');
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleOpenArchiveModal = (exam: Ujian) => {
    setArchiveTargetExam(exam);
    setArchiveReason('Ujian Telah Selesai / Arsip Master');
  };

  const handleConfirmArchive = async () => {
    if (!archiveTargetExam) return;

    setActionLoading(true);
    try {
      const res = await fetch(`/api/ujians/${archiveTargetExam.id}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: archiveReason || 'Diarsipkan dari Master Ujian' }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(`Paket ujian "${archiveTargetExam.judul}" berhasil diarsipkan dan dipindahkan ke Data Arsip.`);
        setSelectedIds((prev) => prev.filter((id) => id !== archiveTargetExam.id));
        setArchiveTargetExam(null);
        fetchUjians();
        setTimeout(() => setSuccessMsg(''), 7000);
      } else {
        alert(data.message || 'Gagal mengarsipkan ujian');
      }
    } catch (err) {
      console.error('Gagal mengarsipkan ujian:', err);
      alert('Terjadi kesalahan saat mengarsipkan ujian');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmBatchArchive = async () => {
    if (selectedIds.length === 0) return;

    setActionLoading(true);
    try {
      const res = await fetch('/api/ujians/batch-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedIds,
          reason: archiveReason || 'Diarsipkan serentak dari Master Ujian',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(`${selectedIds.length} Paket Ujian berhasil diarsipkan dan dipindahkan ke Data Arsip Ujian.`);
        setSelectedIds([]);
        setShowBatchArchiveModal(false);
        fetchUjians();
        setTimeout(() => setSuccessMsg(''), 7000);
      } else {
        alert(data.message || 'Gagal mengarsipkan ujian terpilih');
      }
    } catch (err) {
      console.error('Gagal batch archive:', err);
      alert('Terjadi kesalahan saat mengarsipkan ujian terpilih');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Hapus ${selectedIds.length} ujian terpilih secara permanen?`)) return;

    setActionLoading(true);
    try {
      await Promise.all(selectedIds.map((id) => fetch(`/api/ujians/${id}`, { method: 'DELETE' })));
      setSuccessMsg(`${selectedIds.length} ujian berhasil dihapus.`);
      setSelectedIds([]);
      fetchUjians();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Gagal menghapus ujian terpilih:', err);
      alert('Terjadi kesalahan saat menghapus ujian terpilih');
    } finally {
      setActionLoading(false);
    }
  };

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

  const filteredUjians = ujians.filter((u) => {
    const matchSearch =
      (u.judul || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.mata_pelajaran || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.token || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchCategory = selectedKategori === 'all' || u.kategori_id === selectedKategori;
    const matchClass = selectedKelas === 'all' || u.kelas_target === selectedKelas;

    const effectiveModel = u.model_ujian || (u.drive_pdf_url?.includes('drive.google.com') ? 'google' : 'cbt');
    const matchModel = selectedModel === 'all' || effectiveModel === selectedModel;

    return matchSearch && matchCategory && matchClass && matchModel;
  });

  return (
    <div className="space-y-6">
      {/* Header & Button */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <FileSpreadsheet className="w-6 h-6 text-blue-600" />
              {user?.role === 'guru' ? 'Master Paket Ujian Saya' : 'Kelola Master Ujian'}
            </h2>
            {user?.role === 'guru' && (
              <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-black rounded-full border border-blue-200">
                {user.nama} ({user.mata_pelajaran || 'Guru'})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {user?.role === 'guru'
              ? `Menampilkan paket soal & ujian CBT yang dibuat oleh ${user.nama}. Siswa di kelas ajar Anda dapat mengakses ujian aktif.`
              : 'Atur PDF Drive, Token, Batas Attempt, Kunci Jawaban, dan Bobot Nilai per Soal'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {onNavigateToArsip && (
            <button
              onClick={onNavigateToArsip}
              className="flex items-center justify-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all shadow-xs cursor-pointer shrink-0"
              title="Lihat Paket Ujian yang Diarsipkan"
            >
              <Archive className="w-4 h-4 text-amber-600" />
              <span>Data Arsip Ujian ({archivedCount})</span>
            </button>
          )}

          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Buat Paket Ujian Baru
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-in fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onNavigateToArsip && (
              <button
                onClick={onNavigateToArsip}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-[11px] flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Buka Data Arsip ({archivedCount}) ➔</span>
              </button>
            )}
            <button
              onClick={() => setSuccessMsg('')}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar & Batch Action Bar */}
      <div className="space-y-3">
        {selectedIds.length > 0 && (
          <div className="p-3.5 bg-amber-50 border border-amber-200/90 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
              <span>{selectedIds.length} Paket Ujian Dipilih</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  setArchiveReason('Ujian Telah Selesai / Arsip Master');
                  setShowBatchArchiveModal(true);
                }}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Arsipkan Terpilih ({selectedIds.length})</span>
              </button>
              <button
                onClick={handleBatchDelete}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Terpilih</span>
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="px-3 py-1.5 bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {/* SEARCH & FILTER BAR IN ONE STRAIGHT LINE */}
        <div className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2.5 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2 shrink-0 flex-nowrap">
            {/* Search Input */}
            <div className="relative w-52 sm:w-64 lg:w-72 shrink-0">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari Judul / Mapel / Token..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8.5 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  title="Hapus pencarian"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Filter Model */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs shrink-0">
              <Laptop className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="bg-transparent border-none text-xs text-slate-700 font-medium focus:outline-none cursor-pointer pr-1"
              >
                <option value="all">Semua Model (CBT & Google)</option>
                <option value="cbt">🖥️ Model CBT (LJK Digital)</option>
                <option value="google">📁 Model Google (Drive/Form)</option>
              </select>
            </div>

            {/* Filter Kategori */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs shrink-0">
              <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedKategori}
                onChange={(e) => setSelectedKategori(e.target.value)}
                className="bg-transparent border-none text-xs text-slate-700 font-medium focus:outline-none cursor-pointer pr-1 max-w-[140px] truncate"
              >
                <option value="all">Semua Kategori ({kategoriList.length})</option>
                {kategoriList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Kelas */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs shrink-0">
              <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedKelas}
                onChange={(e) => setSelectedKelas(e.target.value)}
                className="bg-transparent border-none text-xs text-slate-700 font-medium focus:outline-none cursor-pointer pr-1"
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

            {/* Reset Button */}
            {(searchTerm || selectedModel !== 'all' || selectedKategori !== 'all' || selectedKelas !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedModel('all');
                  setSelectedKategori('all');
                  setSelectedKelas('all');
                }}
                className="px-2.5 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1"
                title="Reset Semua Filter"
              >
                <X className="w-3 h-3" />
                <span className="text-[11px]">Reset</span>
              </button>
            )}

            {/* Refresh Button */}
            <button
              onClick={fetchUjians}
              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-xl transition-colors cursor-pointer shrink-0"
              title="Refresh Data Ujian"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-xs font-semibold text-slate-500 shrink-0 whitespace-nowrap pl-2 border-l border-slate-100">
            Total: <span className="font-bold text-blue-600">{filteredUjians.length}</span> Paket Ujian
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Memuat daftar ujian...</div>
        ) : filteredUjians.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Belum ada paket ujian yang tersedia.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200/80">
                <tr>
                  <th className="px-4 py-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        filteredUjians.length > 0 &&
                        selectedIds.length === filteredUjians.length
                      }
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      title="Pilih Semua Paket Ujian"
                    />
                  </th>
                  <th className="px-5 py-3.5 min-w-[220px]">Judul Ujian & Mapel</th>
                  <th className="px-5 py-3.5 min-w-[140px]">Model Ujian</th>
                  <th className="px-5 py-3.5 min-w-[150px]">Kategori Ujian</th>
                  <th className="px-5 py-3.5">Target Kelas</th>
                  <th className="px-5 py-3.5">Durasi</th>
                  <th className="px-5 py-3.5">Token Ujian</th>
                  <th className="px-5 py-3.5">Batas Attempt</th>
                  <th className="px-5 py-3.5">Total Soal</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi & CRUD LJK</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredUjians.map((exam) => (
                  <tr
                    key={exam.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      selectedIds.includes(exam.id) ? 'bg-amber-50/30' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(exam.id)}
                        onChange={() => toggleSelectOne(exam.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </td>

                    {/* Judul & Mata Pelajaran */}
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900 text-sm leading-snug">
                        {exam.judul}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[11px] font-semibold border border-blue-100/80">
                          <BookOpen className="w-3 h-3 text-blue-500" />
                          <span>{exam.mata_pelajaran}</span>
                        </div>
                        {exam.author_nama && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-medium border border-slate-200">
                            <GraduationCap className="w-3 h-3 text-slate-500" />
                            <span>Oleh: {exam.author_nama}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Model Ujian (CBT / Google) */}
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {(() => {
                        const isGoogle = exam.model_ujian === 'google' || (!exam.model_ujian && exam.drive_pdf_url?.includes('drive.google.com'));
                        return isGoogle ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200/90 rounded-lg text-[11px] font-bold shadow-2xs">
                            <Globe className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Google (Drive/Form)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200/90 rounded-lg text-[11px] font-bold shadow-2xs">
                            <Laptop className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>CBT (LJK Digital)</span>
                          </span>
                        );
                      })()}
                    </td>

                    {/* Kategori Ujian */}
                    <td className="px-5 py-3.5">
                      {exam.kategori_nama ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100/80 rounded-lg font-bold text-xs">
                          <Tag className="w-3 h-3 text-indigo-500" />
                          <span>{exam.kategori_nama}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Tanpa Kategori</span>
                      )}
                    </td>

                    {/* Target Kelas */}
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold">
                        {exam.kelas_target}
                      </span>
                    </td>

                    {/* Durasi */}
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{exam.durasi_menit} Menit</span>
                      </div>
                    </td>

                    {/* Token Ujian */}
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg font-mono font-bold text-[11px] shadow-2xs">
                        {exam.token}
                      </span>
                    </td>

                    {/* Batas Attempt */}
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 bg-indigo-50/70 text-indigo-700 rounded-lg font-semibold text-[11px]">
                        {exam.max_attempts === -1 ? 'Unlimited' : `${exam.max_attempts}x Percobaan`}
                      </span>
                    </td>

                    {/* Total Soal */}
                    <td className="px-5 py-3.5 font-bold text-slate-800 whitespace-nowrap">
                      {exam.list_soal?.length || exam.total_soal} Nomor
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          exam.status === 'aktif'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            exam.status === 'aktif' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`}
                        ></span>
                        {exam.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="flex flex-col gap-1 shrink-0 w-32">
                          <button
                            onClick={() => handleOpenSoalEditor(exam)}
                            className="w-full px-2.5 py-1 bg-blue-600 text-white hover:bg-blue-700 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                            title="Kelola & Input Soal Ujian (CBT & LJK) Lengkap"
                          >
                            <Laptop className="w-3.5 h-3.5" />
                            <span>Kelola Soal</span>
                          </button>

                          <button
                            onClick={() => setPreviewExam(exam)}
                            className="w-full px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                            title="Pratinjau Tampilan Ujian (Mode Admin)"
                          >
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Pratinjau</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1 border-l border-slate-200 pl-1">
                          <button
                            onClick={() => handleOpenEditModal(exam)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Ujian"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDuplicateExam(exam)}
                            disabled={duplicatingId === exam.id}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            title="Duplikat Paket Ujian Full"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleOpenArchiveModal(exam)}
                            disabled={archivingId === exam.id}
                            className="p-1.5 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            title="Arsipkan Ujian (Pindahkan ke Data Arsip)"
                          >
                            <Archive className="w-4 h-4 text-amber-600" />
                          </button>

                          <button
                            onClick={() => handleDeleteExam(exam.id, exam.judul)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Ujian"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add / Edit Ujian */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80 shrink-0">
              <h3 className="font-bold text-slate-800 text-sm">
                {editingExamId ? 'Edit Paket Ujian' : 'Buat Ujian Baru'}
              </h3>
              <button
                onClick={() => setShowFormModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitExam} className="p-6 space-y-4 overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Pilihan Model Ujian (CBT / Google) */}
              <div className="space-y-1.5 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <label className="block text-xs font-bold text-slate-800">
                  Pilihan Model Pelaksanaan Ujian
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setModelUjian('cbt')}
                    className={`p-3 rounded-xl text-left transition-all cursor-pointer border flex flex-col justify-between ${
                      modelUjian === 'cbt'
                        ? 'bg-blue-50/90 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-xs text-blue-900">
                        <Laptop className="w-4 h-4 text-blue-600" />
                        <span>🖥️ Model CBT</span>
                      </div>
                      {modelUjian === 'cbt' && (
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-blue-200"></span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      Sistem CBT interaktif mandiri lengkap dengan lembar jawaban komputer digital & soal otomatis.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModelUjian('google')}
                    className={`p-3 rounded-xl text-left transition-all cursor-pointer border flex flex-col justify-between ${
                      modelUjian === 'google'
                        ? 'bg-amber-50/90 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-xs text-amber-900">
                        <Globe className="w-4 h-4 text-amber-600" />
                        <span>📁 Model Google</span>
                      </div>
                      {modelUjian === 'google' && (
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-600 ring-2 ring-amber-200"></span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      Terintegrasi berkas soal PDF dari Google Drive atau link formulir Google terpasang LJK digital.
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Ujian / Asesmen
                </label>
                <input
                  type="text"
                  required
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Ujian Akhir Semester - Matematika Peminatan"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori Ujian
                </label>
                <select
                  value={kategoriId}
                  onChange={(e) => setKategoriId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="">-- Tanpa Kategori --</option>
                  {kategoriList.map((kat) => (
                    <option key={kat.id} value={kat.id}>
                      [{kat.kode}] {kat.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    required
                    value={mataPelajaran}
                    onChange={(e) => setMataPelajaran(e.target.value)}
                    placeholder="Contoh: Matematika"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Kelas
                  </label>
                  <select
                    value={kelasTarget}
                    onChange={(e) => setKelasTarget(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="Semua Kelas">Semua Kelas (Umum)</option>
                    {kelases.filter((k) => k.nama !== 'Semua Kelas').map((k) => (
                      <option key={k.id} value={k.nama}>
                        {k.nama} ({k.kode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Durasi Waktu (Menit)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="300"
                    required
                    value={durasiMenit}
                    onChange={(e) => setDurasiMenit(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Standar KKM (0-100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={kkm}
                    onChange={(e) => setKkm(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batas Percobaan
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      disabled={maxAttempts === -1}
                      value={maxAttempts === -1 ? '' : maxAttempts}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setMaxAttempts(isNaN(val) || val < 1 ? 1 : val);
                      }}
                      placeholder={maxAttempts === -1 ? 'Bebas' : '1, 3...'}
                      className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold transition-all ${
                        maxAttempts === -1
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setMaxAttempts(maxAttempts === -1 ? 1 : -1)}
                      className={`px-2.5 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer shrink-0 ${
                        maxAttempts === -1
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                      title="Set Percobaan Tidak Terbatas"
                    >
                      {maxAttempts === -1 ? '✓' : '∞'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Pengaturan Akses Token (Public / Private) */}
              <div className="space-y-1.5 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <label className="block text-xs font-bold text-slate-800">
                  Pengaturan Akses Token Ujian
                </label>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setTokenMode('public')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                      tokenMode === 'public'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>🌐 Public (Tanpa Token)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTokenMode('private')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                      tokenMode === 'private'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>🔒 Private (Wajib Token)</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 pt-1">
                  {tokenMode === 'public'
                    ? 'Mode Public: Siswa dapat langsung masuk dan mengerjakan ujian tanpa diminta mengetikkan kode token.'
                    : 'Mode Private: Siswa wajib memasukkan kode token yang valid dari pengawas sebelum mengerjakan.'}
                </p>
              </div>

              {/* Token Configuration */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Token Masuk Ujian {tokenMode === 'public' && '(Opsional pada Mode Public)'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required={tokenMode === 'private'}
                    value={token}
                    onChange={(e) => setToken(e.target.value.toUpperCase())}
                    placeholder="Contoh: MTK2026"
                    className="w-full px-3 py-2 text-xs bg-amber-50/80 border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono font-bold text-amber-900 tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={generateRandomToken}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold shrink-0 flex items-center gap-1 transition-colors cursor-pointer"
                    title="Buat Token Acak"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>Acak</span>
                  </button>
                </div>
              </div>

              {/* Google Drive PDF URL */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>
                    Link Google Drive PDF Soal{' '}
                    {modelUjian === 'google' ? (
                      <strong className="text-amber-700">(Wajib untuk Model Google)</strong>
                    ) : (
                      <span className="text-slate-400 font-normal">(Opsional untuk CBT)</span>
                    )}
                  </span>
                </label>
                <input
                  type="text"
                  required={modelUjian === 'google'}
                  value={drivePdfUrl}
                  onChange={(e) => setDrivePdfUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/1BxiMVs.../view?usp=sharing"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {modelUjian === 'google'
                    ? 'Sistem otomatis mengubah link Google Drive menjadi format embed preview iframe di sisi kiri ujian siswa.'
                    : 'Pada model CBT, soal dan opsi jawaban ditampilkan secara mandiri. Anda juga dapat melampirkan link PDF ini sebagai berkas referensi pendukung.'}
                </p>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Akses Ujian
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="aktif"
                      checked={status === 'aktif'}
                      onChange={() => setStatus('aktif')}
                      className="text-blue-600"
                    />
                    <span>Aktif (Dapat Dikerjakan Siswa)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="nonaktif"
                      checked={status === 'nonaktif'}
                      onChange={() => setStatus('nonaktif')}
                      className="text-blue-600"
                    />
                    <span>Nonaktif (Sembunyikan)</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors cursor-pointer shadow-sm"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Paket Ujian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Soal Editor */}
      {showSoalModal && activeExamForSoal && (
        <SoalEditorModal
          examTitle={activeExamForSoal.judul}
          modelUjian={
            activeExamForSoal.model_ujian ||
            (activeExamForSoal.drive_pdf_url?.includes('drive.google.com') ? 'google' : 'cbt')
          }
          soalList={activeExamForSoal.list_soal || []}
          onSave={handleSaveSoalFromEditor}
          onClose={() => {
            setShowSoalModal(false);
            setActiveExamForSoal(null);
          }}
        />
      )}

      {/* Modal Single Archive Confirmation */}
      {archiveTargetExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-6 bg-linear-to-b from-amber-50/80 to-white border-b border-amber-100/80">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3.5 shadow-xs">
                <Archive className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Arsipkan Paket Ujian?
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Paket ujian <strong className="text-slate-900 font-semibold">"{archiveTargetExam.judul}"</strong> akan dipindahkan ke menu <strong className="text-amber-700">Data Arsip Ujian</strong>, otomatis dinonaktifkan, dan tidak lagi ditampilkan pada akun siswa.
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Alasan Pengarsipan:
                </label>
                <select
                  value={archiveReason}
                  onChange={(e) => setArchiveReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 mb-2 font-medium"
                >
                  <option value="Ujian Telah Selesai / Arsip Master">Ujian Telah Selesai / Arsip Master</option>
                  <option value="Pergantian Semester / Tahun Ajaran">Pergantian Semester / Tahun Ajaran</option>
                  <option value="Sesi Ujian & Remedial Ditutup">Sesi Ujian & Remedial Ditutup</option>
                  <option value="Bank Soal Evaluasi / Backup">Bank Soal Evaluasi / Backup</option>
                  <option value="custom">Alasan Lainnya (Ketik Manual)...</option>
                </select>

                {archiveReason === 'custom' && (
                  <input
                    type="text"
                    placeholder="Tulis alasan pengarsipan..."
                    onChange={(e) => setArchiveReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    autoFocus
                  />
                )}
              </div>

              <div className="p-3 bg-amber-50/60 border border-amber-200/60 rounded-xl text-[11px] text-amber-800 flex items-start gap-2">
                <span className="text-base leading-none">💡</span>
                <span>Data soal, lembar jawaban, dan kunci tetap utuh dan dapat Anda <strong>pulihkan (restore)</strong> kapan saja ke master aktif.</span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setArchiveTargetExam(null)}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmArchive}
                disabled={actionLoading}
                className="px-5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>{actionLoading ? 'Mengarsipkan...' : 'Ya, Pindahkan ke Arsip'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Batch Archive Confirmation */}
      {showBatchArchiveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-6 bg-linear-to-b from-amber-50/80 to-white border-b border-amber-100/80">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3.5 shadow-xs">
                <Archive className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Arsipkan {selectedIds.length} Paket Ujian Serentak?
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Semua {selectedIds.length} paket ujian yang dipilih akan dipindahkan ke menu <strong className="text-amber-700">Data Arsip Ujian</strong> dan disembunyikan dari siswa.
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Alasan Pengarsipan Massal:
                </label>
                <select
                  value={archiveReason}
                  onChange={(e) => setArchiveReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                >
                  <option value="Ujian Telah Selesai / Arsip Master">Ujian Telah Selesai / Arsip Master</option>
                  <option value="Pergantian Semester / Tahun Ajaran">Pergantian Semester / Tahun Ajaran</option>
                  <option value="Sesi Ujian & Remedial Ditutup">Sesi Ujian & Remedial Ditutup</option>
                  <option value="Bank Soal Evaluasi / Backup">Bank Soal Evaluasi / Backup</option>
                </select>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowBatchArchiveModal(false)}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchArchive}
                disabled={actionLoading}
                className="px-5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>{actionLoading ? 'Mengarsipkan...' : `Ya, Arsipkan ${selectedIds.length} Paket`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Ujian (Admin Preview) */}
      {previewExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/90 backdrop-blur-xs flex flex-col animate-in fade-in duration-200">
          {/* Header Bar Banner */}
          <div className="bg-slate-900 border-b border-slate-800 px-6 py-3.5 flex items-center justify-between text-white shrink-0 shadow-md">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-extrabold rounded-full flex items-center gap-1.5 shadow-2xs">
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>MODE PRATINJAU UJIAN (ADMIN PREVIEW)</span>
              </span>
              <div className="h-4 w-px bg-slate-700 hidden sm:block"></div>
              <span className="text-sm font-bold text-slate-100">{previewExam.judul}</span>
              <span className="text-xs text-blue-400 font-semibold hidden md:inline">({previewExam.mata_pelajaran})</span>
            </div>
            
            <button
              onClick={() => setPreviewExam(null)}
              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <X className="w-4 h-4" />
              <span>Keluar Pratinjau</span>
            </button>
          </div>

          {/* Exam Workspace Container */}
          <div className="flex-1 overflow-hidden relative bg-slate-950">
            <ExamWorkspace
              exam={previewExam}
              student={{
                id: 'admin-preview',
                nis_nip: '00000000',
                nama: 'Admin Tester (Pratinjau)',
                role: 'admin',
                kelas: previewExam.kelas_target,
                created_at: new Date().toISOString(),
              }}
              attemptNum={1}
              onFinishSubmit={(res) => {
                alert(`[PRATINJAU SELESAI]\nHasil Simulasi Ujian:\n• Skor Akhir: ${res.total_skor}\n• Skor Objektif: ${res.skor_objektif}\n\nCatatan: Hasil pratinjau ini tidak disimpan ke database.`);
                setPreviewExam(null);
              }}
              onCancel={() => setPreviewExam(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
