/**
 * ============================================================================
 *  Regression test guard peran (issue #46)
 * ============================================================================
 *  Mengunci pembagian wewenang setelah revisi dosen:
 *    - C2 (biaya) hanya boleh diisi Wedding Organizer
 *    - Sesepuh mengelola identitas acara & kandidat, tetapi tidak menyentuh C2
 *    - Kandidat baru selalu dibuat dengan biaya 0 (menunggu WO)
 *    - Setiap DM menyimpan nilai C1/C3/C4/C5 miliknya sendiri
 *
 *  Test ini memakai `mockAdapter` apa adanya. Role dibaca dari sessionStorage
 *  (kunci `dina-becik-sesi`), meniru `src/auth/mockAuth.js`. localStorage
 *  dipalsukan supaya tidak bergantung browser dan tidak bocor antar test.
 * ============================================================================
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Penyimpanan sederhana pengganti localStorage/sessionStorage. */
function buatPenyimpanan() {
  const isi = new Map();
  return {
    getItem: (kunci) => (isi.has(kunci) ? isi.get(kunci) : null),
    setItem: (kunci, nilai) => isi.set(kunci, String(nilai)),
    removeItem: (kunci) => isi.delete(kunci),
    clear: () => isi.clear(),
  };
}

const sesi = (peran) => JSON.stringify({ userId: `u-${peran}`, peran, nama: peran });

let adapter;

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal('localStorage', buatPenyimpanan());
  vi.stubGlobal('sessionStorage', buatPenyimpanan());
  // Import ulang supaya state modul (dibaca sekali saat import) kembali bersih.
  adapter = await import('../data/mockAdapter.js');
});

const masukSebagai = (peran) => sessionStorage.setItem('dina-becik-sesi', sesi(peran));

describe('guard peran C2 (biaya gedung + katering)', () => {
  it('hanya Wedding Organizer yang boleh menyimpan C2', async () => {
    const kandidat = await (async () => {
      masukSebagai('sesepuh');
      return { kode: 'A' };
    })();

    for (const peran of ['sesepuh', 'orangtua']) {
      masukSebagai(peran);
      await expect(adapter.simpanBiayaKandidat('acara', kandidat.kode, 35)).rejects.toThrow(
        /Wedding Organizer/i
      );
    }

    masukSebagai('wo');
    const hasil = await adapter.simpanBiayaKandidat('acara', kandidat.kode, 35);
    expect(hasil.biaya).toBe(35);
  });

  it('menolak C2 yang bukan angka positif', async () => {
    masukSebagai('wo');
    await expect(adapter.simpanBiayaKandidat('acara', 'A', 0)).rejects.toThrow(/lebih besar dari 0/i);
    await expect(adapter.simpanBiayaKandidat('acara', 'A', -5)).rejects.toThrow(/lebih besar dari 0/i);
    await expect(adapter.simpanBiayaKandidat('acara', 'A', 'mahal')).rejects.toThrow(/lebih besar dari 0/i);
  });

  it('C2 tidak dapat diubah setelah ada DM mengirim penilaian', async () => {
    masukSebagai('wo');
    await adapter.simpanBiayaKandidat('acara', 'A', 35);

    masukSebagai('sesepuh');
    await adapter.kirimPenilaian('acara', 'sesepuh');

    masukSebagai('wo');
    await expect(adapter.simpanBiayaKandidat('acara', 'A', 20)).rejects.toThrow(
      /tidak dapat diubah/i
    );
  });
});

describe('guard kandidat', () => {
  it('kandidat baru dari Sesepuh selalu berbiaya 0 (menunggu WO)', async () => {
    masukSebagai('sesepuh');
    const baru = await adapter.tambahKandidat('acara', {
      tanggal: '2027-09-01',
      biaya: 99,
      gedung: 3,
      cuaca: 3,
      tamu: 3,
    });
    expect(baru.biaya).toBe(0);
  });

  it('Sesepuh tidak dapat menimpa biaya lewat ubahKandidat', async () => {
    masukSebagai('wo');
    await adapter.simpanBiayaKandidat('acara', 'A', 42);

    masukSebagai('sesepuh');
    const hasil = await adapter.ubahKandidat('acara', 'A', { biaya: 1, tanggal: '2027-08-14' });
    expect(hasil.biaya).toBe(42);
  });

  it('WO tidak boleh menambah atau menghapus kandidat', async () => {
    masukSebagai('wo');
    await expect(
      adapter.tambahKandidat('acara', {
        tanggal: '2027-10-01',
        biaya: 30,
        gedung: 3,
        cuaca: 3,
        tamu: 3,
      })
    ).rejects.toThrow(/Sesepuh/i);

    await expect(adapter.hapusKandidat('acara', 'A')).rejects.toThrow(/Sesepuh/i);
  });

  it('Orang Tua tidak boleh mengubah identitas acara', async () => {
    masukSebagai('orangtua');
    await expect(adapter.simpanAcara('acara', { nama_acara: 'Diubah' })).rejects.toThrow(/Sesepuh/i);
  });
});

describe('nilai C1/C3/C4/C5 per DM', () => {
  it('tersimpan terpisah per DM dan tidak menimpa nilai kandidat bersama', async () => {
    masukSebagai('orangtua');
    await adapter.simpanNilaiDm('acara', 'orangtua', {
      A: { weton: 1, gedung: 1, cuaca: 1, tamu: 1 },
    });

    const nilaiOrtu = await adapter.getNilaiDm('acara', 'orangtua');
    expect(nilaiOrtu.A).toEqual({ weton: 1, gedung: 1, cuaca: 1, tamu: 1 });

    const kandidat = await adapter.getKandidat('acara');
    const a = kandidat.find((k) => k.kode === 'A');
    expect(a.gedung).not.toBe(1); // acuan bersama tidak ikut berubah
  });

  it('DM tanpa nilai tersimpan memakai acuan kandidat', async () => {
    const kandidat = await adapter.getKandidat('acara');
    masukSebagai('sesepuh');
    const nilai = await adapter.getNilaiDm('acara', 'sesepuh');
    const a = kandidat.find((k) => k.kode === 'A');
    expect(nilai.A.weton).toBe(a.skorWeton);
    expect(nilai.A.gedung).toBe(a.gedung);
  });

  it('menolak nilai di luar skala 1-5', async () => {
    masukSebagai('wo');
    await expect(
      adapter.simpanNilaiDm('acara', 'wo', { A: { weton: 0, gedung: 3, cuaca: 3, tamu: 3 } })
    ).rejects.toThrow(/1 sampai 5/i);
    await expect(
      adapter.simpanNilaiDm('acara', 'wo', { A: { weton: 3, gedung: 6, cuaca: 3, tamu: 3 } })
    ).rejects.toThrow(/1 sampai 5/i);
  });

  it('nilai terkunci setelah penilaian DM itu dikirim', async () => {
    masukSebagai('wo');
    await adapter.simpanNilaiDm('acara', 'wo', { A: { weton: 2, gedung: 2, cuaca: 2, tamu: 2 } });
    await adapter.kirimPenilaian('acara', 'wo');

    await expect(
      adapter.simpanNilaiDm('acara', 'wo', { A: { weton: 5, gedung: 5, cuaca: 5, tamu: 5 } })
    ).rejects.toThrow(/sudah dikirim/i);
  });
});

describe('akses Konsensus', () => {
  it('rincian Borda hanya untuk Sesepuh; DM lain mendapat ringkasan pemenang', async () => {
    // Siapkan konsensus penuh lebih dulu.
    masukSebagai('wo');
    for (const kode of ['A', 'B']) {
      await adapter.simpanBiayaKandidat('acara', kode, 40);
    }
    for (const peran of ['sesepuh', 'orangtua', 'wo']) {
      masukSebagai(peran);
      await adapter.kirimPenilaian('acara', peran);
    }

    masukSebagai('sesepuh');
    const penuh = await adapter.getHasilVoting('acara');
    expect(penuh.rincian.length).toBeGreaterThan(0);

    for (const peran of ['orangtua', 'wo']) {
      masukSebagai(peran);
      const ringkas = await adapter.getHasilVoting('acara');
      expect(ringkas.rincian).toEqual([]);
      expect(ringkas.pemenang).toBe(penuh.pemenang);
      expect(ringkas.ringkas).toBe(true);
    }
  });
});
