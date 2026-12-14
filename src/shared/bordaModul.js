/**
 * ============================================================================
 *  Dina Becik — BORDA GAYA MODUL
 * ============================================================================
 *  Metode konsensus resmi Dina Becik, mengikuti sheet `Borda_Modul` pada
 *  `Dina_Becik_Excel_Acuan_BordaModul.xlsx`.
 *
 *  Prinsip (modul Praktikum 7):
 *    1. Bobot Borda diberikan menurut POSISI RANKING: rank 1 = n, rank n = 1
 *       (sama dengan n + 1 - ranking).
 *    2. Skor yang dikali bobot ranking adalah V = S / ΣS milik DM tersebut,
 *       BUKAN S mentah, karena bobot kriteria tiap DM berbeda sehingga S antar
 *       DM tidak sebanding.
 *    3. Hasil tiap DM dijumlahkan menjadi Total Poin Borda, lalu dinormalisasi
 *       menjadi Nilai Borda (jumlah seluruh Nilai Borda = 1).
 *    4. Opsional: kalikan lagi dengan bobot jabatan 3 : 2 : 1. Pada Excel
 *       defaultnya 0 (tanpa bobot jabatan), jadi di sini defaultnya juga mati.
 *
 *  Aturan seri tetap sama: total lebih tinggi menang; jika sama, ranking
 *  Sesepuh yang lebih tinggi menang.
 * ============================================================================
 */

import { BOBOT_JABATAN, URUTAN_DM } from './constants.js';

function pastikanAngka(nilai, label) {
  if (!Number.isFinite(nilai)) {
    throw new Error(`${label} tidak valid untuk perhitungan Borda modul.`);
  }
  return nilai;
}

/**
 * @param {object} arg
 * @param {Record<string, Record<string, number>>} arg.vPerDm
 *        Peta DM -> { kode: V } dengan V = S / ΣS milik DM tersebut.
 * @param {Record<string, Record<string, number>>} arg.rankingPerDm
 *        Peta DM -> { kode: ranking }.
 * @param {boolean} [arg.pakaiBobotJabatan=false]
 * @param {Record<string, number>} [arg.bobotJabatan]
 * @returns {{
 *   jumlahKandidat: number,
 *   rincian: Array<object>,
 *   totalPoinBorda: number,
 *   pemenang: string|null,
 *   seriTeratasi: boolean
 * }}
 */
export function hitungBordaModul({
  vPerDm,
  rankingPerDm,
  pakaiBobotJabatan = false,
  bobotJabatan = BOBOT_JABATAN,
} = {}) {
  for (const dm of URUTAN_DM) {
    if (!rankingPerDm?.[dm]) {
      throw new Error(`Ranking untuk decision maker "${dm}" belum tersedia.`);
    }
    if (!vPerDm?.[dm]) {
      throw new Error(`Nilai V untuk decision maker "${dm}" belum tersedia.`);
    }
  }

  const kodeList = Object.keys(rankingPerDm[URUTAN_DM[0]]);
  const n = kodeList.length;
  if (n === 0) throw new Error('Tidak ada kandidat untuk dihitung.');

  for (const dm of URUTAN_DM) {
    const kunci = Object.keys(rankingPerDm[dm]).sort();
    if (kunci.join(',') !== [...kodeList].sort().join(',')) {
      throw new Error(`Daftar kandidat pada DM "${dm}" tidak sama dengan DM lain.`);
    }
  }

  const faktor = (dm) => (pakaiBobotJabatan ? (bobotJabatan?.[dm] ?? BOBOT_JABATAN[dm]) : 1);

  const rincian = kodeList.map((kode) => {
    const rank = {
      sesepuh: rankingPerDm.sesepuh[kode],
      orangtua: rankingPerDm.orangtua[kode],
      wo: rankingPerDm.wo[kode],
    };

    const bobotRank = {};
    const v = {};
    const kontribusi = {};

    for (const dm of URUTAN_DM) {
      bobotRank[dm] = pastikanAngka(n + 1 - rank[dm], `Ranking ${dm} kandidat ${kode}`);
      v[dm] = pastikanAngka(Number(vPerDm[dm][kode]), `V ${dm} kandidat ${kode}`);
      kontribusi[dm] = bobotRank[dm] * v[dm] * faktor(dm);
    }

    return {
      kode,
      rankingPerDm: rank,
      bobotRank,
      vPerDm: v,
      kontribusi,
      totalPoinBorda: kontribusi.sesepuh + kontribusi.orangtua + kontribusi.wo,
      nilaiBorda: 0,
      rankingFinal: 0,
      seri: false,
    };
  });

  const totalPoinBorda = rincian.reduce((jumlah, baris) => jumlah + baris.totalPoinBorda, 0);
  for (const baris of rincian) {
    baris.nilaiBorda = totalPoinBorda === 0 ? 0 : baris.totalPoinBorda / totalPoinBorda;
  }

  rincian.sort((a, b) => {
    const selisih = b.totalPoinBorda - a.totalPoinBorda;
    if (Math.abs(selisih) > 1e-12) return selisih;
    return a.rankingPerDm.sesepuh - b.rankingPerDm.sesepuh;
  });

  rincian.forEach((baris, i) => {
    baris.rankingFinal = i + 1;
  });

  let seriTeratasi = false;
  for (let i = 1; i < rincian.length; i++) {
    if (Math.abs(rincian[i].totalPoinBorda - rincian[i - 1].totalPoinBorda) <= 1e-12) {
      rincian[i].seri = true;
      rincian[i - 1].seri = true;
      seriTeratasi = true;
    }
  }

  return {
    jumlahKandidat: n,
    rincian,
    totalPoinBorda,
    pemenang: rincian.length ? rincian[0].kode : null,
    seriTeratasi,
  };
}

/**
 * Ubah hasil Borda gaya modul menjadi field dokumen `voting_hasil`.
 * Field lama (poin_sesepuh, total_poin, ranking_final) tetap diisi oleh
 * Weighted Borda 3:2:1 sebagai pembanding; field di bawah ini adalah hasil
 * resmi yang dipakai untuk menentukan pemenang.
 */
export function keBarisBordaModul(hasil) {
  return hasil.rincian.map((baris) => ({
    kandidat_kode: baris.kode,
    bobot_rank_sesepuh: baris.bobotRank.sesepuh,
    bobot_rank_ortu: baris.bobotRank.orangtua,
    bobot_rank_wo: baris.bobotRank.wo,
    kontribusi_sesepuh: baris.kontribusi.sesepuh,
    kontribusi_ortu: baris.kontribusi.orangtua,
    kontribusi_wo: baris.kontribusi.wo,
    total_poin_borda: baris.totalPoinBorda,
    nilai_borda: baris.nilaiBorda,
    ranking_borda: baris.rankingFinal,
    seri_borda: baris.seri === true,
  }));
}
