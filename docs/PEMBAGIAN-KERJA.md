# Pembagian Kerja Lengkap — Dina Becik

> Acuan: Panduan Proyek bagian 11 & 12, disesuaikan dengan struktur repo.
> **Satu file = satu pemilik.** Jangan saling menimpa.

---

## Ringkasan Peran

| Anggota | Peran | Folder miliknya | Beban |
|---|---|---|---|
| **Agni** | Ketua & Logika Metode | `src/shared/`, `src/tests/` | Sedang, kritis |
| **Alia** | Backend & Database | `src/data/`, `src/auth/` | Sedang-berat |
| **Sri** | Frontend & Desain | `src/pages/`, `src/components/`, `src/styles/` | **Terbesar** |
| **Nadya** | Data, Weton & Dokumentasi | `src/fixtures/`, `docs/` | Sedang |

---

## AGNI — Ketua & Logika Metode

### File yang kamu miliki

```
src/shared/constants.js      ← sumber kebenaran semua nilai
src/shared/weton.js          ← hitungWeton, hitungSkorWeton
src/shared/wp.js             ← hitungWP, normalisasiBobot
src/shared/borda.js          ← hitungBorda, cekGerbangVoting
src/tests/acuan.test.js      ← 51 test pengunci angka Tabel 7.2/7.3
docs/EXCEL-ACUAN.md          ← dokumentasi hitungan Excel
```

### Tugas

| # | Tugas | Target | Status |
|---|---|---|---|
| A1 | Verifikasi WP (Tabel 7.2), Borda Modul resmi, dan pembanding Weighted Borda (Tabel 7.3) | Minggu 1 | ✅ Selesai (51 test acuan + 26 test Borda Modul; 105 test root) |
| A2 | Buat Excel acuan terpisah (bukti hitung manual) | Minggu 1 | ✅ (`Dina_Becik_Excel_Acuan.xlsx` dan `Dina_Becik_Excel_Acuan_BordaModul.xlsx`, keduanya 28 PASS) |
| A3 | Kunci kriteria & bobot final setelah konfirmasi dosen | Minggu 1 | ✅ Dikonfirmasi 16 Nov 2026; masuk lewat PR #15 (lihat `docs/EXCEL-ACUAN.md`) |
| A4 | Tinjau hasil hitung di database (peninjau silang untuk Alia) | Minggu 2–4 | ✅ Dikonfirmasi Agni 19 Nov 2026; bukti Firebase nyata sebelum Borda Modul resmi (`voting_hasil` E=35, kirim ulang 409) |
| A5 | Jaga jadwal & pimpin rapat 2×/minggu | Minggu 1–5 | ✅ Jadwal & koordinasi merge terjaga; notulen rapat tidak disimpan di repo |
| A6 | Tulis bagian metode pada laporan | Minggu 5 | ✅ `docs/laporan/BAB3-metode.md` (PR #16) |

### Yang kamu jaga

- **`constants.js` tidak boleh diubah tanpa persetujuan seluruh kelompok.** Semua modul bergantung padanya.
- Test di `src/tests/` adalah **alarm kelompok**. Jika merah, jangan merge.
- Pastikan tidak ada yang diam-diam mengganti WP dengan SAW.

### Pertanyaan yang harus kamu bisa jawab saat presentasi

- Mengapa WP, bukan SAW?
- Mengapa pangkat biaya negatif?
- Mengapa Borda memakai bobot jabatan?
- Bagaimana seri ditentukan?

---

## ALIA — Backend & Database

### File yang kamu miliki

```
src/data/kontrak.js          ← daftar fungsi wajib
src/data/index.js            ← titik ganti adapter
src/data/mockAdapter.js      ← adapter demo saat Firebase belum dikonfigurasi
src/data/firebaseAdapter.js  ← implementasi Firestore (22 fungsi kontrak)
src/auth/                    ← login & hak akses
worker/src/index.js          ← backend tepercaya (Cloudflare Worker)
firestore.rules              ← aturan keamanan Firestore
.env.example
```

### Tugas

| # | Tugas | Target | Status |
|---|---|---|---|
| B1 | Buat Firebase project + 3 akun Auth | Minggu 2 | ✅ (dikonfirmasi Alia) |
| B2 | Implementasi `firebaseAdapter.js` (22 fungsi) | Minggu 2 | ✅ (`src/tests/kontrak.test.js`) |
| B3 | Tulis Firestore rules (DM tidak bisa nilai atas nama lain) | Minggu 2 | ✅ (`firestore.rules`, default deny) |
| B4 | Halaman login + hak akses per peran | Minggu 2 | ✅ (`firebaseAuth.js`, pembatasan peran) |
| B5 | Status acara (Draft→Penilaian→Voting→Selesai) | Minggu 2–3 | ✅ (Worker + Dashboard) |
| B6 | Kunci penilaian terkirim (tidak bisa diubah) | Minggu 3 | ✅ (rules + Worker; uji T8) |
| B7 | Gerbang voting (terbuka hanya jika 3 DM kirim) | Minggu 4 | ✅ (Worker; uji T4) |
| B8 | Simpan `voting_hasil` sekali via transaksi Firestore | Minggu 4 | ✅ (Worker; uji T7) |
| B9 | Uji T1, T4, T7, T8 | Minggu 4–5 | ✅ (5 test Worker; CI lulus) |

### Kontrak yang WAJIB kamu patuhi

Signature 22 fungsi di `src/data/kontrak.js` **tidak boleh berubah**. Sri sudah
membangun halaman di atas signature itu. Kalau kamu mengubahnya, frontend rusak.

Semua fungsi **harus async**, meskipun datanya instan.

### Bahaya keamanan

⛔ **JANGAN PERNAH commit `serviceAccountKey.json`.** File itu bisa menghapus
seluruh database. Sudah masuk `.gitignore` — jangan di-force add.

✅ `apiKey` Firebase di frontend **aman** dipublikasikan. Itu desain Firebase.

### Peninjau kamu

**Agni** meninjau hasil hitung di database sebelum dianggap selesai.

---

## SRI — Frontend & Desain (KAMU)

### File yang kamu miliki

```
src/pages/          ← semua halaman
src/components/     ← semua komponen UI
src/styles/         ← design token
public/             ← aset gambar, motif batik
```

### Tugas

| # | Tugas | Prioritas | Target | Status |
|---|---|---|---|---|
| S1 | Design token + layout dasar (navbar, footer) | Wajib | Minggu 1 | ✅ |
| S2 | Halaman Login (3 peran) | Wajib | Minggu 1–2 | ✅ |
| S3 | Dashboard (status acara + status 3 DM) | Wajib | Minggu 2 | ✅ |
| S4 | Halaman Data Acara & Kandidat | Wajib | Minggu 2 | ✅ |
| S5 | Halaman Atur Bobot (5 slider + validasi 100%) | Wajib | Minggu 3 | ✅ |
| S6 | Halaman Hasil Penilaian Saya (tabel S, V, ranking + Kirim) | Wajib | Minggu 3 | ✅ |
| S7 | Halaman Konsensus & Hasil (kartu pemenang + tabel Borda) | Wajib | Minggu 4 | ✅ |
| S8 | Grafik perbandingan ranking | Plus | Minggu 5 | ✅ (`src/components/GrafikBorda.jsx`, PR #33) |
| S9 | Kalender visual dengan weton | Plus | Minggu 5 | ✅ (`src/components/KalenderWeton.jsx`, PR #33) |
| S10 | Ekspor PDF | Plus | Minggu 5 | ✅ (`HalamanHasil.jsx`, PR #32) |
| S11 | Riwayat keputusan | Plus | Minggu 5 | ✅ (`src/pages/HalamanRiwayat.jsx`, PR #33) |
| S12 | Komentar DM + countdown hari-H | Plus | Minggu 5 | ✅ (`src/components/PanelKomentar.jsx`, PR #33) |

### Kamu bisa mulai SEKARANG tanpa menunggu siapa pun

Semua data sudah tersedia. Pakai lapisan data yang sudah ada:

```js
import { getKandidat, getPenilaianDm, getHasilVoting } from '../data/index.js';

// Data kandidat (Tabel 7.1) — sudah lengkap dengan weton
const kandidat = await getKandidat();

// Hasil WP untuk satu DM — angka Tabel 7.2
const penilaian = await getPenilaianDm('acara-demo-2027', 'sesepuh');

// Hasil konsensus — angka Tabel 7.3
const hasil = await getHasilVoting();
```

**Jangan pernah** mengakses Firestore langsung dari komponen. Selalu lewat
`src/data/index.js`. Itu yang membuat kamu tidak perlu rework saat backend siap.

### Aturan desain

- ❌ **Jangan hardcode warna.** Import dari `src/styles/tokens.js`.
- ✅ Angka pakai `FONT.angka` (monospace) agar kolom rata.
- ✅ Motif batik opacity maksimal 0.06 — angka harus tetap terbaca.
- ✅ Warna status konsisten: Draft abu, Penilaian biru, Voting emas, Selesai hijau.

### Peninjau kamu

Kamu meninjau **Nadya** (data & tampilan hasil).

---

## NADYA — Data, Weton & Dokumentasi

### File yang kamu miliki

```
src/fixtures/dataAcuan.js    ← Tabel 7.1/7.2/7.3
docs/                        ← laporan, slide, naskah demo
docs/panduan-proyek.pdf      ← acuan
```

### Tugas

| # | Tugas | Target | Status |
|---|---|---|---|
| N1 | Verifikasi tabel neptu hari & pasaran | Minggu 1 | ✅ (sudah diverifikasi Agni) |
| N2 | Verifikasi aturan skor weton (sisa → skor) | Minggu 1 | ✅ |
| N3 | Verifikasi data dummy 6 kandidat Tabel 7.1 | Minggu 1 | ✅ |
| N4 | Tambah data uji skenario SERI (untuk T6) | Minggu 1 | ✅ (`src/fixtures/dataUjiSeri.js`) |
| N5 | Tulis latar belakang & landasan teori laporan | Minggu 2–3 | 🟡 Draf (`docs/laporan/BAB1-2-...md`) |
| N6 | Susun slide presentasi | Minggu 4–5 | 🟡 Draf PR #39 (`docs/laporan/SLIDE-PRESENTASI-N6.md`) |
| N7 | Tulis naskah demo 7 menit | Minggu 5 | ✅ Draf final pasca revisi dosen (`docs/laporan/NASKAH-DEMO-N7.md`, PR #52) |
| N8 | Kumpulkan referensi (Borda, WP, weton) | Minggu 3 | ✅ (`docs/laporan/BAB1-2-latar-belakang-landasan-teori.md`) |
| N9 | Draf BAB 4 & BAB 5 (hasil, pembahasan, kesimpulan) | Minggu 4 | 🟡 Draf (`docs/laporan/BAB4-hasil-pembahasan.md`, `BAB5-kesimpulan.md`) |
| N10 | Sinkronisasi pasca revisi dosen (#42) | Pasca presentasi | ✅ Borda Modul resmi tersinkron di N6/N7/BAB3–BAB5/Excel (PR #53); menunggu review |

### Catatan penting untuk kamu

⚠️ **Jangan mengubah `src/fixtures/dataAcuan.js` sendirian.**
File itu dipakai WP dan pembanding Weighted Borda 3:2:1, serta dikunci test.
Metode resmi Borda Modul dihitung dari V hasil WP. Kalau fixture berubah,
perbarui Excel Borda Modul, test, dan dokumen secara terkoordinasi.

Jika butuh data uji baru (misalnya skenario seri), buat file **terpisah**:
`src/fixtures/dataUjiSeri.js`.

**Revisi dosen:** Kelola Data dibagi per peran — Sesepuh mengisi identitas hajatan &
kandidat, Wedding Organizer mengisi C2 (biaya), dan setiap DM mengisi C1/C3/C4/C5 versinya
sendiri (C1 weton otomatis menjadi acuan/nilai awal yang boleh disesuaikan). Konsensus &
Borda Modul hanya tampil di akun Sesepuh; komentar DM ada di halaman Riwayat per
keputusan.

### Peninjau kamu

**Sri** meninjau data & tampilan hasil.

---

## Jadwal 5 Minggu

| Minggu | Tanggal | Fokus | PJ utama |
|---|---|---|---|
| 1 | 11–17 Nov | Kunci judul, rancangan, data, hitungan acuan, mockup | **Agni, Nadya, Sri** |
| 2 | 18–24 Nov | Database, login 3 akun, hak akses, halaman data acara | Alia, Sri |
| 3 | 25 Nov–1 Des | Atur bobot, WP, status sudah/belum menilai | Alia, Agni, Sri |
| 4 | 2–8 Des | Weighted Borda, aturan seri, halaman hasil semua akun | Agni, Alia, Sri |
| 5 | 9–15 Des | Fitur plus, perbaikan bug, laporan, slide, latihan demo | Semua |

**Deadline resmi dari dosen: ______________** (masih perlu dikonfirmasi)

Jika waktu mepet, pertahankan hanya inti: login 3 akun → WP → Borda → hasil di
semua akun. Fitur plus dikorbankan lebih dulu.

---

## Peninjauan Silang

```
Agni  ──meninjau──►  Alia   (hasil hitung di database)
Sri   ──meninjau──►  Nadya  (data & tampilan hasil)
Alia  ──meninjau──►  Sri    (apakah UI memakai data adapter, bukan Firestore langsung)
Nadya ──meninjau──►  Agni   (apakah laporan sesuai angka acuan)
```

Pekerjaan baru dianggap **selesai** setelah peninjau menyetujui.

---

## Checklist Sebelum Presentasi

Setiap anggota harus bisa menjawab:

- [ ] Mengapa memakai WP, bukan SAW?
- [ ] Mengapa Borda berbobot jabatan?
- [ ] Bagaimana seri ditentukan?
- [ ] Dari mana data dummy berasal?
- [ ] Mengapa hasil harus dihitung di server, bukan browser?

Dan kelompok harus lulus:

- [ ] T1 Login 3 akun + akun salah ditolak - mode demo sudah lolos (3 akun masuk, password salah & akun asing ditolak); menunggu akun Firebase asli
- [x] T2 WP = Tabel 7.2 sampai 4 desimal — `src/tests/acuan.test.js` (18/18 nilai S & ranking)
- [x] T3 Bobot bukan 100% ditolak — `src/tests/acuan.test.js` (90% dan 110% ditolak)
- [x] T4 Voting terkunci saat baru 2 DM kirim — `src/tests/acuan.test.js` (`cekGerbangVoting`)
- [x] T5 Pemenang E — Borda Modul 3,381983 (`bordaModul.test.js`) dan pembanding lama 35 poin (`acuan.test.js`)
- [x] T6 Seri dimenangkan ranking Sesepuh — `src/tests/acuan.test.js` + `src/tests/seri.test.js`
- [ ] T7 Hasil identik di 3 browser
- [x] T8 Penilaian terkirim tidak bisa diubah — `worker/test/worker.test.js` (kiriman ulang ditolak `409`)
- [x] T9 Ganti bobot 1 DM tidak mempengaruhi DM lain — `src/tests/acuan.test.js`
- [x] T10 Ekspor PDF = isi layar - `Page.printToPDF` 2 halaman, memuat Kandidat E dan hasil Borda; `.tanpa-cetak` (komentar/form) tidak ikut tercetak

Catatan: T2–T6, T8, T9 dicentang karena ada test otomatis yang menguncinya di `main`
(105 test root + 5 test Worker). T10 sudah dicentang lewat uji PDF. T1 dan T7 belum dicentang karena butuh uji
langsung: tiga akun Firebase asli di browser (kartu akun demo sudah dihapus di PR #26)
dan tiga browser berbeda. T10 sudah diverifikasi di mode demo lewat PDF (2 halaman,
hasil Borda, komentar tidak tercetak); fitur S10 ada di PR #32.
