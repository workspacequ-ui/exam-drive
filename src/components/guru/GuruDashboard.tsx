import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  GraduationCap,
  Users,
  BookOpen,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  School,
  FileCheck,
  BarChart3,
  PlusCircle,
  AlertCircle,
  HelpCircle,
  Eye,
} from 'lucide-react';

interface GuruDashboardProps {
  onNavigate: (tab: 'dashboard' | 'siswa' | 'ujian' | 'koreksi' | 'materi' | 'laporan') => void;
}

export const GuruDashboard: React.FC<GuruDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/guru/stats?guru_id=${user?.id || ''}&email=${encodeURIComponent(user?.email || '')}`);
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error('Gagal mengambil statistik guru:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [user]);

  const teacher = stats?.teacher || user;
  const classesList = stats?.kelas_stats || [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-linear-to-br from-indigo-900 via-blue-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl shadow-blue-950/20">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/3"></div>
        <div className="absolute left-1/3 bottom-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30">
                Portal Guru & Pengampu Kelas
              </span>
              {teacher?.is_wali_kelas && (
                <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                  <School className="w-3 h-3" />
                  Wali Kelas {teacher?.wali_kelas_di}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Selamat Datang, {teacher?.nama || 'Bapak/Ibu Guru'}!
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
              Mata Pelajaran:{' '}
              <strong className="text-white">{teacher?.mata_pelajaran || 'Umum'}</strong> • NIP:{' '}
              <span className="font-mono text-blue-200">{teacher?.nis_nip}</span> • Kelas yang Diampu:{' '}
              <span className="text-white font-bold">
                {Array.isArray(teacher?.kelas_ajar) && teacher.kelas_ajar.length > 0
                  ? teacher.kelas_ajar.join(', ')
                  : 'X IPA 1'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('ujian')}
              className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Buat Soal Ujian</span>
            </button>

            {stats?.total_essai_menunggu > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('koreksi')}
                className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-amber-500/30 transition-all cursor-pointer animate-pulse"
              >
                <FileCheck className="w-4 h-4" />
                <span>{stats.total_essai_menunggu} Essai Perlu Dikoreksi</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ESSAY GRADING ALERT CALLOUT IF ANY */}
      {stats?.total_essai_menunggu > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-amber-950">
                Ada {stats.total_essai_menunggu} Jawaban Essai Siswa Menunggu Penilaian Guru
              </div>
              <div className="text-[11px] text-amber-800 mt-0.5">
                Siswa telah menyelesaikan ujian dan memerlukan Anda memasukkan nilai rubrik uraian/essai untuk menyelesaikan perhitungan skor akhir.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('koreksi')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
          >
            Koreksi Sekarang
          </button>
        </div>
      )}

      {/* Stat Metric Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigate('siswa')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Siswa di Kelas Ajar
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {stats?.total_siswa_diampu ?? 0}
          </div>
          <div className="text-[11px] text-indigo-600 font-bold mt-1 flex items-center gap-1">
            <span>Lihat daftar siswa</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('ujian')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Paket Soal Ujian
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {stats?.total_ujian_saya ?? 0}
          </div>
          <div className="text-[11px] text-blue-600 font-bold mt-1 flex items-center gap-1">
            <span>Kelola bank soal</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('koreksi')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-amber-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Essai Menunggu
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-600 mt-2">
            {stats?.total_essai_menunggu ?? 0}
          </div>
          <div className="text-[11px] text-amber-700 font-bold mt-1 flex items-center gap-1">
            <span>Koreksi jawaban</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('materi')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Materi Pembelajaran
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {stats?.total_materi_saya ?? 0}
          </div>
          <div className="text-[11px] text-emerald-600 font-bold mt-1 flex items-center gap-1">
            <span>Bagikan materi</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Classes Taught Summary Cards */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Rombongan Belajar / Kelas yang Anda Ampu
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Data siswa di dalam kelas-kelas ini otomatis terhubung langsung dengan Anda sebagai pengampu
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('siswa')}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            <span>Buka Semua Siswa Kelas Ajar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classesList.map((cls: any) => (
            <div
              key={cls.kelas}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                    {cls.kelas.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{cls.kelas}</h3>
                    {Boolean(
                      teacher?.wali_kelas_di &&
                      cls.kelas &&
                      teacher.wali_kelas_di.toLowerCase() === cls.kelas.toLowerCase()
                    ) && (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full inline-block">
                        ★ Anda Wali Kelas
                      </span>
                    )}
                  </div>
                </div>

                <span className="text-xs font-black text-slate-700 bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                  {cls.total_siswa} Siswa
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Siswa Aktif:</span>
                  <span className="font-bold text-emerald-600">{cls.siswa_aktif} Siswa</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Ujian Dikerjakan:</span>
                  <span className="font-bold text-indigo-600">{cls.total_percobaan} Kali</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-medium">
                  Rata-rata Nilai: <strong className="text-indigo-600">{cls.rata_rata_skor}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('siswa')}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Lihat Siswa</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('ujian')}
          className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-400 shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <PlusCircle className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-black text-slate-900">Buat Soal & Paket Ujian Baru</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Rancang soal ujian CBT atau sematkan dokumen Google Drive PDF dengan kunci jawaban otomatis dan rubrik essai.
          </p>
        </div>

        <div
          onClick={() => onNavigate('koreksi')}
          className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-400 shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <FileCheck className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-black text-slate-900">Koreksi Lembar Jawaban Essai</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Beri penilaian manual pada jawaban uraian siswa, tambahkan catatan koreksi guru, dan perbarui skor akhir secara otomatis.
          </p>
        </div>

        <div
          onClick={() => onNavigate('laporan')}
          className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-400 shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-black text-slate-900">Rekap Nilai & Analisis Kelulusan</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Pantau distribusi nilai siswa di kelas ajar Anda, status ketuntasan KKM, dan cetak lembar hasil ujian.
          </p>
        </div>
      </div>
    </div>
  );
};
