import React, { useEffect, useState } from 'react';
import { KategoriProgramUnggulan, ProgramUnggulan } from '../../types';
import { INITIAL_KATEGORI_PROGRAM_UNGGULAN, INITIAL_PROGRAM_UNGGULAN } from '../../lib/initialData';
import { KelolaKategoriQuickFilter } from './KelolaKategoriQuickFilter';
import {
  Sparkles,
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  Eye,
  CheckCircle2,
  XCircle,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Link as LinkIcon,
  Tag,
  Layers,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  AlertCircle,
  Check,
  GraduationCap,
  Award,
  BookOpen,
  Target,
  Rocket,
  SlidersHorizontal,
  LayoutList,
} from 'lucide-react';

const PRESET_BADGES = [
  '🔥 Program Terpopuler',
  '⭐ Bergaransi Nilai Unggul',
  '🎯 Terarah & Terstruktur',
  '🏆 Tingkat Kelulusan 94.8%',
  '🚀 Jalur Prestasi & Tes Akademik',
  '💎 Kelas Eksklusif Karantina',
  '⚡ Paket Kilat & Bedah Soal',
];

const PRESET_IMAGES = [
  {
    label: 'Mahasiswa Belajar Bersama',
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
  },
  {
    label: 'Siswa Menulis & Belajar',
    url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop&q=80',
  },
  {
    label: 'Ujian Komputer CBT',
    url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80',
  },
  {
    label: 'Kampus & Wisuda PTN',
    url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80',
  },
  {
    label: 'Ruang Kelas Inspiratif',
    url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=80',
  },
  {
    label: 'Perpustakaan & Buku',
    url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80',
  },
];

const PRESET_THEMES = [
  { label: '🚫 Tanpa Gradien (Clean Poster / Foto Asli)', value: 'none', bg: 'bg-slate-200' },
  { label: 'Biru - Indigo (SNBT)', value: 'from-blue-600 to-indigo-700', bg: 'bg-blue-600' },
  { label: 'Zamrud - Teal (TKA)', value: 'from-emerald-600 to-teal-700', bg: 'bg-emerald-600' },
  { label: 'Amber - Orange (Sukses Ujian)', value: 'from-amber-600 to-orange-700', bg: 'bg-amber-600' },
  { label: 'Ungu - Indigo (Lolos PTN)', value: 'from-purple-600 to-indigo-800', bg: 'bg-purple-600' },
  { label: 'Rose - Pink (Sekolah Impian)', value: 'from-rose-600 to-pink-700', bg: 'bg-rose-600' },
  { label: 'Slate - Dark Blue', value: 'from-slate-800 to-blue-900', bg: 'bg-slate-800' },
];

export const KelolaProgramUnggulan: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'programs' | 'categories'>('programs');
  const [programList, setProgramList] = useState<ProgramUnggulan[]>([]);
  const [categoryList, setCategoryList] = useState<KategoriProgramUnggulan[]>(INITIAL_KATEGORI_PROGRAM_UNGGULAN);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Modal State for Add / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    judul: '',
    subjudul: '',
    kategori: 'SNBT',
    badge: '🔥 Program Terpopuler',
    deskripsi: '',
    gambar_url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
    fiturText: 'Simulasi CBT Sistem IRT\nBank Soal Prediktif Terlengkap\nKonsultasi Rasionalisasi Jurusan\nVideo Bedah Soal & Tips Cepat',
    link_pendaftaran: 'https://wa.me/?text=Halo%20Admin,%20saya%20tertarik%20mendaftar%20program%20ini',
    teks_tombol: 'Daftar Program Sekarang',
    warna_tema: 'none',
    status_aktif: true,
    urutan: 1,
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete modal state
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<ProgramUnggulan | null>(null);
  const [previewItem, setPreviewItem] = useState<ProgramUnggulan | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resProg, resCat] = await Promise.all([
        fetch('/api/program-unggulan').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/kategori-program-unggulan').then((r) => (r.ok ? r.json() : null)),
      ]);
      if (Array.isArray(resProg)) {
        setProgramList(resProg);
      }
      if (Array.isArray(resCat) && resCat.length > 0) {
        setCategoryList(resCat);
      }
    } catch (err) {
      console.error('Failed fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const sortedCategories = [...categoryList].sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormData({
      judul: '',
      subjudul: '',
      kategori: categoryList.length > 0 ? categoryList[0].nama : 'SNBT',
      badge: '🔥 Program Terpopuler',
      deskripsi: '',
      gambar_url: PRESET_IMAGES[0].url,
      fiturText: 'Simulasi CBT Sistem IRT\nBank Soal Prediktif Terlengkap\nKonsultasi Rasionalisasi Jurusan\nVideo Bedah Soal & Tips Cepat',
      link_pendaftaran: 'https://wa.me/?text=Halo%20Admin,%20saya%20tertarik%20mendaftar%20program%20ini',
      teks_tombol: 'Daftar Program Sekarang',
      warna_tema: 'none',
      status_aktif: true,
      urutan: programList.length + 1,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEditModal = (prog: ProgramUnggulan) => {
    setEditingId(prog.id);
    setFormData({
      judul: prog.judul,
      subjudul: prog.subjudul || '',
      kategori: prog.kategori,
      badge: prog.badge || '⭐ Program Pilihan',
      deskripsi: prog.deskripsi,
      gambar_url: prog.gambar_url,
      fiturText: Array.isArray(prog.fitur) ? prog.fitur.join('\n') : '',
      link_pendaftaran: prog.link_pendaftaran || '',
      teks_tombol: prog.teks_tombol || 'Daftar Program',
      warna_tema: prog.warna_tema || 'from-blue-600 to-indigo-700',
      status_aktif: prog.status_aktif,
      urutan: prog.urutan || 1,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim()) {
      setFormError('Judul program wajib diisi');
      return;
    }
    if (!formData.deskripsi.trim()) {
      setFormError('Deskripsi program wajib diisi');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const fiturArray = formData.fiturText
      .split('\n')
      .map((f) => f.trim().replace(/^[-*•]\s*/, ''))
      .filter(Boolean);

    const payload = {
      judul: formData.judul.trim(),
      subjudul: formData.subjudul.trim() || undefined,
      kategori: formData.kategori.trim().toUpperCase(),
      badge: formData.badge.trim() || undefined,
      deskripsi: formData.deskripsi.trim(),
      gambar_url: formData.gambar_url.trim() || PRESET_IMAGES[0].url,
      fitur: fiturArray,
      link_pendaftaran: formData.link_pendaftaran.trim(),
      teks_tombol: formData.teks_tombol.trim() || 'Daftar Program',
      warna_tema: formData.warna_tema,
      status_aktif: formData.status_aktif,
      urutan: Number(formData.urutan) || 1,
    };

    try {
      const url = editingId ? `/api/program-unggulan/${editingId}` : '/api/program-unggulan';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Gagal menyimpan program');
      }

      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'Terjadi kesalahan sistem saat menyimpan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (prog: ProgramUnggulan) => {
    try {
      const res = await fetch(`/api/program-unggulan/${prog.id}/toggle`, {
        method: 'PATCH',
      });
      if (res.ok) {
        setProgramList((prev) =>
          prev.map((p) => (p.id === prog.id ? { ...p, status_aktif: !p.status_aktif } : p))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProgram = async () => {
    if (!deleteConfirmItem) return;
    try {
      const res = await fetch(`/api/program-unggulan/${deleteConfirmItem.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setProgramList((prev) => prev.filter((p) => p.id !== deleteConfirmItem.id));
        setDeleteConfirmItem(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= programList.length) return;

    const updated = [...programList];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    // Reassign urutan 1..N
    const reorderedPayload = updated.map((item, idx) => ({
      id: item.id,
      urutan: idx + 1,
    }));

    // Optimistic update
    setProgramList(
      updated.map((item, idx) => ({
        ...item,
        urutan: idx + 1,
      }))
    );

    try {
      await fetch('/api/program-unggulan/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: reorderedPayload }),
      });
    } catch (err) {
      console.error('Failed saving new order:', err);
      fetchData();
    }
  };

  // Filtered List
  const filteredList = programList.filter((p) => {
    const matchesCat =
      selectedCategory === 'all' ||
      p.kategori.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchesSearch =
      !searchQuery ||
      p.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.subjudul && p.subjudul.toLowerCase().includes(searchQuery.toLowerCase())) ||
      p.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.kategori.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.badge && p.badge.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const activeCount = programList.filter((p) => p.status_aktif).length;

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded-full text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Pusat Kontrol Program Unggulan & Quick Filter</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Kelola Master Program Unggulan
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Atur paket bimbingan (SNBT, TKA, Sukses Ujian, Lolos PTN, Sekolah Impian), poster foto, tombol pendaftaran, dan sesuaikan urutan menu search quick filter di halaman beranda.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Muat Ulang Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          {activeTab === 'programs' ? (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Program Baru</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('programs')}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <LayoutList className="w-4 h-4" />
              <span>Kembali ke Daftar Program</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('programs')}
          className={`px-4 py-2.5 text-xs font-extrabold rounded-t-xl transition-all cursor-pointer flex items-center gap-2 border-t border-x ${
            activeTab === 'programs'
              ? 'bg-white text-blue-700 border-slate-200/80 shadow-xs -mb-px'
              : 'bg-slate-100/70 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border-transparent'
          }`}
        >
          <LayoutList className="w-4 h-4" />
          <span>Daftar Program Unggulan</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              activeTab === 'programs' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {programList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2.5 text-xs font-extrabold rounded-t-xl transition-all cursor-pointer flex items-center gap-2 border-t border-x ${
            activeTab === 'categories'
              ? 'bg-white text-blue-700 border-slate-200/80 shadow-xs -mb-px'
              : 'bg-slate-100/70 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border-transparent'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Kelola Kategori & Urutan Quick Filter</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              activeTab === 'categories' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {categoryList.length}
          </span>
        </button>
      </div>

      {activeTab === 'categories' ? (
        <KelolaKategoriQuickFilter
          categories={categoryList}
          programs={programList}
          onRefresh={fetchData}
          onSelectTabProgram={() => setActiveTab('programs')}
        />
      ) : (
        <>
          {/* Stats Summary Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500">Total Program Terdaftar</span>
                <div className="text-2xl font-black text-slate-900 mt-0.5">{programList.length}</div>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <Layers className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500">Status Aktif (Tampil di Slide)</span>
                <div className="text-2xl font-black text-emerald-600 mt-0.5">{activeCount}</div>
              </div>
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div
              className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-blue-300 transition-colors"
              onClick={() => setActiveTab('categories')}
              title="Klik untuk mengelola kategori & urutan"
            >
              <div>
                <span className="text-xs font-bold text-slate-500">Kategori Quick Filter</span>
                <div className="text-2xl font-black text-indigo-600 mt-0.5">
                  {categoryList.length}
                </div>
              </div>
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Tag className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Filter and Search Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="relative w-full md:w-80 shrink-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari program (SNBT, TKA, PTN, deskripsi, dll)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-blue-500 transition-all"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                    selectedCategory === 'all'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Semua ({programList.length})
                </button>
                {sortedCategories.map((cat) => {
                  const count = programList.filter((p) =>
                    p.kategori.toLowerCase().includes(cat.nama.toLowerCase())
                  ).length;
                  const isSelected = selectedCategory.toLowerCase() === cat.nama.toLowerCase();

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.nama)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{cat.nama}</span>
                      {count > 0 && (
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                            isSelected ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setActiveTab('categories')}
                  className="px-2.5 py-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-xl whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer shrink-0 ml-1"
                  title="Kelola & Atur Urutan Kategori"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Atur Urutan</span>
                </button>
              </div>
            </div>
          </div>

          {/* Program Cards Grid / List */}
          {loading ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200/80 shadow-xs text-center">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-xs font-bold text-slate-600">Memuat data program unggulan...</p>
            </div>
          ) : filteredList.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200/80 shadow-xs text-center">
              <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">Tidak ada program yang sesuai</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Coba sesuaikan kata kunci pencarian atau filter kategori, atau tambahkan program unggulan baru.
              </p>
              <button
                onClick={handleOpenAddModal}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Program Baru</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredList.map((prog, index) => (
                <div
                  key={prog.id}
                  className={`bg-white rounded-2xl border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                    prog.status_aktif ? 'border-slate-200/90' : 'border-slate-200 bg-slate-50/70 opacity-80'
                  }`}
                >
                  {/* Card Image Banner */}
                  <div className="relative h-44 overflow-hidden bg-slate-900 group">
                    <img
                      src={prog.gambar_url}
                      alt={prog.judul}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e: any) => {
                        e.target.src = PRESET_IMAGES[0].url;
                      }}
                    />
                    {/* Optional Color Gradient (Disabled if 'none') */}
                    {prog.warna_tema && prog.warna_tema !== 'none' && (
                      <div className={`absolute inset-0 bg-linear-to-t ${prog.warna_tema} opacity-65 mix-blend-multiply`} />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                    {/* Top Floating Badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 bg-white/90 backdrop-blur-md text-slate-900 rounded-lg text-[10px] font-black tracking-tight shadow-xs uppercase">
                          {prog.kategori}
                        </span>
                        {prog.warna_tema === 'none' && (
                          <span className="px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-slate-200 border border-white/20 rounded-md text-[9px] font-bold">
                            Clean Poster
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 bg-black/50 backdrop-blur-md text-white rounded-md text-[10px] font-mono font-bold">
                          #{prog.urutan || index + 1}
                        </span>
                        <button
                          onClick={() => handleToggleActive(prog)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                            prog.status_aktif
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-700 text-slate-200'
                          }`}
                          title="Klik untuk ubah status tampil"
                        >
                          {prog.status_aktif ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </div>
                    </div>

                    {/* Bottom Overlay Title & Badge */}
                    <div className="absolute bottom-3 left-3 right-3">
                      {prog.badge && (
                        <div className="inline-block px-2 py-0.5 bg-amber-400 text-amber-950 font-black text-[10px] rounded-md mb-1 shadow-xs">
                          {prog.badge}
                        </div>
                      )}
                      <h3 className="text-white font-extrabold text-sm leading-snug drop-shadow-xs line-clamp-2">
                        {prog.judul}
                      </h3>
                    </div>
                  </div>

                  {/* Card Body Details */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      {prog.subjudul && (
                        <p className="text-[11px] font-bold text-blue-700 leading-tight">
                          {prog.subjudul}
                        </p>
                      )}
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {prog.deskripsi}
                      </p>

                      {/* Highlights Bullet List */}
                      {Array.isArray(prog.fitur) && prog.fitur.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 space-y-1">
                          <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                            Fitur Unggulan:
                          </div>
                          <div className="space-y-1">
                            {prog.fitur.slice(0, 3).map((f, fIdx) => (
                              <div key={fIdx} className="flex items-center gap-1.5 text-[11px] text-slate-700">
                                <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span className="truncate">{f}</span>
                              </div>
                            ))}
                            {prog.fitur.length > 3 && (
                              <div className="text-[10px] text-blue-600 font-semibold pl-4.5">
                                +{prog.fitur.length - 3} fitur lainnya
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* CTA Button Preview & Target Link */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium truncate max-w-[180px]">
                          {prog.link_pendaftaran || 'WhatsApp / Link Pendaftaran'}
                        </span>
                        {prog.link_pendaftaran && (
                          <a
                            href={prog.link_pendaftaran}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 font-bold shrink-0"
                          >
                            <span>Coba Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <div className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-2xs">
                        <span>{prog.teks_tombol || 'Daftar Program'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                    {/* Reorder Buttons */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(index, 'up')}
                        disabled={index === 0}
                        className="p-1.5 text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-100 disabled:opacity-30 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                        title="Geser Urutan Naik"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(index, 'down')}
                        disabled={index === programList.length - 1}
                        className="p-1.5 text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-100 disabled:opacity-30 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                        title="Geser Urutan Turun"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Edit, Preview, Delete */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(prog)}
                        className="p-1.5 text-slate-600 hover:text-blue-600 bg-white hover:bg-blue-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                        title="Preview Detail Program"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(prog)}
                        className="px-2.5 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmItem(prog)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                        title="Hapus Program"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-black">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {editingId ? 'Edit Program Unggulan' : 'Tambah Program Unggulan Baru'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Konfigurasi konten, visual, tombol aksi, dan link tujuan pendaftaran
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProgram} className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Judul & Subjudul */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <span>Judul Program Unggulan</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Intensif Sukses SNBT & UTBK 2026"
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Subjudul / Tagline Singkat</label>
                <input
                  type="text"
                  placeholder="Contoh: Bimbingan Penalaran Matematika, Literasi Bahasa & TPS Terlengkap"
                  value={formData.subjudul}
                  onChange={(e) => setFormData({ ...formData, subjudul: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                />
              </div>

              {/* Kategori & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Kategori Program</label>
                  <input
                    type="text"
                    placeholder="Contoh: SNBT, TKA, LOLOS PTN"
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  />
                  {/* Category Quick Chips */}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(sortedCategories.length > 0
                      ? sortedCategories.map((c) => c.nama)
                      : INITIAL_KATEGORI_PROGRAM_UNGGULAN.map((c) => c.nama)
                    ).map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setFormData({ ...formData, kategori: cat })}
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold border transition-colors cursor-pointer ${
                          formData.kategori.toUpperCase() === cat.toUpperCase()
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Badge Label Khusus</label>
                  <input
                    type="text"
                    placeholder="Contoh: 🔥 Terpopuler, ⭐ Bergaransi"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  />
                  {/* Badge Quick Chips */}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {PRESET_BADGES.slice(0, 3).map((bdg) => (
                      <button
                        type="button"
                        key={bdg}
                        onClick={() => setFormData({ ...formData, badge: bdg })}
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold border transition-colors cursor-pointer ${
                          formData.badge === bdg
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {bdg}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Deskripsi */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <span>Deskripsi Lengkap Program</span>
                  <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Jelaskan kurikulum, target capaian, dan keunggulan program bimbingan..."
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500 leading-relaxed"
                  required
                />
              </div>

              {/* Gambar Program URL & Presets */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>Gambar Poster / Foto Program (URL)</span>
                  </span>
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.gambar_url}
                  onChange={(e) => setFormData({ ...formData, gambar_url: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                />

                {/* Preset image thumbnails picker */}
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">Pilih dari Foto Preset Pendidikan:</div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {PRESET_IMAGES.map((img, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setFormData({ ...formData, gambar_url: img.url })}
                        className={`group relative h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                          formData.gambar_url === img.url
                            ? 'border-blue-600 ring-2 ring-blue-500/30'
                            : 'border-slate-200 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 group-hover:bg-black/10 flex items-center justify-center">
                          {formData.gambar_url === img.url && (
                            <Check className="w-4 h-4 text-white bg-blue-600 rounded-full p-0.5 shadow-md" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Fitur-Fitur Keunggulan (List 1 baris per fitur) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Poin Fitur Unggulan (Tulis 1 poin per baris)</span>
                  <span className="text-[11px] text-slate-400 font-normal">Tekan Enter untuk poin baru</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Simulasi CBT Sistem IRT Nasional&#10;Bank Soal Prediktif Lengkap&#10;Konsultasi Rasionalisasi Jurusan PTN&#10;Video Pembahasan & Tips Trik Cepat"
                  value={formData.fiturText}
                  onChange={(e) => setFormData({ ...formData, fiturText: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                />
              </div>

              {/* Link Pendaftaran & Teks Tombol */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <LinkIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>Link Tujuan Pendaftaran / WA</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://wa.me/62812... atau link formulir"
                    value={formData.link_pendaftaran}
                    onChange={(e) => setFormData({ ...formData, link_pendaftaran: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Teks Tombol Aksi (CTA)</label>
                  <input
                    type="text"
                    placeholder="Contoh: Daftar Program SNBT"
                    value={formData.teks_tombol}
                    onChange={(e) => setFormData({ ...formData, teks_tombol: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Pengaturan Gradien Warna Poster & Urutan & Status */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      <span>Efek Gradien Warna Poster</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Aktifkan untuk memberi nuansa warna tema, atau nonaktifkan untuk poster clean (foto asli).
                    </p>
                  </div>

                  {/* Toggle Aktif / Nonaktif Gradien */}
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors shadow-2xs">
                    <input
                      type="checkbox"
                      checked={formData.warna_tema !== 'none' && Boolean(formData.warna_tema)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData({ ...formData, warna_tema: 'from-blue-600 to-indigo-700' });
                        } else {
                          setFormData({ ...formData, warna_tema: 'none' });
                        }
                      }}
                      className="w-4 h-4 text-blue-600 rounded-md focus:ring-blue-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      {formData.warna_tema !== 'none' && Boolean(formData.warna_tema)
                        ? 'Gradien Aktif'
                        : 'Gradien Nonaktif (Clean)'}
                    </span>
                  </label>
                </div>

                {/* Theme Selector & Quick Chips */}
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">Pilihan Tema Gradien</label>
                      <select
                        value={formData.warna_tema || 'none'}
                        onChange={(e) => setFormData({ ...formData, warna_tema: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500"
                      >
                        {PRESET_THEMES.map((theme) => (
                          <option key={theme.value} value={theme.value}>
                            {theme.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">Preset Cepat Tema:</label>
                      <div className="flex flex-wrap gap-1">
                        {PRESET_THEMES.map((theme) => (
                          <button
                            key={theme.value}
                            type="button"
                            onClick={() => setFormData({ ...formData, warna_tema: theme.value })}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                              (formData.warna_tema || 'none') === theme.value
                                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {theme.value === 'none' ? '🚫 Clean' : theme.label.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Real-time Mini Live Preview of Poster in Modal */}
                  <div className="pt-2">
                    <div className="text-[11px] font-bold text-slate-500 mb-1 flex items-center justify-between">
                      <span>Pratinjau Poster:</span>
                      <span className="text-[10px] text-blue-600 font-semibold">
                        {formData.warna_tema === 'none'
                          ? '✨ Foto Bersih (Clean - Tanpa Gradien)'
                          : '🎨 Gradien Warna Aktif'}
                      </span>
                    </div>
                    <div className="relative h-28 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shadow-inner">
                      <img
                        src={formData.gambar_url || PRESET_IMAGES[0].url}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e: any) => {
                          e.target.src = PRESET_IMAGES[0].url;
                        }}
                      />
                      {formData.warna_tema && formData.warna_tema !== 'none' && (
                        <div
                          className={`absolute inset-0 bg-linear-to-t ${formData.warna_tema} opacity-65 mix-blend-multiply transition-all`}
                        />
                      )}
                      <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                      <div className="absolute top-2 left-2 flex items-center gap-1">
                        <span className="px-2 py-0.5 bg-white/90 text-slate-900 rounded-md text-[9px] font-black uppercase">
                          {formData.kategori || 'KATEGORI'}
                        </span>
                        {formData.warna_tema === 'none' && (
                          <span className="px-2 py-0.5 bg-slate-900/80 text-emerald-400 border border-emerald-400/30 rounded-md text-[9px] font-bold">
                            Clean Poster
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-2 left-2 right-2">
                        {formData.badge && (
                          <span className="inline-block px-1.5 py-0.5 bg-amber-400 text-amber-950 rounded text-[9px] font-black uppercase mb-0.5">
                            {formData.badge}
                          </span>
                        )}
                        <div className="text-white text-xs font-extrabold truncate">
                          {formData.judul || 'Judul Program Unggulan'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Urutan & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Nomor Urutan Slide</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.urutan}
                    onChange={(e) => setFormData({ ...formData, urutan: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Status Tampil</label>
                  <div className="flex items-center gap-2 h-10">
                    <label className="flex items-center gap-2 cursor-pointer bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl w-full">
                      <input
                        type="checkbox"
                        checked={formData.status_aktif}
                        onChange={(e) => setFormData({ ...formData, status_aktif: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded-md focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-700">Aktifkan di Beranda & Siswa</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-500/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{editingId ? 'Simpan Perubahan' : 'Terbitkan Program'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="relative h-48 bg-slate-900">
              <img
                src={previewItem.gambar_url}
                alt={previewItem.judul}
                className="w-full h-full object-cover"
              />
              {previewItem.warna_tema && previewItem.warna_tema !== 'none' && (
                <div className={`absolute inset-0 bg-linear-to-t ${previewItem.warna_tema} opacity-70 mix-blend-multiply`} />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-slate-950 via-slate-950/20 to-transparent" />
              
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="absolute top-3 right-3 p-1.5 bg-black/40 hover:bg-black/70 text-white rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute bottom-3 left-4 right-4 text-white">
                <span className="px-2 py-0.5 bg-amber-400 text-amber-950 rounded-md text-[10px] font-black uppercase inline-block mb-1">
                  {previewItem.badge || previewItem.kategori}
                </span>
                <h3 className="text-lg font-black leading-tight">{previewItem.judul}</h3>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {previewItem.subjudul && (
                <p className="text-xs font-bold text-blue-600">{previewItem.subjudul}</p>
              )}
              <p className="text-xs text-slate-600 leading-relaxed">{previewItem.deskripsi}</p>

              {Array.isArray(previewItem.fitur) && previewItem.fitur.length > 0 && (
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-2">
                  <div className="text-xs font-extrabold text-slate-800">Fasilitas & Keunggulan:</div>
                  <div className="space-y-1.5">
                    {previewItem.fitur.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Tutup Preview
                </button>
                {previewItem.link_pendaftaran && (
                  <a
                    href={previewItem.link_pendaftaran}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20"
                  >
                    <span>{previewItem.teks_tombol || 'Daftar Sekarang'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus Program Unggulan?
              </h3>
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin menghapus program{' '}
                <span className="font-bold text-slate-800">"{deleteConfirmItem.judul}"</span>? Program ini tidak akan tampil lagi pada slide beranda.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteProgram}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/20 transition-all cursor-pointer"
              >
                Ya, Hapus Program
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
