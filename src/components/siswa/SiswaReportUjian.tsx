import React, { useEffect, useState } from 'react';
import { KategoriUjian, RiwayatPercobaan, Ujian, User } from '../../types';
import {
  BarChart3,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Award,
  TrendingUp,
  Clock,
  Calendar,
  Eye,
  X,
  BookOpen,
  Check,
  FileSpreadsheet,
  AlertCircle,
  Filter,
  Search,
  RefreshCw,
  Layers,
  PieChart as PieIcon,
  Tag,
  Printer,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { formatIndoDate } from '../../lib/utils';
import { CetakRaporSiswaModal } from './CetakRaporSiswaModal';
import { CetakHasilSiswaModal } from '../admin/CetakHasilSiswaModal';

interface SiswaReportUjianProps {
  user: User;
  initialOpenPrint?: boolean;
}

export interface ExamAttemptAnalysis {
  attempt: RiwayatPercobaan;
  exam?: Ujian;
  examTitle: string;
  subject: string;
  kategoriId: string;
  kategoriNama: string;
  totalQuestions: number;
  benarCount: number;
  salahCount: number;
  kosongCount: number;
  scorePct: number;
  maxScore: number;
  kkm: number;
  isLulus: boolean;
}

export const SiswaReportUjian: React.FC<SiswaReportUjianProps> = ({ user, initialOpenPrint = false }) => {
  const [riwayats, setRiwayats] = useState<RiwayatPercobaan[]>([]);
  const [ujians, setUjians] = useState<Ujian[]>([]);
  const [kategoris, setKategoris] = useState<KategoriUjian[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedAttempt, setSelectedAttempt] = useState<ExamAttemptAnalysis | null>(null);

  // Print Modals State
  const [showPrintRaporModal, setShowPrintRaporModal] = useState<boolean>(initialOpenPrint);
  const [printingAttempt, setPrintingAttempt] = useState<ExamAttemptAnalysis | null>(null);

  useEffect(() => {
    if (initialOpenPrint) {
      setShowPrintRaporModal(true);
    }
  }, [initialOpenPrint]);

  // Filters
  const [selectedKategoriId, setSelectedKategoriId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterKetuntasan, setFilterKetuntasan] = useState<'semua' | 'lulus' | 'tidak_lulus'>('semua');
  const [chartMode, setChartMode] = useState<'skor' | 'jawaban' | 'komparasi'>('skor');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resRiwayat, resUjians, resKategori] = await Promise.all([
        fetch(`/api/riwayat?siswa_id=${user.id}`),
        fetch('/api/ujians'),
        fetch('/api/kategori'),
      ]);

      const dataRiwayat = await resRiwayat.json();
      const dataUjians = await resUjians.json();
      const dataKategori = await resKategori.json();

      setRiwayats(Array.isArray(dataRiwayat) ? dataRiwayat : []);
      setUjians(Array.isArray(dataUjians) ? dataUjians : []);
      setKategoris(Array.isArray(dataKategori) ? dataKategori : []);
    } catch (err) {
      console.error('Gagal mengambil data report ujian:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user.id]);

  // Map each attempt to an analysis object
  const analyses: ExamAttemptAnalysis[] = riwayats.map((att) => {
    const exam = ujians.find((u) => u.id === att.ujian_id);
    const questions = exam?.list_soal || [];
    const totalQuestions = questions.length || Object.keys(att.jawaban || {}).length || 10;

    // Resolve Category
    const katFound = kategoris.find((k) => k.id === exam?.kategori_id);
    const kategoriId = exam?.kategori_id || katFound?.id || 'kat-umum';
    const kategoriNama = exam?.kategori_nama || katFound?.nama || 'Umum / Lainnya';

    let benarCount = 0;
    let salahCount = 0;
    let kosongCount = 0;

    if (questions.length > 0) {
      questions.forEach((q) => {
        const studentAnsObj = att.jawaban ? att.jawaban[q.nomor_soal] : undefined;
        const studentAns = studentAnsObj?.jawaban;

        if (
          studentAns === undefined ||
          studentAns === null ||
          studentAns === '' ||
          (Array.isArray(studentAns) && studentAns.length === 0)
        ) {
          kosongCount++;
          return;
        }

        if (q.tipe_soal === 'pg_standard' || q.tipe_soal === 'benar_salah') {
          if (
            typeof studentAns === 'string' &&
            typeof q.kunci_jawaban === 'string' &&
            studentAns.trim().toUpperCase() === q.kunci_jawaban.trim().toUpperCase()
          ) {
            benarCount++;
          } else {
            salahCount++;
          }
        } else if (q.tipe_soal === 'mc_kompleks') {
          const studentArr = Array.isArray(studentAns)
            ? studentAns.map((s) => s.trim().toUpperCase()).sort()
            : [];
          const keyArr = Array.isArray(q.kunci_jawaban)
            ? q.kunci_jawaban.map((k) => k.trim().toUpperCase()).sort()
            : typeof q.kunci_jawaban === 'string'
            ? [q.kunci_jawaban.trim().toUpperCase()]
            : [];

          if (
            studentArr.length === keyArr.length &&
            studentArr.every((v, i) => v === keyArr[i])
          ) {
            benarCount++;
          } else {
            salahCount++;
          }
        } else if (q.tipe_soal === 'essai') {
          if (att.catat_essai && att.catat_essai[q.nomor_soal]) {
            const essayPoin = att.catat_essai[q.nomor_soal].poin || 0;
            if (essayPoin > 0) {
              benarCount++;
            } else {
              salahCount++;
            }
          } else {
            if (typeof studentAns === 'string' && studentAns.trim().length > 0) {
              benarCount++;
            } else {
              kosongCount++;
            }
          }
        }
      });
    } else {
      const maxPossible = (att.total_skor_objektif_maks || 80) + (att.total_skor_essai_maks || 20);
      const ratio = maxPossible > 0 ? att.total_skor / maxPossible : 0;
      benarCount = Math.round(ratio * totalQuestions);
      salahCount = totalQuestions - benarCount;
      kosongCount = 0;
    }

    const maxScore = (att.total_skor_objektif_maks || 0) + (att.total_skor_essai_maks || 0);
    const scorePct = maxScore > 0 ? Math.round((att.total_skor / maxScore) * 100) : att.total_skor;
    const kkm = 75; // Standard Passing Grade
    const isLulus = scorePct >= kkm;

    return {
      attempt: att,
      exam,
      examTitle: exam?.judul || `Ujian #${att.ujian_id}`,
      subject: exam?.mata_pelajaran || 'Mata Pelajaran',
      kategoriId,
      kategoriNama,
      totalQuestions,
      benarCount,
      salahCount,
      kosongCount,
      scorePct,
      maxScore,
      kkm,
      isLulus,
    };
  });

  // Extract distinct category options from actual student data & database
  const availableCategories = Array.from(
    new Set([
      ...kategoris.map((k) => JSON.stringify({ id: k.id, nama: k.nama })),
      ...analyses.map((a) => JSON.stringify({ id: a.kategoriId, nama: a.kategoriNama })),
    ])
  )
    .map((str) => JSON.parse(str))
    .filter((k) => k.id && k.nama);

  // Filter analyses based on Category Filter
  const analysesInCategory = selectedKategoriId === 'all'
    ? analyses
    : analyses.filter((a) => a.kategoriId === selectedKategoriId);

  // Further filter for Search and Ketuntasan (for list table)
  const filteredAnalyses = analysesInCategory.filter((item) => {
    const matchSearch =
      (item.examTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.subject || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.kategoriNama || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchStatus =
      filterKetuntasan === 'semua'
        ? true
        : filterKetuntasan === 'lulus'
        ? item.isLulus
        : !item.isLulus;

    return matchSearch && matchStatus;
  });

  // Calculate Overall / Category Aggregates
  const totalAttempts = analysesInCategory.length;
  const avgScore = totalAttempts > 0
    ? Math.round((analysesInCategory.reduce((acc, curr) => acc + curr.scorePct, 0) / totalAttempts) * 10) / 10
    : 0;

  const totalPassed = analysesInCategory.filter((a) => a.isLulus).length;
  const passRate = totalAttempts > 0 ? Math.round((totalPassed / totalAttempts) * 100) : 0;

  const aggregateBenar = analysesInCategory.reduce((acc, curr) => acc + curr.benarCount, 0);
  const aggregateSalah = analysesInCategory.reduce((acc, curr) => acc + curr.salahCount, 0);
  const aggregateKosong = analysesInCategory.reduce((acc, curr) => acc + curr.kosongCount, 0);

  // Grouped Data for Category Comparison
  const categorySummaryData = availableCategories.map((kat) => {
    const katAttempts = analyses.filter((a) => a.kategoriId === kat.id);
    const count = katAttempts.length;
    const avg = count > 0 ? Math.round(katAttempts.reduce((acc, c) => acc + c.scorePct, 0) / count) : 0;
    const passed = katAttempts.filter((a) => a.isLulus).length;
    const pRate = count > 0 ? Math.round((passed / count) * 100) : 0;

    return {
      kategoriId: kat.id,
      kategoriNama: kat.nama,
      shortNama: kat.nama.length > 20 ? kat.nama.slice(0, 18) + '...' : kat.nama,
      count,
      avgSkor: avg,
      passRate: pRate,
      lulusCount: passed,
      tidakLulusCount: count - passed,
    };
  }).filter((item) => item.count > 0);

  // Chart Data per Exam in Selected Category Filter
  const chartScoreData = [...analysesInCategory].reverse().map((a) => ({
    name: a.examTitle.length > 20 ? a.examTitle.slice(0, 20) + '...' : a.examTitle,
    fullTitle: a.examTitle,
    skor: a.scorePct,
    kkm: a.kkm,
    isLulus: a.isLulus,
    mapel: a.subject,
    kategori: a.kategoriNama,
    benar: a.benarCount,
    salah: a.salahCount,
    kosong: a.kosongCount,
  }));

  const pieDistributionData = [
    { name: 'Benar', value: aggregateBenar, color: '#10b981' },
    { name: 'Salah', value: aggregateSalah, color: '#f43f5e' },
    { name: 'Kosong', value: aggregateKosong, color: '#f59e0b' },
  ].filter((d) => d.value > 0);

  const activeCategoryObj = availableCategories.find((k) => k.id === selectedKategoriId);

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold mb-2">
            <BarChart3 className="w-4 h-4 text-blue-600" />
            <span>Rapor & Analisis Hasil CBT Siswa</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Report Ujian Berdasarkan Kelompok Kategori
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Analisis grafik hasil ujian yang dikelompokkan berdasarkan kategori ujian. Gunakan filter untuk mengisolasi kategori tertentu.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0 flex-wrap">
          <button
            onClick={() => setShowPrintRaporModal(true)}
            disabled={analyses.length === 0}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all shadow-xs ${
              analyses.length > 0
                ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-blue-500/20'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
            title="Cetak Rapor & Transkrip Evaluasi Belajar Siswa (A4)"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Rapor & Laporan Hasil</span>
          </button>

          <button
            onClick={fetchData}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer"
            title="Refresh Data Riwayat"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Segarkan Data</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 text-xs">
          Memuat analisis data ujian per kategori...
        </div>
      ) : analyses.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-500 text-xs space-y-3">
          <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-extrabold text-sm text-slate-800">Belum Ada Riwayat Ujian</p>
          <p className="text-slate-400 max-w-md mx-auto">
            Anda belum memiliki riwayat pengerjaan ujian. Pilih paket ujian pada menu <strong>Ujianku</strong> untuk memulai.
          </p>
        </div>
      ) : (
        <>
          {/* SYSTEM FILTER BAR BY KATEGORI UJIAN */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Sistem Filter Kategori Ujian:
                </span>
              </div>

              <span className="text-[11px] font-bold text-slate-400">
                Menampilkan: {selectedKategoriId === 'all' ? 'Semua Kategori' : activeCategoryObj?.nama} ({totalAttempts} Ujian)
              </span>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={() => setSelectedKategoriId('all')}
                className={`px-4 py-2 rounded-2xl text-xs font-extrabold shrink-0 transition-all cursor-pointer flex items-center gap-2 ${
                  selectedKategoriId === 'all'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>Semua Kategori</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-black">
                  {analyses.length}
                </span>
              </button>

              {availableCategories.map((kat) => {
                const count = analyses.filter((a) => a.kategoriId === kat.id).length;
                const isSelected = selectedKategoriId === kat.id;

                return (
                  <button
                    key={kat.id}
                    onClick={() => setSelectedKategoriId(kat.id)}
                    className={`px-4 py-2 rounded-2xl text-xs font-extrabold shrink-0 transition-all cursor-pointer flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Tag className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-blue-600'}`} />
                    <span>{kat.nama}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SUMMARY METRICS FOR SELECTED CATEGORY */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Average Score */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500">Rata-Rata Nilai</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{avgScore}</span>
                <span className="text-xs text-slate-400 font-extrabold">/ 100</span>
              </div>
              <div className="mt-3 text-[11px] font-semibold text-slate-500">
                {selectedKategoriId === 'all'
                  ? `Hasil dari ${totalAttempts} ujian semua kategori`
                  : `Kategori: ${activeCategoryObj?.nama}`}
              </div>
            </div>

            {/* Card 2: Pass Rate / Ketuntasan */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500">Ketuntasan (KKM 75)</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Award className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-600">{passRate}%</span>
                <span className="text-xs text-slate-400 font-bold">({totalPassed}/{totalAttempts} Lulus)</span>
              </div>
              <div className="mt-3 text-[11px] font-semibold text-slate-500">
                {totalPassed === totalAttempts && totalAttempts > 0 ? (
                  <span className="text-emerald-600 font-bold">🎉 Tuntas di Semua Ujian Kategori Ini</span>
                ) : (
                  <span>{totalAttempts - totalPassed} Ujian Belum Lulus KKM</span>
                )}
              </div>
            </div>

            {/* Card 3: Total Benar */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500">Total Soal Benar</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-600">{aggregateBenar}</span>
                <span className="text-xs text-slate-400 font-bold">Soal</span>
              </div>
              <div className="mt-3 text-[11px] font-semibold text-slate-500">
                Jawaban Dijawab Tepat
              </div>
            </div>

            {/* Card 4: Salah & Kosong */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500">Salah & Kosong</span>
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  <XCircle className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div>
                  <span className="text-2xl font-black text-rose-600">{aggregateSalah}</span>
                  <span className="text-[10px] text-slate-400 block font-bold">Salah</span>
                </div>
                <div className="h-8 w-px bg-slate-200" />
                <div>
                  <span className="text-2xl font-black text-amber-500">{aggregateKosong}</span>
                  <span className="text-[10px] text-slate-400 block font-bold">Kosong</span>
                </div>
              </div>
              <div className="mt-2 text-[11px] font-semibold text-slate-500">
                Evaluasi Soal Terlewat/Salah
              </div>
            </div>
          </div>

          {/* MAIN GRAPHICS / CHARTS SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Bar Chart Panel */}
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-blue-600" />
                    <span>
                      {chartMode === 'komparasi'
                        ? 'Grafik Komparasi Rata-Rata Per Kategori'
                        : chartMode === 'jawaban'
                        ? 'Grafik Analisis Jawaban Benar, Salah, & Kosong'
                        : `Grafik Hasil Ujian Kategori: ${
                            selectedKategoriId === 'all' ? 'Semua Kategori' : activeCategoryObj?.nama
                          }`}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {chartMode === 'komparasi'
                      ? 'Perbandingan rata-rata nilai dan ketuntasan antar kelompok kategori.'
                      : 'Menampilkan performa ujian yang terkelompok pada kategori terpilih.'}
                  </p>
                </div>

                {/* Chart View Toggle Controls */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl text-xs font-bold self-start sm:self-auto shrink-0">
                  <button
                    onClick={() => setChartMode('skor')}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                      chartMode === 'skor' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600'
                    }`}
                  >
                    Skor & KKM
                  </button>
                  <button
                    onClick={() => setChartMode('jawaban')}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                      chartMode === 'jawaban' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600'
                    }`}
                  >
                    Benar / Salah
                  </button>
                  <button
                    onClick={() => setChartMode('komparasi')}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                      chartMode === 'komparasi' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600'
                    }`}
                  >
                    Komparasi Kategori
                  </button>
                </div>
              </div>

              {/* Display Chart based on selected chartMode */}
              {totalAttempts === 0 ? (
                <div className="h-72 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <AlertCircle className="w-8 h-8 text-slate-300 mb-2" />
                  <span>Tidak ada ujian untuk kategori ini.</span>
                </div>
              ) : chartMode === 'komparasi' ? (
                /* Mode 3: Category Comparison Bar Chart */
                <div className="h-72 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categorySummaryData} margin={{ top: 20, right: 20, left: -20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="shortNama"
                        tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }}
                        interval={0}
                      />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        formatter={(val: any, name: any) => [
                          name === 'avgSkor' ? `${val} / 100` : `${val}%`,
                          name === 'avgSkor' ? 'Rata-Rata Nilai' : 'Tingkat Ketuntasan',
                        ]}
                        labelFormatter={(label, items) => {
                          const item = items && items[0] ? items[0].payload : null;
                          return item ? `${item.kategoriNama} (${item.count} Ujian)` : label;
                        }}
                        contentStyle={{
                          borderRadius: '16px',
                          borderColor: '#e2e8f0',
                          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      />
                      <ReferenceLine y={75} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: 'KKM 75', fill: '#f43f5e', fontSize: 10, fontWeight: 800 }} />
                      <Bar dataKey="avgSkor" name="Rata-Rata Nilai" radius={[8, 8, 0, 0]} barSize={40}>
                        {categorySummaryData.map((entry, index) => (
                          <Cell
                            key={`cell-cat-${index}`}
                            fill={entry.avgSkor >= 75 ? '#3b82f6' : '#f43f5e'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : chartMode === 'jawaban' ? (
                /* Mode 2: Stacked/Grouped Benar, Salah, Kosong */
                <div className="h-72 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartScoreData} margin={{ top: 20, right: 20, left: -20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                        interval={0}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '16px',
                          borderColor: '#e2e8f0',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Bar dataKey="benar" name="Jawaban Benar" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                      <Bar dataKey="salah" name="Jawaban Salah" fill="#f43f5e" radius={[4, 4, 0, 0]} barSize={20} />
                      <Bar dataKey="kosong" name="Tidak Dijawab (Kosong)" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                /* Mode 1: Scores with KKM Threshold Line */
                <div className="h-72 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartScoreData} margin={{ top: 20, right: 20, left: -20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                        interval={0}
                      />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        formatter={(val: any) => [`${val} / 100`, 'Nilai Ujian']}
                        labelFormatter={(label, items) => {
                          const item = items && items[0] ? items[0].payload : null;
                          return item ? `${item.fullTitle} (${item.kategori} - ${item.mapel})` : label;
                        }}
                        contentStyle={{
                          borderRadius: '16px',
                          borderColor: '#e2e8f0',
                          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      />
                      <ReferenceLine
                        y={75}
                        stroke="#f43f5e"
                        strokeDasharray="4 4"
                        label={{
                          value: 'Batas KKM 75',
                          fill: '#f43f5e',
                          fontSize: 11,
                          fontWeight: 800,
                          position: 'insideTopRight',
                        }}
                      />
                      <Bar dataKey="skor" radius={[8, 8, 0, 0]} barSize={36}>
                        {chartScoreData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.skor >= 75 ? '#10b981' : '#f43f5e'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Pie Chart Panel (Distribusi Jawaban) */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <PieIcon className="w-5 h-5 text-emerald-600" />
                  <span>Proporsi Jawaban Soal</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Distribusi kumulatif Benar, Salah, & Kosong pada kategori terpilih.
                </p>
              </div>

              <div className="h-56 w-full relative my-auto">
                {pieDistributionData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieDistributionData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={5}
                      >
                        {pieDistributionData.map((entry, index) => (
                          <Cell key={`pie-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => [`${val} Soal`, 'Jumlah']}
                        contentStyle={{
                          borderRadius: '12px',
                          borderColor: '#e2e8f0',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(value) => (
                          <span className="text-xs font-bold text-slate-700">{value}</span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    Tidak ada data jawaban
                  </div>
                )}
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-slate-600 flex justify-around text-center">
                <div>
                  <span className="block text-emerald-600 font-extrabold text-sm">{aggregateBenar}</span>
                  <span className="text-[10px] text-slate-400">Benar</span>
                </div>
                <div>
                  <span className="block text-rose-600 font-extrabold text-sm">{aggregateSalah}</span>
                  <span className="text-[10px] text-slate-400">Salah</span>
                </div>
                <div>
                  <span className="block text-amber-500 font-extrabold text-sm">{aggregateKosong}</span>
                  <span className="text-[10px] text-slate-400">Kosong</span>
                </div>
              </div>
            </div>
          </div>

          {/* TABLE / LIST DETAIL RIWAYAT UJIAN */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                  <span>Daftar Riwayat Ujian per Kategori</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Detail riwayat ujian yang telah diselesaikan pada kategori terpilih.
                </p>
              </div>

              {/* Filter Search & Status */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari Judul Ujian / Mapel..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>

                <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700">
                  <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={filterKetuntasan}
                    onChange={(e) => setFilterKetuntasan(e.target.value as any)}
                    className="bg-transparent border-none focus:outline-none cursor-pointer"
                  >
                    <option value="semua">Semua Status KKM</option>
                    <option value="lulus">LULUS (≥ 75)</option>
                    <option value="tidak_lulus">TIDAK LULUS (&lt; 75)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* List of Attempt Cards */}
            <div className="space-y-3 pt-2">
              {filteredAnalyses.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Tidak ada riwayat ujian yang sesuai dengan filter kategori & pencarian ini.
                </div>
              ) : (
                filteredAnalyses.map((item) => (
                  <div
                    key={item.attempt.id}
                    className="bg-slate-50/70 hover:bg-slate-50 p-5 rounded-2xl border border-slate-200/80 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    {/* Left: Info Ujian */}
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Kategori Badge */}
                        <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-900 rounded-md text-[10px] font-black uppercase tracking-tight flex items-center gap-1">
                          <Tag className="w-3 h-3 text-indigo-600" />
                          <span>{item.kategoriNama}</span>
                        </span>

                        <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-md text-[10px] font-extrabold">
                          {item.subject}
                        </span>

                        {/* Badge Ketuntasan Lulus / Tidak Lulus */}
                        {item.isLulus ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-md text-[10px] font-black">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>LULUS (KKM {item.kkm})</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-100 text-rose-800 border border-rose-200 rounded-md text-[10px] font-black">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>TIDAK LULUS (KKM {item.kkm})</span>
                          </span>
                        )}

                        <span className="text-[11px] text-slate-400 font-medium">
                          Percobaan ke-{item.attempt.percobaan_ke}
                        </span>
                      </div>

                      <h4 className="font-extrabold text-slate-900 text-sm">{item.examTitle}</h4>

                      <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatIndoDate(item.attempt.waktu_selesai)}</span>
                        </span>

                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{Math.round(item.attempt.durasi_detik / 60)} Menit Pengerjaan</span>
                        </span>
                      </div>
                    </div>

                    {/* Right: Metric Score Pill Breakdown */}
                    <div className="flex items-center gap-4 shrink-0 justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-200/80">
                      {/* Metric Pill Benar / Salah / Kosong */}
                      <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200/80 shadow-2xs">
                        <div className="text-center px-1.5">
                          <span className="block font-black text-emerald-600 text-sm">
                            {item.benarCount}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase">Benar</span>
                        </div>
                        <div className="h-6 w-px bg-slate-200" />
                        <div className="text-center px-1.5">
                          <span className="block font-black text-rose-600 text-sm">
                            {item.salahCount}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase">Salah</span>
                        </div>
                        <div className="h-6 w-px bg-slate-200" />
                        <div className="text-center px-1.5">
                          <span className="block font-black text-amber-500 text-sm">
                            {item.kosongCount}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase">Kosong</span>
                        </div>
                      </div>

                      {/* Skor Akhir */}
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Nilai Akhir
                        </span>
                        <span
                          className={`text-2xl font-black ${
                            item.isLulus ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {item.scorePct}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold"> / 100</span>
                      </div>

                      {/* Action Buttons: Cetak & Detail Modal */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setPrintingAttempt(item)}
                          className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl transition-colors cursor-pointer"
                          title="Cetak Lembar Hasil Ujian (PDF/Print)"
                        >
                          <Printer className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setSelectedAttempt(item)}
                          className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl transition-colors cursor-pointer"
                          title="Lihat Detail Analisis Jawaban Soal"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* DETAIL ATTEMPT ANALYSIS MODAL */}
      {selectedAttempt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 font-extrabold rounded text-[10px]">
                    {selectedAttempt.kategoriNama}
                  </span>
                  <span className="text-[11px] text-slate-500 font-bold">
                    {selectedAttempt.subject}
                  </span>
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  {selectedAttempt.examTitle}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPrintingAttempt(selectedAttempt)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                  title="Cetak Lembar Evaluasi Ujian Ini"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cetak Hasil</span>
                </button>

                <button
                  onClick={() => setSelectedAttempt(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Score Header Card */}
              <div
                className={`p-5 rounded-2xl border flex items-center justify-between gap-4 ${
                  selectedAttempt.isLulus
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-rose-50/70 border-rose-200'
                }`}
              >
                <div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase mb-1 ${
                      selectedAttempt.isLulus
                        ? 'bg-emerald-200 text-emerald-900'
                        : 'bg-rose-200 text-rose-900'
                    }`}
                  >
                    STATUS KETUNTASAN: {selectedAttempt.isLulus ? 'LULUS (TUNTAS)' : 'TIDAK LULUS'}
                  </span>
                  <h4 className="font-black text-slate-900 text-base">
                    Skor Nilai: {selectedAttempt.scorePct} / 100
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5 font-medium">
                    Standar KKM Sekolah: {selectedAttempt.kkm} | Total Skor Mentah:{' '}
                    {selectedAttempt.attempt.total_skor} dari {selectedAttempt.maxScore}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-slate-700">
                    <span className="text-emerald-600">
                      Benar: {selectedAttempt.benarCount}
                    </span>{' '}
                    |{' '}
                    <span className="text-rose-600">
                      Salah: {selectedAttempt.salahCount}
                    </span>{' '}
                    |{' '}
                    <span className="text-amber-600">
                      Kosong: {selectedAttempt.kosongCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Questions List Analysis */}
              <div className="space-y-3">
                <h5 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                  Rincian Jawaban Soal Ujian:
                </h5>

                {selectedAttempt.exam?.list_soal && selectedAttempt.exam.list_soal.length > 0 ? (
                  selectedAttempt.exam.list_soal.map((q) => {
                    const studentAnsObj = selectedAttempt.attempt.jawaban
                      ? selectedAttempt.attempt.jawaban[q.nomor_soal]
                      : undefined;
                    const studentAns = studentAnsObj?.jawaban;

                    const isBlank =
                      studentAns === undefined ||
                      studentAns === null ||
                      studentAns === '' ||
                      (Array.isArray(studentAns) && studentAns.length === 0);

                    let isCorrect = false;
                    if (!isBlank) {
                      if (q.tipe_soal === 'pg_standard' || q.tipe_soal === 'benar_salah') {
                        if (
                          typeof studentAns === 'string' &&
                          typeof q.kunci_jawaban === 'string' &&
                          studentAns.trim().toUpperCase() === q.kunci_jawaban.trim().toUpperCase()
                        ) {
                          isCorrect = true;
                        }
                      } else if (q.tipe_soal === 'mc_kompleks') {
                        const studentArr = Array.isArray(studentAns)
                          ? studentAns.map((s) => s.trim().toUpperCase()).sort()
                          : [];
                        const keyArr = Array.isArray(q.kunci_jawaban)
                          ? q.kunci_jawaban.map((k) => k.trim().toUpperCase()).sort()
                          : typeof q.kunci_jawaban === 'string'
                          ? [q.kunci_jawaban.trim().toUpperCase()]
                          : [];
                        if (
                          studentArr.length === keyArr.length &&
                          studentArr.every((v, i) => v === keyArr[i])
                        ) {
                          isCorrect = true;
                        }
                      } else if (q.tipe_soal === 'essai') {
                        if (
                          selectedAttempt.attempt.catat_essai &&
                          selectedAttempt.attempt.catat_essai[q.nomor_soal]
                        ) {
                          isCorrect =
                            (selectedAttempt.attempt.catat_essai[q.nomor_soal].poin || 0) > 0;
                        } else {
                          isCorrect = true;
                        }
                      }
                    }

                    return (
                      <div
                        key={q.id || q.nomor_soal}
                        className={`p-4 rounded-2xl border text-xs space-y-2 ${
                          isBlank
                            ? 'bg-amber-50/50 border-amber-200'
                            : isCorrect
                            ? 'bg-emerald-50/40 border-emerald-200'
                            : 'bg-rose-50/40 border-rose-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-900">
                            Soal No. {q.nomor_soal} ({q.tipe_soal.toUpperCase()})
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md text-[10px] ${
                              isBlank
                                ? 'bg-amber-100 text-amber-800'
                                : isCorrect
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isBlank ? (
                              <>
                                <HelpCircle className="w-3 h-3 text-amber-600" /> KOSONG
                              </>
                            ) : isCorrect ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" /> BENAR (+{q.bobot_nilai})
                              </>
                            ) : (
                              <>
                                <X className="w-3 h-3 text-rose-600" /> SALAH (0)
                              </>
                            )}
                          </span>
                        </div>

                        {q.teks_soal && (
                          <p className="text-slate-800 font-medium bg-white p-2.5 rounded-xl border border-slate-100">
                            {q.teks_soal}
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                          <div className="bg-white p-2 rounded-xl border border-slate-200">
                            <span className="text-slate-400 font-bold block">Jawaban Anda:</span>
                            <span className="font-extrabold text-slate-900">
                              {isBlank
                                ? 'Tidak Dijawab'
                                : Array.isArray(studentAns)
                                ? studentAns.join(', ')
                                : String(studentAns)}
                            </span>
                          </div>

                          <div className="bg-white p-2 rounded-xl border border-slate-200">
                            <span className="text-slate-400 font-bold block">Kunci Jawaban:</span>
                            <span className="font-extrabold text-blue-600">
                              {q.kunci_jawaban
                                ? Array.isArray(q.kunci_jawaban)
                                  ? q.kunci_jawaban.join(', ')
                                  : String(q.kunci_jawaban)
                                : 'Dikoreksi Pengajar'}
                            </span>
                          </div>
                        </div>

                        {q.tipe_soal === 'essai' &&
                          selectedAttempt.attempt.catat_essai &&
                          selectedAttempt.attempt.catat_essai[q.nomor_soal] && (
                            <div className="p-2.5 bg-blue-50/80 rounded-xl border border-blue-100 text-[11px]">
                              <span className="font-bold text-blue-800 block">Catatan Koreksi Pengajar:</span>
                              <p className="text-slate-700 italic">
                                {selectedAttempt.attempt.catat_essai[q.nomor_soal].catatan ||
                                  'Tanpa catatan'}
                              </p>
                            </div>
                          )}
                      </div>
                    );
                  })
                ) : (
                  <div className="p-4 bg-slate-50 rounded-xl text-slate-500 font-medium">
                    Rincian soal tidak tersedia secara spesifik.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <button
                onClick={() => setPrintingAttempt(selectedAttempt)}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer transition-all shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Lembar Evaluasi (PDF/Print)</span>
              </button>

              <button
                onClick={() => setSelectedAttempt(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer transition-colors text-xs"
              >
                Tutup Analisis
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CETAK RAPOR LENGKAP SISWA MODAL */}
      {showPrintRaporModal && (
        <CetakRaporSiswaModal
          user={user}
          analyses={analyses}
          selectedKategoriId={selectedKategoriId}
          kategoris={kategoris}
          onClose={() => setShowPrintRaporModal(false)}
        />
      )}

      {/* CETAK HASIL LEMBAR EVALUASI UJIAN SPESIFIK MODAL */}
      {printingAttempt && (
        <CetakHasilSiswaModal
          record={printingAttempt.attempt}
          ujian={printingAttempt.exam}
          onClose={() => setPrintingAttempt(null)}
        />
      )}
    </div>
  );
};
