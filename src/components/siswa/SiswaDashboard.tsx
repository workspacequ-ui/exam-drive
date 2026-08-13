import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { KategoriUjian, Kelas, RiwayatPercobaan, Ujian } from '../../types';
import { TokenModal } from './TokenModal';
import { ExamWorkspace } from './ExamWorkspace';
import { ExamResultModal } from './ExamResultModal';
import { SiswaMateri } from './SiswaMateri';
import { SiswaReportUjian } from './SiswaReportUjian';
import { SiswaBio } from './SiswaBio';
import { SiswaProgramUnggulan } from './SiswaProgramUnggulan';
import { MarketplaceView } from '../marketplace/MarketplaceView';
import { CetakHasilSiswaModal } from '../admin/CetakHasilSiswaModal';
import { formatIndoDate } from '../../lib/utils';
import {
  FileText,
  Clock,
  KeyRound,
  GraduationCap,
  LogOut,
  Sparkles,
  History,
  CheckCircle2,
  AlertCircle,
  Play,
  Award,
  FolderKanban,
  Tag,
  Layers,
  BookOpen,
  FileSpreadsheet,
  Menu,
  X,
  UserCheck,
  BarChart3,
  User,
  ShoppingBag,
  School,
  Filter,
  Globe,
  Laptop,
  Printer,
} from 'lucide-react';

export const SiswaDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeStudentTab, setActiveStudentTab] = useState<'ujian' | 'materi' | 'program_unggulan' | 'report' | 'cetak_laporan' | 'bio' | 'marketplace'>('ujian');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [ujians, setUjians] = useState<Ujian[]>([]);
  const [kategoris, setKategoris] = useState<KategoriUjian[]>([]);
  const [kelases, setKelases] = useState<Kelas[]>([]);
  const [selectedKategoriId, setSelectedKategoriId] = useState<string>('all');
  const [selectedKelasFilter, setSelectedKelasFilter] = useState<string>('mine');
  const [historyList, setHistoryList] = useState<RiwayatPercobaan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Active exam session state
  const [selectedExamForToken, setSelectedExamForToken] = useState<Ujian | null>(null);
  const [activeSessionExam, setActiveSessionExam] = useState<{
    exam: Ujian;
    attemptNum: number;
  } | null>(null);

  // Result modal state
  const [completedResult, setCompletedResult] = useState<RiwayatPercobaan | null>(null);
  const [showMarketplaceSidebar, setShowMarketplaceSidebar] = useState<boolean>(true);
  const [printHistoryItem, setPrintHistoryItem] = useState<{ record: RiwayatPercobaan; exam?: Ujian } | null>(null);

  const fetchStudentData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const [resUjian, resKat, resKelas, resHistory, resMarketplace] = await Promise.all([
        fetch(`/api/ujians?kelas=${encodeURIComponent(user.kelas || '')}`),
        fetch('/api/kategori'),
        fetch('/api/kelas'),
        fetch(`/api/riwayat?siswa_id=${user.id}`),
        fetch('/api/marketplace'),
      ]);

      const dataUjian = await resUjian.json();
      const dataKat = await resKat.json();
      const dataKelas = await resKelas.json();
      const dataHistory = await resHistory.json();
      const dataMarketplace = await resMarketplace.json();

      setUjians(Array.isArray(dataUjian) ? dataUjian : []);
      setKategoris(Array.isArray(dataKat) ? dataKat : []);
      setKelases(Array.isArray(dataKelas) ? dataKelas : []);
      setHistoryList(Array.isArray(dataHistory) ? dataHistory : []);

      if (dataMarketplace && typeof dataMarketplace.tampilkan_di_sidebar === 'boolean') {
        setShowMarketplaceSidebar(dataMarketplace.tampilkan_di_sidebar);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, [user]);

  const handleStartTokenModal = async (exam: Ujian) => {
    if (exam.token_mode === 'public') {
      // Direct access! Automatically validate & start without asking token
      try {
        const res = await fetch(`/api/ujians/${exam.id}/validate-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: exam.token || 'PUBLIC',
            siswa_id: user?.id,
          }),
        });
        const data = await res.json();
        if (res.ok && data.valid) {
          handleTokenValidated(data.exam, data.nextAttemptNum);
          return;
        } else if (!res.ok) {
          alert(data.message || 'Gagal memulai ujian');
          return;
        }
      } catch (err) {
        console.error('Auto validate public exam error:', err);
      }
    }
    setSelectedExamForToken(exam);
  };

  const handleTokenValidated = (validatedExam: Ujian, nextAttemptNum: number) => {
    setSelectedExamForToken(null);
    setActiveSessionExam({
      exam: validatedExam,
      attemptNum: nextAttemptNum,
    });
  };

  const handleFinishExamSubmit = (result: RiwayatPercobaan) => {
    setActiveSessionExam(null);
    setCompletedResult(result);
    fetchStudentData();
  };

  // If in active exam session, show full-screen ExamWorkspace
  if (activeSessionExam && user) {
    return (
      <ExamWorkspace
        exam={activeSessionExam.exam}
        student={user}
        attemptNum={activeSessionExam.attemptNum}
        onFinishSubmit={handleFinishExamSubmit}
        onCancel={() => setActiveSessionExam(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans">
      {/* Mobile Backdrop Overlay */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-72 md:w-64 bg-white border-r border-slate-200/90 flex flex-col justify-between transition-transform duration-300 ease-in-out shrink-0 ${
          mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Sidebar Header / Logo */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-slate-900 text-sm tracking-tight">
                CBT Drive Exam
              </div>
              <div className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                Portal Siswa
              </div>
            </div>
          </div>

          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Menu Links */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">
              Menu Portal Siswa
            </div>

            <button
              onClick={() => {
                setActiveStudentTab('ujian');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                activeStudentTab === 'ujian'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className={`w-4 h-4 shrink-0 ${activeStudentTab === 'ujian' ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">Ujianku (CBT & LJK)</span>
            </button>

            <button
              onClick={() => {
                setActiveStudentTab('materi');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                activeStudentTab === 'materi'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BookOpen className={`w-4 h-4 shrink-0 ${activeStudentTab === 'materi' ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">Materi Pembelajaran</span>
            </button>

            <button
              onClick={() => {
                setActiveStudentTab('program_unggulan');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                activeStudentTab === 'program_unggulan'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Sparkles className={`w-4 h-4 shrink-0 ${activeStudentTab === 'program_unggulan' ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">Program Unggulan</span>
            </button>

            {showMarketplaceSidebar && (
              <button
                onClick={() => {
                  setActiveStudentTab('marketplace');
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                  activeStudentTab === 'marketplace'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <ShoppingBag className={`w-4 h-4 shrink-0 ${activeStudentTab === 'marketplace' ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">Marketplace Toko</span>
              </button>
            )}

            <button
              onClick={() => {
                setActiveStudentTab('report');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                activeStudentTab === 'report'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BarChart3 className={`w-4 h-4 shrink-0 ${activeStudentTab === 'report' ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">Report Ujian</span>
            </button>

            <button
              onClick={() => {
                setActiveStudentTab('cetak_laporan');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                activeStudentTab === 'cetak_laporan'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Printer className={`w-4 h-4 shrink-0 ${activeStudentTab === 'cetak_laporan' ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">Cetak Laporan Hasil</span>
            </button>
          </div>
        </div>

        {/* Sidebar Footer / User Info */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <button
              onClick={() => {
                setActiveStudentTab('bio');
                setMobileSidebarOpen(false);
              }}
              className="w-full flex items-center gap-2.5 min-w-0 text-left hover:bg-slate-50 p-1.5 -m-1.5 rounded-xl transition-colors cursor-pointer"
            >
              {user?.foto_profil ? (
                <img
                  src={user.foto_profil}
                  alt={user.nama}
                  className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-200"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-extrabold text-xs shrink-0">
                  <GraduationCap className="w-5 h-5 text-blue-600" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.nama}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-bold text-blue-600 font-mono">NIS: {user?.nis_nip}</span>
                  <span className="text-[9px] font-extrabold px-1.5 py-0.2 bg-indigo-50 text-indigo-700 rounded-md">
                    {user?.kelas || 'XII IPA'}
                  </span>
                </div>
              </div>
            </button>

            <button
              onClick={logout}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar / Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-xs h-16 flex items-center px-4 sm:px-6 justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              title="Buka Sidebar Navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-none">
                {activeStudentTab === 'bio'
                  ? 'Bio & Informasi Akun Siswa'
                  : activeStudentTab === 'report'
                  ? 'Report Ujian & Analytics'
                  : activeStudentTab === 'cetak_laporan'
                  ? 'Cetak Laporan Hasil & Rapor Siswa'
                  : activeStudentTab === 'materi'
                  ? 'Materi Pembelajaran'
                  : activeStudentTab === 'program_unggulan'
                  ? 'Program Unggulan Pilihan'
                  : activeStudentTab === 'marketplace'
                  ? 'Marketplace Toko Sekolah'
                  : 'Ujianku'}
              </h1>
              <p className="text-[11px] text-slate-400 mt-1 hidden sm:block">
                Portal Pembelajaran & Evaluasi Ujian Siswa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveStudentTab('bio')}
              className={`flex items-center gap-2 border px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeStudentTab === 'bio'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-blue-50/70 hover:bg-blue-100/80 border-blue-100 text-slate-800'
              }`}
              title="Lihat Bio & Informasi Akun"
            >
              {user?.foto_profil ? (
                <img
                  src={user.foto_profil}
                  alt={user.nama}
                  className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/40"
                />
              ) : (
                <User className={`w-4 h-4 ${activeStudentTab === 'bio' ? 'text-white' : 'text-blue-600'}`} />
              )}
              <span>{user?.nama}</span>
              <span className={`font-mono text-[11px] ${activeStudentTab === 'bio' ? 'text-blue-100' : 'text-blue-600'}`}>({user?.kelas})</span>
            </button>
          </div>
        </header>

        {/* Main Student Portal Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          {activeStudentTab === 'bio' && user ? (
            <SiswaBio user={user} />
          ) : activeStudentTab === 'report' && user ? (
            <SiswaReportUjian user={user} initialOpenPrint={false} />
          ) : activeStudentTab === 'cetak_laporan' && user ? (
            <SiswaReportUjian user={user} initialOpenPrint={true} />
          ) : activeStudentTab === 'materi' ? (
            <SiswaMateri user={user} />
          ) : activeStudentTab === 'program_unggulan' ? (
            <SiswaProgramUnggulan />
          ) : activeStudentTab === 'marketplace' ? (
            <MarketplaceView isAdmin={false} />
          ) : (
          <>
            {/* Banner */}
        <div className="bg-linear-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-3xl p-6 text-white shadow-xl shadow-blue-500/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 translate-x-12 -translate-y-12 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold mb-2 text-blue-100">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Kelas: {user?.kelas || 'XII IPA'}</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight">
                Selamat Datang, {user?.nama}!
              </h1>
              <p className="text-xs text-blue-100/90 mt-1 max-w-xl">
                Pilihlah paket ujian yang tersedia di bawah ini. Pastikan Anda telah memiliki Token Ujian dari Pengawas sebelum menekan tombol Mulai.
              </p>
            </div>
          </div>
        </div>

        {/* Category & Class Filter Menu Controls */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-blue-600" />
              <div>
                <h2 className="text-sm font-extrabold text-slate-800">Filter Ujian & Kategori</h2>
                <p className="text-[11px] text-slate-500">
                  Ujian disaring otomatis berdasarkan kelas Anda (<strong className="text-blue-600">{user?.kelas || 'Semua Kelas'}</strong>) dan kategori ujian.
                </p>
              </div>
            </div>

            {/* Class Target Selection Filter */}
            <div className="flex items-center gap-2 shrink-0">
              <School className="w-4 h-4 text-slate-400" />
              <select
                value={selectedKelasFilter}
                onChange={(e) => setSelectedKelasFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="mine">Ujian Kelas Saya ({user?.kelas || 'XII IPA 1'})</option>
                <option value="all">Tampilkan Semua Ujian</option>
                {kelases.map((k) => (
                  <option key={k.id} value={k.nama}>
                    Filter: {k.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedKategoriId('all')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                selectedKategoriId === 'all'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Semua Kategori</span>
            </button>

            {kategoris.map((kat) => {
              const isSelected = selectedKategoriId === kat.id;
              return (
                <button
                  key={kat.id}
                  onClick={() => setSelectedKategoriId(kat.id)}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>{kat.nama}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Exams Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Daftar Paket Ujian Tersedia
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Menampilkan {
                ujians.filter((u) => {
                  if (u.is_archived || u.status === 'arsip' || u.status !== 'aktif') return false;
                  const matchCategory = selectedKategoriId === 'all' || u.kategori_id === selectedKategoriId;
                  const targetCls = (u.kelas_target || 'Semua Kelas').toLowerCase();
                  const matchClass =
                    selectedKelasFilter === 'all' ||
                    targetCls === 'semua kelas' ||
                    (selectedKelasFilter === 'mine'
                      ? (user?.kelas && targetCls === user.kelas.toLowerCase())
                      : targetCls === (selectedKelasFilter || '').toLowerCase());
                  return matchCategory && matchClass;
                }).length
              } Paket Ujian
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400 text-xs">Memuat paket ujian...</div>
          ) : ujians.filter((u) => {
              if (u.is_archived || u.status === 'arsip' || u.status !== 'aktif') return false;
              const matchCategory = selectedKategoriId === 'all' || u.kategori_id === selectedKategoriId;
              const targetCls = (u.kelas_target || 'Semua Kelas').toLowerCase();
              const matchClass =
                selectedKelasFilter === 'all' ||
                targetCls === 'semua kelas' ||
                (selectedKelasFilter === 'mine'
                  ? (user?.kelas && targetCls === user.kelas.toLowerCase())
                  : targetCls === (selectedKelasFilter || '').toLowerCase());
              return matchCategory && matchClass;
            }).length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-500 text-xs shadow-xs space-y-2">
              <FolderKanban className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold">Belum ada paket ujian aktif pada kategori / filter kelas ini.</p>
              <p className="text-slate-400">Cobalah ubah filter kategori atau kelas pada pilihan di atas.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ujians
                .filter((u) => {
                  const matchCategory = selectedKategoriId === 'all' || u.kategori_id === selectedKategoriId;
                  const targetCls = (u.kelas_target || 'Semua Kelas').toLowerCase();
                  const matchClass =
                    selectedKelasFilter === 'all' ||
                    targetCls === 'semua kelas' ||
                    (selectedKelasFilter === 'mine'
                      ? (user?.kelas && targetCls === user.kelas.toLowerCase())
                      : targetCls === (selectedKelasFilter || '').toLowerCase());
                  return matchCategory && matchClass;
                })
                .map((exam) => {
                  const studentHistory = historyList.filter((h) => h.ujian_id === exam.id);
                  const usedAttempts = studentHistory.length;
                  const isLimitReached =
                    exam.max_attempts > 0 && usedAttempts >= exam.max_attempts;

                  return (
                    <div
                      key={exam.id}
                      className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative overflow-hidden"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {exam.model_ujian === 'google' || (!exam.model_ujian && exam.drive_pdf_url?.includes('drive.google.com')) ? (
                              <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold rounded-lg flex items-center gap-1">
                                <Globe className="w-3 h-3 text-amber-600" />
                                <span>Google Drive</span>
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-extrabold rounded-lg flex items-center gap-1">
                                <Laptop className="w-3 h-3 text-blue-600" />
                                <span>Model CBT</span>
                              </span>
                            )}
                            {exam.kategori_nama && (
                              <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-extrabold rounded-lg">
                                {exam.kategori_nama}
                              </span>
                            )}
                            <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[11px] font-bold rounded-lg">
                              {exam.mata_pelajaran}
                            </span>
                            {exam.token_mode === 'public' ? (
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-md">
                                🌐 Public
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded-md">
                                🔒 Token
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
                            {exam.kelas_target}
                          </span>
                        </div>

                      <h3 className="font-extrabold text-slate-900 text-base leading-snug">
                        {exam.judul}
                      </h3>

                      <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>Durasi: <strong className="text-slate-800">{exam.durasi_menit} Menit</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>Total: <strong className="text-slate-800">{exam.list_soal?.length || exam.total_soal} Soal</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <History className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>
                            Percobaan Terpakai:{' '}
                            <strong
                              className={
                                isLimitReached ? 'text-rose-600' : 'text-blue-600 font-bold'
                              }
                            >
                              {usedAttempts} / {exam.max_attempts === -1 ? 'Unlimited' : exam.max_attempts}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        disabled={isLimitReached}
                        onClick={() => handleStartTokenModal(exam)}
                        className={`w-full py-3 px-4 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm ${
                          isLimitReached
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
                        }`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>{isLimitReached ? 'Kuota Attempt Habis' : 'Mulai Kerjakan Ujian'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Previous Attempt History Section */}
        {historyList.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-slate-200/80">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600" />
              Riwayat & Hasil Percobaan Ujian Anda
            </h2>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200/80">
                    <tr>
                      <th className="px-5 py-3.5">Tanggal Pengerjaan</th>
                      <th className="px-5 py-3.5">Percobaan Ke</th>
                      <th className="px-5 py-3.5">Skor Objektif</th>
                      <th className="px-5 py-3.5">Skor Esai</th>
                      <th className="px-5 py-3.5">Total Skor</th>
                      <th className="px-5 py-3.5">Status Esai</th>
                      <th className="px-5 py-3.5 text-center">Aksi / Cetak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {historyList.map((h) => {
                      const matchedExam = ujians.find((u) => u.id === h.ujian_id);
                      return (
                        <tr key={h.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3.5 text-slate-800">
                            {formatIndoDate(h.waktu_selesai)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-bold rounded-lg text-[11px]">
                              Percobaan Ke-{h.percobaan_ke}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-slate-800">
                            {h.skor_objektif} / {h.total_skor_objektif_maks}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-slate-800">
                            {h.total_skor_essai_maks > 0 ? `${h.skor_essai} / ${h.total_skor_essai_maks}` : '-'}
                          </td>
                          <td className="px-5 py-3.5 font-extrabold text-blue-600 text-sm">
                            {h.total_skor}
                          </td>
                          <td className="px-5 py-3.5">
                            {h.status_essai === 'menunggu' && (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-md font-semibold text-[10px]">
                                Menunggu Koreksi Guru
                              </span>
                            )}
                            {h.status_essai === 'dikoreksi' && (
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-semibold text-[10px]">
                                Selesai Dikoreksi
                              </span>
                            )}
                            {h.status_essai === 'tanpa_essai' && (
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md font-semibold text-[10px]">
                                Tanpa Esai
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <button
                              onClick={() => setPrintHistoryItem({ record: h, exam: matchedExam })}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl transition-all cursor-pointer shadow-2xs"
                              title="Cetak Lembar Evaluasi Hasil Ujian"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak Hasil</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </main>
      </div>

      {/* Token Modal */}
      {selectedExamForToken && user && (
        <TokenModal
          exam={selectedExamForToken}
          studentId={user.id}
          onSuccess={handleTokenValidated}
          onClose={() => setSelectedExamForToken(null)}
        />
      )}

      {/* Instant Result Modal */}
      {completedResult && (
        <ExamResultModal
          result={completedResult}
          onClose={() => setCompletedResult(null)}
          onPrint={() => {
            const matchedExam = ujians.find((u) => u.id === completedResult.ujian_id);
            setPrintHistoryItem({ record: completedResult, exam: matchedExam });
          }}
        />
      )}

      {/* Cetak Hasil Siswa Modal */}
      {printHistoryItem && (
        <CetakHasilSiswaModal
          record={printHistoryItem.record}
          ujian={printHistoryItem.exam}
          onClose={() => setPrintHistoryItem(null)}
        />
      )}
    </div>
  );
};
