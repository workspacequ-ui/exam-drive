import React, { useState, useEffect } from 'react';
import { User, Kelas } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  Sparkles,
  Users,
  GraduationCap,
  ArrowRight,
  Copy,
  Check,
  Search,
  Filter,
  ShieldCheck,
  Clock,
  KeyRound,
  Eye,
  EyeOff,
  UserPlus,
  RefreshCw,
  Info,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  BookOpen,
} from 'lucide-react';

interface AkunDemoSiswaPanelProps {
  onOpenFullDemoModal?: () => void;
  onNavigateToKelolaSiswa?: () => void;
}

export const AkunDemoSiswaPanel: React.FC<AkunDemoSiswaPanelProps> = ({
  onOpenFullDemoModal,
  onNavigateToKelolaSiswa,
}) => {
  const { user, login } = useAuth();
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedKelas, setSelectedKelas] = useState('semua');
  const [selectedStatus, setSelectedStatus] = useState<'semua' | 'aktif' | 'pending'>('semua');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [visiblePasswordId, setVisiblePasswordId] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [showQuickAddModal, setShowQuickAddModal] = useState(false);

  // New demo student form state
  const [newDemoNama, setNewDemoNama] = useState('');
  const [newDemoKelas, setNewDemoKelas] = useState('XII IPA 1');
  const [newDemoNis, setNewDemoNis] = useState('');
  const [newDemoStatus, setNewDemoStatus] = useState<'aktif' | 'pending'>('aktif');
  const [newDemoTag, setNewDemoTag] = useState('Demo Siswa');
  const [creatingDemo, setCreatingDemo] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/users?role=siswa');
      const data = await res.json();
      if (Array.isArray(data)) {
        setStudents(data);
      }
    } catch (err) {
      console.error('Gagal memuat akun siswa demo:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleSimulateStudent = (student: User) => {
    // Save current admin info for returning later
    const storedImpersonator = localStorage.getItem('cbt_admin_impersonator');
    if (!storedImpersonator && user && user.role === 'admin') {
      localStorage.setItem('cbt_admin_impersonator', JSON.stringify(user));
    }
    login(student);
  };

  const handleCopyCredentials = (student: User, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const credText = `NIS: ${student.nis_nip}\nPassword: ${student.password || 'siswa123'}\nNama: ${student.nama}\nKelas: ${student.kelas || '-'}`;
    navigator.clipboard.writeText(credText);
    setCopiedId(student.id);
    setActionSuccessMessage(`Kredensial demo ${student.nama} (NIS: ${student.nis_nip}) berhasil disalin!`);
    setTimeout(() => {
      setCopiedId(null);
    }, 2500);
    setTimeout(() => {
      setActionSuccessMessage(null);
    }, 4000);
  };

  const handleCreateQuickDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDemoNama.trim() || !newDemoNis.trim()) return;

    setCreatingDemo(true);
    try {
      const newStudentPayload = {
        nis_nip: newDemoNis.trim(),
        nama: newDemoNama.trim(),
        kelas: newDemoKelas,
        email: `${newDemoNama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@demo.siswa.sch.id`,
        password: 'siswa123',
        status_akses: newDemoStatus,
        tags: ['Demo Siswa', newDemoTag, newDemoKelas],
        role: 'siswa',
      };

      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStudentPayload),
      });

      if (res.ok) {
        setActionSuccessMessage(`Akun Demo Siswa "${newDemoNama}" berhasil dibuat & siap disimulasikan!`);
        setShowQuickAddModal(false);
        setNewDemoNama('');
        setNewDemoNis('');
        await fetchStudents();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingDemo(false);
      setTimeout(() => setActionSuccessMessage(null), 4000);
    }
  };

  // Curated prominent demo students (e.g. 1001, 1002, 1003, 1004, 1006, 1007, 1009, etc.)
  const filteredStudents = students.filter((s) => {
    if (selectedKelas !== 'semua' && s.kelas !== selectedKelas) return false;
    if (selectedStatus !== 'semua' && s.status_akses !== selectedStatus) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.nama.toLowerCase().includes(q) ||
      s.nis_nip.toLowerCase().includes(q) ||
      (s.kelas && s.kelas.toLowerCase().includes(q)) ||
      (s.email && s.email.toLowerCase().includes(q)) ||
      (Array.isArray(s.tags) && s.tags.some((t) => t.toLowerCase().includes(q)))
    );
  });

  const availableClasses = Array.from(new Set(students.map((s) => s.kelas).filter(Boolean))) as string[];

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 bg-linear-to-r from-slate-900 via-indigo-950 to-blue-900 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-60 h-60 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400/20 border border-amber-400/30 backdrop-blur-md rounded-full text-xs font-black text-amber-300 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pusat Akun Demo Siswa & Simulasi CBT</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Akun Demo Siswa Siap Uji Coba
            </h2>
            <p className="text-xs text-blue-100/80 mt-1 max-w-2xl leading-relaxed">
              Pilih salah satu akun demo siswa di bawah ini untuk <strong>1-Klik Langsung Masuk (Simulasi)</strong> ke portal siswa tanpa perlu login manual. Uji coba pengerjaan CBT, lihat daftar materi, dan periksa riwayat nilai siswa secara real-time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const randomNis = Math.floor(1000 + Math.random() * 9000).toString();
                setNewDemoNis(randomNis);
                setNewDemoNama('Siswa Demo Baru');
                setShowQuickAddModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Tambah Akun Demo</span>
            </button>

            {onOpenFullDemoModal && (
              <button
                type="button"
                onClick={onOpenFullDemoModal}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Modal Semua Peran</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Success Notification Alert */}
      {actionSuccessMessage && (
        <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 text-[11px] font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="p-5 border-b border-slate-100 bg-slate-50/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Class Filter */}
          <div className="flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl shadow-2xs">
            <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
            <select
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer pr-2"
            >
              <option value="semua">Semua Jenjang Kelas</option>
              {availableClasses.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer pr-2"
            >
              <option value="semua">Semua Status Akses</option>
              <option value="aktif">Status: Aktif (Bisa Ujian)</option>
              <option value="pending">Status: Pending (Uji Notifikasi)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={fetchStudents}
            disabled={loading}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 transition-colors shadow-2xs cursor-pointer"
            title="Muat Ulang Data Siswa"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>

        {/* Search Field */}
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, NIS, atau tag..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-2xs"
          />
        </div>
      </div>

      {/* Student Cards Grid */}
      <div className="p-5 sm:p-6">
        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
            <span>Memuat daftar akun demo siswa...</span>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-600">Tidak ada akun demo siswa yang cocok dengan filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedKelas('semua');
                setSelectedStatus('semua');
              }}
              className="text-blue-600 font-bold hover:underline"
            >
              Reset Filter Pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStudents.slice(0, 9).map((student) => {
              const isPending = student.status_akses === 'pending';
              const displayPassword = student.password || 'siswa123';
              const isPasswordVisible = visiblePasswordId === student.id;
              const isCopied = copiedId === student.id;
              const tags = Array.isArray(student.tags) && student.tags.length > 0 ? student.tags : ['Reguler'];

              return (
                <div
                  key={student.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 relative group hover:shadow-md ${
                    isPending
                      ? 'bg-amber-50/40 border-amber-200/90 hover:border-amber-400'
                      : 'bg-slate-50/70 hover:bg-blue-50/30 border-slate-200/80 hover:border-blue-300'
                  }`}
                >
                  {/* Top Bar: Class & Status Badge */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-extrabold rounded-lg border border-indigo-200/60">
                        <GraduationCap className="w-3 h-3" />
                        <span>Kelas {student.kelas || 'Umum'}</span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold rounded-md border ${
                          isPending
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {isPending ? (
                          <>
                            <Clock className="w-2.5 h-2.5 text-amber-600" />
                            <span>Pending</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                            <span>Aktif</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Student Info */}
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 transition-colors shadow-2xs ${
                          isPending
                            ? 'bg-amber-200 text-amber-900 group-hover:bg-amber-500 group-hover:text-white'
                            : 'bg-blue-100 text-blue-800 group-hover:bg-blue-600 group-hover:text-white'
                        }`}
                      >
                        {student.nama ? student.nama.substring(0, 2).toUpperCase() : 'SW'}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="font-extrabold text-slate-900 text-xs truncate" title={student.nama}>
                          {student.nama}
                        </h4>
                        <div className="text-[11px] font-mono text-blue-700 font-bold mt-0.5">
                          NIS: {student.nis_nip}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">
                          {student.email || `${student.nama.toLowerCase().replace(/\s+/g, '.')}@siswa.sch.id`}
                        </div>
                      </div>
                    </div>

                    {/* Tags List */}
                    <div className="flex flex-wrap gap-1 mt-3">
                      {tags.slice(0, 3).map((t, idx) => (
                        <span
                          key={idx}
                          className="px-1.5 py-0.5 bg-white text-slate-600 border border-slate-200 rounded text-[9px] font-bold truncate max-w-[120px]"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>

                    {/* Password & Credentials Box */}
                    <div className="mt-3 p-2 bg-white/90 rounded-xl border border-slate-200/90 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 font-mono text-slate-700">
                        <KeyRound className="w-3 h-3 text-amber-500" />
                        <span className="text-[10px] text-slate-400 font-sans">Pass:</span>
                        <span className="font-bold">
                          {isPasswordVisible ? displayPassword : '••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setVisiblePasswordId(isPasswordVisible ? null : student.id)}
                          className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer ml-1"
                          title={isPasswordVisible ? 'Sembunyikan' : 'Lihat password'}
                        >
                          {isPasswordVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleCopyCredentials(student, e)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                        title="Salin NIS dan Password"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Tersalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-slate-500" />
                            <span>Salin Akun</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Action Button: 1-Click Simulation */}
                  <div className="pt-2 border-t border-slate-200/60 mt-1">
                    <button
                      type="button"
                      onClick={() => handleSimulateStudent(student)}
                      className={`w-full py-2 px-3 rounded-xl text-white text-xs font-black transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
                        isPending
                          ? 'bg-amber-600 hover:bg-amber-700 active:scale-[0.98]'
                          : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>{isPending ? 'Uji Coba Akun Pending' : 'Masuk Sebagai Siswa Ini'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer info & Kelola Siswa link */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-500 shrink-0" />
            <span>
              Tersedia <strong>{students.length} akun siswa demo</strong>. Anda dapat menambahkan akun demo baru atau mengelola seluruh siswa di tab Kelola Siswa.
            </span>
          </div>

          {onNavigateToKelolaSiswa && (
            <button
              type="button"
              onClick={onNavigateToKelolaSiswa}
              className="font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>Buka Menu Kelola Siswa</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Add Demo Student Modal */}
      {showQuickAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 animate-in zoom-in-95">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="text-base font-black text-slate-900">Tambah Akun Demo Siswa Baru</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickAddModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateQuickDemo} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nama Lengkap Siswa Demo</label>
                <input
                  type="text"
                  value={newDemoNama}
                  onChange={(e) => setNewDemoNama(e.target.value)}
                  placeholder="Contoh: Rian Pratama Putra"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">NIS (Nomor Induk)</label>
                  <input
                    type="text"
                    value={newDemoNis}
                    onChange={(e) => setNewDemoNis(e.target.value)}
                    placeholder="Contoh: 1025"
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Kelas Target</label>
                  <select
                    value={newDemoKelas}
                    onChange={(e) => setNewDemoKelas(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="XII IPA 1">XII IPA 1</option>
                    <option value="XII IPA 2">XII IPA 2</option>
                    <option value="XII IPS 1">XII IPS 1</option>
                    <option value="XI IPA 1">XI IPA 1</option>
                    <option value="XI IPS 1">XI IPS 1</option>
                    <option value="X IPA 1">X IPA 1</option>
                    <option value="X IPS 1">X IPS 1</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Status Akses Akun</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewDemoStatus('aktif')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                      newDemoStatus === 'aktif'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    ✅ Aktif (Bisa Ujian Langsung)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDemoStatus('pending')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                      newDemoStatus === 'pending'
                        ? 'bg-amber-50 border-amber-500 text-amber-800'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    ⏳ Pending (Uji Notifikasi)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Tag / Label Tambahan</label>
                <input
                  type="text"
                  value={newDemoTag}
                  onChange={(e) => setNewDemoTag(e.target.value)}
                  placeholder="Contoh: Peserta SNBT, Latihan Mandiri"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px]">
                💡 <strong>Password default</strong> akun demo otomatis diset ke <code className="font-mono font-bold bg-white px-1 rounded">siswa123</code>.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickAddModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creatingDemo}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {creatingDemo ? 'Menyimpan...' : 'Simpan Akun Demo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
