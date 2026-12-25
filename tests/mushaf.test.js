'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const NAV = require('../www/js/core/mushaf-nav.js');

const ROOT = path.resolve(__dirname, '..');
const TOTAL = 604;

test('page steps stay within 1..604 with no skipping or duplication', () => {
  assert.equal(NAV.clampPage(0, TOTAL), 1);
  assert.equal(NAV.clampPage(-5, TOTAL), 1);
  assert.equal(NAV.clampPage(605, TOTAL), 604);
  assert.equal(NAV.clampPage(NaN, TOTAL), 1);
  assert.equal(NAV.prevPage(1, TOTAL), 1);
  assert.equal(NAV.nextPage(TOTAL, TOTAL), TOTAL);

  let page = 1;
  const seen = new Set([page]);
  for (let i = 0; i < 2000; i++) {
    page = NAV.nextPage(page, TOTAL);
    seen.add(page);
  }
  assert.equal(seen.size, TOTAL, 'moving next through all pages must visit each page exactly once');
  assert.equal(page, TOTAL);

  page = TOTAL;
  for (let i = 0; i < 2000; i++) page = NAV.prevPage(page, TOTAL);
  assert.equal(page, 1);

  // first / middle / last
  assert.equal(NAV.nextPage(1, TOTAL), 2);
  assert.equal(NAV.nextPage(302, TOTAL), 303);
  assert.equal(NAV.prevPage(303, TOTAL), 302);
  assert.equal(NAV.nextPage(603, TOTAL), 604);
});

test('keyboard direction: RTL left arrow = next, LTR left arrow = previous', () => {
  assert.equal(NAV.deltaForKey('ArrowLeft', false), 1);
  assert.equal(NAV.deltaForKey('ArrowRight', false), -1);
  assert.equal(NAV.deltaForKey('ArrowLeft', true), -1);
  assert.equal(NAV.deltaForKey('ArrowRight', true), 1);
  assert.equal(NAV.deltaForKey('Enter', false), 0);
  assert.equal(NAV.deltaForKey('Enter', true), 0);
});

test('swipe direction: RTL swipe right = next, LTR swipe left = next; vertical/short gestures ignored', () => {
  // RTL: السحب لليمين (dx>0) = التالية، ولليسار = السابقة
  assert.equal(NAV.deltaForSwipe(120, 10, false), 1, 'RTL swipe right = next');
  assert.equal(NAV.deltaForSwipe(-120, 10, false), -1, 'RTL swipe left = previous');
  // LTR: مرآة — السحب لليسار (dx<0) = التالية، ولليمين = السابقة
  assert.equal(NAV.deltaForSwipe(-120, 10, true), 1, 'LTR swipe left = next');
  assert.equal(NAV.deltaForSwipe(120, 10, true), -1, 'LTR swipe right = previous');
  for (const ltr of [false, true]) {
    assert.equal(NAV.deltaForSwipe(20, 0, ltr), 0, 'short swipe ignored');
    assert.equal(NAV.deltaForSwipe(-20, 0, ltr), 0, 'short swipe ignored');
    assert.equal(NAV.deltaForSwipe(100, 200, ltr), 0, 'vertical swipe ignored');
  }
});

test('index.html uses the tested navigation module and semantic prev/next buttons', () => {
  const html = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
  assert.match(html, /<script src="js\/core\/mushaf-nav\.js"><\/script>/);
  assert.match(html, /Noor\.MushafNav\.deltaForKey\(e\.key, isLtrUi\(\)\)/);
  assert.match(html, /Noor\.MushafNav\.deltaForSwipe\(dx, dy, isLtrUi\(\)\)/);
  assert.match(html, /#mushaf-prev-btn, \[data-mushaf-prev\]'\)\.forEach\(\(btn\) => \{\s*btn\.addEventListener\('click', \(\) => changeMushafPage\(-1\)\)/);
  assert.match(html, /#mushaf-next-btn, \[data-mushaf-next\]'\)\.forEach\(\(btn\) => \{\s*btn\.addEventListener\('click', \(\) => changeMushafPage\(1\)\)/);
});

test('page animations match swipe direction: next slides in from left in RTL and from right in LTR', () => {
  const css = fs.readFileSync(path.join(ROOT, 'www', 'css', 'noor-pro.css'), 'utf8');
  assert.match(css, /@keyframes mushafTurnNextRtl \{ from \{[^}]*translateX\(-14%\)/);
  assert.match(css, /@keyframes mushafTurnNextLtr \{ from \{[^}]*translateX\(14%\)/);
});

test('side buttons mirror in LTR: next stays on the left in RTL and on the right in LTR', () => {
  const css = fs.readFileSync(path.join(ROOT, 'www', 'css', 'noor-pro.css'), 'utf8');
  // RTL default: prev right, next left
  assert.match(css, /\.page-side-btn\[data-mushaf-prev\] \{ right: max\(14px, calc\(50% - 400px\)\); \}/);
  assert.match(css, /\.page-side-btn\[data-mushaf-next\] \{ left: max\(14px, calc\(50% - 400px\)\); \}/);
  // LTR mirror: prev left, next right
  assert.match(css, /html\[dir="ltr"\] \.page-side-btn\[data-mushaf-prev\] \{ right: auto; left: max\(14px, calc\(50% - 400px\)\); \}/);
  assert.match(css, /html\[dir="ltr"\] \.page-side-btn\[data-mushaf-next\] \{ left: auto; right: max\(14px, calc\(50% - 400px\)\); \}/);
});
