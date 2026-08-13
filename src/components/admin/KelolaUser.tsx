import React, { useState, useEffect } from 'react';
import { KelolaSiswa } from './KelolaSiswa';
import { KelolaGuru } from './KelolaGuru';
import { KelolaAdmin } from './KelolaAdmin';
import {
  Users,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  Sparkles,
  School,
  Activity,
  Layers,
  Crown,
} from 'lucide-react';

export type UserTabType = 'siswa' | 'guru' | 'admin';

interface KelolaUserProps {
  initialTab?: UserTabType;
  onTabChange?: (tab: UserTabType) => void;
}

export const KelolaUser: React.FC<KelolaUserProps> = ({
  initialTab = 'siswa',
  onTabChange,
}) => {
  const [currentTab, setCurrentTab] = useState<UserTabType>(initialTab);
  const [counts, setCounts] = useState({
    totalSiswa: 0,
    siswaAktif: 0,
    totalGuru: 0,
    totalAdmin: 0,
    masterAdmin: 0,
  });

  useEffect(() => {
    if (initialTab) {
      setCurrentTab(initialTab);
    }
  }, [initialTab]);

  const handleSelectTab = (tab: UserTabType) => {
    setCurrentTab(tab);
    if (onTabChange) {
      onTabChange(tab);
    }
  };

  // Fetch count stats for header badge
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [resSiswa, resGuru, resAdmin] = await Promise.all([
          fetch('/api/users?role=siswa').then((r) => r.json()).catch(() => []),
          fetch('/api/guru').then((r) => r.json()).catch(() => []),
          fetch('/api/admin').then((r) => r.json()).catch(() => []),
        ]);

        const siswaList = Array.isArray(resSiswa) ? resSiswa : [];
        const guruList = Array.isArray(resGuru) ? resGuru : [];
        const adminList = Array.isArray(resAdmin) ? resAdmin : [];

        setCounts({
          totalSiswa: siswaList.length,
          siswaAktif: siswaList.filter((s: any) => s.status_akses === 'aktif').length,
          totalGuru: guruList.length,
          totalAdmin: adminList.length,
          masterAdmin: adminList.filter((a: any) => a.is_master_admin).length,
        });
      } catch {
        // ignore
      }
    };
    fetchStats();
  }, [currentTab]);

  return (
    <div className="space-y-6">
      {/* Top Banner Overview */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-bold">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Manajemen Akun Terpadu</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Kelola Pengguna (Admin, Guru, Siswa)
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Pusat pengelolaan akun seluruh entitas pengguna CBT dalam satu halaman: Pengaturan Administrator & Master CRUD, Tenaga Pengajar/Guru beserta Kelas Ajar, dan Siswa Peserta Ujian beserta verifikasi akses.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectTab('siswa')}
              className={`p-3 sm:p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                currentTab === 'siswa'
                  ? 'bg-blue-50/90 border-blue-300 ring-2 ring-blue-500/20 shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Siswa</span>
                <Users className="w-3.5 h-3.5 text-blue-600" />
              </div>
              <div className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {counts.totalSiswa}
              </div>
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5">
                {counts.siswaAktif} Aktif
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('guru')}
              className={`p-3 sm:p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                currentTab === 'guru'
                  ? 'bg-indigo-50/90 border-indigo-300 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Guru</span>
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
              </div>
              <div className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {counts.totalGuru}
              </div>
              <div className="text-[10px] text-indigo-600 font-bold mt-0.5">
                Pendidik
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('admin')}
              className={`p-3 sm:p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                currentTab === 'admin'
                  ? 'bg-amber-50/90 border-amber-300 ring-2 ring-amber-500/20 shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Admin</span>
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <div className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {counts.totalAdmin}
              </div>
              <div className="text-[10px] text-amber-700 font-bold mt-0.5">
                {counts.masterAdmin} Master
              </div>
            </button>
          </div>
        </div>

        {/* Tab Navigation Pill Controls */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-2">
          <button
            type="button"
            id="tab-kelola-siswa"
            onClick={() => handleSelectTab('siswa')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
              currentTab === 'siswa'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
                : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Kelola Siswa</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                currentTab === 'siswa'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.totalSiswa}
            </span>
          </button>

          <button
            type="button"
            id="tab-kelola-guru"
            onClick={() => handleSelectTab('guru')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
              currentTab === 'guru'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Kelola Guru</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                currentTab === 'guru'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.totalGuru}
            </span>
          </button>

          <button
            type="button"
            id="tab-kelola-admin"
            onClick={() => handleSelectTab('admin')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
              currentTab === 'admin'
                ? 'bg-amber-500 text-amber-950 shadow-md shadow-amber-500/25'
                : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Kelola Admin</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                currentTab === 'admin'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.totalAdmin}
            </span>
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      <div className="transition-all duration-200">
        {currentTab === 'siswa' && (
          <div className="animate-in fade-in duration-200">
            <KelolaSiswa />
          </div>
        )}
        {currentTab === 'guru' && (
          <div className="animate-in fade-in duration-200">
            <KelolaGuru />
          </div>
        )}
        {currentTab === 'admin' && (
          <div className="animate-in fade-in duration-200">
            <KelolaAdmin />
          </div>
        )}
      </div>
    </div>
  );
};
