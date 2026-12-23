#!/usr/bin/env node
/*
 * نور التلاوة — بناء نسخ JS من ملفات JSON المضمّنة
 *
 * لماذا؟ عند فتح www/index.html مباشرة من القرص (file://) تمنع المتصفحات fetch()
 * للملفات المحلية، فتظهر سورة الفاتحة فقط و7 أذكار. هذه الأداة تولّد ملفات
 * data/*.data.js تحمل نفس البيانات وتُحمَّل بوسم <script> العادي الذي يعمل دائمًا
 * (سواء file:// أو http:// أو داخل Cordova). انظر Noor.Content.loadJson.
 *
 * الاستخدام: node tools/build-data-js.js
 * أعد تشغيله بعد أي تعديل على www/data/*.json.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'www', 'data');
const FILES = ['quran.json', 'adhkar.json', 'tafsir.json', 'tafsir_en.json'];

function toJsLiteral(jsonText) {
  // JSON صالح هو JS صالح؛ نهرب فقط ما قد يكسر وسم <script> أو محرّك JS القديم
  return JSON.stringify(JSON.parse(jsonText))
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

let ok = 0;
for (const name of FILES) {
  const src = path.join(DATA_DIR, name);
  const out = path.join(DATA_DIR, name.replace(/\.json$/, '.data.js'));
  const raw = fs.readFileSync(src, 'utf8');
  const literal = toJsLiteral(raw);
  const content = `/* مولَّد آليًا بواسطة tools/build-data-js.js من ${name} — لا تعدّله يدويًا */\nwindow.__NOOR_BUNDLED__=window.__NOOR_BUNDLED__||{};window.__NOOR_BUNDLED__[${JSON.stringify('data/' + name)}]=${literal};\n`;
  fs.writeFileSync(out, content, 'utf8');
  console.log(`${name} -> ${path.basename(out)} (${(Buffer.byteLength(content) / 1024).toFixed(0)} KB)`);
  ok++;
}
console.log(`تم بناء ${ok} ملف بيانات مضمّن.`);
