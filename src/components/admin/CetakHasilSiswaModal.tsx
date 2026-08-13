import React, { useMemo } from 'react';
import { RiwayatPercobaan, Ujian, Soal, TipeSoal, JawabanItem } from '../../types';
import { formatIndoDate, formatCountdown } from '../../lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Printer,
  Download,
  X,
  FileText,
  CheckCircle2,
  XCircle,
  GraduationCap,
  Clock,
  Award,
  Calendar,
} from 'lucide-react';

interface CetakHasilSiswaModalProps {
  record: RiwayatPercobaan;
  ujian?: Ujian;
  onClose: () => void;
}

export const CetakHasilSiswaModal: React.FC<CetakHasilSiswaModalProps> = ({
  record,
  ujian,
  onClose,
}) => {
  const kkm = record.kkm !== undefined ? record.kkm : ujian?.kkm !== undefined ? ujian.kkm : 75;
  const isLulus = record.total_skor >= kkm;

  // Compute question analysis
  const questionsAnalysis = useMemo(() => {
    const listSoal: Soal[] = ujian?.list_soal || [];
    const questionNumbers = new Set<number>();
    listSoal.forEach((q) => questionNumbers.add(q.nomor_soal));
    Object.keys(record.jawaban || {}).forEach((n) => questionNumbers.add(Number(n)));

    const sortedNums = Array.from(questionNumbers).sort((a, b) => a - b);

    return sortedNums.map((num) => {
      const q = listSoal.find((item) => item.nomor_soal === num);
      const studentAnsItem = record.jawaban[num] as JawabanItem | undefined;
      const rawStudent = studentAnsItem?.jawaban;
      const rawKey = q?.kunci_jawaban;
      const tipe = q?.tipe_soal || studentAnsItem?.tipe_soal || 'pg_standard';
      const bobot = q?.bobot_nilai || 10;

      let status: 'benar' | 'salah' | 'kosong' | 'menunggu' = 'kosong';
      let poin = 0;
      let formattedStudent = '-';
      let formattedKey = '-';

      if (rawStudent !== undefined && rawStudent !== null && rawStudent !== '') {
        if (Array.isArray(rawStudent)) formattedStudent = rawStudent.join(', ');
        else if (typeof rawStudent === 'object') formattedStudent = Object.entries(rawStudent).map(([k, v]) => `${k}:${v}`).join('; ');
        else formattedStudent = String(rawStudent);
      }

      if (rawKey !== undefined && rawKey !== null) {
        if (Array.isArray(rawKey)) formattedKey = rawKey.join(', ');
        else if (typeof rawKey === 'object') formattedKey = Object.entries(rawKey).map(([k, v]) => `${k}:${v}`).join('; ');
        else formattedKey = String(rawKey);
      } else if (tipe === 'essai') {
        formattedKey = 'Koreksi Guru';
      }

      if (!rawStudent || (Array.isArray(rawStudent) && rawStudent.length === 0) || (typeof rawStudent === 'string' && rawStudent.trim() === '')) {
        status = 'kosong';
        poin = 0;
      } else if (tipe === 'pg_standard') {
        if (typeof rawStudent === 'string' && typeof rawKey === 'string' && rawStudent.trim().toUpperCase() === rawKey.trim().toUpperCase()) {
          status = 'benar';
          poin = bobot;
        } else {
          status = 'salah';
          poin = 0;
        }
      } else if (tipe === 'benar_salah') {
        if (String(rawStudent).toLowerCase() === String(rawKey).toLowerCase()) {
          status = 'benar';
          poin = bobot;
        } else {
          status = 'salah';
          poin = 0;
        }
      } else if (tipe === 'mc_kompleks') {
        const sArr = (Array.isArray(rawStudent) ? rawStudent : [String(rawStudent)]).map((s) => s.trim().toUpperCase()).sort();
        const kArr = (Array.isArray(rawKey) ? rawKey : [String(rawKey)]).map((s) => s.trim().toUpperCase()).sort();
        if (JSON.stringify(sArr) === JSON.stringify(kArr)) {
          status = 'benar';
          poin = bobot;
        } else {
          status = 'salah';
          poin = 0;
        }
      } else if (tipe === 'essai') {
        const catat = record.catat_essai?.[num];
        if (catat !== undefined) {
          poin = catat.poin;
          status = poin > 0 ? 'benar' : 'salah';
        } else {
          status = 'menunggu';
          poin = 0;
        }
      }

      return {
        nomor: num,
        tipe: tipe.replace('_', ' '),
        jawabanSiswa: formattedStudent,
        kunciJawaban: formattedKey,
        status: status.toUpperCase(),
        poin,
      };
    });
  }, [record, ujian]);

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
    doc.text('Jl. Pendidikan No. 123 • Telp: (021) 7654321 • Website: cbt.sekolah.sch.id', pageWidth / 2, 26, { align: 'center' });

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.8);
    doc.line(14, 29, pageWidth - 14, 29);
    doc.setLineWidth(0.3);
    doc.line(14, 30.5, pageWidth - 14, 30.5);

    // 2. JUDUL DOKUMEN
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('LEMBAR HASIL EVALUASI UJIAN SISWA (CBT)', pageWidth / 2, 38, { align: 'center' });

    // 3. BIODATA SISWA & UJIAN
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    // Left
    doc.text('Nama Lengkap', 14, 46);
    doc.text(`:  ${record.siswa_nama}`, 45, 46);
    doc.text('NIS / NIP', 14, 52);
    doc.text(`:  ${record.siswa_nis}`, 45, 52);
    doc.text('Kelas', 14, 58);
    doc.text(`:  ${record.siswa_kelas}`, 45, 58);

    // Right
    doc.text('Paket Ujian', 115, 46);
    doc.text(`:  ${ujian?.judul || 'Ujian CBT'}`, 145, 46);
    doc.text('Mata Pelajaran', 115, 52);
    doc.text(`:  ${ujian?.mata_pelajaran || '-'}`, 145, 52);
    doc.text('Waktu Selesai', 115, 58);
    doc.text(`:  ${formatIndoDate(record.waktu_selesai || record.waktu_mulai)}`, 145, 58);

    // 4. SCORE SUMMARY BOX IN PDF
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 63, pageWidth - 28, 16, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, 63, pageWidth - 28, 16, 2, 2, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(`Skor Objektif: ${record.skor_objektif}`, 20, 73);
    doc.text(`Skor Esai: ${record.status_essai === 'tanpa_essai' ? '-' : record.skor_essai}`, 65, 73);
    doc.text(`Total Nilai: ${record.total_skor}`, 110, 73);
    doc.text(`KKM: ${kkm}`, 145, 73);

    doc.setTextColor(isLulus ? 16 : 239, isLulus ? 185 : 68, isLulus ? 129 : 68);
    doc.text(`Status: ${isLulus ? 'LULUS' : 'REMEDIAL'}`, pageWidth - 45, 73);

    // 5. QUESTION ANALYSIS TABLE
    const tableRows = questionsAnalysis.map((q) => [
      q.nomor.toString(),
      q.tipe,
      q.jawabanSiswa,
      q.kunciJawaban,
      q.status,
      q.poin.toString(),
    ]);

    autoTable(doc, {
      startY: 83,
      head: [['No', 'Tipe Soal', 'Jawaban Siswa', 'Kunci / Standar Jawaban', 'Status', 'Poin']],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8.5,
        halign: 'center',
      },
      styles: {
        fontSize: 8,
        cellPadding: 2,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { cellWidth: 28 },
        2: { cellWidth: 55 },
        3: { cellWidth: 55 },
        4: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
        5: { halign: 'center', fontStyle: 'bold', cellWidth: 12 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          if (data.cell.raw === 'BENAR') data.cell.styles.textColor = [16, 185, 129];
          else if (data.cell.raw === 'SALAH') data.cell.styles.textColor = [239, 68, 68];
          else data.cell.styles.textColor = [100, 116, 139];
        }
      },
    });

    // 6. SIGNATURES
    const finalY = ((doc as any).lastAutoTable.finalY || 180) + 12;
    const signY = finalY > 240 ? 245 : finalY;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);

    doc.text('Mengetahui / Mengesahkan,', 25, signY);
    doc.text('Guru Pengampu / Proktor CBT', 25, signY + 5);
    doc.line(25, signY + 24, 75, signY + 24);
    doc.text('NIP. ........................................', 25, signY + 28);

    doc.text(`Kota Pelaksanaan, ${formatIndoDate(new Date().toISOString())}`, pageWidth - 75, signY);
    doc.text('Orang Tua / Wali Siswa', pageWidth - 75, signY + 5);
    doc.line(pageWidth - 75, signY + 24, pageWidth - 25, signY + 24);
    doc.text('( ........................................ )', pageWidth - 75, signY + 28);

    doc.save(`Hasil_Ujian_${record.siswa_nis}_${record.siswa_nama.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95">
        
        {/* TOP BAR / ACTIONS */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Lembar Hasil Ujian Siswa (Individual Report)
              </h3>
              <p className="text-xs text-slate-500">
                Cetak raport hasil pengerjaan CBT perorangan untuk siswa atau arsip sekolah.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor PDF</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Sekarang</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE DOCUMENT AREA */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-slate-100/50" id="printable-student-exam">
          <div className="max-w-3xl mx-auto bg-white p-8 sm:p-10 rounded-2xl shadow-xs border border-slate-200 text-slate-900 font-sans space-y-6">
            
            {/* KOP SURAT */}
            <div className="border-b-4 border-double border-slate-800 pb-4 text-center space-y-1">
              <h3 className="text-xs font-extrabold tracking-wider uppercase text-slate-600">
                PEMERINTAH PROVINSI DINAS PENDIDIKAN & KEBUDAYAAN
              </h3>
              <h2 className="text-lg font-black uppercase text-slate-900">
                SMA / SMK NEGERI CBT LEARNING CENTER
              </h2>
              <p className="text-[11px] text-slate-500">
                Jl. Pendidikan No. 123 • Telp: (021) 7654321 • Website: cbt.sekolah.sch.id
              </p>
            </div>

            {/* JUDUL */}
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-black text-slate-900 uppercase underline decoration-2 underline-offset-4">
                LEMBAR LAPORAN HASIL EVALUASI UJIAN SISWA (CBT)
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Tahun Ajaran 2025/2026
              </p>
            </div>

            {/* BIODATA */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-28 text-slate-500 font-semibold">Nama Siswa</span>
                  <span className="font-bold text-slate-900">: {record.siswa_nama}</span>
                </div>
                <div className="flex">
                  <span className="w-28 text-slate-500 font-semibold">NIS / NIP</span>
                  <span className="font-mono font-bold text-slate-900">: {record.siswa_nis}</span>
                </div>
                <div className="flex">
                  <span className="w-28 text-slate-500 font-semibold">Kelas</span>
                  <span className="font-bold text-slate-900">: {record.siswa_kelas}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-28 text-slate-500 font-semibold">Paket Ujian</span>
                  <span className="font-bold text-slate-900">: {ujian?.judul || 'Ujian CBT'}</span>
                </div>
                <div className="flex">
                  <span className="w-28 text-slate-500 font-semibold">Mata Pelajaran</span>
                  <span className="font-bold text-slate-900">: {ujian?.mata_pelajaran || '-'}</span>
                </div>
                <div className="flex">
                  <span className="w-28 text-slate-500 font-semibold">Waktu Ujian</span>
                  <span className="font-bold text-slate-900">: {formatIndoDate(record.waktu_selesai || record.waktu_mulai)}</span>
                </div>
              </div>
            </div>

            {/* SCORE SUMMARY BANNER */}
            <div className="grid grid-cols-4 gap-2 text-center p-3 bg-blue-50/50 border border-blue-200 rounded-xl text-xs">
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">SKOR OBJEKTIF</span>
                <span className="text-base font-black text-slate-900">{record.skor_objektif}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">SKOR ESAI</span>
                <span className="text-base font-black text-indigo-700">
                  {record.status_essai === 'tanpa_essai' ? '-' : record.skor_essai}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">TOTAL SKOR (KKM: {kkm})</span>
                <span className="text-base font-black text-blue-600">{record.total_skor}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">STATUS KELULUSAN</span>
                <span
                  className={`text-sm font-black inline-block px-2 py-0.5 rounded-md ${
                    isLulus ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                  }`}
                >
                  {isLulus ? 'LULUS' : 'REMEDIAL'}
                </span>
              </div>
            </div>

            {/* QUESTION ANALYSIS TABLE */}
            <div className="space-y-2">
              <h4 className="text-xs font-black text-slate-900 uppercase">
                Rincian Evaluasi Butir Soal:
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-300">
                  <thead className="bg-slate-800 text-white font-bold text-[11px]">
                    <tr>
                      <th className="p-2 text-center border border-slate-700 w-8">No</th>
                      <th className="p-2 border border-slate-700">Tipe Soal</th>
                      <th className="p-2 border border-slate-700">Jawaban Siswa</th>
                      <th className="p-2 border border-slate-700">Kunci Jawaban</th>
                      <th className="p-2 border border-slate-700 text-center">Status</th>
                      <th className="p-2 border border-slate-700 text-center w-12">Poin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {questionsAnalysis.map((q) => (
                      <tr key={q.nomor}>
                        <td className="p-2 text-center border border-slate-200 font-bold text-slate-700">
                          {q.nomor}
                        </td>
                        <td className="p-2 border border-slate-200 capitalize text-slate-600">
                          {q.tipe}
                        </td>
                        <td className="p-2 border border-slate-200 font-bold text-slate-900">
                          {q.jawabanSiswa}
                        </td>
                        <td className="p-2 border border-slate-200 font-bold text-emerald-700">
                          {q.kunciJawaban}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-extrabold">
                          <span
                            className={
                              q.status === 'BENAR'
                                ? 'text-emerald-700'
                                : q.status === 'SALAH'
                                ? 'text-red-700'
                                : 'text-slate-500'
                            }
                          >
                            {q.status}
                          </span>
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-bold text-slate-900">
                          {q.poin}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TANDA TANGAN */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-xs font-medium page-break-inside-avoid">
              <div className="text-center space-y-16">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-bold text-slate-800">Guru Pengampu / Proktor</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 underline underline-offset-2">
                    .........................................................
                  </p>
                  <p className="text-slate-500">NIP. .................................................</p>
                </div>
              </div>

              <div className="text-center space-y-16">
                <div>
                  <p>Kota Pelaksanaan, {formatIndoDate(new Date().toISOString())}</p>
                  <p className="font-bold text-slate-800">Orang Tua / Wali Siswa</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 underline underline-offset-2">
                    ( ......................................................... )
                  </p>
                  <p className="text-slate-500">Tanda Tangan & Nama Terang</p>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
