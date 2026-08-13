import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User } from '../../types';
import {
  ShieldCheck,
  Shield,
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Phone,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Sparkles,
  Lock,
  RefreshCw,
  SlidersHorizontal,
  UserCheck,
  UserX,
  Crown,
  BookOpen,
  FolderKanban,
  School,
  GraduationCap,
  FileSpreadsheet,
  BarChart3,
  ShoppingBag,
  Database,
  ArrowRight,
  Info,
} from 'lucide-react';

interface AdminStats {
  total: number;
  total_master_admin: number;
  total_staff_admin: number;
  total_aktif: number;
  total_pending: number;
}

const AVAILABLE_PERMISSIONS = [
  { id: 'kelola_admin', label: 'Kelola Data Admin (Master CRUD)', icon: ShieldCheck, desc: 'Tambah, ubah, dan hapus akun administrator' },
  { id: 'kelola_ujian', label: 'Master Ujian & Bank Soal', icon: FileSpreadsheet, desc: 'Buat ujian, upload PDF Drive, edit kunci jawaban & token' },
  { id: 'kelola_guru', label: 'Kelola Data Guru & Wali Kelas', icon: GraduationCap, desc: 'Atur akun pendidik, mapel ajar, dan kelas binaan' },
  { id: 'kelola_siswa', label: 'Kelola Data Siswa & Aktivasi', icon: Users, desc: 'Verifikasi akun siswa baru dan status akses' },
  { id: 'kelola_kelas', label: 'Kelola Master Kelas', icon: School, desc: 'Atur tingkatan kelas untuk filter ujian & siswa' },
  { id: 'kelola_materi', label: 'Pengelola Materi Pembelajaran', icon: BookOpen, desc: 'Upload PDF, video, dan link materi pelajaran' },
  { id: 'laporan_nilai', label: 'Laporan & Hasil Ujian', icon: BarChart3, desc: 'Koreksi esai, rekap skor, dan eksekusi cetak' },
  { id: 'marketplace', label: 'Marketplace Toko Sekolah', icon: ShoppingBag, desc: 'Kelola produk, pesanan, dan katalog toko' },
  { id: 'pengaturan_sistem', label: 'Pengaturan Sistem & Database', icon: Database, desc: 'Sinkronisasi data, backup, dan skema database' },
];

const JABATAN_PRESETS = [
  'Kepala Sekolah / Master Administrator',
  'Wakil Kepala Kurikulum & Evaluasi',
  'Admin IT & Server CBT',
  'Koordinator Tim Penulis Soal',
  'Operator CBT & Rekap Nilai',
  'Staf Administrasi & Kesiswaan',
];

export const KelolaAdmin: React.FC = () => {
  const { user: currentUser, login } = useAuth();

  const [admins, setAdmins] = useState<User[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    total: 0,
    total_master_admin: 0,
    total_staff_admin: 0,
    total_aktif: 0,
    total_pending: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<'semua' | 'master' | 'staff'>('semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'aktif' | 'pending'>('semua');

  // Modal States
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<User | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewingAdmin, setViewingAdmin] = useState<User | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAdmin, setDeletingAdmin] = useState<User | null>(null);
  const [showResetPassModal, setShowResetPassModal] = useState(false);
  const [resettingAdmin, setResettingAdmin] = useState<User | null>(null);
  
  // Dedicated Modal: Pengaturan Hak Akses Modul (Wewenang Khusus Master Admin)
  const [showHakAksesModal, setShowHakAksesModal] = useState(false);
  const [targetAdminHakAkses, setTargetAdminHakAkses] = useState<User | null>(null);
  const [modalSelectedHakAkses, setModalSelectedHakAkses] = useState<string[]>([]);
  const [savingHakAkses, setSavingHakAkses] = useState(false);

  // Form Fields
  const [formNip, setFormNip] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formShowPass, setFormShowPass] = useState(false);
  const [formIsMaster, setFormIsMaster] = useState(false);
  const [formJabatan, setFormJabatan] = useState('');
  const [formCustomJabatan, setFormCustomJabatan] = useState('');
  const [formHakAkses, setFormHakAkses] = useState<string[]>([]);
  const [formStatus, setFormStatus] = useState<'aktif' | 'pending'>('aktif');
  const [formTags, setFormTags] = useState('');

  // Quick reset pass state
  const [newQuickPass, setNewQuickPass] = useState('admin123');

  // Toast / Messages
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isCurrentMasterAdmin = Boolean(
    currentUser?.is_master_admin ||
    currentUser?.tags?.some((t) => t.toLowerCase().includes('master')) ||
    currentUser?.email?.includes('mulyadi') ||
    currentUser?.nis_nip === '198501012010011001'
  );

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.set('search', searchTerm);
      if (levelFilter !== 'semua') params.set('level', levelFilter);
      if (statusFilter !== 'semua') params.set('status', statusFilter);

      const res = await fetch(`/api/admin/users?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAdmins(data.admins || []);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error('Gagal mengambil data admin:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, [searchTerm, levelFilter, statusFilter]);

  // Open Create Modal
  const handleOpenAdd = () => {
    setEditingAdmin(null);
    setFormNip('');
    setFormNama('');
    setFormEmail('');
    setFormPhone('');
    setFormPassword('admin123');
    setFormShowPass(false);
    setFormIsMaster(false);
    setFormJabatan(JABATAN_PRESETS[2]); // Default IT & Server CBT
    setFormCustomJabatan('');
    setFormHakAkses(['kelola_ujian', 'kelola_guru', 'kelola_siswa', 'kelola_materi', 'laporan_nilai']);
    setFormStatus('aktif');
    setFormTags('Staff Admin, Operator CBT');
    setErrorMsg('');
    setShowFormModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (admin: User) => {
    setEditingAdmin(admin);
    setFormNip(admin.nis_nip || '');
    setFormNama(admin.nama || '');
    setFormEmail(admin.email || '');
    setFormPhone(admin.nomor_telepon || '');
    setFormPassword(''); // blank means keep current
    setFormShowPass(false);
    setFormIsMaster(Boolean(admin.is_master_admin));

    const isPreset = JABATAN_PRESETS.includes(admin.jabatan_admin || '');
    if (isPreset) {
      setFormJabatan(admin.jabatan_admin || JABATAN_PRESETS[0]);
      setFormCustomJabatan('');
    } else {
      setFormJabatan('custom');
      setFormCustomJabatan(admin.jabatan_admin || '');
    }

    setFormHakAkses(admin.hak_akses_admin || (admin.is_master_admin ? AVAILABLE_PERMISSIONS.map((p) => p.id) : []));
    setFormStatus(admin.status_akses === 'pending' ? 'pending' : 'aktif');
    setFormTags(admin.tags ? admin.tags.join(', ') : '');
    setErrorMsg('');
    setShowFormModal(true);
  };

  // Open Detail Modal
  const handleOpenDetail = (admin: User) => {
    setViewingAdmin(admin);
    setShowDetailModal(true);
  };

  // Open Delete Modal
  const handleOpenDelete = (admin: User) => {
    setDeletingAdmin(admin);
    setShowDeleteModal(true);
  };

  // Open Reset Pass Modal
  const handleOpenResetPass = (admin: User) => {
    setResettingAdmin(admin);
    setNewQuickPass('admin123');
    setShowResetPassModal(true);
  };

  // Open Dedicated Hak Akses Modal (Hanya Master Admin)
  const handleOpenHakAksesModal = (admin: User) => {
    if (!isCurrentMasterAdmin) {
      setErrorMsg('Akses Ditolak! Hanya Master Administrator yang berwenang untuk mengatur atau mengubah hak akses modul aplikasi.');
      return;
    }
    setTargetAdminHakAkses(admin);
    setModalSelectedHakAkses(
      admin.is_master_admin
        ? AVAILABLE_PERMISSIONS.map((p) => p.id)
        : (admin.hak_akses_admin && admin.hak_akses_admin.length > 0 ? admin.hak_akses_admin : ['kelola_ujian', 'kelola_materi', 'laporan_nilai'])
    );
    setShowHakAksesModal(true);
  };

  // Toggle single permission inside Hak Akses Modal
  const toggleModalHakAkses = (permId: string) => {
    if (modalSelectedHakAkses.includes(permId)) {
      setModalSelectedHakAkses(modalSelectedHakAkses.filter((id) => id !== permId));
    } else {
      setModalSelectedHakAkses([...modalSelectedHakAkses, permId]);
    }
  };

  // Apply Preset Permissions inside Hak Akses Modal
  const applyPresetHakAkses = (presetType: 'cbt_operator' | 'kesiswaan' | 'marketplace' | 'full_access') => {
    switch (presetType) {
      case 'cbt_operator':
        setModalSelectedHakAkses(['kelola_ujian', 'kelola_materi', 'laporan_nilai']);
        break;
      case 'kesiswaan':
        setModalSelectedHakAkses(['kelola_guru', 'kelola_siswa', 'kelola_kelas']);
        break;
      case 'marketplace':
        setModalSelectedHakAkses(['marketplace']);
        break;
      case 'full_access':
        setModalSelectedHakAkses(AVAILABLE_PERMISSIONS.map((p) => p.id));
        break;
    }
  };

  // Save Hak Akses directly via Dedicated Endpoint (Khusus Master Admin)
  const handleSaveHakAkses = async () => {
    if (!targetAdminHakAkses) return;
    if (!isCurrentMasterAdmin) {
      setErrorMsg('Akses Ditolak! Hanya Master Administrator yang berwenang mengubah hak akses modul.');
      return;
    }

    setSavingHakAkses(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/users/${targetAdminHakAkses.id}/hak-akses`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-is-master': 'true',
        },
        body: JSON.stringify({
          hak_akses_admin: modalSelectedHakAkses,
          is_requester_master: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan hak akses modul');
      }

      setSuccessMsg(data.message || 'Hak akses modul aplikasi berhasil diperbarui oleh Master Administrator!');
      setShowHakAksesModal(false);
      setTargetAdminHakAkses(null);
      await fetchAdmins();
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat menyimpan hak akses');
    } finally {
      setSavingHakAkses(false);
    }
  };

  // Toggle Hak Akses checkbox in Form Modal
  const toggleHakAkses = (permId: string) => {
    if (!isCurrentMasterAdmin) return;
    if (formHakAkses.includes(permId)) {
      setFormHakAkses(formHakAkses.filter((id) => id !== permId));
    } else {
      setFormHakAkses([...formHakAkses, permId]);
    }
  };

  // Toggle Master Admin in Form
  const handleToggleFormMaster = (checked: boolean) => {
    if (!isCurrentMasterAdmin) return;
    setFormIsMaster(checked);
    if (checked) {
      // Auto select all permissions for master admin
      setFormHakAkses(AVAILABLE_PERMISSIONS.map((p) => p.id));
      if (formJabatan === JABATAN_PRESETS[2] || !formJabatan) {
        setFormJabatan(JABATAN_PRESETS[0]);
      }
    }
  };

  // Generate Random Secure Password
  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormPassword(result);
    setFormShowPass(true);
  };

  // Handle Form Submit (Create or Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNip.trim()) {
      setErrorMsg('NIP / Username Admin wajib diisi');
      return;
    }
    if (!formNama.trim()) {
      setErrorMsg('Nama Lengkap Admin wajib diisi');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    const resolvedJabatan = formJabatan === 'custom' ? formCustomJabatan.trim() : formJabatan;
    const parsedTags = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    // If current user is not master admin, keep existing admin permissions unchanged
    const targetHakAkses = isCurrentMasterAdmin
      ? (formIsMaster ? AVAILABLE_PERMISSIONS.map((p) => p.id) : formHakAkses)
      : (editingAdmin?.hak_akses_admin || ['kelola_ujian', 'kelola_guru', 'kelola_siswa', 'kelola_materi', 'laporan_nilai']);

    const targetIsMaster = isCurrentMasterAdmin
      ? formIsMaster
      : (editingAdmin?.is_master_admin || false);

    const payload = {
      nis_nip: formNip.trim(),
      nama: formNama.trim(),
      email: formEmail.trim() || undefined,
      nomor_telepon: formPhone.trim() || undefined,
      password: formPassword.trim() || undefined,
      is_master_admin: targetIsMaster,
      jabatan_admin: resolvedJabatan || (targetIsMaster ? 'Master Administrator' : 'Staff Admin CBT'),
      hak_akses_admin: targetHakAkses,
      status_akses: formStatus,
      tags: parsedTags,
      is_requester_master: isCurrentMasterAdmin,
    };

    try {
      let res: Response;
      const headers = {
        'Content-Type': 'application/json',
        'x-user-is-master': isCurrentMasterAdmin ? 'true' : 'false',
      };

      if (editingAdmin) {
        res = await fetch(`/api/admin/users/${editingAdmin.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/admin/users', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan data admin');
      }

      setSuccessMsg(data.message || 'Data admin berhasil disimpan!');
      setShowFormModal(false);
      await fetchAdmins();
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete Admin
  const handleDeleteAdmin = async () => {
    if (!deletingAdmin) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch(`/api/admin/users/${deletingAdmin.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menghapus data admin');
      }

      setSuccessMsg(data.message || `Admin "${deletingAdmin.nama}" berhasil dihapus.`);
      setShowDeleteModal(false);
      setDeletingAdmin(null);
      await fetchAdmins();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menghapus');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Quick Status Toggle
  const handleToggleStatus = async (admin: User) => {
    try {
      const targetStatus = admin.status_akses === 'pending' ? 'aktif' : 'pending';
      const res = await fetch(`/api/admin/users/${admin.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_akses: targetStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Gagal mengubah status');
        return;
      }
      setSuccessMsg(data.message);
      await fetchAdmins();
    } catch (err: any) {
      alert(err.message || 'Gagal mengubah status');
    }
  };

  // Handle Reset Password Quick
  const handleResetPassword = async () => {
    if (!resettingAdmin) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${resettingAdmin.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_password: newQuickPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal mereset password');
      }
      setSuccessMsg(data.message || 'Password berhasil direset');
      setShowResetPassModal(false);
      setResettingAdmin(null);
      await fetchAdmins();
    } catch (err: any) {
      alert(err.message || 'Gagal mereset password');
    } finally {
      setSubmitting(false);
    }
  };

  // Copy Credential helper
  const handleCopyCredentials = (admin: User) => {
    const text = `Kredensial Login Admin CBT:\nNama: ${admin.nama}\nNIP/Username: ${admin.nis_nip}\nEmail: ${admin.email || '-'}\nPassword: ${admin.password || 'admin123'}\nPeran: ${admin.is_master_admin ? 'Master Admin' : 'Staff Admin'}`;
    navigator.clipboard.writeText(text);
    setCopiedId(admin.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Instant Impersonation / Account Switch
  const handleSimulateAdmin = (targetAdmin: User) => {
    login(targetAdmin);
    setSuccessMsg(`Beralih login sebagai: ${targetAdmin.nama} (${targetAdmin.is_master_admin ? 'Master Admin' : 'Staff Admin'})`);
  };

  // Switch to Default Master Admin
  const handleSwitchToMasterAdmin = () => {
    const master = admins.find((a) => a.is_master_admin) || {
      id: 'u-admin-1',
      nis_nip: '198501012010011001',
      nama: 'Drs. H. Mulyadi, M.Pd.',
      role: 'admin',
      is_master_admin: true,
      email: 'mulyadi.admin@sekolah.sch.id',
      created_at: new Date().toISOString(),
    };
    login(master as User);
    setSuccessMsg('Beralih login sebagai Master Administrator (Drs. H. Mulyadi, M.Pd.) — Memiliki wewenang penuh mengatur hak akses modul.');
  };

  // Switch to Staff Admin (to test locked hak akses view)
  const handleSwitchToStaffAdmin = () => {
    const staff = admins.find((a) => !a.is_master_admin) || {
      id: 'u-admin-2',
      nis_nip: '199003152015021002',
      nama: 'Rizky Pratama, S.Kom.',
      role: 'admin',
      is_master_admin: false,
      email: 'rizky.it@sekolah.sch.id',
      jabatan_admin: 'Admin IT & Server CBT',
      hak_akses_admin: ['kelola_ujian', 'kelola_siswa', 'kelola_guru', 'kelola_materi', 'laporan_nilai'],
      created_at: new Date().toISOString(),
    };
    login(staff as User);
    setSuccessMsg('Beralih login sebagai Staff Admin (Rizky Pratama). Fitur pengaturan hak akses modul aplikasi sekarang terkunci.');
  };

  return (
    <div className="space-y-6">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            className="p-1 text-emerald-700 hover:text-emerald-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="p-1 text-rose-700 hover:text-rose-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner & Master Admin Role Info */}
      <div className="bg-linear-to-r from-slate-900 via-indigo-950 to-blue-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-80 h-80 bg-blue-500/15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-blue-200 border border-white/10">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Manajemen Akun Administrator & Pengaturan Hak Akses Modul</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white flex flex-wrap items-center gap-2.5">
              <span>Data Admin</span>
              {isCurrentMasterAdmin ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-black shadow-xs">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  Master Admin (Wewenang Penuh Hak Akses Modul)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-bold">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  Staff Admin (Hak Akses Modul Terkunci)
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              {isCurrentMasterAdmin ? (
                <span>
                  Anda masuk sebagai <strong>Master Administrator</strong>. Anda memiliki hak eksklusif untuk menambah/mengedit admin, serta <strong>mengatur hak akses modul aplikasi</strong> untuk seluruh pengguna admin.
                </span>
              ) : (
                <span>
                  Anda masuk sebagai <strong>Staff Administrator</strong>. Pengaturan hak akses modul aplikasi dan perubahan tingkat Master Admin dikunci khusus untuk <strong>Master Administrator</strong>.
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isCurrentMasterAdmin ? (
              <button
                type="button"
                onClick={handleSwitchToStaffAdmin}
                className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-slate-200 rounded-2xl text-xs font-bold transition-all border border-white/15 cursor-pointer flex items-center gap-2"
                title="Uji tampilan sebagai Staff Admin (untuk memverifikasi penguncian hak akses modul)"
              >
                <Shield className="w-4 h-4 text-slate-300" />
                <span>Uji Tampilan Staff Admin</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSwitchToMasterAdmin}
                className="px-3.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-amber-950 rounded-2xl text-xs font-black transition-all shadow-md cursor-pointer flex items-center gap-2 animate-pulse"
                title="Beralih ke akun Master Admin untuk membuka wewenang penuh pengaturan hak akses modul"
              >
                <Crown className="w-4 h-4 text-amber-900" />
                <span>Beralih ke Master Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={fetchAdmins}
              disabled={loading}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-2xl transition-colors cursor-pointer border border-white/10 disabled:opacity-50"
              title="Segarkan Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-xs font-bold transition-all shadow-md shadow-blue-600/30 cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Admin Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Administrator</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{loading ? '...' : stats.total}</div>
            <div className="text-[11px] text-slate-500 mt-1 font-medium">Pengelola Sistem Terdaftar</div>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-amber-700">Master Administrator</div>
            <div className="text-2xl font-black text-amber-900 mt-1">{loading ? '...' : stats.total_master_admin}</div>
            <div className="text-[11px] text-amber-600 mt-1 font-semibold flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" />
              <span>Hak Akses CRUD Penuh</span>
            </div>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <Crown className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Staff & Operator CBT</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{loading ? '...' : stats.total_staff_admin}</div>
            <div className="text-[11px] text-indigo-600 mt-1 font-medium">Pengelola Operasional</div>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Shield className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Status Akses Aktif</div>
            <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-1.5">
              <span className="text-emerald-600">{loading ? '...' : stats.total_aktif}</span>
              {stats.total_pending > 0 && (
                <span className="text-xs font-bold text-rose-500">({stats.total_pending} Nonaktif)</span>
              )}
            </div>
            <div className="text-[11px] text-emerald-600 mt-1 font-medium">Dapat Login ke Sistem</div>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama, NIP, email, jabatan..."
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Level Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setLevelFilter('semua')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                levelFilter === 'semua' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Level
            </button>
            <button
              type="button"
              onClick={() => setLevelFilter('master')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                levelFilter === 'master' ? 'bg-white text-amber-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Crown className="w-3 h-3 text-amber-500" />
              <span>Master Admin</span>
            </button>
            <button
              type="button"
              onClick={() => setLevelFilter('staff')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                levelFilter === 'staff' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Staff Admin
            </button>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setStatusFilter('semua')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'semua' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Status
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('aktif')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'aktif' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Aktif
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'pending' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Nonaktif
            </button>
          </div>
        </div>
      </div>

      {/* Admin Users Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-600" />
            <p className="text-xs font-bold">Memuat data administrator...</p>
          </div>
        ) : admins.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-700">Tidak ada data admin yang cocok</p>
            <p className="text-xs text-slate-400">Silakan ubah kata kunci pencarian atau filter yang dipilih.</p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Admin Baru</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">Administrator</th>
                  <th className="py-3.5 px-4">Tingkat & Jabatan</th>
                  <th className="py-3.5 px-4">Hak Akses Modul</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi & Kredensial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admins.map((admin) => {
                  const isMaster = Boolean(admin.is_master_admin);
                  const isCurrent = currentUser?.id === admin.id;
                  const isAktif = (admin.status_akses || 'aktif') === 'aktif';
                  const hakAksesCount = admin.hak_akses_admin?.length || 0;

                  return (
                    <tr
                      key={admin.id}
                      className={`hover:bg-slate-50/60 transition-colors ${
                        isCurrent ? 'bg-blue-50/30' : ''
                      }`}
                    >
                      {/* Admin Info */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 shadow-xs relative ${
                              isMaster
                                ? 'bg-linear-to-br from-amber-400 to-amber-600 text-white shadow-amber-500/20'
                                : 'bg-linear-to-br from-blue-500 to-indigo-600 text-white shadow-blue-500/20'
                            }`}
                          >
                            {admin.nama.charAt(0).toUpperCase()}
                            {isMaster && (
                              <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center text-[9px] shadow-xs">
                                👑
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-slate-900 text-xs truncate">
                                {admin.nama}
                              </span>
                              {isCurrent && (
                                <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.2 rounded-md">
                                  Anda
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono flex items-center gap-2 mt-0.5">
                              <span>NIP: {admin.nis_nip}</span>
                              {admin.nomor_telepon && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="text-slate-500">{admin.nomor_telepon}</span>
                                </>
                              )}
                            </div>
                            {admin.email && (
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                {admin.email}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Tingkat & Jabatan */}
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            {isMaster ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-black shadow-2xs">
                                <Crown className="w-3 h-3 text-amber-600" />
                                Master Administrator
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold">
                                <Shield className="w-3 h-3 text-slate-500" />
                                Staff Administrator
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-slate-700">
                            {admin.jabatan_admin || (isMaster ? 'Kepala Sekolah / Penanggung Jawab' : 'Operator CBT')}
                          </p>
                          {admin.tags && admin.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {admin.tags.slice(0, 2).map((t, idx) => (
                                <span
                                  key={idx}
                                  className="text-[9px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Hak Akses Modul */}
                      <td className="py-4 px-4">
                        {isMaster ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-lg">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Akses Penuh (Semua 9 Modul)
                            </span>
                            <p className="text-[10px] text-slate-400">Admin, Ujian, Guru, Siswa, Kelas, Materi, Nilai, Toko, Sistem</p>
                          </div>
                        ) : hakAksesCount > 0 ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 rounded-lg">
                                {hakAksesCount} Modul Diizinkan
                              </span>
                              {isCurrentMasterAdmin ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenHakAksesModal(admin)}
                                  className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                                  title="Buka dialog pengaturan hak akses modul"
                                >
                                  <SlidersHorizontal className="w-3 h-3" />
                                  <span>Ubah</span>
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-400 flex items-center gap-0.5" title="Hanya Master Admin yang dapat mengubah wewenang ini">
                                  <Lock className="w-2.5 h-2.5 text-slate-400" />
                                  <span>Terkunci</span>
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {admin.hak_akses_admin?.slice(0, 3).map((h) => {
                                const matched = AVAILABLE_PERMISSIONS.find((p) => p.id === h);
                                return (
                                  <span
                                    key={h}
                                    className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md truncate max-w-[120px]"
                                  >
                                    {matched ? matched.label.split('(')[0] : h}
                                  </span>
                                );
                              })}
                              {hakAksesCount > 3 && (
                                <span className="text-[9px] bg-slate-100 text-slate-500 px-1 py-0.5 rounded-md">
                                  +{hakAksesCount - 3} lainnya
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="text-[10px] text-slate-400 italic">Belum Ada Modul Khusus</span>
                            {isCurrentMasterAdmin && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => handleOpenHakAksesModal(admin)}
                                  className="text-[10px] text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer flex items-center gap-1"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Beri Akses Modul</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(admin)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-all cursor-pointer shadow-2xs ${
                            isAktif
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                          }`}
                          title="Klik untuk mengubah status akses"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isAktif ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          <span>{isAktif ? 'Aktif' : 'Nonaktif'}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Dedicated Hak Akses Modul Button (Khusus Master Admin) */}
                          <button
                            type="button"
                            onClick={() => {
                              if (isCurrentMasterAdmin) {
                                handleOpenHakAksesModal(admin);
                              } else {
                                setErrorMsg('Akses Ditolak! Hanya Master Administrator yang memiliki wewenang untuk mengatur hak akses modul aplikasi.');
                              }
                            }}
                            className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                              isCurrentMasterAdmin
                                ? 'text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50'
                                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 opacity-60'
                            }`}
                            title={
                              isCurrentMasterAdmin
                                ? 'Atur Hak Akses Modul Aplikasi (Wewenang Khusus Master Admin)'
                                : 'Pengaturan Hak Akses Modul Terkunci (Khusus Master Admin)'
                            }
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>

                          {/* Salin Kredensial */}
                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(admin)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                            title="Salin Data Login (NIP & Password)"
                          >
                            {copiedId === admin.id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          {/* Quick Switch / Impersonate */}
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => handleSimulateAdmin(admin)}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-colors cursor-pointer"
                              title="Beralih / Login sebagai admin ini"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                          )}

                          {/* Reset Password Quick */}
                          <button
                            type="button"
                            onClick={() => handleOpenResetPass(admin)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer"
                            title="Reset Kata Sandi"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          {/* Detail Profile */}
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(admin)}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                            title="Lihat Detail Profil & Hak Akses"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit (Update) */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(admin)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                            title="Edit Data Admin"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(admin)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                            title="Hapus Akun Admin"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: Tambah / Edit Admin */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 bg-linear-to-r from-slate-900 to-indigo-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center font-bold">
                  {editingAdmin ? <Edit2 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">
                    {editingAdmin ? 'Edit Data Administrator' : 'Tambah Administrator Baru'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {editingAdmin
                      ? `Perbarui profil, hak akses modul, dan peran ${editingAdmin.nama}`
                      : 'Buat akun pengelola CBT dan tentukan wewenang hak akses modul'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmitForm} className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin">
              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Master Admin Switch Banner */}
              <div className={`p-4 rounded-2xl border transition-all ${
                formIsMaster ? 'bg-amber-50/80 border-amber-200 text-amber-950' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Crown className={`w-4 h-4 ${formIsMaster ? 'text-amber-600' : 'text-slate-400'}`} />
                      <span className="text-xs font-black">
                        {formIsMaster ? 'Tingkat: Master Administrator (Akses Penuh CRUD)' : 'Jadikan Sebagai Master Administrator'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {isCurrentMasterAdmin ? (
                        'Master Administrator memiliki kewenangan penuh untuk mengelola semua data admin, mengatur hak akses modul aplikasi, dan mengakses seluruh modul sistem CBT.'
                      ) : (
                        <span className="text-amber-700 font-medium">
                          Khusus Master Admin: Pengubahan tingkatan ke Master Administrator hanya dapat dilakukan oleh Master Admin.
                        </span>
                      )}
                    </p>
                  </div>

                  <label className={`relative inline-flex items-center shrink-0 mt-1 ${isCurrentMasterAdmin ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
                    <input
                      type="checkbox"
                      disabled={!isCurrentMasterAdmin}
                      checked={formIsMaster}
                      onChange={(e) => handleToggleFormMaster(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>
              </div>

              {/* Row 1: NIP & Nama */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    NIP / Username Admin <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formNip}
                    onChange={(e) => setFormNip(e.target.value)}
                    placeholder="Contoh: 198501012010011001 atau admin_it"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    placeholder="Contoh: Drs. H. Mulyadi, M.Pd."
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Row 2: Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Administrator
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="nama.admin@sekolah.sch.id"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Kosongkan untuk membuat email otomatis.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Row 3: Jabatan & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Jabatan / Posisi Admin
                  </label>
                  <select
                    value={formJabatan}
                    onChange={(e) => setFormJabatan(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    {JABATAN_PRESETS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                    <option value="custom">-- Tulis Jabatan Lainnya --</option>
                  </select>

                  {formJabatan === 'custom' && (
                    <input
                      type="text"
                      required
                      value={formCustomJabatan}
                      onChange={(e) => setFormCustomJabatan(e.target.value)}
                      placeholder="Masukkan nama jabatan..."
                      className="w-full mt-2 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Status Akses Akun
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormStatus('aktif')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                        formStatus === 'aktif'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Aktif</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormStatus('pending')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                        formStatus === 'pending'
                          ? 'bg-rose-50 border-rose-300 text-rose-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <UserX className="w-3.5 h-3.5 text-rose-600" />
                      <span>Nonaktif</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Row 4: Password Field */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                    <span>{editingAdmin ? 'Ubah Kata Sandi (Opsional)' : 'Kata Sandi Awal'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>Acak Password</span>
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={formShowPass ? 'text' : 'password'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder={editingAdmin ? 'Kosongkan jika tidak ingin mengubah password' : 'Min. 6 karakter (default: admin123)'}
                    className="w-full pl-3.5 pr-10 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setFormShowPass(!formShowPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {formShowPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Row 5: Matrix Hak Akses Modul (Hanya Master Admin yang dapat mengatur) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Hak Akses Modul Aplikasi ({formHakAkses.length} dipilih)</span>
                  </label>
                  {isCurrentMasterAdmin && !formIsMaster && (
                    <div className="flex items-center gap-2 text-[11px] font-bold text-blue-600">
                      <button
                        type="button"
                        onClick={() => setFormHakAkses(AVAILABLE_PERMISSIONS.map((p) => p.id))}
                        className="hover:underline cursor-pointer"
                      >
                        Pilih Semua
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => setFormHakAkses([])}
                        className="hover:underline text-slate-500 cursor-pointer"
                      >
                        Hapus Semua
                      </button>
                    </div>
                  )}
                </div>

                {!isCurrentMasterAdmin && (
                  <div className="p-3 bg-amber-50/90 border border-amber-200 rounded-2xl text-amber-900 text-xs flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>Wewenang Khusus Master Admin:</strong> Pengaturan dan perubahan hak akses modul aplikasi hanya dapat dilakukan oleh akun berstatus Master Administrator.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {AVAILABLE_PERMISSIONS.map((perm) => {
                    const Icon = perm.icon;
                    const isChecked = formIsMaster || formHakAkses.includes(perm.id);

                    return (
                      <div
                        key={perm.id}
                        onClick={() => {
                          if (isCurrentMasterAdmin && !formIsMaster) toggleHakAkses(perm.id);
                        }}
                        className={`p-3 rounded-2xl border transition-all flex items-start gap-2.5 ${
                          formIsMaster
                            ? 'bg-amber-50/50 border-amber-200 cursor-default'
                            : !isCurrentMasterAdmin
                            ? 'bg-slate-100/70 border-slate-200/80 cursor-not-allowed opacity-75'
                            : isChecked
                            ? 'bg-blue-50/60 border-blue-200 cursor-pointer hover:bg-blue-50'
                            : 'bg-slate-50 border-slate-200 cursor-pointer hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={formIsMaster || !isCurrentMasterAdmin}
                          checked={isChecked}
                          onChange={() => {}}
                          className="mt-0.5 rounded-sm text-blue-600 focus:ring-0 cursor-pointer disabled:cursor-not-allowed"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <Icon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate">{perm.label}</span>
                            {!isCurrentMasterAdmin && (
                              <Lock className="w-2.5 h-2.5 text-slate-400 ml-auto" />
                            )}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">{perm.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Row 6: Tags / Label */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Label / Tags Tambahan (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="Contoh: Staff IT, Operator CBT, Tim Penulis Soal"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{editingAdmin ? 'Simpan Perubahan' : 'Simpan Admin Baru'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Detail Administrator */}
      {showDetailModal && viewingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 bg-linear-to-r from-slate-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shadow-md ${
                    viewingAdmin.is_master_admin
                      ? 'bg-amber-400 text-amber-950'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {viewingAdmin.nama.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black tracking-tight">{viewingAdmin.nama}</h3>
                    {viewingAdmin.is_master_admin && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black border border-amber-400/40">
                        Master Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">{viewingAdmin.jabatan_admin || 'Administrator CBT'}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    NIP / Username
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-900 mt-0.5 block">
                    {viewingAdmin.nis_nip}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    Status Akun
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-extrabold mt-0.5 ${
                      viewingAdmin.status_akses === 'pending' ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        viewingAdmin.status_akses === 'pending' ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                    />
                    {viewingAdmin.status_akses === 'pending' ? 'Nonaktif' : 'Aktif'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="font-semibold">Email:</span>
                  <span className="font-mono text-slate-600">{viewingAdmin.email || '-'}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold">Telepon:</span>
                  <span className="font-mono text-slate-600">{viewingAdmin.nomor_telepon || '-'}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-semibold">Kata Sandi:</span>
                  <span className="font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-bold">
                    {viewingAdmin.password || 'admin123'}
                  </span>
                </div>
              </div>

              {/* Wewenang & Hak Akses Modul */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="text-xs font-bold text-slate-900 block">Wewenang Modul Sistem</span>
                <div className="space-y-1.5">
                  {AVAILABLE_PERMISSIONS.map((perm) => {
                    const hasAccess = viewingAdmin.is_master_admin || (viewingAdmin.hak_akses_admin && viewingAdmin.hak_akses_admin.includes(perm.id));
                    const Icon = perm.icon;

                    return (
                      <div
                        key={perm.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs ${
                          hasAccess
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950 font-bold'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className={`w-3.5 h-3.5 ${hasAccess ? 'text-emerald-600' : 'text-slate-400'}`} />
                          <span>{perm.label}</span>
                        </div>
                        {hasAccess ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <span className="text-[10px] text-slate-400 font-medium">Terkunci</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCredentials(viewingAdmin)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Kredensial</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDetailModal(false)}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Hapus */}
      {showDeleteModal && deletingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-slate-900">Hapus Akun Administrator?</h3>
              <p className="text-xs text-slate-500">
                Tindakan ini tidak dapat dibatalkan. Akun <strong>{deletingAdmin.nama}</strong> ({deletingAdmin.nis_nip}) akan dihapus permanen dari sistem.
              </p>
            </div>

            {deletingAdmin.is_master_admin && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Peringatan: Akun ini berstatus <strong>Master Administrator</strong>. Pastikan minimal satu Master Admin lain tetap tersedia.</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteAdmin}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/30 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Ya, Hapus Akun</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Quick Reset Password */}
      {showResetPassModal && resettingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Reset Kata Sandi</h3>
                <p className="text-xs text-slate-500">Admin: <strong>{resettingAdmin.nama}</strong></p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Password Baru
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newQuickPass}
                    onChange={(e) => setNewQuickPass(e.target.value)}
                    placeholder="Min. 6 karakter"
                    className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const pass = 'cbt' + Math.floor(1000 + Math.random() * 9000);
                      setNewQuickPass(pass);
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Acak
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetPassModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting || newQuickPass.length < 6}
                onClick={handleResetPassword}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {submitting ? 'Menyimpan...' : 'Terapkan Password Baru'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Pengaturan Hak Akses Modul Aplikasi (Wewenang Khusus Master Administrator) */}
      {showHakAksesModal && targetAdminHakAkses && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center font-bold">
                  <Crown className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black tracking-tight">Pengaturan Hak Akses Modul Aplikasi</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black">
                      Otoritas Master Admin
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Tentukan modul apa saja yang dapat diakses oleh admin ini di dalam sistem CBT
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHakAksesModal(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin">
              {/* Target Admin Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-white shrink-0 ${
                    targetAdminHakAkses.is_master_admin ? 'bg-amber-500' : 'bg-blue-600'
                  }`}>
                    {targetAdminHakAkses.nama.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-black text-slate-900 truncate flex items-center gap-1.5">
                      <span>{targetAdminHakAkses.nama}</span>
                      {targetAdminHakAkses.is_master_admin && (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-md text-[10px] font-black">
                          Master Admin
                        </span>
                      )}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-mono">
                      NIP: {targetAdminHakAkses.nis_nip} • {targetAdminHakAkses.jabatan_admin || 'Staff Admin'}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] font-extrabold px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-xl">
                    {modalSelectedHakAkses.length} dari {AVAILABLE_PERMISSIONS.length} Modul Aktif
                  </span>
                </div>
              </div>

              {/* Master Admin Notice */}
              <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-950 text-xs flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold">Wewenang Eksklusif Master Administrator</p>
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Perubahan hak akses ini langsung berlaku pada menu navigasi, sidebar, dan hak akses data administrator terkait saat login ke sistem.
                  </p>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Pilihan Cepat (Preset Peran / Role):
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyPresetHakAkses('cbt_operator')}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                    <span>Operator Ujian & Materi</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPresetHakAkses('kesiswaan')}
                    className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5 text-purple-600" />
                    <span>Kesiswaan & Guru</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPresetHakAkses('marketplace')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Pengelola Toko</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPresetHakAkses('full_access')}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-600" />
                    <span>Beri Semua Akses</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalSelectedHakAkses([])}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 text-xs font-bold transition-all cursor-pointer"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              {/* Modul Matrix */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Daftar Hak Akses Modul Sistem ({modalSelectedHakAkses.length} dipilih)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {AVAILABLE_PERMISSIONS.map((perm) => {
                    const Icon = perm.icon;
                    const isSelected = modalSelectedHakAkses.includes(perm.id);

                    return (
                      <div
                        key={perm.id}
                        onClick={() => toggleModalHakAkses(perm.id)}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                          isSelected
                            ? 'bg-blue-50/80 border-blue-300 ring-2 ring-blue-500/10'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80'
                        }`}
                      >
                        <div className="mt-0.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded-sm text-blue-600 focus:ring-0 cursor-pointer"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                              <span>{perm.label}</span>
                            </p>
                            {isSelected && (
                              <span className="text-[10px] font-bold text-blue-700 bg-blue-100/80 px-1.5 py-0.5 rounded-md">
                                Diizinkan
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">{perm.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                <span>Disimpan atas nama <strong>Master Administrator</strong></span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowHakAksesModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-white transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={savingHakAkses}
                  onClick={handleSaveHakAkses}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {savingHakAkses ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Menyimpan Hak Akses...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Simpan Hak Akses Modul</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
