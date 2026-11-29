/**
 * Sample MRSM data for Phases 0–5. All people, numbers and emails are fictional.
 *
 * Users cover all 12 roles. The multi-role teacher is Hajah Rosnah (u-08):
 * PENYELARAS_SP for the whole Sukan & Permainan category, and PENASIHAT_KP for Persatuan Bahasa Melayu.
 */
import type { TableMap } from "./types";

type SeedData = { [T in keyof TableMap]: TableMap[T][] };

export const seedData: SeedData = {
  Users: [
    { user_id: "u-01", no_gaji: "100101", nama: "Ahmad Faizal bin Hassan", email: "faizal@mrsm.example", jawatan: "Pegawai Teknologi Maklumat", aktif: true },
    { user_id: "u-02", no_gaji: "100102", nama: "Nurul Aina binti Zakaria", email: "aina@mrsm.example", jawatan: "Penolong Pegawai Tadbir", aktif: true },
    { user_id: "u-03", no_gaji: "100103", nama: "Dr. Mohd Hafiz bin Abdullah", email: "hafiz@mrsm.example", jawatan: "Timbalan Pengetua Pembangunan Bakat", aktif: true },
    { user_id: "u-04", no_gaji: "100104", nama: "Siti Mariam binti Osman", email: "mariam@mrsm.example", jawatan: "Ketua Penyelaras Kokurikulum", aktif: true },
    { user_id: "u-05", no_gaji: "100105", nama: "Kamarul Ariffin bin Yusof", email: "kamarul@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-06", no_gaji: "100106", nama: "Farah Hanim binti Ismail", email: "farah@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-07", no_gaji: "100107", nama: "Tan Wei Ming", email: "weiming@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-08", no_gaji: "100108", nama: "Hajah Rosnah binti Ahmad", email: "rosnah@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-09", no_gaji: "100109", nama: "Muhammad Syafiq bin Rahman", email: "syafiq@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-10", no_gaji: "100110", nama: "Nor Azlina binti Kassim", email: "azlina@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-11", no_gaji: "100111", nama: "Rajesh a/l Subramaniam", email: "rajesh@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-12", no_gaji: "100112", nama: "Zulkifli bin Mat Saman", email: "zulkifli@mrsm.example", jawatan: "Guru Akademik", aktif: true },
    { user_id: "u-13", no_gaji: "100113", nama: "Aminah binti Daud", email: "aminah@mrsm.example", jawatan: "Guru Akademik", aktif: true },
  ],

  User_Roles: [
    { assignment_id: "ur-01", user_id: "u-01", role: "SUPER_ADMIN", kategori_koku: null, unit_id: null },
    { assignment_id: "ur-02", user_id: "u-02", role: "ADMIN", kategori_koku: null, unit_id: null },
    { assignment_id: "ur-03", user_id: "u-03", role: "TPPB", kategori_koku: null, unit_id: null },
    { assignment_id: "ur-04", user_id: "u-04", role: "KETUA_PENYELARAS", kategori_koku: null, unit_id: null },
    { assignment_id: "ur-05", user_id: "u-05", role: "PENYELARAS_BB", kategori_koku: "BB", unit_id: null },
    { assignment_id: "ur-06", user_id: "u-06", role: "PENYELARAS_KP", kategori_koku: "KP", unit_id: null },
    { assignment_id: "ur-07", user_id: "u-07", role: "PENYELARAS_SKP", kategori_koku: "SKP", unit_id: null },
    // Multi-role teacher
    { assignment_id: "ur-08", user_id: "u-08", role: "PENYELARAS_SP", kategori_koku: "SP", unit_id: null },
    { assignment_id: "ur-09", user_id: "u-08", role: "PENASIHAT_KP", kategori_koku: "KP", unit_id: "unit-kp-02" },
    { assignment_id: "ur-10", user_id: "u-09", role: "PENASIHAT_BB", kategori_koku: "BB", unit_id: "unit-bb-01" },
    { assignment_id: "ur-11", user_id: "u-10", role: "PENASIHAT_KP", kategori_koku: "KP", unit_id: "unit-kp-01" },
    { assignment_id: "ur-12", user_id: "u-11", role: "PENASIHAT_SP", kategori_koku: "SP", unit_id: "unit-sp-01" },
    { assignment_id: "ur-13", user_id: "u-12", role: "PENASIHAT_SKP", kategori_koku: "SKP", unit_id: "unit-skp-01" },
    { assignment_id: "ur-14", user_id: "u-13", role: "PENASIHAT_BB", kategori_koku: "BB", unit_id: "unit-bb-02" },
  ],

  Unit_Koku: [
    { unit_id: "unit-bb-01", nama_unit: "Kadet Polis", kategori: "BB", status: "AKTIF" },
    { unit_id: "unit-bb-02", nama_unit: "Pengakap", kategori: "BB", status: "AKTIF" },
    { unit_id: "unit-kp-01", nama_unit: "Kelab Robotik", kategori: "KP", status: "AKTIF" },
    { unit_id: "unit-kp-02", nama_unit: "Persatuan Bahasa Melayu", kategori: "KP", status: "AKTIF" },
    { unit_id: "unit-sp-01", nama_unit: "Bola Sepak", kategori: "SP", status: "AKTIF" },
    { unit_id: "unit-sp-02", nama_unit: "Badminton", kategori: "SP", status: "AKTIF" },
    { unit_id: "unit-skp-01", nama_unit: "Majlis Perwakilan Pelajar", kategori: "SKP", status: "AKTIF" },
    { unit_id: "unit-skp-02", nama_unit: "Badan Pengawas", kategori: "SKP", status: "TIDAK_AKTIF" },
  ],

  Pelajar: [
    { no_maktab: "M24001", nama: "Aiman Hakimi bin Rosli", rumah_sukan: "Hang Tuah", tingkatan: 4, kelas: "4 Bestari", aktif: true },
    { no_maktab: "M24002", nama: "Nur Batrisyia binti Azman", rumah_sukan: "Hang Jebat", tingkatan: 4, kelas: "4 Bestari", aktif: true },
    { no_maktab: "M24003", nama: "Daniel Iskandar bin Fauzi", rumah_sukan: "Hang Kasturi", tingkatan: 4, kelas: "4 Cemerlang", aktif: true },
    { no_maktab: "M24004", nama: "Siti Humaira binti Hamdan", rumah_sukan: "Hang Lekir", tingkatan: 4, kelas: "4 Cemerlang", aktif: true },
    { no_maktab: "M24005", nama: "Lim Jia Hui", rumah_sukan: "Hang Tuah", tingkatan: 4, kelas: "4 Dinamik", aktif: true },
    { no_maktab: "M24006", nama: "Muhammad Irfan bin Jamal", rumah_sukan: "Hang Jebat", tingkatan: 4, kelas: "4 Dinamik", aktif: true },
    { no_maktab: "M25001", nama: "Ahmad Zikri bin Halim", rumah_sukan: "Hang Kasturi", tingkatan: 3, kelas: "3 Bestari", aktif: true },
    { no_maktab: "M25002", nama: "Aisyah Sofea binti Nordin", rumah_sukan: "Hang Lekir", tingkatan: 3, kelas: "3 Bestari", aktif: true },
    { no_maktab: "M25003", nama: "Harith Danial bin Shukri", rumah_sukan: "Hang Tuah", tingkatan: 3, kelas: "3 Cemerlang", aktif: true },
    { no_maktab: "M25004", nama: "Kavitha a/p Raman", rumah_sukan: "Hang Jebat", tingkatan: 3, kelas: "3 Cemerlang", aktif: true },
    { no_maktab: "M26001", nama: "Nur Alya Qistina binti Rahim", rumah_sukan: "Hang Kasturi", tingkatan: 2, kelas: "2 Bestari", aktif: true },
    { no_maktab: "M26002", nama: "Amir Haziq bin Sulaiman", rumah_sukan: "Hang Lekir", tingkatan: 2, kelas: "2 Bestari", aktif: true },
    { no_maktab: "M26003", nama: "Puteri Balqis binti Hisham", rumah_sukan: "Hang Tuah", tingkatan: 2, kelas: "2 Cemerlang", aktif: true },
    { no_maktab: "M27001", nama: "Ilham Firdaus bin Azizi", rumah_sukan: "Hang Jebat", tingkatan: 1, kelas: "1 Bestari", aktif: true },
    { no_maktab: "M27002", nama: "Wan Nur Iman binti Wan Ali", rumah_sukan: "Hang Kasturi", aktif: true },
    { no_maktab: "M23001", nama: "Haikal Ridzuan bin Omar", rumah_sukan: "Hang Lekir", tingkatan: 5, kelas: "5 Bestari", aktif: false },
  ],

  Ahli_Unit: [
    { ahli_id: "ah-01", unit_id: "unit-bb-01", no_maktab: "M24001", jawatan_pelajar: "Ketua", tarikh_daftar: "2026-01-12", didaftar_oleh: "u-09" },
    { ahli_id: "ah-02", unit_id: "unit-bb-01", no_maktab: "M24006", jawatan_pelajar: "Setiausaha", tarikh_daftar: "2026-01-12", didaftar_oleh: "u-09" },
    { ahli_id: "ah-03", unit_id: "unit-bb-01", no_maktab: "M25003", jawatan_pelajar: "Ahli", tarikh_daftar: "2026-01-12", didaftar_oleh: "u-09" },
    { ahli_id: "ah-04", unit_id: "unit-bb-01", no_maktab: "M26002", jawatan_pelajar: "Ahli", tarikh_daftar: "2026-01-14", didaftar_oleh: "u-05" },
    { ahli_id: "ah-05", unit_id: "unit-kp-01", no_maktab: "M24003", jawatan_pelajar: "Pengerusi", tarikh_daftar: "2026-01-13", didaftar_oleh: "u-10" },
    { ahli_id: "ah-06", unit_id: "unit-kp-01", no_maktab: "M24005", jawatan_pelajar: "Ahli", tarikh_daftar: "2026-01-13", didaftar_oleh: "u-10" },
    { ahli_id: "ah-07", unit_id: "unit-kp-01", no_maktab: "M27001", jawatan_pelajar: "Ahli", tarikh_daftar: "2026-01-13", didaftar_oleh: "u-10" },
    { ahli_id: "ah-08", unit_id: "unit-kp-02", no_maktab: "M24002", jawatan_pelajar: "Pengerusi", tarikh_daftar: "2026-01-15", didaftar_oleh: "u-08" },
    { ahli_id: "ah-09", unit_id: "unit-kp-02", no_maktab: "M25004", jawatan_pelajar: "Ahli", tarikh_daftar: "2026-01-15", didaftar_oleh: "u-08" },
    { ahli_id: "ah-10", unit_id: "unit-sp-01", no_maktab: "M24004", jawatan_pelajar: "Kapten", tarikh_daftar: "2026-01-16", didaftar_oleh: "u-11" },
    { ahli_id: "ah-11", unit_id: "unit-sp-01", no_maktab: "M25001", jawatan_pelajar: "Ahli", tarikh_daftar: "2026-01-16", didaftar_oleh: "u-11" },
    { ahli_id: "ah-12", unit_id: "unit-skp-01", no_maktab: "M25002", jawatan_pelajar: "Yang Dipertua", tarikh_daftar: "2026-01-19", didaftar_oleh: "u-12" },
    { ahli_id: "ah-13", unit_id: "unit-skp-01", no_maktab: "M26001", jawatan_pelajar: "Ahli", tarikh_daftar: "2026-01-19", didaftar_oleh: "u-12" },
  ],

  Rancangan_Tahunan: [
    { rt_id: "rt-01", unit_id: "unit-bb-01", tahun: 2026, isi_rancangan: "Latihan kawad mingguan, kursus asas kepolisan (Mac), perkhemahan unit (Jun), pertandingan kawad peringkat negeri (Ogos).", status: "DISAHKAN", disahkan_oleh: "u-04", tarikh_sah: "2026-01-20", ulasan: null },
    { rt_id: "rt-02", unit_id: "unit-kp-01", tahun: 2026, isi_rancangan: "Bengkel Arduino asas, projek robot pengesan garisan, persediaan pertandingan robotik kebangsaan.", status: "DISAHKAN", disahkan_oleh: "u-03", tarikh_sah: "2026-01-22", ulasan: null },
    { rt_id: "rt-03", unit_id: "unit-kp-02", tahun: 2026, isi_rancangan: "Bulan Bahasa Kebangsaan, pertandingan pidato dan syarahan, bengkel penulisan kreatif.", status: "DIHANTAR", disahkan_oleh: null, tarikh_sah: null, ulasan: null },
    { rt_id: "rt-04", unit_id: "unit-sp-01", tahun: 2026, isi_rancangan: "Latihan kecergasan, liga dalaman antara rumah sukan, perlawanan persahabatan.", status: "DRAF", disahkan_oleh: null, tarikh_sah: null, ulasan: null },
    { rt_id: "rt-05", unit_id: "unit-skp-01", tahun: 2026, isi_rancangan: "Mesyuarat agung, kursus kepimpinan, program khidmat masyarakat.", status: "PERLU_PEMBETULAN", disahkan_oleh: null, tarikh_sah: null, ulasan: "Sila nyatakan tarikh dan sasaran bagi setiap program." },
  ],

  Laporan_Pertemuan: [
    {
      laporan_id: "lp-01", unit_id: "unit-bb-01", kategori: "BB", tarikh: "2026-02-04", bil_pertemuan: 1,
      masa_mula: "15:00", masa_tamat: "17:00", objektif: "Memperkenalkan unit dan asas kawad kaki.",
      aktiviti: "Taklimat unit, pemilihan AJK, latihan kawad kaki asas.", gambar_urls: [],
      disediakan_oleh: "u-09", jawatan_penyedia: "Guru Penasihat Kadet Polis", status: "DISAHKAN",
      disemak_oleh: "u-05", disahkan_oleh: "u-04", jawatan_pengesah: "Ketua Penyelaras Kokurikulum",
      ulasan: null, tarikh_cipta: "2026-02-04T18:20:00+08:00",
      tarikh_semak: "2026-02-06T09:15:00+08:00", tarikh_sah: "2026-02-07T11:30:00+08:00",
    },
    {
      laporan_id: "lp-02", unit_id: "unit-bb-01", kategori: "BB", tarikh: "2026-02-11", bil_pertemuan: 2,
      masa_mula: "15:00", masa_tamat: "17:00", objektif: "Memantapkan kawad kaki dan disiplin.",
      aktiviti: "Latihan kawad, kuiz pengetahuan am kepolisan.", gambar_urls: [],
      disediakan_oleh: "u-09", jawatan_penyedia: "Guru Penasihat Kadet Polis", status: "DISEMAK",
      disemak_oleh: "u-05", disahkan_oleh: null, jawatan_pengesah: null,
      ulasan: null, tarikh_cipta: "2026-02-11T17:45:00+08:00",
      tarikh_semak: "2026-02-13T10:00:00+08:00", tarikh_sah: null,
    },
    {
      laporan_id: "lp-03", unit_id: "unit-kp-01", kategori: "KP", tarikh: "2026-02-05", bil_pertemuan: 1,
      masa_mula: "14:30", masa_tamat: "16:30", objektif: "Mengenal komponen asas Arduino.",
      aktiviti: "Demonstrasi papan Arduino dan sensor, aktiviti berkumpulan.", gambar_urls: [],
      disediakan_oleh: "u-10", jawatan_penyedia: "Guru Penasihat Kelab Robotik", status: "DIHANTAR",
      disemak_oleh: null, disahkan_oleh: null, jawatan_pengesah: null,
      ulasan: null, tarikh_cipta: "2026-02-05T17:00:00+08:00", tarikh_semak: null, tarikh_sah: null,
    },
    {
      laporan_id: "lp-04", unit_id: "unit-kp-01", kategori: "KP", tarikh: "2026-02-12", bil_pertemuan: 2,
      masa_mula: "14:30", masa_tamat: "16:30", objektif: "Membina litar LED mudah.",
      aktiviti: "Latihan membina litar.", gambar_urls: [],
      disediakan_oleh: "u-10", jawatan_penyedia: "Guru Penasihat Kelab Robotik", status: "PERLU_PEMBETULAN",
      disemak_oleh: "u-06", disahkan_oleh: null, jawatan_pengesah: null,
      ulasan: "Sila lengkapkan butiran aktiviti dan lampirkan gambar.", tarikh_cipta: "2026-02-12T16:50:00+08:00", tarikh_semak: null, tarikh_sah: null,
    },
    {
      laporan_id: "lp-05", unit_id: "unit-kp-01", kategori: "KP", tarikh: "2026-02-19", bil_pertemuan: 3,
      masa_mula: "14:30", masa_tamat: "16:30", objektif: "Memperkenalkan motor dan pemacu.",
      aktiviti: "", gambar_urls: [],
      disediakan_oleh: "u-10", jawatan_penyedia: "Guru Penasihat Kelab Robotik", status: "DRAF",
      disemak_oleh: null, disahkan_oleh: null, jawatan_pengesah: null,
      ulasan: null, tarikh_cipta: "2026-02-19T16:40:00+08:00", tarikh_semak: null, tarikh_sah: null,
    },
  ],

  Kehadiran: [
    { kehadiran_id: "kh-01", laporan_id: "lp-01", jumlah_ahli: 4, jumlah_hadir: 4, senarai_tidak_hadir_no_maktab: [] },
    { kehadiran_id: "kh-02", laporan_id: "lp-02", jumlah_ahli: 4, jumlah_hadir: 3, senarai_tidak_hadir_no_maktab: ["M26002"] },
    { kehadiran_id: "kh-03", laporan_id: "lp-03", jumlah_ahli: 3, jumlah_hadir: 3, senarai_tidak_hadir_no_maktab: [] },
    { kehadiran_id: "kh-04", laporan_id: "lp-04", jumlah_ahli: 3, jumlah_hadir: 2, senarai_tidak_hadir_no_maktab: ["M27001"] },
  ],

  Pengumuman: [
    { id: "pg-01", tajuk: "Pendaftaran Kokurikulum 2026", kandungan: "Semua guru penasihat diminta melengkapkan pendaftaran ahli unit sebelum 31 Januari 2026.", tarikh: "2026-01-05", dibuat_oleh: "u-02", aktif: true },
    { id: "pg-02", tajuk: "Hantar Rancangan Tahunan", kandungan: "Rancangan Tahunan Koku perlu disahkan sebelum laporan pertemuan pertama boleh dihantar.", tarikh: "2026-01-08", dibuat_oleh: "u-04", aktif: true },
    { id: "pg-03", tajuk: "Hari Kokurikulum 2025", kandungan: "Terima kasih atas penyertaan semua unit.", tarikh: "2025-10-20", dibuat_oleh: "u-02", aktif: false },
  ],

  Takwim_Koku: [
    { id: "tk-01", tarikh: "2026-02-04", perkara: "Pertemuan Koku Mingguan Bermula", kategori: "UMUM", catatan: "Setiap Rabu, 3.00–5.00 petang" },
    { id: "tk-02", tarikh: "2026-03-14", perkara: "Kejohanan Olahraga Tahunan", kategori: "SP", catatan: "Padang utama" },
    { id: "tk-03", tarikh: "2026-06-20", perkara: "Perkhemahan Badan Beruniform", kategori: "BB", catatan: "3 hari 2 malam" },
    { id: "tk-04", tarikh: "2026-07-10", perkara: "Hari Kokurikulum", kategori: "UMUM", catatan: "Pameran semua unit" },
  ],

  Muat_Turun: [
    { id: "mt-01", nama_borang: "Borang Rancangan Tahunan Koku", kategori: "UMUM", drive_file_id: "mock-file-rt", drive_url: "#", tarikh_muat_naik: "2026-01-03" },
    { id: "mt-02", nama_borang: "Borang Kebenaran Ibu Bapa (Perkhemahan)", kategori: "BB", drive_file_id: "mock-file-kebenaran", drive_url: "#", tarikh_muat_naik: "2026-01-10" },
    { id: "mt-03", nama_borang: "Borang Penyertaan Pertandingan", kategori: "SP", drive_file_id: "mock-file-penyertaan", drive_url: "#", tarikh_muat_naik: "2026-01-18" },
  ],

  Notifikasi: [
    { notif_id: "nt-01", kepada_user_id: "u-06", dari_user_id: "u-04", mesej: "Peringatan: Laporan Pertemuan Bil. 1 Kelab Robotik belum disemak.", dibaca: false, tarikh: "2026-02-09T08:30:00+08:00" },
    { notif_id: "nt-02", kepada_user_id: "u-10", dari_user_id: "u-06", mesej: "Laporan Pertemuan Bil. 2 Kelab Robotik perlu pembetulan.", dibaca: true, tarikh: "2026-02-13T09:10:00+08:00" },
  ],

  Audit_Logs: [
    { log_id: "log-01", user_id: "u-09", no_gaji: "100109", aksi: "LOGIN", modul: "AUTH", butiran: "Log masuk berjaya", masa: "2026-02-04T18:00:00+08:00" },
    { log_id: "log-02", user_id: null, no_gaji: "999999", aksi: "LOGIN_GAGAL", modul: "AUTH", butiran: "No Gaji tidak dijumpai", masa: "2026-02-05T07:45:00+08:00" },
  ],
};
