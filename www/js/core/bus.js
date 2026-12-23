/* Noor Tilawa — Core event bus (ناقل الأحداث) — فصل بين الوحدات دون ترابط مباشر */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const listeners = new Map();

  Noor.Bus = {
    on(event, fn) {
      if (typeof fn !== 'function') return () => {};
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(fn);
      return () => Noor.Bus.off(event, fn);
    },
    off(event, fn) {
      const set = listeners.get(event);
      if (set) set.delete(fn);
    },
    emit(event, payload) {
      const set = listeners.get(event);
      if (!set) return;
      set.forEach((fn) => {
        try { fn(payload); } catch (err) { try { Noor.Errors && Noor.Errors.log('bus:' + event, err); } catch {} }
      });
    }
  };
})(window);
