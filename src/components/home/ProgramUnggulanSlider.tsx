import React, { useEffect, useState, useRef } from 'react';
import { KategoriProgramUnggulan, ProgramUnggulan } from '../../types';
import { INITIAL_KATEGORI_PROGRAM_UNGGULAN, INITIAL_PROGRAM_UNGGULAN } from '../../lib/initialData';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Award,
  BookOpen,
  Target,
  Rocket,
  GraduationCap,
  Star,
  Clock,
  ArrowRight,
  Play,
  Pause,
  X,
  Layers,
  PhoneCall,
} from 'lucide-react';

interface ProgramUnggulanSliderProps {
  onSelectProgram?: (program: ProgramUnggulan) => void;
}

export const ProgramUnggulanSlider: React.FC<ProgramUnggulanSliderProps> = ({ onSelectProgram }) => {
  const [programs, setPrograms] = useState<ProgramUnggulan[]>(INITIAL_PROGRAM_UNGGULAN);
  const [categories, setCategories] = useState<KategoriProgramUnggulan[]>(INITIAL_KATEGORI_PROGRAM_UNGGULAN);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState<ProgramUnggulan | null>(null);
  
  const sliderRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchData = async () => {
    try {
      const [resPrograms, resCats] = await Promise.all([
        fetch('/api/program-unggulan?active_only=true'),
        fetch('/api/kategori-program-unggulan?active_only=true'),
      ]);

      if (resPrograms.ok) {
        const data = await resPrograms.json();
        if (Array.isArray(data) && data.length > 0) {
          setPrograms(data);
        }
      }

      if (resCats.ok) {
        const catData = await resCats.json();
        if (Array.isArray(catData) && catData.length > 0) {
          setCategories(catData);
        }
      }
    } catch (err) {
      console.error('Failed to load active programs and categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredPrograms = programs.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.kategori.toLowerCase().includes(selectedCategory.toLowerCase());
  });

  const totalSlides = filteredPrograms.length;

  // Auto-play timer
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (isAutoPlay && totalSlides > 1) {
      timerRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % totalSlides);
      }, 5000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isAutoPlay, totalSlides, selectedCategory]);

  // Reset index on category change
  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentIndex(0);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? totalSlides - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  };

  // Build sorted list of categories according to admin urutan
  const sortedCategories = [...categories].sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

  const currentProgram = filteredPrograms[currentIndex] || filteredPrograms[0];

  return (
    <div className="w-full flex flex-col space-y-4">
      {/* Category Quick Filter Menu with Slide Navigation Docked on the Far Right */}
      <div className="bg-white/95 backdrop-blur-md p-1.5 sm:p-2 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between gap-2.5">
        {/* Category Pills (Sorted in Admin Quick Filter Order) */}
        <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100/90 hover:bg-slate-200/80 text-slate-700'
            }`}
          >
            Semua ({programs.length})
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
                onClick={() => handleCategoryChange(cat.nama)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100/90 hover:bg-slate-200/80 text-slate-700'
                }`}
                title={cat.deskripsi || cat.nama}
              >
                <span>{cat.nama}</span>
                {count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-slate-200/90 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right-docked Slide Navigation Controls */}
        <div className="shrink-0 flex items-center gap-1 pl-2.5 border-l border-slate-200">
          <button
            type="button"
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`p-1.5 rounded-xl border text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
              isAutoPlay
                ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
            }`}
            title={isAutoPlay ? 'Jeda Slide Otomatis' : 'Putar Slide Otomatis'}
          >
            {isAutoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handlePrev}
            disabled={totalSlides <= 1}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200/90 shadow-2xs transition-all disabled:opacity-40 cursor-pointer"
            title="Program Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="px-2 py-1 bg-slate-100 text-slate-700 rounded-lg text-[10px] font-mono font-bold hidden sm:block">
            {totalSlides > 0 ? currentIndex + 1 : 0}/{totalSlides}
          </div>
          <button
            type="button"
            onClick={handleNext}
            disabled={totalSlides <= 1}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200/90 shadow-2xs transition-all disabled:opacity-40 cursor-pointer"
            title="Program Berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>


      {/* Dynamic Slide Container */}
      {filteredPrograms.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200/80 shadow-sm">
          <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <div className="text-xs font-bold text-slate-700">Tidak ada program dalam kategori ini</div>
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className="mt-3 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
          >
            Lihat semua program unggulan
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/80 shadow-md shadow-slate-200/50">
          {/* Main Featured Slide Item */}
          {currentProgram && (
            <div className="flex flex-col lg:flex-row min-h-[360px]">
              {/* Left/Top: High-Impact Visual Poster */}
              <div className="relative lg:w-5/12 h-64 lg:h-auto overflow-hidden bg-slate-950 group">
                <img
                  src={currentProgram.gambar_url}
                  alt={currentProgram.judul}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80';
                  }}
                />
                {currentProgram.warna_tema && currentProgram.warna_tema !== 'none' && (
                  <div
                    className={`absolute inset-0 bg-linear-to-t ${
                      currentProgram.warna_tema
                    } opacity-75 mix-blend-multiply`}
                  />
                )}
                <div className="absolute inset-0 bg-linear-to-t from-slate-950/95 via-slate-950/30 to-transparent" />

                {/* Floating Top Category Badge */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
                  <span className="px-3 py-1 bg-white/95 backdrop-blur-md text-slate-900 rounded-xl text-[11px] font-black tracking-tight uppercase shadow-md">
                    {currentProgram.kategori}
                  </span>
                  <span className="px-2.5 py-1 bg-black/60 backdrop-blur-md text-white rounded-lg text-[10px] font-mono font-bold">
                    {currentIndex + 1} / {totalSlides}
                  </span>
                </div>

                {/* Direct On-Poster Navigation Chevrons */}
                {totalSlides > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrev();
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white/90 hover:text-white flex items-center justify-center backdrop-blur-xs transition-all opacity-70 hover:opacity-100 cursor-pointer z-10"
                      title="Sebelumnya"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNext();
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white/90 hover:text-white flex items-center justify-center backdrop-blur-xs transition-all opacity-70 hover:opacity-100 cursor-pointer z-10"
                      title="Berikutnya"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                {/* Bottom Overlay Info on Poster */}
                <div className="absolute bottom-4 left-4 right-4 space-y-1">
                  {currentProgram.badge && (
                    <div className="inline-block px-2.5 py-1 bg-amber-400 text-amber-950 font-black text-[11px] rounded-lg shadow-md mb-1">
                      {currentProgram.badge}
                    </div>
                  )}
                  <h3 className="text-white font-black text-lg sm:text-xl leading-snug drop-shadow-md">
                    {currentProgram.judul}
                  </h3>
                  {currentProgram.subjudul && (
                    <p className="text-xs text-blue-100 font-medium line-clamp-1">
                      {currentProgram.subjudul}
                    </p>
                  )}
                </div>
              </div>

              {/* Right/Bottom: Content Details & Highlights */}
              <div className="lg:w-7/12 p-5 sm:p-6 flex flex-col justify-between space-y-4 bg-linear-to-br from-white to-slate-50/50">
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 mb-1">
                      Program Bimbingan & Sukses Ujian
                    </div>
                    <h4 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                      {currentProgram.judul}
                    </h4>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {currentProgram.deskripsi}
                  </p>

                  {/* Feature Highlights Grid */}
                  {Array.isArray(currentProgram.fitur) && currentProgram.fitur.length > 0 && (
                    <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100/90 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Keunggulan Program:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {currentProgram.fitur.slice(0, 4).map((fitur, fIdx) => (
                          <div key={fIdx} className="flex items-start gap-2 text-xs text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="font-semibold leading-tight">{fitur}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons: Register & View Details */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-2.5">
                  <a
                    href={
                      currentProgram.link_pendaftaran ||
                      `https://wa.me/?text=Halo%20Admin,%20saya%20tertarik%20mendaftar%20program%20${encodeURIComponent(
                        currentProgram.judul
                      )}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="w-full sm:flex-1 py-3 px-4 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                  >
                    <span>{currentProgram.teks_tombol || 'Daftar Program Sekarang'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setSelectedDetail(currentProgram)}
                    className="w-full sm:w-auto py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Detail Lengkap</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Interactive Pagination Dots */}
          <div className="bg-slate-50/80 px-4 py-2.5 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {filteredPrograms.map((prog, idx) => (
                <button
                  key={prog.id || idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === currentIndex
                      ? 'w-6 bg-blue-600'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                  title={prog.judul}
                />
              ))}
            </div>

            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-2">
              <span className="hidden sm:inline">Geser untuk melihat program lainnya</span>
              <span className="font-mono text-slate-700 font-bold">
                {currentIndex + 1} dari {totalSlides}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Program Detail Popup Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="relative h-48 bg-slate-950">
              <img
                src={selectedDetail.gambar_url}
                alt={selectedDetail.judul}
                className="w-full h-full object-cover"
              />
              {selectedDetail.warna_tema && selectedDetail.warna_tema !== 'none' && (
                <div
                  className={`absolute inset-0 bg-linear-to-t ${
                    selectedDetail.warna_tema
                  } opacity-75 mix-blend-multiply`}
                />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-slate-950 via-slate-950/30 to-transparent" />

              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="absolute top-3 right-3 p-1.5 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="absolute bottom-3 left-4 right-4 text-white">
                <span className="px-2.5 py-0.5 bg-amber-400 text-amber-950 rounded-md text-[10px] font-black uppercase inline-block mb-1">
                  {selectedDetail.badge || selectedDetail.kategori}
                </span>
                <h3 className="text-lg font-black leading-tight">{selectedDetail.judul}</h3>
              </div>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              {selectedDetail.subjudul && (
                <p className="text-xs font-bold text-blue-600">{selectedDetail.subjudul}</p>
              )}
              <p className="text-xs text-slate-600 leading-relaxed">{selectedDetail.deskripsi}</p>

              {Array.isArray(selectedDetail.fitur) && selectedDetail.fitur.length > 0 && (
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2.5">
                  <div className="text-xs font-extrabold text-slate-800">
                    Fasilitas & Kurikulum Pembelajaran:
                  </div>
                  <div className="space-y-2">
                    {selectedDetail.fitur.map((f, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="font-medium">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDetail(null)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Tutup
                </button>
                <a
                  href={
                    selectedDetail.link_pendaftaran ||
                    `https://wa.me/?text=Halo%20Admin,%20saya%20ingin%20mendaftar%20program%20${encodeURIComponent(
                      selectedDetail.judul
                    )}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black text-center flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20"
                >
                  <span>{selectedDetail.teks_tombol || 'Daftar Sekarang'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
