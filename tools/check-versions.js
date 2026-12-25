#!/usr/bin/env node
/*
 * Noor Tilawa — فحص توحّد الإصدار (Version consistency check)
 * يتحقق أن config.xml و package.json و www/js/core/config.js و README/docs و update-manifest.json
 * تتفق على الإصدار الفعلي، وأن روابط المشاركة لا تشير إلى إصدار أحدث من إصدار التطبيق (رابط ميت).
 * الاستخدام: node tools/check-versions.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const errors = [];

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function check(cond, msg) { if (!cond) errors.push(msg); }

const configXml = read('config.xml');
const pkg = JSON.parse(read('package.json'));
const coreCfg = read('www/js/core/config.js');

const xmlVersion = (configXml.match(/<widget[^>]*\bversion="([^"]+)"/) || [])[1];
const xmlCode = Number((configXml.match(/<widget[^>]*\bandroid-versionCode="([^"]+)"/) || [])[1]);
const cfgVersion = (coreCfg.match(/\bversion:\s*'([^']+)'/) || [])[1];
const cfgBuild = Number((coreCfg.match(/\bbuild:\s*(\d+)/) || [])[1]);
const pubVersion = (coreCfg.match(/\bpublishedVersion:\s*'([^']+)'/) || [])[1];
const downloadUrl = (coreCfg.match(/\bdownloadUrl:\s*'([^']+)'/) || [])[1] || '';
const releaseUrl = (coreCfg.match(/\breleaseUrl:\s*'([^']+)'/) || [])[1] || '';
const widgetId = (coreCfg.match(/\bwidgetId:\s*'([^']+)'/) || [])[1];
const xmlWidgetId = (configXml.match(/<widget[^>]*\bid="([^"]+)"/) || [])[1];

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
function parse(v) { const m = SEMVER.exec(String(v || '')); return m ? m.slice(1).map(Number) : null; }
function cmp(a, b) {
  const pa = parse(a), pb = parse(b);
  if (!pa || !pb) return NaN;
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

check(!!xmlVersion, 'config.xml: version مفقود');
check(!!cfgVersion, 'www/js/core/config.js: version مفقود');
check(!!pkg.version, 'package.json: version مفقود');
check(xmlVersion === pkg.version, `تعارض الإصدار: config.xml=${xmlVersion} package.json=${pkg.version}`);
check(cfgVersion === pkg.version, `تعارض الإصدار: config.js=${cfgVersion} package.json=${pkg.version}`);
check(xmlWidgetId === widgetId, `تعارض المعرّف: config.xml=${xmlWidgetId} config.js=${widgetId}`);
const ver = parse(cfgVersion);
if (ver) {
  const expectedCode = ver[0] * 10000 + ver[1] * 100 + ver[2];
  check(xmlCode === expectedCode, `android-versionCode=${xmlCode} لا يساوي المتوقع ${expectedCode} للإصدار ${cfgVersion}`);
  check(cfgBuild === expectedCode, `config.js build=${cfgBuild} لا يساوي المتوقع ${expectedCode}`);
}

// روابط المشاركة: يجب أن تطابق publishedVersion المنشور فعلًا، وألا تتجاوز إصدار التطبيق
check(!!parse(pubVersion), 'config.js: publishedVersion مفقود أو غير صالح');
if (parse(pubVersion) && parse(cfgVersion)) {
  check(cmp(pubVersion, cfgVersion) <= 0, `publishedVersion=${pubVersion} أحدث من إصدار التطبيق ${cfgVersion}`);
  check(downloadUrl.includes(`/releases/download/${pubVersion}/`), `downloadUrl لا يطابق publishedVersion=${pubVersion}`);
  check(releaseUrl.endsWith(`/releases/tag/${pubVersion}`), `releaseUrl لا يطابق publishedVersion=${pubVersion}`);
  check(/\/noor-tilawa-\d+\.\d+\.\d+\.apk$/.test(downloadUrl), 'downloadUrl لا يبدو رابط APK صالحًا');
}

// العناوين الظاهرة في الواجهة والوثائق يجب أن تطابق الإصدار الحالي
const indexHtml = read('www/index.html');
const sidebar = (indexHtml.match(/sidebar-version">[^<]*?(\d+\.\d+\.\d+)/) || [])[1];
check(!sidebar || sidebar === cfgVersion, `www/index.html sidebar-version=${sidebar} يخالف ${cfgVersion}`);
const readme = read('README.md');
const readmeVer = (readme.match(/v(\d+\.\d+\.\d+)/) || [])[1];
check(!readmeVer || readmeVer === cfgVersion, `README.md يشير إلى ${readmeVer} بدل ${cfgVersion}`);

// update-manifest.json: إن وُجد قسم app يجب ألا يتجاوز إصداره إصدار التطبيق
try {
  const manifest = JSON.parse(read('update-manifest.json'));
  if (manifest.app && manifest.app.version) {
    const c = cmp(manifest.app.version, cfgVersion);
    check(!Number.isNaN(c) && c <= 0, `update-manifest.json app.version=${manifest.app.version} أحدث من إصدار التطبيق ${cfgVersion}`);
    if (manifest.app.apkUrl) check(/^https:\/\/github\.com\/abdo266-cpu\/noor-tilawa-app\/releases\/download\//.test(manifest.app.apkUrl), 'update-manifest.json: apkUrl خارج مستودع المالك');
  }
  if (manifest.content && manifest.content.baseUrl) {
    check(manifest.content.baseUrl.startsWith('https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/'), 'update-manifest.json: baseUrl خارج مستودع المالك');
  }
  if (!manifest.signature || !manifest.signature.value) {
    console.warn('تحذير: update-manifest.json غير موقّع (التطبيق 4.2.2 يتطلب توقيع Ed25519). أنشئه بـ tools/build-update-manifest.js --sign-key <مفتاح خاص خارج المستودع>.');
  }
} catch (err) {
  if (fs.existsSync(path.join(ROOT, 'update-manifest.json'))) errors.push('update-manifest.json غير قابل للقراءة: ' + err.message);
}

async function headStatus(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    return res.status;
  } catch (err) { return 'ERR:' + (err && err.message || err); }
}

(async () => {
  if (process.argv.includes('--online')) {
    // 1) رابط التحميل المنشور في شاشة المشاركة يجب أن يعمل فعليًا
    const st = await headStatus(downloadUrl);
    if (st === 404) errors.push(`رابط التحميل المنشور يعيد 404 (publishedVersion=${pubVersion} غير منشور؟): ${downloadUrl}`);
    else if (typeof st !== 'number') console.warn('تعذر الاتصال للتحقق من رابط التحميل المنشور: ' + st);
    // 2) رابط APK في بيان التحديثات: إن كان إصداره لم يُنشر بعد (كإصدار قيد التجهيز) نحذّر بوضوح
    try {
      const manifest = JSON.parse(read('update-manifest.json'));
      if (manifest.app && manifest.app.apkUrl) {
        const st2 = await headStatus(manifest.app.apkUrl);
        if (st2 === 404) console.warn('تحذير: update-manifest.json يشير إلى APK غير منشور بعد (404): ' + manifest.app.apkUrl + ' — انشره أو أعد توقيع البيان بإصدار منشور قبل إتاحته لعملاء أقدم.');
        else if (typeof st2 !== 'number') console.warn('تعذر الاتصال للتحقق من apkUrl: ' + st2);
      }
    } catch {}
  }
  if (errors.length) {
    console.error('فحص الإصدارات فشل:');
    errors.forEach((e) => console.error(' - ' + e));
    process.exit(1);
  }
  console.log(`الإصدار متسق: ${cfgVersion} (build ${cfgBuild}) | منشور: ${pubVersion}`);
})();
