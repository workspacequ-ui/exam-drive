import React, { useEffect, useState } from 'react';
import { Materi, TipeMateri, User } from '../../types';
import { transformGoogleDriveUrl } from '../../lib/utils';
import {
  BookOpen,
  Search,
  FileText,
  Video,
  Presentation,
  Link as LinkIcon,
  Download,
  ExternalLink,
  Eye,
  X,
  Filter,
  Sparkles,
  GraduationCap,
} from 'lucide-react';

interface SiswaMateriProps {
  user: User;
}

export const SiswaMateri: React.FC<SiswaMateriProps> = ({ user }) => {
  const [materiList, setMateriList] = useState<Materi[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  // Preview Modal
  const [previewMateri, setPreviewMateri] = useState<Materi | null>(null);

  const fetchStudentMateri = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/materi?kelas=${encodeURIComponent(user.kelas || '')}`);
      const data = await res.json();
      setMateriList(data);
    } catch (err) {
      console.error('Gagal memuat materi siswa:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentMateri();
  }, [user.kelas]);

  // Unique Subjects for filter dropdown
  const uniqueSubjects = Array.from(new Set(materiList.map((m) => m.mata_pelajaran)));

  // Filtered List
  const filteredMateri = materiList.filter((m) => {
    const matchesSearch =
      (m.judul || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.mata_pelajaran || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.deskripsi || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = selectedTypeFilter === 'all' || m.tipe_materi === selectedTypeFilter;
    const matchesSubject = selectedSubject === 'all' || m.mata_pelajaran === selectedSubject;

    return matchesSearch && matchesType && matchesSubject;
  });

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

  return (
    <div className="space-y-6">
      {/* BANNER INFO KELAS SISWA */}
      <div className="bg-linear-to-r from-indigo-700 via-blue-700 to-indigo-800 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold mb-2 text-indigo-100">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Modul & Bahan Ajar Sesuai Jenjang</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Materi Pembelajaran Siswa
            </h1>
            <p className="text-xs text-indigo-100/90 mt-1 max-w-xl">
              Akses file PDF, slide presentasi, video tutorial, dan modul pembelajaran khusus yang dipublikasikan guru untuk kelas Anda.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 p-3.5 rounded-2xl shrink-0 self-start sm:self-auto">
            <div className="text-[10px] uppercase tracking-wider font-bold text-indigo-200">
              Akses Sesuai Kelas:
            </div>
            <div className="text-sm font-extrabold text-white mt-0.5 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Kelas {user.kelas || 'Umum'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Cari materi, judul, atau kata kunci..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Mapel Filter */}
          {uniqueSubjects.length > 0 && (
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold">
              <span className="text-slate-400 text-[10px] font-bold">Mapel:</span>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-slate-700 font-bold cursor-pointer"
              >
                <option value="all">Semua Mata Pelajaran</option>
                {uniqueSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Tipe Filter */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-slate-700 font-bold cursor-pointer"
            >
              <option value="all">Semua Format File</option>
              <option value="pdf">Dokumen PDF</option>
              <option value="ppt">Slide PPT</option>
              <option value="video">Video Pembelajaran</option>
              <option value="link">Tautan Web</option>
            </select>
          </div>
        </div>
      </div>

      {/* MATERI CARDS GRID */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200/80">
          Memuat daftar materi untuk kelas {user.kelas}...
        </div>
      ) : filteredMateri.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-500 text-xs space-y-2 shadow-xs">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700">Belum ada materi pembelajaran untuk kelas Anda.</p>
          <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
            Materi yang dipublikasikan oleh guru sesuai kelas {user.kelas} atau "Semua Kelas" akan otomatis muncul di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMateri.map((mat) => (
            <div
              key={mat.id}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative overflow-hidden"
            >
              <div className="space-y-3">
                {/* Header Tag */}
                <div className="flex items-center justify-between gap-2">
                  {renderTypeBadge(mat.tipe_materi)}
                  <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 font-extrabold rounded-md text-[10px] border border-indigo-100">
                    Target: {mat.kelas_target}
                  </span>
                </div>

                {/* Title & Subject */}
                <div>
                  <span className="text-[11px] font-bold text-blue-600 block mb-0.5">
                    {mat.mata_pelajaran}
                  </span>
                  <h3 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-2">
                    {mat.judul}
                  </h3>
                </div>

                {/* Description */}
                {mat.deskripsi && (
                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                    {mat.deskripsi}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-[10px] text-slate-400 font-semibold">
                  Oleh: {mat.author_nama || 'Pengajar'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewMateri(mat)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xs shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Materi</span>
                  </button>

                  <a
                    href={mat.link_url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                    title="Buka / Unduh di Tab Baru"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PREVIEW MODAL FOR STUDENT */}
      {previewMateri && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-4xl h-[85vh] rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-extrabold rounded-md uppercase">
                    {previewMateri.mata_pelajaran}
                  </span>
                  <span className="text-xs text-slate-500">
                    Penyusun: {previewMateri.author_nama || 'Pengajar'}
                  </span>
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
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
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

            {/* Embed Viewer Area */}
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
