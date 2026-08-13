import React, { useState } from 'react';
import { KategoriProgramUnggulan, ProgramUnggulan } from '../../types';
import {
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Tag,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  RotateCcw,
  AlertCircle,
  Layers,
  Search,
  Check,
  X,
  SlidersHorizontal,
  ChevronRight,
  Info,
} from 'lucide-react';

interface KelolaKategoriQuickFilterProps {
  categories: KategoriProgramUnggulan[];
  programs: ProgramUnggulan[];
  onRefresh: () => void;
  onSelectTabProgram?: () => void;
}

const PRESET_COLORS = [
  { label: 'Biru (SNBT & UTBK)', value: 'bg-blue-600', text: 'text-blue-600', light: 'bg-blue-50' },
  { label: 'Zamrud (TKA & Sains)', value: 'bg-emerald-600', text: 'text-emerald-600', light: 'bg-emerald-50' },
  { label: 'Amber (Sukses Ujian)', value: 'bg-amber-600', text: 'text-amber-600', light: 'bg-amber-50' },
  { label: 'Ungu (Lolos PTN)', value: 'bg-purple-600', text: 'text-purple-600', light: 'bg-purple-50' },
  { label: 'Rose (Sekolah Impian)', value: 'bg-rose-600', text: 'text-rose-600', light: 'bg-rose-50' },
  { label: 'Indigo (Karantina & Privat)', value: 'bg-indigo-600', text: 'text-indigo-600', light: 'bg-indigo-50' },
  { label: 'Teal (Olimpiade & Prestasi)', value: 'bg-teal-600', text: 'text-teal-600', light: 'bg-teal-50' },
  { label: 'Sky (Kedinasan & Poltek)', value: 'bg-sky-600', text: 'text-sky-600', light: 'bg-sky-50' },
  { label: 'Slate (Umum & Reguler)', value: 'bg-slate-700', text: 'text-slate-700', light: 'bg-slate-100' },
];

export const KelolaKategoriQuickFilter: React.FC<KelolaKategoriQuickFilterProps> = ({
  categories,
  programs,
  onRefresh,
  onSelectTabProgram,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<KategoriProgramUnggulan | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<KategoriProgramUnggulan | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    nama: '',
    deskripsi: '',
    urutan: 1,
    warna_badge: 'bg-blue-600',
    status_aktif: true,
    sync_programs: true,
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Live preview filter state
  const [previewSelectedCat, setPreviewSelectedCat] = useState<string>('all');

  const sortedCategories = [...categories].sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setFormData({
      nama: '',
      deskripsi: '',
      urutan: categories.length > 0 ? Math.max(...categories.map((c) => c.urutan || 0)) + 1 : 1,
      warna_badge: 'bg-blue-600',
      status_aktif: true,
      sync_programs: true,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEdit = (cat: KategoriProgramUnggulan) => {
    setEditingCategory(cat);
    setFormData({
      nama: cat.nama,
      deskripsi: cat.deskripsi || '',
      urutan: cat.urutan || 1,
      warna_badge: cat.warna_badge || 'bg-blue-600',
      status_aktif: cat.status_aktif !== false,
      sync_programs: true,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim()) {
      setFormError('Nama kategori wajib diisi');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const payload = {
      nama: formData.nama.trim().toUpperCase(),
      deskripsi: formData.deskripsi.trim() || undefined,
      urutan: Number(formData.urutan) || 1,
      warna_badge: formData.warna_badge,
      status_aktif: formData.status_aktif,
      sync_programs: formData.sync_programs,
    };

    try {
      const url = editingCategory
        ? `/api/kategori-program-unggulan/${editingCategory.id}`
        : '/api/kategori-program-unggulan';
      const method = editingCategory ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Gagal menyimpan kategori');
      }

      setShowModal(false);
      onRefresh();
    } catch (err: any) {
      setFormError(err.message || 'Terjadi kesalahan sistem saat menyimpan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedCategories.length) return;

    const list = [...sortedCategories];
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);

    const reorderedPayload = list.map((item, idx) => ({
      id: item.id,
      urutan: idx + 1,
    }));

    try {
      await fetch('/api/kategori-program-unggulan/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: reorderedPayload }),
      });
      onRefresh();
    } catch (err) {
      console.error('Failed to reorder categories:', err);
    }
  };

  const handleToggleActive = async (cat: KategoriProgramUnggulan) => {
    try {
      await fetch(`/api/kategori-program-unggulan/${cat.id}/toggle`, {
        method: 'PATCH',
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteConfirm) return;
    try {
      const res = await fetch(`/api/kategori-program-unggulan/${deleteConfirm.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDeleteConfirm(null);
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetCategories = async () => {
    try {
      const res = await fetch('/api/kategori-program-unggulan/reset', {
        method: 'POST',
      });
      if (res.ok) {
        setShowResetModal(false);
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Live filter simulation count
  const simulatedPrograms = programs.filter((p) => {
    if (previewSelectedCat === 'all') return true;
    return p.kategori.toLowerCase().includes(previewSelectedCat.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Information Header & Actions */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-900 border border-blue-200 rounded-full text-xs font-bold mb-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
            <span>Kustomisasi Menu Quick Filter</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Pengaturan Kategori & Urutan Quick Filter
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Admin dapat menambah kategori baru, mengedit nama kategori, menonaktifkan tampilan pill filter, serta menentukan urutan tombol (posisi ke-1, ke-2, dst) pada menu pencarian cepat di Beranda dan Dashboard Siswa.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
            title="Reset Kategori ke Standar Bawaan"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Standar</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kategori Baru</span>
          </button>
        </div>
      </div>

      {/* Real-time Interactive Quick Filter Preview */}
      <div className="bg-linear-to-br from-slate-900 to-slate-950 p-5 sm:p-6 rounded-3xl text-white shadow-lg shadow-slate-950/20 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-500/20 text-blue-400 rounded-lg">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white tracking-wide">
                Live Interactive Preview: Menu Quick Filter di Beranda
              </h3>
              <p className="text-[11px] text-slate-400">
                Begini tampilan urutan menu filter yang dilihat oleh pengunjung dan siswa saat ini:
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-white/10 text-slate-300 rounded-full text-[10px] font-mono">
            {sortedCategories.filter((c) => c.status_aktif).length} Kategori Aktif
          </span>
        </div>

        {/* The Simulated Quick Filter Bar */}
        <div className="bg-white/95 backdrop-blur-md p-2 rounded-2xl border border-white/20 shadow-md flex items-center justify-between gap-3 text-slate-900">
          <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <button
              type="button"
              onClick={() => setPreviewSelectedCat('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                previewSelectedCat === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              Semua ({programs.length})
            </button>

            {sortedCategories
              .filter((c) => c.status_aktif)
              .map((cat, idx) => {
                const count = programs.filter((p) =>
                  p.kategori.toLowerCase().includes(cat.nama.toLowerCase())
                ).length;
                const isSelected = previewSelectedCat.toLowerCase() === cat.nama.toLowerCase();

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setPreviewSelectedCat(cat.nama)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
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
          </div>

          <div className="shrink-0 flex items-center gap-1 pl-2.5 border-l border-slate-200 text-slate-400 text-xs font-semibold">
            <span className="hidden sm:inline">Navigasi Slide</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>

        {/* Mini Preview Matching Program Count */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800">
          <span>
            Filter terpilih:{' '}
            <strong className="text-white">
              {previewSelectedCat === 'all' ? 'Semua Kategori' : previewSelectedCat}
            </strong>
          </span>
          <span>
            Ditemukan <strong className="text-blue-400">{simulatedPrograms.length} program</strong> unggulan
          </span>
        </div>
      </div>

      {/* Category Reordering Table / Card List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-blue-600" />
            <h3 className="font-extrabold text-slate-900 text-sm">
              Daftar Kategori & Urutan Posisi Menu ({sortedCategories.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Gunakan tombol panah 🔼 🔽 untuk menaikkan/menurunkan urutan
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {sortedCategories.map((cat, index) => {
            const count = programs.filter((p) =>
              p.kategori.toLowerCase().includes(cat.nama.toLowerCase())
            ).length;

            return (
              <div
                key={cat.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-slate-50/60 ${
                  !cat.status_aktif ? 'bg-slate-50/40 opacity-75' : ''
                }`}
              >
                {/* Left: Reorder position + Category identity */}
                <div className="flex items-center gap-3 min-w-0">
                  {/* Reorder Buttons & Position Pill */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="w-8 h-8 rounded-xl bg-slate-900 text-white font-mono font-black text-xs flex items-center justify-center shadow-xs">
                      #{index + 1}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(index, 'up')}
                        disabled={index === 0}
                        className="p-1 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-20 rounded-md transition-colors cursor-pointer"
                        title="Geser Posisi Naik (Lebih Awal)"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(index, 'down')}
                        disabled={index === sortedCategories.length - 1}
                        className="p-1 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-20 rounded-md transition-colors cursor-pointer"
                        title="Geser Posisi Turun (Lebih Akhir)"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Category Details */}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-slate-900 text-sm tracking-tight uppercase">
                        {cat.nama}
                      </span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${cat.warna_badge || 'bg-blue-600'}`}
                        title="Warna Identitas Kategori"
                      />
                      {cat.status_aktif ? (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-[10px] font-bold inline-flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          <span>Tampil di Filter</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-500 border border-slate-200 rounded-md text-[10px] font-bold inline-flex items-center gap-1">
                          <EyeOff className="w-3 h-3" />
                          <span>Disembunyikan</span>
                        </span>
                      )}
                    </div>
                    {cat.deskripsi ? (
                      <p className="text-xs text-slate-500 line-clamp-1">{cat.deskripsi}</p>
                    ) : (
                      <p className="text-xs text-slate-400 italic">Tidak ada keterangan deskripsi</p>
                    )}
                  </div>
                </div>

                {/* Right: Program count, Toggle, and Action buttons */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {/* Linked Programs Badge */}
                  <div
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    onClick={onSelectTabProgram}
                    title="Klik untuk melihat program dengan kategori ini"
                  >
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>{count} Program</span>
                  </div>

                  {/* Toggle Active Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                      cat.status_aktif
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                    }`}
                    title={cat.status_aktif ? 'Klik untuk Sembunyikan dari Quick Filter' : 'Klik untuk Tampilkan di Quick Filter'}
                  >
                    {cat.status_aktif ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>

                  {/* Edit Category Button */}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(cat)}
                    className="p-2 text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer"
                    title="Edit Nama & Konfigurasi Kategori"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  {/* Delete Category Button */}
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(cat)}
                    className="p-2 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                    title="Hapus Kategori"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Category Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-black">
                  <Tag className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {editingCategory ? 'Edit Kategori Program' : 'Tambah Kategori Quick Filter Baru'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Konfigurasi label, posisi urutan, dan warna tombol menu filter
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
            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Nama Kategori */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <span>Nama Kategori</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: SNBT, KEDINASAN, OLIMPIADE, BEASISWA"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black uppercase text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  required
                />
                <p className="text-[11px] text-slate-400">
                  Nama kategori akan ditampilkan pada pill filter pencarian di beranda.
                </p>
              </div>

              {/* Deskripsi Singkat */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Deskripsi Singkat / Keterangan</label>
                <input
                  type="text"
                  placeholder="Contoh: Persiapan Tes Masuk Institut Pemerintahan & TNI/Polri"
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                />
              </div>

              {/* Urutan & Warna Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Nomor Posisi Urutan</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.urutan}
                    onChange={(e) => setFormData({ ...formData, urutan: parseInt(e.target.value) || 1 })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  />
                  <p className="text-[10px] text-slate-400">Nilai lebih kecil tampil lebih awal</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Warna Identitas Badge</label>
                  <select
                    value={formData.warna_badge}
                    onChange={(e) => setFormData({ ...formData, warna_badge: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden focus:border-blue-500"
                  >
                    {PRESET_COLORS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status Tampil Switch */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.status_aktif}
                    onChange={(e) => setFormData({ ...formData, status_aktif: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded-md border-slate-300 focus:ring-blue-500"
                  />
                  <span>Tampilkan di Menu Quick Filter (Beranda & Siswa)</span>
                </label>

                {editingCategory && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-blue-700 cursor-pointer pt-1 border-t border-slate-200/60">
                    <input
                      type="checkbox"
                      checked={formData.sync_programs}
                      onChange={(e) => setFormData({ ...formData, sync_programs: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded-md border-slate-300 focus:ring-blue-500"
                    />
                    <span>Sinkronkan perubahan nama kategori pada program yang sedang memakainya</span>
                  </label>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : editingCategory ? 'Simpan Perubahan' : 'Tambah Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus Kategori "{deleteConfirm.nama}"?
              </h3>
              <p className="text-xs text-slate-500">
                Kategori ini akan dihapus dari menu Quick Filter. Program yang menggunakan kategori ini akan tetap tersimpan namun tidak akan terkelompok dalam kategori ini.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteCategory}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/20 transition-all cursor-pointer"
              >
                Ya, Hapus Kategori
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Reset ke Kategori Standar?
              </h3>
              <p className="text-xs text-slate-500">
                Semua daftar kategori quick filter akan dikembalikan ke 5 kategori default (SNBT, TKA, SUKSES UJIAN, LOLOS PTN, SEKOLAH IMPIAN).
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleResetCategories}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                Ya, Reset Kategori
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
