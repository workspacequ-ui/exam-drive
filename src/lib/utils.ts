import { JawabanItem, Soal } from '../types';

/**
 * Transforms various Google Drive share URLs into embeddable preview URLs
 */
export function transformGoogleDriveUrl(url: string): string {
  if (!url) return '';
  let trimmed = url.trim();

  // If already an embed/preview link
  if (trimmed.includes('/preview')) return trimmed;

  // Extract file ID from standard drive URLs
  // e.g. https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs/view?usp=sharing
  const fileIdMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileIdMatch && fileIdMatch[1]) {
    return `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`;
  }

  // e.g. https://drive.google.com/open?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs
  const openIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (openIdMatch && openIdMatch[1]) {
    return `https://drive.google.com/file/d/${openIdMatch[1]}/preview`;
  }

  return trimmed;
}

/**
 * Calculates objective exam score based on questions and student answers
 */
export function evaluateObjectiveAnswers(
  questions: Soal[],
  answers: Record<number, JawabanItem>
) {
  let totalObjectiveScore = 0;
  let maxObjectiveScore = 0;
  let totalEssayScore = 0;
  let maxEssayScore = 0;
  let hasEssay = false;

  questions.forEach((q) => {
    if (q.tipe_soal === 'essai') {
      hasEssay = true;
      maxEssayScore += q.bobot_nilai || 10;
      return;
    }

    maxObjectiveScore += q.bobot_nilai || 10;
    const studentAns = answers[q.nomor_soal]?.jawaban;

    if (!studentAns) return;

    if (q.tipe_soal === 'pg_standard') {
      if (typeof studentAns === 'string' && typeof q.kunci_jawaban === 'string') {
        if (studentAns.trim().toUpperCase() === q.kunci_jawaban.trim().toUpperCase()) {
          totalObjectiveScore += q.bobot_nilai || 10;
        }
      }
    } else if (q.tipe_soal === 'benar_salah') {
      if (q.pernyataan_bs && q.pernyataan_bs.length > 0) {
        // Multi statement evaluation
        const ansObj = (typeof studentAns === 'object' && !Array.isArray(studentAns)) ? (studentAns as Record<string, string>) : {};
        let allCorrect = true;
        let correctCount = 0;
        
        q.pernyataan_bs.forEach((p, idx) => {
          const studentVal = (ansObj[p.id] || ansObj[String(idx)] || '').trim().toUpperCase();
          const targetKey = (p.kunci || '').trim().toUpperCase();
          
          const normStudent = studentVal === 'BENAR' ? 'B' : studentVal === 'SALAH' ? 'S' : studentVal;
          const normKey = targetKey === 'BENAR' ? 'B' : targetKey === 'SALAH' ? 'S' : targetKey;
          
          if (normStudent && normKey && normStudent === normKey) {
            correctCount++;
          } else {
            allCorrect = false;
          }
        });
        
        if (q.pernyataan_bs.length > 0) {
          if (allCorrect) {
            totalObjectiveScore += q.bobot_nilai || 10;
          } else if (correctCount > 0) {
            // Proportional score
            totalObjectiveScore += Math.round(((q.bobot_nilai || 10) * correctCount) / q.pernyataan_bs.length);
          }
        }
      } else {
        // Single statement Benar/Salah
        if (typeof studentAns === 'string' && typeof q.kunci_jawaban === 'string') {
          const normStudent = studentAns.trim().toUpperCase() === 'BENAR' ? 'B' : studentAns.trim().toUpperCase() === 'SALAH' ? 'S' : studentAns.trim().toUpperCase();
          const normKey = q.kunci_jawaban.trim().toUpperCase() === 'BENAR' ? 'B' : q.kunci_jawaban.trim().toUpperCase() === 'SALAH' ? 'S' : q.kunci_jawaban.trim().toUpperCase();
          if (normStudent === normKey || studentAns.trim().toUpperCase() === q.kunci_jawaban.trim().toUpperCase()) {
            totalObjectiveScore += q.bobot_nilai || 10;
          }
        }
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

      // Check exact array match
      if (
        studentArr.length === keyArr.length &&
        studentArr.every((val, index) => val === keyArr[index])
      ) {
        totalObjectiveScore += q.bobot_nilai || 10;
      }
    }
  });

  return {
    skor_objektif: totalObjectiveScore,
    total_skor_objektif_maks: maxObjectiveScore,
    total_skor_essai_maks: maxEssayScore,
    hasEssay,
    status_essai: hasEssay ? ('menunggu' as const) : ('tanpa_essai' as const),
  };
}

/**
 * Format seconds into MM:SS or HH:MM:SS
 */
export function formatCountdown(seconds: number): string {
  if (seconds <= 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const pad = (num: number) => String(num).padStart(2, '0');

  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Format numbers into Indonesian Rupiah currency format
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format ISO string to readable Indonesian datetime
 */
export function formatIndoDate(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return dateStr;
  }
}
