import assert from 'node:assert/strict';
import test from 'node:test';
import { exportJWK, exportPKCS8, generateKeyPair, SignJWT } from 'jose';
import worker from '../src/index.js';
import { ACARA_CONTOH, KANDIDAT_TABEL_71 } from '../../src/fixtures/dataAcuan.js';
import { BOBOT_AWAL } from '../../src/shared/constants.js';

test('OPTIONS mengembalikan preflight CORS tanpa kredensial backend', async () => {
  const response = await worker.fetch(new Request('https://api.example.workers.dev/api/submit', { method: 'OPTIONS' }), {});
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Methods'), 'GET, POST, OPTIONS');
});

test('endpoint menolak method selain POST', async () => {
  const response = await worker.fetch(new Request('https://api.example.workers.dev/api/submit'), {});
  assert.equal(response.status, 405);
});

test('health endpoint mengonfirmasi Worker aktif tanpa membuka secret', async () => {
  const response = await worker.fetch(new Request('https://api.example.workers.dev/health'), {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok', service: 'dina-becik-api' });
});

test('submit menolak request tanpa Firebase ID token', async () => {
  const response = await worker.fetch(new Request('https://api.example.workers.dev/api/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ acaraId: 'acara-demo-2027' }),
  }), { FIREBASE_PROJECT_ID: 'dinabecik-e6096' });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error, 'Silakan login terlebih dahulu.');
});

test('T1/T4/T7/T8: auth, gerbang tiga DM, hasil bersama, dan penilaian terkunci', async () => {
  const projectId = 'dinabecik-e6096';
  const acaraId = 'worker-integration-test';
  const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
  const jwk = await exportJWK(publicKey);
  jwk.kid = 'worker-test-key';
  jwk.alg = 'RS256';
  jwk.use = 'sig';
  const servicePrivateKey = await exportPKCS8(privateKey);
  const originalFetch = globalThis.fetch;
  const documents = new Map();

  const resource = (path) => `projects/${projectId}/databases/(default)/documents/${path}`;
  const toFirestoreValue = (value) => {
    if (value === null) return { nullValue: null };
    if (typeof value === 'string') return { stringValue: value };
    if (typeof value === 'boolean') return { booleanValue: value };
    if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
    if (Array.isArray(value)) return { arrayValue: { values: value.map(toFirestoreValue) } };
    return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, child]) => [key, toFirestoreValue(child)])) } };
  };
  const fromFirestoreValue = (value) => {
    if ('nullValue' in value) return null;
    if ('stringValue' in value) return value.stringValue;
    if ('booleanValue' in value) return value.booleanValue;
    if ('integerValue' in value) return Number(value.integerValue);
    if ('doubleValue' in value) return value.doubleValue;
    if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(fromFirestoreValue);
    if ('mapValue' in value) return Object.fromEntries(Object.entries(value.mapValue.fields ?? {}).map(([key, child]) => [key, fromFirestoreValue(child)]));
    return value.timestampValue ?? null;
  };
  const fromFields = (fields) => Object.fromEntries(Object.entries(fields ?? {}).map(([key, value]) => [key, fromFirestoreValue(value)]));
  const jsonResponse = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

  for (const dm of ['sesepuh', 'orangtua', 'wo']) {
    documents.set(resource(`users/uid-${dm}`), { nama: dm, peran: dm });
    documents.set(resource(`acara/${acaraId}/bobot/uid-${dm}`), { user_id: `uid-${dm}`, bobot: BOBOT_AWAL[dm] });
  }
  documents.set(resource(`acara/${acaraId}`), { ...ACARA_CONTOH, id: acaraId, status: 'Draft' });
  for (const candidate of KANDIDAT_TABEL_71) {
    documents.set(resource(`acara/${acaraId}/kandidat/${candidate.kode}`), {
      kode: candidate.kode,
      tanggal: candidate.tanggal,
      hari: candidate.hari,
      pasaran: candidate.pasaran,
      neptu_weton_h: candidate.neptuWetonH,
      skor_weton: candidate.skorWeton,
      biaya: candidate.biaya,
      skor_gedung: candidate.gedung,
      skor_cuaca: candidate.cuaca,
      skor_tamu: candidate.tamu,
    });
  }

  const firestorePaths = [];

  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input);
    if (url.hostname === 'www.googleapis.com') return jsonResponse({ keys: [jwk] });
    if (url.hostname === 'oauth2.googleapis.com') return jsonResponse({ access_token: 'worker-test-token', expires_in: 3600 });
    if (url.hostname !== 'firestore.googleapis.com') throw new Error(`Unexpected test URL: ${url}`);
    const body = init.body ? JSON.parse(init.body) : {};
    firestorePaths.push(url.pathname);

    // Firestore REST memakai endpoint action bertitik dua yang menempel pada
    // `documents` (bukan sub-path). Tolak bentuk salah secara eksplisit agar
    // regresi tidak lolos diam-diam.
    if (url.pathname.includes('/documents/documents')) {
      throw new Error(`Endpoint Firestore salah (segmen documents ganda): ${url.pathname}`);
    }
    if (/\/documents\/(beginTransaction|batchGet|commit|rollback)$/.test(url.pathname)) {
      throw new Error(`Endpoint Firestore salah (harus titik dua, bukan slash): ${url.pathname}`);
    }

    if (url.pathname.endsWith('/documents:beginTransaction')) return jsonResponse({ transaction: 'transaction-test' });
    if (url.pathname.endsWith('/documents:rollback')) return jsonResponse({});
    if (url.pathname.endsWith('/documents:batchGet')) {
      return jsonResponse(body.documents.map((name) => documents.has(name)
        ? { found: { name, fields: Object.fromEntries(Object.entries(documents.get(name)).map(([key, value]) => [key, toFirestoreValue(value)])) } }
        : { missing: name }));
    }
    if (url.pathname.endsWith(':runQuery')) {
      const parent = url.pathname.split('/documents/')[1].replace(/:runQuery$/, '');
      const collectionId = body.structuredQuery.from[0].collectionId;
      const prefix = `${resource(`${parent}/${collectionId}`)}/`;
      return jsonResponse([...documents.entries()]
        .filter(([name]) => name.startsWith(prefix))
        .map(([name, data]) => ({ document: { name, fields: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, toFirestoreValue(value)])) } })));
    }
    if (url.pathname.endsWith('/documents:commit')) {
      for (const write of body.writes) {
        const name = write.update.name;
        const exists = documents.has(name);
        if (write.currentDocument?.exists === false && exists) return jsonResponse({ error: { status: 'ABORTED' } }, 409);
        const incoming = fromFields(write.update.fields);
        let data = incoming;
        if (write.updateMask?.fieldPaths) {
          data = { ...(documents.get(name) ?? {}) };
          for (const field of write.updateMask.fieldPaths) data[field] = incoming[field];
        }
        documents.set(name, data);
      }
      return jsonResponse({ commitTime: new Date().toISOString() });
    }
    throw new Error(`Unexpected Firestore request: ${url.pathname}`);
  };

  async function token(uid, audience = projectId) {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({ user_id: uid, firebase: { sign_in_provider: 'password' } })
      .setProtectedHeader({ alg: 'RS256', kid: jwk.kid })
      .setIssuer(`https://securetoken.google.com/${projectId}`)
      .setAudience(audience)
      .setSubject(uid)
      .setIssuedAt(now)
      .setExpirationTime(now + 3600)
      .sign(privateKey);
  }

  async function post(path, uid, audience = projectId) {
    const idToken = await token(uid, audience);
    return worker.fetch(new Request(`https://api.example.workers.dev/api/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ acaraId }),
    }), {
      FIREBASE_PROJECT_ID: projectId,
      FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'worker-test@dinabecik-e6096.iam.gserviceaccount.com', private_key: servicePrivateKey }),
    });
  }

  try {
    const wrongAudience = await post('start', 'uid-sesepuh', 'wrong-project');
    assert.equal(wrongAudience.status, 401, 'T1: token untuk project lain ditolak');

    const notSesepuh = await post('start', 'uid-wo');
    assert.equal(notSesepuh.status, 403, 'peran selain Sesepuh tidak dapat memulai');

    // C2 belum lengkap: WO belum mengisi biaya kandidat A.
    const kandidatA = documents.get(resource(`acara/${acaraId}/kandidat/A`));
    kandidatA.biaya = 0;
    const startTanpaBiaya = await post('start', 'uid-sesepuh');
    assert.equal(startTanpaBiaya.status, 409, 'C2 kosong harus menolak mulai penilaian');
    assert.match(await startTanpaBiaya.text(), /biaya C2/i);
    kandidatA.biaya = KANDIDAT_TABEL_71.find((k) => k.kode === 'A').biaya;

    const start = await post('start', 'uid-sesepuh');
    assert.equal(start.status, 200, await start.text());
    assert.equal(documents.get(resource(`acara/${acaraId}`)).status, 'Penilaian');

    // Revisi dosen: nilai C1/C3/C4/C5 terpisah per DM. WO menurunkan nilai
    // kandidat D (peringkat terakhir) di mata WO saja; angka bersama kandidat
    // dan peringkat kandidat lain tidak boleh berubah.
    documents.set(resource(`acara/${acaraId}/nilai_dm/uid-wo`), {
      user_id: 'uid-wo',
      nilai: Object.fromEntries(KANDIDAT_TABEL_71.map((k) => [k.kode, {
        weton: k.kode === 'D' ? 1 : k.skorWeton,
        gedung: k.kode === 'D' ? 1 : k.gedung,
        cuaca: k.kode === 'D' ? 1 : k.cuaca,
        tamu: k.kode === 'D' ? 1 : k.tamu,
      }])),
    });

    const sesepuh = await post('submit', 'uid-sesepuh');
    assert.equal(sesepuh.status, 200);
    const orangtua = await post('submit', 'uid-orangtua');
    assert.equal(orangtua.status, 200);
    assert.equal(documents.get(resource(`acara/${acaraId}`)).status, 'Penilaian', 'T4: voting tetap terkunci setelah dua kiriman');
    assert.equal([...documents.keys()].filter((name) => name.includes(`/acara/${acaraId}/voting_hasil/`)).length, 0);

    const wo = await post('submit', 'uid-wo');
    assert.equal(wo.status, 200);
    assert.equal(documents.get(resource(`acara/${acaraId}`)).status, 'Selesai');

    // Penilaian WO memakai nilai miliknya: S kandidat D lebih rendah daripada
    // hitungan Orang Tua yang memakai acuan, sementara nilai kandidat bersama
    // tetap seperti data acuan.
    const hasilOrtu = documents.get(resource(`acara/${acaraId}/penilaian/uid-orangtua`)).hasil;
    const hasilWo = documents.get(resource(`acara/${acaraId}/penilaian/uid-wo`)).hasil;
    const sD = (rows) => rows.find((row) => row.kode === 'D').s;
    assert.ok(sD(hasilWo) < sD(hasilOrtu), 'nilai C1/C3/C4/C5 per DM harus dipakai saat menghitung WP');
    const kandidatD = documents.get(resource(`acara/${acaraId}/kandidat/D`));
    assert.equal(kandidatD.skor_gedung, KANDIDAT_TABEL_71.find((k) => k.kode === 'D').gedung,
      'nilai bersama kandidat tidak boleh tertimpa nilai per DM');

    // Ringkasan non-Borda untuk semua DM.
    const acaraSelesai = documents.get(resource(`acara/${acaraId}`));
    assert.equal(acaraSelesai.pemenang_kode, 'E', 'pemenang_kode harus ditulis saat finalisasi');
    const results = [...documents.entries()]
      .filter(([name]) => name.startsWith(`${resource(`acara/${acaraId}/voting_hasil`)}/`))
      .map(([name, data]) => ({ id: name.split('/').at(-1), ...data }))
      .sort((a, b) => a.ranking_final - b.ranking_final);
    assert.equal(results.length, KANDIDAT_TABEL_71.length);
    assert.equal(results[0].id, 'E', 'T7: hasil final memakai Borda Modul yang sama untuk semua pembaca');
    assert.equal(results[0].total_poin, 35, 'Weighted Borda lama tetap disimpan sebagai pembanding');
    const juaraModul = results.find((row) => row.ranking_borda === 1);
    assert.equal(juaraModul.id, acaraSelesai.pemenang_kode, 'pemenang_kode harus berasal dari Borda Modul');
    assert.ok(juaraModul.total_poin_borda > 0);
    assert.ok(juaraModul.nilai_borda > 0);
    assert.equal(
      results.reduce((jumlah, row) => jumlah + row.nilai_borda, 0).toFixed(6),
      '1.000000',
      'Nilai Borda seluruh kandidat harus berjumlah 1'
    );

    const resend = await post('submit', 'uid-sesepuh');
    assert.equal(resend.status, 409, 'T8: kiriman yang sudah terkunci ditolak');

    // ------------------------------------------------------------------
    // Regresi endpoint transaksi Firestore.
    //
    // REST API v1 memakai endpoint *action* yang menempel langsung pada kata
    // `documents`: .../databases/(default)/documents:commit
    //
    // Dua bug yang pernah lolos ke branch ini:
    //   1) .../documents/commit            (slash, bukan titik dua)
    //   2) .../documents/documents:commit  (segmen `documents` ganda, karena
    //      firestoreBase() sudah berakhir dengan `/documents`)
    //
    // Keduanya membuat SELURUH transaksi Worker gagal pada Firestore nyata,
    // sementara test tetap hijau karena mock menerima bentuk yang sama.
    // ------------------------------------------------------------------
    const PREFIX = `/v1/projects/${projectId}/databases/(default)/documents`;

    // Keempat action wajib muncul dan pathname-nya harus PERSIS.
    // `rollback` ikut terpanggil karena test ini sengaja memicu 403
    // (peran selain Sesepuh mencoba `start`) sehingga transaksi dibatalkan.
    for (const action of ['beginTransaction', 'batchGet', 'commit', 'rollback']) {
      const diharapkan = `${PREFIX}:${action}`;
      assert.ok(
        firestorePaths.includes(diharapkan),
        `harus memanggil ${diharapkan}; path tercatat: ${JSON.stringify(firestorePaths)}`
      );
    }

    // Tidak boleh ada satu pun path yang menyimpang dari bentuk baku.
    for (const path of firestorePaths) {
      if (path.startsWith(PREFIX) && /[:/](beginTransaction|batchGet|commit|rollback)$/.test(path)) {
        const action = path.slice(path.lastIndexOf(path.includes(':') ? ':' : '/') + 1);
        assert.equal(
          path,
          `${PREFIX}:${action}`,
          `path action harus persis ${PREFIX}:${action}, bukan ${path}`
        );
      }
      assert.ok(
        !path.includes('/documents/documents'),
        `tidak boleh ada segmen documents ganda: ${path}`
      );
      assert.ok(
        !/\/documents\/(beginTransaction|batchGet|commit|rollback)$/.test(path),
        `endpoint action tidak boleh berbentuk slash: ${path}`
      );
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
