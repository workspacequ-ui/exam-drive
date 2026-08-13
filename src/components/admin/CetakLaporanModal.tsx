import React, { useRef } from 'react';
import { RiwayatPercobaan, Ujian } from '../../types';
import { formatIndoDate, formatCountdown } from '../../lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Printer,
  Download,
  X,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  Layers,
  Award,
  Users,
} from 'lucide-react';

interface CetakLaporanModalProps {
  data: RiwayatPercobaan[];
  ujians: Ujian[];
  selectedUjianId: string;
  currentKkm: number;
  onClose: () => void;
}

export const CetakLaporanModal: React.FC<CetakLaporanModalProps> = ({
  data,
  ujians,
  selectedUjianId,
  currentKkm,
  onClose,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  const selectedExam = ujians.find((u) => u.id === selectedUjianId);
  const examTitle = selectedExam ? selectedExam.judul : 'Semua Paket Ujian';
  const mapel = selectedExam?.mata_pelajaran || 'Lintas Mata Pelajaran';
  const targetKelas = selectedExam?.kelas_target || 'Semua Kelas';

  // Statistics calculation
  const totalPeserta = data.length;
  const lulusCount = data.filter((r) => {
    const kkm = r.kkm !== undefined ? r.kkm : selectedExam?.kkm !== undefined ? selectedExam.kkm : currentKkm;
    return r.total_skor >= kkm;
  }).length;
  const remedialCount = totalPeserta - lulusCount;
  const passRate = totalPeserta > 0 ? Math.round((lulusCount / totalPeserta) * 100) : 0;
  const avgScore =
    totalPeserta > 0
      ? Math.round((data.reduce((sum, r) => sum + r.total_skor, 0) / totalPeserta) * 10) / 10
      : 0;
  const highestScore = totalPeserta > 0 ? Math.max(...data.map((r) => r.total_skor)) : 0;
  const lowestScore = totalPeserta > 0 ? Math.min(...data.map((r) => r.total_skor)) : 0;

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = () => {
    const doc = new jsPDF('l', 'mm', 'a4'); // Landscape for rich columns
    const pageWidth = doc.internal.pageSize.getWidth();

    // 1. KOP SURAT
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text('PEMERINTAH PROVINSI DINAS PENDIDIKAN & KEBUDAYAAN', pageWidth / 2, 12, { align: 'center' });
    doc.setFontSize(15);
    doc.text('SMA / SMK NEGERI CBT LEARNING CENTER', pageWidth / 2, 18, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Jl. Pendidikan No. 123 • Telp: (021) 7654321 • Website: cbt.sekolah.sch.id', pageWidth / 2, 23, { align: 'center' });

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.8);
    doc.line(14, 25.5, pageWidth - 14, 25.5);
    doc.setLineWidth(0.3);
    doc.line(14, 27, pageWidth - 14, 27);

    // 2. JUDUL DOKUMEN
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('REKAPITULASI LAPORAN HASIL UJIAN BERBASIS KOMPUTER (CBT)', pageWidth / 2, 34, { align: 'center' });

    // 3. METADATA & SUMMARY TABLE
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);

    // Left info
    doc.text('Paket Ujian', 14, 41);
    doc.text(`:  ${examTitle}`, 40, 41);
    doc.text('Mata Pelajaran', 14, 46);
    doc.text(`:  ${mapel}`, 40, 46);
    doc.text('Sasaran Kelas', 14, 51);
    doc.text(`:  ${targetKelas}`, 40, 51);

    // Right info
    doc.text('Standar KKM', pageWidth - 100, 41);
    doc.text(`:  ${selectedExam?.kkm || currentKkm} Poin`, pageWidth - 65, 41);
    doc.text('Rata-rata Skor', pageWidth - 100, 46);
    doc.text(`:  ${avgScore} (Ketuntasan: ${passRate}%)`, pageWidth - 65, 46);
    doc.text('Tanggal Cetak', pageWidth - 100, 51);
    doc.text(`:  ${formatIndoDate(new Date().toISOString())}`, pageWidth - 65, 51);

    // 4. DATA TABLE
    const tableData = data.map((r, idx) => {
      const exam = ujians.find((u) => u.id === r.ujian_id);
      const kkm = r.kkm !== undefined ? r.kkm : exam?.kkm !== undefined ? exam.kkm : currentKkm;
      const isLulus = r.total_skor >= kkm;

      return [
        (idx + 1).toString(),
        r.siswa_nis,
        r.siswa_nama,
        r.siswa_kelas,
        exam?.judul || 'Ujian',
        `Ke-${r.percobaan_ke}`,
        formatCountdown(r.durasi_detik || 0),
        r.skor_objektif.toString(),
        r.status_essai === 'tanpa_essai' ? '-' : r.skor_essai.toString(),
        r.total_skor.toString(),
        kkm.toString(),
        isLulus ? 'LULUS' : 'REMEDIAL',
      ];
    });

    autoTable(doc, {
      startY: 56,
      head: [
        [
          'No',
          'NIS',
          'Nama Siswa',
          'Kelas',
          'Paket Ujian',
          'Perc.',
          'Durasi',
          'Obj.',
          'Esai',
          'Total',
          'KKM',
          'Status',
        ],
      ],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 41, 59], // Slate 800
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
        0: { halign: 'center', cellWidth: 8 },
        1: { halign: 'center', cellWidth: 18 },
        2: { cellWidth: 48 },
        3: { halign: 'center', cellWidth: 20 },
        4: { cellWidth: 50 },
        5: { halign: 'center', cellWidth: 12 },
        6: { halign: 'center', cellWidth: 16 },
        7: { halign: 'center', cellWidth: 12 },
        8: { halign: 'center', cellWidth: 12 },
        9: { halign: 'center', fontStyle: 'bold', cellWidth: 14 },
        10: { halign: 'center', cellWidth: 12 },
        11: { halign: 'center', fontStyle: 'bold', cellWidth: 20 },
      },
      didParseCell: (hookData) => {
        if (hookData.section === 'body' && hookData.column.index === 11) {
          if (hookData.cell.raw === 'LULUS') {
            hookData.cell.styles.textColor = [16, 185, 129];
          } else {
            hookData.cell.styles.textColor = [239, 68, 68];
          }
        }
      },
    });

    // 5. TANDA TANGAN
    const finalY = ((doc as any).lastAutoTable.finalY || 140) + 10;
    const signY = finalY > 165 ? 170 : finalY;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);

    // Left Signature
    doc.text('Mengetahui,', 25, signY);
    doc.text('Guru Pengampu / Proktor CBT', 25, signY + 4);
    doc.line(25, signY + 22, 80, signY + 22);
    doc.text('NIP. .................................................', 25, signY + 26);

    // Right Signature
    doc.text(`Kota Pelaksanaan, ${formatIndoDate(new Date().toISOString())}`, pageWidth - 80, signY);
    doc.text('Kepala Sekolah / Koordinator Kurikulum', pageWidth - 80, signY + 4);
    doc.line(pageWidth - 80, signY + 22, pageWidth - 25, signY + 22);
    doc.text('Drs. H. Mulyadi, M.Pd.', pageWidth - 80, signY + 26);
    doc.text('NIP. 198501012010011001', pageWidth - 80, signY + 30);

    doc.save(`Rekap_Hasil_Ujian_${examTitle.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95">
        
        {/* TOP BAR / ACTIONS */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Pratinjau Cetak Rekapitulasi Hasil Ujian
              </h3>
              <p className="text-xs text-slate-500">
                Dokumen formal siap cetak langsung atau diunduh sebagai berkas PDF resmi.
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
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-slate-100/50" ref={printAreaRef} id="printable-report">
          <div className="max-w-4xl mx-auto bg-white p-8 sm:p-10 rounded-2xl shadow-xs border border-slate-200 text-slate-900 font-sans space-y-6">
            
            {/* KOP SURAT FORMAL */}
            <div className="border-b-4 border-double border-slate-800 pb-4 text-center space-y-1">
              <h3 className="text-sm font-extrabold tracking-wider uppercase text-slate-700">
                PEMERINTAH PROVINSI DINAS PENDIDIKAN & KEBUDAYAAN
              </h3>
              <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight">
                SMA / SMK NEGERI CBT LEARNING CENTER
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Jl. Pendidikan No. 123 • Telp: (021) 7654321 • Website: https://cbt.sekolah.sch.id
              </p>
            </div>

            {/* JUDUL DOKUMEN */}
            <div className="text-center space-y-1 pt-1">
              <h3 className="text-base font-black text-slate-900 uppercase underline decoration-2 underline-offset-4">
                REKAPITULASI HASIL UJIAN BERBASIS KOMPUTER (CBT)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Tahun Ajaran 2025/2026 Semester Genap
              </p>
            </div>

            {/* METADATA SUMMARY & STATS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-500">Paket Ujian</span>
                  <span className="font-bold text-slate-900">: {examTitle}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-500">Mata Pelajaran</span>
                  <span className="font-bold text-slate-900">: {mapel}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-500">Sasaran Kelas</span>
                  <span className="font-bold text-slate-900">: {targetKelas}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-500">Standar KKM</span>
                  <span className="font-bold text-blue-600">: {selectedExam?.kkm || currentKkm} Poin</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-500">Total Peserta</span>
                  <span className="font-bold text-slate-900">: {totalPeserta} Siswa</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-500">Rerata (Ketuntasan)</span>
                  <span className="font-bold text-slate-900">: {avgScore} ({passRate}% Lulus)</span>
                </div>
              </div>
            </div>

            {/* TABEL DATA HASIL */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-300">
                <thead className="bg-slate-800 text-white font-bold text-[11px]">
                  <tr>
                    <th className="p-2 text-center border border-slate-700 w-8">No</th>
                    <th className="p-2 border border-slate-700">NIS</th>
                    <th className="p-2 border border-slate-700">Nama Siswa</th>
                    <th className="p-2 border border-slate-700 text-center">Kelas</th>
                    <th className="p-2 border border-slate-700 text-center">Perc.</th>
                    <th className="p-2 border border-slate-700 text-center">Durasi</th>
                    <th className="p-2 border border-slate-700 text-center">Obj.</th>
                    <th className="p-2 border border-slate-700 text-center">Esai</th>
                    <th className="p-2 border border-slate-700 text-center">Total</th>
                    <th className="p-2 border border-slate-700 text-center">KKM</th>
                    <th className="p-2 border border-slate-700 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.map((item, idx) => {
                    const exam = ujians.find((u) => u.id === item.ujian_id);
                    const kkm = item.kkm !== undefined ? item.kkm : exam?.kkm !== undefined ? exam.kkm : currentKkm;
                    const isLulus = item.total_skor >= kkm;

                    return (
                      <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                        <td className="p-2 text-center border border-slate-200 font-semibold text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="p-2 border border-slate-200 font-mono font-bold text-slate-700">
                          {item.siswa_nis}
                        </td>
                        <td className="p-2 border border-slate-200 font-bold text-slate-900">
                          {item.siswa_nama}
                        </td>
                        <td className="p-2 border border-slate-200 text-center text-slate-700">
                          {item.siswa_kelas}
                        </td>
                        <td className="p-2 border border-slate-200 text-center text-slate-600">
                          Ke-{item.percobaan_ke}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-mono text-[11px] text-slate-500">
                          {formatCountdown(item.durasi_detik || 0)}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-bold text-slate-700">
                          {item.skor_objektif}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-bold text-indigo-700">
                          {item.status_essai === 'tanpa_essai' ? '-' : item.skor_essai}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-black text-slate-900 text-[12px]">
                          {item.total_skor}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-bold text-slate-500">
                          {kkm}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-extrabold text-[11px]">
                          <span className={isLulus ? 'text-emerald-700' : 'text-red-700'}>
                            {isLulus ? 'LULUS' : 'REMEDIAL'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* TANDA TANGAN LEGALITAS */}
            <div className="grid grid-cols-2 gap-8 pt-8 text-xs font-medium page-break-inside-avoid">
              <div className="text-center space-y-16">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-bold text-slate-800">Guru Pengampu / Proktor CBT</p>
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
                  <p className="font-bold text-slate-800">Kepala Sekolah / Koordinator CBT</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 underline underline-offset-2">
                    Drs. H. Mulyadi, M.Pd.
                  </p>
                  <p className="text-slate-500">NIP. 198501012010011001</p>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
