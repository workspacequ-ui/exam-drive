import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  KeyRound,
  GraduationCap,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Clock,
  Copy,
  Check,
  LogIn,
  ShieldAlert,
} from 'lucide-react';
import { User, Kelas } from '../../types';

interface RegisterFormProps {
  onSwitchToLogin: (registeredEmailOrNis?: string) => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSwitchToLogin }) => {
  // Form states
  const [nis, setNis] = useState('');
  const [nama, setNama] = useState('');
  const [kelas, setKelas] = useState('');
  const [customKelas, setCustomKelas] = useState('');
  const [isCustomKelas, setIsCustomKelas] = useState(false);
  const [email, setEmail] = useState('');
  const [noTelp, setNoTelp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [registeredUser, setRegisteredUser] = useState<User | null>(null);
  const [copiedInfo, setCopiedInfo] = useState(false);

  // Available classes
  const [kelasList, setKelasList] = useState<Kelas[]>([]);

  // Default fallback classes
  const defaultKelasOptions = [
    'XII IPA 1',
    'XII IPA 2',
    'XII IPS 1',
    'XII IPS 2',
    'XI IPA 1',
    'XI IPS 1',
    'X MIPA 1',
    'X MIPA 2',
  ];

  useEffect(() => {
    const fetchKelas = async () => {
      try {
        const res = await fetch('/api/kelas');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setKelasList(data);
            setKelas(data[0].nama);
            return;
          }
        }
      } catch {
        // Use default fallback
      }
      setKelas(defaultKelasOptions[0]);
    };

    fetchKelas();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanNis = nis.trim();
    const cleanNama = nama.trim();
    const cleanEmail = email.trim().toLowerCase();
    const selectedKelas = isCustomKelas ? customKelas.trim() : kelas.trim();

    if (!cleanNama) {
      setError('Nama Lengkap Siswa wajib diisi.');
      return;
    }

    if (!cleanNis) {
      setError('Nomor Induk Siswa (NIS) wajib diisi.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setError('Email aktif wajib diisi dengan format yang benar (contoh: siswa@email.com).');
      return;
    }

    if (!selectedKelas) {
      setError('Harap pilih atau isi kelas Anda.');
      return;
    }

    if (!password) {
      setError('Password akun wajib diisi.');
      return;
    }

    if (password.length < 6) {
      setError('Password minimal harus 6 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok dengan password yang dimasukkan.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nis_nip: cleanNis,
          nama: cleanNama,
          kelas: selectedKelas,
          email: cleanEmail,
          nomor_telepon: noTelp.trim() || undefined,
          password: password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Gagal mendaftarkan akun siswa.');
      }

      setRegisteredUser(data.user);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat memproses registrasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAccountInfo = () => {
    if (!registeredUser) return;
    const textToCopy = `Pendaftaran Siswa CBT Drive Exam\nNama: ${registeredUser.nama}\nEmail: ${registeredUser.email}\nNIS: ${registeredUser.nis_nip}\nKelas: ${registeredUser.kelas}\nStatus: PENDING (Menunggu Aktivasi Admin)`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedInfo(true);
    setTimeout(() => setCopiedInfo(false), 2000);
  };

  // SUCCESS REGISTRATION VIEW (STATUS: PENDING)
  if (registeredUser) {
    return (
      <div className="space-y-5 text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-amber-500/20">
          <Clock className="w-9 h-9 stroke-[2.5]" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-300 mb-2">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Pendaftaran Berhasil • Status PENDING
          </span>
          <h3 className="text-xl font-black text-slate-900 tracking-tight">
            Selamat Datang, {registeredUser.nama}!
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Akun siswa Anda telah terdaftar dan otomatis masuk ke antrean <strong>Pending</strong> untuk verifikasi dan aktivasi oleh admin sekolah.
          </p>
        </div>

        {/* Notice Card */}
        <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl text-left text-xs text-amber-900 space-y-1.5">
          <div className="font-bold flex items-center gap-1.5 text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Menunggu Aktivasi Admin</span>
          </div>
          <p className="text-[11px] leading-relaxed text-amber-800">
            Siswa yang baru mendaftar secara default berstatus <strong>Pending</strong> sebelum diaktifkan oleh admin / guru. Silakan konfirmasikan pendaftaran Anda ke guru atau admin CBT sekolah Anda.
          </p>
        </div>

        {/* Credentials Card Preview */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-slate-500 font-medium">Email Terdaftar</span>
            <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
              {registeredUser.email}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-slate-500 font-medium">Nomor Induk (NIS)</span>
            <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
              {registeredUser.nis_nip}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-slate-500 font-medium">Nama Siswa</span>
            <span className="font-bold text-slate-800">{registeredUser.nama}</span>
          </div>

          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-slate-500 font-medium">Kelas / Rombel</span>
            <span className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
              {registeredUser.kelas || 'Umum'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Status Akses</span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-md text-[11px] border border-amber-300">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Pending (Menunggu Persetujuan Admin)
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={() => onSwitchToLogin(registeredUser.email || registeredUser.nis_nip)}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl shadow-md text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all cursor-pointer shadow-blue-500/25"
          >
            <LogIn className="w-4 h-4" />
            <span>Kembali ke Halaman Login</span>
          </button>

          <button
            type="button"
            onClick={handleCopyAccountInfo}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
          >
            {copiedInfo ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
            <span>{copiedInfo ? 'Data Akun Disalin!' : 'Salin Data Akun'}</span>
          </button>
        </div>
      </div>
    );
  }

  // REGISTRATION FORM VIEW
  return (
    <form className="space-y-4 text-left" onSubmit={handleRegister}>
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <div className="font-medium leading-relaxed">{error}</div>
        </div>
      )}

      {/* Row 1: Nama Lengkap */}
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Nama Lengkap Siswa <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          required
          value={nama}
          onChange={(e) => {
            setNama(e.target.value);
            if (!email) {
              setEmail(
                `${e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`
              );
            }
          }}
          placeholder="Contoh: Muhammad Farhan Al-Ghifari"
          className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-medium transition-all"
        />
      </div>

      {/* Row 2: Email & NIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Email Siswa <span className="text-rose-500">*</span>
          </label>
          <div className="relative rounded-xl shadow-2xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Mail className="h-4 w-4" />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="siswa@email.com"
              className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-medium transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Nomor Induk Siswa (NIS) <span className="text-rose-500">*</span>
          </label>
          <div className="relative rounded-xl shadow-2xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <UserIcon className="h-4 w-4" />
            </div>
            <input
              type="text"
              required
              value={nis}
              onChange={(e) => setNis(e.target.value)}
              placeholder="Contoh: 1005"
              className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-mono font-medium transition-all"
            />
          </div>
        </div>
      </div>

      {/* Row 3: Kelas & WhatsApp */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Kelas / Rombel <span className="text-rose-500">*</span>
          </label>
          {!isCustomKelas ? (
            <div className="relative rounded-xl shadow-2xs">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <GraduationCap className="h-4 w-4" />
              </div>
              <select
                value={kelas}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setIsCustomKelas(true);
                    setCustomKelas('');
                  } else {
                    setKelas(e.target.value);
                  }
                }}
                className="block w-full pl-9 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-medium transition-all cursor-pointer appearance-none"
              >
                {kelasList.length > 0
                  ? kelasList.map((k) => (
                      <option key={k.id} value={k.nama}>
                        {k.nama} {k.jurusan ? `(${k.jurusan})` : ''}
                      </option>
                    ))
                  : defaultKelasOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                <option value="__custom__">+ Tulis Kelas Manual...</option>
              </select>
              <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-slate-400">
                <span className="text-[10px]">▼</span>
              </div>
            </div>
          ) : (
            <div className="flex gap-1.5">
              <input
                type="text"
                required
                value={customKelas}
                onChange={(e) => setCustomKelas(e.target.value)}
                placeholder="Contoh: XII BAHASA 1"
                className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-medium"
              />
              <button
                type="button"
                onClick={() => setIsCustomKelas(false)}
                className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-bold transition-colors cursor-pointer"
                title="Pilih dari daftar kelas"
              >
                Daftar
              </button>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            No. WhatsApp / HP <span className="text-slate-400 font-normal">(Opsional)</span>
          </label>
          <div className="relative rounded-xl shadow-2xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Phone className="h-4 w-4" />
            </div>
            <input
              type="tel"
              value={noTelp}
              onChange={(e) => setNoTelp(e.target.value)}
              placeholder="081234567890"
              className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-medium transition-all"
            />
          </div>
        </div>
      </div>

      {/* Row 4: Password & Confirm Password (Min 6 Karakter) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Password <span className="text-rose-500">*</span>
          </label>
          <div className="relative rounded-xl shadow-2xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 karakter"
              className="block w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-mono font-medium transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Konfirmasi Password <span className="text-rose-500">*</span>
          </label>
          <div className="relative rounded-xl shadow-2xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password"
              className="block w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs font-mono font-medium transition-all"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Password match feedback indicator */}
      {password && (
        <div className="flex items-center justify-between text-[11px]">
          <span className={password.length >= 6 ? 'text-emerald-600 font-bold' : 'text-slate-500'}>
            Panjang: {password.length}/6 Karakter {password.length >= 6 ? '✓' : '(kurang ' + (6 - password.length) + ')'}
          </span>
          {confirmPassword && (
            <div>
              {password === confirmPassword ? (
                <span className="text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Cocok
                </span>
              ) : (
                <span className="text-rose-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Tidak cocok
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Pending status reminder */}
      <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-[11px] text-amber-800 flex items-start gap-2">
        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
        <span>
          Setelah mendaftar, akun siswa Anda otomatis berstatus <strong>Pending</strong> dan akan diverifikasi serta diaktifkan oleh admin / guru sebelum dapat digunakan untuk login ujian.
        </span>
      </div>

      {/* Submit Button */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-all cursor-pointer shadow-blue-500/20"
        >
          {loading ? (
            <span>Mendaftarkan Akun Siswa...</span>
          ) : (
            <>
              <GraduationCap className="w-4 h-4" />
              <span>Daftar Akun Siswa Baru</span>
            </>
          )}
        </button>
      </div>

      {/* Switch to login note */}
      <div className="text-center pt-2">
        <p className="text-xs text-slate-500">
          Sudah memiliki akun siswa?{' '}
          <button
            type="button"
            onClick={() => onSwitchToLogin()}
            className="font-bold text-blue-600 hover:text-blue-700 underline cursor-pointer ml-0.5"
          >
            Masuk di sini
          </button>
        </p>
      </div>
    </form>
  );
};
