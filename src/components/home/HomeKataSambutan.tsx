import React from 'react';
import {
  GraduationCap,
  Sparkles,
  Award,
  BookOpen,
  Target,
  Rocket,
  ShieldCheck,
  Users,
  CheckCircle2,
} from 'lucide-react';

export const HomeKataSambutan: React.FC = () => {
  return (
    <div className="w-full bg-linear-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-3xl p-6 sm:p-7 text-white shadow-xl shadow-blue-600/20 relative overflow-hidden">
      {/* Decorative background glows */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/4" />
      <div className="absolute bottom-0 left-0 w-60 h-60 bg-indigo-400/15 rounded-full blur-2xl pointer-events-none translate-y-1/3 -translate-x-1/4" />

      <div className="relative z-10 space-y-4">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[11px] font-extrabold text-blue-100 border border-white/25">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Portal Resmi CBT & Pusat Prestasi Akademik</span>
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-400 text-amber-950 rounded-full text-[10px] font-black uppercase">
            <span>Tahun Ajaran 2025/2026</span>
          </div>
        </div>

        {/* Welcome Headline & Greeting */}
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight drop-shadow-xs">
            Selamat Datang di Portal Ujian CBT & Program Unggulan
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-2 leading-relaxed max-w-3xl">
            Selamat datang para siswa, pendidik, dan calon mahasiswa berprestasi. Kami menghadirkan ekosistem pembelajaran modern terintegrasi, simulasi Computer Based Test (CBT) adaptif, serta serangkaian <strong>Program Unggulan</strong> pilihan untuk mendampingi langkah Anda menembus PTN impian, kedinasan, dan puncak prestasi akademik.
          </p>
        </div>

        {/* Key Excellence Highlight Chips */}
        <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-white/15">
          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/10 flex items-center gap-2">
            <div className="p-1.5 bg-amber-400/20 text-amber-300 rounded-lg">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black">94.8%</div>
              <div className="text-[10px] text-blue-100/80">Lolos PTN Favorit</div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/10 flex items-center gap-2">
            <div className="p-1.5 bg-emerald-400/20 text-emerald-300 rounded-lg">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black">Sistem IRT</div>
              <div className="text-[10px] text-blue-100/80">Simulasi SNBT Real</div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/10 flex items-center gap-2">
            <div className="p-1.5 bg-sky-400/20 text-sky-300 rounded-lg">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black">5.000+</div>
              <div className="text-[10px] text-blue-100/80">Bank Soal & Modul</div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/10 flex items-center gap-2">
            <div className="p-1.5 bg-rose-400/20 text-rose-300 rounded-lg">
              <Rocket className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black">Konsultasi</div>
              <div className="text-[10px] text-blue-100/80">Rasionalisasi Jurusan</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
