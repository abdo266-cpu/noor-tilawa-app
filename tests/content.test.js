'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const V = require('../www/js/core/validation.js');

const ROOT = path.resolve(__dirname, '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

test('verify-content.js passes (structure, bundled parity, Quran baseline)', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools', 'verify-content.js')], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /المحتوى سليم/);
});

test('validation accepts the shipped Quran and it has 114 surahs / 6236 ayahs in order', () => {
  const quran = readJson('www/data/quran.json');
  const res = V.validateQuran(quran);
  assert.deepEqual(res, { surahs: 114, ayahs: 6236 });
  assert.equal(quran.data.surahs[0].number, 1);
  assert.equal(quran.data.surahs[113].number, 114);
  assert.equal(quran.data.surahs[0].ayahs.length, 7);
  assert.equal(quran.data.surahs[1].ayahs.length, 286);
  assert.equal(quran.data.surahs[113].ayahs.length, 6);
});

test('validation rejects any unintended change to Quran text or order', () => {
  const base = readJson('www/data/quran.json');
  const clone = () => JSON.parse(JSON.stringify(base));

  const emptyText = clone();
  emptyText.data.surahs[0].ayahs[0].text = '   ';
  assert.throws(() => V.validateQuran(emptyText), /نص فارغ/);

  const missingAyah = clone();
  missingAyah.data.surahs[1].ayahs.pop();
  assert.throws(() => V.validateQuran(missingAyah), /عدد آيات السورة 2/);

  const swapped = clone();
  [swapped.data.surahs[0], swapped.data.surahs[1]] = [swapped.data.surahs[1], swapped.data.surahs[0]];
  assert.throws(() => V.validateQuran(swapped), /ترتيب السور/);

  const missingSurah = clone();
  missingSurah.data.surahs.pop();
  assert.throws(() => V.validateQuran(missingSurah), /عدد السور/);
});

test('Quran text differs from the stored baseline if a single character is changed', () => {
  const baseline = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'quran-baseline.json'), 'utf8'));
  const crypto = require('crypto');
  const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
  const quran = readJson('www/data/quran.json');
  const full = quran.data.surahs.map((s) => s.ayahs.map((a) => a.text).join('\n')).join('\n');
  assert.equal(sha(full), baseline.fullTextSha256);
  // إزالة أي حركة من أول موضع: تغيير حرف واحد في النص العثماني يجب أن يكسر البصمة
  const tampered = full.replace(/[\u064B-\u0652]/, '');
  assert.notEqual(tampered, full);
  assert.notEqual(sha(tampered), baseline.fullTextSha256);
});

test('validation accepts adhkar and rejects empty sections/entries; tafsir ar strict, tafsir en allows nulls only sparsely', () => {
  const adhkar = readJson('www/data/adhkar.json');
  assert.ok(V.validateAdhkar(adhkar).entries > 200);
  assert.throws(() => V.validateAdhkar([]));
  assert.throws(() => V.validateAdhkar([{ array: [{ text: '' }] }]));

  const tafsir = readJson('www/data/tafsir.json');
  assert.equal(V.validateTafsir(tafsir).ayahs, 6236);
  const badTafsir = JSON.parse(JSON.stringify(tafsir));
  badTafsir['1'][0] = '';
  assert.throws(() => V.validateTafsir(badTafsir));

  const en = readJson('www/data/tafsir_en.json');
  const enRes = V.validateTafsirEn(en);
  assert.equal(enRes.ayahs, 6236);
  assert.ok(enRes.missing > 0 && enRes.missing < 62);
  const allNull = {};
  for (let s = 1; s <= 114; s++) allNull[s] = new Array(V.SURAH_AYAH_COUNTS[s - 1]).fill(null);
  assert.throws(() => V.validateTafsirEn(allNull), /كبير جدًا/);
});

test('validateContentFile only allows whitelisted content paths', () => {
  assert.throws(() => V.validateContentFile('www/index.html', {}), /مسار غير مسموح/);
  assert.throws(() => V.validateContentFile('js/core/config.js', {}), /مسار غير مسموح/);
  assert.ok(V.validateContentFile('data/quran.json', readJson('www/data/quran.json')).ayahs === 6236);
  assert.ok(V.validateContentFile('data/tafsir_en.json', readJson('www/data/tafsir_en.json')).surahs === 114);
});
