#!/usr/bin/env node
/*
 * Noor Tilawa — أداة بناء ملف التحديثات الموقّع (update-manifest.json)
 *
 * الاستخدام:
 *   node tools/build-update-manifest.js \
 *        --base "https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/www/" \
 *        --version 2026.12.23.4 --out update-manifest.json \
 *        [--app-version 4.2.2] \
 *        [--apk-url "https://github.com/abdo266-cpu/noor-tilawa-app/releases/download/4.2.2/noor-tilawa-4.2.2.apk"] \
 *        [--apk-sha256 "<sha256 hex>"] \
 *        [--notes "ملاحظة"] [--content-notes "ملاحظة محتوى"] \
 *        [--files data/quran.json,data/adhkar.json] \
 *        [--sign-key "<مسار المفتاح الخاص Ed25519 خارج المستودع>"] [--key-id noor-main-1]
 *
 * الأمان:
 * - الروابط يجب أن تكون داخل مستودع المالك على GitHub فقط.
 * - الملف يُوقّع بمفتاح Ed25519 خاص (PEM PKCS#8) يوجد خارج المستودع؛ لا تضع المفتاح الخاص في المشروع أبدًا.
 * - التطبيق يتحقق من التوقيع بالمفتاح العام المضمّن في www/js/core/config.js قبل قبول أي تحديث.
 * - لتحديث المحتوى فقط: ارفع الملفات ثم شغّل الأداة وادفع update-manifest.json معها على main.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const WWW = path.join(ROOT, 'www');
const ALLOWED = ['data/quran.json', 'data/adhkar.json', 'data/tafsir.json', 'data/tafsir_en.json'];
const REPO = 'abdo266-cpu/noor-tilawa-app';
const ALLOWED_PREFIXES = [
  `https://raw.githubusercontent.com/${REPO}/`,
  `https://github.com/${REPO}/`
];

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
function multi(name) {
  const out = [];
  process.argv.forEach((a, i) => { if (a === '--' + name && process.argv[i + 1]) out.push(process.argv[i + 1]); });
  return out;
}
function isAllowedUrl(url) {
  if (typeof url !== 'string' || !url || /\s/.test(url)) return false;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    if (/(^|\/)\.\.(\/|$)/.test(u.pathname)) return false;
    return ALLOWED_PREFIXES.some((p) => u.href.startsWith(p));
  } catch { return false; }
}
// تمثيل JSON قانوني (مفاتيح مرتبة) مطابق للتحقق في www/js/core/updater.js
function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalStringify).join(',') + ']';
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}';
}

const baseUrl = arg('base', '');
const version = arg('version', '');
const out = arg('out', path.join(ROOT, 'update-manifest.json'));
const appVersion = arg('app-version', '');
const apkUrl = arg('apk-url', '');
const apkSha256 = arg('apk-sha256', '');
const filesArg = arg('files', '');
const keyId = arg('key-id', 'noor-main-1');
const signKeyPath = arg('sign-key', process.env.NOOR_UPDATE_SIGNING_KEY || '');
const contentNotes = multi('content-notes');
const appNotes = multi('notes');

if (!version) { console.error('خطأ: يجب تحديد --version (مثال: 2026.12.25.1)'); process.exit(1); }
if (!baseUrl.endsWith('/')) { console.error('خطأ: --base يجب أن ينتهي بـ /'); process.exit(1); }
if (!isAllowedUrl(baseUrl)) { console.error(`خطأ: --base يجب أن يكون داخل https://raw.githubusercontent.com/${REPO}/ أو https://github.com/${REPO}/`); process.exit(1); }
if (appVersion && !/^\d+\.\d+\.\d+$/.test(appVersion)) { console.error('خطأ: --app-version يجب أن يكون بصيغة x.y.z'); process.exit(1); }
if (apkUrl && !isAllowedUrl(apkUrl)) { console.error(`خطأ: --apk-url يجب أن يكون داخل نطاقات مستودع ${REPO} على GitHub`); process.exit(1); }
if (apkSha256 && !/^[0-9a-f]{64}$/.test(apkSha256)) { console.error('خطأ: --apk-sha256 يجب أن يكون 64 حرفًا hex'); process.exit(1); }
if (!signKeyPath) { console.error('خطأ: يجب تحديد --sign-key (أو متغير البيئة NOOR_UPDATE_SIGNING_KEY) لمسار المفتاح الخاص Ed25519 خارج المستودع'); process.exit(1); }
let privateKey;
try {
  privateKey = crypto.createPrivateKey(fs.readFileSync(signKeyPath, 'utf8'));
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error('not ed25519');
} catch (err) {
  console.error('خطأ: تعذر قراءة مفتاح Ed25519 الخاص من المسار المحدد'); process.exit(1);
}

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
  if (apkSha256) manifest.app.sha256 = apkSha256;
}

// التوقيع على البيان كاملًا (بدون حقل signature) بتمثيل قانوني ثابت.
const canonical = canonicalStringify(manifest);
const signature = crypto.sign(null, Buffer.from(canonical, 'utf8'), privateKey);
const publicKey = crypto.createPublicKey(privateKey);
if (!crypto.verify(null, Buffer.from(canonical, 'utf8'), publicKey, signature)) {
  console.error('خطأ: فشل التحقق الذاتي من التوقيع'); process.exit(1);
}
manifest.signature = { alg: 'ed25519', keyId, value: signature.toString('base64') };

fs.writeFileSync(out, JSON.stringify(manifest, null, 2) + '\n');
console.log('تم إنشاء وتوقيع:', out);
for (const f of files) console.log(' -', f.path, f.size, 'bytes', f.sha256.slice(0, 16) + '…');
console.log(' - signature:', manifest.signature.alg, manifest.signature.keyId, manifest.signature.value.slice(0, 16) + '…');
