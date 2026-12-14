# Excel Acuan — dokumen rujukan

File kerja:

- **Metode resmi Borda Modul:**
  [`excel-acuan/Dina_Becik_Excel_Acuan_BordaModul.xlsx`](./excel-acuan/Dina_Becik_Excel_Acuan_BordaModul.xlsx)
- **Pembanding WP + Weighted Borda 3:2:1 lama:**
  [`excel-acuan/Dina_Becik_Excel_Acuan.xlsx`](./excel-acuan/Dina_Becik_Excel_Acuan.xlsx)

Catatan pemakaian lengkap: [`excel-acuan/README.md`](./excel-acuan/README.md)

Dokumen ini adalah pintu masuk singkat. Isinya: kegunaan file, angka kunci,
dan **keputusan bobot final (A3)** yang sudah dikunci per 16 November 2026.

## Kegunaan

Kedua Excel adalah pembanding **independen** untuk Weighted Product (WP) dan
konsensus. Semua angkanya dihitung dengan rumus Excel, bukan memakai kode
aplikasi.

- File **BordaModul** adalah acuan metode resmi: WP, bobot ranking × V,
  Nilai Borda, dan pemenang.
- File **lama** tetap dipakai untuk membuktikan angka Tabel 7.3
  (Weighted Borda 3:2:1) yang kini hanya menjadi pembanding.

Aturan emas Panduan bagian 13: *jangan menerima kode perhitungan sebelum
angkanya cocok dengan tabel acuan.* Kedua file adalah buktinya.

## Angka kunci

| Pemeriksaan | Borda Modul (resmi) | Weighted Borda lama |
|---|---|---|
| Ringkasan sheet `Cek` | `SEMUA CEK LOLOS (28 PASS)` | `SEMUA CEK LOLOS (28 PASS)` |
| Pemenang | **E** | **E** |
| Total poin pemenang | **3,381983** | **35** |
| Nilai Borda pemenang | **0,298354** | — |
| Tanggal acara pemenang | **2027-08-07** | **2027-08-07** |
| Total biaya pemenang | **40 juta Rp** | **40 juta Rp** |
| Skenario seri T6 | ranking Sesepuh menang | A = B = 32 poin, A menang |

Nilai resmi seluruh kandidat:

| Kandidat | Total poin Borda | Nilai Borda | Rank |
|---|---:|---:|---:|
| E | 3,381983 | 0,298354 | 1 |
| F | 2,795989 | 0,246659 | 2 |
| A | 2,395965 | 0,211369 | 3 |
| B | 1,362456 | 0,120194 | 4 |
| C | 1,049839 | 0,092616 | 5 |
| D | 0,349227 | 0,030808 | 6 |
| **Jumlah** | **11,335460** | **1,000000** | |

Cara cepat memeriksa:

1. Buka file BordaModul, masuk ke sheet `Cek`, lihat `Cek!B3`.
2. Harus berbunyi `SEMUA CEK LOLOS (28 PASS)`.
3. Kalau muncul `ADA YANG GAGAL`, file sudah berubah — jangan dipakai sebagai
   pembanding sebelum dipulihkan.
4. Sheet `Borda_Modul` memuat perhitungan per kandidat; blok `A22:B29` adalah
   pembanding independen terhadap hasil rumus.

File BordaModul yang disertakan sudah dihitung ulang: `Borda_Modul!B3` berisi
jumlah kandidat (6), rumus rank memakai `SUMPRODUCT`, dan `Cek` bernilai
28 PASS.

## Keputusan bobot final (A3)

**Status: FINAL — dikunci 16 November 2026.**

Tiga hal sudah dikonfirmasi ke dosen pembimbing pada tanggal tersebut, sehingga
nilai di bawah berstatus **acuan resmi**, bukan lagi *contoh dari Panduan
bagian 5*.

| Butir | Keputusan |
|---|---|
| Bobot C1–C5 per DM | Diterima apa adanya, sesuai tabel di bawah |
| Bobot jabatan Weighted Borda | **3 : 2 : 1** hanya untuk pembanding lama |
| Metode konsensus resmi | **Borda Modul**, tanpa bobot jabatan 3:2:1 |
| Aturan skor weton (C1) | Sisa 3 = 5, 1 = 4, 2 = 3, 4 = 2, 0 = 1 — sesuai |

Bobot C1–C5 dikunci oleh unit test di `src/tests/acuan.test.js` (blok
`validasi bobot`): kalau salah satu bobot berubah, `npm test` gagal.
Perubahan hanya sah bila ada keputusan baru dari dosen dan dokumen ini
diperbarui bersamaan.

Bobot ditulis sebagai **desimal** (`0,4` = 40%). Total tiap kolom = 100%.

| Kode | Kriteria | Tipe | Sesepuh | Orang Tua | WO |
|---|---|---|---|---|---|
| C1 | Kecocokan weton/neptu | Benefit | 0,40 | 0,15 | 0,10 |
| C2 | Biaya gedung + katering | Cost | 0,10 | 0,35 | 0,20 |
| C3 | Ketersediaan gedung | Benefit | 0,15 | 0,15 | 0,35 |
| C4 | Prakiraan cuaca/musim | Benefit | 0,15 | 0,10 | 0,20 |
| C5 | Potensi tamu hadir | Benefit | 0,20 | 0,25 | 0,15 |
| | **Total** | | **1,00** | **1,00** | **1,00** |

## Rumus Borda Modul (resmi)

```
bobotRank_i,dm = n + 1 - ranking_i,dm
kontribusi_i,dm = bobotRank_i,dm × V_i,dm
totalPoin_i     = Σ_dm kontribusi_i,dm
nilaiBorda_i    = totalPoin_i / Σ_i totalPoin_i
```

`V = S / ΣS` dihitung per DM, bukan S mentah, karena bobot kriteria tiap DM
berbeda. Metode resmi memakai default tanpa bobot jabatan; bila total poin
seri, ranking Sesepuh yang lebih tinggi menang.

Weighted Borda lama memakai `poin = n - ranking + 1`, dikali bobot jabatan
3:2:1, lalu dijumlahkan. Hasilnya tetap disimpan di `voting_hasil` sebagai
pembanding, tetapi tidak menentukan `pemenang_kode`.

## Kalau nanti ada perubahan

Perubahan bobot **tidak boleh** dilakukan diam-diam. Urutannya:

1. Dapatkan keputusan baru dari dosen (tertulis lebih baik).
2. Sunting sheet `Bobot` dan `Referensi` di file Excel yang sesuai.
3. Tekan hitung ulang, pastikan `Cek!B3` kembali `SEMUA CEK LOLOS`.
4. Perbarui tabel di dokumen ini beserta tanggal keputusannya.
5. Perbarui `BOBOT_AWAL` di `src/shared/constants.js` **dan** angka di test —
   keduanya dalam satu PR, supaya terlihat jelas bahwa angkanya memang sengaja
   berubah.
6. Jalankan `npm test`. Kalau ada angka acuan lain (S, V, poin Borda) yang
   ikut bergeser, periksa satu per satu; jangan sekadar menimpa angka test.

Langkah 5 penting: kalau bobot diubah tanpa memperbarui test, CI akan merah —
itu memang tujuannya, supaya metode tidak bergeser tanpa persetujuan.

## Hubungan dengan unit test

- `src/tests/acuan.test.js` mengunci angka WP dan Weighted Borda lama,
  termasuk E = 35 dan bobot final A3.
- `src/tests/bordaModul.test.js` mengunci Borda Modul resmi: total poin,
  Nilai Borda, rank, pemetaan `voting_hasil`, perbedaan hasil dari 3:2:1,
  dan aturan seri.
- `src/tests/seri.test.js` mengunci skenario seri T6.
- `worker/test/worker.test.js` memastikan `pemenang_kode` berasal dari Borda
  Modul dan Nilai Borda seluruh kandidat berjumlah 1.

Jalankan:

```bash
npm test
npm test --prefix worker
```
