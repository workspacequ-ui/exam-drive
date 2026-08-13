import React, { useState } from 'react';
import { Ujian } from '../../types';
import { KeyRound, Clock, ShieldAlert, X, Check, Lock, AlertCircle, Sparkles } from 'lucide-react';

interface TokenModalProps {
  exam: Ujian;
  studentId: string;
  onSuccess: (validatedExam: Ujian, nextAttemptNum: number) => void;
  onClose: () => void;
}

export const TokenModal: React.FC<TokenModalProps> = ({
  exam,
  studentId,
  onSuccess,
  onClose,
}) => {
  const [tokenInput, setTokenInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleValidateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) {
      setErrorMsg('Harap masukkan token ujian!');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch(`/api/ujians/${exam.id}/validate-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: tokenInput.trim(),
          siswa_id: studentId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Token tidak valid!');
      }

      if (data.valid) {
        onSuccess(data.exam, data.nextAttemptNum);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memvalidasi token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-600" />
            Konfirmasi Token & Kuota Percobaan
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleValidateToken} className="p-6 space-y-4">
          <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-2xl space-y-1">
            <div className="font-extrabold text-blue-900 text-sm">{exam.judul}</div>
            <div className="text-xs text-blue-700 font-medium">
              Mapel: {exam.mata_pelajaran} • Durasi: {exam.durasi_menit} Menit
            </div>
            <div className="text-[11px] text-blue-600 font-semibold pt-1">
              Batas Attempt: {exam.max_attempts === -1 ? 'Unlimited' : `${exam.max_attempts} Kali`}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>{errorMsg}</div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Masukkan Token Ujian
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-500">
                <KeyRound className="h-4 w-4" />
              </div>
              <input
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                placeholder="Contoh: MTK2026"
                className="w-full pl-10 pr-3 py-2.5 text-sm bg-amber-50/50 border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono font-bold tracking-wider text-amber-900 uppercase"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Mintalah Token Ujian kepada Pengawas / Guru yang bertugas.
            </p>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
            >
              {loading ? 'Memvalidasi...' : 'Mulai Kerjakan Ujian'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
