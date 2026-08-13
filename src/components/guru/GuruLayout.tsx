import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { GuruDashboard } from './GuruDashboard';
import { GuruSiswaView } from './GuruSiswaView';
import { GuruKoreksiEssai } from './GuruKoreksiEssai';
import { KelolaUjian } from '../admin/KelolaUjian';
import { KelolaMateri } from '../admin/KelolaMateri';
import { LaporanHasilUjian } from '../admin/LaporanHasilUjian';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  FileCheck,
  BookOpen,
  BarChart3,
  LogOut,
  Menu,
  X,
  GraduationCap,
  School,
  Sparkles,
  BookMarked,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';

export const GuruLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'siswa' | 'ujian' | 'koreksi' | 'materi' | 'laporan'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  const handleSyncData = async () => {
    setSyncing(true);
    setSyncMsg('');
    try {
      const res = await fetch('/api/system/sync', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setSyncMsg('Data berhasil disinkronkan!');
        setTimeout(() => setSyncMsg(''), 4000);
        window.location.reload();
      }
    } catch {
      setSyncMsg('Gagal menyinkronkan data');
    } finally {
      setSyncing(false);
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard Guru', icon: LayoutDashboard, category: 'Utama' },
    { id: 'siswa', label: 'Siswa Kelas Ajar', icon: Users, category: 'Data & Rombel' },
    { id: 'ujian', label: 'Kelola Soal & Ujian', icon: FileSpreadsheet, category: 'Ujian CBT' },
    { id: 'koreksi', label: 'Koreksi Essai', icon: FileCheck, category: 'Ujian CBT' },
    { id: 'materi', label: 'Materi Pelajaran', icon: BookOpen, category: 'Pembelajaran' },
    { id: 'laporan', label: 'Rekap & Nilai Siswa', icon: BarChart3, category: 'Laporan' },
  ];

  const currentActiveLabel = menuItems.find((m) => m.id === activeTab)?.label || 'Dashboard Guru';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-72 md:w-64 bg-white border-r border-slate-200/90 flex flex-col justify-between transition-transform duration-300 ease-in-out shrink-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Sidebar Header / Logo */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-slate-900 text-sm tracking-tight flex items-center gap-1.5">
                CBT Drive Exam
              </div>
              <div className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                Panel Tenaga Pengajar
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Teacher Mini Profile in Sidebar */}
        <div className="px-4 pt-3 pb-1">
          <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-800 flex items-center justify-between">
              <span>{user?.mata_pelajaran || 'Guru Pengampu'}</span>
              {user?.is_wali_kelas && (
                <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.2 rounded-md font-bold">
                  Wali Kelas
                </span>
              )}
            </div>
            <div className="text-xs font-black text-slate-900 truncate">{user?.nama}</div>
            <div className="text-[10px] text-slate-500 font-mono truncate">NIP: {user?.nis_nip}</div>
          </div>
        </div>

        {/* Sidebar Nav Links */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1 scrollbar-thin">
          <div className="px-3 text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2 mt-2">
            Menu Guru
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id as any);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25 scale-[1.01]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer / User Profile */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70">
          <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-extrabold text-xs shrink-0">
                {user?.nama?.charAt(0) || 'G'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.nama}</p>
                <p className="text-[10px] text-slate-500 truncate">{user?.mata_pelajaran || 'Guru'}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
              title="Keluar / Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-xs h-16 flex items-center px-4 sm:px-6 justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              title="Buka Sidebar Navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-none">
                {currentActiveLabel}
              </h1>
              <p className="text-[11px] text-slate-400 mt-1 hidden sm:block">
                Pengampu {user?.mata_pelajaran || 'Mata Pelajaran'} • CBT Drive Exam
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSyncData}
              disabled={syncing}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center"
              title="Sinkronkan data dengan server"
            >
              <RefreshCw className={`w-4 h-4 text-indigo-600 ${syncing ? 'animate-spin' : ''}`} />
            </button>

            <div className="hidden sm:flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-900">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              <span>{user?.nama}</span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Dynamic Main Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && <GuruDashboard onNavigate={(tab) => setActiveTab(tab)} />}
          {activeTab === 'siswa' && <GuruSiswaView />}
          {activeTab === 'ujian' && <KelolaUjian />}
          {activeTab === 'koreksi' && <GuruKoreksiEssai />}
          {activeTab === 'materi' && <KelolaMateri />}
          {activeTab === 'laporan' && <LaporanHasilUjian />}
        </main>
      </div>
    </div>
  );
};
