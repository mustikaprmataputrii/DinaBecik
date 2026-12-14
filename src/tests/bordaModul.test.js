/**
 * ============================================================================
 *  Test Borda gaya modul — dikunci ke sheet `Borda_Modul`
 *  (Dina_Becik_Excel_Acuan_BordaModul.xlsx)
 * ============================================================================
 *  Kolom yang diuji:
 *    O = Total poin Borda, P = Nilai Borda, Q = Rank final
 *  dengan default Excel: bobot jabatan = 0 (tidak dipakai).
 * ============================================================================
 */

import { describe, expect, it } from 'vitest';
import { hitungBordaModul, keBarisBordaModul } from '../shared/bordaModul.js';
import { hitungBorda } from '../shared/borda.js';
import { KANDIDAT_TABEL_71 } from '../fixtures/dataAcuan.js';
import { BOBOT_AWAL } from '../shared/constants.js';
import { hitungWP } from '../shared/wp.js';

/** Nilai V per DM persis dari sheet Borda_Modul (kolom F/G/H). */
const V_EXCEL = {
  sesepuh: {
    A: 0.193842, B: 0.179018, C: 0.117856,
    D: 0.095919, E: 0.218033, F: 0.195332,
  },
  orangtua: {
    A: 0.182958, B: 0.170563, C: 0.151725,
    D: 0.130933, E: 0.190013, F: 0.173807,
  },
  wo: {
    A: 0.176451, B: 0.156856, C: 0.170226,
    D: 0.122375, E: 0.186742, F: 0.18735,
  },
};

/** Ranking per DM dari sheet WP (kolom N). */
const RANKING = {
  sesepuh: { A: 3, B: 4, C: 5, D: 6, E: 1, F: 2 },
  orangtua: { A: 2, B: 4, C: 5, D: 6, E: 1, F: 3 },
  wo: { A: 3, B: 5, C: 4, D: 6, E: 2, F: 1 },
};

/** Kolom O dan P dari sheet Borda_Modul. */
const ACUAN_O = { A: 2.395965, B: 1.362456, C: 1.049839, D: 0.349227, E: 3.381983, F: 2.795989 };
const ACUAN_P = { A: 0.211369, B: 0.120194, C: 0.092616, D: 0.030808, E: 0.298354, F: 0.246659 };
const ACUAN_RANK = { A: 3, B: 4, C: 5, D: 6, E: 1, F: 2 };

function hitungDariExcel() {
  return hitungBordaModul({ vPerDm: V_EXCEL, rankingPerDm: RANKING });
}

describe('Borda gaya modul — angka Excel', () => {
  it('total poin Borda sama dengan Excel (11,33546)', () => {
    expect(hitungDariExcel().totalPoinBorda).toBeCloseTo(11.33546, 4);
  });

  it.each(Object.keys(ACUAN_O))('kandidat %s: total poin Borda sesuai Excel', (kode) => {
    const baris = hitungDariExcel().rincian.find((r) => r.kode === kode);
    expect(baris.totalPoinBorda).toBeCloseTo(ACUAN_O[kode], 5);
  });

  it.each(Object.keys(ACUAN_P))('kandidat %s: Nilai Borda sesuai Excel', (kode) => {
    const baris = hitungDariExcel().rincian.find((r) => r.kode === kode);
    expect(baris.nilaiBorda).toBeCloseTo(ACUAN_P[kode], 5);
  });

  it.each(Object.keys(ACUAN_RANK))('kandidat %s: rank final sesuai Excel', (kode) => {
    const baris = hitungDariExcel().rincian.find((r) => r.kode === kode);
    expect(baris.rankingFinal).toBe(ACUAN_RANK[kode]);
  });

  it('pemenang E dan jumlah Nilai Borda = 1', () => {
    const hasil = hitungDariExcel();
    expect(hasil.pemenang).toBe('E');
    const jumlah = hasil.rincian.reduce((j, r) => j + r.nilaiBorda, 0);
    expect(jumlah).toBeCloseTo(1, 10);
  });

  it('bobot rank = n + 1 - ranking', () => {
    const hasil = hitungDariExcel();
    const e = hasil.rincian.find((r) => r.kode === 'E');
    expect(e.bobotRank).toEqual({ sesepuh: 6, orangtua: 6, wo: 5 });
  });
});

describe('Borda gaya modul — dari perhitungan aplikasi', () => {
  it('V dari hitungWP menghasilkan angka yang sama dengan Excel', () => {
    const vektor = KANDIDAT_TABEL_71.map((k) => ({
      kode: k.kode,
      weton: k.skorWeton,
      biaya: k.biaya,
      gedung: k.gedung,
      cuaca: k.cuaca,
      tamu: k.tamu,
    }));

    const vPerDm = {};
    const rankingPerDm = {};
    for (const dm of ['sesepuh', 'orangtua', 'wo']) {
      const { hasil } = hitungWP(vektor, BOBOT_AWAL[dm]);
      vPerDm[dm] = Object.fromEntries(hasil.map((h) => [h.kode, h.v]));
      rankingPerDm[dm] = Object.fromEntries(hasil.map((h) => [h.kode, h.ranking]));
    }

    const hasil = hitungBordaModul({ vPerDm, rankingPerDm });
    expect(hasil.totalPoinBorda).toBeCloseTo(11.33546, 4);
    expect(hasil.pemenang).toBe('E');
    for (const kode of Object.keys(ACUAN_O)) {
      const baris = hasil.rincian.find((r) => r.kode === kode);
      expect(baris.totalPoinBorda).toBeCloseTo(ACUAN_O[kode], 5);
      expect(baris.rankingFinal).toBe(ACUAN_RANK[kode]);
    }
  });

  it('bobot jabatan aktif mengubah nilai tetapi rumusnya konsisten', () => {
    const tanpa = hitungDariExcel();
    const pakai = hitungBordaModul({
      vPerDm: V_EXCEL,
      rankingPerDm: RANKING,
      pakaiBobotJabatan: true,
    });
    expect(pakai.totalPoinBorda).not.toBeCloseTo(tanpa.totalPoinBorda, 5);
    // Total tetap dinormalisasi ke 1.
    expect(pakai.rincian.reduce((j, r) => j + r.nilaiBorda, 0)).toBeCloseTo(1, 10);
  });

  it('seri total poin Borda Modul dimenangkan ranking Sesepuh', () => {
    // A: bobot rank 3+2+2 = 7 x 0,32 = 2,24
    // B: bobot rank 2+3+3 = 8 x 0,28 = 2,24 (seri, lalu kalah oleh ranking Sesepuh)
    // C: bobot rank 1+1+1 = 3 x 0,40 = 1,20
    const vPerDm = {
      sesepuh: { A: 0.32, B: 0.28, C: 0.4 },
      orangtua: { A: 0.32, B: 0.28, C: 0.4 },
      wo: { A: 0.32, B: 0.28, C: 0.4 },
    };
    const rankingPerDm = {
      sesepuh: { A: 1, B: 2, C: 3 },
      orangtua: { A: 2, B: 1, C: 3 },
      wo: { A: 2, B: 1, C: 3 },
    };
    const hasil = hitungBordaModul({ vPerDm, rankingPerDm });
    const a = hasil.rincian.find((r) => r.kode === 'A');
    const b = hasil.rincian.find((r) => r.kode === 'B');
    expect(a.totalPoinBorda).toBeCloseTo(b.totalPoinBorda, 12);
    expect(hasil.pemenang).toBe('A');
    expect(a.rankingFinal).toBe(1);
    expect(hasil.seriTeratasi).toBe(true);
  });

  it('hasil resmi bisa berbeda dari Weighted Borda 3:2:1', () => {
    const vPerDm = {
      sesepuh: { A: 0.4, B: 0.3, C: 0.3 },
      orangtua: { A: 0.4, B: 0.3, C: 0.3 },
      wo: { A: 0.1, B: 0.1, C: 0.8 },
    };
    const rankingPerDm = {
      sesepuh: { A: 1, B: 2, C: 3 },
      orangtua: { A: 1, B: 2, C: 3 },
      wo: { C: 1, B: 2, A: 3 },
    };

    expect(hitungBordaModul({ vPerDm, rankingPerDm }).pemenang).toBe('C');
    expect(hitungBorda(rankingPerDm).pemenang).toBe('A');
  });

  it('keBarisBordaModul memetakan field resmi untuk voting_hasil', () => {
    const baris = keBarisBordaModul(hitungDariExcel()).find((r) => r.kandidat_kode === 'E');
    expect(baris).toMatchObject({
      bobot_rank_sesepuh: 6,
      bobot_rank_ortu: 6,
      bobot_rank_wo: 5,
      ranking_borda: 1,
      seri_borda: false,
    });
    expect(baris.total_poin_borda).toBeCloseTo(3.381983, 5);
    expect(baris.nilai_borda).toBeCloseTo(0.298354, 5);
    expect(baris.kontribusi_sesepuh).toBeCloseTo(1.308197, 5);
    expect(baris.kontribusi_ortu).toBeCloseTo(1.140078, 5);
    expect(baris.kontribusi_wo).toBeCloseTo(0.933709, 5);
  });
});
