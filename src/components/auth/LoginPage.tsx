import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { RegisterForm } from './RegisterForm';
import { ProgramUnggulanSlider } from '../home/ProgramUnggulanSlider';
import {
  KeyRound,
  Mail,
  AlertCircle,
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  Clock,
  Sparkles,
  GraduationCap,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [emailOrNis, setEmailOrNis] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingNotice, setPendingNotice] = useState<{ nama?: string; email?: string } | null>(null);
  const [successInfo, setSuccessInfo] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPendingNotice(null);

    const identifier = emailOrNis.trim();
    if (!identifier) {
      setError('Harap masukkan Email, NIP Guru, atau NIS Siswa Anda');
      return;
    }

    if (!password) {
      setError('Harap masukkan kata sandi akun Anda');
      return;
    }

    if (password.length < 6) {
      setError('Password harus minimal 6 karakter');
      return;
    }

    setLoading(true);
    setSuccessInfo('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier, nis_nip: identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403 && data.status_akses === 'pending') {
          setPendingNotice({
            nama: data.user?.nama,
            email: data.user?.email || identifier,
          });
          return;
        }
        throw new Error(data.message || 'Gagal login, periksa kembali Email/NIP/NIS dan Password');
      }

      login(data.user);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem saat proses login');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchToLoginFromRegister = (registeredEmailOrNis?: string) => {
    setAuthMode('login');
    setError('');
    setPendingNotice(null);
    if (registeredEmailOrNis) {
      setEmailOrNis(registeredEmailOrNis);
      setSuccessInfo(
        `Pendaftaran berhasil! Akun Anda (${registeredEmailOrNis}) saat ini berstatus PENDING dan sedang menunggu aktivasi oleh admin/guru.`
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 relative overflow-x-hidden font-sans">
      {/* Background Decorative Subtle Blurs */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-200/30 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-indigo-200/30 rounded-full blur-3xl pointer-events-none translate-y-1/3" />

      {/* Top Navbar Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-slate-900 text-sm sm:text-base leading-tight tracking-tight">
                CBT Drive Exam & Bimbel Unggulan
              </div>
              <div className="text-[11px] font-semibold text-blue-600 leading-none mt-0.5">
                Portal Resmi Persiapan Ujian, SNBT & Kelulusan PTN
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-extrabold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Sistem Ujian Aktif</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Split Screen Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT SIDE: DYNAMIC HORIZONTAL SLIDER PROGRAM UNGGULAN (Col 7 / 12) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* HEADER PROGRAM UNGGULAN & SLIDER SECTION */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-[10px] font-black uppercase mb-1">
                    <Sparkles className="w-3 h-3 text-blue-600" />
                    <span>Pilihan Kelas & Bimbingan</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Program Unggulan Bimbingan & Sukses Ujian
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilihan paket intensif SNBT, TKA, Sukses Ujian, Lolos PTN, dan Sekolah Impian
                  </p>
                </div>
              </div>

              {/* Dynamic Horizontal Program Slider */}
              <ProgramUnggulanSlider />
            </div>
          </div>

          {/* RIGHT SIDE: AUTHENTICATION LOGIN & REGISTER FORM (Col 5 / 12) */}
          <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="bg-white shadow-xl shadow-slate-200/70 rounded-3xl border border-slate-200/90 overflow-hidden">
              
              {/* Header Box Form */}
              <div className="p-5 pb-3 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    <LogIn className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">
                      Portal Masuk Akun Ujian
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Silakan login untuk mengakses bank soal & jadwal ujian
                    </p>
                  </div>
                </div>

                {/* TAB TOGGLE: LOGIN vs REGISTER */}
                <div className="flex bg-slate-200/70 p-1 rounded-xl mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setError('');
                      setPendingNotice(null);
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Masuk (Login)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setError('');
                      setPendingNotice(null);
                      setSuccessInfo('');
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Daftar Siswa</span>
                    <span className="bg-amber-500 text-white text-[8px] font-black px-1.5 py-0.2 rounded-full uppercase">
                      Baru
                    </span>
                  </button>
                </div>
              </div>

              {/* FORM CONTAINER */}
              <div className="p-5 sm:p-6">
                {/* SUCCESS BANNER FROM REGISTRATION */}
                {successInfo && authMode === 'login' && (
                  <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="font-medium leading-relaxed">{successInfo}</div>
                  </div>
                )}

                {/* RENDER ACTIVE MODE */}
                {authMode === 'login' ? (
                  <div>
                    {error && (
                      <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div className="font-bold">{error}</div>
                      </div>
                    )}

                    {/* PENDING NOTICE ALERT */}
                    {pendingNotice && (
                      <div className="mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-2 animate-in fade-in">
                        <div className="flex items-center gap-2 font-black text-amber-900">
                          <Clock className="w-4 h-4 text-amber-600" />
                          <span>Akun Berstatus PENDING</span>
                        </div>
                        <p className="leading-relaxed text-amber-800">
                          Halo <strong>{pendingNotice.nama || 'Siswa'}</strong> ({pendingNotice.email}), akun Anda telah terdaftar namun masih dalam status <strong>PENDING</strong>.
                        </p>
                        <p className="text-[11px] text-amber-700">
                          Silakan hubungi admin sekolah atau guru pengampu Anda untuk mengaktifkan akun di panel pengelola agar Anda dapat masuk ke ruang ujian.
                        </p>
                      </div>
                    )}

                    {/* AUTH LOGIN FORM */}
                    <form className="space-y-4" onSubmit={handleLogin}>
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                          Email / NIP Guru / NIS Siswa
                        </label>
                        <div className="relative rounded-xl shadow-2xs">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                            <Mail className="h-4 w-4" />
                          </div>
                          <input
                            type="text"
                            required
                            value={emailOrNis}
                            onChange={(e) => setEmailOrNis(e.target.value)}
                            placeholder="Email, NIP, atau NIS"
                            className="block w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-xs font-semibold transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-extrabold text-slate-700">
                            Kata Sandi (Password)
                          </label>
                        </div>
                        <div className="relative rounded-xl shadow-2xs">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                            <KeyRound className="h-4 w-4" />
                          </div>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password (min. 6 karakter)"
                            className="block w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-xs font-semibold transition-all font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="pt-1">
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-2xl shadow-lg text-xs font-black text-white bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-all cursor-pointer shadow-blue-500/25"
                        >
                          {loading ? 'Memproses Masuk...' : 'Masuk ke Portal Ujian & CBT'}
                        </button>
                      </div>
                    </form>

                    {/* Callout to switch to register */}
                    <div className="mt-4 pt-3.5 border-t border-slate-100 text-center">
                      <p className="text-xs text-slate-600">
                        Belum memiliki akun siswa?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('register');
                            setError('');
                            setPendingNotice(null);
                          }}
                          className="font-bold text-blue-600 hover:text-blue-700 underline cursor-pointer"
                        >
                          Daftar Siswa Baru
                        </button>
                      </p>
                    </div>
                  </div>
                ) : (
                  <RegisterForm onSwitchToLogin={handleSwitchToLoginFromRegister} />
                )}
              </div>
            </div>

            <p className="text-center text-[10px] text-slate-400 pt-2">
              &copy; {new Date().getFullYear()} CBT Drive Exam System. Multi-Role Portal (Admin, Guru, Siswa).
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
