import React, { useEffect, useState } from 'react';
import { User, Kelas } from '../../types';
import {
  Users,
  GraduationCap,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  X,
  Phone,
  Mail,
  Award,
  BookOpen,
  School,
  FileText,
  ShieldCheck,
  Eye,
  Key,
  Filter,
  CheckSquare,
} from 'lucide-react';

export const KelolaGuru: React.FC = () => {
  const [gurus, setGurus] = useState<User[]>([]);
  const [kelases, setKelases] = useState<Kelas[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [mapelFilter, setMapelFilter] = useState('semua');
  const [waliFilter, setWaliFilter] = useState('semua');

  // Form Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingGuruId, setEditingGuruId] = useState<string | null>(null);

  // Form fields
  const [nip, setNip] = useState('');
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [mapel, setMapel] = useState('');
  const [selectedKelasAjar, setSelectedKelasAjar] = useState<string[]>([]);
  const [isWaliKelas, setIsWaliKelas] = useState(false);
  const [waliKelasDi, setWaliKelasDi] = useState('');
  const [gelar, setGelar] = useState('');
  const [pendidikan, setPendidikan] = useState('S1');
  const [tags, setTags] = useState('Guru Tetap');
  const [password, setPassword] = useState('guru123');

  // Student list modal for a teacher
  const [viewingTeacher, setViewingTeacher] = useState<User | null>(null);
  const [teacherStudents, setTeacherStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resGuru, resKelas] = await Promise.all([
        fetch('/api/guru'),
        fetch('/api/kelas'),
      ]);
      const dataGuru = await resGuru.json();
      const dataKelas = await resKelas.json();

      setGurus(Array.isArray(dataGuru) ? dataGuru : []);
      setKelases(Array.isArray(dataKelas) ? dataKelas : []);
    } catch (err) {
      console.error('Gagal mengambil data guru:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setEditingGuruId(null);
    setNip('');
    setNama('');
    setEmail('');
    setPhone('');
    setMapel('Matematika');
    setSelectedKelasAjar(kelases.length > 0 ? [kelases[0].nama] : ['X IPA 1']);
    setIsWaliKelas(false);
    setWaliKelasDi(kelases.length > 0 ? kelases[0].nama : 'X IPA 1');
    setGelar('S.Pd.');
    setPendidikan('S1');
    setTags('Guru Tetap');
    setPassword('guru123');
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEdit = (guru: User) => {
    setEditingGuruId(guru.id);
    setNip(guru.nis_nip);
    setNama(guru.nama);
    setEmail(guru.email || '');
    setPhone(guru.nomor_telepon || '');
    setMapel(guru.mata_pelajaran || 'Umum');
    setSelectedKelasAjar(Array.isArray(guru.kelas_ajar) ? guru.kelas_ajar : (guru.wali_kelas_di ? [guru.wali_kelas_di] : []));
    setIsWaliKelas(Boolean(guru.is_wali_kelas));
    setWaliKelasDi(guru.wali_kelas_di || (kelases.length > 0 ? kelases[0].nama : ''));
    setGelar(guru.gelar || '');
    setPendidikan(guru.pendidikan_terakhir || 'S1');
    setTags(Array.isArray(guru.tags) ? guru.tags.join(', ') : 'Guru Tetap');
    setPassword('');
    setFormError('');
    setShowModal(true);
  };

  const handleToggleKelasAjar = (namaKelas: string) => {
    setSelectedKelasAjar((prev) =>
      prev.includes(namaKelas) ? prev.filter((k) => k !== namaKelas) : [...prev, namaKelas]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nip.trim() || !nama.trim()) {
      setFormError('NIP/NUPTK dan Nama Guru wajib diisi!');
      return;
    }

    if (selectedKelasAjar.length === 0 && !isWaliKelas) {
      setFormError('Pilih minimal 1 kelas yang diajar oleh guru ini!');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const payload = {
        nis_nip: nip.trim(),
        nama: nama.trim(),
        email: email.trim() || undefined,
        nomor_telepon: phone.trim() || undefined,
        mata_pelajaran: mapel.trim(),
        kelas_ajar: selectedKelasAjar,
        is_wali_kelas: isWaliKelas,
        wali_kelas_di: isWaliKelas ? waliKelasDi : undefined,
        gelar: gelar.trim() || undefined,
        pendidikan_terakhir: pendidikan,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        password: password.trim() || undefined,
      };

      const url = editingGuruId ? `/api/guru/${editingGuruId}` : '/api/guru';
      const method = editingGuruId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan data guru');
      }

      setShowModal(false);
      setSuccessMsg(editingGuruId ? 'Data Guru berhasil diperbarui!' : 'Guru baru berhasil ditambahkan!');
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setFormError(err.message || 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, namaGuru: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus data guru "${namaGuru}"?\nAkun dan penugasan kelas guru ini akan dihapus.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/guru/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg(`Guru "${namaGuru}" berhasil dihapus.`);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleViewStudents = async (guru: User) => {
    setViewingTeacher(guru);
    setLoadingStudents(true);
    try {
      const res = await fetch(`/api/guru/students?guru_id=${guru.id}`);
      const data = await res.json();
      setTeacherStudents(Array.isArray(data.students) ? data.students : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStudents(false);
    }
  };

  // Filter list
  const filteredGurus = gurus.filter((g) => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      (g.nama || '').toLowerCase().includes(q) ||
      (g.nis_nip || '').toLowerCase().includes(q) ||
      (g.email && g.email.toLowerCase().includes(q)) ||
      (g.mata_pelajaran && g.mata_pelajaran.toLowerCase().includes(q));

    const matchMapel = mapelFilter === 'semua' || g.mata_pelajaran === mapelFilter;
    const matchWali =
      waliFilter === 'semua' ||
      (waliFilter === 'ya' && g.is_wali_kelas) ||
      (waliFilter === 'tidak' && !g.is_wali_kelas);

    return matchSearch && matchMapel && matchWali;
  });

  // Extract unique mapel list
  const uniqueMapels = Array.from(new Set(gurus.map((g) => g.mata_pelajaran).filter(Boolean)));

  return (
    <div className="space-y-6" id="kelola-guru-container">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4 z-10">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
            <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                Manajemen Tenaga Pendidik
              </span>
              <span className="text-[10px] font-bold text-slate-400">
                Terintegrasi dengan Siswa & Kelas
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tracking-tight">
              Kelola Data Guru & Pengampu Kelas
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Atur akun guru pengajar, penetapan mata pelajaran, kelas yang diampu, dan status wali kelas untuk sinkronisasi otomatis dengan siswa.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-md shadow-indigo-500/25 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Guru Baru</span>
        </button>
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-bold flex items-center gap-3 animate-in fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Guru</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{gurus.length}</div>
          <div className="text-[10px] text-slate-400 mt-1">Tenaga pendidik terdaftar</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Wali Kelas</div>
          <div className="text-2xl font-black text-indigo-600 mt-1">
            {gurus.filter((g) => g.is_wali_kelas).length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Guru bertugas wali kelas</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Mata Pelajaran</div>
          <div className="text-2xl font-black text-blue-600 mt-1">{uniqueMapels.length}</div>
          <div className="text-[10px] text-slate-400 mt-1">Bidang studi aktif</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Kelas Terakomodasi</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{kelases.length}</div>
          <div className="text-[10px] text-slate-400 mt-1">Rombongan belajar</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama guru, NIP, mapel..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500 font-bold">Mapel:</span>
            <select
              value={mapelFilter}
              onChange={(e) => setMapelFilter(e.target.value)}
              className="bg-transparent text-slate-800 font-bold focus:outline-none cursor-pointer"
            >
              <option value="semua">Semua Mapel</option>
              {uniqueMapels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <span className="text-slate-500 font-bold">Wali Kelas:</span>
            <select
              value={waliFilter}
              onChange={(e) => setWaliFilter(e.target.value)}
              className="bg-transparent text-slate-800 font-bold focus:outline-none cursor-pointer"
            >
              <option value="semua">Semua</option>
              <option value="ya">Hanya Wali Kelas</option>
              <option value="tidak">Bukan Wali Kelas</option>
            </select>
          </div>
        </div>
      </div>

      {/* Teachers Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            Memuat data guru dan penugasan kelas...
          </div>
        ) : filteredGurus.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            Tidak ada guru yang sesuai dengan pencarian atau filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Guru & Identitas</th>
                  <th className="py-3.5 px-4">Mata Pelajaran</th>
                  <th className="py-3.5 px-4">Kelas yang Diampu</th>
                  <th className="py-3.5 px-4">Status Wali Kelas</th>
                  <th className="py-3.5 px-4 text-center">Siswa Diampu</th>
                  <th className="py-3.5 px-4 text-center">Soal / Ujian</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredGurus.map((guru) => {
                  const kelasList = Array.isArray(guru.kelas_ajar) && guru.kelas_ajar.length > 0
                    ? guru.kelas_ajar
                    : (guru.wali_kelas_di ? [guru.wali_kelas_di] : []);

                  return (
                    <tr key={guru.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xs shrink-0">
                            {guru.nama.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{guru.nama}</span>
                              {guru.gelar && (
                                <span className="text-[10px] text-slate-400 font-normal">
                                  ({guru.gelar})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                              <span>NIP: {guru.nis_nip}</span>
                              {guru.email && <span className="truncate max-w-[150px]">• {guru.email}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-800 bg-blue-50 text-blue-800 px-2.5 py-1 rounded-lg text-xs border border-blue-100">
                          <BookOpen className="w-3 h-3 text-blue-600" />
                          {guru.mata_pelajaran || 'Umum'}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {kelasList.length > 0 ? (
                            kelasList.map((k) => (
                              <span
                                key={k}
                                className="inline-block text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200/70"
                              >
                                {k}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">Belum ada kelas</span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        {guru.is_wali_kelas ? (
                          <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg text-[11px] font-bold">
                            <School className="w-3 h-3 text-emerald-600" />
                            <span>Wali Kelas {guru.wali_kelas_di}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleViewStudents(guru)}
                          className="inline-flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-2.5 py-1 rounded-xl transition-all cursor-pointer text-xs"
                          title="Lihat daftar siswa yang diajar oleh guru ini"
                        >
                          <Users className="w-3 h-3" />
                          <span>{(guru as any).total_siswa_diampu ?? 0} Siswa</span>
                        </button>
                      </td>

                      <td className="py-4 px-4 text-center">
                        <span className="font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg text-xs">
                          {(guru as any).total_ujian_dibuat ?? 0} Paket
                        </span>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleViewStudents(guru)}
                            className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Lihat Siswa Binaan"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(guru)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Data Guru"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(guru.id, guru.nama)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Guru"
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

      {/* MODAL FORM: TAMBAH / EDIT GURU */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {editingGuruId ? 'Edit Data Tenaga Pendidik' : 'Tambah Guru Pengampu Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Konfigurasi akun, mata pelajaran, dan penugasan kelas ajar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    NIP / NUPTK <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="Contoh: 198005122005011002"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap & Gelar <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Dra. Hj. Siti Aminah, M.Pd."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mata Pelajaran yang Diampu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={mapel}
                    onChange={(e) => setMapel(e.target.value)}
                    placeholder="Contoh: Matematika Peminatan, Fisika, Biologi"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email Resmi Guru
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama.guru@sekolah.sch.id"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* TUGAS KELAS AJAR */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pilih Kelas yang Diajar oleh Guru Ini <span className="text-red-500">*</span>
                </label>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <div className="text-[11px] text-slate-500 font-medium">
                    Siswa dalam kelas yang dipilih akan otomatis dapat diakses oleh guru ini pada panelnya:
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {kelases.map((k) => {
                      const isChecked = selectedKelasAjar.includes(k.nama);
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => handleToggleKelasAjar(k.nama)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer border ${
                            isChecked
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                              isChecked ? 'bg-white text-indigo-600' : 'border border-slate-300'
                            }`}
                          >
                            {isChecked && <CheckSquare className="w-3.5 h-3.5" />}
                          </div>
                          <span className="truncate">{k.nama}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* WALI KELAS CONFIGURATION */}
              <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold text-indigo-950">
                      Penugasan Sebagai Wali Kelas
                    </div>
                    <div className="text-[11px] text-indigo-700">
                      Aktifkan jika guru ini ditugaskan sebagai wali kelas
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isWaliKelas}
                      onChange={(e) => setIsWaliKelas(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {isWaliKelas && (
                  <div className="pt-2 border-t border-indigo-100">
                    <label className="block text-xs font-bold text-indigo-900 mb-1">
                      Wali Kelas Pada:
                    </label>
                    <select
                      value={waliKelasDi}
                      onChange={(e) => setWaliKelasDi(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {kelases.map((k) => (
                        <option key={k.id} value={k.nama}>
                          {k.nama} ({k.jurusan})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* PASSWORD & CONTACT */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor WhatsApp / HP
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {editingGuruId ? 'Reset Password (Opsional)' : 'Password Akun Guru'}
                  </label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingGuruId ? 'Kosongkan jika tidak ingin ganti' : 'Minimal 6 karakter'}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/25 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : editingGuruId ? 'Perbarui Data Guru' : 'Simpan Data Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LIHAT SISWA BINAAN GURU */}
      {viewingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Siswa Binaan: {viewingTeacher.nama}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pengampu {viewingTeacher.mata_pelajaran} • Kelas:{' '}
                    {Array.isArray(viewingTeacher.kelas_ajar)
                      ? viewingTeacher.kelas_ajar.join(', ')
                      : viewingTeacher.wali_kelas_di}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingTeacher(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingStudents ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  Memuat daftar siswa kelas ajar...
                </div>
              ) : teacherStudents.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Belum ada siswa yang terdaftar pada kelas yang diampu guru ini.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-600 flex items-center justify-between">
                    <span>Total {teacherStudents.length} Siswa Terdaftar:</span>
                    <span className="text-[11px] text-indigo-600 font-semibold">
                      Terintegrasi otomatis
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden text-xs">
                    {teacherStudents.map((s, idx) => (
                      <div
                        key={s.id || idx}
                        className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px]">
                            {idx + 1}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{s.nama}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              NIS: {s.nis_nip} • Kelas: {s.kelas}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              s.status_akses === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {s.status_akses === 'pending' ? 'Pending' : 'Aktif'}
                          </span>

                          <div className="text-right">
                            <div className="text-[10px] text-slate-400">Rata-rata Nilai:</div>
                            <div className="font-extrabold text-indigo-600 text-xs">
                              {s.rata_rata_nilai ?? 0}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingTeacher(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
