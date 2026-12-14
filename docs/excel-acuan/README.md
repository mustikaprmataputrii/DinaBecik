# Excel Acuan — Dina Becik

Folder ini memuat dua pembanding **independen**:

| File | Peran | Metode |
|---|---|---|
| [`Dina_Becik_Excel_Acuan_BordaModul.xlsx`](./Dina_Becik_Excel_Acuan_BordaModul.xlsx) | **Acuan resmi** | WP + **Borda Modul** |
| [`Dina_Becik_Excel_Acuan.xlsx`](./Dina_Becik_Excel_Acuan.xlsx) | Pembanding lama | WP + **Weighted Borda 3:2:1** |

Keduanya tidak memakai kode proyek sama sekali — semua angka dihitung ulang
dengan rumus Excel asli. Hasilnya dipakai sebagai pembanding untuk unit test
dan program.

## File Borda Modul (resmi)

File ini adalah acuan metode konsensus resmi: bobot ranking × V, total poin,
Nilai Borda, rank final, dan pemenang.

| | |
|---|---|
| Versi | 2026 — metode resmi Borda Modul |
| Metode | WP untuk skor individual, **Borda Modul** untuk konsensus |
| Ringkasan `Cek` | **28 PASS** |

Sheet:

| Sheet | Isi |
|---|---|
| `Petunjuk` | Tujuan, alur hitung, penjelasan metode, aturan weton, legenda warna, dan daftar sheet. |
| `Referensi` | Neptu hari dan pasaran, aturan skor weton (C1), neptu mempelai contoh, dan bobot jabatan (3:2:1) untuk pembanding. |
| `Bobot` | Bobot kriteria C1–C5 tiap DM, tipe benefit/cost, dan tanda pangkat. Total tiap kolom 100%. |
| `Kandidat` | Tabel 7.1: hari, pasaran, neptu, sisa mod 5, dan skor C1 otomatis dari tanggal. |
| `WP` | Tabel 7.2: S, V, dan ranking ketiga DM, lengkap dengan faktor `x^p`. |
| `Borda_Modul` | Metode resmi: bobot ranking × V, kontribusi per DM, total poin, Nilai Borda, rank final, pemenang, dan blok cek `A22:B29`. |
| `Cek` | Perbandingan hasil Excel dengan angka acuan Borda Modul. Ringkasan di `Cek!B3`. |
| `Uji_Seri` | Skenario uji T6: dua kandidat bertotal sama; pemenang harus yang ranking Sesepuh-nya lebih tinggi. |

Angka penting:

| Angka | Nilai |
|---|---|
| Pemenang Borda Modul | **E** |
| Total poin pemenang | **3,381983** |
| Nilai Borda pemenang | **0,298354** |
| Tanggal acara pemenang | **2027-08-07** |
| Total biaya pemenang | **40 juta Rp** |
| Jumlah cek | **28 PASS, 0 FAIL** |

File yang disertakan sudah dihitung ulang: `Borda_Modul!B3` berisi jumlah
kandidat (6), rumus rank memakai `SUMPRODUCT`, dan `Cek` bernilai 28 PASS.

## File Weighted Borda lama (pembanding)

| | |
|---|---|
| Pembuat | Agni (`agnigaluhev-svg`) |
| Versi awal | 11 November 2026 |
| Revisi | 14 November 2026 — perbaikan Issue #1 (`fullCalcOnLoad`, label neptu) |
| Metode | WP untuk skor individual, **Weighted Borda 3:2:1** untuk konsensus |

Sheet: `Referensi`, `Bobot`, `Kandidat`, `WP`, `Borda`, `Cek`, dan `Uji_Seri`.
Sheet `Borda` memuat angka Tabel 7.3 (E = 35), tetapi sekarang hanya dipakai
sebagai pembanding metode lama.

> File lama adalah versi **final** setelah Issue #1. Perubahan yang dilakukan
> hanya dua: menambah `fullCalcOnLoad="1"` pada `xl/workbook.xml` dan
> memperbaiki label `Kandidat!I4` / `Petunjuk!B8` menjadi "Neptu **weton**
> hari-H". Rumus dan nilai cache tidak disentuh.

## Cara memakai

1. Buka file yang sesuai di Excel / LibreOffice Calc.
2. Buka sheet **`Cek`** dan lihat sel **`Cek!B3`**. Harus berbunyi:

   ```
   SEMUA CEK LOLOS (28 PASS)
   ```

   Kalau muncul `ADA YANG GAGAL (...)`, file sudah berubah dari versi acuan —
   jangan dipakai sebagai pembanding sebelum diperbaiki.
3. Untuk metode resmi, periksa sheet `Borda_Modul` dan blok `A22:B29`.
4. Untuk skenario seri (T6), buka sheet `Uji_Seri`: A dan B sama-sama
   **32 poin** pada Weighted Borda lama, dan **A menang** karena ranking
   Sesepuh-nya lebih tinggi (1 vs 2).

## Hal yang perlu diperhatikan

- **Bobot ditulis sebagai desimal, bukan persen.** `0.4` berarti **40%**.
- **Hitung ulang setelah membuka file.** File lama diberi
  `fullCalcOnLoad="1"`; file BordaModul sudah menyimpan nilai hasil hitung
  Excel. Kalau nilai terlihat `0`/kosong, tekan **F9**.
- **Jangan simpan ulang dengan `openpyxl`.** Re-save seperti itu menghapus
  nilai cache rumus dan membuat file tampak kosong sebelum dihitung ulang.
  Untuk file lama, patch XML seperti pada Issue #1; untuk file BordaModul,
  hitung ulang dengan Excel sebelum menyimpan.
- **Mengubah input membuat `Cek` FAIL — itu wajar.** Kolom acuan di sheet
  `Cek` memakai angka tetap. Kalau bobot atau kandidat diubah, bandingkan
  dengan perhitungan kode, bukan lagi dengan status `Cek`.
- **File ini hanya acuan, bukan sumber data aplikasi.** Data aplikasi ada di
  `src/fixtures/`.

## Hubungan dengan unit test

- `src/tests/acuan.test.js` mengunci WP dan Weighted Borda lama, termasuk
  total **E = 35** dan skenario T6.
- `src/tests/bordaModul.test.js` mengunci Borda Modul resmi: total poin,
  Nilai Borda, rank, pemetaan `voting_hasil`, perbedaan hasil dari 3:2:1,
  dan aturan seri.
- `worker/test/worker.test.js` memastikan `pemenang_kode` berasal dari Borda
  Modul dan Nilai Borda seluruh kandidat berjumlah 1.

Total test aplikasi saat ini **105**:

| Berkas | Jumlah |
|---|---:|
| `acuan.test.js` | 51 |
| `seri.test.js` | 13 |
| `kontrak.test.js` | 3 |
| `guardPeran.test.js` | 12 |
| `bordaModul.test.js` | 26 |

Jalankan:

```bash
npm test
npm test --prefix worker
```

Ringkasan status bobot (A3) ada di [`../EXCEL-ACUAN.md`](../EXCEL-ACUAN.md).
