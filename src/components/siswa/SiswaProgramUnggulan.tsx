import React, { useEffect, useState } from 'react';
import { KategoriProgramUnggulan, ProgramUnggulan } from '../../types';
import { INITIAL_KATEGORI_PROGRAM_UNGGULAN, INITIAL_PROGRAM_UNGGULAN } from '../../lib/initialData';
import {
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Award,
  BookOpen,
  Target,
  Rocket,
  Search,
  Filter,
  GraduationCap,
  Layers,
} from 'lucide-react';

export const SiswaProgramUnggulan: React.FC = () => {
  const [programs, setPrograms] = useState<ProgramUnggulan[]>(INITIAL_PROGRAM_UNGGULAN);
  const [categories, setCategories] = useState<KategoriProgramUnggulan[]>(INITIAL_KATEGORI_PROGRAM_UNGGULAN);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    Promise.all([
      fetch('/api/program-unggulan?active_only=true').then((res) => (res.ok ? res.json() : null)),
      fetch('/api/kategori-program-unggulan?active_only=true').then((res) => (res.ok ? res.json() : null)),
    ])
      .then(([progData, catData]) => {
        if (Array.isArray(progData) && progData.length > 0) {
          setPrograms(progData);
        }
        if (Array.isArray(catData) && catData.length > 0) {
          setCategories(catData);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filteredPrograms = programs.filter((p) => {
    const matchCat =
      selectedCategory === 'all' ||
      p.kategori.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchSearch =
      !search ||
      p.judul.toLowerCase().includes(search.toLowerCase()) ||
      p.deskripsi.toLowerCase().includes(search.toLowerCase()) ||
      p.kategori.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const sortedCategories = [...categories].sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-linear-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-3xl p-6 text-white shadow-xl shadow-blue-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 translate-x-12 -translate-y-12 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold text-blue-100">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Pusat Bimbingan & Sukses Ujian</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">Program Unggulan Pilihan</h1>
          <p className="text-xs text-blue-100/90 max-w-2xl leading-relaxed">
            Tingkatkan kesiapan dan peluang kelulusan Anda melalui paket intensif bimbingan SNBT, TKA, Sukses Ujian Nasional, Lolos PTN Favorit, dan Sekolah Impian dengan mentor ahli dan simulasi sistem IRT.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Semua Program ({programs.length})
          </button>
          {sortedCategories.map((cat) => {
            const count = programs.filter((p) =>
              p.kategori.toLowerCase().includes(cat.nama.toLowerCase())
            ).length;
            const isSelected = selectedCategory.toLowerCase() === cat.nama.toLowerCase();

            return (
              <button
                key={cat.id || cat.nama}
                type="button"
                onClick={() => setSelectedCategory(cat.nama)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
                title={cat.deskripsi || cat.nama}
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

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari program..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Program Cards Grid */}
      {filteredPrograms.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 text-slate-500">
          <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <div className="font-bold text-slate-700">Tidak ada program yang sesuai</div>
          <p className="text-xs mt-1">Coba gunakan kata kunci pencarian atau kategori lain</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPrograms.map((program) => (
            <div
              key={program.id}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-md shadow-slate-200/50 overflow-hidden flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
            >
              {/* Card Image Banner */}
              <div className="relative h-48 bg-slate-950 overflow-hidden">
                <img
                  src={program.gambar_url}
                  alt={program.judul}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80';
                  }}
                />
                {program.warna_tema && program.warna_tema !== 'none' && (
                  <div
                    className={`absolute inset-0 bg-linear-to-t ${
                      program.warna_tema
                    } opacity-75 mix-blend-multiply`}
                  />
                )}
                <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-transparent to-transparent" />

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="px-2.5 py-1 bg-white/95 backdrop-blur-md text-slate-900 rounded-lg text-[10px] font-black uppercase shadow-xs">
                    {program.kategori}
                  </span>
                  {program.badge && (
                    <span className="px-2.5 py-1 bg-amber-400 text-amber-950 rounded-lg text-[10px] font-black uppercase shadow-xs">
                      {program.badge}
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3 left-3 right-3">
                  <h3 className="text-white font-black text-base leading-snug drop-shadow-xs">
                    {program.judul}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  {program.subjudul && (
                    <p className="text-xs font-bold text-blue-600 leading-tight">
                      {program.subjudul}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {program.deskripsi}
                  </p>

                  {/* Feature Highlights */}
                  {Array.isArray(program.fitur) && program.fitur.length > 0 && (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Keunggulan:
                      </div>
                      {program.fitur.slice(0, 3).map((f, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="font-semibold leading-tight">{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CTA Action */}
                <div className="pt-2 border-t border-slate-100">
                  <a
                    href={
                      program.link_pendaftaran ||
                      `https://wa.me/?text=Halo%20Admin,%20saya%20tertarik%20mendaftar%20program%20${encodeURIComponent(
                        program.judul
                      )}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                  >
                    <span>{program.teks_tombol || 'Daftar Sekarang'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
