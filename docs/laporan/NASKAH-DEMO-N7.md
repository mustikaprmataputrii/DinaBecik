# Naskah Demo 7 Menit — Dina Becik (N7)

> Target durasi: ±7 menit. Fokus: masalah → alur WP+Borda → hasil → bukti kualitas.
> Catatan: angka/klaim hasil di bawah memakai **data acuan baseline** (Tabel 7.1–7.3, Excel 28 PASS) sampai Excel Acuan revisi Agni (#40) final.

## Ringkasan alur (untuk hafalan)

1. Buka Dashboard & jelaskan konteks 3 DM.
2. **Sesepuh** kelola identitas/kandidat; **WO** isi C2 biaya; **tiap DM** isi C1/C3/C4/C5 (C1 acuan weton, bisa disesuaikan) dan bobot total 100%.
3. Tiap DM hitung & kirim penilaian WP (terkunci).
4. **Sesepuh** buka Konsensus: jelaskan Borda dan pemenang.
5. Semua DM buka Riwayat: ringkasan tanggal terpilih + komentar per keputusan.
6. Tutup dengan pembuktian (test, data acuan baseline, batasan/revisi).

## 1) Pembukaan (0:00–0:45)

“Assalamualaikum wr. wb. Kami dari Kelompok 4 akan mendemokan **Dina Becik**,
sebuah Group Decision Support System untuk membantu keluarga memilih satu
tanggal hajatan terbaik. Sistem ini menggabungkan **weton** dengan metode
**Weighted Product (WP)** untuk penilaian per decision maker, lalu **Weighted
Borda** untuk konsensus tiga pihak: Sesepuh, Orang Tua, dan Wedding Organizer.
Pasca revisi dosen, hak kelola data dibagi per peran, Konsensus khusus Sesepuh,
dan komentar keputusan ada di Riwayat.”

## 2) Konteks masalah & data (0:45–1:45)

- Buka halaman **Dashboard**.
- Jelaskan masalah: tanggal harus diterima bersama, bukan dipilih sepihak.
- Tunjukkan 3 DM dan bobot suara Borda: Sesepuh 3, Orang Tua 2, WO 1.
- Buka **Kelola Data/Kandidat**: jelaskan 6 kandidat (A–F) dengan atribut C1–C5.
- Tekankan revisi dosen: **Sesepuh** kelola identitas/kandidat; **WO** isi C2 biaya; **setiap DM** isi C1/C3/C4/C5 versinya. C1 diawali acuan weton otomatis, dapat disesuaikan per DM (skala 1–5).

## 3) Penilaian WP per DM (1:45–3:45)

- Login **WO**: tunjukkan pengisian C2 biaya gedung+katering (tersinkron).
- Login tiap DM: buka **Kelola Data** untuk isi C1/C3/C4/C5 versi DM, lalu **Bobot** pastikan total 100%.
- Tunjukkan validasi: total bukan 100% ditolak.
- Buka **Penilaian**: jelaskan keluaran WP nilai **S**, **V**, dan **ranking**.
- Klik **Kirim Penilaian**. Jelaskan: setelah terkirim, penilaian terkunci.
- Ulangi sampai **3/3 DM terkirim** (lihat status di Dashboard).

## 4) Hasil konsensus (3:45–5:15)

- Login sebagai **Sesepuh** (menu Konsensus hanya Sesepuh).
- Buka **Konsensus/Hasil**.
- Tunjukkan pemenang baseline: **Kandidat E (2027-08-07, Sabtu Legi)** dengan **35 poin Borda**.
- Jelaskan Borda: poin = `n - ranking + 1`, dikali bobot jabatan (3:2:1), lalu dijumlahkan.
- Sebutkan urutan baseline: E 35, F 29, A 26, B 17, C 13, D 6.
- Buka **Riwayat** (semua DM): tunjukkan ringkasan tanggal terpilih dan komentar per keputusan.
- Catatan: angka baseline Tabel 7.1–7.3; final menunggu Excel Acuan revisi Agni (#40).

## 5) Penutup & bukti kualitas (5:15–6:15)

- Sebutkan pengujian: **67/67 test aplikasi + 5/5 test Worker lulus** (termasuk 51 acuan + 13 seri + 3 kontrak).
- Sebutkan Excel acuan: **28 PASS** (baseline; sinkron saat Excel revisi #40 final).
- Tekankan batasan: SAW tidak dipakai, bobot harus 100%, penilaian terkunci setelah kirim, C2 cost juta rupiah, C1 acuan weton dapat disesuaikan per DM.
- Tutup: “Dengan Dina Becik, keputusan tanggal hajatan menjadi transparan, dapat diaudit, dan disepakati bersama.”

## 6) Jawaban singkat 5 pertanyaan penguji (6:15–7:00)

### 1. Mengapa pakai WP, bukan SAW?
“WP cocok untuk kriteria campuran benefit dan cost karena memakai perkalian
berpangkat. Kriteria cost seperti biaya diberi pangkat negatif, sehingga biaya
lebih besar menurunkan skor secara proporsional. SAW tidak kami pakai karena
panduan tugas melarang SAW untuk penilaian individual.”

### 2. Bagaimana weton dihitung?
“Weton dihitung dari neptu hari + neptu pasaran. Untuk contoh mempelai, total
neptu 24 (pria 15, wanita 9). Skor C1 dihitung dari sisa `(neptu_mempelai +
neptu_weton_hariH) mod 5`, lalu dipetakan ke skor 1–5 sesuai tabel aturan.
Pasca revisi dosen, skor otomatis ini menjadi acuan awal dan DM dapat
menyesuaikan C1-nya.”

### 3. Bagaimana Borda bekerja di sini?
“Setiap DM menghasilkan ranking dari WP. Ranking diubah ke poin Borda
`n - ranking + 1` (n=6). Poin tiap DM dikalikan bobot jabatan: Sesepuh 3,
Orang Tua 2, WO 1, lalu dijumlahkan. Total tertinggi menjadi pemenang.
Contoh baseline: E mendapat 35 poin.”

### 4. Bagaimana kalau bobot bukan 100%?
“Sistem menolak. Validasi ada di UI dan di fungsi logika `normalisasiBobot`/
`validasiBobot`, sehingga DM tidak bisa menyimpan atau menghitung dengan total
bobot tidak valid. Ini juga diuji otomatis (uji T3).”

### 5. Apa bukti hasilnya benar?
“Kami punya 79 unit test aplikasi + 5 test Worker yang lulus, termasuk 51 test acuan, 13 skenario seri, 3 kontrak, 12 guard peran, dan 23 Borda modul yang
mengunci angka Tabel 7.2/7.3 baseline. Ada juga Excel acuan 28 PASS sebagai
pembanding manual. Setelah revisi dosen, angka final akan disinkronkan dengan Excel Acuan
revisi Agni (#40) dan test/dokumen diperbarui bersama.”

## Checklist sebelum demo

- Jalankan `npm test` dan `npm --prefix worker test` (pastikan hijau).
- Jalankan `npm run dev`.
- Siapkan browser/login untuk 3 peran DM.
- Pastikan alur revisi bisa ditunjukkan: Kelola Data per peran, Konsensus hanya Sesepuh, komentar di Riwayat.
- Pastikan data acuan kandidat A–F tampil.
- Siapkan cadangan tangkapan layar jika demo live bermasalah.
