import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User } from '../../types';
import {
  Sparkles,
  GraduationCap,
  Users,
  ShieldCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  X,
  Search,
  ArrowRight,
  UserCheck,
  AlertCircle,
  School,
  Lock,
  Copy,
  Check,
} from 'lucide-react';

interface AdminDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminDemoModal: React.FC<AdminDemoModalProps> = ({ isOpen, onClose }) => {
  const { user, login } = useAuth();
  const [activeTab, setActiveTab] = useState<'all' | 'guru' | 'siswa'>('all');
  const [search, setSearch] = useState('');
  const [gurus, setGurus] = useState<User[]>([]);
  const [siswas, setSiswas] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Fetch real teachers and students from server
  const loadData = async () => {
    setLoading(true);
    setError('');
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
    } catch (err: any) {
      setError('Gagal memuat daftar pengguna demo dari server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      setSyncMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSimulate = (targetUser: User) => {
    const storedImpersonator = localStorage.getItem('cbt_admin_impersonator');
    if (!storedImpersonator && user && user.role === 'admin') {
      localStorage.setItem('cbt_admin_impersonator', JSON.stringify(user));
    }

    login(targetUser);
    onClose();
  };

  const handleCopyCredentials = (account: User, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isGuru = account.role === 'guru';
    const credText = isGuru
      ? `[AKUN DEMO GURU]\nNama: ${account.nama}\nNIP: ${account.nis_nip}\nPassword: ${account.password || 'guru123'}\nMapel: ${account.mata_pelajaran || '-'}`
      : `[AKUN DEMO SISWA]\nNama: ${account.nama}\nNIS: ${account.nis_nip}\nPassword: ${account.password || 'siswa123'}\nKelas: ${account.kelas || '-'}\nStatus: ${account.status_akses || 'aktif'}`;

    navigator.clipboard.writeText(credText);
    setCopiedId(account.id);
    setCopyFeedback(`Kredensial login demo ${account.nama} berhasil disalin!`);
    setTimeout(() => setCopiedId(null), 2500);
    setTimeout(() => setCopyFeedback(null), 4000);
  };

  const handleReturnToAdmin = () => {
    try {
      const stored = localStorage.getItem('cbt_admin_impersonator');
      if (stored) {
        const adminUser = JSON.parse(stored);
        localStorage.removeItem('cbt_admin_impersonator');
        login(adminUser);
        onClose();
        return;
      }
    } catch {
      // fallback
    }

    const defaultAdmin: User = {
      id: 'u-admin-1',
      nis_nip: '197001011995011001',
      nama: 'Drs. H. Mulyadi, M.Pd.',
      role: 'admin',
      email: 'mulyadi.admin@sekolah.sch.id',
      created_at: new Date().toISOString(),
    };
    localStorage.removeItem('cbt_admin_impersonator');
    login(defaultAdmin);
    onClose();
  };

  const handleSyncData = async () => {
    setSyncing(true);
    setError('');
    setSyncMessage('');
    try {
      const res = await fetch('/api/system/sync', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setSyncMessage(data.message || 'Data sistem & akun demo berhasil disinkronkan ke kondisi awal!');
        await loadData();
      } else {
        throw new Error(data.message || 'Gagal menyinkronkan data');
      }
    } catch (err: any) {
      setError(err.message || 'Gagal menyinkronkan data');
    } finally {
      setSyncing(false);
    }
  };

  const storedImpersonator = localStorage.getItem('cbt_admin_impersonator');
  const isImpersonating = Boolean(storedImpersonator);

  const filteredGurus = gurus.filter((g) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      g.nama.toLowerCase().includes(q) ||
      g.nis_nip.toLowerCase().includes(q) ||
      (g.mata_pelajaran && g.mata_pelajaran.toLowerCase().includes(q)) ||
      (g.email && g.email.toLowerCase().includes(q)) ||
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
      (s.email && s.email.toLowerCase().includes(q)) ||
      (s.status_akses && s.status_akses.toLowerCase().includes(q))
    );
  });

  const totalDemoCount = gurus.length + siswas.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-linear-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black tracking-tight">Pusat Akun Demo Guru & Siswa</h3>
                <span className="bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  {totalDemoCount} Akun Tersedia
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Simulasi instan seluruh peran Guru pembuat soal maupun Siswa peserta ujian CBT.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Active Mode / Return Admin Banner */}
        {isImpersonating && (
          <div className="px-5 py-3 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 text-amber-950 font-semibold">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Sedang menguji coba sebagai: <strong>{user?.nama}</strong> ({user?.role?.toUpperCase()})
              </span>
            </div>
            <button
              type="button"
              onClick={handleReturnToAdmin}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs cursor-pointer shrink-0"
            >
              ⬅️ Kembali ke Admin
            </button>
          </div>
        )}

        {/* Copy / Sync Notice */}
        {copyFeedback && (
          <div className="mx-5 mt-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{copyFeedback}</span>
          </div>
        )}

        {syncMessage && (
          <div className="mx-5 mt-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{syncMessage}</span>
          </div>
        )}

        {error && (
          <div className="mx-5 mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Top Control Bar: Tabs & Search */}
        <div className="p-5 pb-3 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Semua ({totalDemoCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('guru')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'guru'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-indigo-600" />
                <span>Akun Guru ({gurus.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('siswa')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'siswa'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-4 h-4 text-emerald-600" />
                <span>Akun Siswa ({siswas.length})</span>
              </button>
            </div>

            {/* Sync Button */}
            <button
              type="button"
              onClick={handleSyncData}
              disabled={syncing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 shrink-0"
              title="Reset dan sinkronkan ulang seluruh data demo"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Menyinkronkan...' : 'Reset & Sinkron Data'}</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama guru/siswa, NIP/NIS, mapel, kelas, atau status..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Content List Area */}
        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4 scrollbar-thin">
          {loading ? (
            <div className="text-center py-12">
              <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-medium">Memuat data akun demo...</p>
            </div>
          ) : (
            <>
              {/* SECTION: GURU DEMO */}
              {(activeTab === 'all' || activeTab === 'guru') && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between pb-1">
                    <div className="flex items-center gap-2 text-xs font-black text-indigo-900 uppercase tracking-wide">
                      <GraduationCap className="w-4 h-4 text-indigo-600" />
                      <span>Akun Demo Guru ({filteredGurus.length})</span>
                    </div>
                    <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full">
                      Pembuat Soal, Materi & Nilai
                    </span>
                  </div>

                  {filteredGurus.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400 font-medium bg-slate-50 rounded-2xl">
                      Tidak ada akun guru yang sesuai dengan pencarian.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredGurus.map((teacher) => (
                        <div
                          key={teacher.id}
                          className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/90 hover:border-indigo-200 rounded-2xl transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group shadow-2xs"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                              {teacher.nama?.substring(0, 2).toUpperCase() || 'GU'}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-extrabold text-slate-900 text-xs">{teacher.nama}</span>
                                {teacher.is_wali_kelas && (
                                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-md">
                                    Wali Kelas {teacher.wali_kelas_di}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-indigo-700 font-medium mt-0.5">
                                Guru {teacher.mata_pelajaran || 'Mata Pelajaran'} • NIP: <span className="font-mono font-bold">{teacher.nis_nip}</span>
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                                Email: <span className="font-mono text-slate-600">{teacher.email}</span>
                                {Array.isArray(teacher.kelas_ajar) && teacher.kelas_ajar.length > 0 && (
                                  <span> • Kelas Ajar: {teacher.kelas_ajar.join(', ')}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={(e) => handleCopyCredentials(teacher, e)}
                              className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                copiedId === teacher.id
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                              }`}
                              title="Salin Kredensial Guru"
                            >
                              {copiedId === teacher.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              <span className="text-[11px]">{copiedId === teacher.id ? 'Disalin' : 'Salin Akun'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSimulate(teacher)}
                              className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                              <span>Simulasi Guru</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SECTION: SISWA DEMO */}
              {(activeTab === 'all' || activeTab === 'siswa') && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between pb-1">
                    <div className="flex items-center gap-2 text-xs font-black text-emerald-900 uppercase tracking-wide">
                      <Users className="w-4 h-4 text-emerald-600" />
                      <span>Akun Demo Siswa ({filteredSiswas.length})</span>
                    </div>
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                      Peserta Ujian & Pembelajaran
                    </span>
                  </div>

                  {filteredSiswas.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400 font-medium bg-slate-50 rounded-2xl">
                      Tidak ada akun siswa yang sesuai dengan pencarian.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredSiswas.map((student) => {
                        const isPending = student.status_akses === 'pending';
                        return (
                          <div
                            key={student.id}
                            className={`p-3.5 border rounded-2xl transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group shadow-2xs ${
                              isPending
                                ? 'bg-amber-50/50 hover:bg-amber-100/50 border-amber-200 hover:border-amber-300'
                                : 'bg-slate-50 hover:bg-emerald-50/50 border-slate-200/90 hover:border-emerald-200'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 transition-colors ${
                                  isPending
                                    ? 'bg-amber-200 text-amber-900 group-hover:bg-amber-600 group-hover:text-white'
                                    : 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white'
                                }`}
                              >
                                {student.nama?.substring(0, 2).toUpperCase() || 'SW'}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-extrabold text-slate-900 text-xs">{student.nama}</span>
                                  <span
                                    className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                                      isPending
                                        ? 'bg-amber-200 text-amber-900'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {isPending ? '⏳ Status Pending' : '✅ Status Aktif'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-700 font-medium mt-0.5">
                                  Kelas: <strong className="text-slate-900">{student.kelas || 'Umum'}</strong> • NIS: <span className="font-mono font-bold text-slate-800">{student.nis_nip}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                                  Email: <span className="font-mono text-slate-600">{student.email}</span>
                                  {isPending && (
                                    <span className="text-amber-800 font-semibold ml-1">
                                      (Uji coba notifikasi peringatan aktivasi)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={(e) => handleCopyCredentials(student, e)}
                                className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                  copiedId === student.id
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                }`}
                                title="Salin Kredensial Siswa"
                              >
                                {copiedId === student.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                <span className="text-[11px]">{copiedId === student.id ? 'Disalin' : 'Salin Akun'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleSimulate(student)}
                                className={`flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold transition-all shadow-xs cursor-pointer ${
                                  isPending
                                    ? 'bg-amber-600 hover:bg-amber-700'
                                    : 'bg-emerald-600 hover:bg-emerald-700'
                                }`}
                              >
                                <span>{isPending ? 'Uji Pending' : 'Simulasi Siswa'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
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

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-slate-500 text-[11px]">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Mode Demo Terkunci & Hanya dapat diakses oleh Administrator Sistem.</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {isImpersonating && (
              <button
                type="button"
                onClick={handleReturnToAdmin}
                className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Kembali ke Admin
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Tutup Panel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
