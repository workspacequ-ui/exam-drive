import React, { useEffect, useState, useRef } from 'react';
import {
  JawabanItem,
  PernyataanBS,
  RiwayatPercobaan,
  Soal,
  TipeSoal,
  Ujian,
  User,
} from '../../types';
import { formatCountdown, transformGoogleDriveUrl } from '../../lib/utils';
import { sendToGasWebhook } from '../../lib/googleAppsScriptService';
import {
  Clock,
  Send,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  CheckCircle2,
  Bookmark,
  FileText,
  Sparkles,
  Maximize2,
  RotateCw,
  Info,
  Check,
  X,
  Flag,
  BarChart3,
  ChevronUp,
  ChevronDown,
  Laptop,
  Globe,
  Grid,
  List,
  Eye,
  Columns,
  Maximize,
  Minimize2,
  Sliders,
  ZoomIn,
  ZoomOut,
  FileSpreadsheet,
} from 'lucide-react';

interface ExamWorkspaceProps {
  exam: Ujian;
  student: User;
  attemptNum: number;
  onFinishSubmit: (result: RiwayatPercobaan) => void;
  onCancel: () => void;
}

export const ExamWorkspace: React.FC<ExamWorkspaceProps> = ({
  exam,
  student,
  attemptNum,
  onFinishSubmit,
  onCancel,
}) => {
  const isGoogleMode =
    exam.model_ujian === 'google' ||
    (!exam.model_ujian && Boolean(exam.drive_pdf_url?.includes('drive.google.com')));

  const listSoal: Soal[] = exam.list_soal || [];
  const totalQuestions = listSoal.length;

  const [activeNumber, setActiveNumber] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<number, JawabanItem>>({});
  const [timeLeft, setTimeLeft] = useState<number>(exam.durasi_menit * 60);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [startTime] = useState<string>(new Date().toISOString());

  // Layout View States
  // For CBT Mode: 'focus' (Fokus Soal per Nomor), 'all' (Daftar Semua Soal)
  const [cbtViewMode, setCbtViewMode] = useState<'focus' | 'all'>('focus');

  // Mobile Active Tab for Google Mode (Switch between PDF and LJK on small screens)
  const [mobileGoogleTab, setMobileGoogleTab] = useState<'pdf' | 'ljk'>('pdf');

  // Split Screen Width Proportion State (Desktop): 'ultra_wide' = 75% PDF, 'wide' = 68% PDF, 'balanced' = 55% PDF
  const [splitRatio, setSplitRatio] = useState<'ultra_wide' | 'wide' | 'balanced'>('ultra_wide');

  const driveIframeUrl = transformGoogleDriveUrl(exam.drive_pdf_url);

  // Active question object (for CBT Focus mode)
  const activeSoal: Soal | undefined =
    listSoal.find((s) => s.nomor_soal === activeNumber) || listSoal[0];

  // Refs for scrolling to specific questions in list views
  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const ljkItemRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // Countdown timer effect
  useEffect(() => {
    if (timeLeft <= 0) {
      handleFinalSubmit();
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  // Scroll into view when active question is selected
  const scrollToLjkItem = (num: number) => {
    setActiveNumber(num);
    const target = ljkItemRefs.current[num];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const scrollToCbtCard = (num: number) => {
    setActiveNumber(num);
    const target = cardRefs.current[num];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Handle single choice PG / single BS option with double click reset
  const handleSelectOptionWithReset = (nomorSoal: number, val: string, tipe: TipeSoal) => {
    setAnswers((prev) => {
      const currentVal = prev[nomorSoal]?.jawaban;
      const isSameVal = typeof currentVal === 'string' && currentVal === val;
      const newVal = isSameVal ? '' : val;

      return {
        ...prev,
        [nomorSoal]: {
          nomor_soal: nomorSoal,
          tipe_soal: tipe,
          jawaban: newVal,
          ragu_ragu: prev[nomorSoal]?.ragu_ragu || false,
        },
      };
    });
  };

  // Handle statement Benar/Salah answer with reset
  const handleSetStatementBSWithReset = (
    nomorSoal: number,
    statementId: string,
    val: 'B' | 'S'
  ) => {
    setAnswers((prev) => {
      const currentAnsObj =
        typeof prev[nomorSoal]?.jawaban === 'object' && !Array.isArray(prev[nomorSoal]?.jawaban)
          ? { ...(prev[nomorSoal]?.jawaban as Record<string, string>) }
          : {};

      if (currentAnsObj[statementId] === val) {
        delete currentAnsObj[statementId];
      } else {
        currentAnsObj[statementId] = val;
      }

      return {
        ...prev,
        [nomorSoal]: {
          nomor_soal: nomorSoal,
          tipe_soal: 'benar_salah',
          jawaban: currentAnsObj,
          ragu_ragu: prev[nomorSoal]?.ragu_ragu || false,
        },
      };
    });
  };

  // Toggle Checkbox for MC Kompleks
  const handleToggleMcKompleksOption = (nomorSoal: number, opt: string) => {
    setAnswers((prev) => {
      const current = prev[nomorSoal]?.jawaban;
      let currentArr: string[] = Array.isArray(current) ? [...current] : [];

      if (currentArr.includes(opt)) {
        currentArr = currentArr.filter((o) => o !== opt);
      } else {
        currentArr.push(opt);
      }

      return {
        ...prev,
        [nomorSoal]: {
          nomor_soal: nomorSoal,
          tipe_soal: 'mc_kompleks',
          jawaban: currentArr,
          ragu_ragu: prev[nomorSoal]?.ragu_ragu || false,
        },
      };
    });
  };

  // Handle essay change
  const handleSetEssayAnswer = (nomorSoal: number, text: string) => {
    setAnswers((prev) => ({
      ...prev,
      [nomorSoal]: {
        nomor_soal: nomorSoal,
        tipe_soal: 'essai',
        jawaban: text,
        ragu_ragu: prev[nomorSoal]?.ragu_ragu || false,
      },
    }));
  };

  // Toggle Ragu-Ragu / Flag
  const handleToggleRagu = (nomorSoal: number, tipe: TipeSoal) => {
    setAnswers((prev) => ({
      ...prev,
      [nomorSoal]: {
        nomor_soal: nomorSoal,
        tipe_soal: tipe,
        jawaban: prev[nomorSoal]?.jawaban ?? '',
        ragu_ragu: !prev[nomorSoal]?.ragu_ragu,
      },
    }));
  };

  // Count answered, unanswered, ragu
  let answeredCount = 0;
  let raguCount = 0;

  listSoal.forEach((s) => {
    const ans = answers[s.nomor_soal];
    if (ans) {
      if (ans.ragu_ragu) raguCount++;
      if (
        Array.isArray(ans.jawaban)
          ? ans.jawaban.length > 0
          : typeof ans.jawaban === 'object' && ans.jawaban !== null
          ? Object.keys(ans.jawaban).length > 0
          : Boolean(ans.jawaban)
      ) {
        answeredCount++;
      }
    }
  });

  const unansweredCount = totalQuestions - answeredCount;

  const handleFinalSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const durasiDetik = exam.durasi_menit * 60 - timeLeft;

      const res = await fetch(`/api/ujians/${exam.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siswa_id: student.id,
          siswa_nama: student.nama,
          siswa_nis: student.nis_nip,
          siswa_kelas: student.kelas,
          jawaban: answers,
          waktu_mulai: startTime,
          durasi_detik: durasiDetik,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal mengirim ujian');
      }

      // Realtime Google Apps Script Auto-sync in background without blocking UI
      if (data.result) {
        sendToGasWebhook('insert', 'DB_HASIL_UJIAN', data.result).catch((err) => {
          console.warn('[GAS Auto-Sync] Pengiriman realtime hasil ujian ke Google Spreadsheet terlewati:', err);
        });
      }

      setShowConfirmModal(false);
      onFinishSubmit(data.result);
    } catch (err: any) {
      alert(err.message || 'Gagal mengirim jawaban.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 font-sans select-none overflow-hidden">
      {/* ======================================================== */}
      {/* 1. TOP GLOBAL NAVBAR (ULTRA-SLIM & COMPACT) */}
      {/* ======================================================== */}
      <header className="bg-slate-900 border-b border-slate-800 px-3 py-1 z-40 shrink-0 h-11 flex items-center">
        <div className="w-full flex items-center justify-between gap-2.5">
          {/* Exam Title & Identity */}
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 shadow-sm ${
                isGoogleMode
                  ? 'bg-amber-600 text-white'
                  : 'bg-blue-600 text-white'
              }`}
            >
              {isGoogleMode ? <Globe className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
            </div>

            <div className="min-w-0 flex items-center gap-2">
              <h2 className="font-bold text-xs sm:text-sm text-slate-100 truncate max-w-[160px] sm:max-w-xs md:max-w-md">
                {exam.judul}
              </h2>
              <span
                className={`text-[9px] px-1.5 py-0.5 rounded font-bold border hidden sm:inline ${
                  isGoogleMode
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                }`}
              >
                {isGoogleMode ? 'Drive PDF' : 'CBT'}
              </span>
              <span className="text-[10px] text-slate-400 truncate hidden lg:inline border-l border-slate-800 pl-2">
                {exam.mata_pelajaran} • {student.nama} ({student.nis_nip})
              </span>
            </div>
          </div>

          {/* Center: Live Progress Counter */}
          <div className="hidden md:flex items-center gap-2 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 text-xs font-semibold text-slate-300 shrink-0">
            <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-blue-500 to-emerald-400 rounded-full transition-all duration-300"
                style={{
                  width: `${totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0}%`,
                }}
              />
            </div>
            <span className="text-emerald-400 font-bold text-[11px]">
              {answeredCount}/{totalQuestions}
            </span>
            {raguCount > 0 && (
              <span className="text-amber-400 font-bold text-[11px] border-l border-slate-700 pl-1.5">
                ★ {raguCount}
              </span>
            )}
          </div>

          {/* Right Action Bar: Timer and Submit Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* View Mode Controls for CBT Mode */}
            {!isGoogleMode && (
              <div className="hidden sm:flex items-center bg-slate-800/90 p-0.5 rounded-lg border border-slate-700/80 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCbtViewMode('focus')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    cbtViewMode === 'focus'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Laptop className="w-3 h-3" />
                  <span>Fokus</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCbtViewMode('all')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    cbtViewMode === 'all'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <List className="w-3 h-3" />
                  <span>Semua</span>
                </button>
              </div>
            )}

            {/* Timer Countdown */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold tracking-wider ${
                timeLeft < 300
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                  : 'bg-slate-800 text-blue-300 border border-slate-700'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>{formatCountdown(timeLeft)}</span>
            </div>

            {/* Finish & Submit Button (Compact) */}
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="px-2.5 sm:px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer shrink-0"
              title="Kumpulkan dan Selesaikan Ujian"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kumpulkan</span>
              <span className="sm:hidden">Kirim</span>
            </button>
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. MAIN EXAM WORKSPACE CONTENT (FULL-HEIGHT SPLIT VIEW) */}
      {/* ======================================================== */}
      <main className="flex-1 w-full h-[calc(100vh-44px)] p-0 sm:p-1 md:p-1.5 overflow-hidden flex flex-col">
        {/* ======================================================== */}
        {/* CASE A: GOOGLE DRIVE EMBED PDF EXAM WORKSPACE */}
        {/* ======================================================== */}
        {isGoogleMode && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Mobile Tab Switcher (Visible only on mobile/tablet screens < lg) */}
            <div className="lg:hidden flex items-center justify-between bg-slate-900 border border-slate-800 p-1.5 rounded-2xl mb-2 text-xs shrink-0">
              <div className="flex items-center gap-1 flex-1">
                <button
                  type="button"
                  onClick={() => setMobileGoogleTab('pdf')}
                  className={`flex-1 py-1.5 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
                    mobileGoogleTab === 'pdf'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>1. Naskah PDF Soal</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileGoogleTab('ljk')}
                  className={`flex-1 py-1.5 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
                    mobileGoogleTab === 'ljk'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>2. Lembar Jawab LJK ({answeredCount}/{totalQuestions})</span>
                </button>
              </div>
            </div>

            {/* Workspace Container for Google Drive Mode */}
            <div className="flex-1 flex flex-col lg:flex-row gap-1.5 sm:gap-2 h-full overflow-hidden relative">
              {/* LEFT COLUMN: Spacious Google Drive PDF Viewer Container */}
              <div
                className={`flex flex-col bg-slate-900 border border-slate-800 rounded-none sm:rounded-xl overflow-hidden shadow-lg transition-all ${
                  splitRatio === 'ultra_wide'
                    ? 'w-full lg:w-[75%] xl:w-[76%] h-full'
                    : splitRatio === 'wide'
                    ? 'w-full lg:w-[68%] xl:w-[70%] h-full'
                    : 'w-full lg:w-[56%] xl:w-[58%] h-full'
                } ${
                  mobileGoogleTab === 'ljk' ? 'hidden lg:flex' : 'flex'
                }`}
              >
                {/* PDF Viewer Header Toolbar */}
                <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300 shrink-0 h-9">
                  <div className="flex items-center gap-2 font-bold min-w-0">
                    <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate text-xs">Naskah Soal • {exam.judul}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Split Ratio Width Toggle (Desktop) */}
                    <div className="hidden xl:flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setSplitRatio('ultra_wide')}
                        className={`px-1.5 py-0.5 rounded-md font-semibold transition-all ${
                          splitRatio === 'ultra_wide' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Area PDF Sangat Luas (75%)"
                      >
                        75% Luas
                      </button>
                      <button
                        type="button"
                        onClick={() => setSplitRatio('wide')}
                        className={`px-1.5 py-0.5 rounded-md font-semibold transition-all ${
                          splitRatio === 'wide' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Area PDF Standar (68%)"
                      >
                        68% Standar
                      </button>
                      <button
                        type="button"
                        onClick={() => setSplitRatio('balanced')}
                        className={`px-1.5 py-0.5 rounded-md font-semibold transition-all ${
                          splitRatio === 'balanced' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Area Seimbang (56%)"
                      >
                        56% Seimbang
                      </button>
                    </div>

                    {exam.drive_pdf_url && (
                      <a
                        href={exam.drive_pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors border border-slate-700"
                        title="Buka naskah PDF di tab baru browser"
                      >
                        <ExternalLink className="w-3 h-3 text-blue-400" />
                        <span className="hidden sm:inline">Buka di Tab Baru</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* PDF Viewer Iframe with expansive, unobstructed scrolling area */}
                <div className="flex-1 w-full h-full bg-slate-950 relative overflow-hidden">
                  <iframe
                    src={driveIframeUrl}
                    className="w-full h-full border-0 absolute inset-0"
                    title="Naskah Soal PDF Google Drive"
                    allow="autoplay"
                  />
                </div>

                {/* Mobile Floating Bottom Quick-Answer Dock (Only shown on small screens when viewing PDF tab) */}
                <div className="lg:hidden p-2.5 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 flex flex-col gap-2 shrink-0 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-300">
                        Input Jawaban No:
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={activeNumber <= 1}
                          onClick={() => setActiveNumber((prev) => Math.max(1, prev - 1))}
                          className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center font-bold text-xs"
                        >
                          &lt;
                        </button>
                        <span className="w-8 text-center font-black text-xs text-amber-400 font-mono">
                          #{activeNumber}
                        </span>
                        <button
                          type="button"
                          disabled={activeNumber >= totalQuestions}
                          onClick={() => setActiveNumber((prev) => Math.min(totalQuestions, prev + 1))}
                          className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center font-bold text-xs"
                        >
                          &gt;
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const currentSoal = listSoal.find((s) => s.nomor_soal === activeNumber);
                          if (currentSoal) {
                            handleToggleRagu(activeNumber, currentSoal.tipe_soal);
                          }
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                          answers[activeNumber]?.ragu_ragu
                            ? 'bg-amber-500 text-amber-950 border-amber-400'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {answers[activeNumber]?.ragu_ragu ? '★ Ragu' : '☆ Ragu'}
                      </button>
                    </div>
                  </div>

                  {/* Active Question Quick Buttons on Mobile */}
                  {(() => {
                    const currentSoal = listSoal.find((s) => s.nomor_soal === activeNumber) || listSoal[0];
                    if (!currentSoal) return null;
                    const ansObj = answers[activeNumber];
                    const currentAns = ansObj?.jawaban;

                    if (currentSoal.tipe_soal === 'pg_standard') {
                      return (
                        <div className="flex items-center gap-1.5">
                          {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                            const isSelected = currentAns === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  handleSelectOptionWithReset(activeNumber, opt, 'pg_standard');
                                  if (activeNumber < totalQuestions) {
                                    setTimeout(() => setActiveNumber((p) => Math.min(totalQuestions, p + 1)), 250);
                                  }
                                }}
                                className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-blue-600 text-white border-blue-400 shadow-md ring-2 ring-blue-500/40'
                                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      );
                    }

                    if (currentSoal.tipe_soal === 'benar_salah') {
                      return (
                        <div className="flex items-center gap-2">
                          {['Benar', 'Salah'].map((opt) => {
                            const isSelected = currentAns === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  handleSelectOptionWithReset(activeNumber, opt, 'benar_salah');
                                  if (activeNumber < totalQuestions) {
                                    setTimeout(() => setActiveNumber((p) => Math.min(totalQuestions, p + 1)), 250);
                                  }
                                }}
                                className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                                  isSelected
                                    ? opt === 'Benar'
                                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-md'
                                      : 'bg-rose-600 text-white border-rose-400 shadow-md'
                                    : 'bg-slate-800 text-slate-300 border-slate-700'
                                }`}
                              >
                                {opt.toUpperCase()}
                              </button>
                            );
                          })}
                        </div>
                      );
                    }

                    return (
                      <div className="text-[11px] text-slate-400 text-center py-1">
                        Buka tab Lembar Jawab LJK untuk mengisi jawaban butir ini.
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* RIGHT COLUMN: Dedicated Lembar Jawaban (LJK) Panel */}
              <div
                className={`flex flex-col bg-slate-900 border border-slate-800 rounded-none sm:rounded-xl overflow-hidden shadow-lg transition-all ${
                  splitRatio === 'ultra_wide'
                    ? 'w-full lg:w-[25%] xl:w-[24%] h-full'
                    : splitRatio === 'wide'
                    ? 'w-full lg:w-[32%] xl:w-[30%] h-full'
                    : 'w-full lg:w-[44%] xl:w-[42%] h-full'
                } ${
                  mobileGoogleTab === 'pdf' ? 'hidden lg:flex' : 'flex'
                }`}
              >
                {/* LJK Header Bar */}
                <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0 h-9">
                  <div className="flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                      Lembar Jawab (LJK)
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
                      {answeredCount}/{totalQuestions} Terisi
                    </span>
                  </div>
                </div>

                {/* Quick Number Jump Strip */}
                <div className="px-2 py-1 bg-slate-950 border-b border-slate-800/80 overflow-x-auto shrink-0 flex items-center gap-1 scrollbar-none">
                  <span className="text-[9px] text-slate-500 font-bold uppercase whitespace-nowrap mr-0.5">
                    No:
                  </span>
                  {listSoal.map((s) => {
                    const ansObj = answers[s.nomor_soal];
                    const isRagu = ansObj?.ragu_ragu;
                    const isFilled =
                      Array.isArray(ansObj?.jawaban)
                        ? ansObj.jawaban.length > 0
                        : Boolean(ansObj?.jawaban);

                    return (
                      <button
                        key={s.nomor_soal}
                        type="button"
                        onClick={() => scrollToLjkItem(s.nomor_soal)}
                        className={`w-6 h-6 rounded-md text-[11px] font-bold shrink-0 transition-all cursor-pointer flex items-center justify-center border ${
                          isRagu
                            ? 'bg-amber-500 text-amber-950 border-amber-400 font-black'
                            : isFilled
                            ? 'bg-blue-600 text-white border-blue-500'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-slate-200'
                        }`}
                        title={`Lompat ke Nomor ${s.nomor_soal}`}
                      >
                        {s.nomor_soal}
                      </button>
                    );
                  })}
                </div>

                {/* Scrollable Answer Items List */}
                <div className="flex-1 p-2 sm:p-2.5 overflow-y-auto bg-slate-950/40 space-y-2">
                  {listSoal.length === 0 ? (
                    <div className="py-12 text-center text-slate-500 text-xs col-span-full">
                      Tidak ada butir lembar jawab.
                    </div>
                  ) : (
                    listSoal.map((s) => {
                      const ansObj = answers[s.nomor_soal];
                      const isRagu = ansObj?.ragu_ragu || false;
                      const currentAns = ansObj?.jawaban;

                      const isAnswered =
                        Array.isArray(currentAns)
                          ? currentAns.length > 0
                          : typeof currentAns === 'object' && currentAns !== null
                          ? Object.keys(currentAns).length > 0
                          : Boolean(currentAns);

                      return (
                        <div
                          key={s.nomor_soal}
                          ref={(el) => {
                            ljkItemRefs.current[s.nomor_soal] = el;
                          }}
                          className={`p-2 sm:p-2.5 rounded-xl border transition-all flex items-center gap-2 sm:gap-2.5 ${
                            isRagu
                              ? 'bg-amber-950/30 border-amber-500/60 ring-1 ring-amber-500/30'
                              : isAnswered
                              ? 'bg-slate-900/95 border-slate-700 shadow-xs'
                              : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700'
                          }`}
                        >
                          {/* LEFT COLUMN: Nomor Soal, Tipe Soal & Tombol Ragu */}
                          <div className="flex items-center gap-1.5 shrink-0 min-w-[70px] sm:min-w-[82px]">
                            <span
                              className={`w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                                isRagu
                                  ? 'bg-amber-500 text-amber-950'
                                  : isAnswered
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {s.nomor_soal}
                            </span>

                            <div className="flex flex-col min-w-0">
                              <span className="text-[11px] font-bold text-slate-300 truncate leading-tight">
                                {s.tipe_soal === 'pg_standard' && 'PG'}
                                {s.tipe_soal === 'mc_kompleks' && 'MCK'}
                                {s.tipe_soal === 'benar_salah' && 'B/S'}
                                {s.tipe_soal === 'essai' && 'Esai'}
                              </span>
                              {s.bobot_nilai > 0 && (
                                <span className="text-[9px] text-slate-500 font-medium leading-none">
                                  {s.bobot_nilai} pt
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleRagu(s.nomor_soal, s.tipe_soal)}
                              className={`p-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer shrink-0 ml-auto ${
                                isRagu
                                  ? 'bg-amber-500 text-amber-950 border-amber-400'
                                  : 'bg-slate-800/80 text-slate-500 border-slate-700 hover:text-amber-300 hover:bg-slate-700'
                              }`}
                              title={isRagu ? 'Tanda Ragu Aktif' : 'Tandai Ragu'}
                            >
                              <Bookmark className={`w-3 h-3 ${isRagu ? 'fill-amber-950 text-amber-950' : ''}`} />
                            </button>
                          </div>

                          {/* RIGHT COLUMN: Options Grid based on question type */}
                          <div className="flex-1 min-w-0">
                            {/* 1. Pilihan Ganda Standard (A-E) */}
                            {s.tipe_soal === 'pg_standard' && (
                              <div className="flex items-center gap-1">
                                {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                                  const isSelected = currentAns === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleSelectOptionWithReset(s.nomor_soal, opt, 'pg_standard')
                                      }
                                      className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all cursor-pointer flex items-center justify-center ${
                                        isSelected
                                          ? 'bg-blue-600 text-white border-blue-400 shadow-sm ring-1 ring-blue-500/30 scale-102'
                                          : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {/* 2. MC Kompleks (Centang A-E) */}
                            {s.tipe_soal === 'mc_kompleks' && (
                              <div className="flex items-center gap-1">
                                {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                                  const isChecked =
                                    Array.isArray(currentAns) && currentAns.includes(opt);
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleToggleMcKompleksOption(s.nomor_soal, opt)
                                      }
                                      className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all cursor-pointer flex items-center justify-center gap-0.5 ${
                                        isChecked
                                          ? 'bg-purple-600 text-white border-purple-400 shadow-sm ring-1 ring-purple-500/30 scale-102'
                                          : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                                      }`}
                                    >
                                      {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {/* 3. Benar / Salah */}
                            {s.tipe_soal === 'benar_salah' && (
                              s.pernyataan_bs && s.pernyataan_bs.length > 0 ? (
                                <div className="flex flex-col gap-1 w-full">
                                  {s.pernyataan_bs.map((p, pIdx) => {
                                    const currentAnsObj =
                                      typeof currentAns === 'object' && currentAns !== null
                                        ? (currentAns as Record<string, string>)
                                        : {};
                                    const pAns = currentAnsObj[p.id];
                                    return (
                                      <div
                                        key={p.id}
                                        className="flex items-center justify-between gap-1 text-[10px] bg-slate-950/60 px-1.5 py-0.5 rounded border border-slate-800"
                                      >
                                        <span className="text-slate-400 font-bold truncate max-w-[70px]">
                                          P{pIdx + 1}
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSetStatementBSWithReset(s.nomor_soal, p.id, 'B')
                                            }
                                            className={`px-1.5 py-0.5 rounded font-black text-[10px] border cursor-pointer transition-all ${
                                              pAns === 'B'
                                                ? 'bg-emerald-600 text-white border-emerald-400 shadow-xs'
                                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                                            }`}
                                          >
                                            B
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSetStatementBSWithReset(s.nomor_soal, p.id, 'S')
                                            }
                                            className={`px-1.5 py-0.5 rounded font-black text-[10px] border cursor-pointer transition-all ${
                                              pAns === 'S'
                                                ? 'bg-rose-600 text-white border-rose-400 shadow-xs'
                                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                                            }`}
                                          >
                                            S
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  {['Benar', 'Salah'].map((opt) => {
                                    const isSelected = currentAns === opt;
                                    return (
                                      <button
                                        key={opt}
                                        type="button"
                                        onClick={() =>
                                          handleSelectOptionWithReset(s.nomor_soal, opt, 'benar_salah')
                                        }
                                        className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all cursor-pointer ${
                                          isSelected
                                            ? opt === 'Benar'
                                              ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm ring-1 ring-emerald-500/30'
                                              : 'bg-rose-600 text-white border-rose-400 shadow-sm ring-1 ring-rose-500/30'
                                            : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                                        }`}
                                      >
                                        {opt === 'Benar' ? 'B (BENAR)' : 'S (SALAH)'}
                                      </button>
                                    );
                                  })}
                                </div>
                              )
                            )}

                            {/* 4. Esai */}
                            {s.tipe_soal === 'essai' && (
                              <textarea
                                rows={1}
                                value={typeof currentAns === 'string' ? currentAns : ''}
                                onChange={(e) => handleSetEssayAnswer(s.nomor_soal, e.target.value)}
                                placeholder="Tulis jawaban esai..."
                                className="w-full p-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Bottom LJK Action Banner */}
                <div className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between shrink-0">
                  <div className="text-[11px] text-slate-400">
                    Selesai mengerjakan?
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Kumpulkan</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* CASE B: CBT INTERACTIVE QUESTION EXAM WORKSPACE */}
        {/* ======================================================== */}
        {!isGoogleMode && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {cbtViewMode === 'focus' ? (
              <div className="flex-1 flex flex-col lg:flex-row gap-4 h-full overflow-hidden">
                {/* Left/Center Pane: Active CBT Question Card */}
                <div className="flex-1 bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-8 flex flex-col justify-between overflow-y-auto shadow-xl">
                  {activeSoal ? (
                    <div className="space-y-6">
                      {/* Header of Active Question */}
                      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-black text-base flex items-center justify-center shadow-md">
                            {activeSoal.nomor_soal}
                          </span>
                          <div>
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                              Soal Nomor {activeSoal.nomor_soal} dari {totalQuestions}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              {activeSoal.tipe_soal === 'pg_standard' && (
                                <span className="text-[11px] px-2.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/40 rounded-full font-bold">
                                  Pilihan Ganda
                                </span>
                              )}
                              {activeSoal.tipe_soal === 'mc_kompleks' && (
                                <span className="text-[11px] px-2.5 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded-full font-bold">
                                  MC Kompleks (Centang)
                                </span>
                              )}
                              {activeSoal.tipe_soal === 'benar_salah' && (
                                <span className="text-[11px] px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full font-bold">
                                  Benar / Salah
                                </span>
                              )}
                              {activeSoal.tipe_soal === 'essai' && (
                                <span className="text-[11px] px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full font-bold">
                                  Esai / Uraian
                                </span>
                              )}
                              <span className="text-[11px] text-slate-400 font-semibold">
                                • Bobot: {activeSoal.bobot_nilai} Poin
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Ragu-ragu Toggle Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleRagu(activeSoal.nomor_soal, activeSoal.tipe_soal)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all border cursor-pointer ${
                            answers[activeSoal.nomor_soal]?.ragu_ragu
                              ? 'bg-amber-500 text-amber-950 border-amber-400 shadow-md ring-2 ring-amber-400/30'
                              : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-amber-300 hover:bg-slate-700'
                          }`}
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              answers[activeSoal.nomor_soal]?.ragu_ragu ? 'fill-amber-950' : ''
                            }`}
                          />
                          <span>
                            {answers[activeSoal.nomor_soal]?.ragu_ragu
                              ? 'Tersimpan Ragu-Ragu'
                              : 'Tandai Ragu'}
                          </span>
                        </button>
                      </div>

                      {/* Question Text & Diagram */}
                      <div className="space-y-4">
                        {activeSoal.teks_soal && (
                          <div className="text-slate-100 text-base sm:text-lg leading-relaxed font-normal whitespace-pre-wrap">
                            {activeSoal.teks_soal}
                          </div>
                        )}

                        {activeSoal.gambar_url && (
                          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 inline-block max-w-xl">
                            <img
                              src={activeSoal.gambar_url}
                              alt={`Gambar Soal Nomor ${activeSoal.nomor_soal}`}
                              className="max-h-72 w-auto rounded-xl object-contain"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Dynamic Answer Options */}
                      <div className="pt-2">
                        {/* 1. Pilihan Ganda (A-E) with detailed options */}
                        {activeSoal.tipe_soal === 'pg_standard' && (
                          <div className="space-y-3">
                            {(activeSoal.opsi_jawaban && activeSoal.opsi_jawaban.length > 0
                              ? activeSoal.opsi_jawaban
                              : ['A', 'B', 'C', 'D', 'E']
                            ).map((opt) => {
                              const currentVal = answers[activeSoal.nomor_soal]?.jawaban;
                              const isSelected = currentVal === opt;
                              const optDetail = activeSoal.opsi_teks_detail?.[opt];

                              return (
                                <div
                                  key={opt}
                                  onClick={() =>
                                    handleSelectOptionWithReset(
                                      activeSoal.nomor_soal,
                                      opt,
                                      'pg_standard'
                                    )
                                  }
                                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-4 ${
                                    isSelected
                                      ? 'bg-blue-600/20 border-blue-500 ring-2 ring-blue-500/30 text-white shadow-lg'
                                      : 'bg-slate-800/60 border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-200'
                                  }`}
                                >
                                  <div
                                    className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center shrink-0 border transition-all ${
                                      isSelected
                                        ? 'bg-blue-600 text-white border-blue-400 shadow-md'
                                        : 'bg-slate-800 text-slate-300 border-slate-700'
                                    }`}
                                  >
                                    {opt}
                                  </div>

                                  <div className="flex-1 font-medium text-sm sm:text-base leading-snug">
                                    {optDetail ? (
                                      <span>{optDetail}</span>
                                    ) : (
                                      <span className="text-slate-400">Pilihan Jawaban {opt}</span>
                                    )}
                                  </div>

                                  {isSelected && (
                                    <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0">
                                      <Check className="w-4 h-4 stroke-[3]" />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* 2. MC Kompleks (Centang Ganda) */}
                        {activeSoal.tipe_soal === 'mc_kompleks' && (
                          <div className="space-y-3">
                            <div className="text-xs text-purple-300 font-bold mb-2">
                              * Centang semua jawaban yang menurut Anda benar
                            </div>
                            {(activeSoal.opsi_jawaban && activeSoal.opsi_jawaban.length > 0
                              ? activeSoal.opsi_jawaban
                              : ['A', 'B', 'C', 'D', 'E']
                            ).map((opt) => {
                              const currentArr = answers[activeSoal.nomor_soal]?.jawaban;
                              const isChecked =
                                Array.isArray(currentArr) && currentArr.includes(opt);
                              const optDetail = activeSoal.opsi_teks_detail?.[opt];

                              return (
                                <div
                                  key={opt}
                                  onClick={() =>
                                    handleToggleMcKompleksOption(activeSoal.nomor_soal, opt)
                                  }
                                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-4 ${
                                    isChecked
                                      ? 'bg-purple-600/20 border-purple-500 ring-2 ring-purple-500/30 text-white shadow-lg'
                                      : 'bg-slate-800/60 border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-200'
                                  }`}
                                >
                                  <div
                                    className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center shrink-0 border transition-all ${
                                      isChecked
                                        ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                                        : 'bg-slate-800 text-slate-300 border-slate-700'
                                    }`}
                                  >
                                    {opt}
                                  </div>

                                  <div className="flex-1 font-medium text-sm sm:text-base leading-snug">
                                    {optDetail ? (
                                      <span>{optDetail}</span>
                                    ) : (
                                      <span className="text-slate-400">Pilihan Centang {opt}</span>
                                    )}
                                  </div>

                                  <div
                                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                                      isChecked
                                        ? 'bg-purple-600 border-purple-400 text-white'
                                        : 'border-slate-600 bg-slate-800'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-4 h-4 stroke-[3]" />}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* 3. Benar / Salah */}
                        {activeSoal.tipe_soal === 'benar_salah' && (
                          <div className="space-y-3">
                            {activeSoal.pernyataan_bs && activeSoal.pernyataan_bs.length > 0 ? (
                              <div className="space-y-3">
                                {activeSoal.pernyataan_bs.map((p, pIdx) => {
                                  const currentAnsObj =
                                    typeof answers[activeSoal.nomor_soal]?.jawaban === 'object' &&
                                    answers[activeSoal.nomor_soal]?.jawaban !== null
                                      ? (answers[activeSoal.nomor_soal]?.jawaban as Record<
                                          string,
                                          string
                                        >)
                                      : {};
                                  const pAns = currentAnsObj[p.id];

                                  return (
                                    <div
                                      key={p.id}
                                      className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                    >
                                      <div className="text-sm font-medium text-slate-100 flex-1">
                                        <span className="font-bold text-emerald-400 mr-2">
                                          {pIdx + 1}.
                                        </span>
                                        {p.teks}
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetStatementBSWithReset(
                                              activeSoal.nomor_soal,
                                              p.id,
                                              'B'
                                            )
                                          }
                                          className={`px-4 py-2 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                                            pAns === 'B'
                                              ? 'bg-emerald-600 text-white border-emerald-400 shadow-md ring-2 ring-emerald-400/30'
                                              : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-emerald-300 hover:bg-slate-800'
                                          }`}
                                        >
                                          BENAR (B)
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetStatementBSWithReset(
                                              activeSoal.nomor_soal,
                                              p.id,
                                              'S'
                                            )
                                          }
                                          className={`px-4 py-2 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                                            pAns === 'S'
                                              ? 'bg-rose-600 text-white border-rose-400 shadow-md ring-2 ring-rose-400/30'
                                              : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-rose-300 hover:bg-slate-800'
                                          }`}
                                        >
                                          SALAH (S)
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-4">
                                {['Benar', 'Salah'].map((opt) => {
                                  const currentVal = answers[activeSoal.nomor_soal]?.jawaban;
                                  const isSelected = currentVal === opt;

                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleSelectOptionWithReset(
                                          activeSoal.nomor_soal,
                                          opt,
                                          'benar_salah'
                                        )
                                      }
                                      className={`py-4 px-6 rounded-2xl text-base font-black transition-all cursor-pointer border ${
                                        isSelected
                                          ? opt === 'Benar'
                                            ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg ring-2 ring-emerald-400/30'
                                            : 'bg-rose-600 text-white border-rose-400 shadow-lg ring-2 ring-rose-400/30'
                                          : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                                      }`}
                                    >
                                      {opt.toUpperCase()}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 4. Esai / Uraian */}
                        {activeSoal.tipe_soal === 'essai' && (
                          <div className="space-y-2">
                            <label className="block text-xs font-bold text-slate-300">
                              Tuliskan Uraian Jawaban Anda:
                            </label>
                            <textarea
                              rows={6}
                              value={
                                typeof answers[activeSoal.nomor_soal]?.jawaban === 'string'
                                  ? (answers[activeSoal.nomor_soal]?.jawaban as string)
                                  : ''
                              }
                              onChange={(e) =>
                                handleSetEssayAnswer(activeSoal.nomor_soal, e.target.value)
                              }
                              placeholder="Ketikkan jawaban uraian lengkap di sini..."
                              className="w-full p-4 bg-slate-950 border border-slate-700 rounded-2xl text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans leading-relaxed"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-400">Tidak ada soal.</div>
                  )}

                  {/* Question Bottom Navigation Footer */}
                  <div className="pt-6 mt-6 border-t border-slate-800 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={activeNumber <= 1}
                      onClick={() => setActiveNumber((prev) => Math.max(1, prev - 1))}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-slate-700"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Soal Sebelumnya</span>
                    </button>

                    <div className="text-xs text-slate-400 font-medium hidden sm:block">
                      Nomor <strong className="text-white font-bold">{activeNumber}</strong> /{' '}
                      {totalQuestions}
                    </div>

                    {activeNumber < totalQuestions ? (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveNumber((prev) => Math.min(totalQuestions, prev + 1))
                        }
                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/20"
                      >
                        <span>Soal Berikutnya</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowConfirmModal(true)}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-500/20"
                      >
                        <Send className="w-4 h-4" />
                        <span>Selesai & Kumpulkan</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Pane: CBT Question Grid Matrix */}
                <div className="w-full lg:w-80 bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between shadow-xl shrink-0">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-2 font-black text-slate-200 text-xs tracking-wider uppercase">
                        <Grid className="w-4 h-4 text-blue-400" />
                        <span>Navigasi Nomor Soal</span>
                      </div>
                      <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
                        {answeredCount}/{totalQuestions}
                      </span>
                    </div>

                    {/* Question Grid Buttons */}
                    <div className="grid grid-cols-5 gap-2 max-h-[420px] overflow-y-auto pr-1">
                      {listSoal.map((s) => {
                        const isActive = s.nomor_soal === activeNumber;
                        const ansObj = answers[s.nomor_soal];
                        const isRagu = ansObj?.ragu_ragu || false;
                        const currentAns = ansObj?.jawaban;

                        const isAnswered =
                          Array.isArray(currentAns)
                            ? currentAns.length > 0
                            : typeof currentAns === 'object' && currentAns !== null
                            ? Object.keys(currentAns).length > 0
                            : Boolean(currentAns);

                        return (
                          <button
                            key={s.nomor_soal}
                            type="button"
                            onClick={() => setActiveNumber(s.nomor_soal)}
                            className={`h-11 rounded-xl font-black text-xs transition-all cursor-pointer flex flex-col items-center justify-center relative border ${
                              isActive ? 'ring-2 ring-blue-400 shadow-md' : ''
                            } ${
                              isRagu
                                ? 'bg-amber-500 text-amber-950 border-amber-400 font-black'
                                : isAnswered
                                ? 'bg-blue-600 text-white border-blue-500'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:border-slate-600'
                            }`}
                          >
                            <span>{s.nomor_soal}</span>
                            {isRagu && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-950 absolute bottom-1"></span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Legend */}
                    <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5 text-[11px] text-slate-400">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-md bg-blue-600 inline-block border border-blue-400"></span>
                          Sudah Terjawab
                        </span>
                        <strong className="text-white font-mono">{answeredCount}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-md bg-amber-500 inline-block border border-amber-400"></span>
                          Ragu-Ragu
                        </span>
                        <strong className="text-white font-mono">{raguCount}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-md bg-slate-800 inline-block border border-slate-700"></span>
                          Belum Terjawab
                        </span>
                        <strong className="text-white font-mono">{unansweredCount}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Submit Action */}
                  <div className="pt-4 border-t border-slate-800 mt-4">
                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Kumpulkan Jawaban</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* All Questions List View */
              <div className="flex-1 bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-8 overflow-y-auto space-y-6 shadow-xl">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h3 className="font-extrabold text-slate-100 text-base">
                    Lembar Keseluruhan Butir Soal ({listSoal.length} Nomor)
                  </h3>
                  <span className="text-xs text-blue-400 font-bold">
                    Terjawab: {answeredCount} dari {totalQuestions} Soal
                  </span>
                </div>

                <div className="space-y-6">
                  {listSoal.map((s) => {
                    const ansObj = answers[s.nomor_soal];
                    const isRagu = ansObj?.ragu_ragu || false;
                    const currentAns = ansObj?.jawaban;

                    return (
                      <div
                        key={s.nomor_soal}
                        ref={(el) => {
                          cardRefs.current[s.nomor_soal] = el;
                        }}
                        className={`p-5 rounded-3xl border transition-all ${
                          isRagu
                            ? 'bg-amber-950/20 border-amber-500/60'
                            : 'bg-slate-950/90 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/80">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                              {s.nomor_soal}
                            </span>
                            <span className="text-xs font-bold text-slate-300">
                              {s.tipe_soal.replace('_', ' ').toUpperCase()} • {s.bobot_nilai} Poin
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleRagu(s.nomor_soal, s.tipe_soal)}
                            className={`px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
                              isRagu
                                ? 'bg-amber-500 text-amber-950 border-amber-400'
                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-amber-300'
                            }`}
                          >
                            {isRagu ? 'Ragu' : 'Tandai Ragu'}
                          </button>
                        </div>

                        {/* Question text & image */}
                        {s.teks_soal && (
                          <p className="text-sm sm:text-base text-slate-100 leading-relaxed mb-4 whitespace-pre-wrap">
                            {s.teks_soal}
                          </p>
                        )}

                        {s.gambar_url && (
                          <div className="mb-4">
                            <img
                              src={s.gambar_url}
                              alt={`Soal ${s.nomor_soal}`}
                              className="max-h-56 rounded-xl object-contain"
                            />
                          </div>
                        )}

                        {/* PG Options */}
                        {s.tipe_soal === 'pg_standard' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                              const isSel = currentAns === opt;
                              const optDetail = s.opsi_teks_detail?.[opt];

                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    handleSelectOptionWithReset(s.nomor_soal, opt, 'pg_standard')
                                  }
                                  className={`p-3 rounded-2xl border text-left font-medium text-xs flex items-center gap-3 transition-all cursor-pointer ${
                                    isSel
                                      ? 'bg-blue-600/30 border-blue-500 ring-1 ring-blue-400 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-lg font-bold flex items-center justify-center shrink-0 ${
                                      isSel
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-slate-800 text-slate-300'
                                    }`}
                                  >
                                    {opt}
                                  </span>
                                  <span className="flex-1 truncate">
                                    {optDetail || `Pilihan ${opt}`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* MC Kompleks Options */}
                        {s.tipe_soal === 'mc_kompleks' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                              const isChk =
                                Array.isArray(currentAns) && currentAns.includes(opt);
                              const optDetail = s.opsi_teks_detail?.[opt];

                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleToggleMcKompleksOption(s.nomor_soal, opt)}
                                  className={`p-3 rounded-2xl border text-left font-medium text-xs flex items-center gap-3 transition-all cursor-pointer ${
                                    isChk
                                      ? 'bg-purple-600/30 border-purple-500 ring-1 ring-purple-400 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-lg font-bold flex items-center justify-center shrink-0 ${
                                      isChk
                                        ? 'bg-purple-600 text-white'
                                        : 'bg-slate-800 text-slate-300'
                                    }`}
                                  >
                                    {opt}
                                  </span>
                                  <span className="flex-1 truncate">
                                    {optDetail || `Opsi ${opt}`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Benar / Salah */}
                        {s.tipe_soal === 'benar_salah' && (
                          <div className="flex gap-3">
                            {['Benar', 'Salah'].map((opt) => {
                              const isSel = currentAns === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    handleSelectOptionWithReset(s.nomor_soal, opt, 'benar_salah')
                                  }
                                  className={`flex-1 py-3 rounded-2xl font-black text-xs border transition-all cursor-pointer ${
                                    isSel
                                      ? opt === 'Benar'
                                        ? 'bg-emerald-600 text-white border-emerald-400'
                                        : 'bg-rose-600 text-white border-rose-400'
                                      : 'bg-slate-900 text-slate-300 border-slate-800'
                                  }`}
                                >
                                  {opt.toUpperCase()}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Esai */}
                        {s.tipe_soal === 'essai' && (
                          <textarea
                            rows={3}
                            value={typeof currentAns === 'string' ? currentAns : ''}
                            onChange={(e) => handleSetEssayAnswer(s.nomor_soal, e.target.value)}
                            placeholder="Ketikkan jawaban uraian..."
                            className="w-full p-3 bg-slate-900 border border-slate-800 rounded-2xl text-xs text-slate-100"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ======================================================== */}
      {/* 4. CONFIRMATION SUBMISSION MODAL */}
      {/* ======================================================== */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Konfirmasi Pengumpulan Ujian
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pastikan seluruh jawaban Anda telah terisi dengan cermat sebelum dikirim.
                </p>
              </div>
            </div>

            {/* Recap statistics */}
            <div className="grid grid-cols-3 gap-2.5 p-3.5 bg-slate-950 rounded-2xl border border-slate-800 text-center">
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
                <div className="text-lg font-black text-blue-400 font-mono">{answeredCount}</div>
                <div className="text-[11px] font-bold text-slate-400">Terjawab</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div className="text-lg font-black text-amber-400 font-mono">{raguCount}</div>
                <div className="text-[11px] font-bold text-slate-400">Ragu-Ragu</div>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <div className="text-lg font-black text-rose-400 font-mono">{unansweredCount}</div>
                <div className="text-[11px] font-bold text-slate-400">Belum Diisi</div>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-xs text-rose-300 flex items-center gap-2">
                <Info className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Masih terdapat <strong>{unansweredCount} butir</strong> yang belum Anda jawab.
                </span>
              </div>
            )}

            {raguCount > 0 && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-300 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Terdapat <strong>{raguCount} butir</strong> yang masih ditandai ragu-ragu.
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cek Kembali Jawaban
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg transition-all cursor-pointer flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Mengirim...' : 'Ya, Kumpulkan Sekarang'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
