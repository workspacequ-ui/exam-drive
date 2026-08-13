import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User } from '../../types';
import {
  Sparkles,
  GraduationCap,
  Users,
  ChevronDown,
  ArrowRight,
  Copy,
  Check,
  Search,
  RefreshCw,
  SlidersHorizontal,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
} from 'lucide-react';

interface AdminNavbarDemoMenuProps {
  onOpenFullModal: () => void;
}

export const AdminNavbarDemoMenu: React.FC<AdminNavbarDemoMenuProps> = ({ onOpenFullModal }) => {
  const { user, login } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'guru' | 'siswa'>('all');
  const [search, setSearch] = useState('');
  const [gurus, setGurus] = useState<User[]>([]);
  const [siswas, setSiswas] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Load Guru & Siswa demo accounts
  const loadDemoAccounts = async () => {
    setLoading(true);
    try {
      const [resGuru, resSiswa] = await Promise.all([
        fetch('/api/guru'),
        fetch('/api/users?role=siswa'),
      ]);

      const dataGuru = await resGuru.json();
      const dataSiswa = await resSiswa.json();

      if (Array.isArray(dataGuru)) {
        setGurus(dataGuru);
      }
      if (Array.isArray(dataSiswa)) {
        setSiswas(dataSiswa);
      }
    } catch (err) {
      console.error('Gagal memuat akun demo:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDemoAccounts();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSimulate = (targetUser: User) => {
    const storedImpersonator = localStorage.getItem('cbt_admin_impersonator');
    if (!storedImpersonator && user && user.role === 'admin') {
      localStorage.setItem('cbt_admin_impersonator', JSON.stringify(user));
    }
    login(targetUser);
    setIsOpen(false);
  };

  const handleCopyCredentials = (account: User, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isGuru = account.role === 'guru';
    const credText = isGuru
      ? `[AKUN DEMO GURU]\nNama: ${account.nama}\nNIP: ${account.nis_nip}\nPassword: ${account.password || 'guru123'}\nMapel: ${account.mata_pelajaran || '-'}`
      : `[AKUN DEMO SISWA]\nNama: ${account.nama}\nNIS: ${account.nis_nip}\nPassword: ${account.password || 'siswa123'}\nKelas: ${account.kelas || '-'}\nStatus: ${account.status_akses || 'aktif'}`;

    navigator.clipboard.writeText(credText);
    setCopiedId(account.id);
    setCopiedNotice(`Kredensial ${account.nama} (${account.nis_nip}) disalin!`);
    setTimeout(() => setCopiedId(null), 2500);
    setTimeout(() => setCopiedNotice(null), 3500);
  };

  // Filter accounts based on active tab and search query
  const filteredGurus = gurus.filter((g) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      g.nama.toLowerCase().includes(q) ||
      g.nis_nip.toLowerCase().includes(q) ||
      (g.mata_pelajaran && g.mata_pelajaran.toLowerCase().includes(q)) ||
      (g.wali_kelas_di && g.wali_kelas_di.toLowerCase().includes(q))
    );
  });

  const filteredSiswas = siswas.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.nama.toLowerCase().includes(q) ||
      s.nis_nip.toLowerCase().includes(q) ||
      (s.kelas && s.kelas.toLowerCase().includes(q)) ||
      (s.status_akses && s.status_akses.toLowerCase().includes(q))
    );
  });

  const totalDemoCount = gurus.length + siswas.length;

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {/* Navbar Trigger Button */}
      <button
        type="button"
        id="btn-navbar-akun-demo"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) loadDemoAccounts();
        }}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-black transition-all cursor-pointer shadow-xs ${
          isOpen
            ? 'bg-amber-500 text-amber-950 border-amber-400 ring-2 ring-amber-300/50'
            : 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-amber-300 hover:border-amber-400'
        }`}
        title="Demo Akun Guru & Siswa (Beralih Peran & Simulasi)"
      >
        <Sparkles className={`w-3.5 h-3.5 ${isOpen ? 'text-amber-950' : 'text-amber-600'}`} />
        <span className="font-extrabold">Demo</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180 text-amber-950' : 'text-amber-700'}`}
        />
      </button>

      {/* Dropdown Menu Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[460px] bg-white rounded-3xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 flex flex-col max-h-[85vh]">
          {/* Popover Header */}
          <div className="p-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center font-black">
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="text-xs font-black tracking-tight text-white flex items-center gap-1.5">
                  <span>Akun Demo Guru & Siswa</span>
                  <span className="px-1.5 py-0.2 bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[9px] font-bold rounded-md">
                    {totalDemoCount} Akun
                  </span>
                </h3>
                <p className="text-[10px] text-slate-300 mt-0.5">
                  Pilih akun demo Guru atau Siswa untuk simulasi peran langsung
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenFullModal();
              }}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title="Buka dialog lengkap dengan fitur tambah akun & reset"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Panel Penuh</span>
            </button>
          </div>

          {/* Quick Copy Notification */}
          {copiedNotice && (
            <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-emerald-900 text-[11px] font-bold flex items-center gap-2 shrink-0 animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{copiedNotice}</span>
            </div>
          )}

          {/* Search & Tabs Controls */}
          <div className="p-3 pb-2 space-y-2.5 bg-slate-50 border-b border-slate-100 shrink-0">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari guru (NIP/mapel) atau siswa (NIS/kelas)..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-slate-200/70 p-0.5 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`flex-1 py-1 px-2 rounded-lg text-[11px] transition-all cursor-pointer text-center ${
                  activeTab === 'all'
                    ? 'bg-white text-slate-900 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({totalDemoCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('guru')}
                className={`flex-1 py-1 px-2 rounded-lg text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === 'guru'
                    ? 'bg-white text-indigo-700 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="w-3 h-3 text-indigo-600" />
                <span>Guru ({gurus.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('siswa')}
                className={`flex-1 py-1 px-2 rounded-lg text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === 'siswa'
                    ? 'bg-white text-emerald-700 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3 h-3 text-emerald-600" />
                <span>Siswa ({siswas.length})</span>
              </button>
            </div>
          </div>

          {/* List Body */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-thin">
            {loading ? (
              <div className="py-8 text-center">
                <RefreshCw className="w-5 h-5 text-blue-600 animate-spin mx-auto mb-1.5" />
                <p className="text-xs text-slate-500 font-medium">Memuat data akun demo...</p>
              </div>
            ) : (
              <>
                {/* SECTION 1: AKUN DEMO GURU */}
                {(activeTab === 'all' || activeTab === 'guru') && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-indigo-900">
                        <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Akun Demo Guru ({filteredGurus.length})</span>
                      </div>
                      <span className="text-[10px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full font-bold">
                        Pembuat Ujian & Materi
                      </span>
                    </div>

                    {filteredGurus.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                        Tidak ada akun guru yang cocok dengan pencarian.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {filteredGurus.map((guru) => (
                          <div
                            key={guru.id}
                            className="p-2.5 bg-slate-50/90 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 rounded-2xl transition-all flex items-center justify-between gap-2.5 group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xs shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                {guru.nama.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 truncate">
                                  <p className="text-xs font-black text-slate-900 truncate">{guru.nama}</p>
                                  {guru.is_wali_kelas && (
                                    <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[9px] font-bold rounded-md shrink-0">
                                      Wali {guru.wali_kelas_di}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-500 truncate">
                                  Guru <strong className="text-indigo-700">{guru.mata_pelajaran || 'Mapel'}</strong> • NIP: <span className="font-mono">{guru.nis_nip}</span>
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => handleCopyCredentials(guru, e)}
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  copiedId === guru.id
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                                }`}
                                title="Salin Kredensial Login Demo Guru"
                              >
                                {copiedId === guru.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSimulate(guru)}
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                title="Beralih ke peran Guru ini sekarang"
                              >
                                <span>Simulasi</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* SECTION 2: AKUN DEMO SISWA */}
                {(activeTab === 'all' || activeTab === 'siswa') && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-900">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Akun Demo Siswa ({filteredSiswas.length})</span>
                      </div>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                        Peserta Ujian & Pembelajaran
                      </span>
                    </div>

                    {filteredSiswas.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                        Tidak ada akun siswa yang cocok dengan pencarian.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {filteredSiswas.map((siswa) => {
                          const isPending = siswa.status_akses === 'pending';
                          return (
                            <div
                              key={siswa.id}
                              className={`p-2.5 border rounded-2xl transition-all flex items-center justify-between gap-2.5 group ${
                                isPending
                                  ? 'bg-amber-50/60 hover:bg-amber-100/60 border-amber-200'
                                  : 'bg-slate-50/90 hover:bg-emerald-50/60 border-slate-200/80 hover:border-emerald-200'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 transition-colors ${
                                    isPending
                                      ? 'bg-amber-200 text-amber-900 group-hover:bg-amber-600 group-hover:text-white'
                                      : 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white'
                                  }`}
                                >
                                  {siswa.nama.charAt(0)}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <p className="text-xs font-black text-slate-900 truncate">{siswa.nama}</p>
                                    <span
                                      className={`px-1.5 py-0.2 text-[9px] font-bold rounded-md shrink-0 ${
                                        isPending
                                          ? 'bg-amber-200 text-amber-900'
                                          : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                    >
                                      {isPending ? 'Pending' : 'Aktif'}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-500 truncate">
                                    Kelas: <strong className="text-slate-800">{siswa.kelas || 'Umum'}</strong> • NIS: <span className="font-mono">{siswa.nis_nip}</span>
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyCredentials(siswa, e)}
                                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                    copiedId === siswa.id
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                      : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                                  }`}
                                  title="Salin Kredensial Login Demo Siswa"
                                >
                                  {copiedId === siswa.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSimulate(siswa)}
                                  className={`px-2.5 py-1.5 rounded-xl text-white text-[11px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer ${
                                    isPending
                                      ? 'bg-amber-600 hover:bg-amber-700'
                                      : 'bg-emerald-600 hover:bg-emerald-700'
                                  }`}
                                  title={`Beralih ke peran Siswa ${siswa.nama}`}
                                >
                                  <span>{isPending ? 'Uji Pending' : 'Simulasi'}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Popover Footer */}
          <div className="p-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
              <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
              <span>Dikelola oleh Administrator</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenFullModal();
              }}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span>Kelola & Buka Modal Lengkap</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
