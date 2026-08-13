import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  JawabanItem,
  PernyataanBS,
  RiwayatPercobaan,
  Soal,
  TipeSoal,
  Ujian,
} from '../../types';
import { formatIndoDate, formatCountdown } from '../../lib/utils';
import {
  FileText,
  Search,
  History,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Edit3,
  Trash2,
  Award,
  X,
  AlertCircle,
  BarChart3,
  Check,
  Filter,
  GraduationCap,
  Sliders,
  HelpCircle,
  Percent,
  Calendar,
  User,
  RotateCcw,
  Save,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Printer,
  Download,
  Cloud,
  FileSpreadsheet,
} from 'lucide-react';
import { CetakLaporanModal } from './CetakLaporanModal';
import { CetakHasilSiswaModal } from './CetakHasilSiswaModal';
import { exportHasilUjianToGoogleSheets } from '../../lib/googleSheetsService';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';

export interface QuestionAnalysis {
  nomor_soal: number;
  tipe_soal: TipeSoal;
  teks_soal?: string;
  opsi_jawaban?: string[];
  pernyataan_bs?: PernyataanBS[];
  rubrik_essai?: string;
  bobot_nilai: number;
  jawaban_siswa: any;
  jawaban_siswa_formatted: string;
  kunci_jawaban: any;
  kunci_jawaban_formatted: string;
  status: 'benar' | 'salah' | 'kosong' | 'menunggu';
  poin_diperoleh: number;
  catatan_koreksi?: string;
}

export const LaporanHasilUjian: React.FC = () => {
  const [riwayatList, setRiwayatList] = useState<RiwayatPercobaan[]>([]);
  const [ujians, setUjians] = useState<Ujian[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Filters
  const [selectedUjianId, setSelectedUjianId] = useState<string>('semua');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'lulus' | 'tidak_lulus'>('semua');

  // Batch selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // KKM Setting Global / Per Exam
  const [currentKkm, setCurrentKkm] = useState<number>(75);
  const [showKkmSettings, setShowKkmSettings] = useState<boolean>(false);

  // Print Modals State
  const [showPrintReportModal, setShowPrintReportModal] = useState<boolean>(false);
  const [printingStudentHistory, setPrintingStudentHistory] = useState<RiwayatPercobaan | null>(null);

  // Modal Detail Ujian Siswa (2-Kolom)
  const [selectedHistory, setSelectedHistory] = useState<RiwayatPercobaan | null>(null);
  const [showDetailModal, setShowDetailModal] = useState<boolean>(false);
  const [detailKkm, setDetailKkm] = useState<number>(75);
  const [detailQuestionFilter, setDetailQuestionFilter] = useState<'semua' | 'benar' | 'salah' | 'kosong'>('semua');
  const [isSavingKkm, setIsSavingKkm] = useState<boolean>(false);

  // Modal Edit Hasil Ujian
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingRecord, setEditingRecord] = useState<RiwayatPercobaan | null>(null);
  const [editSkorObjektif, setEditSkorObjektif] = useState<number>(0);
  const [editSkorEssai, setEditSkorEssai] = useState<number>(0);
  const [editTotalSkor, setEditTotalSkor] = useState<number>(0);
  const [editStatusEssai, setEditStatusEssai] = useState<'dikoreksi' | 'menunggu' | 'tanpa_essai'>('tanpa_essai');
  const [editCatatanGuru, setEditCatatanGuru] = useState<string>('');
  const [editPercobaanKe, setEditPercobaanKe] = useState<number>(1);
  const [editKkm, setEditKkm] = useState<number>(75);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  // Modal Delete Confirmation
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [deletingRecord, setDeletingRecord] = useState<RiwayatPercobaan | null>(null);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState<boolean>(false);

  // Essay Grading Modal
  const [showEssayModal, setShowEssayModal] = useState<boolean>(false);
  const [gradingRecord, setGradingRecord] = useState<RiwayatPercobaan | null>(null);
  const { user } = useAuth();
  const [essayPoints, setEssayPoints] = useState<Record<number, { poin: number; catatan?: string }>>({});
  const [savingGrade, setSavingGrade] = useState<boolean>(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const riwayatUrl =
        user?.role === 'guru'
          ? `/api/riwayat?guru_id=${user.id}`
          : '/api/riwayat';
      const ujianUrl =
        user?.role === 'guru'
          ? `/api/ujians?include_archived=true&guru_id=${user.id}`
          : '/api/ujians?include_archived=true';

      const [resRiwayat, resUjians] = await Promise.all([
        fetch(riwayatUrl),
        fetch(ujianUrl),
      ]);

      const dataRiwayat = await resRiwayat.json();
      const dataUjians = await resUjians.json();

      setRiwayatList(Array.isArray(dataRiwayat) ? dataRiwayat : []);
      setUjians(Array.isArray(dataUjians) ? dataUjians : []);
    } catch (err) {
      console.error('Gagal memuat data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Update current KKM when selected exam changes
  useEffect(() => {
    if (selectedUjianId !== 'semua') {
      const exam = ujians.find((u) => u.id === selectedUjianId);
      if (exam && exam.kkm !== undefined) {
        setCurrentKkm(exam.kkm);
      }
    }
  }, [selectedUjianId, ujians]);

  const getExamObj = (ujianId: string) => {
    return ujians.find((u) => u.id === ujianId);
  };

  const getExamTitle = (ujianId: string) => {
    const exam = ujians.find((u) => u.id === ujianId);
    return exam ? exam.judul : 'Ujian';
  };

  const getExamKkm = (ujianId: string) => {
    const exam = ujians.find((u) => u.id === ujianId);
    return exam?.kkm !== undefined ? exam.kkm : currentKkm;
  };

  // Filtered List
  const filteredList = useMemo(() => {
    return riwayatList.filter((r) => {
      const matchUjian = selectedUjianId === 'semua' || r.ujian_id === selectedUjianId;
      const matchSearch =
        (r.siswa_nama || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.siswa_nis || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.siswa_kelas || '').toLowerCase().includes(searchTerm.toLowerCase());

      const examKkm = getExamKkm(r.ujian_id);
      const isLulus = r.total_skor >= examKkm;

      let matchStatus = true;
      if (statusFilter === 'lulus') matchStatus = isLulus;
      if (statusFilter === 'tidak_lulus') matchStatus = !isLulus;

      return matchUjian && matchSearch && matchStatus;
    });
  }, [riwayatList, selectedUjianId, searchTerm, statusFilter, ujians, currentKkm]);

  // Overall statistics for currently filtered list
  const statsSummary = useMemo(() => {
    if (filteredList.length === 0) {
      return { total: 0, lulus: 0, tidakLulus: 0, rataRata: 0, passRate: 0, tertinggi: 0, terendah: 0 };
    }
    let totalScore = 0;
    let lulusCount = 0;
    let maxScore = -Infinity;
    let minScore = Infinity;

    filteredList.forEach((r) => {
      const examKkm = getExamKkm(r.ujian_id);
      totalScore += r.total_skor;
      if (r.total_skor >= examKkm) lulusCount++;
      if (r.total_skor > maxScore) maxScore = r.total_skor;
      if (r.total_skor < minScore) minScore = r.total_skor;
    });

    return {
      total: filteredList.length,
      lulus: lulusCount,
      tidakLulus: filteredList.length - lulusCount,
      rataRata: Math.round((totalScore / filteredList.length) * 10) / 10,
      passRate: Math.round((lulusCount / filteredList.length) * 100),
      tertinggi: maxScore === -Infinity ? 0 : maxScore,
      terendah: minScore === Infinity ? 0 : minScore,
    };
  }, [filteredList, ujians, currentKkm]);

  // Open Detail Modal
  const handleOpenDetailModal = (record: RiwayatPercobaan) => {
    setSelectedHistory(record);
    const examKkm = getExamKkm(record.ujian_id);
    setDetailKkm(record.kkm !== undefined ? record.kkm : examKkm);
    setDetailQuestionFilter('semua');
    setShowDetailModal(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (record: RiwayatPercobaan) => {
    setEditingRecord(record);
    setEditSkorObjektif(record.skor_objektif);
    setEditSkorEssai(record.skor_essai);
    setEditTotalSkor(record.total_skor);
    setEditStatusEssai(record.status_essai);
    setEditCatatanGuru(record.catatan_guru || '');
    setEditPercobaanKe(record.percobaan_ke);
    setEditKkm(record.kkm !== undefined ? record.kkm : getExamKkm(record.ujian_id));
    setShowEditModal(true);
  };

  // Handle Save Edit
  const handleSaveEdit = async () => {
    if (!editingRecord) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/riwayat/${editingRecord.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skor_objektif: editSkorObjektif,
          skor_essai: editSkorEssai,
          total_skor: editTotalSkor,
          status_essai: editStatusEssai,
          catatan_guru: editCatatanGuru,
          percobaan_ke: editPercobaanKe,
          kkm: editKkm,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(`Hasil ujian siswa ${editingRecord.siswa_nama} berhasil diperbarui.`);
        setShowEditModal(false);
        setEditingRecord(null);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        alert(data.message || 'Gagal menyimpan perubahan');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menyimpan perubahan.');
    } finally {
      setSavingEdit(false);
    }
  };

  // Open Delete Modal
  const handleOpenDeleteModal = (record: RiwayatPercobaan) => {
    setDeletingRecord(record);
    setShowDeleteModal(true);
  };

  // Handle Confirm Delete Single Record
  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/riwayat/${deletingRecord.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSuccessMsg(`Hasil ujian ${deletingRecord.siswa_nama} berhasil dihapus.`);
        setSelectedIds((prev) => prev.filter((id) => id !== deletingRecord.id));
        setShowDeleteModal(false);
        setDeletingRecord(null);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        alert('Gagal menghapus hasil ujian.');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menghapus data.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Batch Delete
  const handleConfirmBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/riwayat/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(`${selectedIds.length} data hasil ujian berhasil dihapus.`);
        setSelectedIds([]);
        setShowBatchDeleteModal(false);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        alert(data.message || 'Gagal menghapus data terpilih.');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menghapus data terpilih.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Save KKM Exam
  const handleSaveKkmExam = async (ujianId: string, newKkmVal: number) => {
    setIsSavingKkm(true);
    try {
      const res = await fetch(`/api/ujians/${ujianId}/kkm`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kkm: newKkmVal }),
      });
      if (res.ok) {
        setSuccessMsg(`Standar KKM ujian berhasil diperbarui menjadi ${newKkmVal}.`);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Gagal update KKM:', err);
    } finally {
      setIsSavingKkm(false);
    }
  };

  const [exportingToSheets, setExportingToSheets] = useState(false);

  const handleExportToGoogleSheets = async () => {
    setExportingToSheets(true);
    try {
      const examTitle = selectedUjianId !== 'semua' ? getExamTitle(selectedUjianId) : 'Semua Ujian';
      const examKkm = selectedUjianId !== 'semua' ? getExamKkm(selectedUjianId) : currentKkm;
      const res = await exportHasilUjianToGoogleSheets(examTitle, examKkm, filteredList);
      setSuccessMsg(`Berhasil mengekspor ${res.count} baris nilai ujian ke Google Sheets!`);
      setTimeout(() => setSuccessMsg(''), 5000);
      if (res.spreadsheetUrl) {
        window.open(res.spreadsheetUrl, '_blank');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal mengekspor data ke Google Sheets');
    } finally {
      setExportingToSheets(false);
    }
  };

  // Checkbox toggle
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredList.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredList.map((r) => r.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Open Essay Grading
  const handleOpenEssayGrading = (record: RiwayatPercobaan) => {
    setGradingRecord(record);
    const initPoints: Record<number, { poin: number; catatan?: string }> = {};
    if (record.catat_essai) {
      Object.assign(initPoints, record.catat_essai);
    } else {
      const exam = ujians.find((u) => u.id === record.ujian_id);
      if (exam) {
        exam.list_soal.forEach((s) => {
          if (s.tipe_soal === 'essai') {
            initPoints[s.nomor_soal] = { poin: 0, catatan: '' };
          }
        });
      }
    }
    setEssayPoints(initPoints);
    setShowEssayModal(true);
  };

  const handleSaveEssayGrading = async () => {
    if (!gradingRecord) return;
    setSavingGrade(true);
    try {
      const res = await fetch(`/api/riwayat/${gradingRecord.id}/koreksi-essai`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catat_essai: essayPoints }),
      });
      if (res.ok) {
        setShowEssayModal(false);
        setSuccessMsg(`Nilai esai untuk ${gradingRecord.siswa_nama} berhasil disimpan.`);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 5000);
      }
    } catch (err) {
      console.error('Gagal menyimpan nilai esai', err);
    } finally {
      setSavingGrade(false);
    }
  };

  // Analyze Student Exam Questions for Detail Modal
  const analyzedQuestions = useMemo(() => {
    if (!selectedHistory) return [];
    const exam = ujians.find((u) => u.id === selectedHistory.ujian_id);
    const questions: Soal[] = exam?.list_soal && exam.list_soal.length > 0 ? exam.list_soal : [];

    // If no questions list attached, synthesize from history.jawaban
    const questionNumbers = new Set<number>();
    questions.forEach((q) => questionNumbers.add(q.nomor_soal));
    Object.keys(selectedHistory.jawaban || {}).forEach((numStr) => {
      questionNumbers.add(Number(numStr));
    });

    const sortedNums = Array.from(questionNumbers).sort((a, b) => a - b);

    return sortedNums.map((num): QuestionAnalysis => {
      const q = questions.find((item) => item.nomor_soal === num);
      const studentAnsItem = selectedHistory.jawaban[num] as JawabanItem | undefined;
      const rawStudentAns = studentAnsItem?.jawaban;
      const rawKeyAns = q?.kunci_jawaban;
      const tipe = q?.tipe_soal || studentAnsItem?.tipe_soal || 'pg_standard';
      const bobot = q?.bobot_nilai || 10;

      let status: 'benar' | 'salah' | 'kosong' | 'menunggu' = 'kosong';
      let poin = 0;
      let formattedStudent = '(Tidak Dijawab)';
      let formattedKey = '-';

      // Format Student Answer
      if (rawStudentAns !== undefined && rawStudentAns !== null && rawStudentAns !== '') {
        if (Array.isArray(rawStudentAns)) {
          formattedStudent = rawStudentAns.join(', ');
        } else if (typeof rawStudentAns === 'object') {
          formattedStudent = Object.entries(rawStudentAns)
            .map(([k, v]) => `${k}: ${v}`)
            .join('; ');
        } else {
          formattedStudent = String(rawStudentAns);
        }
      }

      // Format Key Answer
      if (rawKeyAns !== undefined && rawKeyAns !== null) {
        if (Array.isArray(rawKeyAns)) {
          formattedKey = rawKeyAns.join(', ');
        } else if (typeof rawKeyAns === 'object') {
          formattedKey = Object.entries(rawKeyAns)
            .map(([k, v]) => `${k}: ${v}`)
            .join('; ');
        } else {
          formattedKey = String(rawKeyAns);
        }
      } else if (tipe === 'essai') {
        formattedKey = q?.rubrik_essai ? `Rubrik: ${q.rubrik_essai}` : 'Koreksi Manual Esai oleh Guru';
      }

      // Verification Logic
      if (!rawStudentAns || (Array.isArray(rawStudentAns) && rawStudentAns.length === 0) || (typeof rawStudentAns === 'string' && rawStudentAns.trim() === '')) {
        status = 'kosong';
        poin = 0;
      } else if (tipe === 'pg_standard') {
        if (typeof rawStudentAns === 'string' && typeof rawKeyAns === 'string') {
          if (rawStudentAns.trim().toUpperCase() === rawKeyAns.trim().toUpperCase()) {
            status = 'benar';
            poin = bobot;
          } else {
            status = 'salah';
            poin = 0;
          }
        } else {
          status = 'salah';
        }
      } else if (tipe === 'benar_salah') {
        if (q?.pernyataan_bs && q.pernyataan_bs.length > 0) {
          const ansObj = typeof rawStudentAns === 'object' && !Array.isArray(rawStudentAns) ? (rawStudentAns as Record<string, string>) : {};
          let allCorrect = true;
          let correctCount = 0;
          q.pernyataan_bs.forEach((p) => {
            if (ansObj[p.id] === p.kunci) correctCount++;
            else allCorrect = false;
          });
          if (allCorrect) {
            status = 'benar';
            poin = bobot;
          } else if (correctCount > 0) {
            status = 'salah';
            poin = Math.round((bobot * correctCount) / q.pernyataan_bs.length);
          } else {
            status = 'salah';
            poin = 0;
          }
        } else {
          if (String(rawStudentAns).trim().toUpperCase() === String(rawKeyAns).trim().toUpperCase()) {
            status = 'benar';
            poin = bobot;
          } else {
            status = 'salah';
            poin = 0;
          }
        }
      } else if (tipe === 'mc_kompleks') {
        const studentArr = Array.isArray(rawStudentAns)
          ? rawStudentAns.map((s) => String(s).trim().toUpperCase()).sort()
          : [];
        const keyArr = Array.isArray(rawKeyAns)
          ? rawKeyAns.map((k) => String(k).trim().toUpperCase()).sort()
          : typeof rawKeyAns === 'string'
          ? [String(rawKeyAns).trim().toUpperCase()]
          : [];

        if (studentArr.length === keyArr.length && studentArr.every((val, index) => val === keyArr[index])) {
          status = 'benar';
          poin = bobot;
        } else {
          status = 'salah';
          poin = 0;
        }
      } else if (tipe === 'essai') {
        if (selectedHistory.catat_essai && selectedHistory.catat_essai[num] !== undefined) {
          const gradedPoin = selectedHistory.catat_essai[num]?.poin || 0;
          poin = gradedPoin;
          status = gradedPoin > 0 ? 'benar' : 'salah';
        } else if (selectedHistory.status_essai === 'dikoreksi') {
          status = 'salah';
          poin = 0;
        } else {
          status = 'menunggu';
          poin = 0;
        }
      }

      return {
        nomor_soal: num,
        tipe_soal: tipe,
        teks_soal: q?.teks_soal,
        opsi_jawaban: q?.opsi_jawaban,
        pernyataan_bs: q?.pernyataan_bs,
        rubrik_essai: q?.rubrik_essai,
        bobot_nilai: bobot,
        jawaban_siswa: rawStudentAns,
        jawaban_siswa_formatted: formattedStudent,
        kunci_jawaban: rawKeyAns,
        kunci_jawaban_formatted: formattedKey,
        status,
        poin_diperoleh: poin,
        catatan_koreksi: selectedHistory.catat_essai ? selectedHistory.catat_essai[num]?.catatan : undefined,
      };
    });
  }, [selectedHistory, ujians]);

  // Detail Counts for Charts
  const detailAnalysisCounts = useMemo(() => {
    const benar = analyzedQuestions.filter((q) => q.status === 'benar').length;
    const salah = analyzedQuestions.filter((q) => q.status === 'salah').length;
    const kosong = analyzedQuestions.filter((q) => q.status === 'kosong').length;
    const menunggu = analyzedQuestions.filter((q) => q.status === 'menunggu').length;
    const total = analyzedQuestions.length;
    const accuracy = total > 0 ? Math.round((benar / total) * 100) : 0;

    return { benar, salah, kosong, menunggu, total, accuracy };
  }, [analyzedQuestions]);

  // Filtered detail questions for right side
  const filteredDetailQuestions = useMemo(() => {
    if (detailQuestionFilter === 'semua') return analyzedQuestions;
    return analyzedQuestions.filter((q) => q.status === detailQuestionFilter);
  }, [analyzedQuestions, detailQuestionFilter]);

  // Pie Chart Data
  const pieChartData = useMemo(() => {
    const list = [
      { name: 'Benar', value: detailAnalysisCounts.benar, color: '#10B981' },
      { name: 'Salah', value: detailAnalysisCounts.salah, color: '#EF4444' },
      { name: 'Kosong', value: detailAnalysisCounts.kosong, color: '#F59E0B' },
    ];
    if (detailAnalysisCounts.menunggu > 0) {
      list.push({ name: 'Menunggu', value: detailAnalysisCounts.menunggu, color: '#6366F1' });
    }
    return list.filter((item) => item.value > 0);
  }, [detailAnalysisCounts]);

  // Bar Chart Data (Comparison Student Score vs KKM)
  const barChartData = useMemo(() => {
    if (!selectedHistory) return [];
    const isLulus = selectedHistory.total_skor >= detailKkm;
    return [
      {
        kategori: 'Skor Siswa',
        nilai: selectedHistory.total_skor,
        fill: isLulus ? '#10B981' : '#EF4444',
      },
      {
        kategori: 'Standar KKM',
        nilai: detailKkm,
        fill: '#64748B',
      },
    ];
  }, [selectedHistory, detailKkm]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                Laporan Hasil Ujian & Analisis Evaluasi
              </h2>
              <p className="text-xs text-slate-500">
                Laporan nilai ujian CBT, evaluasi kelulusan KKM, analisis butir soal, dan koreksi esai
              </p>
            </div>
          </div>
        </div>

        {/* Actions (Cetak Laporan & KKM Control) */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowPrintReportModal(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/20 transition-all"
            title="Cetak & Ekspor Rekapitulasi Laporan Hasil Ujian"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan</span>
          </button>

          <button
            onClick={handleExportToGoogleSheets}
            disabled={exportingToSheets}
            className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer border border-emerald-300 transition-all disabled:opacity-50"
            title="Ekspor Rekap Hasil Nilai Ujian langsung ke Google Spreadsheet Drive"
          >
            <Cloud className={`w-4 h-4 text-emerald-600 ${exportingToSheets ? 'animate-spin' : ''}`} />
            <span>{exportingToSheets ? 'Mengekspor...' : 'Google Sheets'}</span>
          </button>

          {/* Global / Selected Exam KKM Control */}
          <div className="flex items-center gap-3 bg-slate-50 p-2 px-3.5 rounded-xl border border-slate-200">
            <div className="text-xs">
              <span className="text-slate-500 block font-medium">Standar KKM:</span>
              <span className="font-extrabold text-slate-800 text-sm">
                {selectedUjianId !== 'semua' ? getExamKkm(selectedUjianId) : currentKkm} Poin
              </span>
            </div>
            <button
              onClick={() => setShowKkmSettings(!showKkmSettings)}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Sliders className="w-3.5 h-3.5 text-blue-600" />
              <span>Atur KKM</span>
            </button>
          </div>
        </div>
      </div>

      {/* KKM Quick Settings Popover */}
      {showKkmSettings && (
        <div className="p-4 bg-linear-to-r from-blue-50/80 to-indigo-50/80 border border-blue-200/80 rounded-2xl animate-in fade-in flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">
                Pengaturan Kriteria Ketuntasan Minimal (KKM) Ujian
              </div>
              <div className="text-[11px] text-slate-600">
                {selectedUjianId === 'semua'
                  ? 'Atur KKM acuan tampilan kelulusan global (Default 75)'
                  : `Atur KKM khusus untuk paket ujian "${getExamTitle(selectedUjianId)}"`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2 py-1 shadow-xs">
              <span className="text-xs font-bold text-slate-600 pl-1">KKM:</span>
              <input
                type="number"
                min="0"
                max="100"
                value={currentKkm}
                onChange={(e) => setCurrentKkm(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                className="w-16 px-2 py-1 text-xs font-extrabold text-blue-600 focus:outline-none text-center"
              />
            </div>

            <div className="flex items-center gap-1">
              {[70, 75, 80].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setCurrentKkm(preset)}
                  className={`px-2 py-1 text-[11px] font-bold rounded-lg border cursor-pointer transition-colors ${
                    currentKkm === preset
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            {selectedUjianId !== 'semua' && (
              <button
                onClick={() => handleSaveKkmExam(selectedUjianId, currentKkm)}
                disabled={isSavingKkm}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingKkm ? 'Menyimpan...' : 'Terapkan ke Paket'}</span>
              </button>
            )}

            <button
              onClick={() => setShowKkmSettings(false)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Success Notification */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="p-1 hover:bg-emerald-100 rounded-lg cursor-pointer">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mb-1">
            <User className="w-3.5 h-3.5 text-blue-500" /> Total Peserta
          </div>
          <div className="text-xl font-black text-slate-800">{statsSummary.total}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Lembar pengerjaan</div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Lulus KKM
          </div>
          <div className="text-xl font-black text-emerald-600">
            {statsSummary.lulus} <span className="text-xs font-normal text-slate-500">({statsSummary.passRate}%)</span>
          </div>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">Memenuhi standar KKM</div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mb-1">
            <XCircle className="w-3.5 h-3.5 text-red-500" /> Belum Lulus / Remedial
          </div>
          <div className="text-xl font-black text-red-600">{statsSummary.tidakLulus}</div>
          <div className="text-[10px] text-red-500 font-medium mt-0.5">Perlu tindak lanjut</div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mb-1">
            <Award className="w-3.5 h-3.5 text-amber-500" /> Rata-rata Nilai
          </div>
          <div className="text-xl font-black text-slate-800">{statsSummary.rataRata}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Skor rerata kelas</div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-4 lg:col-span-1">
          <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mb-1">
            <Percent className="w-3.5 h-3.5 text-indigo-500" /> Rentang Nilai
          </div>
          <div className="text-sm font-extrabold text-slate-800">
            Min: <span className="text-red-600">{statsSummary.terendah}</span> • Max: <span className="text-emerald-600">{statsSummary.tertinggi}</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Skor terendah - tertinggi</div>
        </div>
      </div>

      {/* Filter & Batch Action Bar */}
      <div className="space-y-3">
        {selectedIds.length > 0 && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2 text-xs font-bold text-red-900">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              <span>{selectedIds.length} Data Hasil Ujian Terpilih</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowBatchDeleteModal(true)}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Terpilih ({selectedIds.length})</span>
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="px-3 py-1.5 bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari Nama / NIS / Kelas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9.5 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Ujian */}
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedUjianId}
                onChange={(e) => setSelectedUjianId(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 font-medium cursor-pointer max-w-[220px]"
              >
                <option value="semua">Semua Paket Ujian ({riwayatList.length})</option>
                {ujians.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.judul}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Status Kelulusan */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 font-medium cursor-pointer"
              >
                <option value="semua">Semua Status Kelulusan</option>
                <option value="lulus">Lulus Standar KKM (≥ KKM)</option>
                <option value="tidak_lulus">Belum Lulus / Remedial (&lt; KKM)</option>
              </select>
            </div>
          </div>

          <div className="text-xs font-semibold text-slate-500 shrink-0">
            Menampilkan <span className="font-bold text-slate-800">{filteredList.length}</span> Data Hasil
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span>Memuat laporan hasil ujian...</span>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Tidak ada data hasil ujian yang sesuai dengan filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200/80">
                <tr>
                  <th className="px-4 py-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        filteredList.length > 0 &&
                        selectedIds.length === filteredList.length
                      }
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      title="Pilih Semua Data"
                    />
                  </th>
                  <th className="px-5 py-3.5 min-w-[200px]">Nama Siswa & NIS</th>
                  <th className="px-5 py-3.5 min-w-[200px]">Paket Ujian</th>
                  <th className="px-4 py-3.5 text-center">Percobaan</th>
                  <th className="px-4 py-3.5 text-center">Skor Objektif</th>
                  <th className="px-4 py-3.5 text-center">Skor Esai</th>
                  <th className="px-4 py-3.5 text-center">Total Skor</th>
                  <th className="px-4 py-3.5 text-center">Status Kelulusan</th>
                  <th className="px-4 py-3.5 text-center">Status Esai</th>
                  <th className="px-5 py-3.5 text-center min-w-[150px]">Aksi (Action)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredList.map((rec) => {
                  const examKkm = getExamKkm(rec.ujian_id);
                  const isLulus = rec.total_skor >= examKkm;

                  return (
                    <tr
                      key={rec.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        selectedIds.includes(rec.id) ? 'bg-blue-50/30' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(rec.id)}
                          onChange={() => toggleSelectOne(rec.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>

                      {/* Nama & NIS */}
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900 text-sm leading-snug">
                          {rec.siswa_nama}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                          <span>NIS: {rec.siswa_nis}</span>
                          <span>•</span>
                          <span className="px-1.5 py-0.2 bg-slate-100 text-slate-700 rounded font-semibold text-[10px]">
                            {rec.siswa_kelas}
                          </span>
                        </div>
                      </td>

                      {/* Paket Ujian */}
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-800 leading-snug">
                          {getExamTitle(rec.ujian_id)}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          KKM: <strong className="text-slate-700">{examKkm}</strong>
                        </div>
                      </td>

                      {/* Percobaan Ke */}
                      <td className="px-4 py-3.5 text-center">
                        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-bold rounded-lg text-[11px]">
                          Ke-{rec.percobaan_ke}
                        </span>
                      </td>

                      {/* Skor Objektif */}
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-800">
                        {rec.skor_objektif} / {rec.total_skor_objektif_maks}
                      </td>

                      {/* Skor Esai */}
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-800">
                        {rec.total_skor_essai_maks > 0
                          ? `${rec.skor_essai} / ${rec.total_skor_essai_maks}`
                          : '-'}
                      </td>

                      {/* Total Skor */}
                      <td className="px-4 py-3.5 text-center">
                        <span className="font-black text-slate-900 text-sm">
                          {rec.total_skor}
                        </span>
                      </td>

                      {/* Status Kelulusan KKM */}
                      <td className="px-4 py-3.5 text-center">
                        {isLulus ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 shadow-2xs">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>LULUS</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200/80 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 shadow-2xs">
                            <XCircle className="w-3 h-3 text-red-600" />
                            <span>REMEDIAL</span>
                          </span>
                        )}
                      </td>

                      {/* Status Esai */}
                      <td className="px-4 py-3.5 text-center">
                        {rec.status_essai === 'menunggu' && (
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-md font-semibold text-[10px]">
                            Perlu Koreksi
                          </span>
                        )}
                        {rec.status_essai === 'dikoreksi' && (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-semibold text-[10px]">
                            Selesai
                          </span>
                        )}
                        {rec.status_essai === 'tanpa_essai' && (
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md font-semibold text-[10px]">
                            Tanpa Esai
                          </span>
                        )}
                      </td>

                      {/* Kolom Aksi (Action) */}
                      <td className="px-5 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {rec.status_essai === 'menunggu' && (
                            <button
                              onClick={() => handleOpenEssayGrading(rec)}
                              className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                              title="Koreksi Esai Manual"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Koreksi</span>
                            </button>
                          )}

                          {/* Tombol Cetak Hasil Siswa */}
                          <button
                            onClick={() => setPrintingStudentHistory(rec)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 border border-emerald-200/80 rounded-lg transition-colors cursor-pointer"
                            title="Cetak Lembar Hasil Ujian Siswa (Raport CBT)"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {/* Tombol Detail */}
                          <button
                            onClick={() => handleOpenDetailModal(rec)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 border border-blue-200/80 rounded-lg transition-colors cursor-pointer"
                            title="Detail Ujian Siswa (Grafik, KKM & Rincian Soal)"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Tombol Edit */}
                          <button
                            onClick={() => handleOpenEditModal(rec)}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 border border-amber-200/80 rounded-lg transition-colors cursor-pointer"
                            title="Edit Nilai & Hasil Ujian"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {/* Tombol Hapus */}
                          <button
                            onClick={() => handleOpenDeleteModal(rec)}
                            className="p-1.5 text-red-600 hover:bg-red-50 border border-red-200/80 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Data Hasil Ujian Ini"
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

      {/* ========================================================================= */}
      {/* MODAL DETAIL UJIAN SISWA (2-KOLOM: GRAFIK & KKM DI KIRI, JAWABAN DI KANAN) */}
      {/* ========================================================================= */}
      {showDetailModal && selectedHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-100 overflow-hidden max-h-[95vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-linear-to-r from-slate-50 to-blue-50/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base leading-tight flex items-center gap-2">
                    <span>Evaluasi & Detail Hasil Ujian Siswa</span>
                    {selectedHistory.total_skor >= detailKkm ? (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold">
                        ✓ LULUS
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-red-100 text-red-800 border border-red-300 rounded-lg text-xs font-bold">
                        ✗ REMEDIAL
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedHistory.siswa_nama} ({selectedHistory.siswa_nis}) • {selectedHistory.siswa_kelas} • {getExamTitle(selectedHistory.ujian_id)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPrintingStudentHistory(selectedHistory)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                  title="Cetak Lembar Hasil Ujian Siswa"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cetak Lembar Hasil</span>
                </button>

                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: 2-Column Split Layout */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50/50">
              {/* SISI KIRI (Left Column - 5 Cols on LG): Grafik Lingkaran, KKM, Grafik Batang & Status */}
              <div className="lg:col-span-5 space-y-4">
                {/* Status Kelulusan Big Banner */}
                <div
                  className={`p-4 rounded-2xl border transition-all ${
                    selectedHistory.total_skor >= detailKkm
                      ? 'bg-linear-to-br from-emerald-50 to-teal-50/60 border-emerald-200 text-emerald-900'
                      : 'bg-linear-to-br from-red-50 to-rose-50/60 border-red-200 text-red-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {selectedHistory.total_skor >= detailKkm ? (
                        <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                          <CheckCircle className="w-5 h-5" />
                        </div>
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-red-500 text-white flex items-center justify-center shadow-xs">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Status Kelulusan Siswa
                        </div>
                        <div className="text-lg font-black leading-tight">
                          {selectedHistory.total_skor >= detailKkm ? 'LULUS / TUNTAS' : 'TIDAK LULUS / REMEDIAL'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-semibold text-slate-500">Skor Akhir</div>
                      <div
                        className={`text-2xl font-black ${
                          selectedHistory.total_skor >= detailKkm ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {selectedHistory.total_skor}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200/60 text-xs font-medium flex items-center justify-between">
                    <span>
                      Standar KKM: <strong>{detailKkm}</strong> Poin
                    </span>
                    <span>
                      {selectedHistory.total_skor >= detailKkm ? (
                        <strong className="text-emerald-700">
                          +{selectedHistory.total_skor - detailKkm} Poin di atas KKM
                        </strong>
                      ) : (
                        <strong className="text-red-700">
                          {selectedHistory.total_skor - detailKkm} Poin di bawah KKM
                        </strong>
                      )}
                    </span>
                  </div>
                </div>

                {/* Card 1: Grafik Lingkaran (Pie Chart) - Benar, Salah, Kosong */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <Percent className="w-4 h-4 text-emerald-600" />
                      Grafik Proporsi Jawaban (Benar / Salah / Kosong)
                    </h4>
                    <span className="text-[11px] font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                      Akurasi: {detailAnalysisCounts.accuracy}%
                    </span>
                  </div>

                  {/* Recharts Pie Chart */}
                  <div className="h-44 w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={68}
                          paddingAngle={4}
                        >
                          {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          formatter={(value: any, name: any) => [`${value} Soal`, name]}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderRadius: '12px',
                            border: '1px solid #E2E8F0',
                            fontSize: '11px',
                            fontWeight: '600',
                          }}
                        />
                        <RechartsLegend verticalAlign="bottom" height={30} iconSize={8} wrapperStyle={{ fontSize: '11px', fontWeight: '600' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Stat Counters 3 Kolom */}
                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    <div className="p-2 bg-emerald-50/80 border border-emerald-100 rounded-xl">
                      <div className="text-[10px] font-semibold text-emerald-800">Benar</div>
                      <div className="text-sm font-extrabold text-emerald-700">{detailAnalysisCounts.benar} Soal</div>
                    </div>
                    <div className="p-2 bg-red-50/80 border border-red-100 rounded-xl">
                      <div className="text-[10px] font-semibold text-red-800">Salah</div>
                      <div className="text-sm font-extrabold text-red-700">{detailAnalysisCounts.salah} Soal</div>
                    </div>
                    <div className="p-2 bg-amber-50/80 border border-amber-100 rounded-xl">
                      <div className="text-[10px] font-semibold text-amber-800">Kosong</div>
                      <div className="text-sm font-extrabold text-amber-700">{detailAnalysisCounts.kosong} Soal</div>
                    </div>
                  </div>
                </div>

                {/* Card 2: Pengaturan KKM Ujian Real-Time */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-blue-600" />
                      Pengaturan Nilai KKM Ujian
                    </h4>
                    <span className="text-[10px] text-slate-500 font-medium">Batas Minimum Kelulusan</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="40"
                      max="100"
                      step="5"
                      value={detailKkm}
                      onChange={(e) => setDetailKkm(Number(e.target.value))}
                      className="flex-1 accent-blue-600 cursor-pointer"
                    />
                    <div className="w-14 text-center font-extrabold text-slate-900 text-xs px-2 py-1 bg-slate-100 rounded-lg border border-slate-200">
                      {detailKkm}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      {[65, 70, 75, 80, 85].map((k) => (
                        <button
                          key={k}
                          onClick={() => setDetailKkm(k)}
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-lg border cursor-pointer ${
                            detailKkm === k
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {k}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => handleSaveKkmExam(selectedHistory.ujian_id, detailKkm)}
                      disabled={isSavingKkm}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3 h-3" />
                      <span>{isSavingKkm ? '...' : 'Simpan KKM'}</span>
                    </button>
                  </div>
                </div>

                {/* Card 3: Grafik Batang (Bar Chart) - Skor yang didapat vs KKM */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-indigo-600" />
                      Grafik Batang: Perbandingan Skor vs Standar KKM
                    </h4>
                  </div>

                  {/* Recharts Bar Chart */}
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="kategori" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                        <RechartsTooltip
                          formatter={(val: any) => [`${val} Poin`, 'Nilai']}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderRadius: '12px',
                            border: '1px solid #E2E8F0',
                            fontSize: '11px',
                            fontWeight: '600',
                          }}
                        />
                        <ReferenceLine y={detailKkm} stroke="#F59E0B" strokeDasharray="3 3" label={{ value: `KKM ${detailKkm}`, position: 'top', fill: '#D97706', fontSize: 10, fontWeight: 'bold' }} />
                        <Bar dataKey="nilai" radius={[8, 8, 0, 0]} barSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Meta Siswa & Durasi Info */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200/80 text-xs space-y-2">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Informasi Pengerjaan Ujian
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                    <div>
                      <span className="text-slate-400 block">Waktu Mulai:</span>
                      <span className="font-semibold text-slate-800">{formatIndoDate(selectedHistory.waktu_mulai)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Waktu Selesai:</span>
                      <span className="font-semibold text-slate-800">{formatIndoDate(selectedHistory.waktu_selesai)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Durasi Pengerjaan:</span>
                      <span className="font-semibold text-blue-600">{formatCountdown(selectedHistory.durasi_detik)} Menit</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Percobaan Ke:</span>
                      <span className="font-semibold text-slate-800">Ke-{selectedHistory.percobaan_ke}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SISI KANAN (Right Column - 7 Cols on LG): Jawaban Siswa & Kunci Jawaban Per Nomor Soal */}
              <div className="lg:col-span-7 space-y-4">
                {/* Header Sisi Kanan & Filter Jawaban */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        Rincian Lembar Jawaban Siswa & Kunci Jawaban
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Pemeriksaan butir jawaban per nomor soal dengan kunci evaluasi
                      </p>
                    </div>

                    {/* Filter Status Jawaban */}
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        onClick={() => setDetailQuestionFilter('semua')}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          detailQuestionFilter === 'semua'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Semua ({analyzedQuestions.length})
                      </button>
                      <button
                        onClick={() => setDetailQuestionFilter('benar')}
                        className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          detailQuestionFilter === 'benar'
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : 'text-emerald-700 hover:bg-emerald-100/60'
                        }`}
                      >
                        Benar ({detailAnalysisCounts.benar})
                      </button>
                      <button
                        onClick={() => setDetailQuestionFilter('salah')}
                        className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          detailQuestionFilter === 'salah'
                            ? 'bg-red-500 text-white shadow-xs'
                            : 'text-red-700 hover:bg-red-100/60'
                        }`}
                      >
                        Salah ({detailAnalysisCounts.salah})
                      </button>
                      <button
                        onClick={() => setDetailQuestionFilter('kosong')}
                        className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          detailQuestionFilter === 'kosong'
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'text-amber-700 hover:bg-amber-100/60'
                        }`}
                      >
                        Kosong ({detailAnalysisCounts.kosong})
                      </button>
                    </div>
                  </div>

                  {/* Question Grid Navigator */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                      Navigasi Cepat Nomor Soal:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {analyzedQuestions.map((q) => {
                        let btnBg = 'bg-slate-100 text-slate-700 border-slate-200';
                        if (q.status === 'benar') btnBg = 'bg-emerald-500 text-white border-emerald-600 font-bold';
                        if (q.status === 'salah') btnBg = 'bg-red-500 text-white border-red-600 font-bold';
                        if (q.status === 'kosong') btnBg = 'bg-amber-400 text-amber-950 border-amber-500 font-bold';
                        if (q.status === 'menunggu') btnBg = 'bg-indigo-500 text-white border-indigo-600 font-bold';

                        return (
                          <a
                            key={q.nomor_soal}
                            href={`#soal-card-${q.nomor_soal}`}
                            className={`w-7 h-7 rounded-lg border text-xs flex items-center justify-center transition-transform hover:scale-105 shadow-2xs ${btnBg}`}
                            title={`No ${q.nomor_soal}: ${q.status.toUpperCase()}`}
                          >
                            {q.nomor_soal}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* List Kartu Soal & Kunci Jawaban */}
                <div className="space-y-3">
                  {filteredDetailQuestions.length === 0 ? (
                    <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400">
                      Tidak ada soal pada kategori status ini.
                    </div>
                  ) : (
                    filteredDetailQuestions.map((q) => {
                      return (
                        <div
                          key={q.nomor_soal}
                          id={`soal-card-${q.nomor_soal}`}
                          className={`p-4 bg-white rounded-2xl border shadow-xs space-y-3 transition-all ${
                            q.status === 'benar'
                              ? 'border-emerald-200/90'
                              : q.status === 'salah'
                              ? 'border-red-200/90'
                              : q.status === 'kosong'
                              ? 'border-amber-200/90'
                              : 'border-indigo-200/90'
                          }`}
                        >
                          {/* Card Top: Number, Type & Status Badge */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-black flex items-center justify-center">
                                {q.nomor_soal}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold uppercase">
                                {q.tipe_soal === 'pg_standard'
                                  ? 'Pilihan Ganda'
                                  : q.tipe_soal === 'benar_salah'
                                  ? 'Benar / Salah'
                                  : q.tipe_soal === 'mc_kompleks'
                                  ? 'PG Kompleks'
                                  : 'Esai / Uraian'}
                              </span>
                              <span className="text-[10px] text-slate-400 font-semibold">
                                Bobot: {q.bobot_nilai} Poin
                              </span>
                            </div>

                            {/* Status Pill */}
                            <div>
                              {q.status === 'benar' && (
                                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-extrabold flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>BENAR (+{q.poin_diperoleh})</span>
                                </span>
                              )}
                              {q.status === 'salah' && (
                                <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-extrabold flex items-center gap-1">
                                  <X className="w-3.5 h-3.5" />
                                  <span>SALAH (0)</span>
                                </span>
                              )}
                              {q.status === 'kosong' && (
                                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-extrabold flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" />
                                  <span>KOSONG (0)</span>
                                </span>
                              )}
                              {q.status === 'menunggu' && (
                                <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-extrabold flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>MENUNGGU KOREKSI</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Answers Comparison Grid (Jawaban Siswa vs Kunci Jawaban) */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            {/* Jawaban Siswa */}
                            <div
                              className={`p-3 rounded-xl border ${
                                q.status === 'benar'
                                  ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                                  : q.status === 'salah'
                                  ? 'bg-red-50/50 border-red-200 text-red-950'
                                  : q.status === 'kosong'
                                  ? 'bg-amber-50/50 border-amber-200 text-amber-950'
                                  : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            >
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center justify-between">
                                <span>Jawaban Siswa:</span>
                                {q.status === 'benar' ? (
                                  <span className="text-emerald-600 font-bold">✓ Tepat</span>
                                ) : q.status === 'salah' ? (
                                  <span className="text-red-600 font-bold">✗ Kurang Tepat</span>
                                ) : (
                                  <span className="text-amber-600 font-bold">— Kosong</span>
                                )}
                              </div>
                              <div className="font-mono font-bold text-sm whitespace-pre-wrap">
                                {q.jawaban_siswa_formatted}
                              </div>
                            </div>

                            {/* Kunci Jawaban Benar */}
                            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/90 text-emerald-950">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                                Kunci Jawaban Benar:
                              </div>
                              <div className="font-mono font-bold text-sm text-emerald-800 whitespace-pre-wrap">
                                {q.kunci_jawaban_formatted}
                              </div>
                            </div>
                          </div>

                          {/* Catatan Guru / Koreksi Esai */}
                          {q.catatan_koreksi && (
                            <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
                              <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold">Catatan Guru:</span> {q.catatan_koreksi}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-3 border-t border-slate-100 bg-slate-50">
              <div className="text-xs text-slate-500 font-medium">
                Siswa: <strong className="text-slate-800">{selectedHistory.siswa_nama}</strong> | Total Nilai:{' '}
                <strong className="text-blue-600">{selectedHistory.total_skor} Poin</strong>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-5 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-xl cursor-pointer transition-all shadow-xs"
              >
                Tutup Lembar Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL EDIT HASIL UJIAN SISWA (NILAI, ESSAY, KKM, CATATAN) */}
      {/* ========================================================================= */}
      {showEditModal && editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-6 bg-linear-to-b from-amber-50/80 to-white border-b border-amber-100/80">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3 shadow-xs">
                <Edit3 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                Edit Nilai & Hasil Ujian Siswa
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Siswa: <strong className="text-slate-800">{editingRecord.siswa_nama}</strong> ({editingRecord.siswa_nis}) • {getExamTitle(editingRecord.ujian_id)}
              </p>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* Grid Nilai Objektif, Esai, Total */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Skor Objektif
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={editingRecord.total_skor_objektif_maks || 100}
                    value={editSkorObjektif}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setEditSkorObjektif(val);
                      setEditTotalSkor(val + editSkorEssai);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Maks: {editingRecord.total_skor_objektif_maks}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Skor Esai
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={editingRecord.total_skor_essai_maks || 100}
                    value={editSkorEssai}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setEditSkorEssai(val);
                      setEditTotalSkor(editSkorObjektif + val);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Maks: {editingRecord.total_skor_essai_maks}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 text-blue-600">
                    Total Akhir
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editTotalSkor}
                    onChange={(e) => setEditTotalSkor(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl font-black text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-[10px] text-blue-600 mt-0.5 block font-semibold">
                    Skor Gabungan
                  </span>
                </div>
              </div>

              {/* Status Esai & Percobaan Ke */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Esai
                  </label>
                  <select
                    value={editStatusEssai}
                    onChange={(e) => setEditStatusEssai(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="dikoreksi">Selesai Dikoreksi</option>
                    <option value="menunggu">Perlu Dikoreksi</option>
                    <option value="tanpa_essai">Tanpa Esai</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Percobaan Ke
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editPercobaanKe}
                    onChange={(e) => setEditPercobaanKe(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Catatan / Feedback Guru */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Guru / Feedback Evaluasi Siswa
                </label>
                <textarea
                  rows={3}
                  value={editCatatanGuru}
                  onChange={(e) => setEditCatatanGuru(e.target.value)}
                  placeholder="Misal: Perlu bimbingan pada soal trigonometri dan limit aljabar..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Status Preview */}
              <div className="p-3 rounded-xl border flex items-center justify-between text-xs bg-slate-50 border-slate-200">
                <span className="font-semibold text-slate-700">Preview Kelulusan:</span>
                {editTotalSkor >= editKkm ? (
                  <span className="font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-lg">
                    ✓ LULUS (Skor {editTotalSkor} ≥ KKM {editKkm})
                  </span>
                ) : (
                  <span className="font-extrabold text-red-700 bg-red-100 px-2.5 py-0.5 rounded-lg">
                    ✗ REMEDIAL (Skor {editTotalSkor} &lt; KKM {editKkm})
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={savingEdit}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="px-5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingEdit ? 'Menyimpan...' : 'Simpan Perubahan Nilai'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DELETE CONFIRMATION (SINGLE) */}
      {/* ========================================================================= */}
      {showDeleteModal && deletingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-6 bg-linear-to-b from-red-50 to-white border-b border-red-100">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-3 shadow-xs">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus Data Hasil Ujian?
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Anda akan menghapus lembar hasil ujian atas nama{' '}
                <strong className="text-slate-900 font-bold">{deletingRecord.siswa_nama}</strong> (NIS: {deletingRecord.siswa_nis}) pada paket ujian{' '}
                <strong className="text-slate-900 font-bold">"{getExamTitle(deletingRecord.ujian_id)}"</strong> (Percobaan Ke-{deletingRecord.percobaan_ke}).
              </p>
            </div>

            <div className="p-6">
              <div className="p-3 bg-red-50/70 border border-red-200/80 rounded-xl text-[11px] text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>Data yang dihapus tidak dapat dipulihkan kembali dan kuota percobaan siswa akan direset.</span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={actionLoading}
                className="px-5 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{actionLoading ? 'Menghapus...' : 'Ya, Hapus Data'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL BATCH DELETE CONFIRMATION */}
      {/* ========================================================================= */}
      {showBatchDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-6 bg-linear-to-b from-red-50 to-white border-b border-red-100">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-3 shadow-xs">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus {selectedIds.length} Data Hasil Ujian?
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Semua {selectedIds.length} record hasil pengerjaan siswa yang dipilih akan dihapus secara permanen.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowBatchDeleteModal(false)}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchDelete}
                disabled={actionLoading}
                className="px-5 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{actionLoading ? 'Menghapus...' : `Ya, Hapus ${selectedIds.length} Data`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL KOREKSI ESAI MANUAL */}
      {/* ========================================================================= */}
      {showEssayModal && gradingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-amber-50/80">
              <h3 className="font-bold text-amber-900 text-sm flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-600" />
                Penilaian & Koreksi Esai Manual
              </h3>
              <button
                onClick={() => setShowEssayModal(false)}
                className="text-amber-700 hover:text-amber-900 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 font-medium">
                Siswa: <span className="font-bold text-slate-900">{gradingRecord.siswa_nama}</span> |
                Paket Ujian: <span className="font-bold">{getExamTitle(gradingRecord.ujian_id)}</span>
              </div>

              {/* Essay Questions Loop */}
              {getExamObj(gradingRecord.ujian_id)?.list_soal
                .filter((s) => s.tipe_soal === 'essai')
                .map((soal) => {
                  const studentAns = gradingRecord.jawaban[soal.nomor_soal]?.jawaban || '';
                  return (
                    <div
                      key={soal.nomor_soal}
                      className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>Soal Esai No. {soal.nomor_soal}</span>
                        <span className="text-blue-600">Max Poin: {soal.bobot_nilai}</span>
                      </div>

                      <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 text-slate-800">
                        <div className="text-[11px] font-bold text-blue-900 mb-1">
                          Jawaban Teks Siswa:
                        </div>
                        <div className="whitespace-pre-wrap font-sans">
                          {(typeof studentAns === 'string' ? studentAns : JSON.stringify(studentAns)) || '(Siswa tidak mengisi jawaban esai)'}
                        </div>
                      </div>

                      {soal.rubrik_essai && (
                        <div className="p-3 bg-slate-50 rounded-xl text-slate-600 text-[11px]">
                          <span className="font-bold">Rubrik Acuan Guru:</span> {soal.rubrik_essai}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Input Poin Nilai Esai (0 - {soal.bobot_nilai})
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={soal.bobot_nilai}
                            value={essayPoints[soal.nomor_soal]?.poin || 0}
                            onChange={(e) => {
                              const val = Math.min(
                                Math.max(0, Number(e.target.value) || 0),
                                soal.bobot_nilai
                              );
                              setEssayPoints({
                                ...essayPoints,
                                [soal.nomor_soal]: {
                                  ...essayPoints[soal.nomor_soal],
                                  poin: val,
                                },
                              });
                            }}
                            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Catatan Koreksi (Opsional)
                          </label>
                          <input
                            type="text"
                            value={essayPoints[soal.nomor_soal]?.catatan || ''}
                            onChange={(e) => {
                              setEssayPoints({
                                ...essayPoints,
                                [soal.nomor_soal]: {
                                  ...essayPoints[soal.nomor_soal],
                                  catatan: e.target.value,
                                },
                              });
                            }}
                            placeholder="Sangat baik / perlu perbaikan..."
                            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/80">
              <button
                type="button"
                onClick={() => setShowEssayModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingGrade}
                onClick={handleSaveEssayGrading}
                className="px-5 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                {savingGrade ? 'Menyimpan...' : 'Simpan Nilai Esai'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CETAK REKAP LAPORAN HASIL UJIAN */}
      {showPrintReportModal && (
        <CetakLaporanModal
          data={filteredList}
          ujians={ujians}
          selectedUjianId={selectedUjianId}
          currentKkm={currentKkm}
          onClose={() => setShowPrintReportModal(false)}
        />
      )}

      {/* MODAL CETAK HASIL SISWA PERORANGAN */}
      {printingStudentHistory && (
        <CetakHasilSiswaModal
          record={printingStudentHistory}
          ujian={getExamObj(printingStudentHistory.ujian_id)}
          onClose={() => setPrintingStudentHistory(null)}
        />
      )}
    </div>
  );
};
