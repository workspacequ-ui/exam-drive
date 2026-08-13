import React, { useEffect, useState, useRef, useMemo } from 'react';
import { User, KategoriUjian, Ujian, Kelas, RiwayatPercobaan, StatusAkses } from '../../types';
import { RiwayatSiswaModal } from './RiwayatSiswaModal';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportSiswaToGoogleSheets } from '../../lib/googleSheetsService';
import { sendToGasWebhook } from '../../lib/googleAppsScriptService';
import {
  Plus,
  Search,
  UserCheck,
  UserX,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Mail,
  KeyRound,
  GraduationCap,
  Check,
  Copy,
  User as UserIcon,
  Users,
  Filter,
  Download,
  Upload,
  FileSpreadsheet,
  FileText,
  Cloud,
  Layers,
  CheckCircle2,
  Clock,
  Sparkles,
  History,
  Phone,
  MessageSquare,
  Tag,
  ShieldCheck,
  ShieldAlert,
  CheckSquare,
  Square,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';

interface ParsedImportSiswa {
  nis_nip: string;
  nama: string;
  kelas: string;
  email: string;
  nomor_telepon?: string;
  status_akses?: StatusAkses;
  tags?: string[];
  password?: string;
  isValid: boolean;
  errorReason?: string;
}

// Preset popular tags for quick selection
const SUGGESTED_TAGS = [
  'Reguler',
  'Registrasi Mandiri',
  'Pendaftar Baru',
  'KIP / Afirmasi',
  'Olimpiade',
  'Beasiswa Prestasi',
  'Tahfidz Al-Qur\'an',
  'Remedial',
  'Ketua Kelas',
  'Ekskul Robotik',
  'Ekskul Olahraga',
];

// Helper to generate consistent, harmonious badge styles for various student tags
export const getTagColor = (tag: string) => {
  const t = (tag || '').toLowerCase().trim();
  if (t.includes('unggulan') || t.includes('prestasi') || t.includes('bintang')) {
    return {
      bg: 'bg-purple-50',
      text: 'text-purple-700',
      border: 'border-purple-200/90',
      dot: 'bg-purple-500',
      icon: 'text-purple-500',
    };
  }
  if (t.includes('remedial') || t.includes('perbaikan') || t.includes('pantau')) {
    return {
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200/90',
      dot: 'bg-rose-500',
      icon: 'text-rose-500',
    };
  }
  if (t.includes('beasiswa') || t.includes('kip') || t.includes('afirmasi')) {
    return {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200/90',
      dot: 'bg-amber-500',
      icon: 'text-amber-500',
    };
  }
  if (t.includes('olimpiade') || t.includes('tahfidz') || t.includes('lomba') || t.includes('juara')) {
    return {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200/90',
      dot: 'bg-emerald-500',
      icon: 'text-emerald-500',
    };
  }
  if (t.includes('ipa') || t.includes('saintek') || t.includes('robotik')) {
    return {
      bg: 'bg-sky-50',
      text: 'text-sky-700',
      border: 'border-sky-200/90',
      dot: 'bg-sky-500',
      icon: 'text-sky-500',
    };
  }
  if (t.includes('ips') || t.includes('soshum') || t.includes('olahraga')) {
    return {
      bg: 'bg-teal-50',
      text: 'text-teal-700',
      border: 'border-teal-200/90',
      dot: 'bg-teal-500',
      icon: 'text-teal-500',
    };
  }
  if (t.includes('snbp') || t.includes('snbt') || t.includes('utbk') || t.includes('mandiri')) {
    return {
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      border: 'border-indigo-200/90',
      dot: 'bg-indigo-500',
      icon: 'text-indigo-500',
    };
  }
  if (t.includes('reguler') || t.includes('umum')) {
    return {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-200/80',
      dot: 'bg-slate-400',
      icon: 'text-slate-400',
    };
  }
  return {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200/80',
    dot: 'bg-blue-500',
    icon: 'text-blue-500',
  };
};

export const KelolaSiswa: React.FC = () => {
  const [siswaList, setSiswaList] = useState<User[]>([]);
  const [kategoriList, setKategoriList] = useState<KategoriUjian[]>([]);
  const [ujianList, setUjianList] = useState<Ujian[]>([]);
  const [kelases, setKelases] = useState<Kelas[]>([]);
  const [riwayatList, setRiwayatList] = useState<RiwayatPercobaan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedKelas, setSelectedKelas] = useState<string>('semua');
  const [selectedKategori, setSelectedKategori] = useState<string>('semua');
  const [selectedStatus, setSelectedStatus] = useState<string>('semua'); // 'semua' | 'aktif' | 'pending'
  const [selectedTag, setSelectedTag] = useState<string>('semua');
  const [activeTableTab, setActiveTableTab] = useState<'aktif' | 'pending' | 'semua'>('aktif');

  // Multi-Selection State for Bulk Operations
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkActionLoading, setBulkActionLoading] = useState<boolean>(false);

  // Bulk Tag Modal State
  const [showBulkTagModal, setShowBulkTagModal] = useState<boolean>(false);
  const [bulkTagList, setBulkTagList] = useState<string[]>([]);
  const [bulkNewTag, setBulkNewTag] = useState<string>('');
  const [bulkTagAction, setBulkTagAction] = useState<'add' | 'replace' | 'remove' | 'clear'>('add');

  // Password visibility state per user id for table display
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // Detail Modal State
  const [viewingSiswa, setViewingSiswa] = useState<User | null>(null);

  // Riwayat Ujian Siswa Modal State
  const [selectedSiswaForRiwayat, setSelectedSiswaForRiwayat] = useState<User | null>(null);

  // Form Modal State (Create / Edit)
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nisNip, setNisNip] = useState<string>('');
  const [nama, setNama] = useState<string>('');
  const [kelas, setKelas] = useState<string>('XII IPA 1');
  const [email, setEmail] = useState<string>('');
  const [nomorTelepon, setNomorTelepon] = useState<string>('');
  const [statusAkses, setStatusAkses] = useState<StatusAkses>('aktif');
  const [tags, setTags] = useState<string[]>(['Reguler']);
  const [newTagInput, setNewTagInput] = useState<string>('');
  const [password, setPassword] = useState<string>('siswa');
  const [showFormPassword, setShowFormPassword] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Inline Tag Editor State for quick editing on student table
  const [editingTagSiswa, setEditingTagSiswa] = useState<User | null>(null);
  const [inlineTags, setInlineTags] = useState<string[]>([]);
  const [inlineNewTag, setInlineNewTag] = useState<string>('');
  const [savingInlineTags, setSavingInlineTags] = useState<boolean>(false);

  // Import Excel / CSV Modal & State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importPreview, setImportPreview] = useState<ParsedImportSiswa[]>([]);
  const [importing, setImporting] = useState<boolean>(false);
  const [importNotification, setImportNotification] = useState<string | null>(null);

  // Copied password notification
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resUsers, resKat, resUjian, resKelas, resRiwayat] = await Promise.all([
        fetch('/api/users?role=siswa'),
        fetch('/api/kategori'),
        fetch('/api/ujians'),
        fetch('/api/kelas'),
        fetch('/api/riwayat'),
      ]);

      const dataUsers = await resUsers.json();
      const dataKat = await resKat.json();
      const dataUjian = await resUjian.json();
      const dataKelas = await resKelas.json();
      const dataRiwayat = await resRiwayat.json();

      setSiswaList(Array.isArray(dataUsers) ? dataUsers : []);
      setKategoriList(Array.isArray(dataKat) ? dataKat : []);
      setUjianList(Array.isArray(dataUjian) ? dataUjian : []);
      setKelases(Array.isArray(dataKelas) ? dataKelas : []);
      setRiwayatList(Array.isArray(dataRiwayat) ? dataRiwayat : []);
    } catch (err) {
      console.error('Gagal mengambil data siswa / kategori / kelas / riwayat:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Collect all unique tags for filter dropdown
  const allUniqueTags = useMemo(() => {
    const tagSet = new Set<string>();
    siswaList.forEach((s) => {
      if (Array.isArray(s.tags)) {
        s.tags.forEach((t) => {
          if (t && t.trim()) tagSet.add(t.trim());
        });
      }
    });
    return Array.from(tagSet).sort();
  }, [siswaList]);

  // Statistics counters
  const statusStats = useMemo(() => {
    const total = siswaList.length;
    const aktif = siswaList.filter((s) => (s.status_akses || 'aktif') === 'aktif').length;
    const pending = siswaList.filter((s) => s.status_akses === 'pending').length;
    return { total, aktif, pending };
  }, [siswaList]);

  // --- FILTERING DATA SISWA BERDASARKAN KELAS, KATEGORI UJIAN, STATUS AKSES, & TAG ---
  const filteredList = useMemo(() => {
    return siswaList.filter((s) => {
      // 1. Search term match (Name, NIS, Email, Kelas, Phone, Tags)
      const term = searchTerm.toLowerCase();
      const matchSearch =
        !term ||
        (s.nama || '').toLowerCase().includes(term) ||
        (s.nis_nip || '').toLowerCase().includes(term) ||
        (s.email || '').toLowerCase().includes(term) ||
        (s.kelas || '').toLowerCase().includes(term) ||
        (s.nomor_telepon || '').toLowerCase().includes(term) ||
        (Array.isArray(s.tags) && s.tags.some((t) => (t || '').toLowerCase().includes(term)));

      // 2. Class match
      const matchKelas = selectedKelas === 'semua' || s.kelas === selectedKelas;

      // 3. Status Akses match ('semua' | 'aktif' | 'pending')
      const currentStatus = s.status_akses || 'aktif';
      const matchStatus = selectedStatus === 'semua' || currentStatus === selectedStatus;

      // 4. Tag match
      const matchTag =
        selectedTag === 'semua' ||
        (Array.isArray(s.tags) && s.tags.some((t) => (t || '').toLowerCase() === selectedTag.toLowerCase()));

      // 5. Kategori Ujian match
      let matchKategori = true;
      if (selectedKategori !== 'semua') {
        const examsInKategori = ujianList.filter((u) => u.kategori_id === selectedKategori);
        const targetClassesInKat = new Set<string>();

        examsInKategori.forEach((u) => {
          if (u.kelas_target) {
            targetClassesInKat.add(u.kelas_target.toLowerCase());
          }
        });

        if (examsInKategori.length > 0) {
          const studentClass = (s.kelas || '').toLowerCase();
          const hasSemuaKelas = Array.from(targetClassesInKat).some(
            (c) => c === 'semua kelas' || c === 'semua'
          );

          if (hasSemuaKelas) {
            matchKategori = true;
          } else {
            matchKategori = Array.from(targetClassesInKat).some(
              (c) => c === studentClass || studentClass.includes(c) || c.includes(studentClass)
            );
          }
        } else {
          matchKategori = false;
        }
      }

      return matchSearch && matchKelas && matchStatus && matchTag && matchKategori;
    });
  }, [siswaList, searchTerm, selectedKelas, selectedStatus, selectedTag, selectedKategori, ujianList]);

  // List of active students based on filters
  const filteredAktifList = useMemo(() => {
    return filteredList.filter((s) => (s.status_akses || 'aktif') === 'aktif');
  }, [filteredList]);

  // List of pending students based on filters
  const filteredPendingList = useMemo(() => {
    return filteredList.filter((s) => s.status_akses === 'pending');
  }, [filteredList]);

  // Active list currently displayed in table based on active tab
  const displayedList = useMemo(() => {
    if (activeTableTab === 'aktif') return filteredAktifList;
    if (activeTableTab === 'pending') return filteredPendingList;
    return filteredList;
  }, [activeTableTab, filteredAktifList, filteredPendingList, filteredList]);

  const uniqueClasses = useMemo(() => {
    return Array.from(
      new Set(siswaList.map((s) => s.kelas).filter((k): k is string => Boolean(k)))
    );
  }, [siswaList]);

  const isAllSelected = displayedList.length > 0 && selectedIds.length === displayedList.length;

  const handleOpenAddModal = () => {
    setEditingId(null);
    setNisNip('');
    setNama('');
    setKelas(kelases.length > 0 && kelases[0].nama !== 'Semua Kelas' ? kelases[0].nama : 'XII IPA 1');
    setEmail('');
    setNomorTelepon('');
    setStatusAkses('aktif');
    setTags(['Reguler']);
    setNewTagInput('');
    setPassword('siswa');
    setShowFormPassword(false);
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEditModal = (siswa: User) => {
    setEditingId(siswa.id);
    setNisNip(siswa.nis_nip);
    setNama(siswa.nama);
    setKelas(siswa.kelas || 'XII IPA 1');
    setEmail(siswa.email || `${siswa.nama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`);
    setNomorTelepon(siswa.nomor_telepon || '');
    setStatusAkses(siswa.status_akses || 'aktif');
    setTags(Array.isArray(siswa.tags) && siswa.tags.length > 0 ? [...siswa.tags] : ['Reguler']);
    setNewTagInput('');
    setPassword(siswa.password || 'siswa');
    setShowFormPassword(false);
    setFormError('');
    setShowModal(true);
  };

  // Tag helper in form
  const handleAddTag = (tagToAdd: string) => {
    const cleanTag = tagToAdd.trim();
    if (!cleanTag) return;
    if (!tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Inline Tag Editing Handlers for quick table updates
  const handleOpenInlineTagEditor = (siswa: User) => {
    setEditingTagSiswa(siswa);
    setInlineTags(Array.isArray(siswa.tags) && siswa.tags.length > 0 ? [...siswa.tags] : ['Reguler']);
    setInlineNewTag('');
  };

  const handleAddInlineTag = (tagToAdd: string) => {
    const cleanTag = tagToAdd.trim();
    if (!cleanTag) return;
    if (!inlineTags.includes(cleanTag)) {
      setInlineTags([...inlineTags, cleanTag]);
    }
    setInlineNewTag('');
  };

  const handleRemoveInlineTag = (tagToRemove: string) => {
    setInlineTags(inlineTags.filter((t) => t !== tagToRemove));
  };

  const handleSaveInlineTags = async () => {
    if (!editingTagSiswa) return;
    setSavingInlineTags(true);
    const finalTags = inlineTags.length > 0 ? inlineTags : ['Reguler'];
    try {
      const res = await fetch(`/api/users/${editingTagSiswa.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editingTagSiswa,
          tags: finalTags,
        }),
      });
      if (res.ok) {
        setSiswaList((prev) =>
          prev.map((s) => (s.id === editingTagSiswa.id ? { ...s, tags: finalTags } : s))
        );
        setEditingTagSiswa(null);
      }
    } catch (err) {
      console.error('Gagal menyimpan tag siswa:', err);
    } finally {
      setSavingInlineTags(false);
    }
  };

  const handleQuickRemoveTag = async (siswa: User, tagToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentTags = Array.isArray(siswa.tags) && siswa.tags.length > 0 ? siswa.tags : ['Reguler'];
    const updated = currentTags.filter((t) => t !== tagToRemove);
    const finalTags = updated.length > 0 ? updated : ['Reguler'];
    try {
      const res = await fetch(`/api/users/${siswa.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...siswa,
          tags: finalTags,
        }),
      });
      if (res.ok) {
        setSiswaList((prev) =>
          prev.map((s) => (s.id === siswa.id ? { ...s, tags: finalTags } : s))
        );
      }
    } catch (err) {
      console.error('Gagal menghapus tag:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nisNip.trim() || !nama.trim()) {
      setFormError('NIS dan Nama Lengkap wajib diisi!');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const url = editingId ? `/api/users/${editingId}` : '/api/users';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nis_nip: nisNip.trim(),
          nama: nama.trim(),
          kelas: kelas.trim(),
          email: email.trim() || `${nama.trim().toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`,
          nomor_telepon: nomorTelepon.trim() || undefined,
          status_akses: statusAkses,
          tags: tags.length > 0 ? tags : ['Reguler'],
          password: password.trim() || 'siswa',
          role: 'siswa',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan data siswa');
      }

      // Realtime Google Apps Script Auto-sync in background
      if (data) {
        const studentPayload = data.user || {
          id: editingId || `siswa_${Date.now()}`,
          nis_nip: nisNip.trim(),
          nama: nama.trim(),
          kelas: kelas.trim(),
          email: email.trim() || `${nama.trim().toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`,
          nomor_telepon: nomorTelepon.trim() || '',
          status_akses: statusAkses,
          role: 'siswa',
          tags: tags.length > 0 ? tags.join(', ') : 'Reguler',
        };
        sendToGasWebhook(editingId ? 'update' : 'insert', 'DB_SISWA', studentPayload).catch((err) => {
          console.warn('[GAS Auto-Sync] Pengiriman data siswa ke Google Spreadsheet terlewati:', err);
        });
      }

      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'Terjadi kesalahan sistem');
    } finally {
      setSubmitting(false);
    }
  };

  // Quick 1-Click Status Toggle (Active <-> Pending)
  const handleToggleStatus = async (siswa: User, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const currentStatus = siswa.status_akses || 'aktif';
    const newStatus: StatusAkses = currentStatus === 'pending' ? 'aktif' : 'pending';

    // Optimistic UI update
    setSiswaList((prev) =>
      prev.map((s) => (s.id === siswa.id ? { ...s, status_akses: newStatus } : s))
    );

    try {
      const res = await fetch(`/api/users/${siswa.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_akses: newStatus }),
      });

      if (!res.ok) {
        throw new Error('Gagal memperbarui status akses siswa');
      }

      setImportNotification(`Status akses ${siswa.nama} berhasil diubah menjadi: ${newStatus.toUpperCase()}`);
      setTimeout(() => setImportNotification(null), 3000);
    } catch (err) {
      console.error(err);
      // Revert on error
      fetchData();
    }
  };

  // One-click Approve/Activate Single Student
  const handleApproveStudent = async (siswa: User, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    // Optimistic UI update
    setSiswaList((prev) =>
      prev.map((s) => (s.id === siswa.id ? { ...s, status_akses: 'aktif' } : s))
    );

    try {
      const res = await fetch(`/api/users/${siswa.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_akses: 'aktif' }),
      });

      if (res.ok) {
        setImportNotification(`✓ Akun siswa "${siswa.nama}" (NIS: ${siswa.nis_nip}) BERHASIL DIAKTIFKAN! Siswa kini dapat login.`);
        setTimeout(() => setImportNotification(null), 5000);
      } else {
        throw new Error('Gagal mengaktifkan akun siswa');
      }
    } catch (err) {
      console.error('Gagal mengaktifkan siswa', err);
      fetchData();
    }
  };

  // Bulk Approve/Activate All Pending Students at Once
  const handleApproveAllPending = async () => {
    const pendingStudents = siswaList.filter((s) => s.status_akses === 'pending');
    if (pendingStudents.length === 0) {
      alert('Tidak ada siswa dengan status pending untuk diaktifkan.');
      return;
    }

    if (!confirm(`Konfirmasi: Apakah Anda yakin ingin mengaktifkan seluruh ${pendingStudents.length} siswa pending sekaligus? Mereka akan langsung dapat login ke ujian CBT.`)) {
      return;
    }

    setBulkActionLoading(true);
    try {
      const res = await fetch('/api/users/bulk-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_ids: pendingStudents.map((s) => s.id),
          status_akses: 'aktif',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSiswaList((prev) =>
          prev.map((s) => (s.status_akses === 'pending' ? { ...s, status_akses: 'aktif' } : s))
        );
        setSelectedIds([]);
        setImportNotification(`✓ Sukses! Sebanyak ${pendingStudents.length} siswa pending berhasil diaktifkan massal.`);
        setTimeout(() => setImportNotification(null), 5000);
        fetchData();
      } else {
        alert(data.message || 'Gagal mengaktifkan massal siswa pending');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Bulk Status Change
  const handleBulkStatusChange = async (targetStatus: 'aktif' | 'pending') => {
    if (selectedIds.length === 0) return;
    setBulkActionLoading(true);

    try {
      const res = await fetch('/api/users/bulk-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_ids: selectedIds,
          status_akses: targetStatus,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setImportNotification(data.message || `Status ${selectedIds.length} siswa berhasil diubah`);
        setTimeout(() => setImportNotification(null), 4000);
        setSelectedIds([]);
        fetchData();
      } else {
        alert(data.message || 'Gagal mengubah status massal');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Bulk Apply Tags to Selected Students
  const handleAddBulkTag = (tagToAdd: string) => {
    const clean = tagToAdd.trim();
    if (!clean) return;
    if (!bulkTagList.includes(clean)) {
      setBulkTagList([...bulkTagList, clean]);
    }
    setBulkNewTag('');
  };

  const handleRemoveBulkTag = (tagToRemove: string) => {
    setBulkTagList(bulkTagList.filter((t) => t !== tagToRemove));
  };

  const handleApplyBulkTags = async () => {
    if (selectedIds.length === 0) return;
    if (bulkTagList.length === 0 && bulkTagAction !== 'clear') {
      alert('Pilih atau ketik minimal 1 tag untuk diterapkan.');
      return;
    }
    setBulkActionLoading(true);
    try {
      const res = await fetch('/api/users/bulk-tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_ids: selectedIds,
          tags: bulkTagList,
          action: bulkTagAction,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menerapkan label/tag masal');
      }
      setImportNotification(`✓ ${data.message || 'Berhasil memperbarui label/tag siswa'}`);
      setTimeout(() => setImportNotification(null), 4000);
      setShowBulkTagModal(false);
      setBulkTagList([]);
      setSelectedIds([]);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Gagal menerapkan tag masal');
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Bulk Selection Checkboxes
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(displayedList.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDelete = async (id: string, namaSiswa: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus data siswa "${namaSiswa}"?`)) return;

    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSelectedIds((prev) => prev.filter((i) => i !== id));
        fetchData();
      } else {
        alert('Gagal menghapus data siswa');
      }
    } catch (err) {
      console.error('Gagal menghapus siswa', err);
    }
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCopyPassword = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- DOWNLOAD SAMPLE FORMAT TEMPLATE EXCEL / CSV ---
  const handleDownloadTemplate = () => {
    const headers = ['NIS', 'Nama Lengkap', 'Kelas', 'Email', 'No Telepon', 'Status', 'Tag', 'Password'];
    const sampleRows = [
      ['1001', 'Ahmad Rizky Pratama', 'XII IPA 1', 'ahmad.rizky@siswa.sch.id', '081298765432', 'aktif', 'Reguler, Olimpiade', 'siswa123'],
      ['1002', 'Siti Nurhaliza', 'XII IPA 1', 'siti.nurhaliza@siswa.sch.id', '081345678901', 'aktif', 'KIP / Afirmasi, Beasiswa', 'siswa123'],
      ['1003', 'Budi Santoso', 'XII IPA 2', 'budi.santoso@siswa.sch.id', '085678901234', 'pending', 'Reguler, Remedial', 'siswa123'],
      ['1004', 'Dewi Anggraini', 'XII IPS 1', 'dewi.anggraini@siswa.sch.id', '087812345678', 'aktif', 'Reguler, Tahfidz', 'siswa123'],
    ];

    const csvContent =
      '\uFEFF' + [headers, ...sampleRows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'Format_Import_Data_Siswa_Lengkap.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- EXPORT DATA SISWA TO EXCEL / CSV ---
  const handleExportExcel = () => {
    const headers = ['No', 'NIS', 'Nama Lengkap', 'Kelas', 'Email', 'No Telepon', 'Status Akses', 'Tag / Kategori', 'Password'];
    const rows = filteredList.map((s, idx) => [
      idx + 1,
      s.nis_nip,
      s.nama,
      s.kelas || '-',
      s.email || `${s.nama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`,
      s.nomor_telepon || '-',
      (s.status_akses || 'aktif').toUpperCase(),
      Array.isArray(s.tags) ? s.tags.join(', ') : 'Reguler',
      s.password || 'siswa',
    ]);

    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Export_Data_Siswa_${selectedKelas !== 'semua' ? selectedKelas.replace(/\s+/g, '_') : 'Semua_Kelas'}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- EXPORT DATA SISWA TO PDF ---
  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // Header Title & Meta
    doc.setFontSize(15);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.text('LAPORAN MASTER DATA SISWA CBT & STATUS AKSES', 14, 14);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(
      `Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} | Filter Kelas: ${
        selectedKelas === 'semua' ? 'Semua Kelas' : selectedKelas
      } | Status: ${selectedStatus.toUpperCase()} | Tag: ${selectedTag}`,
      14,
      20
    );
    doc.text(
      `Total Siswa: ${filteredList.length} Orang (Aktif: ${
        filteredList.filter((s) => (s.status_akses || 'aktif') === 'aktif').length
      }, Pending: ${filteredList.filter((s) => s.status_akses === 'pending').length})`,
      14,
      25
    );

    const tableHead = [['No', 'NIS', 'Nama Lengkap Siswa', 'Kelas', 'No. Telepon / WA', 'Status Akses', 'Tag / Label', 'Email', 'Password']];
    const tableBody = filteredList.map((s, idx) => [
      idx + 1,
      s.nis_nip,
      s.nama,
      s.kelas || '-',
      s.nomor_telepon || '-',
      (s.status_akses || 'aktif') === 'aktif' ? 'AKTIF' : 'PENDING',
      Array.isArray(s.tags) && s.tags.length > 0 ? s.tags.join(', ') : 'Reguler',
      s.email || `${s.nama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`,
      s.password || 'siswa',
    ]);

    autoTable(doc, {
      startY: 29,
      head: tableHead,
      body: tableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [37, 99, 235], // Blue 600
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [30, 41, 59],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252], // Slate 50
      },
      margin: { left: 14, right: 14 },
    });

    doc.save(`Data_Siswa_CBT_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const [exportingSheets, setExportingSheets] = useState(false);

  const handleExportGoogleSheets = async () => {
    setExportingSheets(true);
    try {
      const res = await exportSiswaToGoogleSheets(filteredList);
      setImportNotification(`Berhasil mengekspor ${res.count} data siswa ke Google Spreadsheet!`);
      if (res.spreadsheetUrl) {
        window.open(res.spreadsheetUrl, '_blank');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal mengekspor data ke Google Sheets');
    } finally {
      setExportingSheets(false);
    }
  };

  // --- PARSE IMPORTED CSV/EXCEL FILE ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const parsed = parseCSVContent(text);
      setImportPreview(parsed);
      setShowImportModal(true);
    };

    reader.readAsText(file);
    e.target.value = '';
  };

  const parseCSVContent = (text: string): ParsedImportSiswa[] => {
    const lines = text.split(/\r\n|\n/).filter((line) => line.trim().length > 0);
    if (lines.length === 0) return [];

    const firstLine = lines[0];
    let sep = ',';
    if (firstLine.includes(';') && !firstLine.includes(',')) sep = ';';
    if (firstLine.includes('\t')) sep = '\t';

    const parseLine = (line: string) => {
      const result: string[] = [];
      let cur = '';
      let inQuote = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          inQuote = !inQuote;
        } else if (c === sep && !inQuote) {
          result.push(cur.trim().replace(/^"|"$/g, ''));
          cur = '';
        } else {
          cur += c;
        }
      }
      result.push(cur.trim().replace(/^"|"$/g, ''));
      return result;
    };

    const headerRow = parseLine(lines[0]).map((h) => h.toLowerCase().trim());

    // Look for header positions
    const nisIdx = headerRow.findIndex(
      (h) => h.includes('nis') || h.includes('nip') || h.includes('nomor induk')
    );
    const namaIdx = headerRow.findIndex(
      (h) => h.includes('nama') || h.includes('name') || h.includes('lengkap')
    );
    const kelasIdx = headerRow.findIndex(
      (h) => h.includes('kelas') || h.includes('class')
    );
    const emailIdx = headerRow.findIndex(
      (h) => h.includes('email') || h.includes('mail')
    );
    const telpIdx = headerRow.findIndex(
      (h) =>
        h.includes('telp') ||
        h.includes('telepon') ||
        h.includes('phone') ||
        h.includes('hp') ||
        h.includes('wa') ||
        h.includes('kontak')
    );
    const statusIdx = headerRow.findIndex(
      (h) => h.includes('status') || h.includes('akses')
    );
    const tagIdx = headerRow.findIndex(
      (h) => h.includes('tag') || h.includes('label') || h.includes('kategori')
    );
    const passIdx = headerRow.findIndex(
      (h) => h.includes('pass') || h.includes('kunci')
    );

    const hasHeader = nisIdx !== -1 || namaIdx !== -1;
    const startIndex = hasHeader ? 1 : 0;

    const items: ParsedImportSiswa[] = [];

    for (let i = startIndex; i < lines.length; i++) {
      const cols = parseLine(lines[i]);
      if (cols.length === 0 || (cols.length === 1 && !cols[0])) continue;

      const nis = nisIdx !== -1 ? cols[nisIdx] : cols[0];
      const nama = namaIdx !== -1 ? cols[namaIdx] : cols[1];
      const kelasVal = kelasIdx !== -1 ? cols[kelasIdx] : cols[2] || 'XII IPA 1';
      const emailVal = emailIdx !== -1 ? cols[emailIdx] : cols[3] || '';
      const telpVal = telpIdx !== -1 ? cols[telpIdx] : undefined;
      const statusVal = statusIdx !== -1 ? cols[statusIdx] : 'aktif';
      const tagVal = tagIdx !== -1 ? cols[tagIdx] : 'Reguler';
      const passVal = passIdx !== -1 ? cols[passIdx] : 'siswa';

      const cleanNis = (nis || '').trim();
      const cleanNama = (nama || '').trim();
      const isValid = Boolean(cleanNis && cleanNama);

      const parsedStatus: StatusAkses = (statusVal || '').toLowerCase().includes('pend')
        ? 'pending'
        : 'aktif';

      const parsedTags: string[] = tagVal
        ? tagVal
            .split(/[,;|]/)
            .map((t) => t.trim())
            .filter(Boolean)
        : ['Reguler'];

      items.push({
        nis_nip: cleanNis,
        nama: cleanNama,
        kelas: cleanKelas(kelasVal),
        email: emailVal || `${cleanNama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`,
        nomor_telepon: telpVal ? telpVal.trim() : undefined,
        status_akses: parsedStatus,
        tags: parsedTags.length > 0 ? parsedTags : ['Reguler'],
        password: passVal || 'siswa',
        isValid,
        errorReason: !cleanNis ? 'NIS Kosong' : !cleanNama ? 'Nama Kosong' : undefined,
      });
    }

    return items;
  };

  const cleanKelas = (val: string) => {
    if (!val) return 'XII IPA 1';
    const trimmed = val.trim();
    return trimmed || 'XII IPA 1';
  };

  // EXECUTE BULK IMPORT
  const handleExecuteImport = async () => {
    const validRows = importPreview.filter((r) => r.isValid);
    if (validRows.length === 0) {
      alert('Tidak ada data siswa valid untuk diimpor!');
      return;
    }

    setImporting(true);
    try {
      const res = await fetch('/api/users/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students: validRows }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal mengimpor data siswa');
      }

      setShowImportModal(false);
      setImportNotification(data.message || `Berhasil mengimpor ${validRows.length} data siswa!`);
      setTimeout(() => setImportNotification(null), 5000);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Terjadi kesalahan saat mengimpor');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden File Input for Excel/CSV Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".csv, .xlsx, .xls, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
        className="hidden"
      />

      {/* Success Notification Banner */}
      {importNotification && (
        <div className="p-4 bg-emerald-500 text-white rounded-2xl shadow-lg flex items-center justify-between font-bold text-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{importNotification}</span>
          </div>
          <button
            onClick={() => setImportNotification(null)}
            className="p-1 hover:bg-emerald-600 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Main Control Buttons */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                Kelola Data Siswa & Status Akses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manajemen akun siswa, kontrol akses (Aktif/Pending), nomor telepon/WA, serta label tag pencarian.
              </p>
            </div>
          </div>
        </div>

        {/* Action Button Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Download Format Excel Template */}
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all border border-slate-200 cursor-pointer"
            title="Download Format Template Excel / CSV Lengkap"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Format Excel</span>
          </button>

          {/* Import Data Siswa */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl transition-all border border-indigo-200 cursor-pointer"
            title="Impor Data Siswa dari File Excel / CSV"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-600" />
            <span>Impor Excel</span>
          </button>

          {/* Export Excel */}
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl transition-all border border-emerald-200 cursor-pointer"
            title="Ekspor Data Siswa ke Format Excel / CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ekspor Excel</span>
          </button>

          {/* Export Google Sheets */}
          <button
            onClick={handleExportGoogleSheets}
            disabled={exportingSheets}
            className="flex items-center gap-1.5 px-3 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs rounded-xl transition-all border border-teal-200 cursor-pointer disabled:opacity-50"
            title="Ekspor Data Siswa langsung ke Google Spreadsheet Drive"
          >
            <Cloud className={`w-3.5 h-3.5 text-teal-600 ${exportingSheets ? 'animate-spin' : ''}`} />
            <span>{exportingSheets ? 'Mengekspor...' : 'Google Sheets'}</span>
          </button>

          {/* Export PDF */}
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition-all border border-rose-200 cursor-pointer"
            title="Ekspor Dokumen Laporan Siswa ke Format PDF"
          >
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            <span>Ekspor PDF</span>
          </button>

          {/* Tambah Siswa Baru */}
          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-blue-500/20 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Siswa</span>
          </button>
        </div>
      </div>

      {/* Quick Status KPI Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* TAB SISWA AKTIF */}
        <button
          type="button"
          onClick={() => {
            setActiveTableTab('aktif');
            setSelectedStatus('semua');
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between group ${
            activeTableTab === 'aktif'
              ? 'bg-emerald-50/90 border-emerald-400 ring-2 ring-emerald-500/20 shadow-xs'
              : 'bg-white border-slate-200/80 hover:border-emerald-200 hover:bg-emerald-50/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl transition-colors ${
                activeTableTab === 'aktif'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-200'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-500">Tabel Siswa Aktif</div>
              <div className="text-lg font-black text-slate-900">{statusStats.aktif} Siswa</div>
              <div className="text-[10px] text-emerald-700 font-semibold">Bisa Login & Ikut Ujian</div>
            </div>
          </div>
          <span
            className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
              activeTableTab === 'aktif'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            Aktif
          </span>
        </button>

        {/* TAB SISWA PENDING (REGISTRASI MANDIRI) */}
        <button
          type="button"
          onClick={() => {
            setActiveTableTab('pending');
            setSelectedStatus('semua');
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between relative group ${
            activeTableTab === 'pending'
              ? 'bg-amber-50/90 border-amber-400 ring-2 ring-amber-500/20 shadow-xs'
              : 'bg-white border-slate-200/80 hover:border-amber-200 hover:bg-amber-50/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl transition-colors relative ${
                activeTableTab === 'pending'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-100 text-amber-700 group-hover:bg-amber-200'
              }`}
            >
              <Clock className="w-5 h-5" />
              {statusStats.pending > 0 && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                </span>
              )}
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-500">Tabel Siswa Pending</div>
              <div className="text-lg font-black text-slate-900">{statusStats.pending} Siswa</div>
              <div className="text-[10px] text-amber-700 font-semibold">Menunggu Aktivasi Admin</div>
            </div>
          </div>
          <span
            className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
              activeTableTab === 'pending'
                ? 'bg-amber-600 text-white border-amber-600'
                : statusStats.pending > 0
                ? 'bg-amber-500 text-white border-amber-500 font-black'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {statusStats.pending > 0 ? `${statusStats.pending} Perlu Aktivasi` : '0 Pending'}
          </span>
        </button>

        {/* TAB SEMUA SISWA */}
        <button
          type="button"
          onClick={() => {
            setActiveTableTab('semua');
            setSelectedStatus('semua');
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between group ${
            activeTableTab === 'semua'
              ? 'bg-blue-50/90 border-blue-400 ring-2 ring-blue-500/20 shadow-xs'
              : 'bg-white border-slate-200/80 hover:border-blue-200 hover:bg-blue-50/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl transition-colors ${
                activeTableTab === 'semua'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 group-hover:bg-blue-100 group-hover:text-blue-700'
              }`}
            >
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-500">Semua Data Siswa</div>
              <div className="text-lg font-black text-slate-900">{statusStats.total} Siswa</div>
              <div className="text-[10px] text-slate-500 font-semibold">Master Akun Terdaftar</div>
            </div>
          </div>
          <span
            className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
              activeTableTab === 'semua'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            Semua
          </span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-2.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
          {/* Search Bar */}
          <div className="relative w-full lg:w-72 xl:w-80 shrink-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari Nama, NIS, No. HP, atau Tag..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-medium"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Group: Status, Tag, Kelas, Kategori */}
          <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto max-w-full pb-1 lg:pb-0 scrollbar-none w-full lg:w-auto">
            {/* FILTER STATUS AKSES (If in semua view) */}
            {activeTableTab === 'semua' && (
              <div className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold shrink-0 transition-colors">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="bg-transparent border-none focus:outline-none text-slate-800 font-bold cursor-pointer text-xs pr-1"
                >
                  <option value="semua">Semua Status</option>
                  <option value="aktif">Aktif ({statusStats.aktif})</option>
                  <option value="pending">Pending ({statusStats.pending})</option>
                </select>
              </div>
            )}

            {/* FILTER TAG */}
            <div className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold shrink-0 transition-colors">
              <Tag className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <select
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-indigo-900 font-bold cursor-pointer max-w-[130px] truncate text-xs pr-1"
              >
                <option value="semua">Semua Tag ({allUniqueTags.length})</option>
                {allUniqueTags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* FILTER KELAS */}
            <div className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold shrink-0 transition-colors">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedKelas}
                onChange={(e) => setSelectedKelas(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-slate-700 font-bold cursor-pointer text-xs pr-1"
              >
                <option value="semua">Semua Kelas</option>
                {uniqueClasses.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            {/* FILTER KATEGORI UJIAN */}
            <div className="flex items-center gap-1.5 bg-blue-50/70 hover:bg-blue-50 border border-blue-200/80 rounded-xl px-2.5 py-1.5 text-xs font-semibold shrink-0 transition-colors">
              <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <select
                value={selectedKategori}
                onChange={(e) => setSelectedKategori(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-blue-900 font-bold cursor-pointer max-w-[135px] truncate text-xs pr-1"
              >
                <option value="semua">Semua Kategori</option>
                {kategoriList.map((kat) => (
                  <option key={kat.id} value={kat.id}>
                    {kat.kode} - {kat.nama}
                  </option>
                ))}
              </select>
            </div>

            {/* RESET ACTIVE FILTERS */}
            {(selectedStatus !== 'semua' || selectedTag !== 'semua' || selectedKelas !== 'semua' || selectedKategori !== 'semua' || searchTerm) && (
              <button
                onClick={() => {
                  setSelectedStatus('semua');
                  setSelectedTag('semua');
                  setSelectedKelas('semua');
                  setSelectedKategori('semua');
                  setSearchTerm('');
                }}
                className="px-2 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1"
                title="Reset Semua Filter"
              >
                <X className="w-3 h-3" />
                <span className="text-[11px] hidden sm:inline">Reset</span>
              </button>
            )}

            {/* REFRESH BUTTON */}
            <button
              onClick={fetchData}
              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-xl transition-colors cursor-pointer shrink-0 flex items-center justify-center"
              title="Refresh Data Siswa"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Table Tabs Switcher */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTableTab('aktif')}
            className={`flex items-center gap-2 px-4 py-2.5 font-extrabold text-xs rounded-xl transition-all cursor-pointer ${
              activeTableTab === 'aktif'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Tabel Siswa Aktif</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                activeTableTab === 'aktif'
                  ? 'bg-emerald-700 text-emerald-100'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {filteredAktifList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTableTab('pending')}
            className={`flex items-center gap-2 px-4 py-2.5 font-extrabold text-xs rounded-xl transition-all cursor-pointer relative ${
              activeTableTab === 'pending'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Tabel Siswa Pending</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                activeTableTab === 'pending'
                  ? 'bg-amber-700 text-amber-100'
                  : statusStats.pending > 0
                  ? 'bg-amber-500 text-white animate-pulse'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {filteredPendingList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTableTab('semua')}
            className={`flex items-center gap-2 px-4 py-2.5 font-extrabold text-xs rounded-xl transition-all cursor-pointer ${
              activeTableTab === 'semua'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Semua Siswa</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                activeTableTab === 'semua'
                  ? 'bg-blue-700 text-blue-100'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {filteredList.length}
            </span>
          </button>
        </div>

        {/* Action on right of tab bar for pending */}
        {activeTableTab === 'pending' && statusStats.pending > 0 && (
          <button
            type="button"
            onClick={handleApproveAllPending}
            disabled={bulkActionLoading}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl transition-all shadow-xs cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Aktifkan Semua Pending ({statusStats.pending})</span>
          </button>
        )}
      </div>

      {/* Pending Table Verification Header Banner (When on Pending Tab) */}
      {activeTableTab === 'pending' && (
        <div className="p-4 bg-gradient-to-r from-amber-50 via-amber-100/60 to-amber-50 border border-amber-200 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-amber-500 text-white rounded-2xl shrink-0 shadow-xs">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-amber-950 text-sm flex items-center gap-2">
                <span>Tabel Antrean Siswa Pending (Registrasi Mandiri)</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black">
                  {filteredPendingList.length} Siswa Menunggu
                </span>
              </h4>
              <p className="text-amber-800 text-[11px] mt-0.5 max-w-2xl leading-relaxed">
                Siswa yang mendaftar secara mandiri otomatis masuk ke dalam tabel antrean ini dan <strong>belum dapat login ke ruang ujian</strong> sebelum disetujui admin. Periksa kelengkapan identitas siswa lalu klik tombol <strong>"Aktifkan Akun"</strong>.
              </p>
            </div>
          </div>

          {statusStats.pending > 0 && (
            <button
              type="button"
              onClick={handleApproveAllPending}
              disabled={bulkActionLoading}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-2xl transition-all shadow-md shadow-emerald-600/20 cursor-pointer shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{bulkActionLoading ? 'Memproses...' : `Aktifkan Semua Siswa (${statusStats.pending})`}</span>
            </button>
          )}
        </div>
      )}

      {/* Bulk Action Bar (When 1 or more students are checked) */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 bg-blue-900 text-white rounded-2xl shadow-lg flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 text-xs">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-blue-300" />
            <span className="font-bold">
              {selectedIds.length} Siswa Terpilih
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={bulkActionLoading}
              onClick={() => {
                setBulkTagList([]);
                setShowBulkTagModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all cursor-pointer shadow-xs"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Kelola Tag Masal ({selectedIds.length})</span>
            </button>

            <button
              disabled={bulkActionLoading}
              onClick={() => handleBulkStatusChange('aktif')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Set Status AKTIF ({selectedIds.length})</span>
            </button>

            <button
              disabled={bulkActionLoading}
              onClick={() => handleBulkStatusChange('pending')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition-all cursor-pointer shadow-xs"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Set Status PENDING ({selectedIds.length})</span>
            </button>

            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 bg-blue-800 hover:bg-blue-700 text-blue-200 rounded-xl transition-colors cursor-pointer"
            >
              Batal Pilih
            </button>
          </div>
        </div>
      )}

      {/* Table Data Siswa */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Memuat data siswa...</div>
        ) : displayedList.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            {activeTableTab === 'pending' ? (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-extrabold text-slate-800 text-sm">Semua Siswa Pending Telah Diaktifkan!</p>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-md mx-auto">
                    Tidak ada siswa dalam antrean pending saat ini. Semua siswa yang mendaftar telah diverifikasi dan memiliki akses aktif untuk ujian CBT.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTableTab('aktif')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Lihat Tabel Siswa Aktif</span>
                </button>
              </div>
            ) : (
              <>
                <UserIcon className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-bold text-slate-700">
                  {activeTableTab === 'aktif'
                    ? 'Tidak ada data siswa aktif yang sesuai filter.'
                    : 'Tidak ada data siswa ditemukan.'}
                </p>
                <p className="text-[11px] text-slate-400">
                  Coba sesuaikan kata kunci pencarian atau reset filter Tag, Kelas & Kategori.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-extrabold border-b border-slate-200/80">
                <tr>
                  <th className="px-3 py-3.5 text-center w-10">
                    <button
                      type="button"
                      onClick={() => handleSelectAll(!isAllSelected)}
                      className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                      title={isAllSelected ? 'Batalkan Semua Pilihan' : 'Pilih Semua Siswa di Halaman ini'}
                    >
                      {isAllSelected ? (
                        <CheckSquare className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300" />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-3.5 text-center w-10">No</th>
                  <th className="px-4 py-3.5">NIS & Nama Lengkap</th>
                  <th className="px-4 py-3.5">Kelas</th>
                  <th className="px-4 py-3.5">No. Telepon / WA</th>
                  <th className="px-4 py-3.5">Status Akses</th>
                  <th className="px-4 py-3.5 min-w-[200px] max-w-[260px]">
                    <div className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Tag / Label Siswa</span>
                    </div>
                  </th>
                  <th className="px-4 py-3.5">Password Akun</th>
                  {activeTableTab !== 'pending' && (
                    <th className="px-4 py-3.5 text-center">Riwayat</th>
                  )}
                  <th className="px-4 py-3.5 text-center">
                    {activeTableTab === 'pending' ? 'Aksi Persetujuan' : 'Aksi'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {displayedList.map((siswa, idx) => {
                  const isSelected = selectedIds.includes(siswa.id);
                  const isPassVisible = visiblePasswords[siswa.id] || false;
                  const displayPassword = siswa.password || 'siswa';
                  const isAktif = (siswa.status_akses || 'aktif') === 'aktif';
                  const studentTags = Array.isArray(siswa.tags) && siswa.tags.length > 0 ? siswa.tags : ['Reguler'];

                  // Student Exam Attempts Calculation
                  const attempts = riwayatList.filter(
                    (r) => r.siswa_id === siswa.id || r.siswa_nis === siswa.nis_nip
                  );
                  const attemptsCount = attempts.length;
                  const avgScore =
                    attemptsCount > 0
                      ? Math.round(
                          (attempts.reduce((sum, r) => sum + r.total_skor, 0) / attemptsCount) * 10
                        ) / 10
                      : 0;

                  return (
                    <tr
                      key={siswa.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-blue-50/60'
                          : !isAktif
                          ? 'bg-amber-50/20 hover:bg-amber-50/40'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="px-3 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={(e) => handleToggleSelectOne(siswa.id, e)}
                          className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300" />
                          )}
                        </button>
                      </td>

                      {/* No */}
                      <td className="px-3 py-3.5 text-center text-slate-400 font-bold">
                        {idx + 1}
                      </td>

                      {/* NIS & NAMA & EMAIL */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                              isAktif
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {siswa.nama.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                              <span>{siswa.nama}</span>
                              {!isAktif && (
                                <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 border border-amber-200 rounded text-[9px] font-black">
                                  Pending
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono">
                              <span className="text-blue-600 font-bold">NIS: {siswa.nis_nip}</span>
                              <span>•</span>
                              <span className="text-slate-500 font-sans">
                                {siswa.email ||
                                  `${siswa.nama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* KELAS */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 font-extrabold rounded-lg text-[11px] border border-indigo-100">
                          <GraduationCap className="w-3 h-3 text-indigo-500" />
                          <span>{siswa.kelas || '-'}</span>
                        </span>
                      </td>

                      {/* NO. TELEPON / WA */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {siswa.nomor_telepon ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-slate-700 font-semibold">
                              {siswa.nomor_telepon}
                            </span>
                            <a
                              href={`https://wa.me/${siswa.nomor_telepon.replace(/^0/, '62').replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors cursor-pointer"
                              title="Chat WhatsApp Siswa/Wali"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px] flex items-center gap-1">
                            <Phone className="w-3 h-3 opacity-40" /> Belum ada
                          </span>
                        )}
                      </td>

                      {/* STATUS AKSES TOGGLE */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => handleToggleStatus(siswa, e)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer border ${
                            isAktif
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          }`}
                          title={`Status saat ini: ${isAktif ? 'AKTIF (Klik untuk nonaktifkan ke Pending)' : 'PENDING (Klik untuk Aktivasi Akun)'}`}
                        >
                          {isAktif ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Aktif</span>
                              <ToggleRight className="w-3.5 h-3.5 text-emerald-600 ml-0.5" />
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>Pending</span>
                              <ToggleLeft className="w-3.5 h-3.5 text-amber-500 ml-0.5" />
                            </>
                          )}
                        </button>
                      </td>

                      {/* TAGS / LABEL KOLOM RAPI & TERSTRUKTUR */}
                      <td className="px-4 py-3.5 min-w-[210px] max-w-[280px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {studentTags.map((tagItem) => {
                            const style = getTagColor(tagItem);
                            return (
                              <span
                                key={tagItem}
                                className={`group inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border transition-all shrink-0 ${style.bg} ${style.text} ${style.border}`}
                                title={`Tag: ${tagItem}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${style.dot} shrink-0`} />
                                <span className="truncate max-w-[90px]">{tagItem}</span>
                                <button
                                  type="button"
                                  onClick={(e) => handleQuickRemoveTag(siswa, tagItem, e)}
                                  className="opacity-0 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-100/80 rounded p-0.5 -mr-0.5 transition-all cursor-pointer"
                                  title={`Hapus tag #${tagItem}`}
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </span>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() => handleOpenInlineTagEditor(siswa)}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 border border-dashed border-slate-300 hover:border-indigo-300 transition-colors cursor-pointer shrink-0"
                            title="Tambah / Kelola Tag Siswa"
                          >
                            <Plus className="w-2.5 h-2.5" />
                            <span>Tag</span>
                          </button>
                        </div>
                      </td>

                      {/* PASSWORD */}
                      <td className="px-4 py-3.5 font-mono whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 bg-slate-100/90 px-2.5 py-1 rounded-lg border border-slate-200/80">
                          <KeyRound className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="text-slate-900 font-bold min-w-[50px]">
                            {isPassVisible ? displayPassword : '••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility(siswa.id)}
                            className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                            title={isPassVisible ? 'Sembunyikan' : 'Tampilkan Password'}
                          >
                            {isPassVisible ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyPassword(siswa.id, displayPassword)}
                            className="p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                            title="Salin Password"
                          >
                            {copiedId === siswa.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* RIWAYAT UJIAN (Only in Active / Semua tab) */}
                      {activeTableTab !== 'pending' && (
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedSiswaForRiwayat(siswa)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-bold text-xs transition-all cursor-pointer border ${
                              attemptsCount > 0
                                ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 shadow-xs'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                            title={`Lihat Riwayat & Analisis ${attemptsCount} Ujian Siswa Ini`}
                          >
                            <History className="w-3.5 h-3.5 text-blue-600" />
                            <span>{attemptsCount}</span>
                            {attemptsCount > 0 && (
                              <span className="text-[10px] text-blue-600 font-extrabold bg-white px-1.5 py-0.5 rounded-md border border-blue-100">
                                {avgScore}
                              </span>
                            )}
                          </button>
                        </td>
                      )}

                      {/* ACTION COLUMN */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* If pending, show prominent Approve button */}
                          {!isAktif ? (
                            <button
                              type="button"
                              onClick={() => handleApproveStudent(siswa)}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] rounded-xl transition-all shadow-xs cursor-pointer"
                              title="Setujui dan Aktifkan Akun Siswa Ini"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Aktifkan</span>
                            </button>
                          ) : null}

                          {/* VIEW DETAIL */}
                          <button
                            type="button"
                            onClick={() => setViewingSiswa(siswa)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                            title="Lihat Detail Profil & Kontak Siswa"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* EDIT */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(siswa)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors cursor-pointer"
                            title="Edit Data Siswa & Status"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* DELETE */}
                          <button
                            type="button"
                            onClick={() => handleDelete(siswa.id, siswa.nama)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Data Siswa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* MODAL PRATINJAU IMPOR DATA EXCEL / CSV */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Pratinjau Impor Data Siswa ({importPreview.length} Baris Terdeteksi)
                </h3>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="p-3.5 bg-indigo-50 border border-indigo-100 text-indigo-900 rounded-2xl flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Kolom otomatis terpetakan: <strong>NIS, Nama, Kelas, Email, No. Telepon, Status Akses (Aktif/Pending), dan Tag</strong>. Baris hijau siap diimpor ke sistem CBT sekolah.
                </p>
              </div>

              {/* Table Preview */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 font-extrabold text-slate-700">
                    <tr>
                      <th className="px-3 py-2 text-center w-10">Valid</th>
                      <th className="px-3 py-2">NIS</th>
                      <th className="px-3 py-2">Nama Lengkap</th>
                      <th className="px-3 py-2">Kelas</th>
                      <th className="px-3 py-2">No Telepon</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Tag</th>
                      <th className="px-3 py-2">Password</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {importPreview.map((row, idx) => (
                      <tr
                        key={idx}
                        className={row.isValid ? 'hover:bg-slate-50' : 'bg-rose-50/60 text-rose-800'}
                      >
                        <td className="px-3 py-2 text-center">
                          {row.isValid ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                          ) : (
                            <span title={row.errorReason} className="inline-flex items-center justify-center">
                              <AlertCircle className="w-4 h-4 text-rose-600 mx-auto" />
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-blue-600">
                          {row.nis_nip || <span className="text-rose-500 italic">Kosong</span>}
                        </td>
                        <td className="px-3 py-2 font-bold text-slate-900">
                          {row.nama || <span className="text-rose-500 italic">Kosong</span>}
                        </td>
                        <td className="px-3 py-2">{row.kelas}</td>
                        <td className="px-3 py-2 font-mono">{row.nomor_telepon || '-'}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              row.status_akses === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {row.status_akses || 'aktif'}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-1">
                            {(row.tags || ['Reguler']).map((t, ti) => (
                              <span key={ti} className="bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-2 font-mono">{row.password || 'siswa'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500 font-semibold">
                Siswa Valid: <strong className="text-emerald-600">{importPreview.filter((r) => r.isValid).length}</strong> / {importPreview.length} Baris
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={importing || importPreview.filter((r) => r.isValid).length === 0}
                  onClick={handleExecuteImport}
                  className="px-5 py-2 font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-md shadow-indigo-500/20 cursor-pointer flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  <span>{importing ? 'Mengimpor...' : `Proses Import (${importPreview.filter((r) => r.isValid).length} Siswa)`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL SISWA MODAL */}
      {viewingSiswa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" />
                <span>Detail Profil & Status Akses Siswa</span>
              </h3>
              <button
                onClick={() => setViewingSiswa(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="bg-blue-50/60 p-4 rounded-2xl border border-blue-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center font-extrabold text-base shrink-0 shadow-sm">
                    {viewingSiswa.nama.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-sm">{viewingSiswa.nama}</h4>
                    <span className="inline-block px-2 py-0.5 bg-blue-100 text-blue-800 rounded-md text-[10px] font-bold mt-0.5">
                      Kelas: {viewingSiswa.kelas || '-'}
                    </span>
                  </div>
                </div>

                {/* Status Akses Pill */}
                <div>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl font-bold text-xs ${
                      (viewingSiswa.status_akses || 'aktif') === 'aktif'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {(viewingSiswa.status_akses || 'aktif') === 'aktif' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Akses Aktif</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Akses Pending</span>
                      </>
                    )}
                  </span>
                </div>
              </div>

              {/* Data Properties */}
              <div className="space-y-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">NIS (Nomor Induk):</span>
                  <span className="font-mono font-bold text-blue-600">{viewingSiswa.nis_nip}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Kelas Peserta:</span>
                  <span className="font-bold text-slate-900">{viewingSiswa.kelas || '-'}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">No. Telepon / WhatsApp:</span>
                  {viewingSiswa.nomor_telepon ? (
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">{viewingSiswa.nomor_telepon}</span>
                      <a
                        href={`https://wa.me/${viewingSiswa.nomor_telepon.replace(/^0/, '62').replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-md font-bold text-[10px] flex items-center gap-1"
                      >
                        <MessageSquare className="w-3 h-3" /> WhatsApp
                      </a>
                    </div>
                  ) : (
                    <span className="text-slate-400 italic">Belum diisi</span>
                  )}
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Email Siswa:</span>
                  <span className="font-medium text-slate-900">
                    {viewingSiswa.email ||
                      `${viewingSiswa.nama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`}
                  </span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Password Akun:</span>
                  <span className="font-mono font-bold text-amber-600">
                    {viewingSiswa.password || 'siswa'}
                  </span>
                </div>

                {/* Tags */}
                <div className="py-1">
                  <span className="text-slate-500 font-semibold block mb-1.5">Tag & Label Siswa:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(Array.isArray(viewingSiswa.tags) && viewingSiswa.tags.length > 0
                      ? viewingSiswa.tags
                      : ['Reguler']
                    ).map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg font-bold text-[11px] border border-indigo-100"
                      >
                        <Tag className="w-3 h-3" />
                        <span>{t}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(viewingSiswa)}
                  className={`px-3 py-2 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    (viewingSiswa.status_akses || 'aktif') === 'aktif'
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {(viewingSiswa.status_akses || 'aktif') === 'aktif' ? (
                    <>
                      <Clock className="w-3.5 h-3.5" />
                      <span>Ubah ke Pending</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aktivasi Akun (Set Aktif)</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingSiswa;
                      setViewingSiswa(null);
                      handleOpenEditModal(target);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Profil</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT SISWA MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                {editingId ? <Edit2 className="w-4 h-4 text-blue-600" /> : <Plus className="w-4 h-4 text-blue-600" />}
                <span>{editingId ? 'Edit Data & Akses Siswa' : 'Tambah Data Siswa Baru'}</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* STATUS AKSES SELECTION (AKTIF VS PENDING) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Status Akses Siswa <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                      statusAkses === 'aktif'
                        ? 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-400/20 text-emerald-950 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="radio"
                      name="statusAkses"
                      value="aktif"
                      checked={statusAkses === 'aktif'}
                      onChange={() => setStatusAkses('aktif')}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <div>
                        <div className="font-extrabold text-xs">Aktif</div>
                        <div className="text-[10px] text-slate-500 font-normal">Bisa login & ujian</div>
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                      statusAkses === 'pending'
                        ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-400/20 text-amber-950 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="radio"
                      name="statusAkses"
                      value="pending"
                      checked={statusAkses === 'pending'}
                      onChange={() => setStatusAkses('pending')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <div>
                        <div className="font-extrabold text-xs">Pending</div>
                        <div className="text-[10px] text-slate-500 font-normal">Akses ditangguhkan</div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* NIS */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  NIS (Nomor Induk Siswa) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nisNip}
                  onChange={(e) => setNisNip(e.target.value)}
                  placeholder="Contoh: 1005"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-900 font-semibold"
                />
              </div>

              {/* NAMA */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Lengkap Siswa <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => {
                    setNama(e.target.value);
                    if (!editingId && !email) {
                      setEmail(
                        `${e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`
                      );
                    }
                  }}
                  placeholder="Contoh: Muhammad Farhan"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              {/* KELAS */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kelas <span className="text-rose-500">*</span>
                </label>
                <select
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-900 cursor-pointer"
                >
                  {kelases
                    .filter((k) => k.nama !== 'Semua Kelas')
                    .map((k) => (
                      <option key={k.id} value={k.nama}>
                        {k.nama} ({k.kode})
                      </option>
                    ))}
                  {kelases.length === 0 && (
                    <>
                      <option value="XII IPA 1">XII IPA 1</option>
                      <option value="XII IPA 2">XII IPA 2</option>
                      <option value="XII IPS 1">XII IPS 1</option>
                    </>
                  )}
                </select>
              </div>

              {/* NOMOR TELEPON / WA */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nomor Telepon / WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={nomorTelepon}
                    onChange={(e) => setNomorTelepon(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-medium text-slate-900"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Digunakan untuk notifikasi ujian atau kontak wali siswa via WhatsApp.
                </p>
              </div>

              {/* TAGS / LABEL SISWA */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tag / Label Kategori Siswa
                </label>

                {/* Active Tags */}
                <div className="flex flex-wrap items-center gap-1.5 mb-2 min-h-[32px] p-2 bg-slate-50 rounded-xl border border-slate-200">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-lg text-xs font-bold"
                    >
                      <span>#{t}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="hover:text-indigo-950 p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {tags.length === 0 && (
                    <span className="text-slate-400 text-[11px] italic">Belum ada tag ditambahkan</span>
                  )}
                </div>

                {/* Add Custom Tag Input */}
                <div className="flex items-center gap-1.5 mb-2">
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag(newTagInput);
                      }
                    }}
                    placeholder="Ketik tag baru lalu tekan Tambah / Enter..."
                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddTag(newTagInput)}
                    className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold rounded-xl border border-indigo-200 text-xs cursor-pointer"
                  >
                    Tambah Tag
                  </button>
                </div>

                {/* Suggested Quick Tags */}
                <div className="flex flex-wrap gap-1 items-center">
                  <span className="text-[10px] text-slate-400 font-semibold">Saran:</span>
                  {SUGGESTED_TAGS.map((sug) => {
                    const isAdded = tags.includes(sug);
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => (isAdded ? handleRemoveTag(sug) : handleAddTag(sug))}
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer border ${
                          isAdded
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200'
                        }`}
                      >
                        {isAdded ? `✓ ${sug}` : `+ ${sug}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* EMAIL */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Email Siswa
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Contoh: farhan@siswa.sch.id"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Password Akun Siswa
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showFormPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Default: siswa"
                    className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-900 font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormPassword(!showFormPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showFormPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all cursor-pointer shadow-md shadow-blue-500/20"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Data Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RIWAYAT UJIAN & ANALISIS SISWA */}
      {selectedSiswaForRiwayat && (
        <RiwayatSiswaModal
          siswa={selectedSiswaForRiwayat}
          allStudents={siswaList}
          allRiwayat={riwayatList}
          allUjian={ujianList}
          onClose={() => setSelectedSiswaForRiwayat(null)}
          onSelectStudent={(st) => setSelectedSiswaForRiwayat(st)}
        />
      )}

      {/* MODAL EDIT TAG SISWA (INLINE MANAGER) */}
      {editingTagSiswa && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Kelola Tag Siswa</h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {editingTagSiswa.nama} ({editingTagSiswa.nis_nip})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingTagSiswa(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Current Active Tags */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tag Aktif Saat Ini:
                </label>
                <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50 border border-slate-200 rounded-xl min-h-[44px] items-center">
                  {inlineTags.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">Belum ada tag</span>
                  ) : (
                    inlineTags.map((tagItem) => (
                      <span
                        key={tagItem}
                        className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 shadow-2xs"
                      >
                        <Tag className="w-3 h-3 text-indigo-500" />
                        <span>{tagItem}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveInlineTag(tagItem)}
                          className="text-indigo-400 hover:text-rose-600 hover:bg-rose-50 rounded p-0.5 ml-0.5 transition-colors"
                          title="Hapus tag ini"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Add Custom Tag */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tambah Tag Baru:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inlineNewTag}
                    onChange={(e) => setInlineNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInlineTag(inlineNewTag);
                      }
                    }}
                    placeholder="Contoh: Unggulan, Remedial, Beasiswa..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddInlineTag(inlineNewTag)}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah</span>
                  </button>
                </div>
              </div>

              {/* Quick Suggestions */}
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Saran Tag Cepat:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Reguler',
                    'Unggulan',
                    'Remedial',
                    'Beasiswa',
                    'Olimpiade',
                    'IPA',
                    'IPS',
                    'Bahasa',
                    'SNBP',
                    'SNBT',
                    'KIP-K',
                    'Afirmasi',
                  ].map((sug) => {
                    const isAdded = inlineTags.includes(sug);
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          if (isAdded) {
                            handleRemoveInlineTag(sug);
                          } else {
                            handleAddInlineTag(sug);
                          }
                        }}
                        className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                          isAdded
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 border-slate-200'
                        }`}
                      >
                        {isAdded ? `✓ ${sug}` : `+ ${sug}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 mt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingTagSiswa(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingInlineTags}
                onClick={handleSaveInlineTags}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-500/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savingInlineTags ? 'Menyimpan...' : 'Simpan Tag'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BULK TAG UPDATE (MASAL) */}
      {showBulkTagModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Kelola Tag Siswa Masal</h3>
                  <p className="text-[11px] text-indigo-600 font-bold">
                    {selectedIds.length} Siswa Terpilih
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkTagModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Mode Aksi Tag */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pilih Mode Aksi Tag:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkTagAction('add')}
                    className={`p-2.5 text-left rounded-2xl border transition-all cursor-pointer ${
                      bulkTagAction === 'add'
                        ? 'bg-indigo-50/80 border-indigo-500 text-indigo-950 ring-2 ring-indigo-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-extrabold text-xs flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Tambah Tag</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      Tambahkan ke tag yang sudah dimiliki siswa tanpa menghapusnya.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBulkTagAction('replace')}
                    className={`p-2.5 text-left rounded-2xl border transition-all cursor-pointer ${
                      bulkTagAction === 'replace'
                        ? 'bg-indigo-50/80 border-indigo-500 text-indigo-950 ring-2 ring-indigo-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-extrabold text-xs flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Ganti / Timpa</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      Ganti seluruh tag siswa terpilih dengan daftar tag baru di bawah.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBulkTagAction('remove')}
                    className={`p-2.5 text-left rounded-2xl border transition-all cursor-pointer ${
                      bulkTagAction === 'remove'
                        ? 'bg-rose-50/80 border-rose-500 text-rose-950 ring-2 ring-rose-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-extrabold text-xs flex items-center gap-1.5">
                      <X className="w-3.5 h-3.5 text-rose-600" />
                      <span>Hapus Tag Tertentu</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      Hapus tag tertentu saja dari siswa terpilih jika mereka memilikinya.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBulkTagAction('clear')}
                    className={`p-2.5 text-left rounded-2xl border transition-all cursor-pointer ${
                      bulkTagAction === 'clear'
                        ? 'bg-amber-50/80 border-amber-500 text-amber-950 ring-2 ring-amber-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-extrabold text-xs flex items-center gap-1.5">
                      <Trash2 className="w-3.5 h-3.5 text-amber-600" />
                      <span>Kosongkan Semua Tag</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      Reset seluruh label siswa terpilih kembali ke tag 'Reguler'.
                    </p>
                  </button>
                </div>
              </div>

              {bulkTagAction !== 'clear' && (
                <>
                  {/* Selected Tags for Bulk Action */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Tag yang akan {bulkTagAction === 'remove' ? 'dihapus dari' : 'diterapkan pada'} {selectedIds.length} siswa:
                    </label>
                    <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50 border border-slate-200 rounded-2xl min-h-[48px] items-center">
                      {bulkTagList.length === 0 ? (
                        <span className="text-xs text-slate-400 italic">
                          Pilih dari rekomendasi di bawah atau ketik tag baru...
                        </span>
                      ) : (
                        bulkTagList.map((tagItem) => {
                          const style = getTagColor(tagItem);
                          return (
                            <span
                              key={tagItem}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold border shadow-2xs ${style.bg} ${style.text} ${style.border}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                              <span>{tagItem}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveBulkTag(tagItem)}
                                className="hover:text-rose-600 hover:bg-rose-100/60 rounded p-0.5 ml-0.5 transition-colors cursor-pointer"
                                title="Hapus dari daftar pilihan"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Add Tag Field */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={bulkNewTag}
                      onChange={(e) => setBulkNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddBulkTag(bulkNewTag);
                        }
                      }}
                      placeholder="Ketik nama tag baru lalu tekan Enter..."
                      className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddBulkTag(bulkNewTag)}
                      className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>

                  {/* Tag Suggestions */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1.5">
                      Rekomendasi Tag Populer / Siap Pakai:
                    </label>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                      {SUGGESTED_TAGS.map((sug) => {
                        const isAdded = bulkTagList.includes(sug);
                        const style = getTagColor(sug);
                        return (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => {
                              if (isAdded) {
                                handleRemoveBulkTag(sug);
                              } else {
                                handleAddBulkTag(sug);
                              }
                            }}
                            className={`text-[11px] px-2.5 py-1 rounded-xl font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                              isAdded
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                : `${style.bg} ${style.text} ${style.border} hover:opacity-80`
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isAdded ? 'bg-white' : style.dot}`} />
                            <span>{isAdded ? `✓ ${sug}` : `+ ${sug}`}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 mt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowBulkTagModal(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={bulkActionLoading || (bulkTagList.length === 0 && bulkTagAction !== 'clear')}
                onClick={handleApplyBulkTags}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl shadow-md shadow-indigo-500/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {bulkActionLoading
                    ? 'Menerapkan...'
                    : `Terapkan ke ${selectedIds.length} Siswa`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
