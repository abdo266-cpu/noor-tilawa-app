'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');

function loadUpdater(updateSigning) {
  const store = new Map();
  const sandbox = {
    console, URL, TextEncoder, TextDecoder, Uint8Array, TextDecoderStream: undefined,
    atob: (b64) => Buffer.from(b64, 'base64').toString('binary'),
    btoa: (bin) => Buffer.from(bin, 'binary').toString('base64'),
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    navigator: { onLine: true },
    setTimeout, clearTimeout,
    fetch: async () => { throw new Error('offline'); },
    addEventListener() {}
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'www/js/vendor/nacl-fast.min.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'www/js/core/config.js'), 'utf8'), ctx);
  sandbox.Noor.Bus = { emit() {} };
  sandbox.Noor.Errors = { log() {}, removeWhere() {} };
  sandbox.Noor.Storage = {};
  if (updateSigning) {
    sandbox.Noor.Config = Object.assign({}, sandbox.Noor.Config, { updateSigning });
  }
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'www/js/core/updater.js'), 'utf8'), ctx);
  return sandbox;
}

const goodBase = 'https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/www/';
const goodApk = 'https://github.com/abdo266-cpu/noor-tilawa-app/releases/download/4.2.1/noor-tilawa-4.2.1.apk';
const sha64 = 'a'.repeat(64);

test('isAllowedUrl only accepts HTTPS URLs inside the owner repository', () => {
  const U = loadUpdater().Noor.Updater;
  assert.equal(U.isAllowedUrl(goodBase), true);
  assert.equal(U.isAllowedUrl('https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/update-manifest.json'), true);
  assert.equal(U.isAllowedUrl(goodApk), true);
  assert.equal(U.isAllowedUrl('http://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/update-manifest.json'), false);
  assert.equal(U.isAllowedUrl('https://raw.githubusercontent.com/attacker/noor-tilawa-app/main/x.json'), false);
  assert.equal(U.isAllowedUrl('https://github.com/attacker/noor-tilawa-app/releases/x.apk'), false);
  assert.equal(U.isAllowedUrl('https://github.com/abdo266-cpu/noor-tilawa-app/../../attacker/repo/x'), false);
  assert.equal(U.isAllowedUrl('https://user:pass@raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/x'), false);
  assert.equal(U.isAllowedUrl('https://raw.githubusercontent.com:8443/abdo266-cpu/noor-tilawa-app/main/x'), false);
  assert.equal(U.isAllowedUrl('javascript:alert(1)'), false);
  assert.equal(U.isAllowedUrl('https://evil.example/abdo266-cpu/noor-tilawa-app/'), false);
});

test('signed manifest is accepted, tampered or unsigned manifest is rejected', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubRaw = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');
  const signing = { keyId: 'test-key', publicKey: pubRaw };
  const { Noor } = loadUpdater(signing);
  const U = Noor.Updater;

  const payload = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    content: { version: '2099.1.1', baseUrl: goodBase, notes: [], files: [{ path: 'data/quran.json', sha256: sha64, size: 100 }] }
  };
  const canonical = U._canonicalStringify(payload);
  assert.equal(canonical, JSON.stringify({ content: { baseUrl: goodBase, files: [{ path: 'data/quran.json', sha256: sha64, size: 100 }], notes: [], version: '2099.1.1' }, generatedAt: payload.generatedAt, schema: 1 }));
  const sig = crypto.sign(null, Buffer.from(canonical, 'utf8'), privateKey).toString('base64');
  const signed = Object.assign({}, payload, { signature: { alg: 'ed25519', keyId: 'test-key', value: sig } });

  assert.doesNotThrow(() => U._verifyManifestSignature(signed));
  assert.throws(() => U._verifyManifestSignature(payload), /غير موقّع/);

  const tampered = JSON.parse(JSON.stringify(signed));
  tampered.content.files[0].path = 'data/adhkar.json';
  assert.throws(() => U._verifyManifestSignature(tampered), /غير صالح/);

  const wrongKey = JSON.parse(JSON.stringify(signed));
  wrongKey.signature.keyId = 'other-key';
  assert.throws(() => U._verifyManifestSignature(wrongKey), /غير معروف/);

  const wrongAlg = JSON.parse(JSON.stringify(signed));
  wrongAlg.signature.alg = 'rsa';
  assert.throws(() => U._verifyManifestSignature(wrongAlg), /غير مدعومة/);

  // sanitize manifest accepts the valid signed shape and rejects disallowed files/hash/size
  const clean = U._sanitizeManifest(signed);
  assert.equal(clean.content.files[0].path, 'data/quran.json');
  assert.equal(clean.signature, undefined, 'signature must be stripped after verification');
  const badPath = JSON.parse(JSON.stringify(payload));
  badPath.content.files[0].path = 'www/index.html';
  assert.throws(() => U._sanitizeManifest(badPath), /غير مسموح/);
  const badHash = JSON.parse(JSON.stringify(payload));
  badHash.content.files[0].sha256 = 'xyz';
  assert.throws(() => U._sanitizeManifest(badHash), /SHA-256/);
  const badSize = JSON.parse(JSON.stringify(payload));
  badSize.content.files[0].size = 999 * 1024 * 1024;
  assert.throws(() => U._sanitizeManifest(badSize), /حجم/);
  const badBase = JSON.parse(JSON.stringify(payload));
  badBase.content.baseUrl = 'https://evil.example/';
  assert.throws(() => U._sanitizeManifest(badBase), /رابط/);
  const badApk = JSON.parse(JSON.stringify(payload));
  badApk.app = { version: '9.9.9', apkUrl: 'https://evil.example/app.apk' };
  assert.throws(() => U._sanitizeManifest(badApk), /رابط|apk|APK/i);
});

test('shipped update-manifest.json is validly signed and its file hashes match www/data', () => {
  const { Noor } = loadUpdater();
  const raw = fs.readFileSync(path.join(ROOT, 'update-manifest.json'), 'utf8');
  const manifest = JSON.parse(raw);
  if (manifest.signature) {
    // موقّع بالمفتاح الخاص للمالك (المطابق للمفتاح العام في config.js) → يجب أن يجتاز التحقق
    assert.doesNotThrow(() => Noor.Updater._verifyManifestSignature(manifest));
    const clean = Noor.Updater._sanitizeManifest(manifest);
    assert.equal(clean.signature, undefined);
    for (const f of manifest.content.files) {
      const abs = path.join(ROOT, 'www', f.path);
      assert.ok(fs.existsSync(abs), 'manifest file missing: ' + f.path);
      const buf = fs.readFileSync(abs);
      const hex = crypto.createHash('sha256').update(buf).digest('hex');
      assert.equal(f.size, buf.length, 'size mismatch for ' + f.path);
      assert.equal(f.sha256, hex, 'sha256 mismatch for ' + f.path + ' (manifest is stale, rebuild and re-sign)');
    }
  } else {
    // بلا توقيع: يجب أن يرفضه التطبيق (التحديثات تبقى معطلة حتى يوقّعه المالك)
    assert.throws(() => Noor.Updater._verifyManifestSignature(manifest), /غير موقّع/);
  }
  // Ensure the manifest URLs are at least within owner repo
  assert.equal(Noor.Updater.isAllowedUrl(manifest.content.baseUrl), true);
  if (manifest.app && manifest.app.apkUrl) assert.equal(Noor.Updater.isAllowedUrl(manifest.app.apkUrl), true);
});

test('content files whitelist includes tafsir_en and excludes code files', () => {
  const { Noor } = loadUpdater();
  assert.deepEqual([...Noor.Config.contentFiles], ['data/quran.json', 'data/adhkar.json', 'data/tafsir.json', 'data/tafsir_en.json']);
  assert.ok(!Noor.Config.contentFiles.some((p) => /\.(js|html|css)$/.test(p)));
});
