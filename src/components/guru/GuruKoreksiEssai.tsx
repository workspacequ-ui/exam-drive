import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { RiwayatPercobaan, Ujian } from '../../types';
import {
  FileCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Award,
  BookOpen,
  User,
  GraduationCap,
  Save,
  MessageSquare,
  HelpCircle,
  Eye,
} from 'lucide-react';

export const GuruKoreksiEssai: React.FC = () => {
  const { user } = useAuth();
  const [riwayats, setRiwayats] = useState<RiwayatPercobaan[]>([]);
  const [ujians, setUjians] = useState<Ujian[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'menunggu' | 'dikoreksi' | 'semua'>('menunggu');
  const [selectedUjianId, setSelectedUjianId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Active grading modal
  const [activeAttempt, setActiveAttempt] = useState<RiwayatPercobaan | null>(null);
  const [activeExam, setActiveExam] = useState<Ujian | null>(null);
  const [essayScores, setEssayScores] = useState<Record<number, { poin: number; catatan: string }>>({});
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [modalError, setModalError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resRiwayat, resUjians] = await Promise.all([
        fetch('/api/riwayat'),
        fetch('/api/ujians?include_archived=true'),
      ]);
      const dataRiwayat = await resRiwayat.json();
      const dataUjians = await resUjians.json();

      setRiwayats(Array.isArray(dataRiwayat) ? dataRiwayat : []);
      setUjians(Array.isArray(dataUjians) ? dataUjians : []);
    } catch (err) {
      console.error('Gagal mengambil data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter riwayats that have essay questions
  const teacherClasses = Array.isArray(user?.kelas_ajar) && user.kelas_ajar.length > 0
    ? user.kelas_ajar
    : (user?.wali_kelas_di ? [user.wali_kelas_di] : []);

  const relevantRiwayats = riwayats.filter((r) => {
    // Has essay questions
    const hasEssay = r.status_essai === 'menunggu' || r.status_essai === 'dikoreksi';
    if (!hasEssay) return false;

    // Is in teacher's taught classes OR teacher authored this exam OR same subject
    const exam = ujians.find((u) => u.id === r.ujian_id);
    const isTeacherClass = teacherClasses.some((c) => c && r.siswa_kelas && c.toLowerCase() === r.siswa_kelas.toLowerCase());
    const isTeacherExam = exam && (exam.author_id === user?.id || exam.author_nama === user?.nama || (user?.mata_pelajaran && exam.mata_pelajaran && exam.mata_pelajaran.toLowerCase() === user.mata_pelajaran.toLowerCase()));

    // Include if teacher matches or if teacher teaches the class
    return isTeacherClass || isTeacherExam;
  });

  const filteredList = relevantRiwayats.filter((r) => {
    const matchStatus = statusFilter === 'semua' || r.status_essai === statusFilter;
    const matchUjian = selectedUjianId === 'all' || r.ujian_id === selectedUjianId;
    const q = searchTerm.toLowerCase();
    const matchSearch =
      (r.siswa_nama || '').toLowerCase().includes(q) ||
      (r.siswa_nis || '').toLowerCase().includes(q) ||
      (r.siswa_kelas || '').toLowerCase().includes(q);

    return matchStatus && matchUjian && matchSearch;
  });

  const handleOpenGrading = (attempt: RiwayatPercobaan) => {
    const exam = ujians.find((u) => u.id === attempt.ujian_id);
    setActiveAttempt(attempt);
    setActiveExam(exam || null);
    setModalError('');

    // Prepopulate existing scores or defaults
    const initialScores: Record<number, { poin: number; catatan: string }> = {};
    if (exam && exam.list_soal) {
      exam.list_soal
        .filter((s) => s.tipe_soal === 'essai')
        .forEach((s) => {
          const existing = attempt.catat_essai?.[s.nomor_soal];
          initialScores[s.nomor_soal] = {
            poin: existing ? existing.poin : 0,
            catatan: existing ? existing.catatan : '',
          };
        });
    }
    setEssayScores(initialScores);
  };

  const handleScoreChange = (nomorSoal: number, poin: number, maxPoin: number) => {
    const clampedPoin = Math.min(Math.max(0, poin), maxPoin);
    setEssayScores((prev) => ({
      ...prev,
      [nomorSoal]: {
        poin: clampedPoin,
        catatan: prev[nomorSoal]?.catatan || '',
      },
    }));
  };

  const handleCatatanChange = (nomorSoal: number, catatan: string) => {
    setEssayScores((prev) => ({
      ...prev,
      [nomorSoal]: {
        poin: prev[nomorSoal]?.poin || 0,
        catatan,
      },
    }));
  };

  const handleSaveGrading = async () => {
    if (!activeAttempt) return;

    setSaving(true);
    setModalError('');

    try {
      const res = await fetch(`/api/riwayat/${activeAttempt.id}/koreksi-essai`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catat_essai: essayScores }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan hasil koreksi');
      }

      setSuccessMsg(`Nilai ujian ${activeAttempt.siswa_nama} berhasil dikoreksi & disimpan!`);
      setActiveAttempt(null);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setModalError(err.message || 'Terjadi kesalahan');
    } finally {
      setSaving(false);
    }
  };

  // Calculate live total essay score
  const totalEssayCalculated = Object.values(essayScores).reduce((acc: number, curr: any) => acc + (curr?.poin || 0), 0);
  const totalFinalCalculated = (activeAttempt?.skor_objektif || 0) + totalEssayCalculated;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4 z-10">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30 shrink-0">
            <FileCheck className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Koreksi Lembar Uraian
              </span>
              <span className="text-[10px] font-bold text-slate-400">
                Penilaian Manual & Rubrik Skor
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tracking-tight">
              Koreksi Jawaban Essai Siswa
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Periksa lembar jawaban soal essai siswa di kelas Anda, bandingkan dengan rubrik penilaian guru, berikan catatan umpan balik, dan tetapkan skor akhir.
            </p>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-bold flex items-center gap-3 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filter and Status Tab Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('menunggu')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'menunggu'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Perlu Dikoreksi</span>
            <span className="bg-amber-600 text-white text-[9px] px-1.5 py-0.2 rounded-full">
              {relevantRiwayats.filter((r) => r.status_essai === 'menunggu').length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('dikoreksi')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'dikoreksi'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Selesai Dikoreksi</span>
            <span className="bg-emerald-700 text-white text-[9px] px-1.5 py-0.2 rounded-full">
              {relevantRiwayats.filter((r) => r.status_essai === 'dikoreksi').length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('semua')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'semua'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Semua</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama siswa / NIS..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Submission List Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            Memuat data lembar pengerjaan siswa...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            {statusFilter === 'menunggu'
              ? 'Hebat! Semua jawaban essai siswa telah selesai dikoreksi.'
              : 'Tidak ada data lembar pengerjaan yang sesuai dengan filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Siswa & Kelas</th>
                  <th className="py-3.5 px-4">Paket Ujian</th>
                  <th className="py-3.5 px-4 text-center">Skor PG/Objektif</th>
                  <th className="py-3.5 px-4 text-center">Skor Essai</th>
                  <th className="py-3.5 px-4 text-center">Total Skor</th>
                  <th className="py-3.5 px-4 text-center">Status Koreksi</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredList.map((att) => {
                  const exam = ujians.find((u) => u.id === att.ujian_id);

                  return (
                    <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-bold text-slate-900">{att.siswa_nama}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          NIS: {att.siswa_nis} • Kelas: {att.siswa_kelas}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-800">{exam?.judul || att.ujian_id}</div>
                        <div className="text-[10px] text-indigo-600 font-semibold mt-0.5">
                          {exam?.mata_pelajaran || 'Ujian'} • KKM: {exam?.kkm || 75}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-center">
                        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md text-xs">
                          {att.skor_objektif} / {att.total_skor_objektif_maks}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-center">
                        {att.status_essai === 'dikoreksi' ? (
                          <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-xs border border-emerald-200">
                            {att.skor_essai} / {att.total_skor_essai_maks}
                          </span>
                        ) : (
                          <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md text-xs border border-amber-200 animate-pulse">
                            Perlu Nilai
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-center">
                        <span
                          className={`font-black text-sm px-2.5 py-1 rounded-xl ${
                            att.total_skor >= (exam?.kkm || 75)
                              ? 'text-emerald-700 bg-emerald-50'
                              : 'text-amber-700 bg-amber-50'
                          }`}
                        >
                          {att.total_skor}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            att.status_essai === 'dikoreksi'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          {att.status_essai === 'dikoreksi' ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Sudah Dinilai</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>Menunggu Guru</span>
                            </>
                          )}
                        </span>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenGrading(att)}
                          className={`inline-flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer ${
                            att.status_essai === 'menunggu'
                              ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-xs'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>{att.status_essai === 'menunggu' ? 'Beri Nilai' : 'Edit Nilai'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL / DRAWER PENILAIAN ESSAI */}
      {activeAttempt && activeExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Lembar Koreksi Essai: {activeAttempt.siswa_nama}
                  </h3>
                  <p className="text-xs text-slate-500">
                    NIS: {activeAttempt.siswa_nis} • Kelas: {activeAttempt.siswa_kelas} • Ujian:{' '}
                    {activeExam.judul}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveAttempt(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score Overview Bar */}
            <div className="bg-amber-50/70 border-b border-amber-100 px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-slate-500">Skor Objektif (Auto):</span>{' '}
                  <strong className="text-slate-900 font-black">
                    {activeAttempt.skor_objektif} / {activeAttempt.total_skor_objektif_maks}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Skor Essai (Guru):</span>{' '}
                  <strong className="text-amber-800 font-black">
                    {totalEssayCalculated} / {activeAttempt.total_skor_essai_maks}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-600 font-bold">Total Skor Akhir:</span>
                <span
                  className={`font-black text-sm px-3 py-1 rounded-xl text-white ${
                    totalFinalCalculated >= activeExam.kkm ? 'bg-emerald-600' : 'bg-amber-600'
                  }`}
                >
                  {totalFinalCalculated} Poin ({totalFinalCalculated >= activeExam.kkm ? 'Lulus KKM' : 'Remedial'})
                </span>
              </div>
            </div>

            {/* Questions List */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/30">
              {modalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {activeExam.list_soal
                .filter((s) => s.tipe_soal === 'essai')
                .map((soal, idx) => {
                  const rawAnswer = activeAttempt.jawaban?.[soal.nomor_soal]?.jawaban;
                  const studentAnswer =
                    typeof rawAnswer === 'string'
                      ? rawAnswer
                      : Array.isArray(rawAnswer)
                      ? rawAnswer.join(', ')
                      : rawAnswer && typeof rawAnswer === 'object'
                      ? JSON.stringify(rawAnswer)
                      : '(Siswa tidak menjawab)';
                  const currentScore = essayScores[soal.nomor_soal]?.poin || 0;
                  const currentCatatan = essayScores[soal.nomor_soal]?.catatan || '';

                  return (
                    <div
                      key={soal.id || soal.nomor_soal}
                      className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-xl bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                            {soal.nomor_soal}
                          </span>
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Soal Essai / Uraian (Bobot Maks: {soal.bobot_nilai} Poin)
                          </span>
                        </div>

                        <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-xl text-xs">
                          <span className="text-indigo-900 font-bold">Input Nilai:</span>
                          <input
                            type="number"
                            min={0}
                            max={soal.bobot_nilai}
                            value={currentScore}
                            onChange={(e) =>
                              handleScoreChange(soal.nomor_soal, Number(e.target.value), soal.bobot_nilai)
                            }
                            className="w-16 px-2 py-1 bg-white border border-indigo-300 rounded-lg text-center font-black text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                          <span className="text-indigo-500 font-bold">/ {soal.bobot_nilai}</span>
                        </div>
                      </div>

                      {/* Question Text */}
                      <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-800 leading-relaxed">
                        <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Pertanyaan:</div>
                        {soal.teks_soal}
                      </div>

                      {/* Rubric / Scoring Criteria */}
                      {(soal.rubrik_essai || soal.pembahasan) && (
                        <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-xl text-xs text-blue-950 space-y-1">
                          <div className="text-[10px] font-black uppercase tracking-wider text-blue-700 flex items-center gap-1">
                            <BookOpen className="w-3 h-3" />
                            Rubrik & Kriteria Penilaian:
                          </div>
                          <div className="whitespace-pre-line text-blue-900 text-[11px] leading-relaxed">
                            {soal.rubrik_essai || soal.pembahasan}
                          </div>
                        </div>
                      )}

                      {/* Student's Answer */}
                      <div className="p-4 bg-amber-50/40 border border-amber-200 rounded-xl space-y-1.5">
                        <div className="text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1">
                          <User className="w-3 h-3" />
                          Jawaban Siswa:
                        </div>
                        <div className="p-3 bg-white rounded-lg border border-amber-200/80 text-xs text-slate-900 font-medium whitespace-pre-wrap leading-relaxed">
                          {studentAnswer}
                        </div>
                      </div>

                      {/* Teacher's Notes */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                          <MessageSquare className="w-3 h-3 text-slate-400" />
                          <span>Catatan / Umpan Balik Guru (Opsional):</span>
                        </label>
                        <input
                          type="text"
                          value={currentCatatan}
                          onChange={(e) => handleCatatanChange(soal.nomor_soal, e.target.value)}
                          placeholder="Contoh: Penjelasan sudah tepat pada langkah 1, perhatikan satuan pada hasil akhir"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                        />
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Nilai akan langsung diperbarui pada laporan & kartu hasil siswa
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveAttempt(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>

                <button
                  type="button"
                  onClick={handleSaveGrading}
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md shadow-amber-500/25 flex items-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Nilai Koreksi'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
