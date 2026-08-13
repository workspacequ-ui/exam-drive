import React from 'react';
import { RiwayatPercobaan } from '../../types';
import { Award, CheckCircle2, Clock, Check, ArrowRight, RotateCcw, Printer } from 'lucide-react';

interface ExamResultModalProps {
  result: RiwayatPercobaan;
  onClose: () => void;
  onPrint?: () => void;
}

export const ExamResultModal: React.FC<ExamResultModalProps> = ({ result, onClose, onPrint }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-linear-to-r from-blue-600 to-indigo-600 p-8 text-white text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 translate-x-8 -translate-y-8 w-40 h-40 bg-white/10 rounded-full blur-xl pointer-events-none"></div>

          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md mb-3 text-white shadow-inner">
            <Award className="w-8 h-8" />
          </div>

          <h2 className="text-xl font-extrabold tracking-tight">Ujian Berhasil Terkirim!</h2>
          <p className="text-xs text-blue-100 mt-1">
            Jawaban Anda telah tersimpan dan dikoreksi oleh sistem.
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-slate-800">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Percobaan Ke-</span>
              <span className="font-bold text-blue-600">Ke-{result.percobaan_ke}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Lama Pengerjaan</span>
              <span className="font-semibold text-slate-800">
                {Math.floor(result.durasi_detik / 60)} Menit {result.durasi_detik % 60} Detik
              </span>
            </div>
          </div>

          {/* Scores Breakdown */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 bg-blue-50/80 rounded-2xl border border-blue-100 text-center">
              <div className="text-xs text-blue-700 font-medium">Skor Soal Objektif</div>
              <div className="text-2xl font-black text-blue-900 mt-1">
                {result.skor_objektif}
                <span className="text-xs font-normal text-blue-600"> / {result.total_skor_objektif_maks}</span>
              </div>
              <div className="text-[10px] text-blue-600 font-semibold mt-1">PG, Benar/Salah, MC Kompleks</div>
            </div>

            <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-100 text-center">
              <div className="text-xs text-amber-800 font-medium">Status Soal Esai</div>
              {result.status_essai === 'menunggu' ? (
                <div className="mt-2 inline-block px-3 py-1 bg-amber-200/80 text-amber-900 font-bold text-xs rounded-full">
                  Menunggu Guru
                </div>
              ) : (
                <div className="text-2xl font-black text-amber-900 mt-1">
                  {result.skor_essai}
                  <span className="text-xs font-normal text-amber-700"> / {result.total_skor_essai_maks}</span>
                </div>
              )}
            </div>
          </div>

          {/* Final Combined Score */}
          <div className="p-4 bg-linear-to-r from-emerald-500 to-teal-600 text-white rounded-2xl text-center shadow-md shadow-emerald-500/20">
            <div className="text-xs font-semibold text-emerald-100 uppercase tracking-wider">
              Total Skor Saat Ini
            </div>
            <div className="text-4xl font-black tracking-tight mt-0.5">
              {result.total_skor}
            </div>
          </div>

          <div className="pt-2 space-y-2">
            {onPrint && (
              <button
                onClick={onPrint}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl transition-all cursor-pointer shadow-md shadow-emerald-600/20"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Lembar Hasil Ujian (PDF / Print)</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-2xl transition-all cursor-pointer shadow-md"
            >
              <span>Kembali ke Portal Siswa</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
