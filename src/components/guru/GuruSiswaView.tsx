import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, RiwayatPercobaan, Ujian, Kelas, KategoriUjian } from '../../types';
import { RiwayatSiswaModal } from '../admin/RiwayatSiswaModal';
import { CetakHasilSiswaModal } from '../admin/CetakHasilSiswaModal';
import { getTagColor } from '../admin/KelolaSiswa';
import {
  Users,
  Search,
  School,
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  BookOpen,
  FileSpreadsheet,
  Eye,
  Printer,
  ChevronRight,
  Filter,
  Check,
  AlertCircle,
  X,
  PlusCircle,
  Settings,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Sparkles,
  TrendingUp,
  GraduationCap,
  ListFilter,
  ArrowUpDown,
  FileText,
  Phone,
  Mail,
  Tag,
  Layers,
  BarChart3,
  HelpCircle,
  Percent,
} from 'lucide-react';

export const getKategoriBadgeColor = (katName: string = '') => {
  const name = katName.toLowerCase();
  if (name.includes('harian') || name.includes('ph')) {
    return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' };
  }
  if (name.includes('tengah') || name.includes('pts') || name.includes('sts')) {
    return { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', dot: 'bg-purple-500' };
  }
  if (name.includes('akhir semester') || name.includes('pas') || name.includes('sas')) {
    return { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-amber-500' };
  }
  if (name.includes('akhir tahun') || name.includes('pat') || name.includes('sat')) {
    return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' };
  }
  if (name.includes('try out') || name.includes('to')) {
    return { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' };
  }
  if (name.includes('sekolah') || name.includes('us') || name.includes('usbn')) {
    return { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', dot: 'bg-sky-500' };
  }
  if (name.includes('akm') || name.includes('anbk') || name.includes('asesmen')) {
    return { bg: 'bg-fuchsia-50', text: 'text-fuchsia-700', border: 'border-fuchsia-200', dot: 'bg-fuchsia-500' };
  }
  return { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', dot: 'bg-indigo-500' };
};

const getPredikatStyle = (predikat?: string) => {
  switch (predikat) {
    case 'A':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'B':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'C':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'D':
      return 'bg-rose-100 text-rose-800 border-rose-300';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

export const GuruSiswaView: React.FC = () => {
  const { user } = useAuth();
  const [teacher, setTeacher] = useState<any>(null);
  const [students, setStudents] = useState<User[]>([]);
  const [classesSummary, setClassesSummary] = useState<any[]>([]);
  const [availableClasses, setAvailableClasses] = useState<Kelas[]>([]);
  const [kategoriList, setKategoriList] = useState<KategoriUjian[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search States
  const [selectedClassTab, setSelectedClassTab] = useState<string>('semua');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'aktif' | 'pending'>('semua');
  const [kategoriFilter, setKategoriFilter] = useState<string>('semua');
  const [kelulusanFilter, setKelulusanFilter] = useState<'semua' | 'tuntas' | 'remedial' | 'belum_ujian'>('semua');
  const [sortBy, setSortBy] = useState<'nama-asc' | 'nama-desc' | 'nis' | 'nilai-desc' | 'nilai-asc' | 'ujian-desc' | 'terakhir-desc'>('nama-asc');
  const [collapsedClasses, setCollapsedClasses] = useState<Record<string, boolean>>({});

  // Modals & Auxiliary Data
  const [allRiwayat, setAllRiwayat] = useState<RiwayatPercobaan[]>([]);
  const [allUjian, setAllUjian] = useState<Ujian[]>([]);
  const [selectedStudentForRiwayat, setSelectedStudentForRiwayat] = useState<User | null>(null);
  const [selectedRecordForPrint, setSelectedRecordForPrint] = useState<{ record: RiwayatPercobaan; exam?: Ujian } | null>(null);
  const [showKelolaKelasModal, setShowKelolaKelasModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Notification Toast Helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const fetchTeacherStudents = async () => {
    setLoading(true);
    try {
      const url = `/api/guru/students?guru_id=${user?.id || ''}&email=${encodeURIComponent(user?.email || '')}`;
      const res = await fetch(url);
      const data = await res.json();

      setTeacher(data.teacher);
      setStudents(Array.isArray(data.students) ? data.students : []);
      setClassesSummary(Array.isArray(data.classes_summary) ? data.classes_summary : []);
    } catch (err) {
      console.error('Gagal mengambil data siswa guru:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxiliaryData = async () => {
    try {
      const [resRiwayat, resUjian, resKelas, resKategori] = await Promise.all([
        fetch('/api/riwayat'),
        fetch('/api/ujians'),
        fetch('/api/kelas'),
        fetch('/api/kategori'),
      ]);
      const dataRiwayat = await resRiwayat.json();
      const dataUjian = await resUjian.json();
      const dataKelas = await resKelas.json();
      const dataKategori = await resKategori.json();

      setAllRiwayat(Array.isArray(dataRiwayat) ? dataRiwayat : []);
      setAllUjian(Array.isArray(dataUjian) ? dataUjian : []);
      setAvailableClasses(Array.isArray(dataKelas) ? dataKelas : []);
      setKategoriList(Array.isArray(dataKategori) ? dataKategori : []);
    } catch (err) {
      console.error('Gagal mengambil data penunjang:', err);
    }
  };

  useEffect(() => {
    fetchTeacherStudents();
    fetchAuxiliaryData();
  }, [user]);

  // Extract all unique categories present across system & student attempts
  const allUniqueCategories = useMemo(() => {
    const set = new Set<string>();
    kategoriList.forEach((k) => {
      if (k.nama) set.add(k.nama);
    });
    allUjian.forEach((u) => {
      if (u.kategori_nama) set.add(u.kategori_nama);
    });
    students.forEach((s) => {
      if (Array.isArray(s.daftar_kategori)) {
        s.daftar_kategori.forEach((kat) => kat && set.add(kat));
      }
    });
    return Array.from(set);
  }, [kategoriList, allUjian, students]);

  // Activate single student account
  const handleToggleStudentStatus = async (studentId: string, currentStatus: string) => {
    setActionLoadingId(studentId);
    const newStatus = currentStatus === 'pending' ? 'aktif' : 'pending';
    try {
      const res = await fetch(`/api/guru/students/${studentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_akses: newStatus }),
      });
      if (res.ok) {
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, status_akses: newStatus as any } : s))
        );
        showToast(
          newStatus === 'aktif'
            ? 'Akun siswa berhasil diaktifkan! Siswa kini dapat masuk & mengikuti ujian.'
            : 'Status akun siswa diubah menjadi pending.'
        );
        fetchTeacherStudents();
      }
    } catch (err) {
      console.error('Gagal memperbarui status siswa:', err);
      showToast('Gagal mengubah status siswa. Silakan coba lagi.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Bulk activate all pending students in a specific class
  const handleActivateAllInClass = async (className: string) => {
    const pendingInClass = students.filter(
      (s) =>
        s.kelas &&
        s.kelas.toLowerCase() === className.toLowerCase() &&
        s.status_akses === 'pending'
    );

    if (pendingInClass.length === 0) return;

    setLoading(true);
    try {
      await Promise.all(
        pendingInClass.map((s) =>
          fetch(`/api/guru/students/${s.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status_akses: 'aktif' }),
          })
        )
      );
      showToast(`Berhasil mengaktifkan ${pendingInClass.length} akun siswa di kelas ${className}!`);
      await fetchTeacherStudents();
    } catch (err) {
      console.error('Gagal aktivasi massal:', err);
      showToast('Terjadi kesalahan saat aktivasi massal.');
    } finally {
      setLoading(false);
    }
  };

  // Toggle Collapse of a Class Table
  const toggleClassCollapse = (clsName: string) => {
    setCollapsedClasses((prev) => ({
      ...prev,
      [clsName]: !prev[clsName],
    }));
  };

  // Expand or Collapse All Class Tables
  const setAllCollapseState = (collapsed: boolean) => {
    const nextState: Record<string, boolean> = {};
    classesSummary.forEach((cls) => {
      nextState[cls.nama] = collapsed;
    });
    setCollapsedClasses(nextState);
  };

  // Grouped Class Structure with filtered & sorted students
  const groupedClassesData = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();

    return classesSummary.map((clsSummary) => {
      const clsName = clsSummary.nama || clsSummary.kelas;
      // Find matching class object in availableClasses for extra metadata
      const classMeta = availableClasses.find(
        (k) => k.nama.toLowerCase() === clsName.toLowerCase()
      );

      // Filter students of this class
      let classStudents = students.filter(
        (s) => s.kelas && s.kelas.toLowerCase() === clsName.toLowerCase()
      );

      // Apply Search
      if (q) {
        classStudents = classStudents.filter(
          (s) =>
            (s.nama || '').toLowerCase().includes(q) ||
            (s.nis_nip || '').toLowerCase().includes(q) ||
            (s.email || '').toLowerCase().includes(q) ||
            (Array.isArray(s.tags) && s.tags.some((t) => (t || '').toLowerCase().includes(q))) ||
            (Array.isArray(s.daftar_kategori) && s.daftar_kategori.some((k) => (k || '').toLowerCase().includes(q))) ||
            (s.riwayat_terakhir && (
              (s.riwayat_terakhir.kategori_nama || '').toLowerCase().includes(q) ||
              ((s.riwayat_terakhir as any).ujian_judul || '').toLowerCase().includes(q) ||
              ((s.riwayat_terakhir as any).mata_pelajaran || '').toLowerCase().includes(q)
            ))
        );
      }

      // Apply Status Filter
      if (statusFilter !== 'semua') {
        classStudents = classStudents.filter((s) => (s.status_akses || 'aktif') === statusFilter);
      }

      // Apply Kategori Filter
      if (kategoriFilter !== 'semua') {
        classStudents = classStudents.filter((s) => {
          const hasInDaftar = Array.isArray(s.daftar_kategori) && s.daftar_kategori.some((k) => k.toLowerCase() === kategoriFilter.toLowerCase());
          const hasInTerakhir = s.riwayat_terakhir && s.riwayat_terakhir.kategori_nama?.toLowerCase() === kategoriFilter.toLowerCase();
          const hasInList = Array.isArray(s.riwayat_list) && s.riwayat_list.some((r) => r.kategori_nama?.toLowerCase() === kategoriFilter.toLowerCase());
          return hasInDaftar || hasInTerakhir || hasInList;
        });
      }

      // Apply Hasil / Kelulusan Filter
      if (kelulusanFilter !== 'semua') {
        if (kelulusanFilter === 'tuntas') {
          classStudents = classStudents.filter((s) => (s.jumlah_tuntas || 0) > 0 || s.riwayat_terakhir?.status_tuntas === 'Tuntas');
        } else if (kelulusanFilter === 'remedial') {
          classStudents = classStudents.filter((s) => (s.jumlah_remedial || 0) > 0 || s.riwayat_terakhir?.status_tuntas === 'Remedial');
        } else if (kelulusanFilter === 'belum_ujian') {
          classStudents = classStudents.filter((s) => (s.total_ujian_diikuti || 0) === 0);
        }
      }

      // Apply Sorting
      classStudents.sort((a, b) => {
        if (sortBy === 'nama-asc') {
          return (a.nama || '').localeCompare(b.nama || '');
        } else if (sortBy === 'nama-desc') {
          return (b.nama || '').localeCompare(a.nama || '');
        } else if (sortBy === 'nis') {
          return (a.nis_nip || '').localeCompare(b.nis_nip || '');
        } else if (sortBy === 'nilai-desc') {
          const scoreA = (a as any).rata_rata_nilai ?? 0;
          const scoreB = (b as any).rata_rata_nilai ?? 0;
          return scoreB - scoreA;
        } else if (sortBy === 'nilai-asc') {
          const scoreA = (a as any).rata_rata_nilai ?? 0;
          const scoreB = (b as any).rata_rata_nilai ?? 0;
          return scoreA - scoreB;
        } else if (sortBy === 'ujian-desc') {
          const uA = (a as any).total_ujian_diikuti ?? 0;
          const uB = (b as any).total_ujian_diikuti ?? 0;
          return uB - uA;
        } else if (sortBy === 'terakhir-desc') {
          const tA = (a.riwayat_terakhir?.total_skor ?? 0);
          const tB = (b.riwayat_terakhir?.total_skor ?? 0);
          return tB - tA;
        }
        return 0;
      });

      const totalInClass = students.filter(
        (s) => s.kelas && s.kelas.toLowerCase() === clsName.toLowerCase()
      ).length;
      const activeInClass = students.filter(
        (s) =>
          s.kelas &&
          s.kelas.toLowerCase() === clsName.toLowerCase() &&
          s.status_akses !== 'pending'
      ).length;
      const pendingInClass = students.filter(
        (s) =>
          s.kelas &&
          s.kelas.toLowerCase() === clsName.toLowerCase() &&
          s.status_akses === 'pending'
      ).length;

      return {
        ...clsSummary,
        classMeta,
        students: classStudents,
        totalRawStudents: totalInClass,
        activeCount: activeInClass,
        pendingCount: pendingInClass,
      };
    });
  }, [classesSummary, students, availableClasses, searchTerm, statusFilter, kategoriFilter, kelulusanFilter, sortBy]);

  // Determine which class cards to show based on selectedClassTab
  const displayedClasses = useMemo(() => {
    if (selectedClassTab === 'semua') {
      return groupedClassesData;
    }
    return groupedClassesData.filter(
      (c) => (c.nama || c.kelas).toLowerCase() === selectedClassTab.toLowerCase()
    );
  }, [groupedClassesData, selectedClassTab]);

  // Overall Global Statistics
  const totalAllStudents = students.length;
  const totalActiveStudents = students.filter((s) => s.status_akses !== 'pending').length;
  const totalPendingStudents = students.filter((s) => s.status_akses === 'pending').length;
  const totalAttempted = students.filter((s: any) => (s.total_ujian_diikuti || 0) > 0).length;
  const totalTuntasAll = students.reduce((acc, s: any) => acc + (s.jumlah_tuntas || 0), 0);
  const totalRemedialAll = students.reduce((acc, s: any) => acc + (s.jumlah_remedial || 0), 0);

  const hasActiveFilters =
    searchTerm !== '' ||
    statusFilter !== 'semua' ||
    kategoriFilter !== 'semua' ||
    kelulusanFilter !== 'semua' ||
    sortBy !== 'nama-asc';

  const resetAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('semua');
    setKategoriFilter('semua');
    setKelulusanFilter('semua');
    setSortBy('nama-asc');
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4 z-10">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-linear-to-tr from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
            <Users className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Data Siswa Kelas Ajar
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Pengampu: {teacher?.mata_pelajaran || user?.mata_pelajaran || 'Mata Pelajaran'}
              </span>
              {teacher?.is_wali_kelas && (
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <School className="w-3 h-3" />
                  Wali Kelas: {teacher?.wali_kelas_di}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              Daftar Siswa Berdasarkan Kelas Ajar
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Setiap kelas yang Anda ampu dikelompokkan dalam tabel terpisah lengkap dengan informasi kategori ujian, hasil kelulusan, dan rekap skor.
            </p>
          </div>
        </div>

        {/* Action Buttons & Overall Quick Summary */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 z-10">
          <button
            type="button"
            onClick={() => setShowKelolaKelasModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black transition-all border border-indigo-200/80 cursor-pointer shadow-xs"
            title="Pilih atau ubah kelas yang Anda ajar"
          >
            <Settings className="w-4 h-4 text-indigo-600" />
            <span>Kelola Kelas Ajar ({classesSummary.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-all cursor-pointer shadow-sm"
            title="Cetak presensi & daftar seluruh siswa ajar"
          >
            <Printer className="w-4 h-4 text-indigo-300" />
            <span>Cetak Rombel Siswa</span>
          </button>
        </div>
      </div>

      {/* Metric Stat Cards Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-slate-400">Total Siswa Ajar</div>
            <div className="text-xl font-black text-slate-900">{totalAllStudents} Siswa</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-slate-400">Siswa Aktif</div>
            <div className="text-xl font-black text-emerald-600">{totalActiveStudents} Siswa</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-slate-400">Pernah Ujian</div>
            <div className="text-xl font-black text-blue-600">{totalAttempted} Siswa</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-black shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-slate-400">Hasil Evaluasi</div>
            <div className="text-xs font-black text-slate-900 mt-0.5 flex items-center gap-2">
              <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-extrabold">
                ✓ {totalTuntasAll} Tuntas
              </span>
              <span className="text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded font-extrabold">
                ✗ {totalRemedialAll} Remedial
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Class Quick Selection Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedClassTab('semua')}
            className={`px-4 py-2 rounded-xl text-xs font-black shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedClassTab === 'semua'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Semua Kelas Ajar ({classesSummary.length} Kelas)</span>
          </button>

          {classesSummary.map((cls) => {
            const clsName = cls.nama || cls.kelas;
            const isSelected = selectedClassTab.toLowerCase() === clsName.toLowerCase();
            return (
              <button
                key={clsName}
                type="button"
                onClick={() => setSelectedClassTab(clsName)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black shrink-0 transition-all cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-slate-100'
                }`}
              >
                <span>{clsName}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                    isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {cls.total_siswa}
                </span>
                {cls.is_wali && (
                  <span className="text-[9px] bg-emerald-500 text-white px-1.5 py-0.2 rounded-full font-bold">
                    Wali
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Global Expand / Collapse All */}
        {selectedClassTab === 'semua' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAllCollapseState(false)}
              className="text-[11px] font-bold text-slate-600 hover:text-indigo-600 px-2 py-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Buka Semua Tabel
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
              onClick={() => setAllCollapseState(true)}
              className="text-[11px] font-bold text-slate-600 hover:text-indigo-600 px-2 py-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Tutup Semua Tabel
            </button>
          </div>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama, NIS, kategori ujian..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-start lg:justify-end">
            {/* Kategori Ujian Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider hidden sm:inline">
                Kategori:
              </span>
              <select
                value={kategoriFilter}
                onChange={(e) => setKategoriFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="semua">Semua Kategori Ujian</option>
                {allUniqueCategories.map((kat) => (
                  <option key={kat} value={kat}>
                    {kat}
                  </option>
                ))}
              </select>
            </div>

            {/* Hasil / Kelulusan Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider hidden sm:inline">
                Hasil:
              </span>
              <select
                value={kelulusanFilter}
                onChange={(e) => setKelulusanFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="semua">Semua Hasil Ujian</option>
                <option value="tuntas">Hanya Tuntas (≥ KKM)</option>
                <option value="remedial">Hanya Remedial (&lt; KKM)</option>
                <option value="belum_ujian">Belum Pernah Ujian</option>
              </select>
            </div>

            {/* Status Akun Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider hidden sm:inline">
                Akun:
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="semua">Semua Status</option>
                <option value="aktif">Hanya Aktif</option>
                <option value="pending">Hanya Pending</option>
              </select>
            </div>

            {/* Sort By */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider hidden sm:inline">
                Urutkan:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="nama-asc">Nama Siswa (A - Z)</option>
                <option value="nama-desc">Nama Siswa (Z - A)</option>
                <option value="nis">Nomor Induk Siswa (NIS)</option>
                <option value="nilai-desc">Nilai Rata-rata Tertinggi</option>
                <option value="nilai-asc">Nilai Rata-rata Terendah</option>
                <option value="terakhir-desc">Nilai Ujian Terakhir Tertinggi</option>
                <option value="ujian-desc">Partisipasi Ujian Terbanyak</option>
              </select>
            </div>

            {/* Reset Filters Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="Reset semua filter"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Filter Badges */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-400 font-bold">Filter Aktif:</span>
            {searchTerm && (
              <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-lg border border-indigo-200 flex items-center gap-1">
                Pencarian: "{searchTerm}"
                <X className="w-3 h-3 cursor-pointer" onClick={() => setSearchTerm('')} />
              </span>
            )}
            {kategoriFilter !== 'semua' && (
              <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-lg border border-blue-200 flex items-center gap-1">
                Kategori: {kategoriFilter}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setKategoriFilter('semua')} />
              </span>
            )}
            {kelulusanFilter !== 'semua' && (
              <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-lg border border-purple-200 flex items-center gap-1">
                Hasil: {kelulusanFilter === 'tuntas' ? 'Tuntas' : kelulusanFilter === 'remedial' ? 'Remedial' : 'Belum Ujian'}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setKelulusanFilter('semua')} />
              </span>
            )}
            {statusFilter !== 'semua' && (
              <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded-lg border border-amber-200 flex items-center gap-1">
                Status: {statusFilter}
                <X className="w-3 h-3 cursor-pointer" onClick={() => setStatusFilter('semua')} />
              </span>
            )}
          </div>
        )}
      </div>

      {/* CLASS TABLES CONTAINER */}
      {loading ? (
        <div className="bg-white rounded-3xl p-16 border border-slate-200/80 text-center shadow-xs">
          <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs font-bold text-slate-600">Memuat data tabel siswa kelas ajar...</p>
        </div>
      ) : displayedClasses.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 border border-slate-200/80 text-center shadow-xs space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <School className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-900">Belum Ada Kelas yang Diampu</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Anda belum memilih rombel kelas yang diajar. Klik tombol di bawah untuk memilih kelas yang Anda ampu sekarang.
          </p>
          <button
            type="button"
            onClick={() => setShowKelolaKelasModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-md hover:bg-indigo-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Pilih Kelas yang Anda Ajar</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {displayedClasses.map((clsGroup) => {
            const clsName = clsGroup.nama || clsGroup.kelas;
            const isCollapsed = Boolean(collapsedClasses[clsName]);
            const filteredStudentCount = clsGroup.students.length;
            const hasPending = clsGroup.pendingCount > 0;

            return (
              <div
                key={clsName}
                id={`table-kelas-${clsName.replace(/\s+/g, '-').toLowerCase()}`}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden transition-all"
              >
                {/* CLASS TABLE HEADER CARD */}
                <div className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Class Identity */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-base shadow-md shadow-indigo-600/20 shrink-0">
                      {clsName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-black text-slate-900 tracking-tight">
                          Tabel Kelas {clsName}
                        </h2>
                        {clsGroup.jurusan && (
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700">
                            {clsGroup.jurusan}
                          </span>
                        )}
                        {clsGroup.is_wali ? (
                          <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                            <School className="w-3 h-3" />
                            ★ Anda Wali Kelas
                          </span>
                        ) : (
                          clsGroup.wali_kelas &&
                          clsGroup.wali_kelas !== '-' && (
                            <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                              Wali: {clsGroup.wali_kelas}
                            </span>
                          )
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Menampilkan {filteredStudentCount} dari {clsGroup.totalRawStudents} siswa terdaftar di rombel ini
                      </p>
                    </div>
                  </div>

                  {/* Right: Summary Badges & Quick Table Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
                      <span className="text-slate-400 font-medium">Siswa:</span>
                      <span className="font-black text-slate-900">{clsGroup.totalRawStudents}</span>
                    </div>

                    <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs">
                      <span className="text-emerald-600 font-medium">Aktif:</span>
                      <span className="font-black text-emerald-800">{clsGroup.activeCount}</span>
                    </div>

                    {clsGroup.pendingCount > 0 && (
                      <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-300 px-3 py-1.5 rounded-xl text-xs">
                        <span className="text-amber-700 font-medium">Pending:</span>
                        <span className="font-black text-amber-900">{clsGroup.pendingCount}</span>
                      </div>
                    )}

                    {clsGroup.rata_rata_skor > 0 && (
                      <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl text-xs">
                        <span className="text-indigo-600 font-medium">Rata-rata:</span>
                        <span className="font-black text-indigo-900">{clsGroup.rata_rata_skor}</span>
                      </div>
                    )}

                    {clsGroup.tingkat_kelulusan !== undefined && (
                      <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl text-xs">
                        <span className="text-blue-600 font-medium">Kelulusan:</span>
                        <span className="font-black text-blue-900">{clsGroup.tingkat_kelulusan}%</span>
                      </div>
                    )}

                    {/* Bulk activate if pending exists */}
                    {hasPending && (
                      <button
                        type="button"
                        onClick={() => handleActivateAllInClass(clsName)}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black rounded-xl transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                        title={`Aktifkan semua ${clsGroup.pendingCount} akun siswa pending di kelas ${clsName}`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Aktivasi Semua Pending</span>
                      </button>
                    )}

                    {/* Collapse / Expand Toggle */}
                    <button
                      type="button"
                      onClick={() => toggleClassCollapse(clsName)}
                      className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-colors cursor-pointer"
                      title={isCollapsed ? 'Buka Tabel' : 'Tutup Tabel'}
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* CLASS TABLE BODY */}
                {!isCollapsed && (
                  <div>
                    {clsGroup.students.length === 0 ? (
                      <div className="py-12 px-6 text-center text-slate-400 text-xs space-y-1">
                        <p className="font-bold text-slate-600">
                          Tidak ada siswa di kelas {clsName} yang sesuai dengan kriteria filter.
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {searchTerm || kategoriFilter !== 'semua' || kelulusanFilter !== 'semua' || statusFilter !== 'semua'
                            ? 'Silakan ubah kata kunci atau reset filter pencarian.'
                            : 'Belum ada data siswa terdaftar di kelas ini.'}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/40 text-[11px] font-black uppercase tracking-wider text-slate-400">
                              <th className="py-3 px-3 sm:px-4 w-10 text-center">No</th>
                              <th className="py-3 px-4 min-w-[200px]">Siswa</th>
                              <th className="py-3 px-3 min-w-[100px]">NIS</th>
                              <th className="py-3 px-3 min-w-[100px]">Status Akun</th>
                              <th className="py-3 px-4 min-w-[180px]">Kategori Ujian Diikuti</th>
                              <th className="py-3 px-4 min-w-[220px]">Ujian & Nilai Terakhir</th>
                              <th className="py-3 px-4 min-w-[160px]">Hasil & Ketuntasan</th>
                              <th className="py-3 px-4 text-right min-w-[130px]">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {clsGroup.students.map((siswa: any, index: number) => {
                              const isActionLoading = actionLoadingId === siswa.id;
                              const riwayat = siswa.riwayat_terakhir;
                              const katColor = riwayat?.kategori_nama ? getKategoriBadgeColor(riwayat.kategori_nama) : null;
                              const isPassed = riwayat ? (riwayat.status_tuntas === 'Tuntas' || (riwayat.total_skor ?? 0) >= (riwayat.kkm || 75)) : false;

                              return (
                                <tr
                                  key={siswa.id}
                                  className="hover:bg-indigo-50/30 transition-colors group"
                                >
                                  {/* Row Number */}
                                  <td className="py-3.5 px-3 sm:px-4 text-center font-mono font-bold text-slate-400 text-[11px]">
                                    {index + 1}
                                  </td>

                                  {/* Student Name, Avatar & Email */}
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-black text-xs shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                        {(siswa.nama || 'S').substring(0, 2).toUpperCase()}
                                      </div>
                                      <div className="min-w-0">
                                        <div className="font-extrabold text-slate-900 truncate flex items-center gap-1.5">
                                          <span>{siswa.nama}</span>
                                          {Array.isArray(siswa.tags) && siswa.tags.length > 0 && siswa.tags[0] !== 'Reguler' && (
                                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                              {siswa.tags[0]}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                                          <Mail className="w-3 h-3 text-slate-300 inline" />
                                          {siswa.email || `${siswa.nis_nip}@siswa.sch.id`}
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {/* NIS */}
                                  <td className="py-3.5 px-3 font-mono font-bold text-slate-700 text-xs">
                                    {siswa.nis_nip}
                                  </td>

                                  {/* Access Status & Quick Toggle */}
                                  <td className="py-3.5 px-3">
                                    {siswa.status_akses === 'aktif' ? (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-black text-[10px] border border-emerald-200">
                                        <CheckCircle2 className="w-3 h-3" />
                                        Aktif
                                      </span>
                                    ) : (
                                      <div className="flex items-center gap-1.5">
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-black text-[10px] border border-amber-300">
                                          <Clock className="w-3 h-3" />
                                          Pending
                                        </span>
                                        <button
                                          type="button"
                                          disabled={isActionLoading}
                                          onClick={() =>
                                            handleToggleStudentStatus(siswa.id, siswa.status_akses)
                                          }
                                          className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 underline decoration-indigo-300 cursor-pointer disabled:opacity-50"
                                        >
                                          {isActionLoading ? '...' : 'Aktifkan'}
                                        </button>
                                      </div>
                                    )}
                                  </td>

                                  {/* Kategori Ujian Diikuti */}
                                  <td className="py-3.5 px-4">
                                    {Array.isArray(siswa.daftar_kategori) && siswa.daftar_kategori.length > 0 ? (
                                      <div className="flex flex-wrap gap-1">
                                        {siswa.daftar_kategori.map((kat: string) => {
                                          const kColor = getKategoriBadgeColor(kat);
                                          return (
                                            <span
                                              key={kat}
                                              className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${kColor.bg} ${kColor.text} ${kColor.border}`}
                                              title={`Kategori: ${kat}`}
                                            >
                                              <span className={`w-1.5 h-1.5 rounded-full ${kColor.dot}`} />
                                              <span>{kat}</span>
                                            </span>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <span className="text-[10px] text-slate-400 italic">
                                        Belum ada kategori
                                      </span>
                                    )}
                                  </td>

                                  {/* Ujian & Nilai Terakhir */}
                                  <td className="py-3.5 px-4">
                                    {riwayat ? (
                                      <div className="space-y-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          {katColor && (
                                            <span
                                              className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded border ${katColor.bg} ${katColor.text} ${katColor.border}`}
                                            >
                                              {riwayat.kategori_nama || 'Ujian'}
                                            </span>
                                          )}
                                          <span className="font-extrabold text-slate-800 truncate max-w-[150px]" title={riwayat.ujian_judul}>
                                            {riwayat.ujian_judul || 'Ujian'}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-[11px]">
                                          <div className="font-extrabold text-indigo-700 flex items-center gap-1">
                                            <Award className="w-3 h-3 text-indigo-600" />
                                            <span>Skor: {riwayat.total_skor}</span>
                                          </div>
                                          <span className="text-slate-400 font-medium text-[10px]">
                                            (KKM: {riwayat.kkm || 75})
                                          </span>
                                          {riwayat.predikat && (
                                            <span
                                              className={`text-[9px] font-black px-1.5 py-0.2 rounded border ${getPredikatStyle(riwayat.predikat)}`}
                                            >
                                              Predikat {riwayat.predikat}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-slate-400 text-[10px]">
                                          {new Date(
                                            riwayat.waktu_selesai || riwayat.waktu_mulai
                                          ).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                          })}
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400 text-[11px] italic">
                                        Belum mengikuti ujian
                                      </span>
                                    )}
                                  </td>

                                  {/* Hasil & Ketuntasan */}
                                  <td className="py-3.5 px-4">
                                    {riwayat ? (
                                      <div className="space-y-1">
                                        <div>
                                          {isPassed ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-black text-[10px] border border-emerald-200">
                                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                              Tuntas
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-black text-[10px] border border-rose-200">
                                              <XCircle className="w-3 h-3 text-rose-600" />
                                              Remedial
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[10px] text-slate-500 font-medium">
                                          {siswa.total_ujian_diikuti || 0} Ujian • Rata-rata: <strong className="text-indigo-700 font-black">{siswa.rata_rata_nilai ?? 0}</strong>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[9px] font-extrabold">
                                          <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-100">
                                            ✓ {siswa.jumlah_tuntas || 0} Tuntas
                                          </span>
                                          <span className="text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-100">
                                            ✗ {siswa.jumlah_remedial || 0} Remedial
                                          </span>
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400 text-[10px] italic">
                                        Belum ada nilai
                                      </span>
                                    )}
                                  </td>

                                  {/* Action Buttons */}
                                  <td className="py-3.5 px-4 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setSelectedStudentForRiwayat(siswa)}
                                        className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black px-3 py-1.5 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
                                        title={`Buka riwayat lengkap & transkrip ujian ${siswa.nama}`}
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Riwayat</span>
                                      </button>
                                      {riwayat && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const rec = allRiwayat.find((r) => r.id === riwayat.id) || (riwayat as any);
                                            const exam = allUjian.find((u) => u.id === riwayat.ujian_id);
                                            setSelectedRecordForPrint({ record: rec, exam });
                                          }}
                                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
                                          title={`Cetak hasil ujian terakhir ${siswa.nama}`}
                                        >
                                          <Printer className="w-3.5 h-3.5" />
                                        </button>
                                      )}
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
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: KELOLA KELAS AJAR GURU */}
      {showKelolaKelasModal && (
        <KelolaKelasAjarModal
          currentTaughtClasses={classesSummary.map((c) => c.nama || c.kelas)}
          availableClasses={availableClasses}
          teacherId={teacher?.id || user?.id || ''}
          teacherEmail={teacher?.email || user?.email || ''}
          onClose={() => setShowKelolaKelasModal(false)}
          onSuccess={async () => {
            setShowKelolaKelasModal(false);
            showToast('Daftar kelas ajar Anda berhasil diperbarui!');
            await fetchTeacherStudents();
          }}
        />
      )}

      {/* MODAL: CETAK ROMBEL SISWA (PRINT PREVIEW) */}
      {showPrintModal && (
        <CetakRombelModal
          teacher={teacher || user}
          groupedClasses={groupedClassesData}
          onClose={() => setShowPrintModal(false)}
        />
      )}

      {/* STUDENT HISTORY MODAL */}
      {selectedStudentForRiwayat && (
        <RiwayatSiswaModal
          siswa={selectedStudentForRiwayat}
          allStudents={students}
          allRiwayat={allRiwayat}
          allUjian={allUjian}
          onClose={() => setSelectedStudentForRiwayat(null)}
          onSelectStudent={(st) => setSelectedStudentForRiwayat(st)}
        />
      )}

      {/* PRINT ATTEMPT REPORT MODAL */}
      {selectedRecordForPrint && (
        <CetakHasilSiswaModal
          record={selectedRecordForPrint.record}
          ujian={selectedRecordForPrint.exam}
          onClose={() => setSelectedRecordForPrint(null)}
        />
      )}
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: KELOLA KELAS AJAR MODAL
// ==========================================
interface KelolaKelasAjarModalProps {
  currentTaughtClasses: string[];
  availableClasses: Kelas[];
  teacherId: string;
  teacherEmail: string;
  onClose: () => void;
  onSuccess: () => void;
}

const KelolaKelasAjarModal: React.FC<KelolaKelasAjarModalProps> = ({
  currentTaughtClasses,
  availableClasses,
  teacherId,
  teacherEmail,
  onClose,
  onSuccess,
}) => {
  const [selectedClasses, setSelectedClasses] = useState<string[]>(currentTaughtClasses);
  const [saving, setSaving] = useState(false);
  const [searchCls, setSearchCls] = useState('');

  const toggleClass = (clsName: string) => {
    if (selectedClasses.includes(clsName)) {
      setSelectedClasses(selectedClasses.filter((c) => c !== clsName));
    } else {
      setSelectedClasses([...selectedClasses, clsName]);
    }
  };

  const handleSave = async () => {
    if (selectedClasses.length === 0) {
      alert('Pilih minimal satu kelas ajar!');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/guru/classes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guru_id: teacherId,
          email: teacherEmail,
          kelas_ajar: selectedClasses,
        }),
      });

      if (res.ok) {
        onSuccess();
      } else {
        alert('Gagal menyimpan kelas ajar.');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = availableClasses.filter(
    (k) =>
      k.nama.toLowerCase().includes(searchCls.toLowerCase()) ||
      k.kode.toLowerCase().includes(searchCls.toLowerCase()) ||
      (k.jurusan && k.jurusan.toLowerCase().includes(searchCls.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Kelola Rombel / Kelas yang Anda Ajar</h3>
              <p className="text-xs text-slate-500">
                Pilih rombongan belajar kelas yang Anda ampu untuk memunculkan tabel siswa otomatis
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Search Bar */}
        <div className="px-6 pt-4 pb-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchCls}
              onChange={(e) => setSearchCls(e.target.value)}
              placeholder="Cari nama kelas atau jurusan..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Class Selection List */}
        <div className="p-6 overflow-y-auto flex-1 space-y-2.5 scrollbar-thin">
          <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
            Daftar Kelas Sekolah ({selectedClasses.length} Terpilih)
          </div>

          {filtered.map((cls) => {
            const isChecked = selectedClasses.includes(cls.nama);
            return (
              <div
                key={cls.id || cls.nama}
                onClick={() => toggleClass(cls.nama)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  isChecked
                    ? 'bg-indigo-50/70 border-indigo-300 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-lg flex items-center justify-center transition-colors ${
                      isChecked
                        ? 'bg-indigo-600 text-white'
                        : 'border-2 border-slate-300 bg-white'
                    }`}
                  >
                    {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                      <span>{cls.nama}</span>
                      {cls.jurusan && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded">
                          {cls.jurusan}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      Kode: {cls.kode} • Wali Kelas: {cls.wali_kelas || 'Belum diatur'}
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isChecked ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {isChecked ? 'Diampu' : 'Tidak'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="p-5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="text-xs text-slate-500 font-medium">
            <strong className="text-indigo-600">{selectedClasses.length}</strong> kelas dipilih
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              {saving && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              <span>{saving ? 'Menyimpan...' : 'Simpan Kelas Ajar'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: CETAK ROMBEL SISWA MODAL
// ==========================================
interface CetakRombelModalProps {
  teacher: any;
  groupedClasses: any[];
  onClose: () => void;
}

const CetakRombelModal: React.FC<CetakRombelModalProps> = ({
  teacher,
  groupedClasses,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header Controls */}
        <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2.5">
            <Printer className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-black text-slate-900">
              Pratinjau Cetak Daftar & Rekap Siswa Kelas Ajar
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Sekarang (Ctrl + P)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Area */}
        <div className="p-8 overflow-y-auto flex-1 space-y-8 bg-white font-serif text-slate-900 print:p-0">
          {/* Official Letterhead */}
          <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
            <h2 className="text-xl font-bold uppercase tracking-wider">
              DAFTAR SISWA & PRESENSI KELAS AJAR
            </h2>
            <p className="text-xs uppercase tracking-wider font-sans text-slate-600">
              SISTEM CBT DRIVE EXAM • TAHUN AJARAN 2025/2026
            </p>
            <div className="text-xs font-sans text-slate-700 pt-2 flex justify-center gap-6">
              <span>
                Guru Pengampu: <strong>{teacher?.nama || 'Guru'}</strong>
              </span>
              <span>
                Mata Pelajaran: <strong>{teacher?.mata_pelajaran || 'Umum'}</strong>
              </span>
              <span>
                NIP: <strong>{teacher?.nis_nip}</strong>
              </span>
            </div>
          </div>

          {/* Tables Per Class */}
          {groupedClasses.map((clsGroup) => {
            const clsName = clsGroup.nama || clsGroup.kelas;
            return (
              <div key={clsName} className="space-y-3 break-inside-avoid">
                <div className="flex justify-between items-center bg-slate-100 p-2.5 rounded font-sans">
                  <div className="font-bold text-sm">
                    KELAS: <span className="uppercase text-indigo-900">{clsName}</span> ({clsGroup.jurusan || 'Umum'})
                  </div>
                  <div className="text-xs text-slate-600">
                    Total: {clsGroup.students.length} Siswa • Wali Kelas: {clsGroup.wali_kelas || '-'}
                  </div>
                </div>

                <table className="w-full border-collapse border border-slate-300 text-xs font-sans">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700">
                      <th className="border border-slate-300 p-2 w-8 text-center">No</th>
                      <th className="border border-slate-300 p-2 text-left w-24">NIS</th>
                      <th className="border border-slate-300 p-2 text-left">Nama Lengkap Siswa</th>
                      <th className="border border-slate-300 p-2 text-center w-16">Status</th>
                      <th className="border border-slate-300 p-2 text-left">Kategori Ujian Diikuti</th>
                      <th className="border border-slate-300 p-2 text-center w-28">Nilai Terakhir</th>
                      <th className="border border-slate-300 p-2 text-center w-20">Hasil</th>
                      <th className="border border-slate-300 p-2 text-center w-16">Rata-rata</th>
                      <th className="border border-slate-300 p-2 text-center w-24">Paraf</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clsGroup.students.map((st: any, idx: number) => {
                      const riwayat = st.riwayat_terakhir;
                      const isPassed = riwayat ? (riwayat.status_tuntas === 'Tuntas' || (riwayat.total_skor ?? 0) >= (riwayat.kkm || 75)) : null;

                      return (
                        <tr key={st.id}>
                          <td className="border border-slate-300 p-2 text-center">{idx + 1}</td>
                          <td className="border border-slate-300 p-2 font-mono font-semibold">{st.nis_nip}</td>
                          <td className="border border-slate-300 p-2 font-semibold">
                            <div>{st.nama}</div>
                            {st.email && <div className="text-[10px] text-slate-500">{st.email}</div>}
                          </td>
                          <td className="border border-slate-300 p-2 text-center capitalize">
                            <span className={st.status_akses === 'pending' ? 'text-amber-700 font-bold' : 'text-emerald-700'}>
                              {st.status_akses || 'aktif'}
                            </span>
                          </td>
                          <td className="border border-slate-300 p-2">
                            {Array.isArray(st.daftar_kategori) && st.daftar_kategori.length > 0 ? (
                              <span className="font-semibold text-slate-800">
                                {st.daftar_kategori.join(', ')}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">-</span>
                            )}
                          </td>
                          <td className="border border-slate-300 p-2 text-center">
                            {riwayat ? (
                              <div>
                                <span className="font-bold text-indigo-900">
                                  {riwayat.total_skor}
                                </span>
                                {riwayat.predikat && (
                                  <span className="ml-1 font-bold">({riwayat.predikat})</span>
                                )}
                                {riwayat.kategori_nama && (
                                  <div className="text-[9px] text-slate-500 truncate max-w-[100px] mx-auto">
                                    {riwayat.kategori_nama}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">-</span>
                            )}
                          </td>
                          <td className="border border-slate-300 p-2 text-center font-bold">
                            {isPassed === true && (
                              <span className="text-emerald-700">Tuntas</span>
                            )}
                            {isPassed === false && (
                              <span className="text-rose-700">Remedial</span>
                            )}
                            {isPassed === null && (
                              <span className="text-slate-400 italic font-normal text-[11px]">-</span>
                            )}
                          </td>
                          <td className="border border-slate-300 p-2 text-center font-bold">
                            {st.rata_rata_nilai ?? '-'}
                          </td>
                          <td className="border border-slate-300 p-2"></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}

          {/* Footer Signature */}
          <div className="pt-6 font-sans flex justify-between text-xs break-inside-avoid">
            <div>
              <p>Mengetahui,</p>
              <p>Kepala Sekolah / Waka Kurikulum</p>
              <div className="h-16"></div>
              <p className="font-bold underline">Drs. H. Mulyadi, M.Pd.</p>
              <p>NIP. 198501012010011001</p>
            </div>

            <div>
              <p>Dicetak pada: {currentDate}</p>
              <p>Guru Pengampu Mata Pelajaran,</p>
              <div className="h-16"></div>
              <p className="font-bold underline">{teacher?.nama}</p>
              <p>NIP. {teacher?.nis_nip}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

