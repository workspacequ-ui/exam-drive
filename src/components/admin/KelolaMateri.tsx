import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Kelas, Materi, TipeMateri } from '../../types';
import { transformGoogleDriveUrl } from '../../lib/utils';
import {
  BookOpen,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Check,
  FileText,
  Video,
  Presentation,
  Link as LinkIcon,
  Download,
  ExternalLink,
  Eye,
  AlertCircle,
  Filter,
  GraduationCap,
  Sparkles,
  UserCheck,
} from 'lucide-react';

export const KelolaMateri: React.FC = () => {
  const { user } = useAuth();
  const [materiList, setMateriList] = useState<Materi[]>([]);
  const [kelases, setKelases] = useState<Kelas[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');

  // Modal State for Add / Edit
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    judul: '',
    deskripsi: '',
    tipe_materi: 'pdf' as TipeMateri,
    link_url: '',
    mata_pelajaran: '',
    kelas_target: 'Semua Kelas',
    author_nama: 'Admin Pengajar',
  });
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Preview Modal State
  const [previewMateri, setPreviewMateri] = useState<Materi | null>(null);

  const fetchMateri = async () => {
    setLoading(true);
    try {
      const url =
        user?.role === 'guru'
          ? `/api/materi?guru_id=${user.id}`
          : '/api/materi';
      const [resMateri, resKelas] = await Promise.all([
        fetch(url),
        fetch('/api/kelas'),
      ]);
      const data = await resMateri.json();
      const dataKelas = await resKelas.json();
      setMateriList(Array.isArray(data) ? data : []);
      setKelases(Array.isArray(dataKelas) ? dataKelas : []);
    } catch (err) {
      console.error('Gagal memuat materi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMateri();
  }, [user]);

  const handleOpenAddModal = () => {
    setEditingId(null);
    const defaultClass =
      user?.role === 'guru' && Array.isArray(user.kelas_ajar) && user.kelas_ajar.length > 0
        ? user.kelas_ajar[0]
        : 'Semua Kelas';

    setFormData({
      judul: '',
      deskripsi: '',
      tipe_materi: 'pdf',
      link_url: '',
      mata_pelajaran: user?.mata_pelajaran || '',
      kelas_target: defaultClass,
      author_nama: user?.nama || 'Admin Pengajar',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEditModal = (mat: Materi) => {
    setEditingId(mat.id);
    setFormData({
      judul: mat.judul,
      deskripsi: mat.deskripsi || '',
      tipe_materi: mat.tipe_materi,
      link_url: mat.link_url,
      mata_pelajaran: mat.mata_pelajaran,
      kelas_target: mat.kelas_target,
      author_nama: mat.author_nama || user?.nama || 'Admin Pengajar',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.link_url.trim() || !formData.mata_pelajaran.trim()) {
      setFormError('Judul, Tautan URL, dan Mata Pelajaran wajib diisi!');
      return;
    }

    setSubmitting(true);
    setFormError('');

    // Transform drive url if applicable
    let transformedUrl = formData.link_url.trim();
    if (formData.tipe_materi === 'pdf' && transformedUrl.includes('drive.google.com')) {
      transformedUrl = transformGoogleDriveUrl(transformedUrl);
    }

    try {
      const isEdit = Boolean(editingId);
      const url = isEdit ? `/api/materi/${editingId}` : '/api/materi';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          link_url: transformedUrl,
          author_id: user?.id,
          author_nama: formData.author_nama || user?.nama || 'Guru Pengajar',
          author_role: user?.role || 'guru',
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        setFormError(result.message || 'Gagal menyimpan materi');
        setSubmitting(false);
        return;
      }

      setShowModal(false);
      fetchMateri();
    } catch (err) {
      setFormError('Terjadi kesalahan koneksi ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMateri = async (mat: Materi) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus materi "${mat.judul}"?`)) return;

    try {
      const res = await fetch(`/api/materi/${mat.id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMateri();
      } else {
        alert('Gagal menghapus materi.');
      }
    } catch (err) {
      console.error('Error deleting materi:', err);
    }
  };

  // Helper render type badge & icon
  const renderTypeBadge = (tipe: TipeMateri) => {
    switch (tipe) {
      case 'pdf':
        return (
          <span className="px-2.5 py-1 bg-rose-50 text-rose-700 font-bold rounded-lg border border-rose-100 flex items-center gap-1 inline-flex text-[11px]">
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            <span>Dokumen PDF</span>
          </span>
        );
      case 'ppt':
        return (
          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-bold rounded-lg border border-amber-100 flex items-center gap-1 inline-flex text-[11px]">
            <Presentation className="w-3.5 h-3.5 text-amber-600" />
            <span>Slide PPT</span>
          </span>
        );
      case 'video':
        return (
          <span className="px-2.5 py-1 bg-purple-50 text-purple-700 font-bold rounded-lg border border-purple-100 flex items-center gap-1 inline-flex text-[11px]">
            <Video className="w-3.5 h-3.5 text-purple-600" />
            <span>Video Pembelajaran</span>
          </span>
        );
      case 'link':
      default:
        return (
          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-bold rounded-lg border border-blue-100 flex items-center gap-1 inline-flex text-[11px]">
            <LinkIcon className="w-3.5 h-3.5 text-blue-600" />
            <span>Tautan Web</span>
          </span>
        );
    }
  };

  // Filtered List
  const filteredMateri = materiList.filter((m) => {
    const matchesSearch =
      (m.judul || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.mata_pelajaran || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.kelas_target || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.deskripsi || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = selectedTypeFilter === 'all' || m.tipe_materi === selectedTypeFilter;

    let matchesClass = true;
    if (selectedClassFilter !== 'all') {
      matchesClass =
        !m.kelas_target ||
        m.kelas_target === 'Semua Kelas' ||
        m.kelas_target.toUpperCase().includes((selectedClassFilter || '').toUpperCase());
    }

    return matchesSearch && matchesType && matchesClass;
  });

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-blue-600" />
              {user?.role === 'guru' ? 'Materi Pembelajaran Saya' : 'Pengelola Materi Pembelajaran'}
            </h1>
            {user?.role === 'guru' && (
              <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-black rounded-full border border-indigo-200 flex items-center gap-1">
                <UserCheck className="w-3 h-3 text-indigo-600" />
                {user.nama} ({user.mata_pelajaran || 'Guru'})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {user?.role === 'guru'
              ? `Menampilkan materi pembelajaran yang dibuat oleh ${user.nama} untuk siswa di kelas binaan.`
              : 'Publikasikan modul PDF, slide PPT, video pembelajaran, dan artikel tautan sesuai jenjang kelas siswa.'}
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Materi Baru</span>
        </button>
      </div>

      {/* SEARCH & FILTERS BAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Cari judul, mapel, atau kata kunci..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Filter Tipe */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 text-xs font-semibold">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-slate-700 font-semibold cursor-pointer"
            >
              <option value="all">Semua Jenis Format</option>
              <option value="pdf">Dokumen PDF</option>
              <option value="ppt">Slide PPT</option>
              <option value="video">Video Pembelajaran</option>
              <option value="link">Tautan Web</option>
            </select>
          </div>

          {/* Filter Kelas */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 text-xs font-semibold">
            <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-slate-700 font-semibold cursor-pointer"
            >
              <option value="all">Semua Jenjang Kelas</option>
              <option value="X">Kelas 10 (X)</option>
              <option value="XI">Kelas 11 (XI)</option>
              <option value="XII">Kelas 12 (XII)</option>
            </select>
          </div>
        </div>
      </div>

      {/* MATERI GRID / CARDS */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200/80">
          Memuat daftar materi pembelajaran...
        </div>
      ) : filteredMateri.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-500 text-xs space-y-2 shadow-xs">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p>Belum ada materi pembelajaran yang dipublikasikan atau sesuai filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMateri.map((mat) => (
            <div
              key={mat.id}
              className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative overflow-hidden"
            >
              <div className="space-y-3">
                {/* Header Badge */}
                <div className="flex items-center justify-between gap-2">
                  {renderTypeBadge(mat.tipe_materi)}
                  <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 font-extrabold rounded-md text-[10px]">
                    {mat.kelas_target}
                  </span>
                </div>

                {/* Title & Subject */}
                <div>
                  <span className="text-[11px] font-bold text-blue-600 block mb-0.5">
                    {mat.mata_pelajaran}
                  </span>
                  <h3 className="font-extrabold text-slate-900 text-sm leading-snug line-clamp-2">
                    {mat.judul}
                  </h3>
                </div>

                {/* Description */}
                {mat.deskripsi && (
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {mat.deskripsi}
                  </p>
                )}
              </div>

              {/* Actions & Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-[10px] text-slate-400 font-medium">
                  {mat.author_nama || 'Pengajar'}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPreviewMateri(mat)}
                    className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold px-2"
                    title="Pratinjau Materi"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat</span>
                  </button>

                  <button
                    onClick={() => handleOpenEditModal(mat)}
                    className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteMateri(mat)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT FORM MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80 shrink-0">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>{editingId ? 'Edit Materi Pembelajaran' : 'Publikasikan Materi Baru'}</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Judul Materi Pembelajaran <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Modul Fisika - Hakikat Pengukuran & Metode Ilmiah"
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jenis Format Materi <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.tipe_materi}
                    onChange={(e) =>
                      setFormData({ ...formData, tipe_materi: e.target.value as TipeMateri })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900 cursor-pointer"
                  >
                    <option value="pdf">Dokumen PDF / E-Book</option>
                    <option value="ppt">Slide Presentasi (PPT / Canva)</option>
                    <option value="video">Video Pembelajaran (YouTube)</option>
                    <option value="link">Tautan Web / Artikel / Situs External</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mata Pelajaran <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Fisika, Matematika, Biologi"
                    value={formData.mata_pelajaran}
                    onChange={(e) => setFormData({ ...formData, mata_pelajaran: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Target Kelas / Jenjang <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.kelas_target}
                  onChange={(e) => setFormData({ ...formData, kelas_target: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900 cursor-pointer"
                >
                  <option value="Semua Kelas">Semua Kelas (Bisa Diakses Semua Siswa)</option>
                  <optgroup label="Jenjang Tingkat">
                    <option value="X">Tingkat X (Kelas 10)</option>
                    <option value="XI">Tingkat XI (Kelas 11)</option>
                    <option value="XII">Tingkat XII (Kelas 12)</option>
                  </optgroup>
                  {user?.role === 'guru' && Array.isArray(user.kelas_ajar) && user.kelas_ajar.length > 0 && (
                    <optgroup label="Kelas yang Anda Ampu">
                      {user.kelas_ajar.map((k) => (
                        <option key={k} value={k}>
                          ★ {k}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Daftar Rombel Kelas">
                    {kelases.map((k) => (
                      <option key={k.id} value={k.nama}>
                        {k.nama} ({k.tingkat})
                      </option>
                    ))}
                  </optgroup>
                </select>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Pilih "Semua Kelas", tingkat umum ("X"/"XI"/"XII"), atau spesifik kelas rombel ajar Anda.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tautan Link File / Embed / Video <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/file/d/ ... atau YouTube URL"
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-900 text-xs"
                  required
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Mendukung link publik Google Drive PDF/PPT, link YouTube video, Canva slides, atau website umum.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Deskripsi Singkat / Ringkasan Materi
                </label>
                <textarea
                  rows={3}
                  placeholder="Ringkasan poin pembelajaran atau instruksi siswa..."
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Guru / Pembuat Materi
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Drs. H. Mulyadi, M.Pd."
                  value={formData.author_nama}
                  onChange={(e) => setFormData({ ...formData, author_nama: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{submitting ? 'Memproses...' : 'Publikasikan Materi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW MATERI MODAL */}
      {previewMateri && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-4xl h-[85vh] rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-extrabold rounded-md uppercase">
                    {previewMateri.mata_pelajaran}
                  </span>
                  <span className="text-xs text-slate-500">Kelas {previewMateri.kelas_target}</span>
                </div>
                <h3 className="font-extrabold text-slate-900 text-base mt-0.5">
                  {previewMateri.judul}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={previewMateri.link_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka / Unduh File</span>
                </a>
                <button
                  onClick={() => setPreviewMateri(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Viewer Content */}
            <div className="flex-1 bg-slate-900 relative">
              {previewMateri.tipe_materi === 'video' ? (
                <iframe
                  src={
                    previewMateri.link_url.includes('youtube.com/watch?v=')
                      ? previewMateri.link_url.replace('watch?v=', 'embed/')
                      : previewMateri.link_url
                  }
                  title={previewMateri.judul}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <iframe
                  src={transformGoogleDriveUrl(previewMateri.link_url)}
                  title={previewMateri.judul}
                  className="w-full h-full border-0"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
