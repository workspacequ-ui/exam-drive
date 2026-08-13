export type UserRole = 'admin' | 'guru' | 'siswa';

export type TipeMateri = 'pdf' | 'ppt' | 'video' | 'link';

export interface Materi {
  id: string;
  judul: string;
  deskripsi?: string;
  tipe_materi: TipeMateri;
  link_url: string;
  mata_pelajaran: string;
  kelas_target: string; // E.g., 'X', 'XI', 'XII', 'XII IPA 1', 'Semua Kelas'
  created_at: string;
  author_id?: string;
  author_nama?: string;
  author_role?: 'admin' | 'guru';
}

export interface KategoriUjian {
  id: string;
  nama: string;
  kode: string;
  deskripsi?: string;
  created_at: string;
}

export interface Kelas {
  id: string;
  kode: string;
  nama: string;
  tingkat?: string;
  jurusan?: string;
  wali_kelas?: string;
  deskripsi?: string;
  created_at: string;
}

export type StatusAkses = 'aktif' | 'pending';

export interface StudentAttemptSummary {
  id: string;
  ujian_id: string;
  ujian_judul: string;
  mata_pelajaran: string;
  kategori_id?: string;
  kategori_nama: string;
  kategori_kode?: string;
  kkm: number;
  total_skor: number;
  skor_objektif: number;
  skor_essai: number;
  status_essai: 'dikoreksi' | 'menunggu' | 'tanpa_essai';
  status_tuntas: 'Tuntas' | 'Remedial';
  predikat: 'A' | 'B' | 'C' | 'D';
  waktu_selesai: string;
  waktu_mulai: string;
  durasi_detik: number;
  percobaan_ke: number;
}

export interface User {
  id: string;
  nis_nip: string;
  nama: string;
  password?: string;
  role: UserRole;
  kelas?: string; // For Siswa
  mata_pelajaran?: string; // For Guru (e.g. 'Biologi', 'Matematika Peminatan')
  kelas_ajar?: string[]; // For Guru (e.g. ['X IPA 1', 'XI IPA 1', 'XII IPA 1'])
  is_wali_kelas?: boolean; // For Guru
  wali_kelas_di?: string; // For Guru (e.g. 'X IPA 1')
  gelar?: string; // For Guru (e.g. 'S.Pd.', 'M.Si.', 'M.Pd.')
  pendidikan_terakhir?: string; // For Guru
  email?: string;
  nomor_telepon?: string;
  status_akses?: StatusAkses;
  tags?: string[];
  foto_profil?: string;
  created_at: string;
  // Admin specific fields
  is_master_admin?: boolean;
  jabatan_admin?: string; // E.g., 'Master Administrator / Kepala Sekolah', 'Admin IT & Server CBT', 'Wakil Kurikulum'
  hak_akses_admin?: string[]; // E.g., ['kelola_admin', 'kelola_ujian', 'kelola_guru', 'kelola_siswa', 'kelola_materi', 'laporan_nilai', 'marketplace', 'pengaturan_sistem']
  terakhir_login?: string;
  // Enriched exam stats for students
  total_ujian_diikuti?: number;
  rata_rata_nilai?: number;
  riwayat_terakhir?: StudentAttemptSummary | RiwayatPercobaan;
  riwayat_list?: StudentAttemptSummary[];
  daftar_kategori?: string[];
  jumlah_tuntas?: number;
  jumlah_remedial?: number;
}

export type TipeSoal = 'pg_standard' | 'benar_salah' | 'mc_kompleks' | 'essai';

export interface PernyataanBS {
  id: string;
  teks: string;
  kunci: 'B' | 'S';
}

export interface Soal {
  id: string;
  ujian_id: string;
  nomor_soal: number;
  tipe_soal: TipeSoal;
  teks_soal?: string;
  gambar_url?: string;
  opsi_jawaban?: string[]; // E.g., ['A', 'B', 'C', 'D', 'E']
  opsi_teks_detail?: Record<string, string>; // E.g., { 'A': 'Opsi Pertama', 'B': 'Opsi Kedua' }
  kunci_jawaban?: string | string[] | Record<string, 'B' | 'S'>; // Single string for PG/BS, array for MC Kompleks, or map statement_id -> B/S
  pernyataan_bs?: PernyataanBS[]; // Multi statements for Benar/Salah
  bobot_nilai: number;
  rubrik_essai?: string;
  pembahasan?: string;
}

export type ModelUjian = 'cbt' | 'google';

export interface Ujian {
  id: string;
  judul: string;
  model_ujian?: ModelUjian; // 'cbt' (CBT Interaktif / LJK Digital) | 'google' (Google Drive / Form)
  kategori_id?: string;
  kategori_nama?: string;
  mata_pelajaran: string;
  kelas_target: string; // E.g., 'XII IPA 1', 'Semua Kelas'
  durasi_menit: number;
  drive_pdf_url: string;
  token: string;
  token_mode?: 'public' | 'private'; // 'public' direct access, 'private' requires token
  max_attempts: number; // 1, 2, 3, or -1 for Unlimited
  total_soal: number;
  kkm?: number; // Kriteria Ketuntasan Minimal (Default 75)
  status: 'aktif' | 'nonaktif' | 'arsip';
  is_archived?: boolean;
  archived_at?: string;
  archived_reason?: string;
  author_id?: string;
  author_nama?: string;
  author_role?: 'admin' | 'guru';
  created_at: string;
  list_soal: Soal[];
}

export interface JawabanItem {
  nomor_soal: number;
  tipe_soal: TipeSoal;
  jawaban: string | string[] | Record<string, string>; // User's answer
  ragu_ragu?: boolean;
}

export interface CatatEssaiItem {
  poin: number;
  catatan?: string;
}

export interface RiwayatPercobaan {
  id: string;
  ujian_id: string;
  siswa_id: string;
  siswa_nama: string;
  siswa_nis: string;
  siswa_kelas: string;
  percobaan_ke: number;
  jawaban: Record<number, JawabanItem>; // Key is nomor_soal
  skor_objektif: number;
  total_skor_objektif_maks: number;
  skor_essai: number;
  total_skor_essai_maks: number;
  total_skor: number; // Combined score
  kkm?: number; // Snapshot KKM saat pengerjaan / evaluasi
  catatan_guru?: string;
  status_essai: 'dikoreksi' | 'menunggu' | 'tanpa_essai';
  catat_essai?: Record<number, CatatEssaiItem>; // Key is nomor_soal
  waktu_mulai: string;
  waktu_selesai: string;
  durasi_detik: number;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

export interface ProdukMarketplace {
  id: string;
  nama: string;
  harga: number;
  deskripsi?: string;
  kategori?: string;
  foto_url?: string;
  link_pembelian?: string;
  stok?: number;
}

export interface MarketplaceConfig {
  nama_toko: string;
  deskripsi_toko: string;
  banner_url?: string;
  link_toko: string;
  whatsapp_kontak?: string;
  lokasi?: string;
  kategori_list?: string[];
  tampilkan_di_sidebar?: boolean;
  produk_list: ProdukMarketplace[];
}

export interface ProgramUnggulan {
  id: string;
  judul: string;
  subjudul?: string;
  kategori: string; // 'SNBT', 'TKA', 'SUKSES UJIAN', 'LOLOS PTN', 'SEKOLAH IMPIAN', dll.
  badge?: string; // e.g. '🔥 Terpopuler', '⭐ Teruji', '🚀 Akselerasi'
  deskripsi: string;
  gambar_url: string;
  fitur?: string[];
  link_pendaftaran?: string;
  teks_tombol?: string;
  status_aktif: boolean;
  urutan: number;
  warna_tema?: string; // e.g. 'from-blue-600 to-indigo-700'
  created_at?: string;
  updated_at?: string;
}

export interface KategoriProgramUnggulan {
  id: string;
  nama: string;
  deskripsi?: string;
  urutan: number;
  status_aktif: boolean;
  warna_badge?: string;
  created_at?: string;
  updated_at?: string;
}
