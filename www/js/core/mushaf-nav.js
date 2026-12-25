/* Noor Tilawa — منطق تنقّل المصحف (Mushaf navigation logic)
 * وحدة نقية قابلة للاختبار (Node + المتصفح) تحدد اتجاه الصفحة التالية/السابقة
 * مع مراعاة اتجاه الواجهة (RTL/LTR) واتجاه السحب، دون أي اعتماد على DOM.
 *
 * القواعد المعتمدة:
 *  - RTL (العربية): زر «التالية» على اليسار (chevron-left)، والتالية تدخل من الشمال (translateX(-14%)).
 *    لذا: ArrowLeft = التالية (+1)، ArrowRight = السابقة (-1)، والسحب لليمين (dx>0) = التالية.
 *  - LTR (الإنجليزية): زر «التالية» على اليمين، والتالية تدخل من اليمين (translateX(+14%)).
 *    لذا: ArrowLeft = السابقة (-1)، ArrowRight = التالية (+1)، والسحب لليسار (dx<0) = التالية.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    const Noor = (root.Noor = root.Noor || {});
    Noor.MushafNav = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const SWIPE_MIN_PX = 45;
  const SWIPE_MAX_SLOPE = 0.75; // |dy| يجب أن يكون أصغر من 75% من |dx|

  function clampPage(page, total) {
    const n = Math.floor(Number(page));
    const t = Math.max(1, Math.floor(Number(total)) || 1);
    if (!Number.isFinite(n)) return 1;
    return Math.max(1, Math.min(t, n));
  }

  function nextPage(page, total) { return clampPage(clampPage(page, total) + 1, total); }
  function prevPage(page, total) { return clampPage(clampPage(page, total) - 1, total); }

  /** إزاحة الصفحة حسب مفتاح لوحة المفاتيح (ArrowLeft/ArrowRight) واتجاه الواجهة. 0 لغير الأسهم. */
  function deltaForKey(key, isLtr) {
    if (key === 'ArrowLeft') return isLtr ? -1 : 1;
    if (key === 'ArrowRight') return isLtr ? 1 : -1;
    return 0;
  }

  /** إزاحة الصفحة حسب إيماءة السحب (dx = clientX_end - clientX_start). 0 إن كانت الإيماءة صغيرة/عمودية. */
  function deltaForSwipe(dx, dy, isLtr) {
    const ax = Math.abs(Number(dx) || 0);
    const ay = Math.abs(Number(dy) || 0);
    if (ax < SWIPE_MIN_PX || ay > ax * SWIPE_MAX_SLOPE) return 0;
    // RTL: السحب لليمين (dx>0) = التالية؛ LTR: السحب لليسار (dx<0) = التالية (مرآة تامة).
    return isLtr ? (dx < 0 ? 1 : -1) : (dx > 0 ? 1 : -1);
  }

  return { SWIPE_MIN_PX, clampPage, nextPage, prevPage, deltaForKey, deltaForSwipe };
});
