#!/usr/bin/env node
/*
 * Noor Tilawa — التحقق من سلامة محتوى القرآن والتفسير والأذكار (Content integrity check)
 * - يتحقق من بنية كل ملف JSON عبر www/js/core/validation.js (114 سورة، 6236 آية، عدد آيات كل سورة...).
 * - يتحقق أن النسخ المضمّنة data/*.data.js مطابقة حرفيًا لملفات JSON المحلية (لا انحراف صامت).
 * - يتحقق مقابل بصمات الأساس في tests/fixtures/quran-baseline.json: أي تغيير غير مقصود في نص القرآن يفشل الفحص.
 * الاستخدام: node tools/verify-content.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const V = require('../www/js/core/validation.js');

const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'www', 'data');
const FIXTURE = path.join(ROOT, 'tests', 'fixtures', 'quran-baseline.json');
const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const errors = [];

function readJson(name) {
  const abs = path.join(DATA, name);
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}
function loadBundled(name) {
  const abs = path.join(DATA, name.replace(/\.json$/, '.data.js'));
  const code = fs.readFileSync(abs, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox, { timeout: 5000, filename: abs });
  return sandbox.window.__NOOR_BUNDLED__['data/' + name];
}
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
}

const quran = readJson('quran.json');
const adhkar = readJson('adhkar.json');
const tafsir = readJson('tafsir.json');
const tafsirEn = readJson('tafsir_en.json');

try { V.validateQuran(quran); } catch (e) { errors.push('quran.json: ' + e.message); }
try { V.validateAdhkar(adhkar); } catch (e) { errors.push('adhkar.json: ' + e.message); }
try { V.validateTafsir(tafsir); } catch (e) { errors.push('tafsir.json: ' + e.message); }
try { V.validateTafsirEn(tafsirEn); } catch (e) { errors.push('tafsir_en.json: ' + e.message); }

// 1) تطابق النسخ المضمّنة مع JSON المحلي (يمنع أن يعرض التطبيق نصًا قديمًا/مختلفًا)
for (const [name, obj] of [['quran.json', quran], ['adhkar.json', adhkar], ['tafsir.json', tafsir], ['tafsir_en.json', tafsirEn]]) {
  try {
    const bundled = loadBundled(name);
    if (canon(bundled) !== canon(obj)) errors.push(`data/${name.replace('.json', '.data.js')} لا يطابق ${name}`);
  } catch (e) {
    errors.push(`تعذر التحقق من النسخة المضمّنة لـ ${name}: ${e.message}`);
  }
}

// 2) فحوص نص القرآن: نص عربي غير فارغ، لا وسوم HTML/سكربت، لا حروف لاتينية، وفرة الحركات العثمانية
const surahs = quran.data.surahs;
const ARABIC_RE = /^[\u0621-\u063A\u0641-\u064A\u0671-\u06D3\u064B-\u065F\u0670\u06D6-\u06ED\u0640\s\u06DC\u06DF-\u06E8\u06EA-\u06ED\.\u061F\u060C\u061B\u06DD\uFDFD\uFDFA\uFDFB]+$/u;
let diacriticChars = 0, totalChars = 0;
surahs.forEach((s, i) => {
  s.ayahs.forEach((a, j) => {
    const t = String(a.text || '');
    totalChars += t.length;
    for (const ch of t) if (/[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(ch)) diacriticChars++;
    if (/[<>]|javascript:|onerror\s*=/i.test(t)) errors.push(`نص مشبوه (HTML/JS) في السورة ${i + 1} الآية ${j + 1}`);
    if (/[A-Za-z]/.test(t)) errors.push(`حروف لاتينية في نص السورة ${i + 1} الآية ${j + 1}`);
    if (!ARABIC_RE.test(t)) errors.push(`حروف غير عربية/غير متوقعة في السورة ${i + 1} الآية ${j + 1}`);
  });
});
if (totalChars && diacriticChars / totalChars < 0.2) errors.push(`نسبة الحركات منخفضة بشكل غير معتاد: ${(diacriticChars / totalChars * 100).toFixed(1)}% (النص العثماني المرقّم يجب أن يكون مشكولًا)`);

// 3) بصمات أساس نص القرآن: تمنع أي تعديل غير مقصود على النص أو ترتيب الآيات/السور
const surahHashes = surahs.map((s) => sha(s.ayahs.map((a) => a.text).join('\n')));
const baseline = {
  note: 'بصمات مرجعية لنص القرآن العثماني كما هو في www/data/quran.json — لا تُحدَّث تلقائيًا. أي تغيير هنا يجب أن يكون مراجَعًا يدويًا ومقصودًا.',
  surahCount: surahs.length,
  totalAyahs: surahs.reduce((n, s) => n + s.ayahs.length, 0),
  fullTextSha256: sha(surahs.map((s) => s.ayahs.map((a) => a.text).join('\n')).join('\n')),
  surahHashes
};
if (process.argv.includes('--write-baseline')) {
  fs.mkdirSync(path.dirname(FIXTURE), { recursive: true });
  fs.writeFileSync(FIXTURE, JSON.stringify(baseline, null, 2) + '\n', 'utf8');
  console.log('تمت كتابة بصمة الأساس:', FIXTURE);
} else if (fs.existsSync(FIXTURE)) {
  const saved = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
  if (saved.fullTextSha256 !== baseline.fullTextSha256) errors.push('بصمة نص القرآن الكاملة تغيّرت عن بصمة الأساس! راجع www/data/quran.json قبل أي تحديث.');
  if (saved.surahCount !== baseline.surahCount) errors.push('عدد السور تغيّر عن بصمة الأساس');
  if (saved.totalAyahs !== baseline.totalAyahs) errors.push('عدد الآيات تغيّر عن بصمة الأساس');
  (baseline.surahHashes || []).forEach((h, i) => {
    if (saved.surahHashes[i] !== h) errors.push(`نص السورة ${i + 1} تغيّر عن بصمة الأساس`);
  });
  if (!saved.surahHashes || saved.surahHashes.length !== baseline.surahHashes.length) errors.push('عدد بصمات السور تغيّر عن بصمة الأساس');
} else {
  errors.push('ملف بصمة الأساس tests/fixtures/quran-baseline.json مفقود (شغّل: node tools/verify-content.js --write-baseline بعد مراجعة النص)');
}

if (errors.length) {
  console.error('فحص المحتوى فشل:');
  errors.slice(0, 30).forEach((e) => console.error(' - ' + e));
  if (errors.length > 30) console.error(` ... و${errors.length - 30} خطأً آخر`);
  process.exit(1);
}
console.log(`المحتوى سليم: 114 سورة / ${baseline.totalAyahs} آية | أذكار ${adhkar.length} بابًا | تفسير عربي/إنجليزي 6236 آية | النسخ المضمّنة مطابقة | بصمة القرآن ${baseline.fullTextSha256.slice(0, 16)}…`);
