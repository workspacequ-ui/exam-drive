import React, { useState, useRef } from 'react';
import { User } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  User as UserIcon,
  ShieldCheck,
  GraduationCap,
  Key,
  Mail,
  Calendar,
  CheckCircle2,
  Save,
  AlertCircle,
  Eye,
  EyeOff,
  Building,
  School,
  IdCard,
  Camera,
  Trash2,
  Edit3,
  Check,
  X,
  UploadCloud,
} from 'lucide-react';
import { formatIndoDate } from '../../lib/utils';

interface SiswaBioProps {
  user: User;
}

export const SiswaBio: React.FC<SiswaBioProps> = ({ user }) => {
  const { updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Profile fields state
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [nama, setNama] = useState(user.nama || '');
  const [email, setEmail] = useState(user.email || '');
  const [kelas, setKelas] = useState(user.kelas || '');
  const [fotoProfil, setFotoProfil] = useState<string | undefined>(user.foto_profil);

  // Status message for profile update
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password fields state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmittingPass, setIsSubmittingPass] = useState(false);

  // Trigger file dialog
  const handleTriggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handle image file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileMsg({ type: 'error', text: 'File yang dipilih harus berupa gambar (JPG, PNG, WebP).' });
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setProfileMsg({ type: 'error', text: 'Ukuran foto maksimal 3MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Url = event.target?.result as string;
      setFotoProfil(base64Url);
      // Auto save or let user save manually
      saveProfileData(base64Url);
    };
    reader.readAsDataURL(file);
  };

  // Remove photo
  const handleRemovePhoto = () => {
    setFotoProfil(undefined);
    saveProfileData('');
  };

  // Save profile edits to API
  const saveProfileData = async (newFoto?: string) => {
    setIsSavingProfile(true);
    setProfileMsg(null);

    const photoToSave = newFoto !== undefined ? newFoto : fotoProfil;

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: nama.trim(),
          email: email.trim(),
          kelas: kelas.trim(),
          foto_profil: photoToSave,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Gagal menyimpan perubahan profil.');
      }

      const updatedUser: User = await res.json();
      updateUser({
        nama: updatedUser.nama,
        email: updatedUser.email,
        kelas: updatedUser.kelas,
        foto_profil: updatedUser.foto_profil,
      });

      setProfileMsg({ type: 'success', text: 'Profil & foto berhasil diperbarui!' });
      setIsEditingBio(false);
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message || 'Gagal menyimpan profil.' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Password change submission
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);

    if (!newPassword || !confirmPassword) {
      setPassMsg({ type: 'error', text: 'Password baru dan konfirmasi password tidak boleh kosong.' });
      return;
    }

    if (newPassword.length < 6) {
      setPassMsg({ type: 'error', text: 'Password baru minimal 6 karakter.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassMsg({ type: 'error', text: 'Konfirmasi password baru tidak cocok.' });
      return;
    }

    setIsSubmittingPass(true);

    try {
      const res = await fetch(`/api/users/${user.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Gagal memperbarui password akun.');
      }

      setPassMsg({ type: 'success', text: 'Password berhasil diperbarui!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPassMsg({
        type: 'error',
        text: err.message || 'Gagal memperbarui password. Pastikan server terhubung.',
      });
    } finally {
      setIsSubmittingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Hidden File Input for Avatar Upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Top Banner Header Bio */}
      <div className="bg-linear-to-r from-blue-700 via-indigo-700 to-blue-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-500/15 relative overflow-hidden">
        <div className="absolute top-0 right-0 translate-x-12 -translate-y-12 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Avatar / Profile Photo Upload Box */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white/20 backdrop-blur-md border-2 border-white/40 text-white flex items-center justify-center font-black text-3xl sm:text-4xl shadow-lg overflow-hidden relative">
                {fotoProfil ? (
                  <img
                    src={fotoProfil}
                    alt={user.nama}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{user.nama ? user.nama.charAt(0).toUpperCase() : 'S'}</span>
                )}

                {/* Upload Overlay on Hover / Touch */}
                <button
                  type="button"
                  onClick={handleTriggerUpload}
                  className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center gap-1 cursor-pointer text-white backdrop-blur-xs"
                  title="Klik untuk Mengunggah Foto Profil Baru"
                >
                  <Camera className="w-6 h-6 text-white" />
                  <span className="text-[10px] font-extrabold uppercase tracking-tight">
                    {fotoProfil ? 'Ubah Foto' : 'Upload'}
                  </span>
                </button>
              </div>

              {/* Quick Action Badge (Camera Button) */}
              <button
                type="button"
                onClick={handleTriggerUpload}
                className="absolute -bottom-1 -right-1 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl shadow-md border-2 border-white transition-all cursor-pointer"
                title="Unggah Foto Profil"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold text-blue-100">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>Akun Siswa Terverifikasi</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{user.nama}</h1>

              <div className="flex items-center gap-3 text-xs text-blue-100 font-medium flex-wrap pt-0.5">
                <span className="flex items-center gap-1 font-mono font-bold bg-white/15 px-2.5 py-1 rounded-xl">
                  <IdCard className="w-3.5 h-3.5" />
                  <span>NIS: {user.nis_nip}</span>
                </span>

                <span className="flex items-center gap-1 bg-white/15 px-2.5 py-1 rounded-xl font-bold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Kelas {user.kelas || 'XII IPA 1'}</span>
                </span>
              </div>

              {/* Photo Controls */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleTriggerUpload}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl backdrop-blur-md transition-all cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload Foto Profil</span>
                </button>

                {fotoProfil && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 bg-rose-500/30 hover:bg-rose-500/50 text-rose-100 rounded-xl transition-all cursor-pointer"
                    title="Hapus Foto Profil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 text-xs text-right hidden lg:block">
            <span className="text-blue-200 block text-[10px] font-bold uppercase tracking-wider">
              Status Keaktifan
            </span>
            <span className="text-emerald-300 font-extrabold flex items-center justify-end gap-1 mt-0.5">
              <CheckCircle2 className="w-4 h-4" /> Aktif / Terdaftar
            </span>
          </div>
        </div>
      </div>

      {profileMsg && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 shadow-2xs ${
            profileMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {profileMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{profileMsg.text}</span>
          </div>
          <button
            onClick={() => setProfileMsg(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Grid: Info Detail & Change Password */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Informasi Profil Lengkap & Editable Fields */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Biodata Akun Siswa (Editable) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Biodata & Identitas Akun</h3>
                  <p className="text-xs text-slate-500">
                    Informasi resmi pendaftaran peserta ujian pada sistem CBT
                  </p>
                </div>
              </div>

              {!isEditingBio ? (
                <button
                  type="button"
                  onClick={() => setIsEditingBio(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-extrabold transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profil</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingBio(false);
                      setNama(user.nama || '');
                      setEmail(user.email || '');
                      setKelas(user.kelas || '');
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Batal</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => saveProfileData()}
                    disabled={isSavingProfile}
                    className="flex items-center gap-1 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingProfile ? 'Simpan...' : 'Simpan'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* NIS / NIP (Read-only ID) */}
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Nomor Induk Siswa (NIS)
                </span>
                <span className="text-sm font-extrabold text-slate-900 font-mono mt-1 block">
                  {user.nis_nip}
                </span>
              </div>

              {/* Nama Lengkap (Editable) */}
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Nama Lengkap
                </span>
                {isEditingBio ? (
                  <input
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-extrabold text-slate-900"
                    placeholder="Masukkan nama lengkap"
                  />
                ) : (
                  <span className="text-sm font-extrabold text-slate-900 block">
                    {user.nama}
                  </span>
                )}
              </div>

              {/* Kelas & Jurusan (Editable) */}
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Kelas & Jurusan
                </span>
                {isEditingBio ? (
                  <input
                    type="text"
                    value={kelas}
                    onChange={(e) => setKelas(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-extrabold text-blue-600"
                    placeholder="Contoh: XII IPA 1"
                  />
                ) : (
                  <span className="text-sm font-extrabold text-blue-600 block">
                    {user.kelas || 'XII IPA 1'}
                  </span>
                )}
              </div>

              {/* Peran / Hak Akses */}
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Peran Sistem
                </span>
                <span className="text-sm font-extrabold text-indigo-600 mt-1 block capitalize">
                  Peserta Ujian ({user.role})
                </span>
              </div>

              {/* Email (Editable) */}
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Alamat Email
                </span>
                {isEditingBio ? (
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                    placeholder="nama@email.com"
                  />
                ) : (
                  <span className="text-sm font-bold text-slate-800 block truncate">
                    {user.email || `${user.nis_nip}@siswa.sekolah.id`}
                  </span>
                )}
              </div>

              {/* Tanggal Terdaftar */}
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Terdaftar Sejak
                </span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">
                  {user.created_at ? formatIndoDate(user.created_at) : 'Agustus 2026'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Informasi Lembaga & Sekolah */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl">
                <School className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Informasi Sekolah / Instansi</h3>
                <p className="text-xs text-slate-500">
                  Data server portal CBT & Learning Management System
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <Building className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-slate-900 block">SMA Negeri Smart CBT</span>
                  <span className="text-slate-500 text-[11px]">Sistem Evaluasi Komputer Terintegrasi</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-slate-900 block">Sistem Ujian Terkunci</span>
                  <span className="text-slate-500 text-[11px]">Proctoring & Validasi Token Aktif</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Keamanan & Ubah Password */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-2xl">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Pengaturan Sandi</h3>
                <p className="text-xs text-slate-500">Ubah kata sandi akun siswa Anda</p>
              </div>
            </div>

            {passMsg && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-semibold flex items-start gap-2.5 ${
                  passMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {passMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{passMsg.text}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              {/* Current Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 block">
                  Password Lama / Saat Ini
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    placeholder="Masukkan password lama"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 block">
                  Password Baru
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    placeholder="Minimal 6 karakter"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 block">
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  placeholder="Ulangi password baru"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingPass}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-blue-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSubmittingPass ? 'Simpan Password...' : 'Simpan Perubahan Password'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
