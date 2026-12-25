'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

function loadRadio() {
  const listeners = {};
  const store = new Map();
  const el = () => ({
    innerHTML: '', textContent: '', value: '85', classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, setAttribute() {}, getAttribute() { return null; }, style: {}, dataset: {},
    querySelectorAll() { return []; }, closest() { return null; }
  });
  const sandbox = {
    console,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    navigator: { onLine: true },
    document: {
      readyState: 'complete',
      getElementById: () => null,
      querySelectorAll: () => [],
      addEventListener() {},
      body: el(),
      documentElement: { getAttribute: () => null }
    },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'www/js/modules/radio.js'), 'utf8'), sandbox, { filename: 'radio.js' });
  return sandbox;
}

const ALLOWED_HOSTS = [/^([a-z0-9-]+\.)*mp3quran\.net$/, /^([a-z0-9-]+\.)*qurango\.net$/, /^([a-z0-9-]+\.)*kwikmotion\.com$/, /^([a-z0-9-]+\.)*webvideocore\.net$/, /^([a-z0-9-]+\.)*radiojar\.com$/, /^radio\.xecod\.com$/, /^cdn-globecast\.akamaized\.net$/];

test('every radio station is unique, HTTPS, and on an allowlisted origin', () => {
  const sandbox = loadRadio();
  const stations = sandbox.NoorRadio.stations;
  assert.ok(stations.length >= 20);
  const ids = new Set();
  for (const s of stations) {
    assert.ok(s.id && !ids.has(s.id), 'duplicate/empty station id: ' + s.id);
    ids.add(s.id);
    assert.ok(s.ar && s.en, 'station must have Arabic and English names: ' + s.id);
    if (s.external) {
      assert.match(s.externalUrl, /^https:\/\//);
      continue;
    }
    const url = new URL(s.url);
    assert.equal(url.protocol, 'https:', s.id + ' must use HTTPS');
    assert.ok(ALLOWED_HOSTS.some((re) => re.test(url.hostname)), s.id + ' host not allowlisted: ' + url.hostname);
    if (s.fallbackUrl) {
      const fb = new URL(s.fallbackUrl);
      assert.equal(fb.protocol, 'https:');
      assert.ok(ALLOWED_HOSTS.some((re) => re.test(fb.hostname)), s.id + ' fallback host not allowlisted');
    }
  }
});

test('Saudi Quran radio exists once and is not duplicated', () => {
  const stations = loadRadio().NoorRadio.stations;
  const saudi = stations.filter((s) => s.id === 'saudi_quran' || /القرآن الكريم \(السعودية\)/.test(s.ar));
  assert.equal(saudi.length, 1);
  assert.equal(saudi[0].url, 'https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8');
});

test('Cairo Quran radio uses an audio-only HTTPS stream (no video track) so it keeps playing in background, with radiojar MP3 backup', () => {
  const stations = loadRadio().NoorRadio.stations;
  const cairo = stations.find((s) => s.id === 'quran_cairo');
  assert.ok(cairo);
  assert.equal(cairo.url, 'https://radio.xecod.com/station/quran-cairo');
  // البث الأساسي يجب ألا يكون HLS فيديو: WebView يوقف الوسائط ذات مسار الفيديو عند إخفاء الصفحة
  assert.ok(!/\.m3u8(\?|$)/i.test(cairo.url), 'Cairo primary must be audio-only, not a video HLS playlist');
  assert.equal(cairo.fallbackUrl, 'https://stream.radiojar.com/8s5u5tpdtwzuv');
  assert.ok(JSON.stringify(stations).includes('stream.radiojar.com/8s5u5tpdtwzuv'));
});

test('Saudi Sunnah channel is present with the exact required Arabic name and plays in-app via its HLS stream', () => {
  const stations = loadRadio().NoorRadio.stations;
  const sunna = stations.filter((s) => s.ar === 'قناة السنة النبوية السعودية');
  assert.equal(sunna.length, 1);
  assert.equal(sunna[0].id, 'sunna_saudi');
  assert.equal(sunna[0].external, undefined);
  assert.equal(sunna[0].externalUrl, undefined);
  assert.equal(sunna[0].url, 'https://cdn-globecast.akamaized.net/live/eds/saudi_sunnah/hls_roku/index.m3u8');
});

test('Khalid Al-Jaleel has an apex qurango fallback (backup host returns 520 for it)', () => {
  const st = loadRadio().NoorRadio.stations.find((s) => s.id === 'khalid_aljileel');
  assert.ok(st);
  assert.equal(st.url, 'https://backup.qurango.net/radio/khalid_aljileel');
  assert.equal(st.fallbackUrl, 'https://qurango.net/radio/khalid_aljileel');
});

test('radio runtime exposes bounded retry state and starts idle', () => {
  const sandbox = loadRadio();
  const state = sandbox.NoorRadio._state();
  assert.equal(state.status, 'idle');
  assert.equal(state.retryCount, 0);
  assert.equal(state.retrying, false);
  assert.equal(state.wantPlaying, false);
  assert.equal(typeof sandbox.NoorRadio.playStation, 'function');
  assert.equal(typeof sandbox.NoorRadio.pause, 'function');
  assert.equal(typeof sandbox.NoorRadio.stop, 'function');
});
