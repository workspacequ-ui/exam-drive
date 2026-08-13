import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { INITIAL_KATEGORI, INITIAL_KATEGORI_PROGRAM_UNGGULAN, INITIAL_KELAS, INITIAL_MATERI, INITIAL_PROGRAM_UNGGULAN, INITIAL_RIWAYAT, INITIAL_UJIANS, INITIAL_USERS } from './src/lib/initialData';
import { evaluateObjectiveAnswers } from './src/lib/utils';
import { KategoriProgramUnggulan, KategoriUjian, Kelas, Materi, ProgramUnggulan, RiwayatPercobaan, Ujian, User } from './src/types';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // In-memory persistent state (seeded with initialData)
  let users: User[] = [...INITIAL_USERS];
  let kelases: Kelas[] = [...INITIAL_KELAS];
  let kategoris: KategoriUjian[] = [...INITIAL_KATEGORI];
  let materis: Materi[] = [...INITIAL_MATERI];
  let ujians: Ujian[] = [...INITIAL_UJIANS];
  let riwayats: RiwayatPercobaan[] = [...INITIAL_RIWAYAT];
  let programUnggulan: ProgramUnggulan[] = [...INITIAL_PROGRAM_UNGGULAN];
  let kategoriProgramUnggulan: KategoriProgramUnggulan[] = [...INITIAL_KATEGORI_PROGRAM_UNGGULAN];
  let gasWebAppUrl: string = process.env.GAS_WEBAPP_URL || '';
  let masterSpreadsheetId: string = process.env.MASTER_SPREADSHEET_ID || '';

  let marketplace = {
    nama_toko: 'Toko Sekolah & Koperasi Siswa CBT',
    deskripsi_toko: 'Pusat belanja kebutuhan sekolah, seragam, modul latihan ujian, alat tulis, dan karya kewirausahaan siswa.',
    banner_url: 'https://images.unsplash.com/photo-1556742049-0a670f4a4591?auto=format&fit=crop&q=80&w=1200',
    link_toko: 'https://tokopedia.com',
    whatsapp_kontak: '6281234567890',
    lokasi: 'Gedung Koperasi & Kantin Sekolah Lantai 1',
    kategori_list: ['Seragam', 'Modul Pembelajaran', 'Alat Tulis', 'Atribut Sekolah', 'Lainnya'],
    tampilkan_di_sidebar: true,
    produk_list: [
      {
        id: 'prod-1',
        nama: 'Seragam Batik Sekolah Exclusive',
        harga: 125000,
        deskripsi: 'Bahan katun adem, lembut, jahitan rapi untuk kegiatan harian siswa.',
        kategori: 'Seragam',
        foto_url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600',
        link_pembelian: 'https://tokopedia.com',
        stok: 50,
      },
      {
        id: 'prod-2',
        nama: 'Buku Modul Latihan Ujian CBT & UTBK 2026',
        harga: 75000,
        deskripsi: 'Kumpulan soal latihan terlengkap beserta pembahasan dan simulasi CBT.',
        kategori: 'Modul Pembelajaran',
        foto_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600',
        link_pembelian: 'https://shopee.co.id',
        stok: 100,
      },
      {
        id: 'prod-3',
        nama: 'CBT Exam Stationary Kit (Pena + Binder)',
        harga: 35000,
        deskripsi: 'Paket perlengkapan ujian lengkap dengan binder catat rangkuman.',
        kategori: 'Alat Tulis',
        foto_url: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&q=80&w=600',
        link_pembelian: 'https://wa.me/6281234567890',
        stok: 75,
      }
    ]
  };

  // --- API ENDPOINTS ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // System Configuration (Google Apps Script Web App URL & Master Spreadsheet ID)
  app.get('/api/config/system', (req, res) => {
    res.json({
      success: true,
      gas_webapp_url: gasWebAppUrl,
      master_spreadsheet_id: masterSpreadsheetId,
    });
  });

  app.post('/api/config/system', (req, res) => {
    const { gas_webapp_url, master_spreadsheet_id } = req.body;
    if (typeof gas_webapp_url === 'string') {
      gasWebAppUrl = gas_webapp_url.trim();
    }
    if (typeof master_spreadsheet_id === 'string') {
      masterSpreadsheetId = master_spreadsheet_id.trim();
    }
    res.json({
      success: true,
      message: 'Konfigurasi integrasi Google Apps Script & Spreadsheet berhasil disimpan di server.',
      config: {
        gas_webapp_url: gasWebAppUrl,
        master_spreadsheet_id: masterSpreadsheetId,
      },
    });
  });

  // System Data Synchronization & Reset
  app.post('/api/system/sync', (req, res) => {
    users = [...INITIAL_USERS];
    kelases = [...INITIAL_KELAS];
    kategoris = [...INITIAL_KATEGORI];
    materis = [...INITIAL_MATERI];
    ujians = [...INITIAL_UJIANS];
    riwayats = [...INITIAL_RIWAYAT];
    programUnggulan = [...INITIAL_PROGRAM_UNGGULAN];

    const guruList = users.filter((u) => u.role === 'guru').map((g) => ({
      id: g.id,
      nama: g.nama,
      nip: g.nis_nip,
      email: g.email,
      mapel: g.mata_pelajaran,
      wali_kelas: g.wali_kelas_di,
      kelas_ajar: g.kelas_ajar,
    }));

    res.json({
      success: true,
      message: 'Data sistem, akun Guru, Siswa, Kelas, Ujian, dan Program Unggulan berhasil disinkronkan ke kondisi prima.',
      stats: {
        total_users: users.length,
        total_guru: guruList.length,
        total_siswa: users.filter((u) => u.role === 'siswa').length,
        total_kelas: kelases.length,
        total_ujian: ujians.length,
        total_materi: materis.length,
        total_program_unggulan: programUnggulan.length,
      },
      guru_sample: guruList,
    });
  });

  // 1. AUTH LOGIN (Email / NIS / NIP & Password min 6 char)
  app.post('/api/auth/login', (req, res) => {
    const { nis_nip, email, password } = req.body;
    const rawIdentifier = String(email || nis_nip || '').trim();

    if (!rawIdentifier) {
      return res.status(400).json({ message: 'Email Guru/Siswa atau NIP/NIS wajib diisi' });
    }

    const pass = String(password || '').trim();
    if (!pass || pass.length < 6) {
      return res.status(400).json({ message: 'Password harus minimal 6 karakter' });
    }

    const term = rawIdentifier.toLowerCase();
    const cleanDigits = rawIdentifier.replace(/\D/g, '');

    const found = users.find((u) => {
      // Check password first
      if (u.password !== pass) return false;

      const userEmail = (u.email || '').toLowerCase().trim();
      const userNisNip = (u.nis_nip || '').toLowerCase().trim();
      const userDigits = userNisNip.replace(/\D/g, '');

      // Direct email or NIS/NIP match
      if (userEmail === term || userNisNip === term) return true;

      // Digits match for NIP / NIS
      if (cleanDigits && userDigits && cleanDigits === userDigits) return true;

      // Handle Teacher Email Aliases for Demo & Real usage
      if (u.role === 'guru') {
        if (userEmail.includes('endang') && (term.includes('endang.biologi') || term.includes('endang.guru') || term.startsWith('endang@'))) return true;
        if (userEmail.includes('bambang') && (term.includes('bambang.mtk') || term.includes('bambang.guru') || term.startsWith('bambang@'))) return true;
        if (userEmail.includes('nurul') && (term.includes('nurul.fisika') || term.includes('nurul.guru') || term.startsWith('nurul@'))) return true;
        if (userEmail.includes('ahmadyani') && (term.includes('ahmadyani.guru') || term.includes('ahmadyani.sosiologi'))) return true;
        if (userEmail.includes('sriwahyuni') && (term.includes('sriwahyuni.guru') || term.includes('sriwahyuni.kimia'))) return true;
      }

      // Handle Admin Email / alias / NIP
      if (u.role === 'admin') {
        if (
          userEmail === term ||
          userNisNip === term ||
          (userDigits && cleanDigits === userDigits) ||
          term.includes('admin') ||
          (u.nama && u.nama.toLowerCase().includes(term)) ||
          userEmail.includes(term)
        ) {
          return true;
        }
      }

      return false;
    });

    if (!found) {
      return res.status(401).json({ message: 'Email/NIP/NIS atau Password salah! Periksa kembali kredensial akun Anda.' });
    }

    // Check admin access status (pending / nonaktif)
    if (found.role === 'admin' && found.status_akses === 'pending') {
      return res.status(403).json({
        success: false,
        status_akses: 'pending',
        message: 'Akun Administrator Anda dinonaktifkan oleh Master Admin. Hubungi Master Administrator untuk mengaktifkan kembali akun Anda.',
      });
    }

    // Check student access status (pending vs active)
    if (found.role === 'siswa' && found.status_akses === 'pending') {
      return res.status(403).json({
        success: false,
        status_akses: 'pending',
        message: 'Akun Anda saat ini berstatus PENDING (Menunggu Aktivasi Admin). Silakan hubungi admin sekolah atau guru Anda untuk mengaktifkan akun sebelum dapat login.',
        user: {
          id: found.id,
          nis_nip: found.nis_nip,
          nama: found.nama,
          email: found.email,
          kelas: found.kelas,
          status_akses: 'pending',
        }
      });
    }

    // Hide password in response
    const { password: _, ...userWithoutPass } = found;
    return res.json({ success: true, user: userWithoutPass });
  });

  // 1.1 AUTH REGISTER (Siswa Baru -> Default status: 'pending')
  app.post('/api/auth/register', (req, res) => {
    const { nis_nip, nama, password, kelas, email, nomor_telepon } = req.body;

    if (!nama || !String(nama).trim()) {
      return res.status(400).json({ message: 'Nama Lengkap siswa wajib diisi' });
    }

    if (!nis_nip || !String(nis_nip).trim()) {
      return res.status(400).json({ message: 'Nomor Induk Siswa (NIS) wajib diisi' });
    }

    const cleanEmail = email ? String(email).trim().toLowerCase() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({ message: 'Email aktif wajib diisi dengan format yang valid (contoh: siswa@email.com)' });
    }

    const cleanPass = String(password || '');
    if (!cleanPass || cleanPass.length < 6) {
      return res.status(400).json({ message: 'Password minimal harus 6 karakter' });
    }

    const cleanNis = String(nis_nip).trim();
    const cleanNama = String(nama).trim();

    // Check if NIS already registered
    const existingNis = users.find(
      (u) => u.nis_nip.toLowerCase().trim() === cleanNis.toLowerCase()
    );
    if (existingNis) {
      return res.status(400).json({
        message: `NIS '${cleanNis}' sudah terdaftar dalam sistem. Silakan gunakan NIS Anda yang sesuai atau hubungi admin.`,
      });
    }

    // Check if email already registered
    const existingEmail = users.find(
      (u) => u.email && u.email.toLowerCase().trim() === cleanEmail
    );
    if (existingEmail) {
      return res.status(400).json({
        message: `Email '${cleanEmail}' sudah terdaftar. Silakan gunakan email lain atau masuk ke akun Anda.`,
      });
    }

    // Create new student with DEFAULT STATUS 'pending'
    const newUser: User = {
      id: `u-${Date.now()}`,
      nis_nip: cleanNis,
      nama: cleanNama,
      email: cleanEmail,
      nomor_telepon: nomor_telepon ? String(nomor_telepon).trim() : undefined,
      password: cleanPass,
      role: 'siswa',
      kelas: kelas ? String(kelas).trim() : 'XII IPA 1',
      status_akses: 'pending', // DEFAULT PENDING
      tags: ['Reguler', 'Pendaftar Baru', 'Registrasi Mandiri'],
      created_at: new Date().toISOString(),
    };

    users.push(newUser);

    // Return created user without password
    const { password: _, ...userWithoutPass } = newUser;
    return res.status(201).json({
      success: true,
      message: 'Registrasi akun siswa berhasil! Akun Anda saat ini berstatus PENDING dan sedang menunggu aktivasi oleh admin sekolah.',
      user: userWithoutPass,
    });
  });

  // 2. DASHBOARD STATS (Admin)
  app.get('/api/stats', (req, res) => {
    const siswaList = users.filter((u) => u.role === 'siswa');
    const guruList = users.filter((u) => u.role === 'guru');
    const adminList = users.filter((u) => u.role === 'admin');
    const totalSiswa = siswaList.length;
    const siswaAktif = siswaList.filter((u) => u.status_akses !== 'pending').length;
    const siswaPending = siswaList.filter((u) => u.status_akses === 'pending').length;
    const totalGuru = guruList.length;
    const guruAktif = guruList.filter((u) => u.status_akses !== 'pending').length;
    const totalWaliKelas = guruList.filter((u) => u.is_wali_kelas).length;
    const totalAdmin = adminList.length;
    const adminAktif = adminList.filter((u) => u.status_akses !== 'pending').length;
    const totalMasterAdmin = adminList.filter((u) => u.is_master_admin).length;
    const ujianAktif = ujians.filter((u) => !u.is_archived && u.status === 'aktif').length;
    const totalUjian = ujians.filter((u) => !u.is_archived && u.status !== 'arsip').length;
    const totalArsip = ujians.filter((u) => u.is_archived || u.status === 'arsip').length;
    const totalKategori = kategoris.length;
    const totalMateri = materis.length;
    const totalPercobaan = riwayats.length;
    const totalProgramUnggulan = programUnggulan.length;
    const programUnggulanAktif = programUnggulan.filter((p) => p.status_aktif).length;

    res.json({
      totalSiswa,
      siswaAktif,
      siswaPending,
      totalGuru,
      guruAktif,
      totalWaliKelas,
      totalAdmin,
      adminAktif,
      totalMasterAdmin,
      ujianAktif,
      totalUjian,
      totalArsip,
      totalKategori,
      totalMateri,
      totalPercobaan,
      totalProgramUnggulan,
      programUnggulanAktif,
    });
  });

  // 2.1 DATA ADMIN MANAGEMENT (CRUD & MASTER ADMIN AUTHORIZATION)
  app.get('/api/admin/users', (req, res) => {
    const { search, status, level } = req.query;
    let adminList = users.filter((u) => u.role === 'admin');

    if (search) {
      const q = String(search).toLowerCase().trim();
      adminList = adminList.filter((a) =>
        a.nama.toLowerCase().includes(q) ||
        a.nis_nip.toLowerCase().includes(q) ||
        (a.email && a.email.toLowerCase().includes(q)) ||
        (a.jabatan_admin && a.jabatan_admin.toLowerCase().includes(q)) ||
        (Array.isArray(a.tags) && a.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }

    if (status && status !== 'semua') {
      adminList = adminList.filter((a) => (a.status_akses || 'aktif') === status);
    }

    if (level === 'master') {
      adminList = adminList.filter((a) => a.is_master_admin === true);
    } else if (level === 'staff') {
      adminList = adminList.filter((a) => !a.is_master_admin);
    }

    const allAdmins = users.filter((u) => u.role === 'admin');
    const totalMasterAdmin = allAdmins.filter((a) => a.is_master_admin).length;
    const totalStaffAdmin = allAdmins.filter((a) => !a.is_master_admin).length;
    const totalAktif = allAdmins.filter((a) => (a.status_akses || 'aktif') === 'aktif').length;
    const totalPending = allAdmins.filter((a) => a.status_akses === 'pending').length;

    res.json({
      admins: adminList,
      stats: {
        total: allAdmins.length,
        total_master_admin: totalMasterAdmin,
        total_staff_admin: totalStaffAdmin,
        total_aktif: totalAktif,
        total_pending: totalPending,
      },
    });
  });

  app.post('/api/admin/users', (req, res) => {
    const {
      nis_nip,
      nama,
      email,
      nomor_telepon,
      password,
      is_master_admin,
      jabatan_admin,
      hak_akses_admin,
      tags,
      status_akses,
    } = req.body;

    if (!nis_nip || !String(nis_nip).trim()) {
      return res.status(400).json({ message: 'NIP / Username Admin wajib diisi' });
    }
    if (!nama || !String(nama).trim()) {
      return res.status(400).json({ message: 'Nama Lengkap Admin wajib diisi' });
    }

    const cleanNip = String(nis_nip).trim();
    const existingNip = users.find((u) => u.nis_nip.toLowerCase() === cleanNip.toLowerCase());
    if (existingNip) {
      return res.status(400).json({ message: `NIP / Username '${cleanNip}' sudah digunakan oleh pengguna lain` });
    }

    const cleanNama = String(nama).trim();
    const cleanEmail = email && String(email).trim()
      ? String(email).trim().toLowerCase()
      : `${cleanNama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@admin.sekolah.sch.id`;

    const existingEmail = users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);
    if (existingEmail) {
      return res.status(400).json({ message: `Email '${cleanEmail}' sudah terdaftar dalam sistem` });
    }

    const cleanPass = password && String(password).trim() ? String(password).trim() : 'admin123';
    if (cleanPass.length < 6) {
      return res.status(400).json({ message: 'Password minimal 6 karakter' });
    }

    let parsedTags: string[] = ['Administrator'];
    if (is_master_admin) {
      parsedTags.push('Master Admin');
    }
    if (Array.isArray(tags)) {
      parsedTags = Array.from(new Set([...parsedTags, ...tags.map((t) => String(t).trim()).filter(Boolean)]));
    }

    const defaultHakAkses = is_master_admin
      ? ['kelola_admin', 'kelola_ujian', 'kelola_guru', 'kelola_siswa', 'kelola_kelas', 'kelola_materi', 'laporan_nilai', 'marketplace', 'pengaturan_sistem']
      : ['kelola_ujian', 'kelola_guru', 'kelola_siswa', 'kelola_materi', 'laporan_nilai'];

    const newAdmin: User = {
      id: `u-admin-${Date.now()}`,
      nis_nip: cleanNip,
      nama: cleanNama,
      email: cleanEmail,
      nomor_telepon: nomor_telepon ? String(nomor_telepon).trim() : undefined,
      password: cleanPass,
      role: 'admin',
      is_master_admin: Boolean(is_master_admin),
      jabatan_admin: jabatan_admin ? String(jabatan_admin).trim() : (is_master_admin ? 'Master Administrator' : 'Staff Admin CBT'),
      hak_akses_admin: Array.isArray(hak_akses_admin) && hak_akses_admin.length > 0 ? hak_akses_admin : defaultHakAkses,
      status_akses: status_akses === 'pending' ? 'pending' : 'aktif',
      tags: parsedTags,
      created_at: new Date().toISOString(),
    };

    users.unshift(newAdmin);
    res.status(201).json({
      success: true,
      message: `Akun Admin "${cleanNama}" (${newAdmin.is_master_admin ? 'Master Admin' : 'Staff Admin'}) berhasil ditambahkan!`,
      admin: newAdmin,
    });
  });

  app.put('/api/admin/users/:id', (req, res) => {
    const { id } = req.params;
    const index = users.findIndex((u) => u.id === id && u.role === 'admin');
    if (index === -1) {
      return res.status(404).json({ message: 'Data Admin tidak ditemukan' });
    }

    const currentAdmin = users[index];
    const {
      nis_nip,
      nama,
      email,
      nomor_telepon,
      password,
      is_master_admin,
      jabatan_admin,
      hak_akses_admin,
      tags,
      status_akses,
    } = req.body;

    const isRequesterMaster = req.headers['x-user-is-master'] === 'true' || req.body.is_requester_master === true;
    const newIsMaster = is_master_admin !== undefined ? (isRequesterMaster ? Boolean(is_master_admin) : currentAdmin.is_master_admin) : currentAdmin.is_master_admin;

    // Safety: If demoting from Master Admin, ensure at least one OTHER master admin exists
    if (currentAdmin.is_master_admin && !newIsMaster) {
      const otherMasterCount = users.filter((u) => u.role === 'admin' && u.id !== id && u.is_master_admin).length;
      if (otherMasterCount === 0) {
        return res.status(400).json({
          message: 'Gagal mengubah peran! Sistem harus memiliki minimal satu Master Administrator aktif.',
        });
      }
    }

    // Safety: If deactivating admin that is the only master admin
    if (status_akses === 'pending' && currentAdmin.is_master_admin) {
      const otherActiveMasterCount = users.filter(
        (u) => u.role === 'admin' && u.id !== id && u.is_master_admin && u.status_akses !== 'pending'
      ).length;
      if (otherActiveMasterCount === 0) {
        return res.status(400).json({
          message: 'Tidak dapat menonaktifkan satu-satunya Master Administrator yang aktif.',
        });
      }
    }

    if (nis_nip && String(nis_nip).trim() !== currentAdmin.nis_nip) {
      const existing = users.find((u) => u.id !== id && u.nis_nip.toLowerCase() === String(nis_nip).trim().toLowerCase());
      if (existing) {
        return res.status(400).json({ message: `NIP / Username '${nis_nip}' sudah digunakan oleh akun lain` });
      }
    }

    let parsedTags = currentAdmin.tags || ['Administrator'];
    if (Array.isArray(tags)) {
      parsedTags = tags.map((t) => String(t).trim()).filter(Boolean);
    }

    let newPassword = currentAdmin.password;
    if (password && String(password).trim()) {
      if (String(password).trim().length < 6) {
        return res.status(400).json({ message: 'Password baru minimal 6 karakter' });
      }
      newPassword = String(password).trim();
    }

    // Only Master Admin can modify hak_akses_admin
    const targetHakAkses = isRequesterMaster && Array.isArray(hak_akses_admin)
      ? hak_akses_admin
      : currentAdmin.hak_akses_admin;

    const updatedAdmin: User = {
      ...currentAdmin,
      nis_nip: nis_nip ? String(nis_nip).trim() : currentAdmin.nis_nip,
      nama: nama ? String(nama).trim() : currentAdmin.nama,
      email: email !== undefined ? String(email).trim().toLowerCase() : currentAdmin.email,
      nomor_telepon: nomor_telepon !== undefined ? (nomor_telepon ? String(nomor_telepon).trim() : undefined) : currentAdmin.nomor_telepon,
      password: newPassword,
      is_master_admin: newIsMaster,
      jabatan_admin: jabatan_admin !== undefined ? String(jabatan_admin).trim() : currentAdmin.jabatan_admin,
      hak_akses_admin: targetHakAkses,
      status_akses: status_akses !== undefined ? (status_akses === 'pending' ? 'pending' : 'aktif') : currentAdmin.status_akses,
      tags: parsedTags,
    };

    users[index] = updatedAdmin;
    res.json({
      success: true,
      message: `Data Admin "${updatedAdmin.nama}" berhasil diperbarui`,
      admin: updatedAdmin,
    });
  });

  // Dedicated endpoint: Hanya Master Admin yang dapat mengatur hak akses modul aplikasi
  app.patch('/api/admin/users/:id/hak-akses', (req, res) => {
    const { id } = req.params;
    const isRequesterMaster = req.headers['x-user-is-master'] === 'true' || req.body.is_requester_master === true;

    if (!isRequesterMaster) {
      return res.status(403).json({
        message: 'Akses Ditolak! Hanya Master Administrator yang berwenang mengatur hak akses modul aplikasi.',
      });
    }

    const index = users.findIndex((u) => u.id === id && u.role === 'admin');
    if (index === -1) {
      return res.status(404).json({ message: 'Data Admin tidak ditemukan' });
    }

    const { hak_akses_admin } = req.body;
    if (!Array.isArray(hak_akses_admin)) {
      return res.status(400).json({ message: 'Format hak akses modul tidak valid (harus array string)' });
    }

    const currentAdmin = users[index];
    users[index] = {
      ...currentAdmin,
      hak_akses_admin: hak_akses_admin,
    };

    res.json({
      success: true,
      message: `Hak akses modul aplikasi untuk "${currentAdmin.nama}" (${hak_akses_admin.length} modul) berhasil diperbarui oleh Master Administrator!`,
      admin: users[index],
    });
  });

  app.delete('/api/admin/users/:id', (req, res) => {
    const { id } = req.params;
    const targetAdmin = users.find((u) => u.id === id && u.role === 'admin');
    if (!targetAdmin) {
      return res.status(404).json({ message: 'Data Admin tidak ditemukan' });
    }

    // Safety: Cannot delete if target is master admin and no other master admin exists
    if (targetAdmin.is_master_admin) {
      const remainingMasters = users.filter((u) => u.role === 'admin' && u.id !== id && u.is_master_admin).length;
      if (remainingMasters === 0) {
        return res.status(400).json({
          message: 'Tidak dapat menghapus satu-satunya Master Administrator dalam sistem. Tentukan Master Admin lain terlebih dahulu.',
        });
      }
    }

    users = users.filter((u) => u.id !== id);
    res.json({
      success: true,
      message: `Akun Administrator "${targetAdmin.nama}" berhasil dihapus`,
    });
  });

  app.patch('/api/admin/users/:id/status', (req, res) => {
    const { id } = req.params;
    const index = users.findIndex((u) => u.id === id && u.role === 'admin');
    if (index === -1) {
      return res.status(404).json({ message: 'Data Admin tidak ditemukan' });
    }

    const currentAdmin = users[index];
    const targetStatus = req.body.status_akses || (currentAdmin.status_akses === 'pending' ? 'aktif' : 'pending');

    // Safety: If deactivating the only active master admin
    if (targetStatus === 'pending' && currentAdmin.is_master_admin) {
      const otherActiveMasters = users.filter(
        (u) => u.role === 'admin' && u.id !== id && u.is_master_admin && u.status_akses !== 'pending'
      ).length;
      if (otherActiveMasters === 0) {
        return res.status(400).json({
          message: 'Tidak dapat menonaktifkan satu-satunya Master Administrator yang aktif.',
        });
      }
    }

    users[index] = {
      ...currentAdmin,
      status_akses: targetStatus,
    };

    res.json({
      success: true,
      message: `Status akun Admin "${currentAdmin.nama}" berhasil diubah menjadi ${targetStatus.toUpperCase()}`,
      admin: users[index],
    });
  });

  app.patch('/api/admin/users/:id/master-toggle', (req, res) => {
    const { id } = req.params;
    const index = users.findIndex((u) => u.id === id && u.role === 'admin');
    if (index === -1) {
      return res.status(404).json({ message: 'Data Admin tidak ditemukan' });
    }

    const currentAdmin = users[index];
    const newIsMaster = !currentAdmin.is_master_admin;

    if (currentAdmin.is_master_admin && !newIsMaster) {
      const remainingMasters = users.filter((u) => u.role === 'admin' && u.id !== id && u.is_master_admin).length;
      if (remainingMasters === 0) {
        return res.status(400).json({
          message: 'Sistem harus memiliki minimal satu Master Administrator.',
        });
      }
    }

    const currentTags = currentAdmin.tags || [];
    let updatedTags = [...currentTags];
    if (newIsMaster && !updatedTags.includes('Master Admin')) {
      updatedTags.unshift('Master Admin');
    } else if (!newIsMaster) {
      updatedTags = updatedTags.filter((t) => t !== 'Master Admin' && t !== 'Super Admin');
    }

    users[index] = {
      ...currentAdmin,
      is_master_admin: newIsMaster,
      tags: updatedTags,
    };

    res.json({
      success: true,
      message: `Peran Master Admin untuk "${currentAdmin.nama}" ${newIsMaster ? 'diaktifkan (Akses Penuh CRUD)' : 'dinonaktifkan'}`,
      admin: users[index],
    });
  });

  app.post('/api/admin/users/:id/reset-password', (req, res) => {
    const { id } = req.params;
    const { new_password } = req.body;
    const index = users.findIndex((u) => u.id === id && u.role === 'admin');
    if (index === -1) {
      return res.status(404).json({ message: 'Data Admin tidak ditemukan' });
    }

    const passToSet = new_password && String(new_password).trim() ? String(new_password).trim() : 'admin123';
    if (passToSet.length < 6) {
      return res.status(400).json({ message: 'Password minimal 6 karakter' });
    }

    users[index] = {
      ...users[index],
      password: passToSet,
    };

    res.json({
      success: true,
      message: `Password akun Admin "${users[index].nama}" berhasil direset menjadi "${passToSet}"`,
      password: passToSet,
    });
  });

  // 2.2 GURU MANAGEMENT & CLASS INTEGRATION (CRUD & STATS)
  app.get('/api/guru', (req, res) => {
    const search = req.query.search ? String(req.query.search).toLowerCase().trim() : '';
    const mapelFilter = req.query.mapel as string;
    const waliKelasFilter = req.query.wali_kelas as string;

    let guruList = users.filter((u) => u.role === 'guru');

    if (search) {
      guruList = guruList.filter((g) =>
        g.nama.toLowerCase().includes(search) ||
        g.nis_nip.toLowerCase().includes(search) ||
        (g.email && g.email.toLowerCase().includes(search)) ||
        (g.mata_pelajaran && g.mata_pelajaran.toLowerCase().includes(search)) ||
        (Array.isArray(g.kelas_ajar) && g.kelas_ajar.some((k) => k.toLowerCase().includes(search)))
      );
    }

    if (mapelFilter && mapelFilter !== 'semua' && mapelFilter !== 'all') {
      guruList = guruList.filter((g) => g.mata_pelajaran === mapelFilter);
    }

    if (waliKelasFilter === 'ya') {
      guruList = guruList.filter((g) => g.is_wali_kelas);
    } else if (waliKelasFilter === 'tidak') {
      guruList = guruList.filter((g) => !g.is_wali_kelas);
    }

    const result = guruList.map((g) => {
      const rawKelasAjar = Array.isArray(g.kelas_ajar) && g.kelas_ajar.length > 0 
        ? g.kelas_ajar 
        : (g.wali_kelas_di ? [g.wali_kelas_di] : []);
      
      const siswaDiampu = users.filter((u) => 
        u.role === 'siswa' && 
        u.kelas && 
        rawKelasAjar.some((cls) => cls.toLowerCase() === u.kelas?.toLowerCase())
      );
      
      const ujianDibuat = ujians.filter((u) => 
        u.author_id === g.id || 
        u.author_nama === g.nama || 
        (g.mata_pelajaran && u.mata_pelajaran.toLowerCase() === g.mata_pelajaran.toLowerCase())
      );
      
      const materiDibuat = materis.filter((m) => 
        m.author_id === g.id || 
        m.author_nama === g.nama || 
        (g.mata_pelajaran && m.mata_pelajaran.toLowerCase() === g.mata_pelajaran.toLowerCase())
      );

      const { password: _, ...safeGuru } = g;
      return {
        ...safeGuru,
        kelas_ajar: rawKelasAjar,
        total_kelas_ajar: rawKelasAjar.length,
        total_siswa_diampu: siswaDiampu.length,
        total_ujian_dibuat: ujianDibuat.length,
        total_materi_dibuat: materiDibuat.length,
      };
    });

    res.json(result);
  });

  app.post('/api/guru', (req, res) => {
    const {
      nis_nip,
      nama,
      email,
      nomor_telepon,
      mata_pelajaran,
      kelas_ajar,
      is_wali_kelas,
      wali_kelas_di,
      gelar,
      pendidikan_terakhir,
      tags,
      password,
    } = req.body;

    if (!nis_nip || !nama) {
      return res.status(400).json({ message: 'NIP/NUPTK dan Nama Guru wajib diisi' });
    }

    const cleanNip = String(nis_nip).trim();
    const existing = users.find((u) => u.nis_nip.toLowerCase() === cleanNip.toLowerCase());
    if (existing) {
      return res.status(400).json({ message: `NIP '${cleanNip}' sudah terdaftar dalam sistem` });
    }

    const cleanNama = String(nama).trim();
    const autoEmail = email ? String(email).trim().toLowerCase() : `${cleanNama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@sekolah.sch.id`;

    let parsedKelasAjar: string[] = [];
    if (Array.isArray(kelas_ajar)) {
      parsedKelasAjar = kelas_ajar.map((k) => String(k).trim()).filter(Boolean);
    } else if (typeof kelas_ajar === 'string' && kelas_ajar.trim()) {
      parsedKelasAjar = kelas_ajar.split(',').map((k) => k.trim()).filter(Boolean);
    }

    if (is_wali_kelas && wali_kelas_di && !parsedKelasAjar.includes(wali_kelas_di)) {
      parsedKelasAjar.push(wali_kelas_di);
    }

    let parsedTags = ['Guru Tetap'];
    if (Array.isArray(tags)) {
      parsedTags = tags.map((t) => String(t).trim()).filter(Boolean);
    } else if (typeof tags === 'string' && tags.trim()) {
      parsedTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
    }

    const newTeacher: User = {
      id: `u-guru-${Date.now()}`,
      nis_nip: cleanNip,
      nama: cleanNama,
      email: autoEmail,
      nomor_telepon: nomor_telepon ? String(nomor_telepon).trim() : undefined,
      role: 'guru',
      status_akses: 'aktif',
      mata_pelajaran: mata_pelajaran ? String(mata_pelajaran).trim() : 'Umum',
      kelas_ajar: parsedKelasAjar,
      is_wali_kelas: Boolean(is_wali_kelas),
      wali_kelas_di: is_wali_kelas && wali_kelas_di ? String(wali_kelas_di).trim() : undefined,
      gelar: gelar ? String(gelar).trim() : undefined,
      pendidikan_terakhir: pendidikan_terakhir ? String(pendidikan_terakhir).trim() : undefined,
      tags: parsedTags,
      password: password ? String(password).trim() : 'guru123',
      created_at: new Date().toISOString(),
    };

    users.push(newTeacher);

    // Synchronize wali kelas in kelases
    if (newTeacher.is_wali_kelas && newTeacher.wali_kelas_di) {
      kelases = kelases.map((k) => {
        if (k.nama.toLowerCase() === newTeacher.wali_kelas_di?.toLowerCase()) {
          return { ...k, wali_kelas: newTeacher.nama };
        }
        return k;
      });
    }

    const { password: _, ...safeTeacher } = newTeacher;
    res.status(201).json(safeTeacher);
  });

  app.put('/api/guru/:id', (req, res) => {
    const { id } = req.params;
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Data Guru tidak ditemukan' });
    }

    const {
      nis_nip,
      nama,
      email,
      nomor_telepon,
      mata_pelajaran,
      kelas_ajar,
      is_wali_kelas,
      wali_kelas_di,
      gelar,
      pendidikan_terakhir,
      tags,
      password,
    } = req.body;

    let parsedKelasAjar = users[index].kelas_ajar || [];
    if (kelas_ajar !== undefined) {
      if (Array.isArray(kelas_ajar)) {
        parsedKelasAjar = kelas_ajar.map((k) => String(k).trim()).filter(Boolean);
      } else if (typeof kelas_ajar === 'string') {
        parsedKelasAjar = kelas_ajar.split(',').map((k) => k.trim()).filter(Boolean);
      }
    }

    if (is_wali_kelas && wali_kelas_di && !parsedKelasAjar.includes(wali_kelas_di)) {
      parsedKelasAjar.push(wali_kelas_di);
    }

    let parsedTags = users[index].tags || ['Guru Tetap'];
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        parsedTags = tags.map((t) => String(t).trim()).filter(Boolean);
      } else if (typeof tags === 'string') {
        parsedTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
      }
    }

    const updatedTeacher: User = {
      ...users[index],
      nis_nip: nis_nip ? String(nis_nip).trim() : users[index].nis_nip,
      nama: nama ? String(nama).trim() : users[index].nama,
      email: email ? String(email).trim() : users[index].email,
      nomor_telepon: nomor_telepon !== undefined ? (nomor_telepon ? String(nomor_telepon).trim() : undefined) : users[index].nomor_telepon,
      mata_pelajaran: mata_pelajaran !== undefined ? String(mata_pelajaran).trim() : users[index].mata_pelajaran,
      kelas_ajar: parsedKelasAjar,
      is_wali_kelas: is_wali_kelas !== undefined ? Boolean(is_wali_kelas) : users[index].is_wali_kelas,
      wali_kelas_di: is_wali_kelas ? (wali_kelas_di ? String(wali_kelas_di).trim() : users[index].wali_kelas_di) : undefined,
      gelar: gelar !== undefined ? String(gelar).trim() : users[index].gelar,
      pendidikan_terakhir: pendidikan_terakhir !== undefined ? String(pendidikan_terakhir).trim() : users[index].pendidikan_terakhir,
      tags: parsedTags,
      password: password ? String(password).trim() : users[index].password,
    };

    users[index] = updatedTeacher;

    // Sync wali kelas in kelases
    if (updatedTeacher.is_wali_kelas && updatedTeacher.wali_kelas_di) {
      kelases = kelases.map((k) => {
        if (k.nama.toLowerCase() === updatedTeacher.wali_kelas_di?.toLowerCase()) {
          return { ...k, wali_kelas: updatedTeacher.nama };
        }
        return k;
      });
    }

    const { password: _, ...safeTeacher } = updatedTeacher;
    res.json(safeTeacher);
  });

  app.delete('/api/guru/:id', (req, res) => {
    const { id } = req.params;
    const found = users.find((u) => u.id === id);
    if (!found) {
      return res.status(404).json({ message: 'Guru tidak ditemukan' });
    }

    users = users.filter((u) => u.id !== id);
    res.json({ message: 'Data Guru berhasil dihapus' });
  });

  // 2.3 GURU INTEGRATED STUDENT & CLASS ROSTER
  app.get('/api/guru/students', (req, res) => {
    const { guru_id, email, nip, kelas, search, status } = req.query;

    let teacher = users.find((u) =>
      u.role === 'guru' && (
        (guru_id && u.id === guru_id) ||
        (email && u.email?.toLowerCase() === String(email).toLowerCase()) ||
        (nip && u.nis_nip.toLowerCase() === String(nip).toLowerCase())
      )
    );

    if (!teacher) {
      teacher = users.find((u) => u.role === 'guru') || {
        id: 'guru-default',
        nis_nip: '197505122000032001',
        nama: 'Dra. Endang Rahayu',
        role: 'guru',
        mata_pelajaran: 'Biologi',
        kelas_ajar: ['X IPA 1', 'XI IPA 1', 'XII IPA 1'],
        is_wali_kelas: true,
        wali_kelas_di: 'X IPA 1',
        created_at: new Date().toISOString(),
      };
    }

    const teacherClasses = Array.isArray(teacher.kelas_ajar) && teacher.kelas_ajar.length > 0
      ? teacher.kelas_ajar
      : (teacher.wali_kelas_di ? [teacher.wali_kelas_di] : ['X IPA 1', 'XI IPA 1', 'XII IPA 1']);

    // Filter students belonging to teacher's taught classes
    let studentList = users.filter((u) =>
      u.role === 'siswa' &&
      u.kelas &&
      teacherClasses.some((cls) => cls.toLowerCase() === u.kelas?.toLowerCase())
    );

    // Filter by single class if requested
    if (kelas && kelas !== 'semua' && kelas !== 'all') {
      studentList = studentList.filter((s) => s.kelas?.toLowerCase() === String(kelas).toLowerCase());
    }

    // Filter by status (aktif / pending)
    if (status && status !== 'semua') {
      studentList = studentList.filter((s) => (s.status_akses || 'aktif') === status);
    }

    // Filter by search keyword
    if (search) {
      const q = String(search).toLowerCase();
      studentList = studentList.filter((s) =>
        s.nama.toLowerCase().includes(q) ||
        s.nis_nip.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.kelas && s.kelas.toLowerCase().includes(q))
      );
    }

    // Calculate student test history & statistics with enriched category and result information
    const studentsWithStats = studentList.map((s) => {
      const studentAttempts = riwayats.filter((r) => r.siswa_id === s.id || r.siswa_nis === s.nis_nip);
      
      const subjectAttempts = studentAttempts.filter((r) => {
        const exam = ujians.find((u) => u.id === r.ujian_id);
        if (!exam) return false;
        if (teacher?.mata_pelajaran && exam.mata_pelajaran.toLowerCase() === teacher.mata_pelajaran.toLowerCase()) return true;
        if (exam.author_id === teacher?.id || exam.author_nama === teacher?.nama) return true;
        return true;
      });

      const total_ujian_diikuti = subjectAttempts.length;
      const avgScore = total_ujian_diikuti > 0
        ? Math.round(subjectAttempts.reduce((acc, curr) => acc + (curr.total_skor || 0), 0) / total_ujian_diikuti)
        : 0;

      // Enrich all attempts with exam and category metadata
      const enrichedAttempts = subjectAttempts
        .map((r) => {
          const exam = ujians.find((u) => u.id === r.ujian_id);
          const katObj = exam?.kategori_id ? kategoris.find((k) => k.id === exam.kategori_id) : undefined;
          const kategori_nama = exam?.kategori_nama || katObj?.nama || 'Penilaian Harian (PH)';
          const kategori_kode = katObj?.kode || (kategori_nama.includes('(') ? (kategori_nama.match(/\(([^)]+)\)/)?.[1] || 'PH') : kategori_nama.slice(0, 4).toUpperCase());
          const kkm = exam?.kkm || r.kkm || 75;
          const status_tuntas: 'Tuntas' | 'Remedial' = r.total_skor >= kkm ? 'Tuntas' : 'Remedial';
          const predikat: 'A' | 'B' | 'C' | 'D' = r.total_skor >= 90 ? 'A' : r.total_skor >= 80 ? 'B' : r.total_skor >= 75 ? 'C' : 'D';

          return {
            ...r,
            ujian_judul: exam?.judul || 'Ujian CBT',
            mata_pelajaran: exam?.mata_pelajaran || 'Umum',
            kategori_id: exam?.kategori_id || katObj?.id,
            kategori_nama,
            kategori_kode,
            kkm,
            status_tuntas,
            predikat,
          };
        })
        .sort((a, b) => new Date(b.waktu_selesai || b.waktu_mulai).getTime() - new Date(a.waktu_selesai || a.waktu_mulai).getTime());

      const latestAttempt = enrichedAttempts[0] || null;
      const daftar_kategori = Array.from(new Set(enrichedAttempts.map((a) => a.kategori_nama).filter(Boolean)));
      const jumlah_tuntas = enrichedAttempts.filter((a) => a.status_tuntas === 'Tuntas').length;
      const jumlah_remedial = enrichedAttempts.filter((a) => a.status_tuntas === 'Remedial').length;

      const { password: _, ...safeStudent } = s;
      return {
        ...safeStudent,
        total_ujian_diikuti,
        rata_rata_nilai: avgScore,
        riwayat_terakhir: latestAttempt,
        riwayat_list: enrichedAttempts,
        daftar_kategori,
        jumlah_tuntas,
        jumlah_remedial,
      };
    });

    const classes_summary = teacherClasses.map((clsName) => {
      const classStudents = users.filter((u) => u.role === 'siswa' && u.kelas?.toLowerCase() === clsName.toLowerCase());
      const activeCount = classStudents.filter((u) => u.status_akses !== 'pending').length;
      const pendingCount = classStudents.filter((u) => u.status_akses === 'pending').length;
      
      const classKelasObj = kelases.find((k) => k.nama.toLowerCase() === clsName.toLowerCase());
      const isWali = Boolean(
        (teacher.wali_kelas_di && teacher.wali_kelas_di.toLowerCase() === clsName.toLowerCase()) ||
        (classKelasObj?.wali_kelas && classKelasObj.wali_kelas.toLowerCase() === teacher.nama.toLowerCase())
      );

      const classRiwayats = riwayats.filter((r) => r.siswa_kelas?.toLowerCase() === clsName.toLowerCase());
      const avgScore = classRiwayats.length > 0
        ? Math.round(classRiwayats.reduce((acc, curr) => acc + (curr.total_skor || 0), 0) / classRiwayats.length)
        : 0;

      // Calculate class category breakdown & passing rate
      const classKategoriCounts: Record<string, number> = {};
      let totalPassed = 0;
      classRiwayats.forEach((r) => {
        const exam = ujians.find((u) => u.id === r.ujian_id);
        const katName = exam?.kategori_nama || 'Penilaian Harian (PH)';
        classKategoriCounts[katName] = (classKategoriCounts[katName] || 0) + 1;
        if (r.total_skor >= (exam?.kkm || 75)) totalPassed++;
      });
      const tingkat_kelulusan = classRiwayats.length > 0 ? Math.round((totalPassed / classRiwayats.length) * 100) : 0;

      return {
        nama: clsName,
        kelas: clsName,
        kode: classKelasObj?.kode || clsName.replace(/\s+/g, '-'),
        jurusan: classKelasObj?.jurusan || 'Umum',
        wali_kelas: classKelasObj?.wali_kelas || (isWali ? teacher.nama : '-'),
        is_wali: isWali,
        total_siswa: classStudents.length,
        siswa_aktif: activeCount,
        siswa_pending: pendingCount,
        total_ujian_selesai: classRiwayats.length,
        rata_rata_skor: avgScore,
        kategori_breakdown: classKategoriCounts,
        tingkat_kelulusan,
      };
    });

    res.json({
      teacher: {
        id: teacher.id,
        nis_nip: teacher.nis_nip,
        nama: teacher.nama,
        email: teacher.email,
        mata_pelajaran: teacher.mata_pelajaran,
        kelas_ajar: teacherClasses,
        is_wali_kelas: teacher.is_wali_kelas,
        wali_kelas_di: teacher.wali_kelas_di,
      },
      students: studentsWithStats,
      total_students: studentsWithStats.length,
      classes_summary,
    });
  });

  // Update Guru Taught Classes
  app.put('/api/guru/classes', (req, res) => {
    const { guru_id, email, kelas_ajar } = req.body;
    let teacherIndex = users.findIndex((u) =>
      u.role === 'guru' && (
        (guru_id && u.id === guru_id) ||
        (email && u.email?.toLowerCase() === String(email).toLowerCase())
      )
    );

    if (teacherIndex === -1) {
      return res.status(404).json({ message: 'Guru tidak ditemukan' });
    }

    const newClasses = Array.isArray(kelas_ajar)
      ? kelas_ajar.map((k) => String(k).trim()).filter(Boolean)
      : [];

    users[teacherIndex] = {
      ...users[teacherIndex],
      kelas_ajar: newClasses,
    };

    const { password: _, ...safeTeacher } = users[teacherIndex];
    res.json({ success: true, teacher: safeTeacher });
  });

  // Activate / update student status by guru
  app.patch('/api/guru/students/:id/status', (req, res) => {
    const { id } = req.params;
    const { status_akses } = req.body;

    const studentIndex = users.findIndex((u) => u.id === id && u.role === 'siswa');
    if (studentIndex === -1) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }

    users[studentIndex] = {
      ...users[studentIndex],
      status_akses: status_akses === 'pending' ? 'pending' : 'aktif',
    };

    const { password: _, ...safeStudent } = users[studentIndex];
    res.json({ success: true, student: safeStudent });
  });

  app.get('/api/guru/stats', (req, res) => {
    const { guru_id, email, nip } = req.query;

    let teacher = users.find((u) =>
      u.role === 'guru' && (
        (guru_id && u.id === guru_id) ||
        (email && u.email?.toLowerCase() === String(email).toLowerCase()) ||
        (nip && u.nis_nip.toLowerCase() === String(nip).toLowerCase())
      )
    );

    if (!teacher) {
      teacher = users.find((u) => u.role === 'guru') || {
        id: 'guru-default',
        nis_nip: '197505122000032001',
        nama: 'Dra. Endang Rahayu',
        role: 'guru',
        mata_pelajaran: 'Biologi',
        kelas_ajar: ['X IPA 1', 'XI IPA 1', 'XII IPA 1'],
        is_wali_kelas: true,
        wali_kelas_di: 'X IPA 1',
        created_at: new Date().toISOString(),
      };
    }

    const teacherClasses = Array.isArray(teacher.kelas_ajar) && teacher.kelas_ajar.length > 0
      ? teacher.kelas_ajar
      : (teacher.wali_kelas_di ? [teacher.wali_kelas_di] : ['X IPA 1', 'XI IPA 1', 'XII IPA 1']);

    const siswaDiampu = users.filter((u) =>
      u.role === 'siswa' &&
      u.kelas &&
      teacherClasses.some((cls) => cls.toLowerCase() === u.kelas?.toLowerCase())
    );

    const siswaPending = siswaDiampu.filter((s) => s.status_akses === 'pending').length;

    const ujianSaya = ujians.filter((u) =>
      !u.is_archived && (
        u.author_id === teacher?.id ||
        u.author_nama === teacher?.nama ||
        (teacher?.mata_pelajaran && u.mata_pelajaran.toLowerCase() === teacher.mata_pelajaran.toLowerCase())
      )
    );

    const materiSaya = materis.filter((m) =>
      m.author_id === teacher?.id ||
      m.author_nama === teacher?.nama ||
      (teacher?.mata_pelajaran && m.mata_pelajaran.toLowerCase() === teacher.mata_pelajaran.toLowerCase())
    );

    const riwayatSiswa = riwayats.filter((r) => {
      const exam = ujians.find((u) => u.id === r.ujian_id);
      if (!exam) return false;
      const isTeacherExam = exam.author_id === teacher?.id || exam.author_nama === teacher?.nama || (teacher?.mata_pelajaran && exam.mata_pelajaran.toLowerCase() === teacher.mata_pelajaran.toLowerCase());
      const isTeacherStudent = teacherClasses.some((cls) => cls.toLowerCase() === r.siswa_kelas?.toLowerCase());
      return isTeacherExam || isTeacherStudent;
    });

    const essaiMenunggu = riwayatSiswa.filter((r) => r.status_essai === 'menunggu').length;

    const kelasStats = teacherClasses.map((clsName) => {
      const classStudents = siswaDiampu.filter((s) => s.kelas?.toLowerCase() === clsName.toLowerCase());
      const classRiwayats = riwayatSiswa.filter((r) => r.siswa_kelas?.toLowerCase() === clsName.toLowerCase());
      const avgScore = classRiwayats.length > 0
        ? Math.round(classRiwayats.reduce((acc, curr) => acc + (curr.total_skor || 0), 0) / classRiwayats.length)
        : 0;

      return {
        kelas: clsName,
        total_siswa: classStudents.length,
        siswa_aktif: classStudents.filter((s) => s.status_akses !== 'pending').length,
        siswa_pending: classStudents.filter((s) => s.status_akses === 'pending').length,
        total_percobaan: classRiwayats.length,
        rata_rata_skor: avgScore,
      };
    });

    res.json({
      teacher: {
        id: teacher.id,
        nis_nip: teacher.nis_nip,
        nama: teacher.nama,
        email: teacher.email,
        mata_pelajaran: teacher.mata_pelajaran,
        kelas_ajar: teacherClasses,
        is_wali_kelas: teacher.is_wali_kelas,
        wali_kelas_di: teacher.wali_kelas_di,
        gelar: teacher.gelar,
      },
      total_kelas_ajar: teacherClasses.length,
      total_siswa_diampu: siswaDiampu.length,
      siswa_pending: siswaPending,
      total_ujian_saya: ujianSaya.length,
      total_materi_saya: materiSaya.length,
      total_riwayat_siswa: riwayatSiswa.length,
      total_essai_menunggu: essaiMenunggu,
      kelas_stats: kelasStats,
    });
  });

  // 2.4 KELAS MANAGEMENT (CRUD)
  app.get('/api/kelas', (req, res) => {
    // Return list of classes along with counts of students and exams
    const listWithStats = kelases.map((k) => {
      const total_siswa = users.filter((u) => u.role === 'siswa' && u.kelas && u.kelas.toLowerCase() === k.nama.toLowerCase()).length;
      const total_ujian = ujians.filter((u) => u.kelas_target === 'Semua Kelas' || u.kelas_target.toLowerCase() === k.nama.toLowerCase()).length;
      return {
        ...k,
        total_siswa,
        total_ujian,
      };
    });
    res.json(listWithStats);
  });

  app.post('/api/kelas', (req, res) => {
    const { kode, nama, jurusan, wali_kelas, deskripsi } = req.body;
    if (!nama || !kode) {
      return res.status(400).json({ message: 'Kode dan Nama Kelas wajib diisi' });
    }

    const existing = kelases.find(
      (k) => k.kode.toLowerCase().trim() === String(kode).toLowerCase().trim() || k.nama.toLowerCase().trim() === String(nama).toLowerCase().trim()
    );
    if (existing) {
      return res.status(400).json({ message: 'Kode atau Nama Kelas sudah terdaftar' });
    }

    const newKelas: Kelas = {
      id: `kls-${Date.now()}`,
      kode: String(kode).trim(),
      nama: String(nama).trim(),
      jurusan: jurusan ? String(jurusan).trim() : 'Umum',
      wali_kelas: wali_kelas ? String(wali_kelas).trim() : '',
      deskripsi: deskripsi ? String(deskripsi).trim() : '',
      created_at: new Date().toISOString(),
    };

    kelases.unshift(newKelas);
    res.status(201).json(newKelas);
  });

  app.put('/api/kelas/:id', (req, res) => {
    const { id } = req.params;
    const index = kelases.findIndex((k) => k.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Kelas tidak ditemukan' });
    }

    const { kode, nama, jurusan, wali_kelas, deskripsi } = req.body;
    const oldNama = kelases[index].nama;
    const newNama = nama ? String(nama).trim() : oldNama;

    const updated: Kelas = {
      ...kelases[index],
      kode: kode ? String(kode).trim() : kelases[index].kode,
      nama: newNama,
      jurusan: jurusan !== undefined ? String(jurusan).trim() : kelases[index].jurusan,
      wali_kelas: wali_kelas !== undefined ? String(wali_kelas).trim() : kelases[index].wali_kelas,
      deskripsi: deskripsi !== undefined ? String(deskripsi).trim() : kelases[index].deskripsi,
    };

    kelases[index] = updated;

    // Synchronize users and exams if class name changed
    if (oldNama.toLowerCase() !== newNama.toLowerCase()) {
      users = users.map((u) => (u.kelas && u.kelas.toLowerCase() === oldNama.toLowerCase() ? { ...u, kelas: newNama } : u));
      ujians = ujians.map((u) => (u.kelas_target && u.kelas_target.toLowerCase() === oldNama.toLowerCase() ? { ...u, kelas_target: newNama } : u));
    }

    res.json(updated);
  });

  app.delete('/api/kelas/:id', (req, res) => {
    const { id } = req.params;
    const found = kelases.find((k) => k.id === id);
    if (!found) {
      return res.status(404).json({ message: 'Kelas tidak ditemukan' });
    }

    kelases = kelases.filter((k) => k.id !== id);
    res.json({ message: 'Kelas berhasil dihapus' });
  });

  // 2.5 KATEGORI UJIAN MANAGEMENT (CRUD)
  app.get('/api/kategori', (req, res) => {
    res.json(kategoris);
  });

  app.post('/api/kategori', (req, res) => {
    const { nama, kode, deskripsi } = req.body;
    if (!nama || !kode) {
      return res.status(400).json({ message: 'Nama dan Kode Kategori wajib diisi' });
    }

    const existing = kategoris.find(
      (k) => k.kode.toUpperCase() === String(kode).toUpperCase()
    );
    if (existing) {
      return res.status(400).json({ message: 'Kode Kategori sudah digunakan' });
    }

    const newKategori: KategoriUjian = {
      id: `kat-${Date.now()}`,
      nama: String(nama).trim(),
      kode: String(kode).toUpperCase().trim(),
      deskripsi: deskripsi || '',
      created_at: new Date().toISOString(),
    };

    kategoris.unshift(newKategori);
    res.status(201).json(newKategori);
  });

  app.put('/api/kategori/:id', (req, res) => {
    const { id } = req.params;
    const index = kategoris.findIndex((k) => k.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Kategori Ujian tidak ditemukan' });
    }

    const { nama, kode, deskripsi } = req.body;
    const updated: KategoriUjian = {
      ...kategoris[index],
      nama: nama ? String(nama).trim() : kategoris[index].nama,
      kode: kode ? String(kode).toUpperCase().trim() : kategoris[index].kode,
      deskripsi: deskripsi !== undefined ? deskripsi : kategoris[index].deskripsi,
    };

    kategoris[index] = updated;

    // Update associated exams' kategori_nama if name changed
    ujians = ujians.map((u) => {
      if (u.kategori_id === id) {
        return {
          ...u,
          kategori_nama: updated.nama,
        };
      }
      return u;
    });

    res.json(updated);
  });

  app.delete('/api/kategori/:id', (req, res) => {
    const { id } = req.params;
    kategoris = kategoris.filter((k) => k.id !== id);

    // Unassign category from exams associated with this category
    ujians = ujians.map((u) => {
      if (u.kategori_id === id) {
        return {
          ...u,
          kategori_id: undefined,
          kategori_nama: undefined,
        };
      }
      return u;
    });

    res.json({ message: 'Kategori Ujian berhasil dihapus' });
  });

  // 2.6 MATERI PEMBELAJARAN MANAGEMENT (CRUD & Class Level Filtering)
  function isMateriAccessibleByClass(siswaKelas: string, targetKelas: string): boolean {
    if (!targetKelas || targetKelas === 'Semua Kelas') return true;
    if (!siswaKelas) return true;

    const sClass = siswaKelas.toUpperCase().trim();
    const tClass = targetKelas.toUpperCase().trim();

    // Direct match or substring match
    if (sClass === tClass || sClass.includes(tClass) || tClass.includes(sClass)) return true;

    // Grade level extraction helper (X / 10, XI / 11, XII / 12)
    const extractGrade = (cls: string) => {
      if (cls.includes('XII') || cls.includes('12')) return '12';
      if (cls.includes('XI') || cls.includes('11')) return '11';
      if (cls.includes('X') || cls.includes('10')) return '10';
      return '';
    };

    const sGrade = extractGrade(sClass);
    const tGrade = extractGrade(tClass);

    if (sGrade && tGrade) {
      return sGrade === tGrade;
    }

    return false;
  }

  app.get('/api/materi', (req, res) => {
    const siswaKelas = req.query.kelas as string;
    const guruId = (req.query.guru_id as string) || (req.query.author_id as string);
    const guruNama = req.query.guru_nama as string;
    let list = materis;

    // Filter by teacher if guru_id or guru_nama is provided
    if (guruId || guruNama) {
      const teacher = users.find(
        (u) =>
          u.role === 'guru' &&
          ((guruId && u.id === guruId) ||
            (guruNama && u.nama?.toLowerCase() === guruNama.toLowerCase()))
      );

      list = list.filter((m) => {
        if (guruId && m.author_id === guruId) return true;
        if (guruNama && m.author_nama?.toLowerCase() === guruNama.toLowerCase()) return true;
        if (teacher && (m.author_id === teacher.id || m.author_nama === teacher.nama)) return true;
        if (
          teacher &&
          teacher.mata_pelajaran &&
          m.mata_pelajaran.toLowerCase() === teacher.mata_pelajaran.toLowerCase() &&
          (!m.author_id || m.author_id === teacher.id)
        ) {
          return true;
        }
        return false;
      });
    }

    if (siswaKelas) {
      list = list.filter((m) => isMateriAccessibleByClass(siswaKelas, m.kelas_target));
    }

    res.json(list);
  });

  app.post('/api/materi', (req, res) => {
    const {
      judul,
      deskripsi,
      tipe_materi,
      link_url,
      mata_pelajaran,
      kelas_target,
      author_id,
      author_nama,
      author_role,
    } = req.body;
    if (!judul || !link_url || !mata_pelajaran) {
      return res.status(400).json({ message: 'Judul, Tautan Link/File, dan Mata Pelajaran wajib diisi' });
    }

    const newMateri: Materi = {
      id: `mat-${Date.now()}`,
      judul: String(judul).trim(),
      deskripsi: deskripsi || '',
      tipe_materi: (tipe_materi as any) || 'pdf',
      link_url: String(link_url).trim(),
      mata_pelajaran: String(mata_pelajaran).trim(),
      kelas_target: kelas_target || 'Semua Kelas',
      created_at: new Date().toISOString(),
      author_id: author_id || undefined,
      author_nama: author_nama || 'Admin Pengajar',
      author_role: author_role || 'guru',
    };

    materis.unshift(newMateri);
    res.status(201).json(newMateri);
  });

  app.put('/api/materi/:id', (req, res) => {
    const { id } = req.params;
    const index = materis.findIndex((m) => m.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Materi tidak ditemukan' });
    }

    const {
      judul,
      deskripsi,
      tipe_materi,
      link_url,
      mata_pelajaran,
      kelas_target,
      author_id,
      author_nama,
      author_role,
    } = req.body;
    const updated: Materi = {
      ...materis[index],
      judul: judul ? String(judul).trim() : materis[index].judul,
      deskripsi: deskripsi !== undefined ? deskripsi : materis[index].deskripsi,
      tipe_materi: tipe_materi || materis[index].tipe_materi,
      link_url: link_url ? String(link_url).trim() : materis[index].link_url,
      mata_pelajaran: mata_pelajaran ? String(mata_pelajaran).trim() : materis[index].mata_pelajaran,
      kelas_target: kelas_target !== undefined ? kelas_target : materis[index].kelas_target,
      author_id: author_id !== undefined ? author_id : materis[index].author_id,
      author_nama: author_nama !== undefined ? author_nama : materis[index].author_nama,
      author_role: author_role !== undefined ? author_role : materis[index].author_role,
    };

    materis[index] = updated;
    res.json(updated);
  });

  app.delete('/api/materi/:id', (req, res) => {
    const { id } = req.params;
    materis = materis.filter((m) => m.id !== id);
    res.json({ message: 'Materi berhasil dihapus' });
  });

  // 3. USER MANAGEMENT (CRUD)
  app.get('/api/users', (req, res) => {
    const roleFilter = req.query.role as string;
    const statusFilter = req.query.status as string;
    const tagFilter = req.query.tag as string;
    const kelasFilter = req.query.kelas as string;

    let list = users;
    if (roleFilter) {
      list = list.filter((u) => u.role === roleFilter);
    }
    if (statusFilter && statusFilter !== 'semua') {
      list = list.filter((u) => (u.status_akses || 'aktif') === statusFilter);
    }
    if (kelasFilter && kelasFilter !== 'semua') {
      list = list.filter((u) => u.kelas === kelasFilter);
    }
    if (tagFilter && tagFilter !== 'semua') {
      list = list.filter((u) => Array.isArray(u.tags) && u.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase()));
    }
    res.json(list);
  });

  app.post('/api/users', (req, res) => {
    const { nis_nip, nama, password, role, kelas, email, nomor_telepon, status_akses, tags } = req.body;
    if (!nis_nip || !nama) {
      return res.status(400).json({ message: 'NIS/NIP dan Nama wajib diisi' });
    }

    const existing = users.find((u) => u.nis_nip === nis_nip);
    if (existing) {
      return res.status(400).json({ message: 'NIS/NIP sudah terdaftar' });
    }

    const cleanNama = String(nama).trim();
    const cleanNis = String(nis_nip).trim();
    const autoEmail = email ? String(email).trim() : `${cleanNama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`;

    // Parse tags if string or array
    let parsedTags: string[] = ['Reguler'];
    if (Array.isArray(tags)) {
      parsedTags = tags.map((t) => String(t).trim()).filter(Boolean);
    } else if (typeof tags === 'string' && tags.trim()) {
      parsedTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
    }
    if (parsedTags.length === 0) parsedTags = ['Reguler'];

    const cleanPass = password ? String(password).trim() : 'siswa123';
    if (cleanPass.length < 6) {
      return res.status(400).json({ message: 'Password minimal harus 6 karakter' });
    }

    const newUser: User = {
      id: `u-${Date.now()}`,
      nis_nip: cleanNis,
      nama: cleanNama,
      email: autoEmail,
      nomor_telepon: nomor_telepon ? String(nomor_telepon).trim() : undefined,
      status_akses: (status_akses === 'pending' || status_akses === 'aktif') ? status_akses : 'aktif',
      tags: parsedTags,
      password: cleanPass,
      role: role || 'siswa',
      kelas: kelas || 'XII IPA 1',
      created_at: new Date().toISOString(),
    };

    users.push(newUser);
    res.status(201).json(newUser);
  });

  app.post(['/api/users/bulk', '/api/admin/siswa/import'], (req, res) => {
    const { students } = req.body;
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ message: 'Data siswa untuk diimpor tidak boleh kosong' });
    }

    let addedCount = 0;
    let skippedCount = 0;
    const addedUsers: User[] = [];

    students.forEach((s: any, idx: number) => {
      const cleanNis = String(s.nis_nip || s.nis || s.NIS || '').trim();
      const cleanNama = String(s.nama || s.nama_lengkap || s.Nama || s.NAMA || '').trim();
      if (!cleanNis || !cleanNama) {
        skippedCount++;
        return;
      }

      // Skip duplicate NIS
      const existingIndex = users.findIndex((u) => u.nis_nip === cleanNis);
      const cleanKelas = String(s.kelas || s.Kelas || s.KELAS || 'XII IPA 1').trim();
      const cleanEmail = s.email || s.Email ? String(s.email || s.Email).trim() : `${cleanNama.toLowerCase().replace(/[^a-z0-9]/g, '.')}@siswa.sch.id`;
      const cleanPass = s.password || s.Password ? String(s.password || s.Password).trim() : 'siswa';
      const cleanPhone = s.nomor_telepon || s.no_telp || s.telepon || s.hp || s.wa || s.Telepon || s.HP || undefined;
      const cleanStatus = (s.status_akses || s.status || s.Status || 'aktif').toLowerCase() === 'pending' ? 'pending' : 'aktif';
      
      // Parse tags
      let parsedTags: string[] = ['Reguler'];
      const rawTags = s.tags || s.tag || s.Tag || s.Tags;
      if (Array.isArray(rawTags)) {
        parsedTags = rawTags.map((t) => String(t).trim()).filter(Boolean);
      } else if (typeof rawTags === 'string' && rawTags.trim()) {
        parsedTags = rawTags.split(',').map((t) => t.trim()).filter(Boolean);
      }

      if (existingIndex !== -1) {
        // Update existing user with imported data
        users[existingIndex] = {
          ...users[existingIndex],
          nama: cleanNama,
          kelas: cleanKelas,
          email: cleanEmail,
          password: cleanPass,
          nomor_telepon: cleanPhone !== undefined ? String(cleanPhone).trim() : users[existingIndex].nomor_telepon,
          status_akses: cleanStatus,
          tags: parsedTags.length > 0 ? parsedTags : (users[existingIndex].tags || ['Reguler']),
        };
        addedCount++;
      } else {
        const newUser: User = {
          id: `u-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 5)}`,
          nis_nip: cleanNis,
          nama: cleanNama,
          email: cleanEmail,
          password: cleanPass,
          nomor_telepon: cleanPhone ? String(cleanPhone).trim() : undefined,
          status_akses: cleanStatus,
          tags: parsedTags.length > 0 ? parsedTags : ['Reguler'],
          role: 'siswa',
          kelas: cleanKelas,
          created_at: new Date().toISOString(),
        };
        users.push(newUser);
        addedUsers.push(newUser);
        addedCount++;
      }
    });

    res.json({
      success: true,
      message: `Berhasil memproses ${addedCount} data siswa (${skippedCount} baris tidak valid dilewati)`,
      addedCount,
      skippedCount,
    });
  });

  app.put('/api/users/:id', (req, res) => {
    const { id } = req.params;
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }

    const { nis_nip, nama, password, kelas, email, foto_profil, nomor_telepon, status_akses, tags } = req.body;

    let parsedTags = users[index].tags || ['Reguler'];
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        parsedTags = tags.map((t) => String(t).trim()).filter(Boolean);
      } else if (typeof tags === 'string') {
        parsedTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
      }
    }

    users[index] = {
      ...users[index],
      nis_nip: nis_nip ? String(nis_nip).trim() : users[index].nis_nip,
      nama: nama ? String(nama).trim() : users[index].nama,
      password: password !== undefined ? String(password) : users[index].password,
      kelas: kelas !== undefined ? String(kelas).trim() : users[index].kelas,
      email: email !== undefined ? String(email).trim() : users[index].email,
      foto_profil: foto_profil !== undefined ? foto_profil : users[index].foto_profil,
      nomor_telepon: nomor_telepon !== undefined ? (nomor_telepon ? String(nomor_telepon).trim() : undefined) : users[index].nomor_telepon,
      status_akses: status_akses !== undefined ? ((status_akses === 'pending' || status_akses === 'aktif') ? status_akses : users[index].status_akses) : users[index].status_akses,
      tags: parsedTags,
    };

    res.json(users[index]);
  });

  // Toggle or update student status
  app.patch('/api/users/:id/status', (req, res) => {
    const { id } = req.params;
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }

    const { status_akses } = req.body;
    const newStatus = status_akses || ((users[index].status_akses === 'pending') ? 'aktif' : 'pending');
    users[index].status_akses = newStatus;

    res.json({
      message: `Status akses siswa ${users[index].nama} diubah menjadi ${newStatus.toUpperCase()}`,
      user: users[index],
    });
  });

  // Bulk update status for multiple students
  app.post('/api/users/bulk-status', (req, res) => {
    const { user_ids, status_akses } = req.body;
    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      return res.status(400).json({ message: 'Pilih minimal satu siswa untuk diubah statusnya' });
    }

    const targetStatus = status_akses === 'pending' ? 'pending' : 'aktif';
    let updatedCount = 0;

    users = users.map((u) => {
      if (user_ids.includes(u.id)) {
        updatedCount++;
        return { ...u, status_akses: targetStatus };
      }
      return u;
    });

    res.json({
      success: true,
      message: `Berhasil mengubah status ${updatedCount} siswa menjadi ${targetStatus.toUpperCase()}`,
      updatedCount,
    });
  });

  // Bulk update tags for multiple students
  app.post('/api/users/bulk-tags', (req, res) => {
    const { user_ids, tags, action = 'add' } = req.body;
    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      return res.status(400).json({ message: 'Pilih minimal satu siswa untuk diberi tag' });
    }

    let parsedTags: string[] = [];
    if (Array.isArray(tags)) {
      parsedTags = tags.map((t) => String(t).trim()).filter(Boolean);
    } else if (typeof tags === 'string') {
      parsedTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
    }

    if (parsedTags.length === 0 && action !== 'clear') {
      return res.status(400).json({ message: 'Tag tidak boleh kosong' });
    }

    let updatedCount = 0;
    users = users.map((u) => {
      if (user_ids.includes(u.id)) {
        updatedCount++;
        const current = Array.isArray(u.tags) ? [...u.tags] : ['Reguler'];
        let finalTags = current;

        if (action === 'replace') {
          finalTags = parsedTags.length > 0 ? parsedTags : ['Reguler'];
        } else if (action === 'remove') {
          finalTags = current.filter((t) => !parsedTags.includes(t));
          if (finalTags.length === 0) finalTags = ['Reguler'];
        } else if (action === 'clear') {
          finalTags = ['Reguler'];
        } else {
          // 'add'
          const set = new Set([...current, ...parsedTags]);
          finalTags = Array.from(set);
        }

        return { ...u, tags: finalTags };
      }
      return u;
    });

    res.json({
      success: true,
      message: `Berhasil memperbarui label/tag pada ${updatedCount} siswa terpilih`,
      updatedCount,
    });
  });

  app.put('/api/users/:id/password', (req, res) => {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }

    if (!newPassword || String(newPassword).trim().length < 6) {
      return res.status(400).json({ message: 'Password baru minimal 6 karakter' });
    }

    // Verify current password if user has password set
    if (users[index].password && currentPassword && users[index].password !== currentPassword) {
      return res.status(400).json({ message: 'Password lama yang Anda masukkan salah' });
    }

    users[index].password = String(newPassword).trim();
    res.json({ message: 'Password berhasil diperbarui', user: users[index] });
  });

  app.delete('/api/users/:id', (req, res) => {
    const { id } = req.params;
    users = users.filter((u) => u.id !== id);
    res.json({ message: 'Pengguna berhasil dihapus' });
  });

  // 3.5 MARKETPLACE CONFIG & PRODUCTS MANAGEMENT
  app.get('/api/marketplace', (req, res) => {
    res.json(marketplace);
  });

  app.put('/api/marketplace', (req, res) => {
    const { nama_toko, deskripsi_toko, banner_url, link_toko, whatsapp_kontak, lokasi, kategori_list, tampilkan_di_sidebar, produk_list } = req.body;
    
    marketplace = {
      ...marketplace,
      nama_toko: nama_toko !== undefined ? String(nama_toko).trim() : marketplace.nama_toko,
      deskripsi_toko: deskripsi_toko !== undefined ? String(deskripsi_toko).trim() : marketplace.deskripsi_toko,
      banner_url: banner_url !== undefined ? String(banner_url).trim() : marketplace.banner_url,
      link_toko: link_toko !== undefined ? String(link_toko).trim() : marketplace.link_toko,
      whatsapp_kontak: whatsapp_kontak !== undefined ? String(whatsapp_kontak).trim() : marketplace.whatsapp_kontak,
      lokasi: lokasi !== undefined ? String(lokasi).trim() : marketplace.lokasi,
      kategori_list: Array.isArray(kategori_list) ? kategori_list : marketplace.kategori_list,
      tampilkan_di_sidebar: typeof tampilkan_di_sidebar === 'boolean' ? tampilkan_di_sidebar : marketplace.tampilkan_di_sidebar,
      produk_list: Array.isArray(produk_list) ? produk_list : marketplace.produk_list,
    };

    res.json({ message: 'Informasi marketplace berhasil diperbarui', marketplace });
  });

  // 3.6 PROGRAM UNGGULAN CRUD & SLIDER MANAGEMENT
  app.get('/api/program-unggulan', (req, res) => {
    const { active_only, kategori, search } = req.query;
    let list = [...programUnggulan];

    if (active_only === 'true') {
      list = list.filter((p) => p.status_aktif === true);
    }

    if (kategori && String(kategori).trim() !== 'all') {
      const katLower = String(kategori).toLowerCase().trim();
      list = list.filter((p) => p.kategori.toLowerCase().includes(katLower));
    }

    if (search) {
      const q = String(search).toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.judul.toLowerCase().includes(q) ||
          (p.subjudul && p.subjudul.toLowerCase().includes(q)) ||
          p.deskripsi.toLowerCase().includes(q) ||
          p.kategori.toLowerCase().includes(q) ||
          (p.badge && p.badge.toLowerCase().includes(q))
      );
    }

    // Sort by urutan ascending
    list.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

    res.json(list);
  });

  app.get('/api/program-unggulan/:id', (req, res) => {
    const { id } = req.params;
    const found = programUnggulan.find((p) => p.id === id);
    if (!found) {
      return res.status(404).json({ message: 'Program unggulan tidak ditemukan' });
    }
    res.json(found);
  });

  app.post('/api/program-unggulan', (req, res) => {
    const {
      judul,
      subjudul,
      kategori,
      badge,
      deskripsi,
      gambar_url,
      fitur,
      link_pendaftaran,
      teks_tombol,
      status_aktif,
      urutan,
      warna_tema,
    } = req.body;

    if (!judul || !String(judul).trim()) {
      return res.status(400).json({ message: 'Judul program unggulan wajib diisi' });
    }
    if (!deskripsi || !String(deskripsi).trim()) {
      return res.status(400).json({ message: 'Deskripsi program unggulan wajib diisi' });
    }

    const nextUrutan =
      typeof urutan === 'number'
        ? urutan
        : programUnggulan.length > 0
        ? Math.max(...programUnggulan.map((p) => p.urutan || 0)) + 1
        : 1;

    let parsedFitur: string[] = [];
    if (Array.isArray(fitur)) {
      parsedFitur = fitur.map((f) => String(f).trim()).filter(Boolean);
    } else if (typeof fitur === 'string') {
      parsedFitur = fitur
        .split('\n')
        .map((f) => f.trim().replace(/^[-*•]\s*/, ''))
        .filter(Boolean);
    }

    const defaultImage =
      gambar_url && String(gambar_url).trim()
        ? String(gambar_url).trim()
        : 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80';

    const newProgram: ProgramUnggulan = {
      id: `prog-${Date.now()}`,
      judul: String(judul).trim(),
      subjudul: subjudul ? String(subjudul).trim() : undefined,
      kategori: kategori ? String(kategori).trim().toUpperCase() : 'PROGRAM UNGGULAN',
      badge: badge ? String(badge).trim() : '⭐ Program Pilihan',
      deskripsi: String(deskripsi).trim(),
      gambar_url: defaultImage,
      fitur: parsedFitur.length > 0 ? parsedFitur : ['Bimbingan Terarah', 'Simulasi Soal Ujian', 'Konsultasi Belajar'],
      link_pendaftaran: link_pendaftaran ? String(link_pendaftaran).trim() : 'https://wa.me/?text=Halo%20Admin,%20saya%20tertarik%20mendaftar%20program%20ini',
      teks_tombol: teks_tombol ? String(teks_tombol).trim() : 'Daftar Program',
      status_aktif: typeof status_aktif === 'boolean' ? status_aktif : true,
      urutan: nextUrutan,
      warna_tema: warna_tema ? String(warna_tema).trim() : 'from-blue-600 to-indigo-700',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    programUnggulan.push(newProgram);
    res.status(201).json({ message: 'Program unggulan baru berhasil ditambahkan', program: newProgram });
  });

  app.put('/api/program-unggulan/:id', (req, res) => {
    const { id } = req.params;
    const index = programUnggulan.findIndex((p) => p.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Program unggulan tidak ditemukan' });
    }

    const {
      judul,
      subjudul,
      kategori,
      badge,
      deskripsi,
      gambar_url,
      fitur,
      link_pendaftaran,
      teks_tombol,
      status_aktif,
      urutan,
      warna_tema,
    } = req.body;

    if (judul !== undefined && !String(judul).trim()) {
      return res.status(400).json({ message: 'Judul program tidak boleh kosong' });
    }

    let parsedFitur = programUnggulan[index].fitur;
    if (Array.isArray(fitur)) {
      parsedFitur = fitur.map((f) => String(f).trim()).filter(Boolean);
    } else if (typeof fitur === 'string') {
      parsedFitur = fitur
        .split('\n')
        .map((f) => f.trim().replace(/^[-*•]\s*/, ''))
        .filter(Boolean);
    }

    const updated: ProgramUnggulan = {
      ...programUnggulan[index],
      judul: judul !== undefined ? String(judul).trim() : programUnggulan[index].judul,
      subjudul: subjudul !== undefined ? String(subjudul).trim() : programUnggulan[index].subjudul,
      kategori: kategori !== undefined ? String(kategori).trim().toUpperCase() : programUnggulan[index].kategori,
      badge: badge !== undefined ? String(badge).trim() : programUnggulan[index].badge,
      deskripsi: deskripsi !== undefined ? String(deskripsi).trim() : programUnggulan[index].deskripsi,
      gambar_url: gambar_url !== undefined && String(gambar_url).trim() ? String(gambar_url).trim() : programUnggulan[index].gambar_url,
      fitur: parsedFitur,
      link_pendaftaran: link_pendaftaran !== undefined ? String(link_pendaftaran).trim() : programUnggulan[index].link_pendaftaran,
      teks_tombol: teks_tombol !== undefined ? String(teks_tombol).trim() : programUnggulan[index].teks_tombol,
      status_aktif: typeof status_aktif === 'boolean' ? status_aktif : programUnggulan[index].status_aktif,
      urutan: typeof urutan === 'number' ? urutan : programUnggulan[index].urutan,
      warna_tema: warna_tema !== undefined ? String(warna_tema).trim() : programUnggulan[index].warna_tema,
      updated_at: new Date().toISOString(),
    };

    programUnggulan[index] = updated;
    res.json({ message: 'Program unggulan berhasil diperbarui', program: updated });
  });

  app.patch('/api/program-unggulan/:id/toggle', (req, res) => {
    const { id } = req.params;
    const item = programUnggulan.find((p) => p.id === id);
    if (!item) {
      return res.status(404).json({ message: 'Program unggulan tidak ditemukan' });
    }

    item.status_aktif = !item.status_aktif;
    item.updated_at = new Date().toISOString();

    res.json({
      message: `Status program "${item.judul}" diubah menjadi ${item.status_aktif ? 'Aktif' : 'Non-Aktif'}`,
      status_aktif: item.status_aktif,
      program: item,
    });
  });

  app.post('/api/program-unggulan/reorder', (req, res) => {
    const { items } = req.body; // Array of { id: string, urutan: number }
    if (!Array.isArray(items)) {
      return res.status(400).json({ message: 'Format data urutan tidak valid' });
    }

    items.forEach(({ id, urutan }) => {
      const prog = programUnggulan.find((p) => p.id === id);
      if (prog && typeof urutan === 'number') {
        prog.urutan = urutan;
        prog.updated_at = new Date().toISOString();
      }
    });

    // Re-sort
    programUnggulan.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

    res.json({ message: 'Urutan program unggulan berhasil disimpan', programList: programUnggulan });
  });

  app.delete('/api/program-unggulan/:id', (req, res) => {
    const { id } = req.params;
    const index = programUnggulan.findIndex((p) => p.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Program unggulan tidak ditemukan' });
    }

    const deleted = programUnggulan.splice(index, 1);
    res.json({ message: `Program "${deleted[0].judul}" berhasil dihapus`, deleted: deleted[0] });
  });

  // 3.5. KATEGORI PROGRAM UNGGULAN & QUICK FILTER MANAGEMENT
  app.get('/api/kategori-program-unggulan', (req, res) => {
    const activeOnly = req.query.active_only === 'true';
    let list = [...kategoriProgramUnggulan];
    if (activeOnly) {
      list = list.filter((k) => k.status_aktif);
    }
    list.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));
    res.json(list);
  });

  app.post('/api/kategori-program-unggulan', (req, res) => {
    const { nama, deskripsi, urutan, status_aktif, warna_badge } = req.body;
    if (!nama || !String(nama).trim()) {
      return res.status(400).json({ message: 'Nama kategori wajib diisi' });
    }

    const cleanNama = String(nama).trim().toUpperCase();
    // Check duplicate
    const exists = kategoriProgramUnggulan.find((k) => k.nama.toUpperCase() === cleanNama);
    if (exists) {
      return res.status(400).json({ message: `Kategori "${cleanNama}" sudah terdaftar` });
    }

    const nextUrutan =
      typeof urutan === 'number'
        ? urutan
        : kategoriProgramUnggulan.length > 0
        ? Math.max(...kategoriProgramUnggulan.map((k) => k.urutan || 0)) + 1
        : 1;

    const newKategori: KategoriProgramUnggulan = {
      id: `kat-prog-${Date.now()}`,
      nama: cleanNama,
      deskripsi: deskripsi ? String(deskripsi).trim() : undefined,
      urutan: nextUrutan,
      status_aktif: typeof status_aktif === 'boolean' ? status_aktif : true,
      warna_badge: warna_badge ? String(warna_badge).trim() : 'bg-blue-600',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    kategoriProgramUnggulan.push(newKategori);
    kategoriProgramUnggulan.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

    res.status(201).json({
      message: `Kategori "${newKategori.nama}" berhasil ditambahkan ke menu Quick Filter`,
      kategori: newKategori,
      kategoriList: kategoriProgramUnggulan,
    });
  });

  app.put('/api/kategori-program-unggulan/:id', (req, res) => {
    const { id } = req.params;
    const index = kategoriProgramUnggulan.findIndex((k) => k.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Kategori program tidak ditemukan' });
    }

    const { nama, deskripsi, urutan, status_aktif, warna_badge, sync_programs } = req.body;
    const oldNama = kategoriProgramUnggulan[index].nama;
    const newNama = nama !== undefined && String(nama).trim() ? String(nama).trim().toUpperCase() : oldNama;

    // Check duplicate if name changed
    if (newNama !== oldNama) {
      const exists = kategoriProgramUnggulan.find((k) => k.id !== id && k.nama.toUpperCase() === newNama);
      if (exists) {
        return res.status(400).json({ message: `Kategori "${newNama}" sudah digunakan` });
      }
    }

    const updated: KategoriProgramUnggulan = {
      ...kategoriProgramUnggulan[index],
      nama: newNama,
      deskripsi: deskripsi !== undefined ? String(deskripsi).trim() : kategoriProgramUnggulan[index].deskripsi,
      urutan: typeof urutan === 'number' ? urutan : kategoriProgramUnggulan[index].urutan,
      status_aktif: typeof status_aktif === 'boolean' ? status_aktif : kategoriProgramUnggulan[index].status_aktif,
      warna_badge: warna_badge !== undefined ? String(warna_badge).trim() : kategoriProgramUnggulan[index].warna_badge,
      updated_at: new Date().toISOString(),
    };

    kategoriProgramUnggulan[index] = updated;

    // Sync program categories if name changed or explicitly requested
    let syncedCount = 0;
    if (newNama !== oldNama || sync_programs) {
      programUnggulan.forEach((p) => {
        if (p.kategori.toUpperCase() === oldNama.toUpperCase()) {
          p.kategori = newNama;
          p.updated_at = new Date().toISOString();
          syncedCount++;
        }
      });
    }

    kategoriProgramUnggulan.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

    res.json({
      message: `Kategori "${updated.nama}" berhasil diperbarui${syncedCount > 0 ? ` (${syncedCount} program disinkronkan)` : ''}`,
      kategori: updated,
      kategoriList: kategoriProgramUnggulan,
    });
  });

  app.patch('/api/kategori-program-unggulan/:id/toggle', (req, res) => {
    const { id } = req.params;
    const item = kategoriProgramUnggulan.find((k) => k.id === id);
    if (!item) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }

    item.status_aktif = !item.status_aktif;
    item.updated_at = new Date().toISOString();

    res.json({
      message: `Kategori "${item.nama}" ${item.status_aktif ? 'diaktifkan' : 'dinonaktifkan'} dari menu Quick Filter`,
      status_aktif: item.status_aktif,
      kategori: item,
      kategoriList: kategoriProgramUnggulan,
    });
  });

  app.post('/api/kategori-program-unggulan/reorder', (req, res) => {
    const { items } = req.body; // Array of { id: string, urutan: number }
    if (!Array.isArray(items)) {
      return res.status(400).json({ message: 'Format data urutan kategori tidak valid' });
    }

    items.forEach(({ id, urutan }) => {
      const kat = kategoriProgramUnggulan.find((k) => k.id === id);
      if (kat && typeof urutan === 'number') {
        kat.urutan = urutan;
        kat.updated_at = new Date().toISOString();
      }
    });

    kategoriProgramUnggulan.sort((a, b) => (a.urutan || 0) - (b.urutan || 0));

    res.json({
      message: 'Urutan menu quick filter berhasil diperbarui',
      kategoriList: kategoriProgramUnggulan,
    });
  });

  app.delete('/api/kategori-program-unggulan/:id', (req, res) => {
    const { id } = req.params;
    const index = kategoriProgramUnggulan.findIndex((k) => k.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }

    const deleted = kategoriProgramUnggulan.splice(index, 1);
    res.json({
      message: `Kategori "${deleted[0].nama}" berhasil dihapus`,
      deleted: deleted[0],
      kategoriList: kategoriProgramUnggulan,
    });
  });

  app.post('/api/kategori-program-unggulan/reset', (req, res) => {
    kategoriProgramUnggulan = [...INITIAL_KATEGORI_PROGRAM_UNGGULAN];
    res.json({
      message: 'Kategori berhasil direset ke standar bawaan',
      kategoriList: kategoriProgramUnggulan,
    });
  });


  // 4. UJIAN MASTER MANAGEMENT
  app.get('/api/ujians', (req, res) => {
    const siswaKelas = req.query.kelas as string;
    const kategoriId = req.query.kategori_id as string;
    const archivedQuery = req.query.archived as string; // 'true', 'false', 'all'
    const includeArchived = req.query.include_archived === 'true';
    const guruId = (req.query.guru_id as string) || (req.query.author_id as string);
    const guruNama = req.query.guru_nama as string;
    let list = ujians;

    // Filter by teacher if guru_id or guru_nama is provided
    if (guruId || guruNama) {
      const teacher = users.find(
        (u) =>
          u.role === 'guru' &&
          ((guruId && u.id === guruId) ||
            (guruNama && u.nama?.toLowerCase() === guruNama.toLowerCase()))
      );

      list = list.filter((u) => {
        if (guruId && u.author_id === guruId) return true;
        if (guruNama && u.author_nama?.toLowerCase() === guruNama.toLowerCase()) return true;
        if (teacher && (u.author_id === teacher.id || u.author_nama === teacher.nama)) return true;
        if (
          teacher &&
          teacher.mata_pelajaran &&
          u.mata_pelajaran.toLowerCase() === teacher.mata_pelajaran.toLowerCase() &&
          (!u.author_id || u.author_id === teacher.id)
        ) {
          return true;
        }
        return false;
      });
    }

    // Student request: strictly only active and non-archived exams for their class or all classes
    if (siswaKelas) {
      list = list.filter(
        (u) =>
          !u.is_archived &&
          u.status === 'aktif' &&
          (u.kelas_target === 'Semua Kelas' ||
            u.kelas_target.toLowerCase() === siswaKelas.toLowerCase())
      );
    } else {
      // Admin / Guru request filter by archived status
      if (archivedQuery === 'true') {
        list = list.filter((u) => u.is_archived || u.status === 'arsip');
      } else if (archivedQuery === 'all' || includeArchived) {
        // Return all exams (both active and archived)
      } else {
        // Default admin master list: only unarchived exams
        list = list.filter((u) => !u.is_archived && u.status !== 'arsip');
      }
    }

    if (kategoriId && kategoriId !== 'all') {
      list = list.filter((u) => u.kategori_id === kategoriId);
    }

    res.json(list);
  });

  app.get('/api/ujians/:id', (req, res) => {
    const exam = ujians.find((u) => u.id === req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }
    res.json(exam);
  });

  app.post('/api/ujians', (req, res) => {
    const {
      judul,
      model_ujian,
      kategori_id,
      kategori_nama,
      mata_pelajaran,
      kelas_target,
      durasi_menit,
      drive_pdf_url,
      token,
      token_mode,
      max_attempts,
      kkm,
      status,
      list_soal,
      author_id,
      author_nama,
      author_role,
    } = req.body;

    if (!judul || !mata_pelajaran || (!token && token_mode !== 'public')) {
      return res.status(400).json({ message: 'Judul, Mata Pelajaran, dan Token wajib diisi' });
    }

    const newExam: Ujian = {
      id: `uj-${Date.now()}`,
      judul,
      model_ujian: model_ujian || (drive_pdf_url && drive_pdf_url.includes('drive.google.com') ? 'google' : 'cbt'),
      kategori_id: kategori_id || undefined,
      kategori_nama: kategori_nama || undefined,
      mata_pelajaran,
      kelas_target: kelas_target || 'Semua Kelas',
      durasi_menit: Number(durasi_menit) || 30,
      drive_pdf_url: drive_pdf_url || '',
      token: token ? String(token).toUpperCase().trim() : 'PUBLIC',
      token_mode: token_mode || 'private',
      max_attempts: Number(max_attempts) || 1,
      kkm: Number(kkm) || 75,
      total_soal: list_soal ? list_soal.length : 0,
      status: status || 'aktif',
      author_id: author_id || undefined,
      author_nama: author_nama || undefined,
      author_role: author_role || undefined,
      is_archived: false,
      created_at: new Date().toISOString(),
      list_soal: list_soal || [],
    };

    ujians.unshift(newExam);
    res.status(201).json(newExam);
  });

  app.put('/api/ujians/:id', (req, res) => {
    const { id } = req.params;
    const index = ujians.findIndex((u) => u.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }

    const updated = {
      ...ujians[index],
      ...req.body,
      total_soal: req.body.list_soal ? req.body.list_soal.length : ujians[index].total_soal,
    };

    ujians[index] = updated;
    res.json(updated);
  });

  app.delete('/api/ujians/:id', (req, res) => {
    const { id } = req.params;
    ujians = ujians.filter((u) => u.id !== id);
    // clean up riwayat as well
    riwayats = riwayats.filter((r) => r.ujian_id !== id);
    res.json({ message: 'Ujian berhasil dihapus' });
  });

  // Archive an exam
  app.post('/api/ujians/:id/archive', (req, res) => {
    const { id } = req.params;
    const index = ujians.findIndex((u) => u.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }

    const reason = req.body.reason || 'Diarsipkan oleh administrator';
    const updated: Ujian = {
      ...ujians[index],
      is_archived: true,
      status: 'nonaktif', // Nonaktifkan agar tidak muncul untuk siswa
      archived_at: new Date().toISOString(),
      archived_reason: reason,
    };

    ujians[index] = updated;
    res.json({ message: 'Ujian berhasil dipindahkan ke data arsip', exam: updated });
  });

  // Restore an exam from archive
  app.post('/api/ujians/:id/restore', (req, res) => {
    const { id } = req.params;
    const index = ujians.findIndex((u) => u.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }

    const targetStatus = req.body.status === 'nonaktif' ? 'nonaktif' : 'aktif';
    const updated: Ujian = {
      ...ujians[index],
      is_archived: false,
      status: targetStatus,
      archived_at: undefined,
      archived_reason: undefined,
    };

    ujians[index] = updated;
    res.json({ message: 'Ujian berhasil dipulihkan dari data arsip', exam: updated });
  });

  // Batch Archive
  app.post('/api/ujians/batch-archive', (req, res) => {
    const { ids, reason } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'Daftar ID ujian wajib disediakan' });
    }

    const archiveReason = reason || 'Diarsipkan serentak oleh administrator';
    const now = new Date().toISOString();

    ujians = ujians.map((u) => {
      if (ids.includes(u.id)) {
        return {
          ...u,
          is_archived: true,
          status: 'nonaktif',
          archived_at: now,
          archived_reason: archiveReason,
        };
      }
      return u;
    });

    res.json({ message: `${ids.length} ujian berhasil diarsipkan`, count: ids.length });
  });

  // Batch Restore
  app.post('/api/ujians/batch-restore', (req, res) => {
    const { ids, status } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'Daftar ID ujian wajib disediakan' });
    }

    const targetStatus = status === 'nonaktif' ? 'nonaktif' : 'aktif';

    ujians = ujians.map((u) => {
      if (ids.includes(u.id)) {
        return {
          ...u,
          is_archived: false,
          status: targetStatus,
          archived_at: undefined,
          archived_reason: undefined,
        };
      }
      return u;
    });

    res.json({ message: `${ids.length} ujian berhasil dipulihkan`, count: ids.length });
  });

  app.post('/api/ujians/:id/duplicate', (req, res) => {
    const { id } = req.params;
    const existing = ujians.find((u) => u.id === id);
    if (!existing) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }

    const generateToken = () => Math.random().toString(36).substring(2, 8).toUpperCase();

    // Copy list_soal with fresh unique IDs
    const duplicatedListSoal = (existing.list_soal || []).map((soal, idx) => ({
      ...soal,
      id: `soal-dup-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 5)}`,
    }));

    const duplicatedExam: Ujian = {
      ...existing,
      id: `uj-${Date.now()}`,
      judul: `${existing.judul} (Salinan)`,
      token: generateToken(),
      status: 'nonaktif', // Nonaktif by default so admin can review/edit if needed
      is_archived: false,
      archived_at: undefined,
      archived_reason: undefined,
      created_at: new Date().toISOString(),
      list_soal: duplicatedListSoal,
      total_soal: duplicatedListSoal.length,
    };

    ujians.unshift(duplicatedExam);
    res.status(201).json(duplicatedExam);
  });

  // 5. VALIDATE TOKEN & CHECK ATTEMPTS (Student Modal)
  app.post('/api/ujians/:id/validate-token', (req, res) => {
    const { id } = req.params;
    const { token, siswa_id } = req.body;

    const exam = ujians.find((u) => u.id === id);
    if (!exam) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }

    if (exam.is_archived || exam.status === 'arsip') {
      return res.status(403).json({
        valid: false,
        message: 'Ujian ini telah diarsipkan dan tidak lagi aktif untuk dikerjakan!',
      });
    }

    if (exam.status !== 'aktif') {
      return res.status(403).json({
        valid: false,
        message: 'Ujian ini sedang tidak aktif!',
      });
    }

    if (exam.token_mode !== 'public' && exam.token.trim().toUpperCase() !== String(token).trim().toUpperCase()) {
      return res.status(400).json({ valid: false, message: 'Token Ujian tidak valid!' });
    }

    // Check attempts
    const studentHistory = riwayats.filter(
      (r) => r.ujian_id === id && r.siswa_id === siswa_id
    );
    const usedAttempts = studentHistory.length;

    if (exam.max_attempts > 0 && usedAttempts >= exam.max_attempts) {
      return res.status(403).json({
        valid: false,
        message: `Batas percobaan ujian ini telah habis! (Maksimal ${exam.max_attempts} kali percobaan)`,
        usedAttempts,
        max_attempts: exam.max_attempts,
      });
    }

    const nextAttemptNum = usedAttempts + 1;

    res.json({
      valid: true,
      message: 'Token valid! Selamat mengerjakan.',
      nextAttemptNum,
      usedAttempts,
      max_attempts: exam.max_attempts,
      exam,
    });
  });

  // 6. SUBMIT EXAM & AUTO-GRADE
  app.post('/api/ujians/:id/submit', (req, res) => {
    const { id } = req.params;
    const { siswa_id, siswa_nama, siswa_nis, siswa_kelas, jawaban, waktu_mulai, durasi_detik } = req.body;

    const exam = ujians.find((u) => u.id === id);
    if (!exam) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }

    // Calculate existing attempts
    const studentHistory = riwayats.filter(
      (r) => r.ujian_id === id && r.siswa_id === siswa_id
    );
    const nextAttemptNum = studentHistory.length + 1;

    if (exam.max_attempts > 0 && studentHistory.length >= exam.max_attempts) {
      return res.status(403).json({ message: 'Batas percobaan telah terlampaui' });
    }

    // Evaluate answers
    const evaluation = evaluateObjectiveAnswers(exam.list_soal, jawaban || {});

    const newRecord: RiwayatPercobaan = {
      id: `rw-${Date.now()}`,
      ujian_id: id,
      siswa_id,
      siswa_nama: siswa_nama || 'Siswa',
      siswa_nis: siswa_nis || '-',
      siswa_kelas: siswa_kelas || '-',
      percobaan_ke: nextAttemptNum,
      jawaban: jawaban || {},
      skor_objektif: evaluation.skor_objektif,
      total_skor_objektif_maks: evaluation.total_skor_objektif_maks,
      skor_essai: 0,
      total_skor_essai_maks: evaluation.total_skor_essai_maks,
      total_skor: evaluation.skor_objektif, // Essay pending manual check
      status_essai: evaluation.status_essai,
      waktu_mulai: waktu_mulai || new Date().toISOString(),
      waktu_selesai: new Date().toISOString(),
      durasi_detik: durasi_detik || 0,
    };

    riwayats.unshift(newRecord);

    res.status(201).json({
      success: true,
      message: 'Ujian berhasil dikirim dan dikoreksi otomatis!',
      result: newRecord,
    });
  });

  // 7. RIWAYAT PERCOBAAN & REPORT
  app.get('/api/riwayat', (req, res) => {
    const { ujian_id, siswa_id, guru_id, author_id } = req.query;
    let list = riwayats;

    const teacherId = (guru_id as string) || (author_id as string);
    if (teacherId) {
      const teacher = users.find((u) => u.id === teacherId && u.role === 'guru');
      const teacherExamIds = new Set(
        ujians
          .filter(
            (u) =>
              u.author_id === teacherId ||
              (teacher && u.author_nama === teacher.nama) ||
              (teacher?.mata_pelajaran &&
                u.mata_pelajaran.toLowerCase() === teacher.mata_pelajaran.toLowerCase())
          )
          .map((u) => u.id)
      );

      list = list.filter((r) => {
        if (teacherExamIds.has(r.ujian_id)) return true;
        if (teacher?.kelas_ajar && teacher.kelas_ajar.includes(r.siswa_kelas)) return true;
        return false;
      });
    }

    if (ujian_id) {
      list = list.filter((r) => r.ujian_id === ujian_id);
    }
    if (siswa_id) {
      list = list.filter((r) => r.siswa_id === siswa_id);
    }

    res.json(list);
  });

  // 8. ADMIN ESSAY GRADING
  app.put('/api/riwayat/:id/koreksi-essai', (req, res) => {
    const { id } = req.params;
    const { catat_essai } = req.body; // Map of question num -> { poin, catatan }

    const index = riwayats.findIndex((r) => r.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Riwayat percobaan tidak ditemukan' });
    }

    let totalEssayScore = 0;
    if (catat_essai) {
      Object.values(catat_essai as Record<string, { poin: number }>).forEach((item) => {
        totalEssayScore += Number(item.poin) || 0;
      });
    }

    const updated = {
      ...riwayats[index],
      catat_essai,
      skor_essai: totalEssayScore,
      total_skor: riwayats[index].skor_objektif + totalEssayScore,
      status_essai: 'dikoreksi' as const,
    };

    riwayats[index] = updated;
    res.json(updated);
  });

  // 9. ADMIN EDIT RIWAYAT (EDIT NILAI / HASIL UJIAN)
  app.put('/api/riwayat/:id', (req, res) => {
    const { id } = req.params;
    const {
      skor_objektif,
      skor_essai,
      total_skor,
      status_essai,
      catatan_guru,
      kkm,
      percobaan_ke,
      durasi_detik,
      siswa_nama,
      siswa_nis,
      siswa_kelas,
    } = req.body;

    const index = riwayats.findIndex((r) => r.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Data hasil ujian tidak ditemukan' });
    }

    const current = riwayats[index];
    const newObjScore = skor_objektif !== undefined ? Number(skor_objektif) : current.skor_objektif;
    const newEssayScore = skor_essai !== undefined ? Number(skor_essai) : current.skor_essai;
    const newTotalScore = total_skor !== undefined ? Number(total_skor) : newObjScore + newEssayScore;

    const updated: RiwayatPercobaan = {
      ...current,
      siswa_nama: siswa_nama || current.siswa_nama,
      siswa_nis: siswa_nis || current.siswa_nis,
      siswa_kelas: siswa_kelas || current.siswa_kelas,
      percobaan_ke: percobaan_ke !== undefined ? Number(percobaan_ke) : current.percobaan_ke,
      skor_objektif: newObjScore,
      skor_essai: newEssayScore,
      total_skor: newTotalScore,
      status_essai: status_essai || current.status_essai,
      catatan_guru: catatan_guru !== undefined ? catatan_guru : current.catatan_guru,
      kkm: kkm !== undefined ? Number(kkm) : current.kkm,
      durasi_detik: durasi_detik !== undefined ? Number(durasi_detik) : current.durasi_detik,
    };

    riwayats[index] = updated;
    res.json({ message: 'Hasil ujian berhasil diperbarui', data: updated });
  });

  // 10. ADMIN DELETE RIWAYAT (HAPUS HASIL UJIAN)
  app.delete('/api/riwayat/:id', (req, res) => {
    const { id } = req.params;
    const index = riwayats.findIndex((r) => r.id === id);
    if (index === -1) {
      return res.status(404).json({ message: 'Data hasil ujian tidak ditemukan' });
    }

    const deleted = riwayats.splice(index, 1);
    res.json({ message: 'Data hasil ujian berhasil dihapus', data: deleted[0] });
  });

  // 11. BATCH DELETE RIWAYAT
  app.post('/api/riwayat/batch-delete', (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'Daftar ID hasil ujian wajib disediakan' });
    }

    const initialLength = riwayats.length;
    riwayats = riwayats.filter((r) => !ids.includes(r.id));
    const deletedCount = initialLength - riwayats.length;

    res.json({ message: `${deletedCount} data hasil ujian berhasil dihapus`, count: deletedCount });
  });

  // 12. UPDATE KKM UJIAN
  app.put('/api/ujians/:id/kkm', (req, res) => {
    const { id } = req.params;
    const { kkm } = req.body;

    const exam = ujians.find((u) => u.id === id);
    if (!exam) {
      return res.status(404).json({ message: 'Ujian tidak ditemukan' });
    }

    const kkmVal = Math.min(100, Math.max(0, Number(kkm) || 75));
    exam.kkm = kkmVal;

    res.json({ message: `KKM ujian "${exam.judul}" berhasil diubah menjadi ${kkmVal}`, kkm: kkmVal, exam });
  });

  // --- VITE DEVELOPMENT MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server CBT running on http://localhost:${PORT}`);
  });
}

startServer();
