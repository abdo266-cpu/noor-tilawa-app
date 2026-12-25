#!/usr/bin/env node
/* Noor Tilawa — تحديث بصمات CSP للسكربتات المضمّنة داخل www/index.html
 *
 * لماذا؟ التطبيق يستخدم <meta http-equiv="Content-Security-Policy"> بقائمة سماح
 * تعتمد على بصمة SHA-256 للسكربت المضمّن (بدل 'unsafe-inline')، فأي حقن HTML/JS
 * (مثل <script> أو onerror=) من محتوى أو بيانات خارجية يُرفض تشغيله.
 *
 * متى تشغّله؟ بعد أي تعديل داخل وسم <script>...</script> المضمّن في www/index.html.
 * الاستخدام:  node tools/update-csp.js          (يحدّث الوسم أو يضيفه بعد <meta charset>)
 *             node tools/update-csp.js --check  (يتحقق فقط؛ رمز خروج 1 عند عدم التطابق)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(__dirname, '..', 'www', 'index.html');
const CHECK = process.argv.includes('--check');

// السكربت المضمّن (بدون سمة src). المتصفح يُطبّع CRLF إلى LF قبل حساب البصمة.
function inlineScripts(html) {
  const out = [];
  const re = /<script>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) out.push(m[1].replace(/\r\n?/g, '\n'));
  return out;
}

function buildCsp(html) {
  const hashes = inlineScripts(html).map((src) => "'sha256-" + crypto.createHash('sha256').update(src, 'utf8').digest('base64') + "'");
  if (!hashes.length) throw new Error('لم يُعثر على أي سكربت مضمّن في index.html');
  // نطاقات الشبكة الفعلية فقط (بدون https: العامة في connect-src):
  //   mp3quran.net      = تلاوات السور والإذاعات (media) + تنزيل التلاوات (connect)
  //   qurango.net       = بث الإذاعات (إذاعة احتياطية + بعض المحطات على النطاق الجذر qurango.net)
  //   kwikmotion.com    = بث HLS لإذاعة القرآن الكريم السعودية + قناة السنة (media/connect)
  //   webvideocore.net  = بث HLS الرسمي لإذاعة القرآن الكريم من القاهرة (media/connect)
  //   radiojar.com      = بث MP3 احتياطي لإذاعة القرآن الكريم من القاهرة (media/connect)
  //   radio.xecod.com   = بث MP3 صوتي فقط لإذاعة القرآن الكريم من القاهرة (OmniRadio، media/connect)
  //   cdn-globecast.akamaized.net = بث HLS الرسمي لقناة السنة النبوية السعودية (media/connect)
  //   raw.githubusercontent.com = فحص تحديثات المحتوى (connect فقط)
  //   api.aladhan.com   = تقويم مواقيت الصلاة (connect فقط)
  const MEDIA = "'self' blob: https://*.mp3quran.net https://*.qurango.net https://qurango.net https://*.kwikmotion.com https://*.webvideocore.net https://*.radiojar.com https://radio.xecod.com https://cdn-globecast.akamaized.net";
  const CONNECT = "'self' https://raw.githubusercontent.com https://*.mp3quran.net https://*.qurango.net https://qurango.net https://*.kwikmotion.com https://*.webvideocore.net https://*.radiojar.com https://radio.xecod.com https://cdn-globecast.akamaized.net https://api.aladhan.com";
  const directives = [
    "default-src 'self'",
    "script-src 'self' " + hashes.join(' '),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src " + MEDIA,
    "connect-src " + CONNECT,
    "object-src 'none'",
    "base-uri 'none'",
    "frame-src 'none'",
    "worker-src 'none'",
    "form-action 'none'"
  ];
  return directives.join('; ');
}

function main() {
  const html = fs.readFileSync(FILE, 'utf8');
  const csp = buildCsp(html);
  const metaRe = /[ \t]*<meta http-equiv="Content-Security-Policy" content="[^"]*"\s*\/?>\r?\n/;
  const existing = html.match(metaRe);
  if (CHECK) {
    if (!existing) { console.error('CSP: الوسم غير موجود في index.html'); process.exit(1); }
    const cur = existing[0].match(/content="([^"]*)"/)[1];
    if (cur !== csp) { console.error('CSP: البصمة غير محدّثة — شغّل node tools/update-csp.js'); process.exit(1); }
    console.log('CSP OK');
    return;
  }
  const tag = `  <meta http-equiv="Content-Security-Policy" content="${csp}" />\r\n`;
  let next;
  if (existing) {
    next = html.replace(metaRe, tag);
  } else {
    const anchor = /([ \t]*<meta charset="UTF-8" \/>\r?\n)/;
    if (!anchor.test(html)) throw new Error('لم يُعثر على <meta charset> لإدراج CSP بعده');
    next = html.replace(anchor, `$1${tag}`);
  }
  fs.writeFileSync(FILE, next, 'utf8');
  console.log('CSP updated' + (CHECK ? ' (check)' : ''));
  console.log(csp);
}
main();
