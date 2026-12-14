/**
 * ============================================================================
 *  Halaman: Konsensus & Hasil
 * ============================================================================
 *  Panduan bagian 6.3 + 8 + 10:
 *    - Voting terkunci sampai KETIGA DM mengirim penilaian (cekGerbangVoting)
 *    - Resmi: Borda Modul = (n - ranking + 1) x V, lalu Nilai Borda
 *    - Weighted Borda 3:2:1 hanya ditampilkan sebagai pembanding
 *    - Tertinggi menang; SERI dimenangkan ranking Sesepuh
 *    - Hasil final dihitung sekali lalu dibaca ketiga akun
 *
 *  Halaman ini menampilkan rincian poin per DM supaya hasilnya dapat
 *  diperiksa ulang, bukan hanya menampilkan pemenang.
 * ============================================================================
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Kartu, { JudulKartu, BlokTeks } from '../components/Kartu.jsx';
import BadgeStatus from '../components/BadgeStatus.jsx';
import BadgeWeton from '../components/BadgeWeton.jsx';
import GrafikBorda from '../components/GrafikBorda.jsx';
import {
  getAcara,
  getKandidat,
  getStatusSemuaDm,
  getHasilVoting,
} from '../data/index.js';
import { cekGerbangVoting } from '../shared/borda.js';
import { hitungBordaModul } from '../shared/bordaModul.js';
import {
  BOBOT_JABATAN,
  DECISION_MAKERS,
  URUTAN_DM,
  STATUS_ACARA,
  METODE,
} from '../shared/constants.js';

/** Label pendek DM untuk header tabel. */
const LABEL_DM = { sesepuh: 'Sesepuh', orangtua: 'Orang Tua', wo: 'WO' };

/** Angka 6 desimal seperti tampilan Excel acuan. */
const fmt6 = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toFixed(6));

/** Format tanggal Indonesia. */
function tanggalPanjang(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Format tanggal ringkas untuk tabel padat. */
function tanggalSingkat(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

const ACARA_DEFAULT = 'acara-demo-2027';

export default function HalamanHasil({ sesi }) {
  // /hasil menampilkan acara contoh; /hasil/:acaraId dipakai dari Riwayat
  // supaya tombol rincian konsensus membuka acara yang benar.
  const { acaraId: paramAcaraId } = useParams();
  const acaraId = paramAcaraId || ACARA_DEFAULT;
  const adalahSesepuh = sesi?.peran === 'sesepuh';

  const [acara, setAcara] = useState(null);
  const [kandidat, setKandidat] = useState([]);
  const [statusDm, setStatusDm] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    if (!adalahSesepuh) return;
    let batal = false;
    (async () => {
      const [a, k, s, h] = await Promise.all([
        getAcara(acaraId),
        getKandidat(acaraId),
        getStatusSemuaDm(acaraId),
        getHasilVoting(acaraId),
      ]);
      if (batal) return;
      setAcara(a);
      setKandidat(k);
      setStatusDm(s);
      setHasil(h);
      setMemuat(false);
    })();
    return () => {
      batal = true;
    };
  }, [acaraId, adalahSesepuh]);

  const gerbang = useMemo(() => cekGerbangVoting(statusDm ?? {}), [statusDm]);
  const petaKandidat = useMemo(
    () => Object.fromEntries(kandidat.map((k) => [k.kode, k])),
    [kandidat]
  );

  // Metode resmi: Borda gaya modul (bobot ranking x V). Weighted Borda 3:2:1
  // tetap dihitung sebagai pembanding angka lama.
  const modul = useMemo(() => {
    const rincian = hasil?.rincian ?? [];
    if (rincian.length === 0) return null;
    if (rincian.some((r) => !r.vPerDm)) return null;
    const vPerDm = { sesepuh: {}, orangtua: {}, wo: {} };
    const rankingPerDm = { sesepuh: {}, orangtua: {}, wo: {} };
    for (const baris of rincian) {
      for (const dm of URUTAN_DM) {
        vPerDm[dm][baris.kode] = baris.vPerDm[dm];
        rankingPerDm[dm][baris.kode] = baris.rankingPerDm?.[dm];
      }
    }
    return hitungBordaModul({ vPerDm, rankingPerDm });
  }, [hasil]);

  // Halaman Konsensus & perhitungan Borda khusus akun Sesepuh.
  if (!adalahSesepuh) {
    return <Navigate to="/dashboard" replace />;
  }

  const pemenangLama = hasil?.rincian?.find((r) => r.rankingFinal === 1) ?? null;
  const pemenang =
    modul?.rincian?.find((r) => r.rankingFinal === 1) ??
    (pemenangLama
      ? {
          ...pemenangLama,
          totalPoinBorda: pemenangLama.totalPoin,
          nilaiBorda: null,
          kontribusi: {
            sesepuh: pemenangLama.poinSesepuh,
            orangtua: pemenangLama.poinOrtu,
            wo: pemenangLama.poinWo,
          },
          bobotRank: null,
          vPerDm: pemenangLama.vPerDm ?? {},
        }
      : null);
  const jumlahKandidat = hasil?.jumlahKandidat ?? kandidat.length;

  if (memuat) {
    return <Kartu className="p-6 text-sm text-netral-500">Memuat hasil konsensus…</Kartu>;
  }

  /* ---------------- voting belum terbuka ---------------- */
  if (!gerbang.terbuka || !hasil) {
    const belum = DECISION_MAKERS.filter((d) => gerbang.belum.includes(d.key));
    return (
      <div className="space-y-6">
        <Kartu varian="emas" bingkai className="relative overflow-hidden p-5 sm:p-6">
          <div className="relative z-10">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-emas-300/75">
              Konsensus
            </p>
            <h1 className="mt-1.5 font-judul text-2xl font-semibold text-emas-100">
              Voting masih terkunci
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-krem-200/80">
              Hasil Borda Modul hanya dibuka setelah ketiga decision maker mengirim penilaian.
              Aturan ini mencegah hasil dihitung dari data yang belum lengkap.
            </p>
          </div>
        </Kartu>

        <Kartu varian="tebal" bingkai>
          <JudulKartu
            keterangan="Gerbang voting"
            aksi={
              <span className="chip-krem">
                <span className="angka font-semibold text-sogan-800">{gerbang.sudah}</span>
                <span className="text-netral-400">/</span>
                <span className="angka">{gerbang.total}</span>
                <span>terkirim</span>
              </span>
            }
          >
            Menunggu Penilaian
          </JudulKartu>
          <ul className="divide-y divide-sogan-200/70">
            {DECISION_MAKERS.map((d) => {
              const sudah = Boolean(statusDm?.[d.key]);
              return (
                <li key={d.key} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1 ${
                        sudah
                          ? 'bg-selesai-50 text-selesai ring-selesai-300'
                          : 'bg-netral-100 text-netral-400 ring-netral-300'
                      }`}
                    >
                      {sudah ? '✓' : '—'}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-sogan-800">
                        {d.nama}
                      </span>
                      <span className="block text-xs text-netral-500">{d.jabatan}</span>
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
                      sudah
                        ? 'bg-selesai-50 text-selesai ring-selesai-300'
                        : 'bg-netral-50 text-netral-500 ring-netral-300'
                    }`}
                  >
                    {sudah ? 'Sudah menilai' : 'Belum menilai'}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-sogan-200 px-5 py-3.5">
            <p className="rounded-md border border-sogan-200 bg-krem-100/70 px-3 py-2 text-sm text-netral-600">
              <span aria-hidden="true">🔒</span> Menunggu{' '}
              <span className="font-semibold text-sogan-800">
                {belum.map((d) => d.nama).join(', ') || '—'}
              </span>{' '}
              mengirim penilaian.
            </p>
          </div>
        </Kartu>

        <BlokTeks judul="Kenapa terkunci?" ikon="◈">
          Bila hasil dihitung saat data belum lengkap, pemenang bisa berubah setelah DM terakhir
          mengirim. Karena itu sistem menahan hasil sampai lengkap, lalu menghitungnya sekali dan
          menyimpannya agar ketiga akun membaca angka yang sama.
        </BlokTeks>
      </div>
    );
  }

  /* ---------------- voting terbuka ---------------- */
  const kandidatPemenang = pemenang ? petaKandidat[pemenang.kode] : null;
  // Grafik memakai Borda Modul. Untuk hasil lama yang belum punya V, tampilkan
  // Weighted Borda 3:2:1 agar halaman tetap informatif, dengan tabel resmi
  // menampilkan keterangan bahwa data lama perlu dihitung ulang.
  const rincianGrafik = modul
    ? modul.rincian.map((r) => ({
        kode: r.kode,
        poinSesepuh: r.kontribusi.sesepuh,
        poinOrtu: r.kontribusi.orangtua,
        poinWo: r.kontribusi.wo,
        totalPoin: r.totalPoinBorda,
        rankingFinal: r.rankingFinal,
      }))
    : (hasil?.rincian ?? []).map((r) => ({
        kode: r.kode,
        poinSesepuh: r.poinSesepuh,
        poinOrtu: r.poinOrtu,
        poinWo: r.poinWo,
        totalPoin: r.totalPoin,
        rankingFinal: r.rankingFinal,
      }));
  const maksPoin = Math.max(...rincianGrafik.map((r) => r.totalPoin), 1);

  // Hitung mundur ke tanggal terpilih (S12).
  const sisaHari = (() => {
    if (!kandidatPemenang?.tanggal) return null;
    const target = new Date(`${kandidatPemenang.tanggal}T00:00:00`);
    const hariIni = new Date();
    hariIni.setHours(0, 0, 0, 0);
    return Math.round((target.getTime() - hariIni.getTime()) / 86400000);
  })();

  return (
    <div className="space-y-6">
      {/* ================= HERO PEMENANG ================= */}
      <Kartu varian="emas" bingkai className="relative overflow-hidden p-5 sm:p-6">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-emas-300/75">
              Tanggal Terpilih
            </p>
            <h1 className="mt-1.5 font-judul text-2xl font-semibold text-emas-100">
              Kandidat {pemenang?.kode}
              {kandidatPemenang && (
                <>
                  {' — '}
                  <BadgeWeton
                    hari={kandidatPemenang.hari}
                    pasaran={kandidatPemenang.pasaran}
                    gelap
                  />
                </>
              )}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-krem-200/80">
              {kandidatPemenang ? tanggalPanjang(kandidatPemenang.tanggal) : '—'} ·{' '}
              {kandidatPemenang ? `biaya Rp ${kandidatPemenang.biaya} juta` : ''}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <BadgeStatus status={STATUS_ACARA.SELESAI} gelap ukuran="sm" />
            <span className="chip-emas">
              Poin Borda{' '}
              <span className="angka font-semibold">{fmt6(pemenang?.totalPoinBorda ?? 0)}</span>
            </span>
            <span className="chip-emas">
              Nilai Borda{' '}
              <span className="angka font-semibold">{fmt6(pemenang?.nilaiBorda ?? 0)}</span>
            </span>
            {sisaHari !== null && (
              <span className="chip-emas" title={`Menuju ${tanggalPanjang(kandidatPemenang?.tanggal)}`}>
                <span aria-hidden="true">⏳</span>
                {sisaHari > 0
                  ? `${sisaHari} hari lagi`
                  : sisaHari === 0
                    ? 'hari ini'
                    : `${Math.abs(sisaHari)} hari lalu`}
              </span>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="tanpa-cetak rounded-md border border-emas-500/60 px-2.5 py-1 text-xs font-medium text-emas-200 transition hover:bg-emas-500/15 hover:text-emas-100"
              title="Cetak atau simpan halaman ini sebagai PDF"
            >
              <span aria-hidden="true">⤓</span> Ekspor PDF
            </button>
          </div>
        </div>

        {/* Tiga poin penyusun kemenangan */}
        {pemenang && (
          <div className="relative z-10 mt-4 grid gap-2 sm:grid-cols-3">
            {URUTAN_DM.map((key) => {
              const dm = DECISION_MAKERS.find((d) => d.key === key);
              const poin = pemenang.kontribusi?.[key] ?? 0;
              const rank = pemenang.rankingPerDm?.[key];
              const v = pemenang.vPerDm?.[key];
              const bobotRank = pemenang.bobotRank?.[key];
              return (
                <div
                  key={key}
                  className="rounded-lg border border-emas-500/25 bg-tirai/35 px-3 py-2.5"
                >
                  <div className="text-[0.62rem] uppercase tracking-wide text-emas-300/70">
                    {dm?.nama}
                  </div>
                  <div className="angka mt-0.5 text-lg font-semibold text-emas-100">
                    {fmt6(poin)}{' '}
                    <span className="text-xs font-normal text-krem-200/60">poin</span>
                  </div>
                  <div className="text-[0.66rem] text-krem-200/60">
                    rank {rank} · bobot {bobotRank} × V {fmt6(v)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Kartu>

      {/* ================= TABEL BORDA (LENGKAP SEPERTI EXCEL) ================= */}
      <Kartu varian="tebal" bingkai>
        <JudulKartu
          keterangan={`Pembanding metode lama: n = ${jumlahKandidat} kandidat, poin = (n + 1 − ranking) × bobot jabatan`}
          aksi={<span className="chip-krem">Weighted Borda lama</span>}
        >
          Pembanding: Weighted Borda 3:2:1
        </JudulKartu>

        {/* Parameter perhitungan */}
        <div className="grid gap-3 border-b border-sogan-200 bg-sogan-50/60 px-5 py-3 sm:grid-cols-3">
          <div>
            <p className="text-[0.62rem] uppercase tracking-wide text-netral-400">Jumlah kandidat</p>
            <p className="angka text-sm font-semibold text-sogan-800">n = {jumlahKandidat}</p>
          </div>
          <div>
            <p className="text-[0.62rem] uppercase tracking-wide text-netral-400">Bobot jabatan</p>
            <p className="angka text-sm font-semibold text-sogan-800">
              {DECISION_MAKERS.map((d) => `${LABEL_DM[d.key]} ${BOBOT_JABATAN[d.key]}`).join(' : ')}
            </p>
          </div>
          <div>
            <p className="text-[0.62rem] uppercase tracking-wide text-netral-400">Total poin pemenang lama</p>
            <p className="angka text-sm font-semibold text-sogan-800">
              Kandidat {pemenangLama?.kode ?? '—'} = {pemenangLama?.totalPoin ?? 0} poin
            </p>
          </div>
        </div>

        <p className="petunjuk-geser" aria-hidden="true">
          <span>⇆</span> Geser tabel ke samping untuk melihat semua kolom
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] border-collapse text-sm">
            <caption className="sr-only">
              Perhitungan pembanding Weighted Borda 3:2:1: ranking tiap decision maker,
              poin mentah, poin setelah dikali bobot jabatan, total poin, dan rank final
            </caption>
            <thead>
              <tr className="border-b border-sogan-300 bg-sogan-50/80 text-left">
                <th
                  scope="col"
                  rowSpan={2}
                  className="px-3 py-2 text-xs font-semibold text-sogan-700"
                >
                  Kode
                </th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="px-3 py-2 text-xs font-semibold text-sogan-700"
                >
                  Tanggal
                </th>
                <th
                  scope="colgroup"
                  colSpan={3}
                  className="border-l border-sogan-200 px-3 py-2 text-center text-xs font-semibold text-sogan-700"
                >
                  Ranking per DM
                </th>
                <th
                  scope="colgroup"
                  colSpan={3}
                  className="border-l border-sogan-200 px-3 py-2 text-center text-xs font-semibold text-sogan-700"
                >
                  Poin (n + 1 − r)
                </th>
                <th
                  scope="colgroup"
                  colSpan={3}
                  className="border-l border-sogan-200 px-3 py-2 text-center text-xs font-semibold text-sogan-700"
                >
                  Poin × bobot jabatan
                </th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="border-l border-sogan-200 px-3 py-2 text-right text-xs font-semibold text-sogan-700"
                >
                  Total
                </th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="border-l border-sogan-200 px-3 py-2 text-center text-xs font-semibold text-sogan-700"
                >
                  Rank final
                </th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="border-l border-sogan-200 px-3 py-2 text-left text-xs font-semibold text-sogan-700"
                >
                  Catatan
                </th>
              </tr>
              <tr className="border-b border-sogan-300 bg-sogan-50/80 text-left">
                {[0, 1, 2].map((grup) =>
                  DECISION_MAKERS.map((d, i) => (
                    <th
                      key={`${grup}-${d.key}`}
                      scope="col"
                      className={`px-2 py-2 text-right text-[0.68rem] font-semibold text-sogan-700 ${
                        i === 0 ? 'border-l border-sogan-200' : ''
                      }`}
                      title={`${d.nama} — bobot jabatan ${d.bobotSuara}`}
                    >
                      {LABEL_DM[d.key]}
                      {grup === 0 ? (
                        <span className="ml-0.5 text-[0.6rem] font-normal text-netral-400">
                          ×{d.bobotSuara}
                        </span>
                      ) : null}
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {hasil.rincian.map((r) => {
                const k = petaKandidat[r.kode];
                const juara = r.rankingFinal === 1;
                const poinMentah = (key) => jumlahKandidat + 1 - (r.rankingPerDm?.[key] ?? 0);
                const bobot = (key) => BOBOT_JABATAN[key];
                return (
                  <tr
                    key={r.kode}
                    className={`border-b border-sogan-200/60 ${
                      juara ? 'bg-emas-500/12' : 'odd:bg-krem-50/50'
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <span className="font-semibold text-sogan-800">{r.kode}</span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-netral-600">
                      {k ? tanggalPanjang(k.tanggal) : '—'}
                    </td>

                    {/* Ranking per DM */}
                    {DECISION_MAKERS.map((d, i) => (
                      <td
                        key={`rank-${d.key}`}
                        className={`angka px-2 py-2.5 text-right text-xs ${
                          i === 0 ? 'border-l border-sogan-200' : ''
                        }`}
                      >
                        r{r.rankingPerDm?.[d.key]}
                      </td>
                    ))}

                    {/* Poin mentah = n + 1 - ranking */}
                    {DECISION_MAKERS.map((d, i) => (
                      <td
                        key={`mentah-${d.key}`}
                        className={`angka px-2 py-2.5 text-right text-xs text-netral-600 ${
                          i === 0 ? 'border-l border-sogan-200' : ''
                        }`}
                      >
                        {poinMentah(d.key)}
                      </td>
                    ))}

                    {/* Poin setelah dikali bobot jabatan */}
                    {DECISION_MAKERS.map((d, i) => {
                      const nilai = r[d.key === 'sesepuh' ? 'poinSesepuh' : d.key === 'orangtua' ? 'poinOrtu' : 'poinWo'];
                      return (
                        <td
                          key={`bobot-${d.key}`}
                          className={`angka px-2 py-2.5 text-right text-xs font-semibold text-sogan-800 ${
                            i === 0 ? 'border-l border-sogan-200' : ''
                          }`}
                        >
                          {nilai}
                          <span className="ml-1 text-[0.58rem] font-normal text-netral-400">
                            ({poinMentah(d.key)}×{bobot(d.key)})
                          </span>
                        </td>
                      );
                    })}

                    <td className="angka border-l border-sogan-200 px-3 py-2.5 text-right font-semibold text-sogan-900">
                      {r.totalPoin}
                    </td>
                    <td className="border-l border-sogan-200 px-3 py-2.5 text-center">
                      <span
                        className={`angka inline-flex h-6 w-6 items-center justify-center rounded-full text-[0.66rem] font-bold shadow-sm ring-1 ${
                          juara
                            ? 'bg-gradient-to-b from-emas-300 to-emas-500 text-sogan-900 ring-emas-600'
                            : 'bg-netral-100 text-netral-600 ring-netral-300'
                        }`}
                      >
                        {r.rankingFinal}
                      </span>
                    </td>
                    <td className="border-l border-sogan-200 px-3 py-2.5 text-xs">
                      {r.seri ? (
                        <span className="rounded bg-emas-100 px-1.5 py-0.5 text-[0.6rem] font-bold uppercase text-emas-800 ring-1 ring-emas-300">
                          Seri: ranking Sesepuh
                        </span>
                      ) : (
                        <span className="text-netral-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t border-sogan-200 px-5 py-3">
          <p className="text-xs leading-relaxed text-netral-500">
            <span className="font-semibold text-sogan-700">r</span> = ranking kandidat pada DM
            tersebut. Poin mentah ={' '}
            <span className="angka">n + 1 − r</span> dengan{' '}
            <span className="angka">n = {jumlahKandidat}</span>. Poin berbobot = poin mentah × bobot
            jabatan (Sesepuh {BOBOT_JABATAN.sesepuh}, Orang Tua {BOBOT_JABATAN.orangtua}, WO{' '}
            {BOBOT_JABATAN.wo}). Total = jumlah ketiga poin berbobot; nilai tertinggi menjadi rank 1.
            Jika total seri, dimenangkan kandidat dengan ranking Sesepuh lebih tinggi (
            {METODE.penentuSeri}).
            {hasil.seriTeratasi && (
              <span className="ml-1 font-medium text-emas-700">
                Terdapat seri pada perhitungan ini dan telah diatasi sesuai aturan.
              </span>
            )}
          </p>
        </div>
      </Kartu>

      {/* ================= TABEL BORDA GAYA MODUL ================= */}
      <Kartu varian="tebal" bingkai>
        <JudulKartu
          keterangan="Metode resmi: bobot ranking × V (S/ΣS), lalu dinormalisasi menjadi Nilai Borda"
          aksi={<span className="chip-emas">Resmi</span>}
        >
          Perhitungan Resmi: Borda Gaya Modul
        </JudulKartu>

        {!modul ? (
          <div className="px-5 py-4">
            <p className="text-sm leading-relaxed text-netral-600">
              Nilai <span className="angka font-semibold">V = S / ΣS</span> per DM belum tersimpan
              pada hasil ini, sehingga tabel Borda gaya modul belum dapat dihitung. Hasil ini dibuat
              sebelum fitur ini ada — hitung ulang konsensus (kirim ulang penilaian ketiga DM) agar V
              ikut tersimpan.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 border-b border-sogan-200 bg-sogan-50/60 px-5 py-3 sm:grid-cols-3">
              <div>
                <p className="text-[0.62rem] uppercase tracking-wide text-netral-400">
                  Jumlah kandidat
                </p>
                <p className="angka text-sm font-semibold text-sogan-800">n = {modul.jumlahKandidat}</p>
              </div>
              <div>
                <p className="text-[0.62rem] uppercase tracking-wide text-netral-400">
                  Total poin Borda (Σ)
                </p>
                <p className="angka text-sm font-semibold text-sogan-800">
                  {fmt6(modul.totalPoinBorda)}
                </p>
              </div>
              <div>
                <p className="text-[0.62rem] uppercase tracking-wide text-netral-400">
                  Bobot jabatan
                </p>
                <p className="angka text-sm font-semibold text-sogan-800">
                  tidak dipakai (default modul)
                </p>
              </div>
            </div>

            <div className="border-b border-sogan-200 px-5 py-2.5">
              <p className="max-w-3xl text-xs leading-relaxed text-netral-600">
                Skor yang dikali bobot ranking adalah{' '}
                <span className="angka">V = S / ΣS</span> milik DM tersebut, bukan S mentah, karena
                bobot kriteria tiap DM berbeda sehingga S antar DM tidak sebanding. Metode resmi
                memakai default modul: tanpa bobot jabatan 3 : 2 : 1.
              </p>
            </div>

            <p className="petunjuk-geser" aria-hidden="true">
              <span>⇆</span> Geser tabel ke samping untuk melihat semua kolom
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[60rem] border-collapse text-xs">
                <caption className="sr-only">
                  Perhitungan Borda gaya modul: ranking, V tiap decision maker, bobot ranking,
                  kontribusi tiap DM, total poin Borda, Nilai Borda, dan rank final
                </caption>
                <thead>
                  <tr className="border-b border-sogan-300 bg-sogan-50/80 text-left">
                    <th scope="col" rowSpan={2} className="px-2 py-2 text-xs font-semibold text-sogan-700">
                      Kode
                    </th>
                    <th scope="col" rowSpan={2} className="px-2 py-2 text-xs font-semibold text-sogan-700">
                      Tanggal
                    </th>
                    <th scope="colgroup" colSpan={3} className="border-l border-sogan-200 px-2 py-2 text-center text-xs font-semibold text-sogan-700">
                      Ranking per DM
                    </th>
                    <th scope="colgroup" colSpan={3} className="border-l border-sogan-200 px-2 py-2 text-center text-xs font-semibold text-sogan-700">
                      V = S / ΣS
                    </th>
                    <th scope="colgroup" colSpan={3} className="border-l border-sogan-200 px-2 py-2 text-center text-xs font-semibold text-sogan-700">
                      Bobot rank
                    </th>
                    <th scope="colgroup" colSpan={3} className="border-l border-sogan-200 px-2 py-2 text-center text-xs font-semibold text-sogan-700">
                      Bobot rank × V
                    </th>
                    <th scope="col" rowSpan={2} className="border-l border-sogan-200 px-2 py-2 text-right text-xs font-semibold text-sogan-700">
                      Total
                    </th>
                    <th scope="col" rowSpan={2} className="border-l border-sogan-200 px-2 py-2 text-right text-xs font-semibold text-sogan-700">
                      Nilai Borda
                    </th>
                    <th scope="col" rowSpan={2} className="border-l border-sogan-200 px-2 py-2 text-center text-xs font-semibold text-sogan-700">
                      Rank final
                    </th>
                  </tr>
                  <tr className="border-b border-sogan-300 bg-sogan-50/80 text-left">
                    {[0, 1, 2, 3].map((grup) =>
                      DECISION_MAKERS.map((d, i) => (
                        <th
                          key={`modul-${grup}-${d.key}`}
                          scope="col"
                          className={`whitespace-nowrap px-0.5 py-2 text-right text-[0.66rem] font-semibold text-sogan-700 ${
                            i === 0 ? 'border-l border-sogan-200' : ''
                          }`}
                        >
                          {LABEL_DM[d.key]}
                        </th>
                      ))
                    )}
                  </tr>
                </thead>
                <tbody>
                  {modul.rincian.map((r) => {
                    const k = petaKandidat[r.kode];
                    const juara = r.rankingFinal === 1;
                    return (
                      <tr
                        key={`modul-${r.kode}`}
                        className={`border-b border-sogan-200/60 ${
                          juara ? 'bg-emas-500/12' : 'odd:bg-krem-50/50'
                        }`}
                      >
                        <td className="px-2 py-2.5">
                          <span className="font-semibold text-sogan-800">{r.kode}</span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2.5 text-xs text-netral-600">
                          {k ? tanggalSingkat(k.tanggal) : '—'}
                        </td>

                        {DECISION_MAKERS.map((d, i) => (
                          <td key={`m-rank-${d.key}`} className={`angka px-1 py-2.5 text-right text-xs ${i === 0 ? 'border-l border-sogan-200' : ''}`}>
                            r{r.rankingPerDm[d.key]}
                          </td>
                        ))}
                        {DECISION_MAKERS.map((d, i) => (
                          <td key={`m-v-${d.key}`} className={`angka px-1 py-2.5 text-right text-xs text-netral-600 ${i === 0 ? 'border-l border-sogan-200' : ''}`}>
                            {fmt6(r.vPerDm[d.key])}
                          </td>
                        ))}
                        {DECISION_MAKERS.map((d, i) => (
                          <td key={`m-br-${d.key}`} className={`angka px-1 py-2.5 text-right text-xs ${i === 0 ? 'border-l border-sogan-200' : ''}`}>
                            {r.bobotRank[d.key]}
                          </td>
                        ))}
                        {DECISION_MAKERS.map((d, i) => (
                          <td key={`m-k-${d.key}`} className={`angka px-1 py-2.5 text-right text-xs font-semibold text-sogan-800 ${i === 0 ? 'border-l border-sogan-200' : ''}`}>
                            {fmt6(r.kontribusi[d.key])}
                          </td>
                        ))}

                        <td className="angka border-l border-sogan-200 px-2 py-2.5 text-right font-semibold text-sogan-900">
                          {fmt6(r.totalPoinBorda)}
                        </td>
                        <td className="angka border-l border-sogan-200 px-2 py-2.5 text-right font-semibold text-sogan-800">
                          {fmt6(r.nilaiBorda)}
                        </td>
                        <td className="border-l border-sogan-200 px-2 py-2.5 text-center">
                          <span
                            className={`angka inline-flex h-6 w-6 items-center justify-center rounded-full text-[0.66rem] font-bold shadow-sm ring-1 ${
                              juara
                                ? 'bg-gradient-to-b from-emas-300 to-emas-500 text-sogan-900 ring-emas-600'
                                : 'bg-netral-100 text-netral-600 ring-netral-300'
                            }`}
                          >
                            {r.rankingFinal}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-sogan-300 bg-sogan-50/80 font-semibold text-sogan-800">
                    <td className="px-2 py-2.5 text-xs" colSpan={14}>
                      Total
                    </td>
                    <td className="angka px-2 py-2.5 text-right text-xs">
                      {fmt6(modul.totalPoinBorda)}
                    </td>
                    <td className="angka px-2 py-2.5 text-right text-xs">
                      {fmt6(modul.rincian.reduce((j, r) => j + r.nilaiBorda, 0))}
                    </td>
                    <td className="px-2 py-2.5 text-center text-xs text-netral-400">—</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="border-t border-sogan-200 px-5 py-3">
              <p className="text-xs leading-relaxed text-netral-500">
                <span className="font-semibold text-sogan-700">Bobot rank</span> = n + 1 − ranking
                (rank 1 mendapat bobot terbesar).{' '}
                <span className="font-semibold text-sogan-700">V</span> = S dibagi total S milik DM
                tersebut. Total poin Borda = jumlah (bobot rank × V) dari ketiga DM.{' '}
                <span className="font-semibold text-sogan-700">Nilai Borda</span> = total poin Borda
                dibagi jumlah seluruh total, sehingga totalnya 1,000000. Pemenang adalah Nilai Borda
                tertinggi; jika seri, ranking Sesepuh lebih tinggi menang ({METODE.penentuSeri}).
                Metode resmi memakai default modul: tanpa bobot jabatan 3 : 2 : 1.
              </p>
            </div>
          </>
        )}
      </Kartu>

      {/* ================= PERBANDINGAN RANKING PER DM ================= */}
      <Kartu varian="tebal">
        <JudulKartu keterangan="Memperlihatkan mengapa konsensus bisa berbeda dari pilihan pribadi">
          Perbandingan Ranking Tiap DM
        </JudulKartu>
        <p className="petunjuk-geser" aria-hidden="true">
          <span>⇆</span> Geser tabel ke samping untuk melihat semua kolom
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-sm">
            <caption className="sr-only">Ranking tiap kandidat menurut masing-masing DM</caption>
            <thead>
              <tr className="border-b border-sogan-300 bg-sogan-50/80 text-left">
                <th scope="col" className="px-3 py-2.5 text-xs font-semibold text-sogan-700">
                  Kandidat
                </th>
                {DECISION_MAKERS.map((d) => (
                  <th
                    key={d.key}
                    scope="col"
                    className="px-3 py-2.5 text-center text-xs font-semibold text-sogan-700"
                  >
                    {d.nama.split(' ')[0]}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2.5 text-center text-xs font-semibold text-sogan-700">
                  Final
                </th>
              </tr>
            </thead>
            <tbody>
              {hasil.rincian.map((r) => (
                <tr key={r.kode} className="border-b border-sogan-200/60 odd:bg-krem-50/50">
                  <td className="px-3 py-2 font-medium text-sogan-800">Kandidat {r.kode}</td>
                  {URUTAN_DM.map((key) => (
                    <td key={key} className="angka px-3 py-2 text-center text-xs text-netral-600">
                      {r.rankingPerDm?.[key]}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-center">
                    <span
                      className={`angka inline-flex h-6 w-6 items-center justify-center rounded-full text-[0.66rem] font-bold ring-1 ${
                        r.rankingFinal === 1
                          ? 'bg-gradient-to-b from-emas-300 to-emas-500 text-sogan-900 ring-emas-600'
                          : 'bg-netral-100 text-netral-600 ring-netral-300'
                      }`}
                    >
                      {r.rankingFinal}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Kartu>

      {/* ================= GRAFIK PERBANDINGAN (S8) ================= */}
      <Kartu varian="tebal" bingkai>
        <JudulKartu
          keterangan="Total poin Borda resmi tiap kandidat, dipecah menurut kontribusi masing-masing decision maker"
          aksi={<span className="chip-krem">n = {jumlahKandidat}</span>}
        >
          Grafik Perbandingan Borda Modul
        </JudulKartu>
        <GrafikBorda rincian={rincianGrafik} maksPoin={maksPoin} />
      </Kartu>

      {/* ================= CATATAN KOMENTAR (dipindah ke Riwayat) ================= */}
      <BlokTeks judul="Komentar Decision Maker" ikon="💬" className="tanpa-cetak">
        Ruang komentar dan catatan diskusi dari ketiga decision maker untuk masing-masing keputusan
        kini tersedia di halaman{' '}
        <Link
          to="/riwayat"
          className="font-semibold text-emas-700 underline decoration-emas-400/60 hover:text-emas-800"
        >
          Riwayat Keputusan →
        </Link>
        .
      </BlokTeks>

      {/* ================= JEJAK PERHITUNGAN ================= */}
      <BlokTeks judul="Cara membaca hasil" ikon="◈">
        Kandidat {pemenang?.kode} menang dengan{' '}
        <span className="angka font-semibold text-sogan-800">
          total poin Borda {fmt6(pemenang?.totalPoinBorda)}
        </span>{' '}
        dan Nilai Borda{' '}
        <span className="angka font-semibold text-sogan-800">{fmt6(pemenang?.nilaiBorda)}</span>.
        Metode resmi: {METODE.penilaianIndividual} untuk penilaian individual, lalu{' '}
        {METODE.konsensus} untuk konsensus. Tabel Weighted Borda 3:2:1 hanya ditampilkan sebagai
        pembanding metode lama. {METODE.dilarang} tidak dipakai.
      </BlokTeks>

      <BlokTeks judul="Status acara" ikon="◈">
        {acara?.nama_acara} · status{' '}
        <span className="font-semibold text-sogan-800">{acara?.status}</span>. Hasil final dihitung
        sekali dan dibaca ketiga akun dari sumber yang sama, sehingga angkanya identik di semua
        perangkat.
      </BlokTeks>
    </div>
  );
}
