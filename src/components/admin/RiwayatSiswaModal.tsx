import React, { useState, useMemo } from 'react';
import { User, RiwayatPercobaan, Ujian, Soal, TipeSoal, JawabanItem } from '../../types';
import { formatIndoDate, formatCountdown } from '../../lib/utils';
import { CetakHasilSiswaModal } from './CetakHasilSiswaModal';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  X,
  History,
  GraduationCap,
  Mail,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  Download,
  Calendar,
  FileText,
  ChevronRight,
  TrendingUp,
  User as UserIcon,
  Search,
  Sliders,
  Eye,
  Check,
  Percent,
  Sparkles,
  HelpCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Filter,
  ArrowUpDown,
  Tag,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

interface RiwayatSiswaModalProps {
  siswa: User;
  allStudents?: User[];
  allRiwayat: RiwayatPercobaan[];
  allUjian: Ujian[];
  onClose: () => void;
  onSelectStudent?: (student: User) => void;
}

export const RiwayatSiswaModal: React.FC<RiwayatSiswaModalProps> = ({
  siswa,
  allStudents = [],
  allRiwayat,
  allUjian,
  onClose,
  onSelectStudent,
}) => {
  // Current active student (supports switching)
  const [currentSiswa, setCurrentSiswa] = useState<User>(siswa);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [kategoriFilter, setKategoriFilter] = useState<string>('semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'tuntas' | 'remedial'>('semua');
  const [mapelFilter, setMapelFilter] = useState<string>('semua');
  const [sortBy, setSortBy] = useState<'terbaru' | 'terlama' | 'nilai-desc' | 'nilai-asc'>('terbaru');

  const [selectedHistoryDetail, setSelectedHistoryDetail] = useState<RiwayatPercobaan | null>(null);
  const [selectedRecordForPrint, setSelectedRecordForPrint] = useState<{ record: RiwayatPercobaan; exam?: Ujian } | null>(null);
  const [showPrintPreviewModal, setShowPrintPreviewModal] = useState<boolean>(false);
  const [catatanSiswa, setCatatanSiswa] = useState<string>('');

  // Helper to get Exam Title & metadata
  const getExam = (ujianId: string) => {
    return allUjian.find((u) => u.id === ujianId);
  };

  // Helper to get Exam Category Name & Code
  const getExamCategory = (exam?: Ujian) => {
    const katName = exam?.kategori_nama || (exam as any)?.kategori?.nama || (exam as any)?.kategori || 'Penilaian Harian (PH)';
    let badgeClass = 'bg-blue-50 text-blue-700 border-blue-200';
    const lower = katName.toLowerCase();
    if (lower.includes('akhir semester') || lower.includes('pas') || lower.includes('sas')) {
      badgeClass = 'bg-purple-50 text-purple-700 border-purple-200';
    } else if (lower.includes('tengah semester') || lower.includes('pts') || lower.includes('sts')) {
      badgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
    } else if (lower.includes('jenjang') || lower.includes('saj') || lower.includes('us') || lower.includes('un')) {
      badgeClass = 'bg-rose-50 text-rose-700 border-rose-200';
    } else if (lower.includes('try out') || lower.includes('to') || lower.includes('simulasi')) {
      badgeClass = 'bg-teal-50 text-teal-700 border-teal-200';
    } else if (lower.includes('kuis') || lower.includes('latihan')) {
      badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    return { name: katName, badgeClass };
  };

  // Helper to calculate Predikat
  const getPredikat = (skor: number) => {
    if (skor >= 90) return { grade: 'A', label: 'Sangat Baik', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (skor >= 80) return { grade: 'B', label: 'Baik', color: 'text-blue-700 bg-blue-50 border-blue-200' };
    if (skor >= 75) return { grade: 'C', label: 'Cukup', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    return { grade: 'D', label: 'Kurang', color: 'text-red-700 bg-red-50 border-red-200' };
  };

  // All Exam attempts of current student
  const studentAttempts = useMemo(() => {
    return allRiwayat
      .filter((r) => r.siswa_id === currentSiswa.id || r.siswa_nis === currentSiswa.nis_nip)
      .sort((a, b) => new Date(b.waktu_selesai || b.waktu_mulai).getTime() - new Date(a.waktu_selesai || a.waktu_mulai).getTime());
  }, [allRiwayat, currentSiswa]);

  // Unique Categories in student attempts for dropdown filter
  const availableCategories = useMemo(() => {
    const setKat = new Set<string>();
    studentAttempts.forEach((r) => {
      const exam = getExam(r.ujian_id);
      const kat = exam?.kategori_nama || (exam as any)?.kategori?.nama || (exam as any)?.kategori || 'Penilaian Harian (PH)';
      if (kat) setKat.add(kat);
    });
    return Array.from(setKat);
  }, [studentAttempts, allUjian]);

  // Unique Subjects in student attempts for dropdown filter
  const availableSubjects = useMemo(() => {
    const setSub = new Set<string>();
    studentAttempts.forEach((r) => {
      const exam = getExam(r.ujian_id);
      if (exam?.mata_pelajaran) setSub.add(exam.mata_pelajaran);
    });
    return Array.from(setSub);
  }, [studentAttempts, allUjian]);

  // Filtered attempts (Exact data displayed on screen and in print)
  const filteredAttempts = useMemo(() => {
    let result = [...studentAttempts];

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter((r) => {
        const exam = getExam(r.ujian_id);
        const title = (exam?.judul || 'Ujian').toLowerCase();
        const mapel = (exam?.mata_pelajaran || '').toLowerCase();
        const kat = (exam?.kategori_nama || '').toLowerCase();
        const target = (exam?.kelas_target || '').toLowerCase();
        return title.includes(term) || mapel.includes(term) || kat.includes(term) || target.includes(term);
      });
    }

    // Category filter
    if (kategoriFilter !== 'semua') {
      result = result.filter((r) => {
        const exam = getExam(r.ujian_id);
        const kat = exam?.kategori_nama || (exam as any)?.kategori?.nama || (exam as any)?.kategori || 'Penilaian Harian (PH)';
        return kat.toLowerCase() === kategoriFilter.toLowerCase();
      });
    }

    // Status Ketuntasan filter
    if (statusFilter !== 'semua') {
      result = result.filter((r) => {
        const exam = getExam(r.ujian_id);
        const kkm = r.kkm !== undefined ? r.kkm : exam?.kkm !== undefined ? exam.kkm : 75;
        const isLulus = r.total_skor >= kkm;
        return statusFilter === 'tuntas' ? isLulus : !isLulus;
      });
    }

    // Mata Pelajaran filter
    if (mapelFilter !== 'semua') {
      result = result.filter((r) => {
        const exam = getExam(r.ujian_id);
        return (exam?.mata_pelajaran || '').toLowerCase() === mapelFilter.toLowerCase();
      });
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'terbaru') {
        return new Date(b.waktu_selesai || b.waktu_mulai).getTime() - new Date(a.waktu_selesai || a.waktu_mulai).getTime();
      } else if (sortBy === 'terlama') {
        return new Date(a.waktu_selesai || a.waktu_mulai).getTime() - new Date(b.waktu_selesai || b.waktu_mulai).getTime();
      } else if (sortBy === 'nilai-desc') {
        return b.total_skor - a.total_skor;
      } else if (sortBy === 'nilai-asc') {
        return a.total_skor - b.total_skor;
      }
      return 0;
    });

    return result;
  }, [studentAttempts, searchTerm, kategoriFilter, statusFilter, mapelFilter, sortBy, allUjian]);

  // Overall Analytical KPIs (All attempts)
  const analytics = useMemo(() => {
    if (studentAttempts.length === 0) {
      return {
        totalExams: 0,
        avgScore: 0,
        lulusCount: 0,
        remedialCount: 0,
        passRate: 0,
        maxScore: 0,
        minScore: 0,
        totalDurationMinutes: 0,
      };
    }

    let totalScore = 0;
    let lulus = 0;
    let max = -Infinity;
    let min = Infinity;
    let totalSec = 0;

    studentAttempts.forEach((r) => {
      const exam = getExam(r.ujian_id);
      const kkm = r.kkm !== undefined ? r.kkm : exam?.kkm !== undefined ? exam.kkm : 75;
      totalScore += r.total_skor;
      totalSec += r.durasi_detik || 0;
      if (r.total_skor >= kkm) lulus++;
      if (r.total_skor > max) max = r.total_skor;
      if (r.total_skor < min) min = r.total_skor;
    });

    return {
      totalExams: studentAttempts.length,
      avgScore: Math.round((totalScore / studentAttempts.length) * 10) / 10,
      lulusCount: lulus,
      remedialCount: studentAttempts.length - lulus,
      passRate: Math.round((lulus / studentAttempts.length) * 100),
      maxScore: max === -Infinity ? 0 : max,
      minScore: min === Infinity ? 0 : min,
      totalDurationMinutes: Math.round(totalSec / 60),
    };
  }, [studentAttempts, allUjian]);

  // Filtered Analytical KPIs (Matching current displayed list)
  const displayedAnalytics = useMemo(() => {
    if (filteredAttempts.length === 0) {
      return {
        totalExams: 0,
        avgScore: 0,
        lulusCount: 0,
        remedialCount: 0,
        passRate: 0,
        maxScore: 0,
        minScore: 0,
      };
    }

    let totalScore = 0;
    let lulus = 0;
    let max = -Infinity;
    let min = Infinity;

    filteredAttempts.forEach((r) => {
      const exam = getExam(r.ujian_id);
      const kkm = r.kkm !== undefined ? r.kkm : exam?.kkm !== undefined ? exam.kkm : 75;
      totalScore += r.total_skor;
      if (r.total_skor >= kkm) lulus++;
      if (r.total_skor > max) max = r.total_skor;
      if (r.total_skor < min) min = r.total_skor;
    });

    return {
      totalExams: filteredAttempts.length,
      avgScore: Math.round((totalScore / filteredAttempts.length) * 10) / 10,
      lulusCount: lulus,
      remedialCount: filteredAttempts.length - lulus,
      passRate: Math.round((lulus / filteredAttempts.length) * 100),
      maxScore: max === -Infinity ? 0 : max,
      minScore: min === Infinity ? 0 : min,
    };
  }, [filteredAttempts, allUjian]);

  // Chart data: Score Progression across attempts (chronological order)
  const chartData = useMemo(() => {
    const reversed = [...studentAttempts].reverse();
    return reversed.map((r, idx) => {
      const exam = getExam(r.ujian_id);
      const examTitle = exam ? exam.judul : 'Ujian';
      const shortTitle = examTitle.length > 18 ? examTitle.substring(0, 16) + '...' : examTitle;
      const kkm = r.kkm !== undefined ? r.kkm : exam?.kkm !== undefined ? exam.kkm : 75;
      return {
        name: `#${idx + 1} ${shortTitle}`,
        fullTitle: examTitle,
        skor: r.total_skor,
        skorObjektif: r.skor_objektif,
        skorEsai: r.skor_essai,
        kkm: kkm,
        isLulus: r.total_skor >= kkm,
        tanggal: formatIndoDate(r.waktu_selesai || r.waktu_mulai),
      };
    });
  }, [studentAttempts, allUjian]);

  // Pie chart data: Status Lulus vs Remedial
  const pieData = useMemo(() => {
    return [
      { name: 'Lulus KKM', value: analytics.lulusCount, color: '#10B981' },
      { name: 'Remedial', value: analytics.remedialCount, color: '#EF4444' },
    ];
  }, [analytics]);

  const handleSwitchStudent = (newSiswaId: string) => {
    const found = allStudents.find((s) => s.id === newSiswaId);
    if (found) {
      setCurrentSiswa(found);
      setSelectedHistoryDetail(null);
      if (onSelectStudent) onSelectStudent(found);
    }
  };

  // Export PDF Transkrip Riwayat Ujian Siswa (EXACTLY matching filtered displayed records)
  const handleExportPDFTranscript = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    // 1. KOP SURAT
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text('PEMERINTAH PROVINSI DINAS PENDIDIKAN', pageWidth / 2, 13, { align: 'center' });
    doc.setFontSize(15);
    doc.text('SMA / SMK NEGERI CBT LEARNING CENTER', pageWidth / 2, 20, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Jl. Pendidikan No. 123 • Telp: (021) 7654321 • Website: cbt.sekolah.sch.id', pageWidth / 2, 25, { align: 'center' });

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.8);
    doc.line(14, 28, pageWidth - 14, 28);
    doc.setLineWidth(0.3);
    doc.line(14, 29.5, pageWidth - 14, 29.5);

    // 2. JUDUL DOKUMEN & SUBJUDUL FILTER
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('TRANSKRIP RIWAYAT HASIL UJIAN SISWA (CBT)', pageWidth / 2, 36, { align: 'center' });

    // Active filters subtitle note
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const filterInfo = `Data Ditampilkan: ${filteredAttempts.length} dari ${studentAttempts.length} Ujian | Kategori: ${
      kategoriFilter !== 'semua' ? kategoriFilter : 'Semua Kategori'
    } | Status: ${statusFilter.toUpperCase()}${mapelFilter !== 'semua' ? ` | Mapel: ${mapelFilter}` : ''}`;
    doc.text(filterInfo, pageWidth / 2, 40.5, { align: 'center' });

    // 3. BIODATA SISWA
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);

    doc.text('Nama Siswa', 14, 47);
    doc.text(`:  ${currentSiswa.nama}`, 42, 47);
    doc.text('NIS / NIP', 14, 52.5);
    doc.text(`:  ${currentSiswa.nis_nip}`, 42, 52.5);
    doc.text('Kelas', 14, 58);
    doc.text(`:  ${currentSiswa.kelas || '-'}`, 42, 58);

    doc.text('Ujian Ditampilkan', 115, 47);
    doc.text(`:  ${displayedAnalytics.totalExams} Paket Ujian`, 147, 47);
    doc.text('Rata-rata Nilai', 115, 52.5);
    doc.text(`:  ${displayedAnalytics.avgScore} (Ketuntasan: ${displayedAnalytics.passRate}%)`, 147, 52.5);
    doc.text('Tanggal Cetak', 115, 58);
    doc.text(`:  ${formatIndoDate(new Date().toISOString())}`, 147, 58);

    // 4. TABEL RIWAYAT UJIAN (Using filteredAttempts)
    const tableBody = filteredAttempts.map((r, idx) => {
      const exam = getExam(r.ujian_id);
      const kat = getExamCategory(exam);
      const kkm = r.kkm !== undefined ? r.kkm : exam?.kkm !== undefined ? exam.kkm : 75;
      const isLulus = r.total_skor >= kkm;
      const predikat = getPredikat(r.total_skor);

      return [
        (idx + 1).toString(),
        exam?.judul || 'Ujian CBT',
        kat.name,
        exam?.mata_pelajaran || '-',
        formatIndoDate(r.waktu_selesai || r.waktu_mulai),
        `Ke-${r.percobaan_ke}`,
        kkm.toString(),
        r.skor_objektif.toString(),
        r.status_essai === 'tanpa_essai' ? '-' : r.skor_essai.toString(),
        r.total_skor.toString(),
        predikat.grade,
        isLulus ? 'TUNTAS' : 'REMEDIAL',
      ];
    });

    autoTable(doc, {
      startY: 63,
      head: [
        [
          'No',
          'Nama Paket Ujian',
          'Kategori Ujian',
          'Mata Pelajaran',
          'Tanggal',
          'Perc.',
          'KKM',
          'Obj.',
          'Esai',
          'Nilai',
          'Pred.',
          'Status',
        ],
      ],
      body: tableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [37, 99, 235], // Blue 600
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'center',
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 2,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 7 },
        1: { cellWidth: 42 },
        2: { cellWidth: 26 },
        3: { cellWidth: 24 },
        4: { halign: 'center', cellWidth: 22 },
        5: { halign: 'center', cellWidth: 10 },
        6: { halign: 'center', cellWidth: 10 },
        7: { halign: 'center', cellWidth: 10 },
        8: { halign: 'center', cellWidth: 10 },
        9: { halign: 'center', fontStyle: 'bold', cellWidth: 11 },
        10: { halign: 'center', fontStyle: 'bold', cellWidth: 10 },
        11: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 11) {
          if (data.cell.raw === 'TUNTAS') {
            data.cell.styles.textColor = [16, 185, 129]; // Emerald
          } else {
            data.cell.styles.textColor = [239, 68, 68]; // Red
          }
        }
      },
    });

    // 5. TANDA TANGAN
    const finalY = ((doc as any).lastAutoTable.finalY || 160) + 10;
    const signY = finalY > 235 ? 240 : finalY;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);

    // Left Signature: Wali Kelas / Guru Pengampu
    doc.text('Mengetahui,', 22, signY);
    doc.text('Wali Kelas / Guru Pengampu', 22, signY + 4.5);
    doc.line(22, signY + 22, 68, signY + 22);
    doc.text('NIP. ........................................', 22, signY + 26);

    // Right Signature: Kepala Sekolah / Proktor CBT
    doc.text(`Kota Pelaksanaan, ${formatIndoDate(new Date().toISOString())}`, pageWidth - 72, signY);
    doc.text('Kepala Sekolah / Koordinator CBT', pageWidth - 72, signY + 4.5);
    doc.line(pageWidth - 72, signY + 22, pageWidth - 22, signY + 22);
    doc.text('Drs. H. Mulyadi, M.Pd.', pageWidth - 72, signY + 26);
    doc.text('NIP. 198501012010011001', pageWidth - 72, signY + 30);

    const safeFilename = `Transkrip_Ujian_${currentSiswa.nis_nip}_${currentSiswa.nama.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(safeFilename);
  };

  // Direct Print
  const handlePrint = () => {
    setShowPrintPreviewModal(true);
  };

  // Analyze single history record questions
  const detailQuestions = useMemo(() => {
    if (!selectedHistoryDetail) return [];
    const exam = allUjian.find((u) => u.id === selectedHistoryDetail.ujian_id);
    const questions: Soal[] = exam?.list_soal && exam.list_soal.length > 0 ? exam.list_soal : [];

    const questionNumbers = new Set<number>();
    questions.forEach((q) => questionNumbers.add(q.nomor_soal));
    Object.keys(selectedHistoryDetail.jawaban || {}).forEach((numStr) => {
      questionNumbers.add(Number(numStr));
    });

    const sortedNums = Array.from(questionNumbers).sort((a, b) => a - b);

    return sortedNums.map((num) => {
      const q = questions.find((item) => item.nomor_soal === num);
      const studentAnsItem = selectedHistoryDetail.jawaban[num] as JawabanItem | undefined;
      const rawStudentAns = studentAnsItem?.jawaban;
      const rawKeyAns = q?.kunci_jawaban;
      const tipe = q?.tipe_soal || studentAnsItem?.tipe_soal || 'pg_standard';
      const bobot = q?.bobot_nilai || 10;

      let status: 'benar' | 'salah' | 'kosong' | 'menunggu' = 'kosong';
      let poin = 0;
      let formattedStudent = '(Tidak Dijawab)';
      let formattedKey = '-';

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
        }
      } else if (tipe === 'benar_salah') {
        if (String(rawStudentAns).toLowerCase() === String(rawKeyAns).toLowerCase()) {
          status = 'benar';
          poin = bobot;
        } else {
          status = 'salah';
          poin = 0;
        }
      } else if (tipe === 'mc_kompleks') {
        const studentArr = Array.isArray(rawStudentAns) ? rawStudentAns : [String(rawStudentAns)];
        const keyArr = Array.isArray(rawKeyAns) ? rawKeyAns : [String(rawKeyAns)];
        const sortedStudent = [...studentArr].map((s) => s.trim().toUpperCase()).sort();
        const sortedKey = [...keyArr].map((s) => s.trim().toUpperCase()).sort();

        if (JSON.stringify(sortedStudent) === JSON.stringify(sortedKey)) {
          status = 'benar';
          poin = bobot;
        } else {
          status = 'salah';
          poin = 0;
        }
      } else if (tipe === 'essai') {
        const catat = selectedHistoryDetail.catat_essai?.[num];
        if (catat !== undefined) {
          poin = catat.poin;
          status = poin > 0 ? 'benar' : 'salah';
        } else {
          status = 'menunggu';
          poin = 0;
        }
      }

      return {
        nomor_soal: num,
        tipe_soal: tipe,
        teks_soal: q?.teks_soal,
        bobot_nilai: bobot,
        jawaban_siswa_formatted: formattedStudent,
        kunci_jawaban_formatted: formattedKey,
        status,
        poin_diperoleh: poin,
      };
    });
  }, [selectedHistoryDetail, allUjian]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      {/* Container Modal Utama */}
      <div className="bg-slate-50 w-full max-w-6xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        
        {/* TOP HEADER & STUDENT SWITCHER */}
        <div className="bg-white px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg border border-blue-100 shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-1.5">
                  <span>Riwayat Ujian & Analisis Siswa</span>
                </h2>
                <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[11px] font-extrabold rounded-full">
                  {currentSiswa.kelas || 'Umum'}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Evaluasi progres akademik, capaian KKM, dan transkrip hasil ujian CBT siswa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Student Switcher Dropdown */}
            {allStudents.length > 0 && (
              <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 px-3 rounded-xl border border-slate-200">
                <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[11px] text-slate-500 font-semibold hidden md:inline">Pilih Siswa:</span>
                <select
                  value={currentSiswa.id}
                  onChange={(e) => handleSwitchStudent(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer max-w-[180px] truncate"
                >
                  {allStudents.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nis_nip} - {st.nama} ({st.kelas || 'Umum'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Print Transcript Button */}
            <button
              onClick={handleExportPDFTranscript}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              title="Unduh Transkrip PDF Resmi Siswa"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ekspor PDF</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              title="Cetak Halaman Transkrip"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cetak Transkrip</span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MODAL BODY (SCROLLABLE) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          
          {/* STUDENT BIODATA & KPI CARDS */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            {/* Student Profile Info */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-linear-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center text-xl font-black shadow-md shadow-blue-500/20">
                {currentSiswa.nama.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-slate-900">{currentSiswa.nama}</h3>
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-extrabold text-[11px] rounded-lg border border-blue-100">
                    NIS: {currentSiswa.nis_nip}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
                    Kelas: <strong className="text-slate-700">{currentSiswa.kelas || '-'}</strong>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {currentSiswa.email || `${currentSiswa.nama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Analytics Counters for Displayed Data */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-center">
                <div className="text-[11px] text-slate-500 font-semibold">Ujian Ditampilkan</div>
                <div className="text-lg font-black text-slate-900 mt-0.5">
                  {displayedAnalytics.totalExams}{' '}
                  <span className="text-[10px] text-slate-400 font-normal">/ {analytics.totalExams}</span>
                </div>
                <div className="text-[10px] text-slate-400">Paket Terpilih</div>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-center">
                <div className="text-[11px] text-slate-500 font-semibold">Rata-rata Skor</div>
                <div className="text-lg font-black text-blue-600 mt-0.5">{displayedAnalytics.avgScore}</div>
                <div className="text-[10px] text-slate-400">Skor Rerata</div>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-center">
                <div className="text-[11px] text-slate-500 font-semibold">Tingkat Tuntas</div>
                <div className="text-lg font-black text-emerald-600 mt-0.5">{displayedAnalytics.passRate}%</div>
                <div className="text-[10px] text-emerald-600 font-medium">
                  {displayedAnalytics.lulusCount} dari {displayedAnalytics.totalExams} Ujian
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-center">
                <div className="text-[11px] text-slate-500 font-semibold">Rentang Skor</div>
                <div className="text-sm font-black text-slate-800 mt-1">
                  <span className="text-red-500">{displayedAnalytics.minScore}</span> -{' '}
                  <span className="text-emerald-600">{displayedAnalytics.maxScore}</span>
                </div>
                <div className="text-[10px] text-slate-400">Min - Maks</div>
              </div>
            </div>
          </div>

          {/* PERFORMANCE CHARTS (Progression Line/Bar & Donut) */}
          {studentAttempts.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Line/Bar Chart Progression */}
              <div className="lg:col-span-2 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                    <h4 className="text-xs font-extrabold text-slate-900">
                      Grafik Perkembangan Skor per Ujian vs Standar KKM
                    </h4>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {chartData.length} Data Percobaan
                  </span>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: '#64748b' }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                      />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
                      <RechartsTooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="p-3 bg-slate-900 text-white rounded-xl text-xs space-y-1 shadow-lg">
                                <div className="font-bold text-slate-100">{data.fullTitle}</div>
                                <div className="text-slate-300 text-[11px]">Tanggal: {data.tanggal}</div>
                                <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-700">
                                  <span>Total Skor:</span>
                                  <strong className={data.isLulus ? 'text-emerald-400' : 'text-red-400'}>
                                    {data.skor} Poin ({data.isLulus ? 'TUNTAS' : 'REMEDIAL'})
                                  </strong>
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-slate-300">
                                  <span>KKM Standar:</span>
                                  <span>{data.kkm}</span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <ReferenceLine y={75} stroke="#94a3b8" strokeDasharray="3 3" label={{ value: 'KKM 75', fill: '#94a3b8', fontSize: 10 }} />
                      <Bar dataKey="skor" name="Total Skor" radius={[6, 6, 0, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.isLulus ? '#3b82f6' : '#ef4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Status Kelulusan Donut */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 mb-2">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-xs font-extrabold text-slate-900">Komposisi Ketuntasan KKM</h4>
                </div>

                <div className="h-44 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`pie-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center justify-center gap-4 text-xs font-bold pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-emerald-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span>Tuntas ({analytics.lulusCount})</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-red-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                    <span>Remedial ({analytics.remedialCount})</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TABLE OF EXAMS TAKEN BY STUDENT WITH ADVANCED FILTERS */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            
            {/* Header & Filter Controls Bar */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <History className="w-4 h-4 text-blue-600" />
                    <span>Daftar Riwayat Ujian Siswa ({filteredAttempts.length} Ditampilkan)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Informasi kategori ujian, rincian skor, predikat hasil capaian, dan cetak transkrip riwayat ujian.
                  </p>
                </div>

                {/* Print & Export Bar matching displayed dataset */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportPDFTranscript}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold text-xs rounded-xl border border-emerald-200 transition-all cursor-pointer"
                    title="Ekspor PDF sesuai data dan filter yang sedang ditampilkan"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor PDF ({filteredAttempts.length})</span>
                  </button>

                  <button
                    onClick={handlePrint}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                    title="Buka pratinjau cetak data riwayat ujian yang ditampilkan"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak Data yang Ditampilkan</span>
                  </button>
                </div>
              </div>

              {/* Filter Controls Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100">
                {/* Search Bar */}
                <div className="relative col-span-1 sm:col-span-2 md:col-span-2">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari judul ujian, mapel, kategori..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8.5 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter Kategori Ujian */}
                <div>
                  <select
                    value={kategoriFilter}
                    onChange={(e) => setKategoriFilter(e.target.value)}
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer truncate"
                  >
                    <option value="semua">Semua Kategori Ujian</option>
                    {availableCategories.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filter Status Ketuntasan */}
                <div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer truncate"
                  >
                    <option value="semua">Semua Status Hasil</option>
                    <option value="tuntas">Hanya Tuntas (Lulus KKM)</option>
                    <option value="remedial">Hanya Remedial</option>
                  </select>
                </div>

                {/* Sort By */}
                <div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer truncate"
                  >
                    <option value="terbaru">Terbaru Pengerjaan</option>
                    <option value="terlama">Terlama Pengerjaan</option>
                    <option value="nilai-desc">Nilai Tertinggi</option>
                    <option value="nilai-asc">Nilai Terendah</option>
                  </select>
                </div>
              </div>
            </div>

            {studentAttempts.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs space-y-2">
                <History className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-bold text-slate-700">Siswa belum memiliki riwayat ujian.</p>
                <p className="text-[11px] text-slate-400">
                  Data hasil akan otomatis tercatat ketika siswa menyelesaikan pengerjaan ujian CBT.
                </p>
              </div>
            ) : filteredAttempts.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs space-y-3">
                <Filter className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-bold text-slate-700">Tidak ada riwayat ujian yang sesuai dengan filter.</p>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setKategoriFilter('semua');
                    setStatusFilter('semua');
                    setMapelFilter('semua');
                  }}
                  className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Reset Semua Filter</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead className="bg-slate-50 text-slate-700 font-extrabold border-b border-slate-200/80 text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="px-3.5 py-3.5 text-center w-10">No</th>
                      <th className="px-3.5 py-3.5">Paket Ujian & Mapel</th>
                      <th className="px-3.5 py-3.5">Kategori Ujian</th>
                      <th className="px-3.5 py-3.5 text-center">Tanggal & Percobaan</th>
                      <th className="px-3.5 py-3.5 text-center">Durasi</th>
                      <th className="px-3.5 py-3.5 text-center">KKM</th>
                      <th className="px-3.5 py-3.5 text-center">Skor Obj.</th>
                      <th className="px-3.5 py-3.5 text-center">Skor Esai</th>
                      <th className="px-3.5 py-3.5 text-center">Total Nilai & Predikat</th>
                      <th className="px-3.5 py-3.5 text-center">Status Hasil</th>
                      <th className="px-3.5 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredAttempts.map((attempt, idx) => {
                      const exam = getExam(attempt.ujian_id);
                      const kat = getExamCategory(exam);
                      const kkm = attempt.kkm !== undefined ? attempt.kkm : exam?.kkm !== undefined ? exam.kkm : 75;
                      const isLulus = attempt.total_skor >= kkm;
                      const predikat = getPredikat(attempt.total_skor);

                      return (
                        <tr key={attempt.id} className="hover:bg-blue-50/20 transition-colors">
                          {/* NO */}
                          <td className="px-3.5 py-3.5 text-center text-slate-400 font-bold font-mono">
                            {idx + 1}
                          </td>

                          {/* PAKET UJIAN */}
                          <td className="px-3.5 py-3.5">
                            <div className="font-bold text-slate-900">{exam?.judul || 'Ujian CBT'}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <BookOpen className="w-3 h-3 text-blue-500" />
                              <span className="font-semibold text-slate-700">{exam?.mata_pelajaran || '-'}</span>
                              <span>•</span>
                              <span>Target: {exam?.kelas_target || 'Semua Kelas'}</span>
                            </div>
                          </td>

                          {/* KATEGORI UJIAN */}
                          <td className="px-3.5 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black border uppercase tracking-wider ${kat.badgeClass}`}
                            >
                              <Tag className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate max-w-[140px]">{kat.name}</span>
                            </span>
                          </td>

                          {/* TANGGAL & PERCOBAAN */}
                          <td className="px-3.5 py-3.5 text-center whitespace-nowrap text-[11px]">
                            <div className="font-bold text-slate-800">
                              {formatIndoDate(attempt.waktu_selesai || attempt.waktu_mulai)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Percobaan <strong className="text-slate-600">Ke-{attempt.percobaan_ke}</strong>
                            </div>
                          </td>

                          {/* DURASI */}
                          <td className="px-3.5 py-3.5 text-center text-slate-500 whitespace-nowrap text-[11px]">
                            <div className="flex items-center justify-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{formatCountdown(attempt.durasi_detik || 0)}</span>
                            </div>
                          </td>

                          {/* KKM */}
                          <td className="px-3.5 py-3.5 text-center font-bold text-slate-600">
                            {kkm}
                          </td>

                          {/* SKOR OBJEKTIF */}
                          <td className="px-3.5 py-3.5 text-center font-bold text-slate-700">
                            {attempt.skor_objektif}
                            <span className="text-[10px] text-slate-400 font-normal block">
                              /{attempt.total_skor_objektif_maks || 80}
                            </span>
                          </td>

                          {/* SKOR ESAI */}
                          <td className="px-3.5 py-3.5 text-center font-bold text-indigo-600">
                            {attempt.status_essai === 'tanpa_essai' ? (
                              <span className="text-slate-400 font-normal text-[11px]">-</span>
                            ) : attempt.status_essai === 'menunggu' ? (
                              <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 rounded text-[10px] font-bold">
                                Menunggu
                              </span>
                            ) : (
                              <>
                                {attempt.skor_essai}
                                <span className="text-[10px] text-slate-400 font-normal block">
                                  /{attempt.total_skor_essai_maks || 20}
                                </span>
                              </>
                            )}
                          </td>

                          {/* TOTAL SKOR & PREDIKAT */}
                          <td className="px-3.5 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <span
                                className={`text-base font-black ${
                                  isLulus ? 'text-emerald-600' : 'text-red-600'
                                }`}
                              >
                                {attempt.total_skor}
                              </span>
                              <span
                                className={`px-1.5 py-0.2 rounded font-black text-[10px] border ${predikat.color}`}
                                title={`Predikat: ${predikat.label}`}
                              >
                                {predikat.grade}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 block font-medium">
                              {predikat.label}
                            </span>
                          </td>

                          {/* STATUS KKM */}
                          <td className="px-3.5 py-3.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase ${
                                isLulus
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}
                            >
                              {isLulus ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <XCircle className="w-3 h-3 text-red-600" />
                              )}
                              <span>{isLulus ? 'TUNTAS' : 'REMEDIAL'}</span>
                            </span>
                          </td>

                          {/* AKSI */}
                          <td className="px-3.5 py-3.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedHistoryDetail(attempt)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] rounded-lg transition-colors cursor-pointer border border-blue-200"
                                title="Lihat Evaluasi Butir Soal"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Evaluasi</span>
                              </button>

                              <button
                                onClick={() => setSelectedRecordForPrint({ record: attempt, exam })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition-colors cursor-pointer border border-slate-300"
                                title="Cetak Lembar Hasil Ujian Ini"
                              >
                                <Printer className="w-3 h-3 text-slate-500" />
                                <span>Cetak Hasil</span>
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
        </div>

        {/* MODAL PRATINJAU CETAK DOKUMEN TRANSKRIP (DATA DITAMPILKAN) */}
        {showPrintPreviewModal && (
          <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95">
              
              {/* TOP ACTION BAR */}
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 no-print">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Pratinjau Cetak Transkrip Riwayat Ujian
                    </h3>
                    <p className="text-xs text-slate-500">
                      Mencetak {filteredAttempts.length} data riwayat ujian yang sedang ditampilkan pada tabel.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportPDFTranscript}
                    className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor PDF</span>
                  </button>

                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak Sekarang (Print)</span>
                  </button>

                  <button
                    onClick={() => setShowPrintPreviewModal(false)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* PRINTABLE DOCUMENT CANVAS */}
              <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-slate-100/50">
                <div className="max-w-3xl mx-auto bg-white p-8 sm:p-10 rounded-2xl shadow-sm border border-slate-200 text-slate-800 space-y-6 print:p-0 print:border-none print:shadow-none">
                  
                  {/* KOP SURAT SEKOLAH */}
                  <div className="text-center border-b-2 border-slate-900 pb-4 relative">
                    <div className="text-xs font-bold uppercase tracking-widest text-slate-600">
                      PEMERINTAH DAERAH PROVINSI DINAS PENDIDIKAN
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                      SMA / SMK NEGERI CBT LEARNING CENTER
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Jl. Pendidikan No. 123 • Telp: (021) 7654321 • Website: cbt.sekolah.sch.id • Email: info@sekolah.sch.id
                    </div>
                    <div className="border-b border-slate-900 mt-1"></div>
                  </div>

                  {/* TITLE */}
                  <div className="text-center space-y-1">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 underline uppercase tracking-wide">
                      TRANSKRIP RESMI RIWAYAT HASIL UJIAN SISWA (CBT)
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Data Ditampilkan: {filteredAttempts.length} dari {studentAttempts.length} Ujian | Kategori:{' '}
                      {kategoriFilter !== 'semua' ? kategoriFilter : 'Semua Kategori'} | Status:{' '}
                      {statusFilter.toUpperCase()}
                    </p>
                  </div>

                  {/* BIODATA SISWA & SUMMARY STATS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="space-y-1.5">
                      <div className="flex">
                        <span className="w-28 text-slate-500 font-semibold">Nama Siswa</span>
                        <span className="font-extrabold text-slate-900">: {currentSiswa.nama}</span>
                      </div>
                      <div className="flex">
                        <span className="w-28 text-slate-500 font-semibold">NIS / NIP</span>
                        <span className="font-bold text-slate-800">: {currentSiswa.nis_nip}</span>
                      </div>
                      <div className="flex">
                        <span className="w-28 text-slate-500 font-semibold">Kelas</span>
                        <span className="font-bold text-slate-800">: {currentSiswa.kelas || '-'}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex">
                        <span className="w-32 text-slate-500 font-semibold">Ujian Ditampilkan</span>
                        <span className="font-bold text-slate-800">: {displayedAnalytics.totalExams} Paket Ujian</span>
                      </div>
                      <div className="flex">
                        <span className="w-32 text-slate-500 font-semibold">Rata-rata Nilai</span>
                        <span className="font-bold text-blue-700">
                          : {displayedAnalytics.avgScore} (Ketuntasan: {displayedAnalytics.passRate}%)
                        </span>
                      </div>
                      <div className="flex">
                        <span className="w-32 text-slate-500 font-semibold">Tanggal Cetak</span>
                        <span className="font-bold text-slate-800">
                          : {formatIndoDate(new Date().toISOString())}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* DETAIL TABLE */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border border-slate-300 border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-extrabold text-[10px] uppercase">
                          <th className="border border-slate-300 p-2 text-center w-8">No</th>
                          <th className="border border-slate-300 p-2">Paket Ujian</th>
                          <th className="border border-slate-300 p-2">Kategori Ujian</th>
                          <th className="border border-slate-300 p-2">Mata Pelajaran</th>
                          <th className="border border-slate-300 p-2 text-center">Tanggal</th>
                          <th className="border border-slate-300 p-2 text-center">Perc.</th>
                          <th className="border border-slate-300 p-2 text-center">KKM</th>
                          <th className="border border-slate-300 p-2 text-center">Obj.</th>
                          <th className="border border-slate-300 p-2 text-center">Esai</th>
                          <th className="border border-slate-300 p-2 text-center">Nilai</th>
                          <th className="border border-slate-300 p-2 text-center">Pred.</th>
                          <th className="border border-slate-300 p-2 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAttempts.map((att, index) => {
                          const exam = getExam(att.ujian_id);
                          const kat = getExamCategory(exam);
                          const kkm = att.kkm !== undefined ? att.kkm : exam?.kkm !== undefined ? exam.kkm : 75;
                          const isLulus = att.total_skor >= kkm;
                          const pred = getPredikat(att.total_skor);

                          return (
                            <tr key={att.id} className={index % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                              <td className="border border-slate-300 p-2 text-center font-bold text-slate-600">
                                {index + 1}
                              </td>
                              <td className="border border-slate-300 p-2 font-bold text-slate-900">
                                {exam?.judul || 'Ujian CBT'}
                              </td>
                              <td className="border border-slate-300 p-2 text-slate-700 text-[11px]">
                                {kat.name}
                              </td>
                              <td className="border border-slate-300 p-2 text-slate-700">
                                {exam?.mata_pelajaran || '-'}
                              </td>
                              <td className="border border-slate-300 p-2 text-center text-[10px] whitespace-nowrap">
                                {formatIndoDate(att.waktu_selesai || att.waktu_mulai)}
                              </td>
                              <td className="border border-slate-300 p-2 text-center font-semibold">
                                Ke-{att.percobaan_ke}
                              </td>
                              <td className="border border-slate-300 p-2 text-center text-slate-600">
                                {kkm}
                              </td>
                              <td className="border border-slate-300 p-2 text-center font-semibold">
                                {att.skor_objektif}
                              </td>
                              <td className="border border-slate-300 p-2 text-center font-semibold">
                                {att.status_essai === 'tanpa_essai' ? '-' : att.skor_essai}
                              </td>
                              <td className="border border-slate-300 p-2 text-center font-black text-slate-900">
                                {att.total_skor}
                              </td>
                              <td className="border border-slate-300 p-2 text-center font-black text-slate-800">
                                {pred.grade}
                              </td>
                              <td className="border border-slate-300 p-2 text-center font-black text-[10px]">
                                <span className={isLulus ? 'text-emerald-700' : 'text-red-700'}>
                                  {isLulus ? 'TUNTAS' : 'REMEDIAL'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* SIGNATURE SECTION */}
                  <div className="grid grid-cols-2 gap-8 pt-8 text-xs">
                    <div className="space-y-16 text-center">
                      <div>
                        <p className="text-slate-600">Mengetahui,</p>
                        <p className="font-bold text-slate-900">Wali Kelas / Guru Pengampu</p>
                      </div>
                      <div>
                        <div className="w-44 border-b border-slate-900 mx-auto"></div>
                        <p className="text-[11px] text-slate-500 mt-1">NIP. ........................................</p>
                      </div>
                    </div>

                    <div className="space-y-16 text-center">
                      <div>
                        <p className="text-slate-600">Kota Pelaksanaan, {formatIndoDate(new Date().toISOString())}</p>
                        <p className="font-bold text-slate-900">Kepala Sekolah / Koordinator CBT</p>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">Drs. H. Mulyadi, M.Pd.</p>
                        <div className="w-48 border-b border-slate-900 mx-auto"></div>
                        <p className="text-[11px] text-slate-500 mt-1">NIP. 198501012010011001</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL CETAK HASIL LEMBAR UJIAN PERORANGAN */}
        {selectedRecordForPrint && (
          <CetakHasilSiswaModal
            record={selectedRecordForPrint.record}
            ujian={selectedRecordForPrint.exam}
            onClose={() => setSelectedRecordForPrint(null)}
          />
        )}

        {/* MODAL RINCIAN EVALUASI JAWABAN BUTIR SOAL */}
        {selectedHistoryDetail && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
            <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95">
              {/* Header Detail */}
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Rincian Evaluasi Jawaban: {getExam(selectedHistoryDetail.ujian_id)?.judul}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Peserta: {currentSiswa.nama} ({currentSiswa.nis_nip}) • Skor Akhir: {selectedHistoryDetail.total_skor} Poin
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedHistoryDetail(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Question list body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {detailQuestions.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    Tidak ada rincian butir soal untuk percobaan ini.
                  </div>
                ) : (
                  detailQuestions.map((q) => (
                    <div
                      key={q.nomor_soal}
                      className={`p-4 rounded-2xl border ${
                        q.status === 'benar'
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : q.status === 'salah'
                          ? 'bg-red-50/40 border-red-200'
                          : q.status === 'menunggu'
                          ? 'bg-amber-50/40 border-amber-200'
                          : 'bg-slate-50 border-slate-200'
                      } space-y-2`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-extrabold text-slate-800">
                            {q.nomor_soal}
                          </span>
                          <span className="capitalize text-slate-700">
                            Tipe: {q.tipe_soal.replace('_', ' ')}
                          </span>
                          <span className="text-[11px] text-slate-400 font-normal">
                            (Bobot: {q.bobot_nilai} Poin)
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold ${
                              q.status === 'benar'
                                ? 'bg-emerald-100 text-emerald-800'
                                : q.status === 'salah'
                                ? 'bg-red-100 text-red-800'
                                : q.status === 'menunggu'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {q.status === 'benar'
                              ? `BENAR (+${q.poin_diperoleh})`
                              : q.status === 'salah'
                              ? 'SALAH (0 Poin)'
                              : q.status === 'menunggu'
                              ? 'MENUNGGU KOREKSI'
                              : 'KOSONG (0 Poin)'}
                          </span>
                        </div>
                      </div>

                      {q.teks_soal && (
                        <div className="text-xs text-slate-800 font-medium bg-white/70 p-2.5 rounded-xl border border-slate-100">
                          {q.teks_soal}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">
                            Jawaban Siswa:
                          </span>
                          <span className="font-extrabold text-slate-900">
                            {q.jawaban_siswa_formatted}
                          </span>
                        </div>

                        <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                          <span className="text-[10px] text-emerald-600 font-bold uppercase block">
                            Kunci Jawaban / Standar:
                          </span>
                          <span className="font-extrabold text-emerald-700">
                            {q.kunci_jawaban_formatted}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
                <button
                  onClick={() => setSelectedHistoryDetail(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Tutup Rincian
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

