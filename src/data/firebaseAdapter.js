/** Firestore implementation of the adapter contract. */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, SIAP as FIREBASE_SIAP } from './firebase.js';
import { KRITERIA, BOBOT_AWAL, URUTAN_DM, TOTAL_BOBOT_WAJIB, TOLERANSI_BOBOT } from '../shared/constants.js';
import { hitungWP } from '../shared/wp.js';
import { lengkapiKandidatWeton } from '../shared/weton.js';

const ACARA_DEMO_ID = 'acara-demo-2027';
const WORKER_URL = import.meta.env?.VITE_DINA_API_URL;

export const SIAP = FIREBASE_SIAP;

function requiereFirebase() {
  if (!SIAP) throw new Error('Firebase belum dikonfigurasi. Isi variabel VITE_FIREBASE_* di .env.local.');
  return db;
}
function evento(acaraId) {
  return doc(requiereFirebase(), 'acara', acaraId || ACARA_DEMO_ID);
}
async function usuarioActual(userId) {
  if (auth?.authStateReady) await auth.authStateReady();
  if (!auth?.currentUser) throw new Error('Anda harus login terlebih dahulu.');
  if (userId && userId !== auth.currentUser.uid) {
    if (!URUTAN_DM.includes(userId) || (await profil(auth.currentUser)).peran !== userId) {
      throw new Error('Tidak boleh bertindak atas nama pengguna lain.');
    }
  }
  return auth.currentUser;
}
async function profil(user) {
  const snap = await getDoc(doc(requiereFirebase(), 'users', user.uid));
  if (!snap.exists()) throw new Error('Profil pengguna tidak ditemukan. Hubungi administrator.');
  const data = snap.data();
  if (!URUTAN_DM.includes(data.peran)) throw new Error('Peran akun tidak valid.');
  return data;
}

async function pastikanSesepuh() {
  const user = await usuarioActual();
  const data = await profil(user);
  if (data.peran !== 'sesepuh') throw new Error('Hanya Sesepuh yang boleh mengelola data acara.');
  return user;
}

/** Khusus Wedding Organizer: pemegang C2 (biaya gedung + katering). */
async function pastikanWo() {
  const user = await usuarioActual();
  const data = await profil(user);
  if (data.peran !== 'wo') throw new Error('Hanya Wedding Organizer yang boleh mengisi biaya C2.');
  return user;
}

function kandidatDariFirestore(item) {
  const data = item.data();
  return {
    ...data,
    id: item.id,
    kode: data.kode ?? item.id,
    neptuWetonH: data.neptu_weton_h ?? data.neptuWetonH,
    skorWeton: data.skor_weton ?? data.skorWeton,
    gedung: data.skor_gedung ?? data.gedung,
    cuaca: data.skor_cuaca ?? data.cuaca,
    tamu: data.skor_tamu ?? data.tamu,
  };
}

function kandidatUntukDisimpan(item, { sertakanBiaya = true } = {}) {
  const data = {
    kode: item.kode,
    tanggal: item.tanggal,
    hari: item.hari,
    pasaran: item.pasaran,
    neptu_weton_h: item.neptuWetonH,
    skor_weton: item.skorWeton,
    skor_gedung: Number(item.gedung),
    skor_cuaca: Number(item.cuaca),
    skor_tamu: Number(item.tamu),
  };
  // C2 hanya boleh ditulis Wedding Organizer. Saat Sesepuh mengubah tanggal,
  // field biaya sengaja tidak dikirim supaya harga dari WO tidak tertimpa.
  if (sertakanBiaya) data.biaya = Number(item.biaya);
  return data;
}

async function pastikanBisaKelola(acaraId) {
  await pastikanSesepuh();
  const acara = await getAcara(acaraId);
  if (!acara) throw new Error('Acara tidak ditemukan.');
  if (acara.status !== 'Draft') throw new Error('Data acara hanya dapat diubah saat status Draft.');
  const terkirim = await getDocs(collection(evento(acaraId), 'penilaian'));
  if (terkirim.docs.some((item) => item.data().status_kirim === true)) {
    throw new Error('Data tidak dapat diubah setelah ada DM mengirim penilaian.');
  }
  return acara;
}

/** WO hanya boleh mengubah C2, dan hanya selama Draft sebelum ada kiriman. */
async function pastikanBisaKelolaWo(acaraId) {
  await pastikanWo();
  const acara = await getAcara(acaraId);
  if (!acara) throw new Error('Acara tidak ditemukan.');
  if (acara.status !== 'Draft') throw new Error('Biaya C2 hanya dapat diubah saat status Draft.');
  const terkirim = await getDocs(collection(evento(acaraId), 'penilaian'));
  if (terkirim.docs.some((item) => item.data().status_kirim === true)) {
    throw new Error('Biaya C2 tidak dapat diubah setelah ada DM mengirim penilaian.');
  }
  return acara;
}

async function panggilWorker(endpoint, acaraId) {
  const user = await usuarioActual();
  if (!WORKER_URL) throw new Error('URL backend Cloudflare belum dikonfigurasi di VITE_DINA_API_URL.');
  const token = await user.getIdToken();
  const response = await fetch(`${WORKER_URL.replace(/\/$/, '')}/api/${endpoint}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ acaraId }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Backend gagal (${response.status}).`);
  return data;
}

function periksaNilaiKandidat(baris, { biayaBolehKosong = false } = {}) {
  if (!baris?.tanggal || Number.isNaN(new Date(`${baris.tanggal}T00:00:00`).getTime())) {
    throw new Error('Tanggal kandidat tidak valid.');
  }
  const biaya = Number(baris.biaya);
  if (!Number.isFinite(biaya) || (biayaBolehKosong ? biaya < 0 : biaya <= 0)) {
    throw new Error('Biaya harus berupa angka lebih besar dari 0.');
  }
  for (const key of ['gedung', 'cuaca', 'tamu']) {
    const nilai = Number(baris[key]);
    if (!Number.isFinite(nilai) || nilai < 1 || nilai > 5) throw new Error(`Nilai ${key} harus antara 1 dan 5.`);
  }
}

export async function getAcara(acaraId = ACARA_DEMO_ID) {
  const snap = await getDoc(evento(acaraId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
export async function getKandidat(acaraId = ACARA_DEMO_ID) {
  const snap = await getDocs(collection(evento(acaraId), 'kandidat'));
  return snap.docs.map(kandidatDariFirestore).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}
export async function getKriteria() { return KRITERIA.map((item) => ({ ...item })); }

export async function simpanAcara(acaraId = ACARA_DEMO_ID, patch = {}) {
  await pastikanBisaKelola(acaraId);
  const ref = evento(acaraId);
  const current = await getDoc(ref);
  const acara = { ...current.data(), ...patch };
  if (!String(acara.nama_acara ?? '').trim()) throw new Error('Nama acara wajib diisi.');
  for (const key of ['neptu_pria', 'neptu_wanita']) {
    if (!Number.isFinite(Number(acara[key])) || Number(acara[key]) <= 0) throw new Error('Neptu mempelai harus berupa angka lebih besar dari 0.');
  }
  const kandidatSnap = await getDocs(collection(ref, 'kandidat'));
  const batch = writeBatch(requiereFirebase());
  batch.update(ref, {
    nama_acara: String(acara.nama_acara).trim(),
    jenis: String(acara.jenis ?? 'pernikahan'),
    neptu_pria: Number(acara.neptu_pria),
    neptu_wanita: Number(acara.neptu_wanita),
    diperbarui_pada: serverTimestamp(),
  });
  for (const item of kandidatSnap.docs) {
    const old = kandidatDariFirestore(item);
    const lengkap = lengkapiKandidatWeton({ kode: old.kode, tanggal: old.tanggal, biaya: old.biaya, gedung: old.gedung, cuaca: old.cuaca, tamu: old.tamu }, acara.neptu_pria, acara.neptu_wanita);
    batch.update(item.ref, kandidatUntukDisimpan(lengkap, { sertakanBiaya: false }));
  }
  await batch.commit();
  return { ...acara, id: acaraId };
}

export async function tambahKandidat(acaraId = ACARA_DEMO_ID, baris = {}) {
  const acara = await pastikanBisaKelola(acaraId);
  // Biaya C2 tidak diterima dari Sesepuh: hanya WO yang mengisinya.
  const bersih = {
    tanggal: baris.tanggal,
    biaya: 0,
    gedung: baris.gedung ?? 3,
    cuaca: baris.cuaca ?? 3,
    tamu: baris.tamu ?? 3,
  };
  periksaNilaiKandidat(bersih, { biayaBolehKosong: true });
  const ref = collection(evento(acaraId), 'kandidat');
  const snap = await getDocs(ref);
  if (snap.docs.some((item) => item.get('tanggal') === bersih.tanggal)) throw new Error('Tanggal kandidat sudah digunakan.');
  const used = new Set(snap.docs.map((item) => item.get('kode') ?? item.id));
  const kode = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find((value) => !used.has(value)) ?? `K${snap.size + 1}`;
  const kandidat = lengkapiKandidatWeton({
    kode, tanggal: bersih.tanggal, biaya: bersih.biaya,
    gedung: Number(bersih.gedung), cuaca: Number(bersih.cuaca), tamu: Number(bersih.tamu),
  }, acara.neptu_pria, acara.neptu_wanita);
  await setDoc(doc(ref, kode), kandidatUntukDisimpan(kandidat));
  return kandidat;
}

export async function ubahKandidat(acaraId = ACARA_DEMO_ID, kode, patch = {}) {
  const acara = await pastikanBisaKelola(acaraId);
  const ref = doc(collection(evento(acaraId), 'kandidat'), kode);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error(`Kandidat ${kode} tidak ditemukan.`);
  const current = kandidatDariFirestore(snap);
  // Abaikan biaya dari pemanggil: C2 hanya boleh berubah lewat simpanBiayaKandidat (WO).
  const { biaya: _biayaDiabaikan, ...patchAman } = patch ?? {};
  const biayaSaatIni = Number.isFinite(Number(current.biaya)) ? Number(current.biaya) : 0;
  const gabung = { ...current, ...patchAman, kode, biaya: biayaSaatIni };
  periksaNilaiKandidat(gabung, { biayaBolehKosong: true });
  const all = await getKandidat(acaraId);
  if (all.some((item) => item.kode !== kode && item.tanggal === gabung.tanggal)) throw new Error('Tanggal kandidat sudah digunakan.');
  const lengkap = lengkapiKandidatWeton({ kode, tanggal: gabung.tanggal, biaya: biayaSaatIni, gedung: Number(gabung.gedung), cuaca: Number(gabung.cuaca), tamu: Number(gabung.tamu) }, acara.neptu_pria, acara.neptu_wanita);
  await updateDoc(ref, kandidatUntukDisimpan(lengkap, { sertakanBiaya: false }));
  return lengkap;
}

/** Simpan C2 (biaya gedung + katering). Hanya WO, dan hanya field biaya. */
export async function simpanBiayaKandidat(acaraId = ACARA_DEMO_ID, kode, biaya) {
  await pastikanBisaKelolaWo(acaraId);
  const nilai = Number(biaya);
  if (!Number.isFinite(nilai) || nilai <= 0) {
    throw new Error('Biaya harus berupa angka lebih besar dari 0 (dalam juta rupiah).');
  }
  const ref = doc(collection(evento(acaraId), 'kandidat'), kode);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error(`Kandidat ${kode} tidak ditemukan.`);
  await updateDoc(ref, { biaya: nilai, diperbarui_pada: serverTimestamp() });
  return { ...kandidatDariFirestore(snap), biaya: nilai };
}

export async function hapusKandidat(acaraId = ACARA_DEMO_ID, kode) {
  await pastikanBisaKelola(acaraId);
  const all = await getKandidat(acaraId);
  if (all.length <= 2) throw new Error('Minimal dua kandidat harus tersedia.');
  const candidate = all.find((item) => item.kode === kode);
  if (!candidate) throw new Error(`Kandidat ${kode} tidak ditemukan.`);
  await deleteDoc(doc(collection(evento(acaraId), 'kandidat'), candidate.id));
}

export async function getBobotDm(acaraId, userId) {
  const user = await usuarioActual(userId);
  const snap = await getDoc(doc(evento(acaraId), 'bobot', user.uid));
  if (snap.exists()) return snap.data().bobot;
  const { peran } = await profil(user);
  return { ...BOBOT_AWAL[peran] };
}
export async function simpanBobotDm(acaraId, userId, bobot) {
  const user = await usuarioActual(userId);
  const total = Object.values(bobot ?? {}).reduce((sum, value) => sum + Number(value), 0);
  if (Object.keys(bobot ?? {}).length !== KRITERIA.length || !Object.values(bobot).every((value) => Number.isFinite(Number(value)) && Number(value) >= 0) || Math.abs(total - TOTAL_BOBOT_WAJIB) > TOLERANSI_BOBOT) {
    throw new Error('Bobot harus berupa lima nilai valid dengan total 100%.');
  }
  await setDoc(doc(evento(acaraId), 'bobot', user.uid), { user_id: user.uid, bobot, diperbarui_pada: serverTimestamp() });
}

export async function getPenilaianDm(acaraId, userId) {
  const user = await usuarioActual(userId);
  const ref = doc(evento(acaraId), 'penilaian', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    if (data.status_kirim) return { statusKirim: true, hasil: data.hasil, waktuKirim: data.waktu_kirim };
  }
  const [kandidat, bobot, nilaiDm] = await Promise.all([
    getKandidat(acaraId),
    getBobotDm(acaraId, user.uid),
    getNilaiDm(acaraId, user.uid),
  ]);
  // C1/C3/C4/C5 memakai nilai milik DM; C2 memakai biaya bersama dari WO.
  const vektor = kandidat.map((item) => {
    const kode = item.kode ?? item.id;
    const nilai = nilaiDm[kode] ?? {};
    return {
      kode,
      weton: nilai.weton ?? item.skor_weton ?? item.skorWeton,
      biaya: item.biaya,
      gedung: nilai.gedung ?? item.skor_gedung ?? item.gedung,
      cuaca: nilai.cuaca ?? item.skor_cuaca ?? item.cuaca,
      tamu: nilai.tamu ?? item.skor_tamu ?? item.tamu,
    };
  });
  const hasil = hitungWP(vektor, bobot);
  return { statusKirim: false, ...hasil, waktuKirim: null };
}

/**
 * Nilai C1/C3/C4/C5 milik satu DM. Dokumen disimpan di
 * `acara/{acaraId}/nilai_dm/{uid}` dengan field `nilai` berbentuk map
 * { [kode]: { weton, gedung, cuaca, tamu } }.
 * Fallback ke acuan kandidat bersama jika DM belum pernah menyimpan.
 */
export async function getNilaiDm(acaraId, userId) {
  const user = await usuarioActual(userId);
  const snap = await getDoc(doc(evento(acaraId), 'nilai_dm', user.uid));
  const tersimpan = snap.exists() ? (snap.data().nilai ?? {}) : {};
  const kandidat = await getKandidat(acaraId);
  const hasil = {};
  for (const item of kandidat) {
    const kode = item.kode ?? item.id;
    const nilai = tersimpan[kode] ?? {};
    hasil[kode] = {
      weton: nilai.weton ?? item.skor_weton ?? item.skorWeton,
      gedung: nilai.gedung ?? item.skor_gedung ?? item.gedung,
      cuaca: nilai.cuaca ?? item.skor_cuaca ?? item.cuaca,
      tamu: nilai.tamu ?? item.skor_tamu ?? item.tamu,
    };
  }
  return hasil;
}

/** Simpan nilai C1/C3/C4/C5 milik DM yang login (hanya dirinya sendiri). */
export async function simpanNilaiDm(acaraId, userId, nilaiPerKandidat) {
  const user = await usuarioActual(userId);
  // Tolak bila penilaian DM ini sudah dikirim (nilai terkunci).
  const penilaian = await getDoc(doc(evento(acaraId), 'penilaian', user.uid));
  if (penilaian.exists() && penilaian.data().status_kirim === true) {
    throw new Error('Penilaian sudah dikirim. Nilai C1/C3/C4/C5 tidak dapat diubah lagi.');
  }
  const kandidat = await getKandidat(acaraId);
  const kodeValid = new Set(kandidat.map((item) => item.kode ?? item.id));
  const bersih = {};
  for (const [kode, baris] of Object.entries(nilaiPerKandidat ?? {})) {
    if (!kodeValid.has(kode)) throw new Error(`Kandidat ${kode} tidak ditemukan.`);
    const item = {};
    for (const key of ['weton', 'gedung', 'cuaca', 'tamu']) {
      const n = Number(baris?.[key]);
      if (!Number.isFinite(n) || n < 1 || n > 5) {
        throw new Error(`Nilai "${key}" pada kandidat ${kode} harus antara 1 sampai 5.`);
      }
      item[key] = Math.round(n);
    }
    bersih[kode] = item;
  }
  if (Object.keys(bersih).length === 0) throw new Error('Tidak ada nilai yang dikirim.');
  await setDoc(doc(evento(acaraId), 'nilai_dm', user.uid), {
    user_id: user.uid,
    nilai: bersih,
    diperbarui_pada: serverTimestamp(),
  });
}

export async function kirimPenilaian(acaraId, userId) {
  await usuarioActual(userId);
  return panggilWorker('submit', acaraId || ACARA_DEMO_ID);
}

export async function getStatusSemuaDm(acaraId = ACARA_DEMO_ID) {
  requiereFirebase();
  const snap = await getDocs(collection(evento(acaraId), 'penilaian'));
  const status = Object.fromEntries(URUTAN_DM.map((role) => [role, false]));
  for (const item of snap.docs) {
    const data = item.data();
    if (URUTAN_DM.includes(data.peran)) status[data.peran] = data.status_kirim === true;
  }
  return status;
}

export async function mulaiPenilaian(acaraId = ACARA_DEMO_ID) {
  await pastikanSesepuh();
  return panggilWorker('start', acaraId);
}

export async function getHasilVoting(acaraId = ACARA_DEMO_ID) {
  const user = await usuarioActual();
  const { peran } = await profil(user);
  // Rincian poin Borda khusus Sesepuh (aturan baca voting_hasil sama).
  // DM lain mendapat ringkasan pemenang dari field `pemenang_kode` di acara.
  if (peran !== 'sesepuh') {
    const acara = await getAcara(acaraId);
    if (!acara?.pemenang_kode) return null;
    return {
      jumlahKandidat: (await getKandidat(acaraId)).length,
      rincian: [],
      pemenang: acara.pemenang_kode,
      seriTeratasi: false,
      ringkas: true,
    };
  }
  let snap = await getDocs(collection(evento(acaraId), 'voting_hasil'));
  if (snap.empty && (await getAcara(acaraId))?.status === 'Voting') {
    await panggilWorker('finalize', acaraId);
    snap = await getDocs(collection(evento(acaraId), 'voting_hasil'));
  }
  if (snap.empty) return null;
  const rincian = snap.docs.map((item) => {
    const row = item.data();
    return {
      kode: item.id,
      poinSesepuh: row.poin_sesepuh,
      poinOrtu: row.poin_ortu,
      poinWo: row.poin_wo,
      totalPoin: row.total_poin,
      rankingFinal: row.ranking_final,
      seri: row.seri === true,
      rankingPerDm: {
        sesepuh: row.ranking_sesepuh,
        orangtua: row.ranking_orangtua,
        wo: row.ranking_wo,
      },
      // V = S / ΣS tiap DM untuk tabel Borda gaya modul. Data lama (sebelum
      // fitur ini) tidak punya field ini, jadi ditandai null.
      vPerDm:
        row.v_sesepuh != null
          ? { sesepuh: row.v_sesepuh, orangtua: row.v_ortu, wo: row.v_wo }
          : null,
      // Hasil resmi Borda gaya modul. Data lama belum punya field ini.
      totalPoinBorda: row.total_poin_borda ?? null,
      nilaiBorda: row.nilai_borda ?? null,
      rankingBorda: row.ranking_borda ?? null,
      seriBorda: row.seri_borda === true,
      bobotRank:
        row.bobot_rank_sesepuh != null
          ? {
              sesepuh: row.bobot_rank_sesepuh,
              orangtua: row.bobot_rank_ortu,
              wo: row.bobot_rank_wo,
            }
          : null,
      kontribusi:
        row.kontribusi_sesepuh != null
          ? {
              sesepuh: row.kontribusi_sesepuh,
              orangtua: row.kontribusi_ortu,
              wo: row.kontribusi_wo,
            }
          : null,
    };
  });
  const urutModul = rincian.length > 0 && rincian.every((row) => row.rankingBorda != null);
  rincian.sort((a, b) =>
    urutModul ? a.rankingBorda - b.rankingBorda : a.rankingFinal - b.rankingFinal
  );
  return {
    jumlahKandidat: rincian.length,
    rincian,
    pemenang:
      rincian.find((row) => row.rankingBorda === 1)?.kode ??
      rincian.find((row) => row.rankingFinal === 1)?.kode ??
      null,
    seriTeratasi: rincian.some((row) => row.seriBorda || row.seri),
  };
}
export async function simpanHasilVoting() {
  // Worker finalizes Borda automatically when the third DM submits. Never write from the browser.
  throw new Error('Hasil voting disimpan otomatis oleh backend tepercaya; browser tidak boleh menulis voting_hasil.');
}
export async function getKomentar(acaraId = ACARA_DEMO_ID) {
  const snap = await getDocs(query(collection(evento(acaraId), 'komentar')));
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
}
export async function simpanKomentar(acaraId = ACARA_DEMO_ID, userId, isi) {
  const user = await usuarioActual(userId);
  const teks = String(isi ?? '').trim();
  if (!teks) throw new Error('Komentar tidak boleh kosong.');
  // Simpan nama & peran bersama komentar: aturan Firestore hanya mengizinkan
  // pembacaan profil sendiri, jadi uid DM lain tidak bisa diubah menjadi nama
  // saat komentar ditampilkan.
  const profilDm = await profil(user);
  await addDoc(collection(evento(acaraId), 'komentar'), {
    user_id: user.uid,
    nama: profilDm.nama ?? null,
    peran: profilDm.peran ?? null,
    isi: teks,
    waktu: serverTimestamp(),
  });
}
export async function getRiwayatAcara() {
  const user = await usuarioActual();
  await profil(user);
  const snap = await getDocs(query(collection(requiereFirebase(), 'acara'), where('status', '==', 'Selesai')));
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function resetDemo() {
  throw new Error('Reset data contoh hanya tersedia pada adapter demo. Data Firebase tidak dihapus otomatis.');
}
