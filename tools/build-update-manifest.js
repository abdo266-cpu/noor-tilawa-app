#!/usr/bin/env node
/*
 * Noor Tilawa — أداة بناء ملف التحديثات (update-manifest.json)
 *
 * الاستخدام:
 *   node tools/build-update-manifest.js --base https://raw.githubusercontent.com/USER/REPO/main/www/ --version 2026.12.24 \
 *        [--out update-manifest.json] [--app-version 4.2.0] [--apk-url https://example.com/noor-4.2.0.apk] \
 *        [--notes "ملاحظة"] [--content-notes "ملاحظة محتوى"] [--files data/quran.json,data/adhkar.json]
 *
 * - يحسب SHA-256 والحجم لكل ملف محتوى مسموح (data/quran.json, data/adhkar.json, data/tafsir.json).
 * - baseUrl يجب أن يكون https (أو localhost للاختبار).
 * - ثم ارفع ملف update-manifest.json وملفات data/*.json إلى مكان الاستضافة، وضع رابط الـ manifest في
 *   www/js/core/config.js → updateManifestUrl.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const WWW = path.join(ROOT, 'www');
const ALLOWED = ['data/quran.json', 'data/adhkar.json', 'data/tafsir.json'];

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
function multi(name) {
  const out = [];
  process.argv.forEach((a, i) => { if (a === '--' + name && process.argv[i + 1]) out.push(process.argv[i + 1]); });
  return out;
}

const baseUrl = arg('base', '');
const version = arg('version', '');
const out = arg('out', path.join(ROOT, 'update-manifest.json'));
const appVersion = arg('app-version', '');
const apkUrl = arg('apk-url', '');
const filesArg = arg('files', '');
const contentNotes = multi('content-notes');
const appNotes = multi('notes');

if (!version) { console.error('خطأ: يجب تحديد --version (مثال: 2026.12.24)'); process.exit(1); }
if (!/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(baseUrl)) { console.error('خطأ: --base يجب أن يبدأ بـ https:// (أو http://localhost للاختبار)'); process.exit(1); }
if (!baseUrl.endsWith('/')) { console.error('خطأ: --base يجب أن ينتهي بـ /'); process.exit(1); }
if (appVersion && !/^\d+\.\d+\.\d+$/.test(appVersion)) { console.error('خطأ: --app-version يجب أن يكون بصيغة x.y.z'); process.exit(1); }
if (apkUrl && !/^https:\/\//.test(apkUrl)) { console.error('خطأ: --apk-url يجب أن يكون https'); process.exit(1); }

const filesList = (filesArg ? filesArg.split(',') : ALLOWED).map((s) => s.trim()).filter(Boolean);
const files = filesList.map((rel) => {
  if (!ALLOWED.includes(rel)) { console.error('خطأ: ملف غير مسموح: ' + rel); process.exit(1); }
  const abs = path.join(WWW, rel);
  const buf = fs.readFileSync(abs);
  return { path: rel, sha256: crypto.createHash('sha256').update(buf).digest('hex'), size: buf.length };
});

const manifest = {
  schema: 1,
  generatedAt: new Date().toISOString(),
  content: {
    version: String(version),
    baseUrl,
    notes: contentNotes,
    files
  }
};
if (appVersion) {
  manifest.app = { version: appVersion, apkUrl: apkUrl || '', notes: appNotes };
}

fs.writeFileSync(out, JSON.stringify(manifest, null, 2) + '\n');
console.log('تم إنشاء:', out);
for (const f of files) console.log(' -', f.path, f.size, 'bytes', f.sha256.slice(0, 16) + '…');
