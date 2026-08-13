import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AdminDashboard } from './AdminDashboard';
import { KelolaUser, UserTabType } from './KelolaUser';
import { KelolaSiswa } from './KelolaSiswa';
import { KelolaGuru } from './KelolaGuru';
import { KelolaAdmin } from './KelolaAdmin';
import { KelolaKelas } from './KelolaKelas';
import { KelolaUjian } from './KelolaUjian';
import { ArsipUjian } from './ArsipUjian';
import { KelolaKategori } from './KelolaKategori';
import { KelolaMateri } from './KelolaMateri';
import { KelolaProgramUnggulan } from './KelolaProgramUnggulan';
import { LaporanHasilUjian } from './LaporanHasilUjian';
import { DatabaseSchemaDocs } from './DatabaseSchemaDocs';
import { MarketplaceView } from '../marketplace/MarketplaceView';
import { AdminDemoModal } from './AdminDemoModal';
import { AdminNavbarDemoMenu } from './AdminNavbarDemoMenu';
import { GoogleSheetsHub } from '../common/GoogleSheetsHub';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  BarChart3,
  Database,
  LogOut,
  FileText,
  ShieldCheck,
  Menu,
  X,
  FolderKanban,
  BookOpen,
  ShoppingBag,
  School,
  Archive,
  GraduationCap,
  RefreshCw,
  Sparkles,
  Award,
  Crown,
} from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'program' | 'user' | 'siswa' | 'guru' | 'admin' | 'kelas' | 'materi' | 'ujian' | 'arsip' | 'kategori' | 'marketplace' | 'laporan' | 'sheets' | 'schema'>('dashboard');
  const [userSubTab, setUserSubTab] = useState<UserTabType>('siswa');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showMarketplaceSidebar, setShowMarketplaceSidebar] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const handleSyncData = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/system/sync', { method: 'POST' });
      if (res.ok) {
        window.location.reload();
      }
    } catch {
      // ignore
    } finally {
      setSyncing(false);
    }
  };

  React.useEffect(() => {
    fetch('/api/marketplace')
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.tampilkan_di_sidebar === 'boolean') {
          setShowMarketplaceSidebar(data.tampilkan_di_sidebar);
        }
      })
      .catch(() => {});
  }, [activeTab]);

  const rawMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, category: 'Utama' },
    { id: 'program', label: 'Program Unggulan', icon: Award, category: 'Konten & Pembelajaran' },
    { id: 'materi', label: 'Pengelola Materi', icon: BookOpen, category: 'Konten & Pembelajaran' },
    { id: 'ujian', label: 'Kelola Master Ujian', icon: FileSpreadsheet, category: 'Ujian CBT & Soal' },
    { id: 'marketplace', label: 'Marketplace Toko', icon: ShoppingBag, category: 'Toko & Koperasi' },
    { id: 'kategori', label: 'Kategori Ujian', icon: FolderKanban, category: 'Ujian CBT & Soal' },
    { id: 'user', label: 'Kelola User', icon: Users, category: 'Pengguna' },
    { id: 'kelas', label: 'Kelola Kelas', icon: School, category: 'Pengguna' },
    { id: 'laporan', label: 'Laporan Hasil Ujian', icon: BarChart3, category: 'Laporan & Analytics' },
    { id: 'sheets', label: 'Google Sheets & Drive', icon: FileSpreadsheet, category: 'Laporan & Analytics' },
    { id: 'schema', label: 'Skema Database', icon: Database, category: 'Pengaturan Sistem' },
  ];

  const menuItems = rawMenuItems.filter((item) => {
    if (item.id === 'marketplace') return showMarketplaceSidebar;
    return true;
  });

  const currentActiveLabel =
    menuItems.find((m) => m.id === activeTab)?.label ||
    (activeTab === 'user' || activeTab === 'siswa' || activeTab === 'guru' || activeTab === 'admin'
      ? 'Kelola User (Admin, Guru, Siswa)'
      : activeTab === 'arsip'
      ? 'Data Arsip Ujian'
      : 'Dashboard');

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
            <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-slate-900 text-sm tracking-tight flex items-center gap-1.5">
                CBT Drive Exam
              </div>
              <div className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                Panel Administrator
              </div>
            </div>
          </div>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Nav Links */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-thin">
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">
              Menu Navigasi
            </div>

            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer text-left ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dedicated Demo Simulator Trigger in Sidebar */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setDemoModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between p-3 rounded-2xl bg-amber-50/80 hover:bg-amber-100 border border-amber-200 text-amber-950 text-xs font-black transition-all cursor-pointer shadow-xs group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">Akun Demo (Guru & Siswa)</span>
              </div>
              <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded-md">
                Simulasi
              </span>
            </button>
          </div>
        </div>

        {/* Sidebar Footer / User Profile */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70">
          <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 ${
                  user?.is_master_admin
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {user?.is_master_admin ? (
                  <Crown className="w-4 h-4 text-amber-600" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-slate-900 truncate">{user?.nama || 'Admin'}</p>
                </div>
                <p className="text-[10px] text-slate-500 truncate font-mono">
                  {user?.is_master_admin ? 'Master Admin' : user?.nis_nip}
                </p>
              </div>
            </div>

            <button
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
                Sistem Ujian CBT Online & Pembelajaran Sekolah
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Top Navbar Demo Menu (Akun Demo Guru & Siswa) */}
            <AdminNavbarDemoMenu onOpenFullModal={() => setDemoModalOpen(true)} />

            <button
              type="button"
              onClick={handleSyncData}
              disabled={syncing}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center"
              title="Sinkronkan data dengan server"
            >
              <RefreshCw className={`w-4 h-4 text-blue-600 ${syncing ? 'animate-spin' : ''}`} />
            </button>

            <div className="hidden sm:flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700">
              {user?.is_master_admin ? (
                <div className="flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-amber-600" />
                  <span>{user?.nama || 'Master Admin'}</span>
                  <span className="bg-amber-200 text-amber-900 text-[10px] font-black px-1.5 py-0.2 rounded-md">
                    Master
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span>{user?.nama || 'Admin'}</span>
                </div>
              )}
            </div>

            <button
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
          {activeTab === 'dashboard' && (
            <AdminDashboard
              onNavigate={(tab, subTab) => {
                if (tab === 'siswa' || tab === 'guru' || tab === 'admin') {
                  setActiveTab('user');
                  setUserSubTab(tab as UserTabType);
                } else if (tab === 'user') {
                  setActiveTab('user');
                  if (subTab) setUserSubTab(subTab);
                } else {
                  setActiveTab(tab as any);
                }
              }}
              onOpenDemoModal={() => setDemoModalOpen(true)}
            />
          )}
          {activeTab === 'program' && <KelolaProgramUnggulan />}
          {activeTab === 'materi' && <KelolaMateri />}
          {activeTab === 'ujian' && <KelolaUjian onNavigateToArsip={() => setActiveTab('arsip')} />}
          {activeTab === 'arsip' && <ArsipUjian onNavigateToUjian={() => setActiveTab('ujian')} />}
          {activeTab === 'marketplace' && <MarketplaceView isAdmin={true} />}
          {activeTab === 'kategori' && <KelolaKategori />}
          {(activeTab === 'user' || activeTab === 'siswa' || activeTab === 'guru' || activeTab === 'admin') && (
            <KelolaUser
              initialTab={
                activeTab === 'siswa' || activeTab === 'guru' || activeTab === 'admin'
                  ? (activeTab as UserTabType)
                  : userSubTab
              }
              onTabChange={(t) => setUserSubTab(t)}
            />
          )}
          {activeTab === 'kelas' && <KelolaKelas />}
          {activeTab === 'laporan' && <LaporanHasilUjian />}
          {activeTab === 'sheets' && <GoogleSheetsHub />}
          {activeTab === 'schema' && <DatabaseSchemaDocs />}
        </main>
      </div>

      {/* Admin Demo & Simulation Modal */}
      <AdminDemoModal isOpen={demoModalOpen} onClose={() => setDemoModalOpen(false)} />
    </div>
  );
};
