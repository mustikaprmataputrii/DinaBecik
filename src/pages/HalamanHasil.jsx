/**
 * ============================================================================
 *  Halaman: Konsensus & Hasil
 * ============================================================================
 *  Panduan bagian 6.3 + 8 + 10:
 *    - Voting terkunci sampai KETIGA DM mengirim penilaian (cekGerbangVoting)
 *    - Poin Borda = (n - ranking + 1) x bobot jabatan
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
import {
  BOBOT_JABATAN,
  DECISION_MAKERS,
  URUTAN_DM,
  STATUS_ACARA,
  METODE,
} from '../shared/constants.js';

/** Label pendek DM untuk header tabel. */
const LABEL_DM = { sesepuh: 'Sesepuh', orangtua: 'Orang Tua', wo: 'WO' };

/** Format tanggal Indonesia. */
function tanggalPanjang(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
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

  // Halaman Konsensus & perhitungan Weighted Borda khusus akun Sesepuh.
  if (!adalahSesepuh) {
    return <Navigate to="/dashboard" replace />;
  }

  const pemenang = hasil?.rincian?.find((r) => r.rankingFinal === 1) ?? null;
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
              Hasil Weighted Borda hanya dibuka setelah ketiga decision maker mengirim penilaian.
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
                      <span className="block text-xs text-netral-500">
                        Bobot suara <span className="angka font-semibold">{d.bobotSuara}</span>
                      </span>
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
  const maksPoin = Math.max(...hasil.rincian.map((r) => r.totalPoin));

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
              Total <span className="angka font-semibold">{pemenang?.totalPoin ?? 0}</span> poin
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
              const poin =
                key === 'sesepuh'
                  ? pemenang.poinSesepuh
                  : key === 'orangtua'
                    ? pemenang.poinOrtu
                    : pemenang.poinWo;
              const rank = pemenang.rankingPerDm?.[key];
              return (
                <div
                  key={key}
                  className="rounded-lg border border-emas-500/25 bg-tirai/35 px-3 py-2.5"
                >
                  <div className="text-[0.62rem] uppercase tracking-wide text-emas-300/70">
                    {dm?.nama}
                  </div>
                  <div className="angka mt-0.5 text-lg font-semibold text-emas-100">
                    {poin} <span className="text-xs font-normal text-krem-200/60">poin</span>
                  </div>
                  <div className="text-[0.66rem] text-krem-200/60">
                    ranking {rank} × bobot {BOBOT_JABATAN[key]}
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
          keterangan={`Perhitungan lengkap: n = ${jumlahKandidat} kandidat, poin = (n + 1 − ranking) × bobot jabatan`}
          aksi={<span className="chip-krem">{METODE.konsensus.split(' (')[0]}</span>}
        >
          Perhitungan Weighted Borda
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
            <p className="text-[0.62rem] uppercase tracking-wide text-netral-400">Total poin pemenang</p>
            <p className="angka text-sm font-semibold text-sogan-800">
              Kandidat {pemenang?.kode ?? '—'} = {pemenang?.totalPoin ?? 0} poin
            </p>
          </div>
        </div>

        <p className="petunjuk-geser" aria-hidden="true">
          <span>⇆</span> Geser tabel ke samping untuk melihat semua kolom
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] border-collapse text-sm">
            <caption className="sr-only">
              Perhitungan lengkap Weighted Borda: ranking tiap decision maker, poin mentah,
              poin setelah dikali bobot jabatan, total poin, dan rank final tiap kandidat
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
          keterangan="Total poin Borda tiap kandidat, dipecah menurut asal poin dari masing-masing decision maker"
          aksi={<span className="chip-krem">n = {jumlahKandidat}</span>}
        >
          Grafik Perbandingan Ranking
        </JudulKartu>
        <GrafikBorda rincian={hasil.rincian} maksPoin={maksPoin} />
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
        <span className="angka font-semibold text-sogan-800">{pemenang?.totalPoin} poin</span> dari
        maksimum{' '}
        <span className="angka font-semibold text-sogan-800">
          {jumlahKandidat * (BOBOT_JABATAN.sesepuh + BOBOT_JABATAN.orangtua + BOBOT_JABATAN.wo)}
        </span>
        . Poin maksimum terjadi bila satu kandidat menjadi ranking 1 di ketiga DM. Metode:{' '}
        {METODE.penilaianIndividual} untuk penilaian individual, lalu {METODE.konsensus} untuk
        konsensus. {METODE.dilarang} tidak dipakai.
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
