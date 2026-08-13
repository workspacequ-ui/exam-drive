import React, { useEffect, useState, useMemo } from 'react';
import { Kelas, User, StatusAkses } from '../../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  GraduationCap,
  Plus,
  Search,
  Edit2,
  Trash2,
  Users,
  FileSpreadsheet,
  Filter,
  CheckCircle2,
  AlertCircle,
  X,
  School,
  ChevronRight,
  ChevronLeft,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  RefreshCw,
  Layers,
  Sparkles,
  UserCheck,
  UserX,
  Download,
  Mail,
  Phone,
  ArrowRightLeft,
  Check,
  Tag,
  FileText,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  UserPlus,
  ExternalLink,
} from 'lucide-react';

interface ExtendedKelas extends Kelas {
  total_siswa?: number;
  total_ujian?: number;
}

type SortField = 'nama' | 'kode' | 'jurusan' | 'wali_kelas' | 'total_siswa' | 'total_ujian';
type SortOrder = 'asc' | 'desc';

export const KelolaKelas: React.FC = () => {
  const [kelases, setKelases] = useState<ExtendedKelas[]>([]);
  const [allStudents, setAllStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJurusan, setSelectedJurusan] = useState<string>('semua');

  // Currently Selected Class for Integrated Student View
  const [selectedKelasId, setSelectedKelasId] = useState<string | null>(null);

  // Dedicated "Lihat Siswa" Modal State
  const [isViewStudentsModalOpen, setIsViewStudentsModalOpen] = useState(false);
  const [viewingStudentsKelas, setViewingStudentsKelas] = useState<ExtendedKelas | null>(null);
  const [modalStudentSearchQuery, setModalStudentSearchQuery] = useState('');
  const [modalStudentStatusFilter, setModalStudentStatusFilter] = useState<'semua' | 'aktif' | 'pending'>('semua');

  // Sorting & Pagination for Kelas Table
  const [sortField, setSortField] = useState<SortField>('nama');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modal Add/Edit Kelas State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKelas, setEditingKelas] = useState<ExtendedKelas | null>(null);

  // Form State for Kelas
  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    jurusan: '',
    wali_kelas: '',
    deskripsi: '',
  });

  // State for Integrated Students in Selected Class (Bottom Panel)
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'semua' | 'aktif' | 'pending'>('semua');

  // Modal Add Student directly to Selected Class
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [studentFormData, setStudentFormData] = useState({
    nama: '',
    nis_nip: '',
    email: '',
    nomor_telepon: '',
    password: '',
    kelas: '',
    status_akses: 'aktif' as StatusAkses,
  });

  // Modal Move Student to another Class
  const [movingStudent, setMovingStudent] = useState<User | null>(null);
  const [targetKelasName, setTargetKelasName] = useState<string>('');

  // Notifications & Confirmations
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteStudentConfirm, setDeleteStudentConfirm] = useState<User | null>(null);

  // Fetch Classes
  const fetchKelases = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/kelas');
      if (res.ok) {
        const data: ExtendedKelas[] = await res.json();
        setKelases(data);

        // Auto-select the first class if none is selected yet
        if (data.length > 0) {
          setSelectedKelasId((prev) => {
            if (prev && data.some((k) => k.id === prev)) return prev;
            return data[0].id;
          });
        }
      }
    } catch (err) {
      console.error('Failed to fetch classes:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Students
  const fetchStudents = async () => {
    try {
      setLoadingStudents(true);
      const res = await fetch('/api/users?role=siswa');
      if (res.ok) {
        const data: User[] = await res.json();
        setAllStudents(data);
      }
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    fetchKelases();
    fetchStudents();
  }, []);

  // Currently Selected Class Object
  const currentSelectedKelas = useMemo(() => {
    if (!selectedKelasId) return kelases[0] || null;
    return kelases.find((k) => k.id === selectedKelasId) || kelases[0] || null;
  }, [kelases, selectedKelasId]);

  // Integrated Students for the Selected Class (Bottom Panel)
  const studentsInSelectedKelas = useMemo(() => {
    if (!currentSelectedKelas) return [];
    return allStudents.filter(
      (s) => s.kelas && s.kelas.trim().toLowerCase() === currentSelectedKelas.nama.trim().toLowerCase()
    );
  }, [allStudents, currentSelectedKelas]);

  // Filtered Students in Selected Class (Bottom Panel)
  const filteredStudentsInSelectedKelas = useMemo(() => {
    return studentsInSelectedKelas.filter((s) => {
      const q = studentSearchQuery.toLowerCase();
      const matchesQuery =
        (s.nama || '').toLowerCase().includes(q) ||
        (s.nis_nip || '').toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.nomor_telepon && s.nomor_telepon.includes(q));

      const matchesStatus =
        studentStatusFilter === 'semua' ||
        (studentStatusFilter === 'aktif' && s.status_akses !== 'pending') ||
        (studentStatusFilter === 'pending' && s.status_akses === 'pending');

      return matchesQuery && matchesStatus;
    });
  }, [studentsInSelectedKelas, studentSearchQuery, studentStatusFilter]);

  // Students for the View Students Modal
  const studentsInModalKelas = useMemo(() => {
    if (!viewingStudentsKelas) return [];
    return allStudents.filter(
      (s) => s.kelas && s.kelas.trim().toLowerCase() === viewingStudentsKelas.nama.trim().toLowerCase()
    );
  }, [allStudents, viewingStudentsKelas]);

  // Filtered Students inside View Students Modal
  const filteredStudentsInModalKelas = useMemo(() => {
    return studentsInModalKelas.filter((s) => {
      const q = modalStudentSearchQuery.toLowerCase();
      const matchesQuery =
        (s.nama || '').toLowerCase().includes(q) ||
        (s.nis_nip || '').toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.nomor_telepon && s.nomor_telepon.includes(q));

      const matchesStatus =
        modalStudentStatusFilter === 'semua' ||
        (modalStudentStatusFilter === 'aktif' && s.status_akses !== 'pending') ||
        (modalStudentStatusFilter === 'pending' && s.status_akses === 'pending');

      return matchesQuery && matchesStatus;
    });
  }, [studentsInModalKelas, modalStudentSearchQuery, modalStudentStatusFilter]);

  // Open "Lihat Siswa" Modal & focus section
  const handleOpenViewStudentsModal = (kelas: ExtendedKelas, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedKelasId(kelas.id);
    setViewingStudentsKelas(kelas);
    setModalStudentSearchQuery('');
    setModalStudentStatusFilter('semua');
    setIsViewStudentsModalOpen(true);
  };

  // Unique Jurusan List for Filter
  const availableJurusans = useMemo(() => {
    const set = new Set<string>();
    kelases.forEach((k) => {
      if (k.jurusan && k.jurusan.trim()) {
        set.add(k.jurusan.trim());
      }
    });
    return Array.from(set);
  }, [kelases]);

  // Filtered & Sorted Classes
  const filteredAndSortedKelases = useMemo(() => {
    return kelases
      .filter((k) => {
        const matchesQuery =
          k.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
          k.kode.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (k.jurusan && k.jurusan.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (k.wali_kelas && k.wali_kelas.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (k.deskripsi && k.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesJurusan =
          selectedJurusan === 'semua' ||
          (k.jurusan && k.jurusan.toLowerCase() === selectedJurusan.toLowerCase());

        return matchesQuery && matchesJurusan;
      })
      .sort((a, b) => {
        let valA: any = a[sortField] || '';
        let valB: any = b[sortField] || '';

        if (sortField === 'total_siswa' || sortField === 'total_ujian') {
          valA = Number(valA) || 0;
          valB = Number(valB) || 0;
          return sortOrder === 'asc' ? valA - valB : valB - valA;
        }

        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
  }, [kelases, searchQuery, selectedJurusan, sortField, sortOrder]);

  // Pagination Logic
  const totalItems = filteredAndSortedKelases.length;
  const totalPages = pageSize === 0 ? 1 : Math.ceil(totalItems / pageSize) || 1;
  const paginatedKelases = useMemo(() => {
    if (pageSize === 0) return filteredAndSortedKelases;
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedKelases.slice(start, start + pageSize);
  }, [filteredAndSortedKelases, currentPage, pageSize]);

  // Statistics
  const totalSiswaAll = allStudents.length;
  const totalUjianAll = kelases.reduce((acc, curr) => acc + (curr.total_ujian || 0), 0);
  const avgSiswaPerKelas = kelases.length > 0 ? (totalSiswaAll / kelases.length).toFixed(1) : '0';

  // Open Add / Edit Modal for Kelas
  const handleOpenAddModal = () => {
    setEditingKelas(null);
    setFormData({
      kode: '',
      nama: '',
      jurusan: '',
      wali_kelas: '',
      deskripsi: '',
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (kelas: ExtendedKelas, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingKelas(kelas);
    setFormData({
      kode: kelas.kode,
      nama: kelas.nama,
      jurusan: kelas.jurusan || '',
      wali_kelas: kelas.wali_kelas || '',
      deskripsi: kelas.deskripsi || '',
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  // Submit Kelas (Add / Edit)
  const handleSubmitKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.kode.trim() || !formData.nama.trim()) {
      setErrorMsg('Kode Kelas dan Nama Kelas wajib diisi!');
      return;
    }

    try {
      const isEdit = !!editingKelas;
      const url = isEdit ? `/api/kelas/${editingKelas.id}` : '/api/kelas';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || 'Gagal menyimpan data kelas');
        return;
      }

      setSuccessMsg(isEdit ? 'Data kelas berhasil diperbarui!' : 'Kelas baru berhasil ditambahkan!');
      setIsModalOpen(false);
      await fetchKelases();
      await fetchStudents();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Terjadi kesalahan jaringan/server');
    }
  };

  // Delete Kelas
  const handleDeleteKelas = async (id: string) => {
    try {
      const res = await fetch(`/api/kelas/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg('Kelas berhasil dihapus!');
        setDeleteConfirmId(null);
        await fetchKelases();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const data = await res.json();
        alert(data.message || 'Gagal menghapus kelas');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menghapus kelas');
    }
  };

  // Toggle Sorting for Kelas Table
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  // Toggle Student Status (Aktif / Pending)
  const handleToggleStudentStatus = async (siswa: User) => {
    const newStatus: StatusAkses = siswa.status_akses === 'pending' ? 'aktif' : 'pending';
    try {
      const res = await fetch(`/api/users/${siswa.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_akses: newStatus }),
      });

      if (res.ok) {
        setAllStudents((prev) =>
          prev.map((s) => (s.id === siswa.id ? { ...s, status_akses: newStatus } : s))
        );
        setSuccessMsg(`Status siswa ${siswa.nama} berhasil diubah menjadi ${newStatus.toUpperCase()}`);
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error('Failed to toggle status:', err);
    }
  };

  // Activate all pending students in this class
  const handleActivateAllInClass = async (targetKelasNameParam?: string) => {
    const targetName = targetKelasNameParam || currentSelectedKelas?.nama;
    if (!targetName) return;

    const pendingStudents = allStudents.filter(
      (s) => s.kelas && s.kelas.trim().toLowerCase() === targetName.trim().toLowerCase() && s.status_akses === 'pending'
    );
    if (pendingStudents.length === 0) return;

    try {
      for (const s of pendingStudents) {
        await fetch(`/api/users/${s.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status_akses: 'aktif' }),
        });
      }
      await fetchStudents();
      setSuccessMsg(`Semua ${pendingStudents.length} siswa pending di kelas ${targetName} berhasil diaktifkan!`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Failed to activate all:', err);
    }
  };

  // Move Student to Another Class
  const handleMoveStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movingStudent || !targetKelasName) return;

    try {
      const res = await fetch(`/api/users/${movingStudent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kelas: targetKelasName }),
      });

      if (res.ok) {
        setSuccessMsg(`Siswa ${movingStudent.nama} berhasil dipindahkan ke kelas ${targetKelasName}!`);
        setMovingStudent(null);
        setTargetKelasName('');
        await fetchStudents();
        await fetchKelases();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const data = await res.json();
        alert(data.message || 'Gagal memindahkan siswa');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat memindahkan siswa');
    }
  };

  // Open Add Student Modal
  const handleOpenAddStudent = (targetKelas?: ExtendedKelas) => {
    const k = targetKelas || currentSelectedKelas;
    if (!k) return;
    setStudentFormData({
      nama: '',
      nis_nip: '',
      email: '',
      nomor_telepon: '',
      password: '',
      kelas: k.nama,
      status_akses: 'aktif',
    });
    setErrorMsg('');
    setIsAddStudentModalOpen(true);
  };

  // Submit Add Student to Class
  const handleAddStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!studentFormData.nama.trim() || !studentFormData.nis_nip.trim() || !studentFormData.email.trim()) {
      setErrorMsg('Nama Lengkap, NIS/NIP, dan Email wajib diisi!');
      return;
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...studentFormData,
          role: 'siswa',
          password: studentFormData.password.trim() || '123456',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || 'Gagal menambahkan siswa');
        return;
      }

      setSuccessMsg(`Siswa baru berhasil ditambahkan ke kelas ${studentFormData.kelas}!`);
      setIsAddStudentModalOpen(false);
      await fetchStudents();
      await fetchKelases();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Terjadi kesalahan jaringan/server');
    }
  };

  // Delete Student
  const handleDeleteStudent = async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg('Siswa berhasil dihapus dari data sekolah!');
        setDeleteStudentConfirm(null);
        await fetchStudents();
        await fetchKelases();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const data = await res.json();
        alert(data.message || 'Gagal menghapus siswa');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menghapus siswa');
    }
  };

  // Export Class Students to PDF
  const handleExportPDF = (kelasToExport?: ExtendedKelas) => {
    const k = kelasToExport || currentSelectedKelas;
    if (!k) return;
    const doc = new jsPDF();

    const students = allStudents.filter(
      (s) => s.kelas && s.kelas.trim().toLowerCase() === k.nama.trim().toLowerCase()
    );

    doc.setFontSize(16);
    doc.text(`DAFTAR SISWA KELAS ${k.nama.toUpperCase()}`, 14, 18);

    doc.setFontSize(10);
    doc.text(`Kode Kelas: ${k.kode} | Jurusan: ${k.jurusan || 'Umum'}`, 14, 25);
    doc.text(`Wali Kelas: ${k.wali_kelas || '-'} | Total Siswa: ${students.length}`, 14, 31);
    doc.text(`Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}`, 14, 37);

    const tableData = students.map((s, idx) => [
      idx + 1,
      s.nis_nip,
      s.nama,
      s.email || '-',
      s.nomor_telepon || '-',
      s.status_akses === 'pending' ? 'PENDING' : 'AKTIF',
    ]);

    autoTable(doc, {
      startY: 42,
      head: [['No', 'NIS/NIP', 'Nama Siswa', 'Email', 'No. Telepon', 'Status']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9 },
    });

    doc.save(`Daftar_Siswa_${k.nama.replace(/\s+/g, '_')}.pdf`);
  };

  // Export Class Students to CSV
  const handleExportCSV = (kelasToExport?: ExtendedKelas) => {
    const k = kelasToExport || currentSelectedKelas;
    if (!k) return;
    const students = allStudents.filter(
      (s) => s.kelas && s.kelas.trim().toLowerCase() === k.nama.trim().toLowerCase()
    );

    const headers = ['No', 'NIS/NIP', 'Nama Siswa', 'Kelas', 'Email', 'No Telepon', 'Status Akses'];
    const rows = students.map((s, idx) => [
      idx + 1,
      `"${s.nis_nip}"`,
      `"${s.nama}"`,
      `"${s.kelas || k.nama}"`,
      `"${s.email || ''}"`,
      `"${s.nomor_telepon || ''}"`,
      `"${s.status_akses || 'aktif'}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Siswa_${k.nama.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper badge color for Jurusan
  const getJurusanBadge = (jurusan?: string) => {
    if (!jurusan) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
          Umum
        </span>
      );
    }
    const lower = jurusan.toLowerCase();
    if (lower.includes('mipa') || lower.includes('ipa') || lower.includes('sains')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          {jurusan}
        </span>
      );
    }
    if (lower.includes('ips') || lower.includes('sosial')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          {jurusan}
        </span>
      );
    }
    if (lower.includes('bahasa')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          {jurusan}
        </span>
      );
    }
    if (lower.includes('kejuruan') || lower.includes('smk') || lower.includes('tkj') || lower.includes('rpl')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
          {jurusan}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
        {jurusan}
      </span>
    );
  };

  return (
    <div className="space-y-6" id="kelola-kelas-container">
      {/* Top Banner & Header */}
      <div className="bg-linear-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-3xl p-6 text-white shadow-xl shadow-blue-500/15 relative overflow-hidden" id="kelas-header-banner">
        <div className="absolute top-0 right-0 translate-x-12 -translate-y-12 w-72 h-72 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold mb-2 text-blue-100">
              <School className="w-3.5 h-3.5" />
              <span>Manajemen Rombel & Kelas</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight" id="title-kelola-kelas">Kelola Kelas</h1>
            <p className="text-xs text-blue-100/90 mt-1 max-w-2xl leading-relaxed">
              Klik tombol <strong>"Lihat Siswa"</strong> pada tabel atau baris kelas untuk memunculkan dan mengelola data siswa yang terdaftar di kelas tersebut secara lengkap dan terintegrasi real-time.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                fetchKelases();
                fetchStudents();
              }}
              disabled={loading || loadingStudents}
              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-xs font-bold transition-all border border-white/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Muat Ulang Data Kelas & Siswa"
            >
              <RefreshCw className={`w-4 h-4 ${loading || loadingStudents ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleOpenAddModal}
              className="px-5 py-3 bg-white text-blue-700 hover:bg-blue-50 font-extrabold rounded-2xl text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer shrink-0"
              id="btn-tambah-kelas-baru"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kelas Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Alert Notification */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in" id="alert-success-kelas">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="p-1 hover:bg-emerald-100 rounded-lg text-emerald-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="stats-kelas-cards">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Rombel</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5">{kelases.length} Kelas</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Siswa Terdata</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5">{totalSiswaAll} Siswa</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Ujian Terhubung</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5">{totalUjianAll} Paket</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Rata-rata Siswa</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5">{avgSiswaPerKelas} / Kelas</h3>
          </div>
        </div>
      </div>

      {/* Control, Search & Filter Bar for Kelas */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3" id="kelas-filter-bar">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kode, nama kelas, wali kelas, atau keterangan..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-slate-400"
              id="input-search-kelas"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Jurusan */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={selectedJurusan}
                onChange={(e) => {
                  setSelectedJurusan(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none pr-8"
                id="select-filter-jurusan"
              >
                <option value="semua">Semua Peminatan / Jurusan</option>
                {availableJurusans.map((jur) => (
                  <option key={jur} value={jur}>
                    {jur}
                  </option>
                ))}
              </select>
              <Filter className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {(searchQuery || selectedJurusan !== 'semua') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedJurusan('semua');
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors shrink-0 cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Rows Count & Page Size */}
        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs font-medium text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-500">Tampilkan:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={0}>Semua</option>
            </select>
          </div>
          <span className="text-[11px] text-slate-500 pl-2 border-l border-slate-200">
            Total: <strong className="text-slate-900 font-black">{totalItems}</strong> Kelas
          </span>
        </div>
      </div>

      {/* Main Class Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden" id="card-tabel-kelas">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-extrabold text-slate-900">Daftar Seluruh Kelas</h2>
            <span className="text-xs text-slate-400 font-normal ml-1 hidden sm:inline">
              (Klik tombol <span className="text-blue-600 font-bold">"Lihat Siswa"</span> untuk memunculkan data siswa kelas tersebut)
            </span>
          </div>
          {currentSelectedKelas && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
              Kelas Terpilih: {currentSelectedKelas.nama}
            </span>
          )}
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500" />
            <p className="font-semibold text-slate-600">Memuat data kelas & rombel...</p>
          </div>
        ) : totalItems === 0 ? (
          <div className="p-16 text-center text-slate-500 text-xs space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div>
              <p className="font-extrabold text-sm text-slate-800">Tidak ada data kelas yang cocok</p>
              <p className="text-slate-400 mt-1">Silakan sesuaikan kata kunci pencarian atau tambah kelas baru.</p>
            </div>
            <button
              onClick={handleOpenAddModal}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kelas</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse" id="tabel-daftar-kelas">
              <thead>
                <tr className="bg-slate-50/90 text-slate-600 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider select-none">
                  <th className="px-4 py-3.5 text-center w-12 text-slate-400">No</th>
                  <th
                    onClick={() => handleSort('nama')}
                    className="px-5 py-3.5 cursor-pointer hover:text-blue-700 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Kode & Nama Kelas</span>
                      {sortField === 'nama' ? (
                        sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-600" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('jurusan')}
                    className="px-4 py-3.5 cursor-pointer hover:text-blue-700 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Jurusan / Peminatan</span>
                      {sortField === 'jurusan' ? (
                        sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-600" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('wali_kelas')}
                    className="px-4 py-3.5 cursor-pointer hover:text-blue-700 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Wali Kelas</span>
                      {sortField === 'wali_kelas' ? (
                        sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-600" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('total_siswa')}
                    className="px-4 py-3.5 text-center cursor-pointer hover:text-blue-700 transition-colors"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Jumlah Siswa</span>
                      {sortField === 'total_siswa' ? (
                        sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-600" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('total_ujian')}
                    className="px-4 py-3.5 text-center cursor-pointer hover:text-blue-700 transition-colors"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Ujian Terhubung</span>
                      {sortField === 'total_ujian' ? (
                        sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-600" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3.5">Deskripsi / Keterangan</th>
                  <th className="px-5 py-3.5 text-center w-48">Aksi Kelas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {paginatedKelases.map((kelas, idx) => {
                  const itemIndex = pageSize === 0 ? idx + 1 : (currentPage - 1) * pageSize + idx + 1;
                  const isSelected = currentSelectedKelas?.id === kelas.id;
                  const studentCount = allStudents.filter(
                    (s) => s.kelas && s.kelas.trim().toLowerCase() === kelas.nama.trim().toLowerCase()
                  ).length;

                  return (
                    <tr
                      key={kelas.id}
                      onClick={() => handleOpenViewStudentsModal(kelas)}
                      className={`cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-blue-50/90 font-semibold ring-1 ring-blue-400/50'
                          : 'hover:bg-slate-50/90'
                      }`}
                      id={`row-kelas-${kelas.id}`}
                    >
                      {/* Nomor Urut */}
                      <td className="px-4 py-3.5 text-center text-slate-400 font-mono text-[11px]">
                        {itemIndex}
                      </td>

                      {/* Kode & Nama Kelas */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border font-bold transition-transform ${
                              isSelected
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/30 scale-105'
                                : 'bg-blue-50 text-blue-700 border-blue-100'
                            }`}
                          >
                            <GraduationCap className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs sm:text-sm font-extrabold ${isSelected ? 'text-blue-950' : 'text-slate-900'}`}>
                                {kelas.nama}
                              </span>
                              {isSelected && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white shadow-xs">
                                  Aktif
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded-md mt-0.5 inline-block">
                              {kelas.kode}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Jurusan / Peminatan */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {getJurusanBadge(kelas.jurusan)}
                      </td>

                      {/* Wali Kelas */}
                      <td className="px-4 py-3.5 text-slate-800 font-semibold whitespace-nowrap">
                        {kelas.wali_kelas ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px] flex items-center justify-center border border-slate-200 shrink-0">
                              {kelas.wali_kelas.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs">{kelas.wali_kelas}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px] font-normal">Belum ditentukan</span>
                        )}
                      </td>

                      {/* Jumlah Siswa & Clickable Badge */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => handleOpenViewStudentsModal(kelas, e)}
                          id={`btn-badge-siswa-${kelas.id}`}
                          className={`px-3 py-1.5 font-extrabold rounded-xl text-xs inline-flex items-center gap-1.5 border transition-all cursor-pointer shadow-xs hover:scale-105 ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-blue-500/20'
                              : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                          }`}
                          title={`Lihat ${studentCount} siswa terdaftar di ${kelas.nama}`}
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>{studentCount} Siswa</span>
                          <Eye className="w-3 h-3 ml-0.5 opacity-80" />
                        </button>
                      </td>

                      {/* Ujian Terhubung */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 font-extrabold rounded-lg text-xs inline-flex items-center gap-1.5 border border-emerald-100">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{kelas.total_ujian || 0} Paket</span>
                        </span>
                      </td>

                      {/* Deskripsi */}
                      <td className="px-4 py-3.5 text-slate-500 text-xs max-w-xs truncate" title={kelas.deskripsi || ''}>
                        {kelas.deskripsi || <span className="text-slate-300">-</span>}
                      </td>

                      {/* Tombol Aksi Lengkap dengan Tombol "Lihat Siswa" */}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          {/* PRIMARY LIHAT SISWA BUTTON */}
                          <button
                            type="button"
                            onClick={(e) => handleOpenViewStudentsModal(kelas, e)}
                            id={`btn-lihat-siswa-${kelas.id}`}
                            className="px-3 py-2 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-xs transition-all cursor-pointer text-xs font-black flex items-center gap-1.5 active:scale-95"
                            title={`Buka & Kelola Data Siswa Kelas ${kelas.nama}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat Siswa</span>
                          </button>

                          <button
                            onClick={(e) => handleOpenEditModal(kelas, e)}
                            className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-blue-100"
                            title="Edit Data Kelas"
                            id={`btn-edit-kelas-${kelas.id}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmId(kelas.id);
                            }}
                            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-rose-100"
                            title="Hapus Kelas"
                            id={`btn-hapus-kelas-${kelas.id}`}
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

        {/* Table Footer with Pagination */}
        {totalItems > 0 && (
          <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div className="text-slate-500 font-medium">
              Menampilkan{' '}
              <strong className="text-slate-800">
                {pageSize === 0 ? 1 : (currentPage - 1) * pageSize + 1}
              </strong>{' '}
              -{' '}
              <strong className="text-slate-800">
                {pageSize === 0 ? totalItems : Math.min(currentPage * pageSize, totalItems)}
              </strong>{' '}
              dari <strong className="text-slate-800">{totalItems}</strong> rombel kelas
            </div>

            {totalPages > 1 && pageSize > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                  title="Halaman Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                  const isCurrent = page === currentPage;
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                  title="Halaman Berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* INTEGRATED STUDENT DATA SECTION FOR THE SELECTED CLASS (BOTTOM PANEL)     */}
      {/* ========================================================================= */}
      {currentSelectedKelas && (
        <div
          className="bg-white rounded-3xl border-2 border-blue-500/40 shadow-xl shadow-blue-500/5 overflow-hidden transition-all scroll-mt-6"
          id="integrated-students-section"
        >
          {/* Header Panel for the Selected Class */}
          <div className="p-6 bg-linear-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-black bg-blue-500 text-white shadow-sm flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Data Siswa Terintegrasi</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-white/10 text-blue-200 border border-white/10">
                  Kode: {currentSelectedKelas.kode}
                </span>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-white/10 text-emerald-300 border border-white/10">
                  Jurusan: {currentSelectedKelas.jurusan || 'Umum'}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                <span>Daftar Siswa Kelas {currentSelectedKelas.nama}</span>
              </h2>

              <p className="text-xs text-slate-300 max-w-2xl">
                Wali Kelas: <strong className="text-white font-bold">{currentSelectedKelas.wali_kelas || 'Belum ditentukan'}</strong> • 
                Total Terdaftar: <strong className="text-emerald-400 font-bold">{studentsInSelectedKelas.length} Siswa</strong>
              </p>
            </div>

            {/* Quick Actions for Selected Class */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleOpenAddStudent(currentSelectedKelas)}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                id="btn-tambah-siswa-ke-kelas"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Siswa ke Kelas Ini</span>
              </button>

              <button
                onClick={() => handleExportPDF(currentSelectedKelas)}
                disabled={studentsInSelectedKelas.length === 0}
                className="px-3 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs transition-all border border-white/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                title="Cetak/Download PDF Siswa Kelas"
              >
                <FileText className="w-4 h-4 text-rose-400" />
                <span>PDF</span>
              </button>

              <button
                onClick={() => handleExportCSV(currentSelectedKelas)}
                disabled={studentsInSelectedKelas.length === 0}
                className="px-3 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs transition-all border border-white/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                title="Export Data Siswa CSV/Excel"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          {/* Class Quick Switcher Tabs */}
          <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Ganti Kelas:</span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {kelases.map((k) => {
                const isActive = currentSelectedKelas.id === k.id;
                const count = allStudents.filter(
                  (s) => s.kelas && s.kelas.trim().toLowerCase() === k.nama.trim().toLowerCase()
                ).length;

                return (
                  <button
                    key={k.id}
                    onClick={() => setSelectedKelasId(k.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                        : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-100 hover:text-blue-700'
                    }`}
                  >
                    <span>{k.nama}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-extrabold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search, Filter & Quick Stats inside Selected Class */}
          <div className="p-4 bg-white border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              {/* Search within class */}
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={`Cari siswa di kelas ${currentSelectedKelas.nama}...`}
                  value={studentSearchQuery}
                  onChange={(e) => setStudentSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {studentSearchQuery && (
                  <button
                    onClick={() => setStudentSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status Filter inside class */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setStudentStatusFilter('semua')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    studentStatusFilter === 'semua'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua ({studentsInSelectedKelas.length})
                </button>
                <button
                  onClick={() => setStudentStatusFilter('aktif')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    studentStatusFilter === 'aktif'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-emerald-700'
                  }`}
                >
                  Aktif ({studentsInSelectedKelas.filter((s) => s.status_akses !== 'pending').length})
                </button>
                <button
                  onClick={() => setStudentStatusFilter('pending')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    studentStatusFilter === 'pending'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-600 hover:text-amber-700'
                  }`}
                >
                  Pending ({studentsInSelectedKelas.filter((s) => s.status_akses === 'pending').length})
                </button>
              </div>
            </div>

            {/* Quick Activate Pending Button if any */}
            {studentsInSelectedKelas.some((s) => s.status_akses === 'pending') && (
              <button
                onClick={() => handleActivateAllInClass(currentSelectedKelas.nama)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <UserCheck className="w-4 h-4" />
                <span>Aktivasi Semua Pending</span>
              </button>
            )}
          </div>

          {/* Students Table for the Selected Class */}
          <div className="overflow-x-auto">
            {loadingStudents ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                <RefreshCw className="w-7 h-7 animate-spin mx-auto text-blue-500 mb-2" />
                <p className="font-semibold text-slate-600">Memuat data siswa kelas {currentSelectedKelas.nama}...</p>
              </div>
            ) : filteredStudentsInSelectedKelas.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 border border-blue-100 flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">
                    {studentSearchQuery
                      ? 'Tidak ada siswa yang cocok dengan pencarian'
                      : `Belum ada siswa yang terdaftar di kelas ${currentSelectedKelas.nama}`}
                  </h4>
                  <p className="text-slate-400 mt-1 max-w-md mx-auto">
                    {studentSearchQuery
                      ? 'Coba ganti kata kunci pencarian atau reset filter.'
                      : 'Klik tombol di bawah untuk menambahkan siswa langsung ke rombel kelas ini.'}
                  </p>
                </div>
                {!studentSearchQuery && (
                  <button
                    onClick={() => handleOpenAddStudent(currentSelectedKelas)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Tambah Siswa ke {currentSelectedKelas.nama}</span>
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider select-none">
                    <th className="px-4 py-3 text-center w-12 text-slate-400">No</th>
                    <th className="px-4 py-3">Nama Siswa</th>
                    <th className="px-4 py-3">NIS / NIP</th>
                    <th className="px-4 py-3">Email & Kontak</th>
                    <th className="px-4 py-3 text-center">Status Akses</th>
                    <th className="px-4 py-3 text-center w-48">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredStudentsInSelectedKelas.map((siswa, i) => (
                    <tr key={siswa.id} className="hover:bg-blue-50/40 transition-colors">
                      {/* No */}
                      <td className="px-4 py-3 text-center text-slate-400 font-mono text-[11px]">
                        {i + 1}
                      </td>

                      {/* Nama Siswa & Avatar */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-linear-to-br from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs">
                            {siswa.nama.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-900 text-xs sm:text-sm">{siswa.nama}</p>
                            {siswa.tags && siswa.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-0.5">
                                {siswa.tags.slice(0, 2).map((t) => (
                                  <span key={t} className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/60">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* NIS / NIP */}
                      <td className="px-4 py-3 font-mono font-bold text-slate-700">
                        {siswa.nis_nip}
                      </td>

                      {/* Email & Telepon */}
                      <td className="px-4 py-3 text-slate-600">
                        <div className="space-y-0.5 text-[11px]">
                          {siswa.email && (
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{siswa.email}</span>
                            </div>
                          )}
                          {siswa.nomor_telepon && (
                            <div className="flex items-center gap-1.5 text-slate-500">
                              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{siswa.nomor_telepon}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Status Akses & Quick Toggle */}
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleToggleStudentStatus(siswa)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                            siswa.status_akses === 'pending'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          }`}
                          title="Klik untuk mengubah status akses"
                        >
                          {siswa.status_akses === 'pending' ? (
                            <>
                              <ShieldAlert className="w-3 h-3 text-amber-600" />
                              <span>Pending</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span>Aktif</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Actions: Pindahkan Kelas & Hapus */}
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setMovingStudent(siswa);
                              setTargetKelasName(currentSelectedKelas.nama);
                            }}
                            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold flex items-center gap-1 border border-indigo-100 transition-colors cursor-pointer"
                            title="Pindahkan siswa ke kelas lain"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span>Pindah Kelas</span>
                          </button>

                          <button
                            onClick={() => setDeleteStudentConfirm(siswa)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                            title="Hapus Siswa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DEDICATED MODAL: LIHAT & KELOLA SISWA KELAS TERPILIH                      */}
      {/* ========================================================================= */}
      {isViewStudentsModalOpen && viewingStudentsKelas && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden relative">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-linear-to-r from-blue-700 via-indigo-700 to-blue-800 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0 border border-white/20 shadow-inner">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-white/20 text-blue-100">
                      Rombel Kelas
                    </span>
                    <span className="font-mono text-xs text-blue-200">
                      {viewingStudentsKelas.kode}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white tracking-tight mt-0.5">
                    Data Siswa Kelas {viewingStudentsKelas.nama}
                  </h3>
                  <p className="text-xs text-blue-100/80">
                    Wali Kelas: <strong>{viewingStudentsKelas.wali_kelas || 'Belum ditentukan'}</strong> • Jurusan: <strong>{viewingStudentsKelas.jurusan || 'Umum'}</strong>
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsViewStudentsModalOpen(false)}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-2xl text-white transition-colors cursor-pointer shrink-0"
                title="Tutup Modal"
                id="btn-close-modal-siswa"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Quick Filter & Actions Bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200/80 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shrink-0">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
                {/* Search */}
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder={`Cari siswa di ${viewingStudentsKelas.nama}...`}
                    value={modalStudentSearchQuery}
                    onChange={(e) => setModalStudentSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400"
                    id="input-search-modal-siswa"
                  />
                  {modalStudentSearchQuery && (
                    <button
                      onClick={() => setModalStudentSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Status Tabs */}
                <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl">
                  <button
                    onClick={() => setModalStudentStatusFilter('semua')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      modalStudentStatusFilter === 'semua'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua ({studentsInModalKelas.length})
                  </button>
                  <button
                    onClick={() => setModalStudentStatusFilter('aktif')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      modalStudentStatusFilter === 'aktif'
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-slate-600 hover:text-emerald-700'
                    }`}
                  >
                    Aktif ({studentsInModalKelas.filter((s) => s.status_akses !== 'pending').length})
                  </button>
                  <button
                    onClick={() => setModalStudentStatusFilter('pending')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      modalStudentStatusFilter === 'pending'
                        ? 'bg-white text-amber-700 shadow-xs'
                        : 'text-slate-600 hover:text-amber-700'
                    }`}
                  >
                    Pending ({studentsInModalKelas.filter((s) => s.status_akses === 'pending').length})
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    handleOpenAddStudent(viewingStudentsKelas);
                  }}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  id="btn-modal-tambah-siswa"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Siswa</span>
                </button>

                <button
                  onClick={() => handleExportPDF(viewingStudentsKelas)}
                  disabled={studentsInModalKelas.length === 0}
                  className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  title="Cetak Daftar Siswa Kelas Ini ke PDF"
                >
                  <FileText className="w-4 h-4 text-rose-500" />
                  <span>PDF</span>
                </button>

                <button
                  onClick={() => handleExportCSV(viewingStudentsKelas)}
                  disabled={studentsInModalKelas.length === 0}
                  className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  title="Download CSV / Excel Siswa Kelas Ini"
                >
                  <Download className="w-4 h-4 text-emerald-500" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {/* Modal Body - Student Table */}
            <div className="overflow-y-auto flex-1 p-0">
              {loadingStudents ? (
                <div className="p-16 text-center text-slate-400 text-xs">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500 mb-2" />
                  <p className="font-semibold text-slate-600">Memuat data siswa kelas {viewingStudentsKelas.nama}...</p>
                </div>
              ) : filteredStudentsInModalKelas.length === 0 ? (
                <div className="p-16 text-center text-slate-400 text-xs space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 border border-blue-100 flex items-center justify-center mx-auto">
                    <Users className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800">
                      {modalStudentSearchQuery
                        ? 'Tidak ada siswa yang cocok dengan pencarian'
                        : `Belum ada siswa yang terdaftar di kelas ${viewingStudentsKelas.nama}`}
                    </h4>
                    <p className="text-slate-400 mt-1 max-w-sm mx-auto">
                      {modalStudentSearchQuery
                        ? 'Coba ganti kata kunci pencarian Anda.'
                        : `Siswa yang ditugaskan ke kelas ${viewingStudentsKelas.nama} akan otomatis muncul di sini.`}
                    </p>
                  </div>
                  {!modalStudentSearchQuery && (
                    <button
                      onClick={() => handleOpenAddStudent(viewingStudentsKelas)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-xs transition-all shadow-md cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Daftarkan Siswa ke {viewingStudentsKelas.nama}</span>
                    </button>
                  )}
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider z-10 select-none">
                    <tr>
                      <th className="px-4 py-3 text-center w-12 text-slate-400">No</th>
                      <th className="px-4 py-3">Nama Siswa</th>
                      <th className="px-4 py-3">NIS / NIP</th>
                      <th className="px-4 py-3">Email & Kontak</th>
                      <th className="px-4 py-3 text-center">Status Akses</th>
                      <th className="px-4 py-3 text-center w-48">Aksi Siswa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredStudentsInModalKelas.map((siswa, i) => (
                      <tr key={siswa.id} className="hover:bg-blue-50/40 transition-colors">
                        {/* No */}
                        <td className="px-4 py-3.5 text-center text-slate-400 font-mono text-[11px]">
                          {i + 1}
                        </td>

                        {/* Nama Siswa & Avatar */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-linear-to-br from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs">
                              {siswa.nama.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-extrabold text-slate-900 text-xs sm:text-sm">{siswa.nama}</p>
                              {siswa.tags && siswa.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-0.5">
                                  {siswa.tags.slice(0, 2).map((t) => (
                                    <span key={t} className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/60">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* NIS / NIP */}
                        <td className="px-4 py-3.5 font-mono font-bold text-slate-700">
                          {siswa.nis_nip}
                        </td>

                        {/* Email & Kontak */}
                        <td className="px-4 py-3.5 text-slate-600">
                          <div className="space-y-0.5 text-[11px]">
                            {siswa.email && (
                              <div className="flex items-center gap-1.5 text-slate-600">
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{siswa.email}</span>
                              </div>
                            )}
                            {siswa.nomor_telepon && (
                              <div className="flex items-center gap-1.5 text-slate-500">
                                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{siswa.nomor_telepon}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Status Akses Button */}
                        <td className="px-4 py-3.5 text-center">
                          <button
                            onClick={() => handleToggleStudentStatus(siswa)}
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer shadow-xs ${
                              siswa.status_akses === 'pending'
                                ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            }`}
                            title="Klik untuk toggle status akses siswa"
                          >
                            {siswa.status_akses === 'pending' ? (
                              <>
                                <ShieldAlert className="w-3 h-3 text-amber-600" />
                                <span>Pending</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                <span>Aktif</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* Action: Pindahkan & Hapus */}
                        <td className="px-4 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => {
                                setMovingStudent(siswa);
                                setTargetKelasName(viewingStudentsKelas.nama);
                              }}
                              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold flex items-center gap-1 border border-indigo-100 transition-colors cursor-pointer"
                              title="Pindahkan siswa ini ke kelas lain"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              <span>Pindah Kelas</span>
                            </button>

                            <button
                              onClick={() => setDeleteStudentConfirm(siswa)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                              title="Hapus Siswa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <span className="font-semibold">
                Total Siswa Terdaftar:{' '}
                <strong className="text-slate-900">{studentsInModalKelas.length}</strong> Siswa
              </span>

              <button
                type="button"
                onClick={() => setIsViewStudentsModalOpen(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                Tutup Jendela
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD STUDENT TO SELECTED CLASS                                      */}
      {/* ========================================================================= */}
      {isAddStudentModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden space-y-5 p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Tambah Siswa ke {studentFormData.kelas || 'Kelas'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Siswa akan langsung terdaftar di rombel kelas ini
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsAddStudentModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleAddStudentSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Lengkap Siswa *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Muhammad Rizky Pratama"
                  value={studentFormData.nama}
                  onChange={(e) => setStudentFormData({ ...studentFormData, nama: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">NIS / NIP *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 20241001"
                    value={studentFormData.nis_nip}
                    onChange={(e) => setStudentFormData({ ...studentFormData, nis_nip: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kelas Terpilih</label>
                  <select
                    value={studentFormData.kelas}
                    onChange={(e) => setStudentFormData({ ...studentFormData, kelas: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none"
                  >
                    {kelases.map((k) => (
                      <option key={k.id} value={k.nama}>
                        {k.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Siswa *</label>
                <input
                  type="email"
                  required
                  placeholder="Contoh: siswa@sekolah.sch.id"
                  value={studentFormData.email}
                  onChange={(e) => setStudentFormData({ ...studentFormData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. WhatsApp / Telepon</label>
                  <input
                    type="tel"
                    placeholder="0812xxxxxxxx"
                    value={studentFormData.nomor_telepon}
                    onChange={(e) => setStudentFormData({ ...studentFormData, nomor_telepon: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Password Default</label>
                  <input
                    type="text"
                    placeholder="Default: 123456"
                    value={studentFormData.password}
                    onChange={(e) => setStudentFormData({ ...studentFormData, password: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddStudentModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition-all shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PINDAHKAN SISWA KE KELAS LAIN                                     */}
      {/* ========================================================================= */}
      {movingStudent && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden space-y-4 p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">Pindahkan Siswa Kelas</h3>
              </div>
              <button
                onClick={() => setMovingStudent(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs">
              <p className="text-slate-500 font-medium">Siswa yang dipindahkan:</p>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">{movingStudent.nama}</p>
              <p className="font-mono text-[11px] text-slate-500">NIS: {movingStudent.nis_nip}</p>
              <p className="text-[11px] text-blue-700 font-bold mt-1">Kelas Saat Ini: {movingStudent.kelas || '-'}</p>
            </div>

            <form onSubmit={handleMoveStudentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Pilih Kelas Tujuan *</label>
                <select
                  required
                  value={targetKelasName}
                  onChange={(e) => setTargetKelasName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="" disabled>-- Pilih Kelas Tujuan --</option>
                  {kelases.map((k) => (
                    <option key={k.id} value={k.nama}>
                      {k.nama} ({k.jurusan || 'Umum'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMovingStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!targetKelasName}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Pindahkan Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT KELAS                                                   */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden space-y-5 p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <School className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {editingKelas ? 'Edit Informasi Kelas' : 'Tambah Kelas Baru'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Isi detail rincian rombel & kelas target ujian
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmitKelas} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kode Kelas *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: XII-IPA-1"
                    value={formData.kode}
                    onChange={(e) => setFormData({ ...formData, kode: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Kelas *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: XII IPA 1"
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Jurusan / Kelompok Peminatan</label>
                  <div className="flex items-center gap-1">
                    {['MIPA', 'IPS', 'Bahasa', 'Umum'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setFormData({ ...formData, jurusan: tag })}
                        className="text-[10px] font-bold text-blue-600 hover:bg-blue-50 px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        +{tag}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Contoh: MIPA / IPS / Kejuruan / Umum"
                  value={formData.jurusan}
                  onChange={(e) => setFormData({ ...formData, jurusan: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Wali Kelas</label>
                <input
                  type="text"
                  placeholder="Contoh: Drs. H. Mulyadi, M.Pd."
                  value={formData.wali_kelas}
                  onChange={(e) => setFormData({ ...formData, wali_kelas: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi / Catatan Kelas</label>
                <textarea
                  rows={2}
                  placeholder="Catatan tambahan mengenai rombel kelas ini..."
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition-all shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  {editingKelas ? 'Simpan Perubahan' : 'Tambah Kelas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Delete Kelas Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-center">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Hapus Kelas Ini?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tindakan ini akan menghapus data rombel kelas dari sistem. Siswa yang saat ini ada di kelas tersebut tidak akan terhapus.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteKelas(deleteConfirmId)}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md shadow-rose-500/20 cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Delete Student Dialog */}
      {deleteStudentConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-center">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Hapus Siswa Ini?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Yakin ingin menghapus <strong>{deleteStudentConfirm.nama}</strong> ({deleteStudentConfirm.nis_nip}) dari sistem sekolah?
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteStudentConfirm(null)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteStudent(deleteStudentConfirm.id)}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md shadow-rose-500/20 cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
