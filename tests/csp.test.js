'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('CSP hash in index.html matches inline script content', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools', 'update-csp.js'), '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /CSP OK/);
});

test('CSP is strict: no unsafe-eval, no unsafe-inline scripts, no broad https: wildcard', () => {
  const html = read('www/index.html');
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, 'CSP meta tag must exist');
  const csp = m[1];
  assert.ok(!/unsafe-eval/.test(csp), 'unsafe-eval must not be allowed');
  assert.ok(!/script-src[^;]*unsafe-inline/.test(csp), 'inline scripts must use hash, not unsafe-inline');
  assert.ok(!/connect-src[^;]*(^|\s)https:(\s|;|$)/.test(csp), 'connect-src must not contain bare https:');
  assert.match(csp, /https:\/\/\*\.radiojar\.com/, 'Cairo radio backup origin must be allowed in CSP');
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'none'/);
  assert.match(csp, /frame-src 'none'/);
});

test('every CSP network origin is allowlisted in config.xml and no wider access origin exists', () => {
  const html = read('www/index.html');
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  const xml = read('config.xml');
  const access = [...xml.matchAll(/<access origin="https:\/\/([^"\/]+)"\s*\/>/g)].map((x) => x[1]);

  const hostsFrom = (directive) => {
    const m = csp.match(new RegExp(directive + ' ([^;]+)'));
    assert.ok(m, directive + ' missing');
    return m[1].split(/\s+/).filter((t) => t.startsWith('https://')).map((u) => u.replace(/^https:\/\//, ''));
  };
  const cspHosts = new Set([...hostsFrom('media-src'), ...hostsFrom('connect-src')]);
  const accessSet = new Set(access);
  for (const h of cspHosts) assert.ok(accessSet.has(h), `CSP host ${h} is not in config.xml access list`);
  for (const h of accessSet) assert.ok(cspHosts.has(h), `config.xml access host ${h} is not used in CSP (needless widening?)`);
  assert.ok(accessSet.has('*.radiojar.com'), 'Cairo radio backup origin must be allowed in config.xml');
});

test('radio station origins (from radio.js) are covered by CSP and config.xml', () => {
  // نفحص روابط البث الفعلية في الكتالوج فقط (لا روابط الصفحات الرسمية الخارجية التي تُفتح عبر allow-intent)
  const csp = read('www/index.html').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  const connectDirs = csp.match(/connect-src ([^;]+)/)[1].split(/\s+/);
  const mediaDirs = csp.match(/media-src ([^;]+)/)[1].split(/\s+/);
  const radioAllowed = [...connectDirs, ...mediaDirs].filter((t) => t.startsWith('https://')).map((t) => t.replace(/^https:\/\//, ''));
  const matches = (host, pat) => (pat.startsWith('*.') ? host.endsWith(pat.slice(1)) : host === pat);
  const covered = (url) => radioAllowed.some((p) => matches(new URL(url).hostname, p));
  const src = read('www/js/modules/radio.js');
  const urls = [...src.matchAll(/\b(?:url|fallbackUrl):\s*'(https:\/\/[^']+)'/g)].map((x) => x[1]);
  // المحطات المبنية بـ qgStation(slug) تُولَّد وقت التشغيل؛ نتحقق أدناه من القالب qg/qa أيضًا
  const tpl = [...src.matchAll(/const q[ga] = \(slug\) => `(https:\/\/[^`]+)`/g)].map((x) => x[1].replace('${slug}', 'test'));
  assert.ok(urls.length >= 2 && tpl.length === 2, 'expected station urls');
  for (const u of [...urls, ...tpl]) assert.ok(covered(u), `radio URL origin not covered by CSP/config.xml: ${u}`);
  // روابط externalUrl تُفتح في المتصفح الخارجي (allow-intent) ولا تحتاج أن تكون ضمن CSP للشبكة
  for (const m of src.matchAll(/externalUrl:\s*'(https:\/\/[^']+)'/g)) {
    assert.match(m[1], /^https:\/\/aloula\.sba\.sa\/live\/sunna$/);
  }
});
