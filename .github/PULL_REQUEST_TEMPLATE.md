# Pull Request — Dina Becik

## Apa yang berubah?

<!-- Jelaskan singkat. Contoh: "Menambahkan halaman Atur Bobot dengan validasi 100%." -->



## Jenis perubahan

- [ ] `feat` — fitur baru
- [ ] `fix` — perbaikan bug
- [ ] `test` — menambah/memperbaiki test
- [ ] `docs` — dokumentasi
- [ ] `data` — data fixture / weton
- [ ] `refactor` — merapikan kode tanpa mengubah perilaku

## Bagian yang disentuh

- [ ] `src/shared/` (Agni)
- [ ] `src/tests/` (Agni)
- [ ] `src/data/` atau `src/auth/` (Alia)
- [ ] `src/pages/`, `src/components/`, `src/styles/` (Sri)
- [ ] `src/fixtures/`, `docs/` (Nadya)

## Checklist wajib

- [ ] `npm test` **lulus semua** (105 test aplikasi + 5 test Worker)
- [ ] Tidak mengubah angka di `src/fixtures/dataAcuan.js`
- [ ] Tidak mengubah `src/shared/constants.js` tanpa persetujuan kelompok
- [ ] Tidak ada warna hardcoded (pakai `src/styles/tokens.js`)
- [ ] Tidak mengakses Firestore langsung dari komponen (pakai `src/data/index.js`)
- [ ] Tidak ada file rahasia (`serviceAccountKey.json`, `.env`)
- [ ] Tidak memakai SAW

## Untuk perubahan yang menyentuh perhitungan

- [ ] Hasil masih cocok dengan **Tabel 7.2** (S & ranking per DM)
- [ ] Hasil resmi masih cocok dengan **Borda Modul** (E = 3,381983; Nilai Borda 0,298354)
- [ ] Pembanding **Tabel 7.3** tetap cocok (poin Weighted Borda lama, E = 35)

## Sudah ditinjau oleh

<!-- Sesuai peninjauan silang di docs/PEMBAGIAN-KERJA.md -->

- [ ] Peninjau silang sudah setuju: ______________

## Catatan untuk peninjau

<!-- Hal yang ingin kamu tanyakan atau minta dicek -->
