# BAB 5 KESIMPULAN

## 5.1 Hasil akhir

Dina Becik berhasil mengimplementasikan alur GDSS pemilihan tanggal hajatan:
penilaian WP per DM, penguncian kiriman, gerbang voting tiga DM, dan konsensus
Borda Modul sebagai metode resmi. Pada data acuan, kandidat E (Sabtu Legi,
7 Agustus 2027) menjadi pemenang dengan total poin Borda 3,381983 dan Nilai
Borda 0,298354.

## 5.2 Kesimpulan pengujian

- 105/105 test aplikasi lulus (`src/tests`).
- 5/5 test Worker lulus (`worker/test/worker.test.js`) dengan Firestore tiruan
  (mock fetch), bukan koneksi Firestore nyata.
- Uji logika Worker menunjukkan `voting_hasil` ditulis sekali setelah gerbang
  3 DM terpenuhi dan `pemenang_kode` berasal dari Borda Modul.
- T7 (hasil identik di tiga browser) **belum diuji** karena menunggu
  `.env.local` + Worker aktif.
- Hasil resmi Borda Modul sesuai acuan: E 3,381983; F 2,795989; A 2,395965;
  B 1,362456; C 1,049839; D 0,349227. Weighted Borda lama tetap tersimpan
  sebagai pembanding.

## 5.3 Rekomendasi presentasi

1. Gunakan data dari branch/PR yang sudah lulus CI.
2. Tunjukkan alur revisi dosen: Sesepuh kelola identitas/kandidat, WO isi C2, tiap DM isi C1/C3/C4/C5 + bobot -> kirim 3 DM -> Sesepuh buka Konsensus -> semua DM cek Riwayat/komentar.
3. Sorot kartu pemenang E dengan total poin Borda 3,381983 dan Nilai Borda
   0,298354; tampilkan tabel Weighted Borda 3:2:1 hanya sebagai pembanding.
4. Jika mode Firebase dipakai, pastikan `.env.local`, Worker `/health`, dan
   akun demo aktif sebelum demo; jangan tampilkan secret.

## 5.4 Ringkasan hasil

| Peringkat | Kode | Tanggal | Total Poin Borda | Nilai Borda |
|---:|:---:|---|---:|---:|
| 1 | E | 2027-08-07 | 3,381983 | 0,298354 |
| 2 | F | 2027-08-21 | 2,795989 | 0,246659 |
| 3 | A | 2027-06-12 | 2,395965 | 0,211369 |
| 4 | B | 2027-06-20 | 1,362456 | 0,120194 |
| 5 | C | 2027-07-10 | 1,049839 | 0,092616 |
| 6 | D | 2027-07-23 | 0,349227 | 0,030808 |

## 5.5 Catatan verifikasi

Titik verifikasi utama:
- `src/shared/bordaModul.js` — `hitungBordaModul`, `keBarisBordaModul`.
- `src/shared/borda.js` — `poinBorda`, `hitungBorda` untuk pembanding lama.
- `src/shared/wp.js` — normalisasi bobot dan perhitungan S/V.
- `worker/test/worker.test.js` — T1/T4/T7/T8.
- `docs/excel-acuan/Dina_Becik_Excel_Acuan_BordaModul.xlsx` — bukti hitung
  manual metode resmi (`Cek` = 28 PASS).

Deadline dosen (baris 215 `docs/PEMBAGIAN-KERJA.md`) masih perlu dikonfirmasi
oleh dosen pembimbing; pantau issue #34 item 6.
