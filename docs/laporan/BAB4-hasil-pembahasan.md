# BAB 4 HASIL & PEMBAHASAN

> Status: draf (N9, Minggu 4). Angka di bab ini diambil dari hasil uji:
> 105 test aplikasi, 5 test Worker, dan uji logika Worker dengan Firestore
> tiruan pada alur penilaian-voting.
>
> **Metode resmi:** Borda Modul (bobot ranking × V, lalu Nilai Borda).
> Weighted Borda 3:2:1 tetap ditampilkan sebagai pembanding metode lama.
> Data WP memakai baseline Tabel 7.1-7.2; angka Borda Modul mengikuti
> `Dina_Becik_Excel_Acuan_BordaModul.xlsx`.

## 4.1 Hasil eksperimen

| No | Pengujian | Hasil | Sumber/Catatan |
|---|---|---|---|
| 4.1.1 | Uji logika Worker dengan Firestore tiruan (mock fetch) | Lulus | 3 penilaian, gerbang 3 DM, `voting_hasil` ditulis sekali; bukan uji Firestore nyata |
| 4.1.2 | Test Worker | 5/5 lulus | `worker/test/worker.test.js` (mock fetch, bukan koneksi Firestore nyata) |
| 4.1.3 | Test aplikasi | 105/105 lulus | `src/tests/` |
| 4.1.4 | Uji tampilan hasil statik | Lulus | `HalamanHasil.jsx` menampilkan pemenang Borda Modul, tabel resmi, dan tabel pembanding tanpa error konsol |

Hasil uji Worker dengan Firestore tiruan (acuan):

```text
penilaian    : sesepuh, orangtua, wo -> statusKirim true
voting_hasil : 6 dokumen
Borda Modul (resmi):      E 3,381983  F 2,795989  A 2,395965
                          B 1,362456  C 1,049839  D 0,349227
Weighted Borda (lama):    E 35  F 29  A 26  B 17  C 13  D 6
pemenang_kode: E (dari Borda Modul)
```

## 4.2 Hasil Borda Modul (konsensus resmi)

Perhitungan resmi menggunakan `hitungBordaModul()` di
`src/shared/bordaModul.js`. Bobot ranking tiap DM adalah `n + 1 - ranking`
(`n = 6`), dikalikan V = S/ΣS milik DM tersebut, lalu dijumlahkan. Metode
resmi tidak memakai bobot jabatan 3:2:1. Total poin dinormalisasi menjadi
Nilai Borda sehingga jumlah seluruh kandidat = 1.

| Peringkat | Kode | Tanggal | Kontribusi Sesepuh | Kontribusi Orang Tua | Kontribusi WO | Total poin | Nilai Borda |
|---:|:---:|---|---:|---:|---:|---:|---:|
| 1 | E | 2027-08-07 (Sabtu Legi) | 1,308197 | 1,140078 | 0,933709 | **3,381983** | **0,298354** |
| 2 | F | 2027-08-21 (Sabtu Kliwon) | 0,976659 | 0,695230 | 1,124100 | 2,795989 | 0,246659 |
| 3 | A | 2027-06-12 (Sabtu Kliwon) | 0,775370 | 0,914792 | 0,705803 | 2,395965 | 0,211369 |
| 4 | B | 2027-06-20 (Minggu Pon) | 0,537055 | 0,511689 | 0,313712 | 1,362456 | 0,120194 |
| 5 | C | 2027-07-10 (Sabtu Pon) | 0,235712 | 0,303451 | 0,510677 | 1,049839 | 0,092616 |
| 6 | D | 2027-07-23 (Jumat Legi) | 0,095919 | 0,130933 | 0,122375 | 0,349227 | 0,030808 |
| **Jumlah** | | | | | | **11,335460** | **1,000000** |

Kandidat E menjadi pemenang resmi dengan total poin Borda 3,381983 dan Nilai
Borda 0,298354. Angka ini cocok dengan sheet `Borda_Modul` dan blok acuan
independen `A22:B29` pada Excel Borda Modul.

### 4.2.1 Pembanding Weighted Borda 3:2:1

Weighted Borda lama memakai `hitungBorda()` di `src/shared/borda.js`: poin
`n - ranking + 1` dikali bobot jabatan (Sesepuh 3, Orang Tua 2, WO 1).
Hasilnya tetap disimpan, tetapi tidak menentukan pemenang resmi.

| Peringkat | Kode | Poin Sesepuh | Poin Orang Tua | Poin WO | Total |
|---:|:---:|---:|---:|---:|---:|
| 1 | E | 18 | 12 | 5 | 35 |
| 2 | F | 15 | 8 | 6 | 29 |
| 3 | A | 12 | 10 | 4 | 26 |
| 4 | B | 9 | 6 | 2 | 17 |
| 5 | C | 6 | 4 | 3 | 13 |
| 6 | D | 3 | 2 | 1 | 6 |

## 4.3 Hasil detail nilai WP

Nilai S (Weighted Product) diambil dari data acuan Tabel 7.2 / `src/fixtures/dataAcuan.js`.

| Kode | S Sesepuh | Ranking Sesepuh | S Orang Tua | Ranking Orang Tua | S WO | Ranking WO |
|:---:|---:|---:|---:|---:|---:|---:|
| A | 2,5308 | 3 | 0,7289 | 2 | 1,5144 | 3 |
| B | 2,3373 | 4 | 0,6795 | 4 | 1,3462 | 5 |
| C | 1,5387 | 5 | 0,6044 | 5 | 1,4609 | 4 |
| D | 1,2523 | 6 | 0,5216 | 6 | 1,0503 | 6 |
| E | 2,8466 | 1 | 0,7570 | 1 | 1,6027 | 2 |
| F | 2,5502 | 2 | 0,6924 | 3 | 1,6079 | 1 |

## 4.4 Interpretasi

- Kandidat E unggul karena konsisten tinggi di Sesepuh dan Orang Tua; meski WO menempatkan F di ranking 1, V dan bobot ranking membuat total E tetap tertinggi.
- Hasil resmi Borda Modul adalah E 3,381983; F 2,795989; A 2,395965; B 1,362456; C 1,049839; D 0,349227. Hasil ini terkunci oleh test otomatis.
- Pembanding Weighted Borda lama menghasilkan E=35, F=29, A=26, B=17, C=13, D=6. Kedua metode memenangkan E pada data acuan, tetapi unit test membuktikan keduanya dapat berbeda pada data lain.
- Bukti perhitungan manual tersedia di `docs/excel-acuan/Dina_Becik_Excel_Acuan_BordaModul.xlsx` (`Cek` = 28 PASS). File Excel lama tetap disimpan untuk pembanding 3:2:1.
- T7 (hasil identik di tiga browser) **belum diuji** karena menunggu `.env.local` + Worker aktif.
- Revisi dosen sudah tercermin pada implementasi: Kelola Data per peran, C1/C3/C4/C5 per DM, Konsensus khusus Sesepuh, dan komentar di Riwayat.
