import React, { useEffect, useState } from 'react';
import {
  Users,
  FileSpreadsheet,
  CheckCircle2,
  History,
  Plus,
  FileCheck2,
  BarChart3,
  Clock,
  Sparkles,
  FolderKanban,
  BookOpen,
  Archive,
  GraduationCap,
  ShieldCheck,
  Crown,
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigate: (tab: 'program' | 'user' | 'siswa' | 'guru' | 'admin' | 'kelas' | 'materi' | 'ujian' | 'arsip' | 'kategori' | 'laporan' | 'schema', subTab?: 'siswa' | 'guru' | 'admin') => void;
  onOpenDemoModal?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate, onOpenDemoModal }) => {
  const [stats, setStats] = useState({
    totalSiswa: 0,
    siswaAktif: 0,
    siswaPending: 0,
    totalGuru: 0,
    guruAktif: 0,
    totalAdmin: 0,
    adminAktif: 0,
    totalMasterAdmin: 0,
    totalKelas: 0,
    ujianAktif: 0,
    totalUjian: 0,
    totalArsip: 0,
    totalKategori: 0,
    totalPercobaan: 0,
    totalProgramUnggulan: 0,
    programUnggulanAktif: 0,
  });
  const [recentExams, setRecentExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [resStats, resUjians] = await Promise.all([
          fetch('/api/stats'),
          fetch('/api/ujians?archived=false'),
        ]);
        const dataStats = await resStats.json();
        const dataUjians = await resUjians.json();

        setStats(dataStats);
        setRecentExams(Array.isArray(dataUjians) ? dataUjians.slice(0, 4) : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-linear-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-72 h-72 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold mb-2 text-blue-100">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Panel Administrator CBT</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Selamat Datang di Portal Pengelola Ujian
            </h1>
            <p className="text-xs text-blue-100/90 mt-1 max-w-xl">
              Sistem Manajemen Ujian Online CBT berbasis PDF Drive. Kelola master ujian, arsip paket soal, kelas peserta, materi pembelajaran, dan pantau hasil secara real-time.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {onOpenDemoModal && (
              <button
                type="button"
                onClick={onOpenDemoModal}
                className="px-3.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-amber-950 rounded-xl text-xs font-black transition-all shadow-md cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mode Demo & Simulasi</span>
              </button>
            )}
            <button
              onClick={() => onNavigate('arsip')}
              className="px-3.5 py-2.5 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-bold transition-all border border-white/20 cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Arsip Ujian ({stats.totalArsip || 0})</span>
            </button>
            <button
              onClick={() => onNavigate('ujian')}
              className="px-4 py-2.5 bg-white text-blue-700 hover:bg-blue-50 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Ujian Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigate('siswa')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-blue-300 transition-all"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Siswa Terdaftar</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {loading ? '...' : stats.totalSiswa}
            </div>
            <div className="text-[11px] font-semibold mt-1 flex items-center gap-1.5">
              <span className="text-emerald-600 font-bold">{stats.siswaAktif ?? stats.totalSiswa} Aktif</span>
              <span className="text-slate-300">•</span>
              <span className={stats.siswaPending ? 'text-amber-600 font-bold' : 'text-slate-400'}>
                {stats.siswaPending || 0} Pending
              </span>
            </div>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('ujian')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-emerald-300 transition-all"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Ujian Aktif & Kategori</div>
            <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-1.5">
              <span>{loading ? '...' : stats.ujianAktif}</span>
              <span className="text-xs font-semibold text-slate-400">({stats.totalKategori || 0} Kategori)</span>
            </div>
            <div className="text-[11px] text-emerald-600 font-medium mt-1">Tersedia untuk Siswa</div>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <FolderKanban className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('arsip')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-amber-300 transition-all"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Data Arsip Ujian</div>
            <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-1.5">
              <span>{loading ? '...' : stats.totalArsip || 0}</span>
              <span className="text-xs font-semibold text-slate-400">Paket</span>
            </div>
            <div className="text-[11px] text-amber-600 font-medium mt-1">Dapat Dipulihkan</div>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <Archive className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('laporan')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-indigo-300 transition-all"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Riwayat Percobaan</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {loading ? '...' : stats.totalPercobaan}
            </div>
            <div className="text-[11px] text-indigo-600 font-medium mt-1">Selesai Dikirim</div>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <History className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Quick Action Grid & Recent Active Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Exams Preview */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              Paket Ujian Aktif Saat Ini
            </h3>
            <button
              onClick={() => onNavigate('ujian')}
              className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
            >
              Lihat Semua ({stats.totalUjian}) &rarr;
            </button>
          </div>

          {recentExams.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">Belum ada paket ujian aktif</div>
          ) : (
            <div className="space-y-3">
              {recentExams.map((exam) => (
                <div
                  key={exam.id}
                  className="p-4 bg-slate-50/80 hover:bg-slate-100/60 rounded-2xl border border-slate-100 transition-colors flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {exam.kategori_nama && (
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-extrabold rounded-md">
                          {exam.kategori_nama}
                        </span>
                      )}
                      <span className="font-bold text-slate-900 text-xs">{exam.judul}</span>
                    </div>
                    <div className="text-[11px] text-blue-600 font-semibold mt-1">
                      {exam.mata_pelajaran} • {exam.kelas_target}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[11px] font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md">
                        Token: {exam.token}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {exam.durasi_menit}m • {exam.total_soal} Soal
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Navigation Quick Cards */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-800 mb-2">Akses Cepat Pengelola</h3>

          <button
            onClick={() => onNavigate('program')}
            className="w-full text-left p-3.5 bg-linear-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 rounded-xl border border-blue-200/80 transition-all cursor-pointer block group"
          >
            <div className="font-bold text-blue-950 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
                <span>Program Unggulan ({stats.programUnggulanAktif || stats.totalProgramUnggulan || 5} Aktif)</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-600 text-white rounded-full">Slide Beranda</span>
            </div>
            <p className="text-[11px] text-blue-800/80 mt-1">
              Atur program SNBT, TKA, Sukses Ujian, Lolos PTN, Sekolah Impian, poster, deskripsi & link pendaftaran
            </p>
          </button>

          {onOpenDemoModal && (
            <button
              type="button"
              onClick={onOpenDemoModal}
              className="w-full text-left p-3.5 bg-amber-50 hover:bg-amber-100/80 rounded-xl border border-amber-200 transition-colors cursor-pointer block"
            >
              <div className="font-bold text-amber-950 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Pusat Demo & Simulasi Peran
              </div>
              <p className="text-[11px] text-amber-800/80 mt-1">
                Uji coba sistem dengan beralih peran ke 5 akun Guru atau Siswa peserta
              </p>
            </button>
          )}

          <button
            onClick={() => onNavigate('admin')}
            className="w-full text-left p-3.5 bg-indigo-50/80 hover:bg-indigo-100/90 rounded-xl border border-indigo-200 transition-colors cursor-pointer block"
          >
            <div className="font-bold text-indigo-950 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Data Admin & Master CRUD</span>
              </div>
              <span className="text-[10px] font-extrabold bg-indigo-200/80 text-indigo-900 px-1.5 py-0.5 rounded-md">
                {stats.totalAdmin || 0} Admin
              </span>
            </div>
            <p className="text-[11px] text-indigo-800/80 mt-1">
              Master Admin mengelola akun administrator (CRUD), jabatan, wewenang modul, dan status aktivasi
            </p>
          </button>

          <button
            onClick={() => onNavigate('arsip')}
            className="w-full text-left p-3.5 bg-amber-50/70 hover:bg-amber-100/80 rounded-xl border border-amber-100 transition-colors cursor-pointer block"
          >
            <div className="font-bold text-amber-900 text-xs flex items-center gap-2">
              <Archive className="w-4 h-4 text-amber-600" />
              Data Arsip Ujian ({stats.totalArsip || 0})
            </div>
            <p className="text-[11px] text-amber-700/80 mt-1">
              Kelola ujian yang telah selesai, nonaktifkan dari siswa, atau pulihkan kembali
            </p>
          </button>

          <button
            onClick={() => onNavigate('kelas')}
            className="w-full text-left p-3.5 bg-emerald-50/70 hover:bg-emerald-100/80 rounded-xl border border-emerald-100 transition-colors cursor-pointer block"
          >
            <div className="font-bold text-emerald-900 text-xs flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              Kelola Kelas Siswa
            </div>
            <p className="text-[11px] text-emerald-700/80 mt-1">
              Atur daftar kelas (CRUD) sebagai filter ujian dan data peserta siswa
            </p>
          </button>

          <button
            onClick={() => onNavigate('materi')}
            className="w-full text-left p-3.5 bg-blue-50/70 hover:bg-blue-100/80 rounded-xl border border-blue-100 transition-colors cursor-pointer block"
          >
            <div className="font-bold text-blue-900 text-xs flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" />
              Pengelola Materi Pembelajaran
            </div>
            <p className="text-[11px] text-blue-700/80 mt-1">
              Publikasikan PDF, PPT, Video, & link materi sesuai jenjang kelas siswa
            </p>
          </button>

          <button
            onClick={() => onNavigate('kategori')}
            className="w-full text-left p-3.5 bg-indigo-50/70 hover:bg-indigo-100/80 rounded-xl border border-indigo-100 transition-colors cursor-pointer block"
          >
            <div className="font-bold text-indigo-900 text-xs flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-indigo-600" />
              Kelola Kategori Ujian
            </div>
            <p className="text-[11px] text-indigo-700/80 mt-1">
              Atur kategori ujian (UAS, PH, UTBK, TO) untuk menu filter siswa
            </p>
          </button>

          <button
            onClick={() => onNavigate('ujian')}
            className="w-full text-left p-3.5 bg-blue-50/60 hover:bg-blue-100/80 rounded-xl border border-blue-100 transition-colors cursor-pointer block"
          >
            <div className="font-bold text-blue-900 text-xs flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              Kelola Master Ujian & Token
            </div>
            <p className="text-[11px] text-blue-700/80 mt-1">
              Atur PDF Drive, Token Ujian, Batas Attempt, Kategori, dan Kunci Jawaban
            </p>
          </button>

          <button
            onClick={() => onNavigate('laporan')}
            className="w-full text-left p-3.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200/80 transition-colors cursor-pointer block"
          >
            <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-slate-600" />
              Laporan Nilai & Riwayat
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Koreksi jawaban esai, lihat skor objektif, dan riwayat attempt
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
