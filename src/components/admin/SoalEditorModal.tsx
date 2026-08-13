import React, { useState } from 'react';
import { PernyataanBS, Soal, TipeSoal, ModelUjian } from '../../types';
import {
  Plus,
  Trash2,
  X,
  Check,
  FileCheck2,
  HelpCircle,
  Grid,
  List,
  LayoutGrid,
  Copy,
  Sparkles,
  Search,
  AlertCircle,
  Save,
  RotateCcw,
  Sliders,
  FileSpreadsheet,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Eye,
  BookOpen,
  FileCode,
  Download,
  Upload,
  CheckCircle2,
  Laptop,
  Globe,
  Settings2,
} from 'lucide-react';

interface SoalEditorModalProps {
  examTitle: string;
  modelUjian?: ModelUjian;
  soalList: Soal[];
  onSave: (updatedSoal: Soal[]) => void;
  onClose: () => void;
}

export const SoalEditorModal: React.FC<SoalEditorModalProps> = ({
  examTitle,
  modelUjian = 'cbt',
  soalList: initialSoalList,
  onSave,
  onClose,
}) => {
  const isGoogleMode = modelUjian === 'google';

  // State Soal List
  const [soalList, setSoalList] = useState<Soal[]>(
    initialSoalList.length > 0
      ? JSON.parse(JSON.stringify(initialSoalList))
      : [
          {
            id: 's-1',
            ujian_id: '',
            nomor_soal: 1,
            tipe_soal: 'pg_standard',
            teks_soal: isGoogleMode ? '' : 'Tuliskan teks pertanyaan soal nomor 1 di sini...',
            opsi_jawaban: ['A', 'B', 'C', 'D', 'E'],
            opsi_teks_detail: isGoogleMode
              ? undefined
              : {
                  A: 'Pilihan Jawaban A',
                  B: 'Pilihan Jawaban B',
                  C: 'Pilihan Jawaban C',
                  D: 'Pilihan Jawaban D',
                  E: 'Pilihan Jawaban E',
                },
            kunci_jawaban: 'A',
            bobot_nilai: 10,
          },
        ]
  );

  const [activeNumber, setActiveNumber] = useState<number>(1);
  // View mode: 'togel' (Papan Nomor Togel Grid), 'matrix' (Tabel Matriks), 'detail' (Editor Form Detail), 'json' (JSON)
  const [viewMode, setViewMode] = useState<'togel' | 'matrix' | 'detail' | 'json'>('togel');
  // Sidebar list layout in detail view: 'togel' (Grid nomor) | 'list' (List rinci)
  const [sidebarListMode, setSidebarListMode] = useState<'togel' | 'list'>('togel');
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showPreviewStudent, setShowPreviewStudent] = useState<boolean>(!isGoogleMode);

  // Bulk Generator State
  const [showBulkGen, setShowBulkGen] = useState<boolean>(false);
  const [bulkCount, setBulkCount] = useState<number>(isGoogleMode ? 20 : 5);
  const [bulkType, setBulkType] = useState<TipeSoal>('pg_standard');
  const [bulkWeight, setBulkWeight] = useState<number>(isGoogleMode ? 5 : 20);
  const [bulkDefaultKey, setBulkDefaultKey] = useState<string>('A');

  // JSON Import/Export State
  const [jsonInput, setJsonInput] = useState<string>('');
  const [jsonError, setJsonError] = useState<string>('');

  // Uniform Weight State
  const [uniformWeight, setUniformWeight] = useState<number>(10);

  // Active question for detail form
  const activeSoal = soalList.find((s) => s.nomor_soal === activeNumber) || soalList[0] || {
    id: 's-temp',
    ujian_id: '',
    nomor_soal: 1,
    tipe_soal: 'pg_standard',
    teks_soal: '',
    opsi_jawaban: ['A', 'B', 'C', 'D', 'E'],
    kunci_jawaban: 'A',
    bobot_nilai: 10,
  };

  // Helper for recalculating renumbering
  const renumberSoalList = (list: Soal[]): Soal[] => {
    return list.map((item, idx) => ({
      ...item,
      nomor_soal: idx + 1,
    }));
  };

  // --- CRUD FUNCTIONS FOR SOAL ---

  // 1. CREATE: Add Single Question / LJK Item
  const handleAddQuestion = () => {
    const nextNum = soalList.length + 1;
    const newQuestion: Soal = {
      id: `soal-${Date.now()}-${nextNum}`,
      ujian_id: '',
      nomor_soal: nextNum,
      tipe_soal: 'pg_standard',
      teks_soal: isGoogleMode ? '' : `Pertanyaan nomor ${nextNum}...`,
      opsi_jawaban: ['A', 'B', 'C', 'D', 'E'],
      opsi_teks_detail: isGoogleMode
        ? undefined
        : {
            A: 'Pilihan Jawaban A',
            B: 'Pilihan Jawaban B',
            C: 'Pilihan Jawaban C',
            D: 'Pilihan Jawaban D',
            E: 'Pilihan Jawaban E',
          },
      kunci_jawaban: 'A',
      bobot_nilai: isGoogleMode ? 2 : 10,
      pembahasan: '',
    };
    const updated = [...soalList, newQuestion];
    setSoalList(updated);
    setActiveNumber(nextNum);
  };

  // 1b. CREATE: Duplicate Active Question
  const handleDuplicateQuestion = (num: number) => {
    const target = soalList.find((s) => s.nomor_soal === num);
    if (!target) return;

    const copyItem: Soal = {
      ...JSON.parse(JSON.stringify(target)),
      id: `soal-copy-${Date.now()}`,
      nomor_soal: soalList.length + 1,
    };

    const updated = [...soalList, copyItem];
    setSoalList(updated);
    setActiveNumber(copyItem.nomor_soal);
  };

  // 1c. CREATE: Bulk Generate Questions / LJK Items
  const handleBulkGenerate = () => {
    if (bulkCount <= 0 || bulkCount > 100) {
      alert('Jumlah butir yang dibuat berkisar antara 1 hingga 100.');
      return;
    }

    const currentLength = soalList.length;
    const newItems: Soal[] = [];

    for (let i = 1; i <= bulkCount; i++) {
      const num = currentLength + i;
      let defaultKey: string | string[] = bulkDefaultKey;
      let opsi = ['A', 'B', 'C', 'D', 'E'];
      let detailOpsi: Record<string, string> | undefined = isGoogleMode
        ? undefined
        : {
            A: 'Pilihan A',
            B: 'Pilihan B',
            C: 'Pilihan C',
            D: 'Pilihan D',
            E: 'Pilihan E',
          };
      let pbs: PernyataanBS[] | undefined = undefined;

      if (bulkType === 'benar_salah') {
        opsi = ['Benar', 'Salah'];
        defaultKey = 'Benar';
        detailOpsi = undefined;
        if (!isGoogleMode) {
          pbs = [
            { id: `bs-${Date.now()}-1`, teks: 'Pernyataan pertama', kunci: 'B' },
            { id: `bs-${Date.now()}-2`, teks: 'Pernyataan kedua', kunci: 'S' },
          ];
        }
      } else if (bulkType === 'mc_kompleks') {
        defaultKey = ['A', 'C'];
      } else if (bulkType === 'essai') {
        defaultKey = '';
        detailOpsi = undefined;
      }

      newItems.push({
        id: `soal-bulk-${Date.now()}-${num}`,
        ujian_id: '',
        nomor_soal: num,
        tipe_soal: bulkType,
        teks_soal: isGoogleMode ? '' : `Pertanyaan nomor ${num}...`,
        opsi_jawaban: opsi,
        opsi_teks_detail: detailOpsi,
        kunci_jawaban: defaultKey,
        pernyataan_bs: pbs,
        bobot_nilai: bulkWeight,
        pembahasan: '',
      });
    }

    const updated = [...soalList, ...newItems];
    setSoalList(updated);
    setShowBulkGen(false);
    setActiveNumber(currentLength + 1);
  };

  // 1d. Quick LJK Setup Tool for Google Mode (e.g. Set 20/40/50 questions)
  const handleQuickLjkSetup = (totalNum: number, defaultWeight: number) => {
    if (
      soalList.length > 0 &&
      !window.confirm(
        `Atur ulang ${totalNum} butir LJK? Data lembar jawab yang ada saat ini akan digantikan dengan ${totalNum} butir baru berbobot ${defaultWeight} poin.`
      )
    ) {
      return;
    }

    const newItems: Soal[] = [];
    for (let i = 1; i <= totalNum; i++) {
      newItems.push({
        id: `ljk-${Date.now()}-${i}`,
        ujian_id: '',
        nomor_soal: i,
        tipe_soal: 'pg_standard',
        opsi_jawaban: ['A', 'B', 'C', 'D', 'E'],
        kunci_jawaban: 'A',
        bobot_nilai: defaultWeight,
      });
    }

    setSoalList(newItems);
    setActiveNumber(1);
  };

  // 2. UPDATE: Single field by nomor_soal
  const handleUpdateSoalByNum = (num: number, field: keyof Soal, value: any) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num) {
        return {
          ...s,
          [field]: value,
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // 2b. UPDATE: Option text detail (for A, B, C, D, E)
  const handleUpdateOptionText = (num: number, optionKey: string, text: string) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num) {
        return {
          ...s,
          opsi_teks_detail: {
            ...(s.opsi_teks_detail || {}),
            [optionKey]: text,
          },
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // 2c. UPDATE: Toggle MC Kompleks Key array
  const handleToggleMcKompleksKeyByNum = (num: number, opt: string) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num) {
        const currentKeys = Array.isArray(s.kunci_jawaban)
          ? [...s.kunci_jawaban]
          : [];
        let newKeys: string[];
        if (currentKeys.includes(opt)) {
          newKeys = currentKeys.filter((k) => k !== opt);
        } else {
          newKeys = [...currentKeys, opt];
        }
        return {
          ...s,
          kunci_jawaban: newKeys,
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // 2d. UPDATE: Benar/Salah Statements
  const handleAddBSStatement = (num: number) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num) {
        const statements = s.pernyataan_bs ? [...s.pernyataan_bs] : [];
        const newStmt: PernyataanBS = {
          id: `bs-${Date.now()}-${statements.length + 1}`,
          teks: `Pernyataan nomor ${statements.length + 1}...`,
          kunci: 'B',
        };
        return {
          ...s,
          pernyataan_bs: [...statements, newStmt],
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  const handleUpdateBSStatement = (
    num: number,
    statementId: string,
    field: 'teks' | 'kunci',
    val: string
  ) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num && s.pernyataan_bs) {
        const updatedStmts = s.pernyataan_bs.map((stmt) => {
          if (stmt.id === statementId) {
            return {
              ...stmt,
              [field]: val,
            };
          }
          return stmt;
        });
        return {
          ...s,
          pernyataan_bs: updatedStmts,
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  const handleDeleteBSStatement = (num: number, statementId: string) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num && s.pernyataan_bs) {
        const remaining = s.pernyataan_bs.filter((stmt) => stmt.id !== statementId);
        return {
          ...s,
          pernyataan_bs: remaining.length > 0 ? remaining : undefined,
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // Toggle single statement key (B <-> S)
  const handleToggleBSStatementKey = (num: number, statementId: string) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num && s.pernyataan_bs) {
        const updatedStmts = s.pernyataan_bs.map((stmt) => {
          if (stmt.id === statementId) {
            return {
              ...stmt,
              kunci: (stmt.kunci === 'B' ? 'S' : 'B') as 'B' | 'S',
            };
          }
          return stmt;
        });
        return {
          ...s,
          pernyataan_bs: updatedStmts,
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // Set all statements in a question to 'B' or 'S'
  const handleSetAllBSStatements = (num: number, key: 'B' | 'S') => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num && s.pernyataan_bs) {
        return {
          ...s,
          pernyataan_bs: s.pernyataan_bs.map((stmt) => ({ ...stmt, kunci: key })),
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // Preset multiple statements (e.g. 2, 3, 4, 5)
  const handlePresetBSStatements = (num: number, count: number) => {
    const newStmts: PernyataanBS[] = [];
    for (let i = 1; i <= count; i++) {
      newStmts.push({
        id: `bs-${Date.now()}-${i}`,
        teks: isGoogleMode ? `Pernyataan ${i}` : `Pernyataan ke-${i} untuk butir soal ${num}...`,
        kunci: i % 2 === 1 ? 'B' : 'S',
      });
    }
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num) {
        return {
          ...s,
          pernyataan_bs: newStmts,
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // Reorder statements within a question
  const handleMoveBSStatement = (num: number, statementId: string, direction: 'up' | 'down') => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num && s.pernyataan_bs) {
        const idx = s.pernyataan_bs.findIndex((stmt) => stmt.id === statementId);
        if (
          idx === -1 ||
          (direction === 'up' && idx === 0) ||
          (direction === 'down' && idx === s.pernyataan_bs.length - 1)
        ) {
          return s;
        }
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        const newStmts = [...s.pernyataan_bs];
        const temp = newStmts[idx];
        newStmts[idx] = newStmts[targetIdx];
        newStmts[targetIdx] = temp;
        return {
          ...s,
          pernyataan_bs: newStmts,
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // Reset statements back to single statement
  const handleClearBSStatements = (num: number) => {
    const updated = soalList.map((s) => {
      if (s.nomor_soal === num) {
        return {
          ...s,
          pernyataan_bs: undefined,
          kunci_jawaban: 'Benar',
        };
      }
      return s;
    });
    setSoalList(updated);
  };

  // 3. DELETE: Question by nomor_soal
  const handleDeleteQuestion = (num: number) => {
    if (soalList.length <= 1) {
      alert('Minimal harus terdapat 1 butir dalam lembar jawaban/soal.');
      return;
    }

    if (!window.confirm(`Hapus butir nomor ${num}?`)) return;

    const filtered = soalList.filter((s) => s.nomor_soal !== num);
    const renumbered = renumberSoalList(filtered);
    setSoalList(renumbered);

    if (activeNumber >= num) {
      setActiveNumber(Math.max(1, activeNumber - 1));
    }
  };

  // 4. REORDER: Move up or down
  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === soalList.length - 1)
    ) {
      return;
    }

    const newList = [...soalList];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newList[index];
    newList[index] = newList[targetIndex];
    newList[targetIndex] = temp;

    const renumbered = renumberSoalList(newList);
    setSoalList(renumbered);
    setActiveNumber(targetIndex + 1);
  };

  // 5. UNIFORM WEIGHT: Set all questions to same weight
  const handleApplyUniformWeight = () => {
    if (uniformWeight <= 0) {
      alert('Bobot nilai harus lebih dari 0');
      return;
    }

    const updated = soalList.map((s) => ({
      ...s,
      bobot_nilai: uniformWeight,
    }));
    setSoalList(updated);
  };

  // 6. JSON IMPORT
  const handleImportJson = () => {
    setJsonError('');
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) {
        throw new Error('Data JSON harus berupa Array / Daftar Butir Soal');
      }

      const formatted: Soal[] = parsed.map((item, idx) => ({
        id: item.id || `soal-import-${Date.now()}-${idx + 1}`,
        ujian_id: item.ujian_id || '',
        nomor_soal: idx + 1,
        tipe_soal: item.tipe_soal || 'pg_standard',
        teks_soal: isGoogleMode ? '' : item.teks_soal || '',
        gambar_url: isGoogleMode ? undefined : item.gambar_url || '',
        opsi_jawaban: item.opsi_jawaban || ['A', 'B', 'C', 'D', 'E'],
        opsi_teks_detail: isGoogleMode ? undefined : item.opsi_teks_detail,
        kunci_jawaban: item.kunci_jawaban ?? 'A',
        pernyataan_bs: isGoogleMode ? undefined : item.pernyataan_bs,
        bobot_nilai: Number(item.bobot_nilai) || 10,
        rubrik_essai: item.rubrik_essai || '',
        pembahasan: isGoogleMode ? '' : item.pembahasan || '',
      }));

      setSoalList(formatted);
      setActiveNumber(1);
      setViewMode(isGoogleMode ? 'matrix' : 'detail');
      alert(`Berhasil mengimpor ${formatted.length} butir lembar jawab!`);
    } catch (err: any) {
      setJsonError(err.message || 'Format JSON tidak valid');
    }
  };

  // Filtered List for Sidebar & Table
  const filteredSoalList = soalList.filter((s) => {
    if (filterType !== 'all' && s.tipe_soal !== filterType) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = s.nomor_soal.toString() === q;
      const matchText = (s.teks_soal || '').toLowerCase().includes(q);
      const matchKey = JSON.stringify(s.kunci_jawaban || '').toLowerCase().includes(q);
      return matchNum || matchText || matchKey;
    }
    return true;
  });

  // Calculate Metrics
  const totalWeight = soalList.reduce((acc, s) => acc + (s.bobot_nilai || 0), 0);
  const countPg = soalList.filter((s) => s.tipe_soal === 'pg_standard').length;
  const countMc = soalList.filter((s) => s.tipe_soal === 'mc_kompleks').length;
  const countBs = soalList.filter((s) => s.tipe_soal === 'benar_salah').length;
  const countEssai = soalList.filter((s) => s.tipe_soal === 'essai').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-150 font-sans">
      <div className="bg-white w-full max-w-7xl h-[94vh] rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* HEADER MODAL */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black shadow-md ${
                isGoogleMode
                  ? 'bg-amber-600 text-white shadow-amber-600/30'
                  : 'bg-blue-600 text-white shadow-blue-600/30'
              }`}
            >
              {isGoogleMode ? (
                <FileSpreadsheet className="w-6 h-6" />
              ) : (
                <FileCheck2 className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black tracking-tight">
                  {isGoogleMode
                    ? 'Pengaturan Lembar Jawaban (LJK) & Kunci Jawaban'
                    : 'Editor Butir Soal & Lembar Jawab CBT'}
                </h3>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${
                    isGoogleMode
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                  }`}
                >
                  {isGoogleMode ? 'Model: Embed Google Drive' : 'Model: CBT Interaktif'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xl">
                Paket Ujian: <strong className="text-slate-200 font-semibold">{examTitle}</strong>
              </p>
            </div>
          </div>

          {/* View Mode Switcher Tabs */}
          <div className="flex items-center gap-2">
            <div className="bg-slate-800 p-1 rounded-xl border border-slate-700 hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('togel')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'togel'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Tampilan Papan Nomor Togel (Kisi-kisi Butir & Kunci Interaktif)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Papan Nomor Togel</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'matrix'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>{isGoogleMode ? 'Matriks LJK' : 'Tabel Matriks'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('detail')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'detail'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>{isGoogleMode ? 'Detail Per Butir LJK' : 'Editor Form Detail'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setJsonInput(JSON.stringify(soalList, null, 2));
                  setViewMode('json');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'json'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* GOOGLE DRIVE MODEL NOTICE BANNER */}
        {isGoogleMode && (
          <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-200/90 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Mode Ujian Embed Google Drive:</strong> Naskah soal dibaca siswa langsung dari berkas Google Drive. Kolom teks soal, diagram, dan opsi narasi CBT dinonaktifkan. Anda hanya perlu mengatur <strong>nomor butir LJK, tipe soal, kunci jawaban resmi</strong>, dan <strong>bobot nilai</strong>.
              </span>
            </div>
            {/* Quick LJK Presets */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] text-amber-800 font-bold hidden md:inline">Preset LJK:</span>
              <button
                type="button"
                onClick={() => handleQuickLjkSetup(20, 5)}
                className="px-2 py-0.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md font-bold text-[10px] cursor-pointer shadow-2xs"
                title="Atur 20 Soal (Bobot 5 Poin = Total 100)"
              >
                20 Butir (100 Poin)
              </button>
              <button
                type="button"
                onClick={() => handleQuickLjkSetup(40, 2.5)}
                className="px-2 py-0.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md font-bold text-[10px] cursor-pointer shadow-2xs"
                title="Atur 40 Soal (Bobot 2.5 Poin = Total 100)"
              >
                40 Butir (100 Poin)
              </button>
              <button
                type="button"
                onClick={() => handleQuickLjkSetup(50, 2)}
                className="px-2 py-0.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md font-bold text-[10px] cursor-pointer shadow-2xs"
                title="Atur 50 Soal (Bobot 2 Poin = Total 100)"
              >
                50 Butir (100 Poin)
              </button>
            </div>
          </div>
        )}

        {/* METRICS & ACTION TOOLBAR */}
        <div className="px-6 py-2.5 bg-slate-100/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {/* Quick Metrics */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 bg-white border border-slate-200/80 rounded-xl font-bold text-slate-800 shadow-2xs">
              {isGoogleMode ? 'Total Lembar Jawab:' : 'Total Soal:'}{' '}
              <span className="text-blue-600 font-extrabold">{soalList.length} Butir</span>
            </span>
            <span className="px-3 py-1 bg-white border border-slate-200/80 rounded-xl font-bold text-slate-800 shadow-2xs">
              Total Bobot: <span className="text-emerald-600 font-extrabold">{totalWeight} Poin</span>
            </span>
            <div className="hidden md:flex items-center gap-1 text-[11px] font-semibold text-slate-600 pl-2">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md border border-blue-100">
                PG: {countPg}
              </span>
              <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded-md border border-purple-100">
                Kompleks: {countMc}
              </span>
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-100">
                B/S: {countBs}
              </span>
              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded-md border border-amber-100">
                Esai: {countEssai}
              </span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBulkGen(!showBulkGen)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isGoogleMode ? '+ Buat Banyak Butir LJK' : '+ Buat Banyak Soal'}</span>
            </button>

            <button
              onClick={handleAddQuestion}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isGoogleMode ? '+ Tambah 1 Butir LJK' : '+ Tambah 1 Butir Soal'}</span>
            </button>
          </div>
        </div>

        {/* BULK GENERATOR DRAWER */}
        {showBulkGen && (
          <div className="p-4 bg-indigo-50/95 border-b border-indigo-200 space-y-3 shrink-0 animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-indigo-900 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                {isGoogleMode
                  ? 'Generator Cepat Butir Lembar Jawab (LJK) & Kunci Jawaban'
                  : 'Generator Otomatis Banyak Butir Soal Sekaligus'}
              </h4>
              <button
                onClick={() => setShowBulkGen(false)}
                className="text-indigo-400 hover:text-indigo-700 text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-bold text-indigo-900 mb-1">
                  {isGoogleMode ? 'Jumlah Butir LJK Ditambahkan' : 'Jumlah Soal Ditambahkan'}
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={bulkCount}
                  onChange={(e) => setBulkCount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-indigo-200 rounded-xl font-bold text-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-indigo-900 mb-1">Tipe Soal Default</label>
                <select
                  value={bulkType}
                  onChange={(e) => setBulkType(e.target.value as TipeSoal)}
                  className="w-full px-3 py-1.5 bg-white border border-indigo-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="pg_standard">Pilihan Ganda Standard (A-E)</option>
                  <option value="mc_kompleks">Multiple Choice Kompleks</option>
                  <option value="benar_salah">Benar / Salah</option>
                  <option value="essai">Esai / Uraian</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-indigo-900 mb-1">Bobot Poin Default</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={bulkWeight}
                  onChange={(e) => setBulkWeight(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-indigo-200 rounded-xl font-bold text-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={handleBulkGenerate}
                  className="w-full py-1.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Generate Sekarang</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SEARCH & UNIFORM WEIGHT FILTER BAR */}
        <div className="px-6 py-2 bg-white border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={isGoogleMode ? 'Cari nomor butir LJK / kunci...' : 'Cari nomor / teks soal...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Semua Tipe Soal</option>
              <option value="pg_standard">Pilihan Ganda (A-E)</option>
              <option value="mc_kompleks">MC Kompleks</option>
              <option value="benar_salah">Benar / Salah</option>
              <option value="essai">Esai / Uraian</option>
            </select>
          </div>

          {/* Uniform Weight Adjuster */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[11px] text-slate-500 font-semibold hidden md:inline">
              Set Seragam Bobot:
            </span>
            <input
              type="number"
              min="1"
              max="100"
              value={uniformWeight}
              onChange={(e) => setUniformWeight(Number(e.target.value))}
              className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-center text-slate-800"
            />
            <button
              type="button"
              onClick={handleApplyUniformWeight}
              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs transition-colors cursor-pointer"
              title="Terapkan bobot ini ke semua butir soal"
            >
              Terapkan Semua
            </button>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
          {/* ======================================================== */}
          {/* VIEW MODE 1: PAPAN NOMOR TOGEL (GRID VIEW) */}
          {/* ======================================================== */}
          {viewMode === 'togel' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    <LayoutGrid className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                      Papan Kisi-kisi Nomor Togel ({filteredSoalList.length} Butir)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Ubah kunci jawaban dan konfigurasi secara langsung dengan satu klik pada setiap kotak nomor.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isGoogleMode ? 'Tambah Butir LJK' : 'Tambah Butir Soal'}</span>
                  </button>
                </div>
              </div>

              {filteredSoalList.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
                  Tidak ada butir {isGoogleMode ? 'LJK' : 'soal'} yang sesuai dengan filter pencarian.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                  {filteredSoalList.map((s) => {
                    const isPg = s.tipe_soal === 'pg_standard';
                    const isMc = s.tipe_soal === 'mc_kompleks';
                    const isBs = s.tipe_soal === 'benar_salah';
                    const isEs = s.tipe_soal === 'essai';
                    const hasMultiBs = isBs && Array.isArray(s.pernyataan_bs) && s.pernyataan_bs.length > 0;

                    return (
                      <div
                        key={s.nomor_soal}
                        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all flex flex-col justify-between p-3.5 group"
                      >
                        {/* Tile Header */}
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="w-8 h-8 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                                {s.nomor_soal}
                              </span>
                              <div>
                                <span
                                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                                    isPg
                                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                                      : isMc
                                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                                      : isBs
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}
                                >
                                  {isPg
                                    ? 'PG (A-E)'
                                    : isMc
                                    ? 'MC Kompleks'
                                    : isBs
                                    ? hasMultiBs
                                      ? `B/S (${s.pernyataan_bs?.length} Pernyataan)`
                                      : 'Benar/Salah'
                                    : 'Esai'}
                                </span>
                              </div>
                            </div>

                            {/* Weight Pill */}
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="1"
                                max="100"
                                value={s.bobot_nilai}
                                onChange={(e) =>
                                  handleUpdateSoalByNum(
                                    s.nomor_soal,
                                    'bobot_nilai',
                                    Number(e.target.value) || 1
                                  )
                                }
                                className="w-11 px-1 py-0.5 text-[11px] font-extrabold bg-slate-50 border border-slate-200 rounded-md text-center text-slate-800"
                                title="Bobot Poin"
                              />
                              <span className="text-[10px] font-bold text-slate-400">pt</span>
                            </div>
                          </div>

                          {/* CBT Mode snippet */}
                          {!isGoogleMode && s.teks_soal && (
                            <p className="text-[11px] text-slate-600 line-clamp-2 mb-2.5 font-medium leading-tight">
                              {s.teks_soal}
                            </p>
                          )}
                        </div>

                        {/* Direct Interactive Keys */}
                        <div className="my-2 p-2 bg-slate-50 rounded-xl border border-slate-100">
                          {/* PG (A-E) */}
                          {isPg && (
                            <div className="flex items-center justify-between gap-1">
                              {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                                const isKey = s.kunci_jawaban === opt;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateSoalByNum(s.nomor_soal, 'kunci_jawaban', opt)
                                    }
                                    className={`flex-1 h-8 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center border ${
                                      isKey
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs scale-105 ring-2 ring-blue-300'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                                    }`}
                                    title={`Kunci Jawaban: ${opt}`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* MC Kompleks */}
                          {isMc && (
                            <div className="flex items-center justify-between gap-1">
                              {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                                const keys = Array.isArray(s.kunci_jawaban)
                                  ? s.kunci_jawaban
                                  : [];
                                const isKey = keys.includes(opt);
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      handleToggleMcKompleksKeyByNum(s.nomor_soal, opt)
                                    }
                                    className={`flex-1 h-8 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center border ${
                                      isKey
                                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs scale-105 ring-2 ring-purple-300'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-purple-50 hover:text-purple-700'
                                    }`}
                                    title={`Toggle Opsi ${opt}`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Benar / Salah */}
                          {isBs && (
                            <div className="space-y-1.5">
                              {hasMultiBs ? (
                                <div className="space-y-1">
                                  {s.pernyataan_bs?.map((stmt, sIdx) => {
                                    const isB = stmt.kunci === 'B';
                                    return (
                                      <div
                                        key={stmt.id}
                                        className="flex items-center justify-between bg-white p-1 rounded-lg border border-slate-200 text-[10px]"
                                      >
                                        <span className="font-bold text-slate-600 truncate max-w-[90px]">
                                          P{sIdx + 1}: {stmt.teks || `Pernyataan ${sIdx + 1}`}
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleUpdateBSStatement(s.nomor_soal, stmt.id, 'kunci', 'B')
                                            }
                                            className={`px-1.5 py-0.5 rounded font-black cursor-pointer ${
                                              isB
                                                ? 'bg-emerald-600 text-white shadow-2xs'
                                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                            }`}
                                          >
                                            B
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleUpdateBSStatement(s.nomor_soal, stmt.id, 'kunci', 'S')
                                            }
                                            className={`px-1.5 py-0.5 rounded font-black cursor-pointer ${
                                              !isB
                                                ? 'bg-rose-600 text-white shadow-2xs'
                                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                            }`}
                                          >
                                            S
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                  <button
                                    type="button"
                                    onClick={() => handleAddBSStatement(s.nomor_soal)}
                                    className="w-full py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50 rounded border border-dashed border-emerald-300 transition-colors cursor-pointer"
                                  >
                                    + Tambah Pernyataan
                                  </button>
                                </div>
                              ) : (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1.5">
                                    {['Benar', 'Salah'].map((opt) => {
                                      const isKey = s.kunci_jawaban === opt;
                                      return (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() =>
                                            handleUpdateSoalByNum(s.nomor_soal, 'kunci_jawaban', opt)
                                          }
                                          className={`flex-1 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer border ${
                                            isKey
                                              ? opt === 'Benar'
                                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-300'
                                                : 'bg-rose-600 text-white border-rose-600 shadow-xs ring-2 ring-rose-300'
                                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                          }`}
                                        >
                                          {opt === 'Benar' ? 'B (BENAR)' : 'S (SALAH)'}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handlePresetBSStatements(s.nomor_soal, 3)}
                                    className="w-full py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50 rounded border border-dashed border-emerald-300 transition-colors cursor-pointer text-center"
                                  >
                                    + Ubah Jadi Multi-Pernyataan
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Esai */}
                          {isEs && (
                            <div className="py-1 text-center text-[11px] font-bold text-amber-800 bg-amber-50 rounded-lg border border-amber-200">
                              Koreksi Manual Guru
                            </div>
                          )}
                        </div>

                        {/* Tile Actions Footer */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveNumber(s.nomor_soal);
                              setViewMode('detail');
                            }}
                            className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Edit Detail</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDuplicateQuestion(s.nomor_soal)}
                              className="p-1 text-slate-400 hover:text-blue-600 rounded cursor-pointer"
                              title="Duplikat Soal"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(s.nomor_soal)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                              title="Hapus Soal"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW MODE 2: FORM DETAIL VIEW */}
          {/* ======================================================== */}
          {viewMode === 'detail' && (
            <div className="flex flex-col lg:flex-row gap-6 h-full">
              {/* Left Question List Navigator */}
              <div className="w-full lg:w-80 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col shrink-0">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {isGoogleMode ? 'Daftar Butir LJK' : 'Daftar Butir Soal'}
                  </span>
                  {/* Toggle Sidebar View (Togel Grid vs List) */}
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSidebarListMode('togel')}
                      className={`p-1 rounded-md transition-all cursor-pointer ${
                        sidebarListMode === 'togel'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                      title="Tampilan Kisi-kisi Nomor Togel"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidebarListMode('list')}
                      className={`p-1 rounded-md transition-all cursor-pointer ${
                        sidebarListMode === 'list'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                      title="Tampilan Daftar Rinci"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* SIDEBAR VIEW 1: TOGEL GRID MODE */}
                {sidebarListMode === 'togel' ? (
                  <div className="overflow-y-auto max-h-[520px] p-1">
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                      {filteredSoalList.map((s) => {
                        const isActive = s.nomor_soal === activeNumber;
                        const isPg = s.tipe_soal === 'pg_standard';
                        const isMc = s.tipe_soal === 'mc_kompleks';
                        const isBs = s.tipe_soal === 'benar_salah';
                        const isEs = s.tipe_soal === 'essai';
                        const hasMultiBs = isBs && Array.isArray(s.pernyataan_bs) && s.pernyataan_bs.length > 0;

                        let keyLabel = '-';
                        if (isPg) keyLabel = String(s.kunci_jawaban || '-');
                        else if (isMc) keyLabel = Array.isArray(s.kunci_jawaban) ? s.kunci_jawaban.join('') || '-' : '-';
                        else if (isBs) keyLabel = hasMultiBs ? `${s.pernyataan_bs?.length}P` : String(s.kunci_jawaban || '-')[0];
                        else if (isEs) keyLabel = 'Esai';

                        return (
                          <button
                            key={s.nomor_soal}
                            type="button"
                            onClick={() => setActiveNumber(s.nomor_soal)}
                            className={`p-1.5 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                              isActive
                                ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-400 shadow-md scale-105'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50'
                            }`}
                            title={`Soal #${s.nomor_soal} (${s.tipe_soal}) - Kunci: ${keyLabel}`}
                          >
                            <span className={`text-xs font-black ${isActive ? 'text-white' : 'text-slate-900'}`}>
                              {s.nomor_soal}
                            </span>
                            <span
                              className={`text-[9px] font-extrabold uppercase mt-0.5 truncate max-w-full px-1 rounded ${
                                isActive
                                  ? 'bg-blue-700 text-blue-100'
                                  : isPg
                                  ? 'text-blue-600'
                                  : isMc
                                  ? 'text-purple-600'
                                  : isBs
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                              }`}
                            >
                              {keyLabel}
                            </span>
                            <span
                              className={`text-[8px] font-bold mt-0.5 ${
                                isActive ? 'text-blue-200' : 'text-slate-400'
                              }`}
                            >
                              {s.bobot_nilai}p
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* SIDEBAR VIEW 2: DETAILED LIST MODE */
                  <div className="space-y-1.5 overflow-y-auto max-h-[520px] pr-1">
                    {filteredSoalList.map((s, idx) => {
                      const isActive = s.nomor_soal === activeNumber;
                      return (
                        <div
                          key={s.nomor_soal}
                          onClick={() => setActiveNumber(s.nomor_soal)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                            isActive
                              ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-400 shadow-2xs'
                              : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <span
                              className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                                isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {s.nomor_soal}
                            </span>
                            <div className="overflow-hidden">
                              <span className="text-xs font-bold text-slate-800 block truncate">
                                {isGoogleMode
                                  ? `Butir LJK #${s.nomor_soal}`
                                  : s.teks_soal
                                  ? s.teks_soal.slice(0, 25) + '...'
                                  : `Soal #${s.nomor_soal}`}
                              </span>
                              <span className="text-[10px] text-slate-500 uppercase font-semibold">
                                {s.tipe_soal.replace('_', ' ')} • {s.bobot_nilai} Poin
                                {s.tipe_soal === 'pg_standard' && (
                                  <span className="ml-1 text-blue-600 font-extrabold">
                                    [Kunci: {String(s.kunci_jawaban || '-')}]
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Reorder Buttons */}
                          <div
                            className="flex items-center gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveQuestion(idx, 'up')}
                              className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-20 cursor-pointer"
                              title="Pindah Naik"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === filteredSoalList.length - 1}
                              onClick={() => handleMoveQuestion(idx, 'down')}
                              className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-20 cursor-pointer"
                              title="Pindah Turun"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Central Question / LJK Editor Form */}
              <div className="flex-1 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 overflow-y-auto max-h-[700px]">
                {activeSoal && (
                  <>
                    {/* Header Active Soal */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg sm:text-xl font-black text-blue-700">
                          {isGoogleMode
                            ? `Butir Lembar Jawab Nomor ${activeSoal.nomor_soal}`
                            : `Butir Soal Nomor ${activeSoal.nomor_soal}`}
                        </span>
                        <span className="text-xs px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-full font-bold">
                          {activeSoal.tipe_soal === 'pg_standard' && 'Pilihan Ganda Standard (A-E)'}
                          {activeSoal.tipe_soal === 'mc_kompleks' && 'Multiple Choice Kompleks (Centang)'}
                          {activeSoal.tipe_soal === 'benar_salah' && 'Benar / Salah'}
                          {activeSoal.tipe_soal === 'essai' && 'Esai / Uraian'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDuplicateQuestion(activeSoal.nomor_soal)}
                          className="text-xs text-slate-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer flex items-center gap-1 border border-slate-200"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplikat</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(activeSoal.nomor_soal)}
                          className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer flex items-center gap-1 border border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>

                    {/* Metadata Soal (Tipe Soal & Bobot Nilai) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Tipe Model Pertanyaan / LJK
                        </label>
                        <select
                          value={activeSoal.tipe_soal}
                          onChange={(e) =>
                            handleUpdateSoalByNum(activeSoal.nomor_soal, 'tipe_soal', e.target.value)
                          }
                          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                        >
                          <option value="pg_standard">Pilihan Ganda Standard (A-E)</option>
                          <option value="mc_kompleks">Multiple Choice Kompleks (Centang Ganda)</option>
                          <option value="benar_salah">Benar / Salah</option>
                          <option value="essai">Esai / Uraian</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Bobot Nilai / Poin Soal
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={activeSoal.bobot_nilai}
                          onChange={(e) =>
                            handleUpdateSoalByNum(
                              activeSoal.nomor_soal,
                              'bobot_nilai',
                              Number(e.target.value) || 1
                            )
                          }
                          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-900"
                        />
                      </div>
                    </div>

                    {/* ONLY IN CBT MODE: Question text and Diagram URL */}
                    {!isGoogleMode && (
                      <>
                        {/* Input Teks Soal / Pertanyaan */}
                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                            <span>Teks Pertanyaan / Soal:</span>
                            <span className="text-[11px] text-slate-400 font-normal">
                              Mendukung teks bacaan, narasi soal, dan format paragraf
                            </span>
                          </label>
                          <textarea
                            rows={4}
                            value={activeSoal.teks_soal || ''}
                            onChange={(e) =>
                              handleUpdateSoalByNum(activeSoal.nomor_soal, 'teks_soal', e.target.value)
                            }
                            placeholder="Ketikkan teks pertanyaan soal secara lengkap di sini..."
                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed font-sans"
                          />
                        </div>

                        {/* Input Gambar Pendukung Soal (Opsional) */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                            <ImageIcon className="w-4 h-4 text-blue-600" />
                            <span>URL Gambar / Diagram Pendukung Soal (Opsional):</span>
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="url"
                              value={activeSoal.gambar_url || ''}
                              onChange={(e) =>
                                handleUpdateSoalByNum(activeSoal.nomor_soal, 'gambar_url', e.target.value)
                              }
                              placeholder="https://example.com/diagram_soal.png"
                              className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          {activeSoal.gambar_url && (
                            <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-xl inline-block max-w-sm">
                              <img
                                src={activeSoal.gambar_url}
                                alt="Preview Gambar Soal"
                                className="max-h-36 rounded-lg object-contain"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = 'none';
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* SECTION OPSI JAWABAN & KUNCI JAWABAN BERDASARKAN TIPE SOAL */}

                    {/* 1. PILIHAN GANDA STANDARD (A, B, C, D, E) */}
                    {activeSoal.tipe_soal === 'pg_standard' && (
                      <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            <HelpCircle className="w-4 h-4 text-blue-600" />
                            <span>
                              {isGoogleMode
                                ? 'Pilihan Kunci Jawaban Resmi LJK:'
                                : 'Pilihan Jawaban & Kunci Jawaban Resmi:'}
                            </span>
                          </label>
                          <span className="text-[11px] text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                            Klik tombol huruf (A/B/C/D/E) untuk menetapkan Kunci Jawaban
                          </span>
                        </div>

                        {/* In Google Mode, show clean compact LJK buttons */}
                        {isGoogleMode ? (
                          <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-700">
                              Kunci Benar Butir #{activeSoal.nomor_soal}:
                            </span>
                            <div className="flex items-center gap-2">
                              {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                                const isKey = activeSoal.kunci_jawaban === opt;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateSoalByNum(activeSoal.nomor_soal, 'kunci_jawaban', opt)
                                    }
                                    className={`w-12 h-12 rounded-xl text-sm font-black transition-all cursor-pointer flex items-center justify-center border ${
                                      isKey
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-400/50 scale-105'
                                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-blue-50 hover:border-blue-300'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                              const isKey = activeSoal.kunci_jawaban === opt;
                              const optText = activeSoal.opsi_teks_detail?.[opt] ?? '';

                              return (
                                <div
                                  key={opt}
                                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                                    isKey
                                      ? 'bg-blue-50/90 border-blue-500 ring-1 ring-blue-400'
                                      : 'bg-white border-slate-200 hover:border-slate-300'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateSoalByNum(activeSoal.nomor_soal, 'kunci_jawaban', opt)
                                    }
                                    className={`w-9 h-9 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center shrink-0 border ${
                                      isKey
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-blue-100'
                                    }`}
                                    title={`Klik untuk jadikan Opsi ${opt} sebagai Kunci Jawaban`}
                                  >
                                    {opt}
                                  </button>

                                  <input
                                    type="text"
                                    value={optText}
                                    onChange={(e) =>
                                      handleUpdateOptionText(activeSoal.nomor_soal, opt, e.target.value)
                                    }
                                    placeholder={`Ketikkan isi teks pilihan jawaban untuk Opsi ${opt}...`}
                                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                  />

                                  {isKey && (
                                    <span className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold shrink-0 flex items-center gap-1">
                                      <Check className="w-3 h-3" />
                                      <span>Kunci Benar</span>
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 2. MULTIPLE CHOICE KOMPLEKS (CENTANG GANDA A-E) */}
                    {activeSoal.tipe_soal === 'mc_kompleks' && (
                      <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            <HelpCircle className="w-4 h-4 text-purple-600" />
                            <span>Pilihan Kunci Ganda (MC Kompleks):</span>
                          </label>
                          <span className="text-[11px] text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                            Centang opsi yang termasuk kunci jawaban benar
                          </span>
                        </div>

                        {isGoogleMode ? (
                          <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-700">
                              Kunci Terpilih:
                            </span>
                            <div className="flex items-center gap-2">
                              {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                                const keys = Array.isArray(activeSoal.kunci_jawaban)
                                  ? activeSoal.kunci_jawaban
                                  : [];
                                const isKey = keys.includes(opt);
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      handleToggleMcKompleksKeyByNum(activeSoal.nomor_soal, opt)
                                    }
                                    className={`w-12 h-12 rounded-xl text-sm font-black transition-all cursor-pointer flex items-center justify-center border ${
                                      isKey
                                        ? 'bg-purple-600 text-white border-purple-600 shadow-md ring-2 ring-purple-400/50 scale-105'
                                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-purple-50'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                              const keys = Array.isArray(activeSoal.kunci_jawaban)
                                ? activeSoal.kunci_jawaban
                                : [];
                              const isKey = keys.includes(opt);
                              const optText = activeSoal.opsi_teks_detail?.[opt] ?? '';

                              return (
                                <div
                                  key={opt}
                                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                                    isKey
                                      ? 'bg-purple-50/90 border-purple-500 ring-1 ring-purple-400'
                                      : 'bg-white border-slate-200 hover:border-slate-300'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleMcKompleksKeyByNum(activeSoal.nomor_soal, opt)
                                    }
                                    className={`w-9 h-9 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center shrink-0 border ${
                                      isKey
                                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-purple-100'
                                    }`}
                                    title={`Klik untuk toggle centang Opsi ${opt}`}
                                  >
                                    {opt}
                                  </button>

                                  <input
                                    type="text"
                                    value={optText}
                                    onChange={(e) =>
                                      handleUpdateOptionText(activeSoal.nomor_soal, opt, e.target.value)
                                    }
                                    placeholder={`Ketikkan isi teks opsi ${opt}...`}
                                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                                  />

                                  {isKey && (
                                    <span className="px-2.5 py-1 bg-purple-600 text-white rounded-lg text-[10px] font-bold shrink-0 flex items-center gap-1">
                                      <Check className="w-3 h-3" />
                                      <span>Kunci Terpilih</span>
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. BENAR / SALAH (TRUE / FALSE) DENGAN DUKUNGAN MULTI-PERNYATAAN LENGKAP */}
                    {activeSoal.tipe_soal === 'benar_salah' && (
                      <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-200 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label className="block text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                            <HelpCircle className="w-4 h-4 text-emerald-600" />
                            <span>Konfigurasi Pernyataan & Kunci Benar / Salah:</span>
                          </label>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => handleAddBSStatement(activeSoal.nomor_soal)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>+ Tambah Pernyataan</span>
                            </button>
                            {activeSoal.pernyataan_bs && activeSoal.pernyataan_bs.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => handleClearBSStatements(activeSoal.nomor_soal)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                                title="Reset ke 1 Pertanyaan Tunggal"
                              >
                                Mode Tunggal
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handlePresetBSStatements(activeSoal.nomor_soal, 3)}
                                className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                                title="Buat 3 Pernyataan Otomatis"
                              >
                                + Preset 3 Baris
                              </button>
                            )}
                          </div>
                        </div>

                        {/* If Multi-Statement is active */}
                        {Array.isArray(activeSoal.pernyataan_bs) && activeSoal.pernyataan_bs.length > 0 ? (
                          <div className="space-y-2.5">
                            {/* Preset & Batch Toolbar */}
                            <div className="flex items-center justify-between bg-emerald-100/60 px-3 py-1.5 rounded-xl text-[11px] text-emerald-900 font-semibold flex-wrap gap-2">
                              <span>
                                Terdapat <strong>{activeSoal.pernyataan_bs.length} Pernyataan</strong> dalam nomor soal ini.
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-slate-500 font-normal">Set Semua:</span>
                                <button
                                  type="button"
                                  onClick={() => handleSetAllBSStatements(activeSoal.nomor_soal, 'B')}
                                  className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px] cursor-pointer"
                                >
                                  Semua Benar (B)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetAllBSStatements(activeSoal.nomor_soal, 'S')}
                                  className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-[10px] cursor-pointer"
                                >
                                  Semua Salah (S)
                                </button>
                              </div>
                            </div>

                            {/* Statement Items List */}
                            <div className="space-y-2">
                              {activeSoal.pernyataan_bs.map((stmt, sIdx) => {
                                const isB = stmt.kunci === 'B';
                                return (
                                  <div
                                    key={stmt.id}
                                    className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-2.5 transition-all hover:border-emerald-300"
                                  >
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center">
                                        {sIdx + 1}
                                      </span>
                                    </div>

                                    {/* Statement text input */}
                                    <input
                                      type="text"
                                      value={stmt.teks}
                                      onChange={(e) =>
                                        handleUpdateBSStatement(
                                          activeSoal.nomor_soal,
                                          stmt.id,
                                          'teks',
                                          e.target.value
                                        )
                                      }
                                      placeholder={`Tuliskan isi pernyataan ke-${sIdx + 1}...`}
                                      className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-slate-800"
                                    />

                                    {/* Kunci B / S dual buttons */}
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateBSStatement(
                                            activeSoal.nomor_soal,
                                            stmt.id,
                                            'kunci',
                                            'B'
                                          )
                                        }
                                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer border ${
                                          isB
                                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-300 scale-105'
                                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700'
                                        }`}
                                        title="Kunci: BENAR"
                                      >
                                        B (BENAR)
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateBSStatement(
                                            activeSoal.nomor_soal,
                                            stmt.id,
                                            'kunci',
                                            'S'
                                          )
                                        }
                                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer border ${
                                          !isB
                                            ? 'bg-rose-600 text-white border-rose-600 shadow-xs ring-2 ring-rose-300 scale-105'
                                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700'
                                        }`}
                                        title="Kunci: SALAH"
                                      >
                                        S (SALAH)
                                      </button>
                                    </div>

                                    {/* Action Buttons: Move & Delete */}
                                    <div className="flex items-center gap-0.5 shrink-0 justify-end">
                                      <button
                                        type="button"
                                        disabled={sIdx === 0}
                                        onClick={() =>
                                          handleMoveBSStatement(activeSoal.nomor_soal, stmt.id, 'up')
                                        }
                                        className="p-1 text-slate-400 hover:text-emerald-600 disabled:opacity-20 cursor-pointer"
                                        title="Pindah Naik"
                                      >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={sIdx === (activeSoal.pernyataan_bs?.length || 1) - 1}
                                        onClick={() =>
                                          handleMoveBSStatement(activeSoal.nomor_soal, stmt.id, 'down')
                                        }
                                        className="p-1 text-slate-400 hover:text-emerald-600 disabled:opacity-20 cursor-pointer"
                                        title="Pindah Turun"
                                      >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteBSStatement(activeSoal.nomor_soal, stmt.id)
                                        }
                                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer ml-1"
                                        title="Hapus Pernyataan Ini"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          /* Single True/False Question */
                          <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700">
                                Pilih Kunci Benar (1 Pernyataan Tunggal):
                              </span>
                              <div className="flex items-center gap-3">
                                {['Benar', 'Salah'].map((bs) => {
                                  const isSel = activeSoal.kunci_jawaban === bs;
                                  return (
                                    <button
                                      key={bs}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateSoalByNum(activeSoal.nomor_soal, 'kunci_jawaban', bs)
                                      }
                                      className={`px-5 py-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                                        isSel
                                          ? bs === 'Benar'
                                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-400/40 scale-105'
                                            : 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-400/40 scale-105'
                                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                      }`}
                                    >
                                      {bs.toUpperCase()}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                              <span>Perlu menambahkan beberapa poin pernyataan untuk nomor ini?</span>
                              <button
                                type="button"
                                onClick={() => handlePresetBSStatements(activeSoal.nomor_soal, 3)}
                                className="text-emerald-700 font-bold hover:underline cursor-pointer flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Aktifkan Mode Multi-Pernyataan</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 4. ESAI / URAIAN */}
                    {activeSoal.tipe_soal === 'essai' && (
                      <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-200/80 space-y-2">
                        <label className="block text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4 text-amber-600" />
                          <span>Tipe Soal Esai / Uraian:</span>
                        </label>
                        <p className="text-xs text-amber-800 leading-relaxed">
                          Jawaban butir esai akan dikoreksi dan dinilai secara manual oleh guru pada menu{' '}
                          <strong>Koreksi Esai Ujian</strong>.
                        </p>
                      </div>
                    )}

                    {/* ONLY IN CBT MODE: Pembahasan Soal */}
                    {!isGoogleMode && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Pembahasan Soal & Kunci (Opsional):
                        </label>
                        <textarea
                          rows={2}
                          value={activeSoal.pembahasan || ''}
                          onChange={(e) =>
                            handleUpdateSoalByNum(activeSoal.nomor_soal, 'pembahasan', e.target.value)
                          }
                          placeholder="Tuliskan ringkasan pembahasan atau rumus penyelesaian soal..."
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW MODE 3: FAST MATRIX TABLE VIEW (LJK & CBT) */}
          {/* ======================================================== */}
          {viewMode === 'matrix' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100/90 text-slate-800 font-bold border-b border-slate-200/80">
                    <tr>
                      <th className="px-4 py-3 text-center w-14">No</th>
                      {!isGoogleMode && (
                        <th className="px-4 py-3 min-w-[200px]">Teks Pertanyaan</th>
                      )}
                      <th className="px-4 py-3 w-40">Tipe Soal</th>
                      <th className="px-4 py-3 min-w-[240px]">Kunci Jawaban Resmi</th>
                      <th className="px-4 py-3 w-28">Bobot Poin</th>
                      <th className="px-4 py-3 text-center w-24">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredSoalList.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isGoogleMode ? 5 : 6}
                          className="text-center py-8 text-slate-400"
                        >
                          Tidak ada butir {isGoogleMode ? 'LJK' : 'soal'} yang sesuai dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredSoalList.map((s) => {
                        const hasMultiBs =
                          s.tipe_soal === 'benar_salah' &&
                          Array.isArray(s.pernyataan_bs) &&
                          s.pernyataan_bs.length > 0;

                        return (
                          <tr key={s.nomor_soal} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 text-center">
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-blue-50 text-blue-800 font-black text-xs border border-blue-100">
                                {s.nomor_soal}
                              </span>
                            </td>

                            {/* CBT Only question text column */}
                            {!isGoogleMode && (
                              <td className="px-4 py-3">
                                <input
                                  type="text"
                                  value={s.teks_soal || ''}
                                  onChange={(e) =>
                                    handleUpdateSoalByNum(s.nomor_soal, 'teks_soal', e.target.value)
                                  }
                                  placeholder="Teks pertanyaan..."
                                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                />
                              </td>
                            )}

                            <td className="px-4 py-3">
                              <select
                                value={s.tipe_soal}
                                onChange={(e) =>
                                  handleUpdateSoalByNum(s.nomor_soal, 'tipe_soal', e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="pg_standard">Pilihan Ganda (A-E)</option>
                                <option value="mc_kompleks">MC Kompleks</option>
                                <option value="benar_salah">Benar / Salah</option>
                                <option value="essai">Esai / Uraian</option>
                              </select>
                            </td>

                            <td className="px-4 py-3">
                              {s.tipe_soal === 'pg_standard' && (
                                <div className="flex items-center gap-1">
                                  {['A', 'B', 'C', 'D', 'E'].map((opt) => (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateSoalByNum(s.nomor_soal, 'kunci_jawaban', opt)
                                      }
                                      className={`w-7 h-7 rounded-lg text-xs font-black border cursor-pointer transition-all ${
                                        s.kunci_jawaban === opt
                                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs scale-105'
                                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  ))}
                                </div>
                              )}
                              {s.tipe_soal === 'mc_kompleks' && (
                                <div className="flex items-center gap-1">
                                  {['A', 'B', 'C', 'D', 'E'].map((opt) => {
                                    const keys = Array.isArray(s.kunci_jawaban)
                                      ? s.kunci_jawaban
                                      : [];
                                    const isSel = keys.includes(opt);
                                    return (
                                      <button
                                        key={opt}
                                        type="button"
                                        onClick={() =>
                                          handleToggleMcKompleksKeyByNum(s.nomor_soal, opt)
                                        }
                                        className={`w-7 h-7 rounded-lg text-xs font-black border cursor-pointer transition-all ${
                                          isSel
                                            ? 'bg-purple-600 text-white border-purple-600'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                              {s.tipe_soal === 'benar_salah' && (
                                <div>
                                  {hasMultiBs ? (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {s.pernyataan_bs?.map((stmt, sIdx) => {
                                        const isB = stmt.kunci === 'B';
                                        return (
                                          <button
                                            key={stmt.id}
                                            type="button"
                                            onClick={() =>
                                              handleToggleBSStatementKey(s.nomor_soal, stmt.id)
                                            }
                                            className={`px-2 py-0.5 rounded text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                                              isB
                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                                : 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
                                            }`}
                                            title={`Pernyataan ${sIdx + 1}: ${stmt.teks} (Klik untuk toggle B/S)`}
                                          >
                                            <span className="opacity-70">P{sIdx + 1}:</span>
                                            <span className="font-black">{isB ? 'B' : 'S'}</span>
                                          </button>
                                        );
                                      })}
                                      <button
                                        type="button"
                                        onClick={() => handleAddBSStatement(s.nomor_soal)}
                                        className="p-1 text-emerald-700 hover:bg-emerald-50 rounded border border-dashed border-emerald-300 text-[10px] font-bold cursor-pointer"
                                        title="Tambah Pernyataan"
                                      >
                                        +
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1">
                                      {['Benar', 'Salah'].map((opt) => (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() =>
                                            handleUpdateSoalByNum(s.nomor_soal, 'kunci_jawaban', opt)
                                          }
                                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                                            s.kunci_jawaban === opt
                                              ? opt === 'Benar'
                                                ? 'bg-emerald-600 text-white border-emerald-600'
                                                : 'bg-rose-600 text-white border-rose-600'
                                              : 'bg-white text-slate-600 border-slate-200'
                                          }`}
                                        >
                                          {opt}
                                        </button>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() => handlePresetBSStatements(s.nomor_soal, 3)}
                                        className="px-1.5 py-1 text-[10px] text-emerald-700 border border-dashed border-emerald-300 rounded hover:bg-emerald-50 cursor-pointer font-bold ml-1"
                                        title="Ubah ke Multi-Pernyataan"
                                      >
                                        + Multi
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                              {s.tipe_soal === 'essai' && (
                                <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 font-semibold">
                                  Koreksi Manual Guru
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min="1"
                                max="100"
                                value={s.bobot_nilai}
                                onChange={(e) =>
                                  handleUpdateSoalByNum(
                                    s.nomor_soal,
                                    'bobot_nilai',
                                    Number(e.target.value) || 1
                                  )
                                }
                                className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-bold text-center text-xs text-slate-900"
                              />
                            </td>

                            <td className="px-4 py-3 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateQuestion(s.nomor_soal)}
                                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                  title="Duplikat Soal"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQuestion(s.nomor_soal)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Hapus Soal"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW MODE 4: IMPORT / EXPORT JSON */}
          {/* ======================================================== */}
          {viewMode === 'json' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    Import & Export Data Lembar Jawab (Format JSON)
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Salin (Export) struktur data atau tempelkan (Import) array JSON butir soal dan kunci jawaban.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(soalList, null, 2));
                      alert('JSON berhasil disalin ke clipboard!');
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Salin JSON</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleImportJson}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Terapkan Import JSON</span>
                  </button>
                </div>
              </div>

              {jsonError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{jsonError}</span>
                </div>
              )}

              <textarea
                rows={16}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder="[ { nomor_soal: 1, tipe_soal: 'pg_standard', kunci_jawaban: 'A', bobot_nilai: 10 }, ... ]"
                className="w-full p-4 bg-slate-950 text-slate-200 font-mono text-xs rounded-2xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
              />
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 font-medium">
            Total {soalList.length} Butir {isGoogleMode ? 'Lembar Jawab' : 'Soal'} • Total Bobot:{' '}
            <strong className="text-slate-800 font-bold">{totalWeight} Poin</strong>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={() => onSave(soalList)}
              className="px-6 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
