# Draf Slide Presentasi — Dina Becik (N6)

> Status: **draf isi**, belum didesain menjadi PowerPoint. Angka menggunakan
> acuan proyek dan perlu dicocokkan lagi dengan versi final laporan sebelum
> presentasi. Rancangan: 10 slide, sekitar 5–7 menit.

## Slide 1 — Dina Becik

**GDSS Penentuan Hari Baik Hajatan Berbasis Weton dan Logika Modern**

- Praktikum Sistem Informasi — Kelompok 4
- Agni Galuh Essa Vandriya · Alia Julyanti · Sri Mustika Indah Permata Putri · Nadya Clarissa Azzahra

**Catatan penyaji:** Buka dengan gagasan: tiga pihak, tiga sudut pandang, satu tanggal hajatan yang harus dipilih bersama.

## Slide 2 — Masalah yang Diangkat

- Pemilihan tanggal hajatan dapat mempertimbangkan weton/neptu.
- Keluarga juga perlu mempertimbangkan biaya, gedung, cuaca, dan kehadiran tamu.
- Musyawarah tanpa kriteria dan pencatatan yang jelas dapat menghasilkan penilaian yang sulit dibandingkan.

**Catatan penyaji:** Dina Becik membantu menata pertimbangan tersebut. Sistem tidak menggantikan musyawarah atau menetapkan tafsir weton sebagai kebenaran universal.

## Slide 3 — Tujuan dan Pengambil Keputusan

Tujuan: memilih satu tanggal terbaik dari beberapa kandidat melalui penilaian multi-kriteria dan konsensus.

| Pengambil keputusan | Fokus utama | Peran pada konsensus |
|---|---|---|
| Sesepuh keluarga | Tradisi dan weton | Setara; penentu jika seri |
| Orang tua/penyelenggara | Biaya dan kenyamanan keluarga | Setara |
| Wedding organizer | Kelayakan teknis | Setara |

## Slide 4 — Kriteria Penilaian

| Kriteria | Jenis | Arti nilai |
|---|---|---|
| C1 Weton/neptu | Benefit | Skor 1–5, dihitung dari tanggal dan neptu mempelai |
| C2 Biaya gedung + katering | Cost | Juta rupiah; lebih rendah lebih baik |
| C3 Ketersediaan gedung | Benefit | Skala 1–5 |
| C4 Cuaca/musim | Benefit | Skala 1–5 |
| C5 Potensi tamu hadir | Benefit | Skala 1–5 |

**Bobot awal per DM berjumlah 100%:**

| DM | C1 | C2 | C3 | C4 | C5 |
|---|---:|---:|---:|---:|---:|
| Sesepuh | 40% | 10% | 15% | 15% | 20% |
| Orang tua | 15% | 35% | 15% | 10% | 25% |
| WO | 10% | 20% | 35% | 20% | 15% |

**Catatan penyaji:** Angka ini sudah final — bobot dikunci 16 November 2026 dan dijaga unit test (`validasi bobot` di `src/tests/acuan.test.js`).

**Siapa mengisi apa (revisi dosen):**

| Data | Diisi oleh | Sifat |
|---|---|---|
| Identitas hajatan & daftar kandidat tanggal | Sesepuh | Sinkron ke semua akun |
| C2 biaya gedung + katering | Wedding Organizer | Sinkron ke semua akun |
| C1, C3, C4, C5 | Setiap DM mengisi versinya sendiri | Terpisah per DM |

C1 weton tetap dihitung otomatis dari tanggal + neptu mempelai sebagai acuan/nilai awal,
lalu boleh disesuaikan tiap DM. Nilai C1/C3/C4/C5 milik DM itulah yang dipakai menghitung
WP DM tersebut, digabung C2 bersama dari WO.

## Slide 5 — Weton dan Neptu

1. Tentukan hari dan pasaran dari tanggal kandidat.
2. Neptu weton = neptu hari + neptu pasaran.
3. Hitung sisa: `(neptu pria + neptu wanita + neptu weton tanggal) mod 5`.
4. Terapkan aturan C1 pada panduan proyek: **sisa 3→5, 1→4, 2→3, 4→2, 0→1**.

**Contoh kandidat E:** neptu mempelai `15 + 9 = 24`; neptu Sabtu Legi `14`; sisa `(24 + 14) mod 5 = 3`; skor C1 = **5**.

**Catatan penyaji:** Perhitungan contoh dan tabel skor merujuk Panduan Proyek Dina Becik v1.0; tafsir dapat berbeda antar daerah.

## Slide 6 — Penilaian Individual: Weighted Product

```text
Sᵢ = Πⱼ (xᵢⱼ ^ pⱼ)       Vᵢ = Sᵢ / ΣS
pⱼ = +wⱼ untuk benefit; pⱼ = −wⱼ untuk cost
```

- Setiap DM mengatur bobot kriteria sendiri, total wajib 100%.
- Biaya menggunakan satuan **juta rupiah** dan pangkat negatif.
- Kandidat dengan nilai S terbesar memperoleh ranking 1.
- Contoh Sesepuh: kandidat E memperoleh `S = 2,8466` dan ranking 1.

## Slide 7 — Konsensus Resmi: Borda Modul

```text
Bobot ranking = jumlah kandidat − ranking + 1
Kontribusi    = bobot ranking × V          (V = S / ΣS)
Total poin    = Σ kontribusi ketiga DM
Nilai Borda   = total poin / Σ total poin
```

Tanpa bobot jabatan 3:2:1; ketiga DM setara. Jika Nilai Borda sama, ranking Sesepuh menang.

**Contoh kandidat E (n=6):** `6×0,218033 + 6×0,190013 + 5×0,186742 = 3,381983`.

| Kandidat | Total poin | Nilai Borda | Ranking final |
|---|---:|---:|---:|
| E | 3,381983 | 0,298354 | 1 |
| F | 2,795989 | 0,246659 | 2 |
| A | 2,395965 | 0,211369 | 3 |
| B | 1,362456 | 0,120194 | 4 |
| C | 1,049839 | 0,092616 | 5 |
| D | 0,349227 | 0,030808 | 6 |

**Pemenang acuan:** E — Sabtu Legi, 7 Agustus 2027; estimasi biaya 40 juta rupiah.

**Catatan pembanding:** Weighted Borda 3:2:1 menghasilkan E = 35 poin, tetapi hanya ditampilkan sebagai metode lama, bukan penentu pemenang.

## Slide 8 — Aturan Seri dan Keamanan Alur

- Jika total poin/Nilai Borda seri, pemenang adalah kandidat dengan ranking Sesepuh lebih tinggi.
- Voting baru terbuka setelah ketiga DM mengirim penilaian.
- Penilaian yang sudah dikirim terkunci.
- Backend menghitung dan menyimpan hasil final satu kali; ketiga akun membaca hasil yang sama.

- Menu **Konsensus** dan perhitungan Borda Modul hanya tampil di akun **Sesepuh**.
- Orang Tua dan WO melihat ringkasan tanggal terpilih di Dashboard dan Riwayat, tanpa rincian poin Borda.
- Komentar Decision Maker ada di halaman **Riwayat** per keputusan; ketiga DM boleh membaca dan menulis.

**Catatan penyaji:** Uji T6 memakai data khusus. Fixture N4 dan sheet `Uji_Seri` Excel merupakan data uji terpisah; samakan angka yang ditampilkan di materi final dengan Agni.

## Slide 9 — Aplikasi dan Pengujian

**Alur aplikasi:** Persiapan acara → login tiga peran → atur bobot → isi nilai C1/C3/C4/C5 masing-masing DM → hitung WP → kirim penilaian → gerbang voting → Borda Modul → hasil bersama.

**Catatan penyaji:** Angka WP pada slide 5–6 memakai baseline Tabel 7.1–7.2. Angka konsensus pada slide 7 memakai `Dina_Becik_Excel_Acuan_BordaModul.xlsx`; tabel 3:2:1 hanya pembanding.

- Data acuan Excel Borda Modul: **28 PASS**.
- Test aplikasi: **105 lulus** (51 acuan + 13 skenario seri + 3 kontrak + 12 guard peran + 26 Borda Modul).
- Test backend Worker: **5 lulus**.

**Catatan penyaji:** Tampilkan aplikasi hanya dengan kredensial demo yang diberikan tim; jangan menampilkan secret atau password pada slide.

## Slide 10 — Kesimpulan dan Referensi Pilihan

- Dina Becik menggabungkan kriteria tradisi dan modern dalam penilaian individual WP.
- Borda Modul merangkum preferensi tiga DM melalui bobot ranking × V; Sesepuh menjadi penentu jika terjadi seri.
- Hasil dapat ditelusuri melalui angka acuan dan pengujian.

**Referensi pilihan:** Hwang & Yoon (1981); DeSanctis & Gallupe (1987); Rothe (2019); Ratnasari (2023); Wahyudin et al. (2024); Panduan Proyek Dina Becik v1.0. DOI lengkap ada di bagian Daftar Pustaka laporan.

---

## Arahan Visual

- Palet sogan/cokelat, emas, dan krem; gunakan motif batik sebagai hiasan ringan.
- Jaga kontras dan keterbacaan angka; motif dekoratif beropacity maksimal 0,06.
- Tampilkan tabel hasil Borda Modul dalam satu slide dengan total poin dan Nilai Borda rata kanan.
- Pakai maksimal 4–5 bullet per slide; detail rumus dan angka dapat dibantu catatan penyaji.
