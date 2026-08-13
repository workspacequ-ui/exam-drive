import React, { useState } from 'react';
import { Database, Copy, Check, Server, FileCode, Code2 } from 'lucide-react';

export const DatabaseSchemaDocs: React.FC = () => {
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedPhp, setCopiedPhp] = useState(false);

  const sqlDDL = `-- ============================================================
-- SKEMA DATABASE MYSQL UNTUK CBT ONLINE BERBASIS PDF DRIVE
-- ============================================================

CREATE DATABASE IF NOT EXISTS \`db_cbt_drive\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE \`db_cbt_drive\`;

-- 1. TABEL USERS (Multi-Role: Admin & Siswa)
CREATE TABLE IF NOT EXISTS \`users\` (
  \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
  \`nis_nip\` VARCHAR(30) NOT NULL UNIQUE,
  \`nama\` VARCHAR(100) NOT NULL,
  \`password\` VARCHAR(255) NOT NULL,
  \`role\` ENUM('admin', 'siswa') NOT NULL DEFAULT 'siswa',
  \`kelas\` VARCHAR(30) NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. TABEL KELAS (Master Kelas)
CREATE TABLE IF NOT EXISTS \`kelases\` (
  \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
  \`kode\` VARCHAR(30) NOT NULL UNIQUE,
  \`nama\` VARCHAR(50) NOT NULL UNIQUE,
  \`jurusan\` VARCHAR(50) NULL,
  \`wali_kelas\` VARCHAR(100) NULL,
  \`deskripsi\` VARCHAR(255) NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. TABEL UJIAN (Master Ujian & Arsip)
CREATE TABLE IF NOT EXISTS \`ujians\` (
  \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
  \`judul\` VARCHAR(150) NOT NULL,
  \`mata_pelajaran\` VARCHAR(80) NOT NULL,
  \`kelas_target\` VARCHAR(50) NOT NULL DEFAULT 'Semua Kelas',
  \`durasi_menit\` INT NOT NULL DEFAULT 30,
  \`drive_pdf_url\` TEXT NOT NULL,
  \`token\` VARCHAR(20) NOT NULL,
  \`max_attempts\` INT NOT NULL DEFAULT 1 COMMENT '-1 untuk Unlimited',
  \`total_soal\` INT NOT NULL DEFAULT 0,
  \`status\` ENUM('aktif', 'nonaktif', 'arsip') NOT NULL DEFAULT 'aktif',
  \`is_archived\` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 jika diarsipkan',
  \`archived_at\` DATETIME NULL,
  \`archived_reason\` VARCHAR(255) NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. TABEL SOAL & KUNCI JAWABAN
CREATE TABLE IF NOT EXISTS \`soals\` (
  \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
  \`ujian_id\` VARCHAR(50) NOT NULL,
  \`nomor_soal\` INT NOT NULL,
  \`tipe_soal\` ENUM('pg_standard', 'benar_salah', 'mc_kompleks', 'essai') NOT NULL,
  \`teks_soal\` TEXT NULL,
  \`opsi_jawaban\` JSON NULL COMMENT 'Array opsi misal ["A","B","C","D","E"]',
  \`kunci_jawaban\` TEXT NOT NULL COMMENT 'Single string / JSON array untuk MC Kompleks',
  \`bobot_nilai\` FLOAT NOT NULL DEFAULT 10,
  \`rubrik_essai\` TEXT NULL,
  FOREIGN KEY (\`ujian_id\`) REFERENCES \`ujians\`(\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. TABEL RIWAYAT PERCOBAAN & SKOR
CREATE TABLE IF NOT EXISTS \`riwayat_percobaans\` (
  \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
  \`ujian_id\` VARCHAR(50) NOT NULL,
  \`siswa_id\` VARCHAR(50) NOT NULL,
  \`percobaan_ke\` INT NOT NULL DEFAULT 1,
  \`jawaban_json\` LONGTEXT NOT NULL COMMENT 'JSON snapshot jawaban siswa',
  \`skor_objektif\` FLOAT NOT NULL DEFAULT 0,
  \`total_skor_objektif_maks\` FLOAT NOT NULL DEFAULT 0,
  \`skor_essai\` FLOAT NOT NULL DEFAULT 0,
  \`total_skor_essai_maks\` FLOAT NOT NULL DEFAULT 0,
  \`total_skor\` FLOAT NOT NULL DEFAULT 0,
  \`status_essai\` ENUM('dikoreksi', 'menunggu', 'tanpa_essai') NOT NULL DEFAULT 'tanpa_essai',
  \`catat_essai_json\` TEXT NULL,
  \`waktu_mulai\` DATETIME NOT NULL,
  \`waktu_selesai\` DATETIME NOT NULL,
  \`durasi_detik\` INT NOT NULL DEFAULT 0,
  FOREIGN KEY (\`ujian_id\`) REFERENCES \`ujians\`(\`id\`) ON DELETE CASCADE,
  FOREIGN KEY (\`siswa_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

  const phpSnippet = `<?php
// sample_koreksi_cbt.php - Backend Auto-Grading Script (PHP MySQLi)
header('Content-Type: application/json');
require_once 'koneksi.php';

$input = json_decode(file_get_contents('php://input'), true);
$ujian_id = $input['ujian_id'];
$siswa_id = $input['siswa_id'];
$jawaban = $input['jawaban']; // Map nomor_soal -> jawaban

// 1. Ambil Kunci Jawaban
$querySoal = "SELECT * FROM soals WHERE ujian_id = '$ujian_id'";
$resSoal = mysqli_query($conn, $querySoal);

$skor_objektif = 0;
$max_objektif = 0;
$has_essai = false;

while ($soal = mysqli_fetch_assoc($resSoal)) {
    $num = $soal['nomor_soal'];
    $tipe = $soal['tipe_soal'];
    $bobot = (float)$soal['bobot_nilai'];
    $kunci = $soal['kunci_jawaban'];
    $user_ans = $jawaban[$num] ?? null;

    if ($tipe == 'essai') {
        $has_essai = true;
        continue;
    }

    $max_objektif += $bobot;

    if ($tipe == 'pg_standard' || $tipe == 'benar_salah') {
        if (strtoupper(trim($user_ans)) === strtoupper(trim($kunci))) {
            $skor_objektif += $bobot;
        }
    } else if ($tipe == 'mc_kompleks') {
        $kunci_arr = json_decode($kunci, true);
        if (is_array($user_ans) && is_array($kunci_arr)) {
            sort($user_ans);
            sort($kunci_arr);
            if ($user_ans === $kunci_arr) {
                $skor_objektif += $bobot;
            }
        }
    }
}

// 2. Simpan Riwayat Percobaan
$status_essai = $has_essai ? 'menunggu' : 'tanpa_essai';
$jawaban_json = mysqli_real_escape_string($conn, json_encode($jawaban));

$sqlInsert = "INSERT INTO riwayat_percobaans 
(id, ujian_id, siswa_id, percobaan_ke, jawaban_json, skor_objektif, total_skor, status_essai, waktu_mulai, waktu_selesai)
VALUES 
(UUID(), '$ujian_id', '$siswa_id', 1, '$jawaban_json', $skor_objektif, $skor_objektif, '$status_essai', NOW(), NOW())";

mysqli_query($conn, $sqlInsert);

echo json_encode(['status' => 'success', 'skor_objektif' => $skor_objektif, 'status_essai' => $status_essai]);
?>`;

  const copyToClipboard = (text: string, type: 'sql' | 'php') => {
    navigator.clipboard.writeText(text);
    if (type === 'sql') {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } else {
      setCopiedPhp(true);
      setTimeout(() => setCopiedPhp(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Skema & Arsitektur Database MySQL</h2>
              <p className="text-xs text-slate-500">
                Struktur tabel lengkap (DDL) untuk implementasi PHP/MySQL atau Node.js
              </p>
            </div>
          </div>
          <button
            onClick={() => copyToClipboard(sqlDDL, 'sql')}
            className="flex items-center gap-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
          >
            {copiedSql ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedSql ? 'Disalin!' : 'Salin SQL DDL'}
          </button>
        </div>

        <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono overflow-x-auto max-h-96 leading-relaxed border border-slate-800">
          <code>{sqlDDL}</code>
        </pre>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <Code2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Contoh Script Backend Auto-Grading (PHP MySQLi)</h2>
              <p className="text-xs text-slate-500">
                Panduan integrasi logika penskoran otomatis untuk backend PHP
              </p>
            </div>
          </div>
          <button
            onClick={() => copyToClipboard(phpSnippet, 'php')}
            className="flex items-center gap-2 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
          >
            {copiedPhp ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedPhp ? 'Disalin!' : 'Salin Code PHP'}
          </button>
        </div>

        <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono overflow-x-auto max-h-96 leading-relaxed border border-slate-800">
          <code>{phpSnippet}</code>
        </pre>
      </div>
    </div>
  );
};
