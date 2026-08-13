import React, { useRef } from 'react';
import { User, KategoriUjian } from '../../types';
import { ExamAttemptAnalysis } from './SiswaReportUjian';
import { formatIndoDate } from '../../lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Printer,
  Download,
  X,
  GraduationCap,
  Award,
  CheckCircle2,
  XCircle,
  Calendar,
  Layers,
  BookOpen,
  TrendingUp,
  Tag,
} from 'lucide-react';

interface CetakRaporSiswaModalProps {
  user: User;
  analyses: ExamAttemptAnalysis[];
  selectedKategoriId: string;
  kategoris: KategoriUjian[];
  onClose: () => void;
}

export const CetakRaporSiswaModal: React.FC<CetakRaporSiswaModalProps> = ({
  user,
  analyses,
  selectedKategoriId,
  kategoris,
  onClose,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  const activeKategori = kategoris.find((k) => k.id === selectedKategoriId);
  const kategoriTitle =
    selectedKategoriId === 'all'
      ? 'Semua Kategori Ujian (Transkrip Lengkap)'
      : `Kategori: ${activeKategori?.nama || selectedKategoriId}`;

  // Filtered analyses for printing
  const dataToPrint =
    selectedKategoriId === 'all'
      ? analyses
      : analyses.filter((a) => a.kategoriId === selectedKategoriId);

  // Statistics
  const totalExams = dataToPrint.length;
  const avgScore =
    totalExams > 0
      ? Math.round(
          (dataToPrint.reduce((acc, curr) => acc + curr.scorePct, 0) / totalExams) * 10
        ) / 10
      : 0;
  const totalPassed = dataToPrint.filter((a) => a.isLulus).length;
  const passRate = totalExams > 0 ? Math.round((totalPassed / totalExams) * 100) : 0;
  const totalBenar = dataToPrint.reduce((acc, curr) => acc + curr.benarCount, 0);
  const totalSalah = dataToPrint.reduce((acc, curr) => acc + curr.salahCount, 0);
  const totalKosong = dataToPrint.reduce((acc, curr) => acc + curr.kosongCount, 0);

  const getPredikat = (score: number) => {
    if (score >= 90) return { label: 'A (Sangat Baik)', color: 'text-emerald-700' };
    if (score >= 80) return { label: 'B (Baik)', color: 'text-blue-700' };
    if (score >= 75) return { label: 'C (Cukup)', color: 'text-amber-700' };
    return { label: 'D (Perlu Bimbingan)', color: 'text-rose-700' };
  };

  const overallPredikat = getPredikat(avgScore);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    // 1. KOP SURAT
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text('PEMERINTAH PROVINSI DINAS PENDIDIKAN', pageWidth / 2, 14, { align: 'center' });
    doc.setFontSize(15);
    doc.text('SMA / SMK NEGERI CBT LEARNING CENTER', pageWidth / 2, 21, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Jl. Pendidikan No. 123 • Telp: (021) 7654321 • Website: cbt.sekolah.sch.id',
      pageWidth / 2,
      26,
      { align: 'center' }
    );

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.8);
    doc.line(14, 29, pageWidth - 14, 29);
    doc.setLineWidth(0.3);
    doc.line(14, 30.5, pageWidth - 14, 30.5);

    // 2. JUDUL DOKUMEN
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('RAPOR & TRANSKRIP EVALUASI HASIL BELAJAR SISWA (CBT)', pageWidth / 2, 38, {
      align: 'center',
    });

    // 3. BIODATA SISWA
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    // Left column
    doc.text('Nama Lengkap', 14, 46);
    doc.text(`:  ${user.nama}`, 45, 46);
    doc.text('NIS / NIP', 14, 52);
    doc.text(`:  ${user.nis_nip}`, 45, 52);
    doc.text('Kelas / Rombel', 14, 58);
    doc.text(`:  ${user.kelas || '-'}`, 45, 58);

    // Right column
    doc.text('Kelompok Kategori', 115, 46);
    doc.text(`:  ${activeKategori?.nama || 'Semua Kategori'}`, 148, 46);
    doc.text('Jumlah Ujian', 115, 52);
    doc.text(`:  ${totalExams} Paket Ujian`, 148, 52);
    doc.text('Tanggal Cetak', 115, 58);
    doc.text(`:  ${formatIndoDate(new Date().toISOString())}`, 148, 58);

    // 4. SUMMARY BOX
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 63, pageWidth - 28, 16, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, 63, pageWidth - 28, 16, 2, 2, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(`Rata-Rata Nilai: ${avgScore}`, 20, 73);
    doc.text(`Tuntas: ${totalPassed}/${totalExams} (${passRate}%)`, 75, 73);
    doc.text(`Predikat: ${overallPredikat.label.split(' ')[0]}`, 130, 73);
    doc.setTextColor(passRate >= 75 ? 16 : 239, passRate >= 75 ? 185 : 68, passRate >= 75 ? 129 : 68);
    doc.text(`Status: ${passRate >= 75 ? 'TUNTAS' : 'PERBAIKAN'}`, pageWidth - 45, 73);

    // 5. TABLE OF EXAMS
    const tableRows = dataToPrint.map((item, index) => [
      (index + 1).toString(),
      formatIndoDate(item.attempt.waktu_selesai || item.attempt.waktu_mulai),
      item.kategoriNama,
      item.subject,
      item.examTitle,
      `Ke-${item.attempt.percobaan_ke}`,
      `${item.benarCount}/${item.salahCount}/${item.kosongCount}`,
      item.kkm.toString(),
      item.scorePct.toString(),
      item.isLulus ? 'TUNTAS' : 'REMEDIAL',
    ]);

    autoTable(doc, {
      startY: 83,
      head: [
        [
          'No',
          'Tanggal',
          'Kategori',
          'Mata Pelajaran',
          'Judul Paket Ujian',
          'Percobaan',
          'B/S/K',
          'KKM',
          'Nilai',
          'Status',
        ],
      ],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'center',
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 2,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { cellWidth: 20 },
        2: { cellWidth: 20 },
        3: { cellWidth: 24 },
        4: { cellWidth: 42 },
        5: { halign: 'center', cellWidth: 14 },
        6: { halign: 'center', cellWidth: 14 },
        7: { halign: 'center', cellWidth: 10 },
        8: { halign: 'center', fontStyle: 'bold', cellWidth: 12 },
        9: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
      },
      didParseCell: (hookData) => {
        if (hookData.section === 'body' && hookData.column.index === 9) {
          const text = hookData.cell.raw;
          if (text === 'TUNTAS') {
            hookData.cell.styles.textColor = [16, 185, 129];
          } else {
            hookData.cell.styles.textColor = [239, 68, 68];
          }
        }
      },
    });

    // 6. SIGNATURE FOOTER
    const finalY = (doc as any).lastAutoTable?.finalY || 180;
    const signY = finalY + 15 > 250 ? 250 : finalY + 15;

    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'normal');

    // Left signature: Orang Tua / Wali
    doc.text('Mengetahui,', 20, signY);
    doc.text('Orang Tua / Wali Siswa', 20, signY + 5);
    doc.text('_______________________', 20, signY + 25);

    // Center signature: Siswa
    doc.text('Siswa Yang Bersangkutan,', pageWidth / 2, signY + 5, { align: 'center' });
    doc.text(`( ${user.nama} )`, pageWidth / 2, signY + 25, { align: 'center' });
    doc.text(`NIS: ${user.nis_nip}`, pageWidth / 2, signY + 29, { align: 'center' });

    // Right signature: Wali Kelas / Guru
    doc.text(
      `Jakarta, ${formatIndoDate(new Date().toISOString())}`,
      pageWidth - 20,
      signY,
      { align: 'right' }
    );
    doc.text('Kepala Lab CBT / Wali Kelas,', pageWidth - 20, signY + 5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text('Drs. H. Mulyadi, M.Pd.', pageWidth - 20, signY + 25, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text('NIP. 19780512 200312 1 004', pageWidth - 20, signY + 29, { align: 'right' });

    // Save
    doc.save(`Rapor_CBT_${user.nama.replace(/\s+/g, '_')}_${user.nis_nip}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] animate-in fade-in zoom-in-95 duration-150">
        {/* MODAL CONTROL HEADER BAR (HIDDEN IN PRINT) */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                Cetak Rapor & Laporan Hasil Ujian Siswa
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Pratinjau resmi transkrip evaluasi CBT siap dicetak (A4) atau diunduh sebagai PDF.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
              title="Download Dokumen PDF Resmi"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-500/20"
              title="Cetak Langsung via Printer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Sekarang</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Tutup Pratinjau"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE DOCUMENT AREA */}
        <div
          className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100/60"
          ref={printAreaRef}
          id="printable-report"
        >
          <div className="max-w-[210mm] mx-auto bg-white p-6 sm:p-10 shadow-lg sm:rounded-2xl border border-slate-200 print:shadow-none print:border-none print:p-0">
            {/* 1. KOP SURAT RESMI */}
            <div className="border-b-2 border-slate-900 pb-3 mb-6 flex items-center justify-between gap-4 text-center">
              <div className="w-16 h-16 rounded-xl bg-blue-700 text-white flex items-center justify-center font-black text-xl shrink-0 print:border print:border-slate-800">
                <GraduationCap className="w-9 h-9" />
              </div>

              <div className="flex-1">
                <h4 className="font-extrabold text-xs sm:text-sm text-slate-800 uppercase tracking-widest leading-tight">
                  PEMERINTAH PROVINSI DINAS PENDIDIKAN
                </h4>
                <h2 className="font-black text-base sm:text-xl text-slate-900 tracking-tight leading-tight mt-0.5">
                  SMA / SMK NEGERI CBT LEARNING CENTER
                </h2>
                <p className="text-[10px] sm:text-xs text-slate-500 mt-1 font-medium leading-tight">
                  Jl. Pendidikan Raya No. 123 • Telp: (021) 7654321 • Email: cbt@sekolah.sch.id • Website: cbt.sekolah.sch.id
                </p>
              </div>

              <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex flex-col items-center justify-center font-bold text-[9px] shrink-0">
                <Award className="w-6 h-6 text-blue-600 mb-0.5" />
                <span>AKREDITASI A</span>
              </div>
            </div>

            {/* 2. JUDUL DOKUMEN */}
            <div className="text-center mb-6">
              <h3 className="text-base sm:text-lg font-black text-slate-900 underline uppercase tracking-wide">
                RAPOR & TRANSKRIP EVALUASI HASIL BELAJAR SISWA (CBT)
              </h3>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                {kategoriTitle}
              </p>
            </div>

            {/* 3. BIODATA SISWA & SUMMARY METRICS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-xs bg-slate-50/80 p-4 rounded-xl border border-slate-200">
              <div className="space-y-1.5">
                <div className="grid grid-cols-3">
                  <span className="text-slate-500 font-medium">Nama Lengkap</span>
                  <span className="col-span-2 font-bold text-slate-900">: {user.nama}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500 font-medium">Nomor Induk (NIS)</span>
                  <span className="col-span-2 font-mono font-bold text-slate-900">: {user.nis_nip}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500 font-medium">Kelas / Rombel</span>
                  <span className="col-span-2 font-bold text-slate-900">: {user.kelas || 'XII IPA'}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="grid grid-cols-3">
                  <span className="text-slate-500 font-medium">Kategori Rapor</span>
                  <span className="col-span-2 font-bold text-slate-900">
                    : {activeKategori?.nama || 'Semua Kategori Ujian'}
                  </span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500 font-medium">Jumlah Ujian</span>
                  <span className="col-span-2 font-bold text-slate-900">
                    : {totalExams} Paket Ujian Diselesaikan
                  </span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500 font-medium">Tanggal Cetak</span>
                  <span className="col-span-2 font-bold text-slate-900">
                    : {formatIndoDate(new Date().toISOString())}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. METRIC HIGHLIGHTS CARDS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Rata-Rata Nilai</span>
                <span className="text-xl font-black text-blue-600 mt-0.5 block">{avgScore}</span>
                <span className="text-[9px] text-slate-400">Skala 0 - 100</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Ketuntasan (KKM 75)</span>
                <span className={`text-xl font-black mt-0.5 block ${passRate >= 75 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {passRate}%
                </span>
                <span className="text-[9px] text-slate-400">({totalPassed}/{totalExams} Tuntas)</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Predikat Mutu</span>
                <span className={`text-lg font-black mt-0.5 block ${overallPredikat.color}`}>
                  {overallPredikat.label.split(' ')[0]}
                </span>
                <span className="text-[9px] text-slate-400">{overallPredikat.label.replace(/^.\s*/, '')}</span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Jawaban</span>
                <div className="flex items-center justify-center gap-1.5 text-xs font-black mt-1">
                  <span className="text-emerald-600">{totalBenar} B</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-rose-600">{totalSalah} S</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-amber-500">{totalKosong} K</span>
                </div>
                <span className="text-[9px] text-slate-400">Benar / Salah / Kosong</span>
              </div>
            </div>

            {/* 5. TABEL DAFTAR HASIL UJIAN */}
            <div className="mb-8 overflow-hidden rounded-xl border border-slate-300">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white font-extrabold text-[11px]">
                    <th className="p-2.5 text-center border border-slate-700 w-8">No</th>
                    <th className="p-2.5 border border-slate-700">Tanggal</th>
                    <th className="p-2.5 border border-slate-700">Kategori</th>
                    <th className="p-2.5 border border-slate-700">Mata Pelajaran & Judul Ujian</th>
                    <th className="p-2.5 text-center border border-slate-700 w-16">Ke-</th>
                    <th className="p-2.5 text-center border border-slate-700 w-20">B / S / K</th>
                    <th className="p-2.5 text-center border border-slate-700 w-12">KKM</th>
                    <th className="p-2.5 text-center border border-slate-700 w-14">Nilai</th>
                    <th className="p-2.5 text-center border border-slate-700 w-24">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {dataToPrint.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-400 italic">
                        Belum ada riwayat ujian yang diselesaikan pada kategori ini.
                      </td>
                    </tr>
                  ) : (
                    dataToPrint.map((item, idx) => {
                      return (
                        <tr key={item.attempt.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                          <td className="p-2 text-center border border-slate-200 font-bold text-slate-600">
                            {idx + 1}
                          </td>
                          <td className="p-2 border border-slate-200 text-[11px] text-slate-700 whitespace-nowrap">
                            {formatIndoDate(item.attempt.waktu_selesai || item.attempt.waktu_mulai)}
                          </td>
                          <td className="p-2 border border-slate-200 text-[11px] font-bold text-slate-800">
                            {item.kategoriNama}
                          </td>
                          <td className="p-2 border border-slate-200">
                            <div className="font-extrabold text-slate-900 text-xs">{item.examTitle}</div>
                            <div className="text-[10px] text-blue-600 font-semibold">{item.subject}</div>
                          </td>
                          <td className="p-2 text-center border border-slate-200 text-[11px] text-slate-600 font-bold">
                            Ke-{item.attempt.percobaan_ke}
                          </td>
                          <td className="p-2 text-center border border-slate-200 text-[10px] font-mono">
                            <span className="text-emerald-600 font-bold">{item.benarCount}</span> /{' '}
                            <span className="text-rose-600 font-bold">{item.salahCount}</span> /{' '}
                            <span className="text-amber-600 font-bold">{item.kosongCount}</span>
                          </td>
                          <td className="p-2 text-center border border-slate-200 text-xs text-slate-500 font-semibold">
                            {item.kkm}
                          </td>
                          <td className="p-2 text-center border border-slate-200 font-black text-sm text-slate-900">
                            {item.scorePct}
                          </td>
                          <td className="p-2 text-center border border-slate-200">
                            {item.isLulus ? (
                              <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-black text-[10px]">
                                TUNTAS
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 bg-rose-100 text-rose-800 rounded font-black text-[10px]">
                                REMEDIAL
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* 6. KOLOM TANDA TANGAN */}
            <div className="grid grid-cols-3 gap-4 text-xs pt-4 border-t border-slate-200 text-center">
              <div>
                <p className="text-slate-500 font-medium">Mengetahui,</p>
                <p className="font-bold text-slate-800 mt-0.5">Orang Tua / Wali Siswa</p>
                <div className="h-16 flex items-end justify-center">
                  <p className="border-b border-slate-400 w-36 pb-0.5 text-[10px] text-slate-400">
                    ( ..................................... )
                  </p>
                </div>
              </div>

              <div>
                <p className="text-slate-500 font-medium">Siswa Yang Bersangkutan,</p>
                <p className="font-bold text-slate-800 mt-0.5">{user.nama}</p>
                <div className="h-16 flex flex-col justify-end items-center">
                  <p className="font-bold text-slate-900">( {user.nama} )</p>
                  <p className="text-[10px] text-slate-500 font-mono">NIS: {user.nis_nip}</p>
                </div>
              </div>

              <div>
                <p className="text-slate-500 font-medium">
                  Jakarta, {formatIndoDate(new Date().toISOString())}
                </p>
                <p className="font-bold text-slate-800 mt-0.5">Kepala Lab CBT / Penguji</p>
                <div className="h-16 flex flex-col justify-end items-center">
                  <p className="font-bold text-slate-900 underline">Drs. H. Mulyadi, M.Pd.</p>
                  <p className="text-[10px] text-slate-500">NIP. 19780512 200312 1 004</p>
                </div>
              </div>
            </div>

            {/* Footer Disclaimer */}
            <div className="mt-8 pt-3 border-t border-dashed border-slate-200 text-[10px] text-slate-400 text-center">
              Dokumen ini diterbitkan secara otomatis oleh Sistem Evaluasi CBT dan diakui secara sah untuk keperluan akademik sekolah.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
