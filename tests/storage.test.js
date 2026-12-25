'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

function loadStorage() {
  const store = new Map();
  const logs = [];
  const sandbox = {
    console,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    setTimeout, clearTimeout
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'www/js/core/config.js'), 'utf8'), ctx);
  sandbox.Noor.Errors = { log: (scope, err) => logs.push({ scope, err: String(err && err.message || err) }) };
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'www/js/core/storage.js'), 'utf8'), ctx);
  return { sandbox, store, logs, S: sandbox.Noor.Storage };
}

test('migration upgrades old state without losing any existing field and does not mutate input', () => {
  const { S } = loadStorage();
  const old = { activeTab: 'quran', quran: { page: 42, lastRead: { surahId: 2, ayahNum: 255 } }, settings: { lang: 'en', prayerAdhan: false }, stats: { streak: 9 } };
  const frozenCopy = JSON.stringify(old);
  const res = S.migrate(old);
  assert.equal(res.migrated, true);
  assert.equal(res.from, 0);
  assert.equal(res.to, S.schemaVersion);
  assert.equal(JSON.stringify(old), frozenCopy, 'input state must not be mutated');
  assert.equal(res.state.activeTab, 'quran');
  assert.equal(res.state.quran.page, 42);
  assert.deepEqual(JSON.parse(JSON.stringify(res.state.quran.lastRead)), { surahId: 2, ayahNum: 255 });
  assert.equal(res.state.settings.lang, 'en');
  assert.equal(res.state.settings.prayerAdhan, false);
  assert.equal(res.state.settings.features.adhkar, true);
  assert.equal(res.state.update.autoCheck, true);
  assert.equal(res.state._schema, S.schemaVersion);
});

test('migration is idempotent and fixes invalid quran font size', () => {
  const { S } = loadStorage();
  const once = S.migrate({ quran: { fontSizeRem: 0 }, settings: {} });
  const twice = S.migrate(once.state);
  assert.equal(twice.migrated, false);
  assert.equal(once.state.quran.fontSizeRem, 1.8);
});

test('upgrade takes a backup before migration and backups are capped at 3', () => {
  const { S, store } = loadStorage();
  const raw = JSON.stringify({ activeTab: 'home' });
  const res = S.upgrade(JSON.parse(raw), raw);
  assert.equal(res.migrated, true);
  const backups = S.backups();
  assert.equal(backups.length, 1);
  assert.equal(backups[0].data, raw);
  assert.match(backups[0].label, /pre-migration-v0-to-v2/);

  for (let i = 0; i < 5; i++) S.pushBackup(JSON.stringify({ i }), 'manual');
  const after = S.backups();
  assert.equal(after.length, 3);
  assert.match(after[2].data, /"i":4/);
  assert.ok(store.get('noor_state_backup_v1'));
});

test('first run with no stored state does not create a fake backup', () => {
  const { S } = loadStorage();
  const res = S.upgrade({ settings: {} }, null);
  assert.equal(res.migrated, true);
  assert.equal(S.backups().length, 0);
});

test('export/import round-trips user state and rejects malformed backups', () => {
  const { S } = loadStorage();
  const state = { activeTab: 'adhkar', settings: { lang: 'ar', features: { adhkar: true } }, quran: { page: 7 }, _schema: S.schemaVersion, custom: [1, 2, 3] };
  const text = S.exportState(state);
  const imported = S.importState(text);
  assert.equal(imported.activeTab, 'adhkar');
  assert.equal(imported.quran.page, 7);
  assert.equal(JSON.stringify(imported.custom), '[1,2,3]');
  assert.equal(imported._schema, S.schemaVersion);

  assert.throws(() => S.importState('not json'), /غير صالح/);
  assert.throws(() => S.importState(JSON.stringify({ app: 'noor-tilawa', hello: 1 })), /لا يحتوي على بيانات/);
  assert.throws(() => S.importState(JSON.stringify([1, 2, 3])), /غير معروفة|لا يحتوي/);
});
