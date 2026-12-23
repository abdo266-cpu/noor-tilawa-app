/*
 * Noor Tilawa — Launcher icon generator
 * ---------------------------------------------------------------------------
 * يبني أيقونة التطبيق (legacy + adaptive foreground/background/monochrome + splash)
 * من نفس شكل وألوان اللوجو الداخلي في www/index.html (#noor-logo و .brand-emblem).
 *
 * التشغيل:
 *   node tools/build-icons.js
 *   (اختياري) CHROME_PATH="C:/path/to/chrome.exe" node tools/build-icons.js
 *
 * المخرجات:
 *   resources/android/icon/src/*.svg          (مصادر قابلة للتعديل)
 *   resources/android/icon/legacy/*.png       (ic_launcher.png لكل كثافة)
 *   resources/android/icon/adaptive/*.png     (طبقات الأيقونة التكيفية 108dp)
 *   resources/android/icon/splash/splash-icon.png
 *
 * ملاحظة: ملفات PNG الناتجة تُرفع مع المستودع، وconfig.xml يشير إليها مباشرة،
 * لذلك لا تحتاج لـChrome أثناء البناء أو على GitHub Actions.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'resources', 'android', 'icon');
const SRC = path.join(OUT, 'src');
const LEGACY = path.join(OUT, 'legacy');
const ADAPTIVE = path.join(OUT, 'adaptive');
const SPLASH = path.join(OUT, 'splash');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);
const CHROME = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME) {
  console.error('Chrome/Edge not found. Set CHROME_PATH to a Chromium-based browser executable.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// نفس تعريفات اللوجو الداخلي في www/index.html (#noor-logo)
const LOGO_DEFS = `
    <radialGradient id="ng" cx="50%" cy="34%" r="80%">
      <stop offset="0" stop-color="#8a45e0"/>
      <stop offset=".55" stop-color="#4c2499"/>
      <stop offset="1" stop-color="#170a30"/>
    </radialGradient>
    <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe0ec"/>
      <stop offset="1" stop-color="#f06f9f"/>
    </linearGradient>`;

// إطار brand-emblem الخارجي: linear-gradient(150deg, #ffe0ec, #f06f9f 44%, #7d4ddb 100%)
const FRAME_GRADIENT = (size) => {
  const half = 0.5 * size * (0.5 + 0.866);
  const cx = size / 2;
  const cy = size / 2;
  const x1 = (cx - half * 0.5).toFixed(2);
  const y1 = (cy - half * 0.866).toFixed(2);
  const x2 = (cx + half * 0.5).toFixed(2);
  const y2 = (cy + half * 0.866).toFixed(2);
  return `<linearGradient id="frame" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
      <stop offset="0" stop-color="#ffe0ec"/>
      <stop offset=".44" stop-color="#f06f9f"/>
      <stop offset="1" stop-color="#7d4ddb"/>
    </linearGradient>`;
};

// العنصر الداخلي (القوس + النجمة + المصحف) كما هو في #noor-logo
const MARK = `
      <g transform="translate(256 256) scale(0.95) translate(-256 -256)">
        <path d="M128 410V262C128 190 210 160 256 78C302 160 384 190 384 262V410" fill="none" stroke="url(#gg)" stroke-width="9" stroke-linejoin="round"/>
        <path d="M150 410V266C150 204 220 176 256 112C292 176 362 204 362 266V410" fill="none" stroke="#f7acc8" stroke-width="3" opacity=".55"/>
        <g transform="translate(256 198)" fill="url(#gg)"><rect x="-27" y="-27" width="54" height="54"/><rect x="-27" y="-27" width="54" height="54" transform="rotate(45)"/></g>
        <circle cx="256" cy="198" r="9" fill="#2a1157"/>
        <path d="M146 296V388C190 378 232 384 256 404C280 384 322 378 366 388V296Z" fill="url(#gg)"/>
        <path d="M256 312C232 294 196 290 160 300V374C196 366 232 370 256 388Z" fill="#fff3f8"/>
        <path d="M256 312C280 294 316 290 352 300V374C316 366 280 370 256 388Z" fill="#fff3f8"/>
        <path d="M256 312V388" stroke="#c22c64" stroke-width="3"/>
        <g stroke="#c22c64" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7">
          <path d="M178 322C200 318 224 320 240 328"/><path d="M178 340C200 336 224 338 240 346"/><path d="M178 358C200 354 224 356 240 364"/>
          <path d="M334 322C312 318 288 320 272 328"/><path d="M334 340C312 336 288 338 272 346"/><path d="M334 358C312 354 288 356 272 364"/>
        </g>
      </g>`;

// ===== 1) اللوجو الكامل (مربع بحواف دائرية + إطار متدرّج) 512×512 =====
// نسب brand-emblem: الإطار الخارجي 78px، الحشو 4px، الزوايا 26px / 22px
const OUTER_RX = (26 / 78) * 512; // 170.67
const PAD = (4 / 78) * 512; // 26.26
const INNER = 512 - PAD * 2; // 459.48
const INNER_RX = (22 / 70) * INNER; // 144.41
const INNER_SCALE = INNER / 512;

const LOGO_TILE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    ${FRAME_GRADIENT(512)}
    ${LOGO_DEFS}
    <clipPath id="tileClip"><rect x="${PAD.toFixed(2)}" y="${PAD.toFixed(2)}" width="${INNER.toFixed(2)}" height="${INNER.toFixed(2)}" rx="${INNER_RX.toFixed(2)}"/></clipPath>
  </defs>
  <rect x="0" y="0" width="512" height="512" rx="${OUTER_RX.toFixed(2)}" fill="url(#frame)"/>
  <g clip-path="url(#tileClip)">
    <g transform="translate(${PAD.toFixed(2)} ${PAD.toFixed(2)}) scale(${INNER_SCALE.toFixed(6)})">
      <rect width="512" height="512" fill="url(#ng)"/>
      ${MARK}
    </g>
  </g>
</svg>
`;

// ===== 2) خلفية الأيقونة التكيفية 108×108 =====
// تدرّج brand-emblem نفسه (150deg) يملأ الخلفية كاملة، فتصبح حافة الأيقونة المتكيّفة بنفس لون الإطار الداخلي
const ADAPTIVE_BG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108">
  <defs>${FRAME_GRADIENT(108)}</defs>
  <rect width="108" height="108" fill="url(#frame)"/>
</svg>
`;

// ===== 3) مقدمة الأيقونة التكيفية 108×108 =====
// المنطقة المرئية 72dp من 108dp؛ اللوجو الداخلي 70/78 من الإطار => 64.62dp في المنتصف
const VISIBLE = 72;
const A_PAD = (4 / 78) * VISIBLE; // 3.69dp إطار متدرج يظهر من الخلفية
const A_INNER = VISIBLE - A_PAD * 2; // 64.62dp
const A_OFFSET = (108 - A_INNER) / 2; // 21.69dp
const A_RX = (22 / 70) * A_INNER; // 20.31dp
const A_SCALE = A_INNER / 512;

const ADAPTIVE_FG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108">
  <defs>
    ${LOGO_DEFS}
    <clipPath id="tileClip"><rect x="${A_OFFSET.toFixed(3)}" y="${A_OFFSET.toFixed(3)}" width="${A_INNER.toFixed(3)}" height="${A_INNER.toFixed(3)}" rx="${A_RX.toFixed(3)}"/></clipPath>
  </defs>
  <g clip-path="url(#tileClip)">
    <g transform="translate(${A_OFFSET.toFixed(3)} ${A_OFFSET.toFixed(3)}) scale(${A_SCALE.toFixed(6)})">
      <rect width="512" height="512" fill="url(#ng)"/>
      ${MARK}
    </g>
  </g>
</svg>
`;

// ===== 4) طبقة monochrome (أيقونات Android 13+ الموضّحة) =====
// رمز القوس/النجمة/المصحف فقط بارتفاع 52dp داخل دائرة الأمان 66dp، مع تفريغ التفاصيل بقناع ألفا
const MONO_H = 52;
const MARK_TOP = 256 + (78 - 256) * 0.95 - 2; // ~86.9
const MARK_BOTTOM = 256 + (410 - 256) * 0.95; // ~402.3
const MARK_CY = (MARK_TOP + MARK_BOTTOM) / 2;
const MONO_SCALE = MONO_H / (MARK_BOTTOM - MARK_TOP);

const ADAPTIVE_MONO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108">
  <defs>
    <mask id="glyph" maskUnits="userSpaceOnUse" x="0" y="0" width="108" height="108">
      <rect width="108" height="108" fill="#000"/>
      <g transform="translate(54 54) scale(${MONO_SCALE.toFixed(5)}) translate(-256 -${MARK_CY.toFixed(2)})">
        <g transform="translate(256 256) scale(0.95) translate(-256 -256)">
          <path d="M128 410V262C128 190 210 160 256 78C302 160 384 190 384 262V410" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>
          <path d="M150 410V266C150 204 220 176 256 112C292 176 362 204 362 266V410" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/>
          <g transform="translate(256 198)" fill="#fff"><rect x="-27" y="-27" width="54" height="54"/><rect x="-27" y="-27" width="54" height="54" transform="rotate(45)"/></g>
          <circle cx="256" cy="198" r="9" fill="#000"/>
          <path d="M146 296V388C190 378 232 384 256 404C280 384 322 378 366 388V296Z" fill="#fff"/>
          <path d="M256 312V388" stroke="#000" stroke-width="4"/>
          <g stroke="#000" stroke-width="5" stroke-linecap="round" fill="none">
            <path d="M178 322C200 318 224 320 240 328"/><path d="M178 340C200 336 224 338 240 346"/><path d="M178 358C200 354 224 356 240 364"/>
            <path d="M334 322C312 318 288 320 272 328"/><path d="M334 340C312 336 288 338 272 346"/><path d="M334 358C312 354 288 356 272 364"/>
          </g>
        </g>
      </g>
    </mask>
  </defs>
  <rect width="108" height="108" fill="#fff" mask="url(#glyph)"/>
</svg>
`;

// ===== 5) أيقونة شاشة البداية (splash) — اللوجو داخل 66.7% من 512 =====
const SPLASH_TILE = 512 * (192 / 288);
const SPLASH_OFFSET = (512 - SPLASH_TILE) / 2;
const SPLASH_SCALE = SPLASH_TILE / 512;
const SPLASH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    ${FRAME_GRADIENT(512)}
    ${LOGO_DEFS}
    <clipPath id="tileClip"><rect x="${PAD.toFixed(2)}" y="${PAD.toFixed(2)}" width="${INNER.toFixed(2)}" height="${INNER.toFixed(2)}" rx="${INNER_RX.toFixed(2)}"/></clipPath>
  </defs>
  <g transform="translate(${SPLASH_OFFSET.toFixed(3)} ${SPLASH_OFFSET.toFixed(3)}) scale(${SPLASH_SCALE.toFixed(6)})">
    <rect x="0" y="0" width="512" height="512" rx="${OUTER_RX.toFixed(2)}" fill="url(#frame)"/>
    <g clip-path="url(#tileClip)">
      <g transform="translate(${PAD.toFixed(2)} ${PAD.toFixed(2)}) scale(${INNER_SCALE.toFixed(6)})">
        <rect width="512" height="512" fill="url(#ng)"/>
        ${MARK}
      </g>
    </g>
  </g>
</svg>
`;

const DENSITIES = [
  { name: 'ldpi', scale: 0.75 },
  { name: 'mdpi', scale: 1 },
  { name: 'hdpi', scale: 1.5 },
  { name: 'xhdpi', scale: 2 },
  { name: 'xxhdpi', scale: 3 },
  { name: 'xxxhdpi', scale: 4 }
];

function writeSources() {
  for (const dir of [SRC, LEGACY, ADAPTIVE, SPLASH]) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(SRC, 'logo-tile.svg'), LOGO_TILE_SVG.trim() + '\n', 'utf8');
  fs.writeFileSync(path.join(SRC, 'adaptive-background.svg'), ADAPTIVE_BG_SVG.trim() + '\n', 'utf8');
  fs.writeFileSync(path.join(SRC, 'adaptive-foreground.svg'), ADAPTIVE_FG_SVG.trim() + '\n', 'utf8');
  fs.writeFileSync(path.join(SRC, 'adaptive-monochrome.svg'), ADAPTIVE_MONO_SVG.trim() + '\n', 'utf8');
  fs.writeFileSync(path.join(SRC, 'splash-icon.svg'), SPLASH_SVG.trim() + '\n', 'utf8');
}

function buildJobs() {
  const jobs = [];
  for (const d of DENSITIES) {
    jobs.push({ svg: LOGO_TILE_SVG, size: Math.round(48 * d.scale), out: path.join(LEGACY, d.name + '.png') });
    const aSize = Math.round(108 * d.scale);
    jobs.push({ svg: ADAPTIVE_BG_SVG, size: aSize, out: path.join(ADAPTIVE, d.name + '_background.png') });
    jobs.push({ svg: ADAPTIVE_FG_SVG, size: aSize, out: path.join(ADAPTIVE, d.name + '_foreground.png') });
    jobs.push({ svg: ADAPTIVE_MONO_SVG, size: aSize, out: path.join(ADAPTIVE, d.name + '_monochrome.png') });
  }
  jobs.push({ svg: SPLASH_SVG, size: 512, out: path.join(SPLASH, 'splash-icon.png') });
  return jobs;
}

async function main() {
  writeSources();
  const jobs = buildJobs();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'noor_icons_'));
  const profile = path.join(tmp, 'profile');
  const port = 9700 + Math.floor(Math.random() * 180);
  const child = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--force-device-scale-factor=1',
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=512,512', 'about:blank'
  ], { stdio: 'ignore' });

  try {
    let wsUrl = null;
    for (let i = 0; i < 80 && !wsUrl; i++) {
      await sleep(200);
      try {
        const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
        const t = list.find((x) => x.type === 'page');
        if (t) wsUrl = t.webSocketDebuggerUrl;
      } catch (_) { /* retry */ }
    }
    if (!wsUrl) throw new Error('Could not connect to headless Chrome');
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let seq = 0;
    const pending = new Map();
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id);
        pending.delete(m.id);
        m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
      }
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });

    for (const job of jobs) {
      await send('Emulation.setDeviceMetricsOverride', { width: job.size, height: job.size, deviceScaleFactor: 1, mobile: false });
      const svg = job.svg.trim().replace(/^<svg /, '<svg style="display:block;width:100vw;height:100vh" ');
      const html = `<!doctype html><html><head><style>html,body{margin:0;padding:0;width:100%;height:100%;background:transparent;overflow:hidden}</style></head><body>${svg}</body></html>`;
      await send('Page.navigate', { url: 'data:text/html;charset=utf-8,' + encodeURIComponent(html) });
      for (let i = 0; i < 40; i++) {
        await sleep(40);
        try {
          const r = await send('Runtime.evaluate', { expression: 'document.readyState === "complete" && !!document.querySelector("svg")', returnByValue: true });
          if (r.result && r.result.value) break;
        } catch (_) { /* navigating */ }
      }
      await sleep(30);
      const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
      const buf = Buffer.from(shot.data, 'base64');
      fs.mkdirSync(path.dirname(job.out), { recursive: true });
      fs.writeFileSync(job.out, buf);
      console.log('wrote', path.relative(ROOT, job.out).replace(/\\/g, '/'), `${job.size}x${job.size}`, buf.length + ' bytes');
    }
    ws.close();
  } finally {
    try { child.kill(); } catch (_) { /* ignore */ }
    await sleep(300);
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) { /* ignore */ }
  }
  console.log('Icons generated:', jobs.length);
}

main().catch((e) => { console.error('Icon build failed:', e); process.exit(1); });
