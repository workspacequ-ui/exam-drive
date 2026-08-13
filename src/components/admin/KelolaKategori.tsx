import React, { useEffect, useState } from 'react';
import { KategoriUjian, Ujian } from '../../types';
import {
  FolderKanban,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Check,
  Tag,
  FileSpreadsheet,
  AlertCircle,
  Layers,
} from 'lucide-react';

export const KelolaKategori: React.FC = () => {
  const [kategoriList, setKategoriList] = useState<KategoriUjian[]>([]);
  const [ujians, setUjians] = useState<Ujian[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Form Modal State
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nama: '',
    kode: '',
    deskripsi: '',
  });
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchKategoriAndExams = async () => {
    setLoading(true);
    try {
      const [resKat, resUjian] = await Promise.all([
        fetch('/api/kategori'),
        fetch('/api/ujians'),
      ]);
      const dataKat = await resKat.json();
      const dataUjian = await resUjian.json();

      setKategoriList(dataKat);
      setUjians(dataUjian);
    } catch (err) {
      console.error('Gagal memuat data kategori:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKategoriAndExams();
  }, []);

  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormData({ nama: '', kode: '', deskripsi: '' });
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEditModal = (kat: KategoriUjian) => {
    setEditingId(kat.id);
    setFormData({
      nama: kat.nama,
      kode: kat.kode,
      deskripsi: kat.deskripsi || '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim() || !formData.kode.trim()) {
      setFormError('Nama Kategori dan Kode Kategori wajib diisi!');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const isEdit = Boolean(editingId);
      const url = isEdit ? `/api/kategori/${editingId}` : '/api/kategori';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await res.json();
      if (!res.ok) {
        setFormError(result.message || 'Gagal menyimpan kategori');
        setSubmitting(false);
        return;
      }

      setShowModal(false);
      fetchKategoriAndExams();
    } catch (err) {
      setFormError('Terjadi kesalahan koneksi ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteKategori = async (kat: KategoriUjian) => {
    const examCount = ujians.filter((u) => u.kategori_id === kat.id).length;
    const confirmMsg = examCount > 0
      ? `Kategori "${kat.nama}" terhubung dengan ${examCount} paket ujian. Hapus kategori ini? (Paket ujian tidak akan dihapus, namun kategorinya akan dilepas).`
      : `Apakah Anda yakin ingin menghapus kategori "${kat.nama}"?`;

    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(`/api/kategori/${kat.id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchKategoriAndExams();
      } else {
        alert('Gagal menghapus kategori');
      }
    } catch (err) {
      console.error('Error deleting kategori:', err);
    }
  };

  const filteredKategori = kategoriList.filter(
    (k) =>
      k.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      k.kode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (k.deskripsi || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-blue-600" />
            Kelola Kategori Ujian
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manajemen kategori untuk mengelompokkan paket ujian CBT yang akan tampil di halaman siswa.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kategori Baru</span>
        </button>
      </div>

      {/* SEARCH & METRICS TOOLBAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Cari Nama / Kode Kategori..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto text-xs font-bold">
          <span className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl border border-blue-100 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            Total Kategori: {kategoriList.length}
          </span>
          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Total Paket Ujian: {ujians.length}
          </span>
        </div>
      </div>

      {/* KATEGORI LIST TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Memuat daftar kategori...</div>
        ) : filteredKategori.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500 space-y-2">
            <Tag className="w-8 h-8 text-slate-300 mx-auto" />
            <p>Tidak ada kategori ujian yang sesuai.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-800 font-bold border-b border-slate-200/80">
                <tr>
                  <th className="px-5 py-3.5 w-24">Kode</th>
                  <th className="px-5 py-3.5">Nama Kategori</th>
                  <th className="px-5 py-3.5">Deskripsi</th>
                  <th className="px-5 py-3.5 w-36 text-center">Jumlah Ujian</th>
                  <th className="px-5 py-3.5 w-32 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredKategori.map((kat) => {
                  const examCount = ujians.filter((u) => u.kategori_id === kat.id).length;

                  return (
                    <tr key={kat.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 font-extrabold rounded-lg text-xs border border-indigo-100 inline-block font-mono">
                          {kat.kode}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-900">
                        {kat.nama}
                      </td>

                      <td className="px-5 py-4 text-slate-500 max-w-md">
                        {kat.deskripsi || <span className="italic text-slate-300">Tidak ada deskripsi</span>}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span className="px-2.5 py-1 bg-blue-50 text-blue-800 font-bold rounded-full text-xs border border-blue-100">
                          {examCount} Paket Ujian
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(kat)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Kategori"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteKategori(kat)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Kategori"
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

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-blue-600" />
                <span>{editingId ? 'Edit Kategori Ujian' : 'Tambah Kategori Ujian Baru'}</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Kategori <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Ujian Akhir Semester (UAS)"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kode Singkat Kategori <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: UAS, PH, UTBK"
                  value={formData.kode}
                  onChange={(e) => setFormData({ ...formData, kode: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold text-slate-900 uppercase"
                  required
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Singkatan unik untuk label badge (misal: PH, UAS, UTBK, TO).
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Deskripsi Singkat (Opsional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Penjelasan singkat mengenai peruntukan kategori ini..."
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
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
                  <span>{submitting ? 'Menyimpan...' : 'Simpan Kategori'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
