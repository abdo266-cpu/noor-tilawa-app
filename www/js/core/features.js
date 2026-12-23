/* Noor Tilawa — Core features registry (سجل الميزات)
 * أي قسم/ميزة جديدة يمكن تسجيلها هنا ثم تفعيلها أو تعطيلها من «مركز النظام».
 * مثال:
 *   Noor.Features.register({ id: 'radio', title: 'إذاعة القرآن', tab: 'radio', enabledByDefault: false });
 * ثم أضف زر تنقل data-nav="radio" وقسمًا id="view-radio" ووظيفة عرض renderRadio داخل التطبيق.
 * إن كان للأصل tab فإن تعطيله يخفي أزرار التنقل ويمنع فتح الصفحة تلقائيًا.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const registry = new Map();
  let io = { getState: null, save: null, onChange: null }; // io = جسر التطبيق (state/save)

  function featureState(id) {
    try {
      const st = io.getState && io.getState();
      const map = st && st.settings && st.settings.features;
      if (map && Object.prototype.hasOwnProperty.call(map, id)) return Boolean(map[id]);
    } catch {}
    const def = registry.get(id);
    return def ? def.enabledByDefault !== false : false;
  }

  Noor.Features = {
    /** يربط السجل بحالة التطبيق (يُستدعى مرة واحدة من index.html). */
    configure(bridge) { io = Object.assign(io, bridge || {}); },

    register(def) {
      if (!def || !def.id) throw new Error('Feature requires id');
      registry.set(def.id, Object.assign({ enabledByDefault: true }, def));
      if (io.getState) Noor.Features.applyNav();
      return Noor.Features;
    },

    get(id) { return registry.get(id) || null; },
    all() { return Array.from(registry.values()); },
    isEnabled(id) { return featureState(id); },

    /** أي تبويب غير مسجّل (الرئيسية/المصحف/الإعدادات) يُعتبر أساسيًا ومفعّلًا دائمًا. */
    isTabEnabled(tab) {
      for (const def of registry.values()) {
        if (def.tab === tab) return featureState(def.id);
      }
      return true;
    },

    setEnabled(id, on) {
      if (!registry.has(id)) return false;
      let st = null;
      try { st = io.getState && io.getState(); } catch {}
      if (st) {
        st.settings = st.settings || {};
        st.settings.features = Object.assign({}, Noor.Config.features, st.settings.features || {});
        st.settings.features[id] = Boolean(on);
      }
      try { io.save && io.save(); } catch {}
      Noor.Features.applyNav();
      Noor.Bus.emit('features:changed', { id, enabled: Boolean(on) });
      try { if (io.onChange) io.onChange(id, Boolean(on)); } catch {}
      return true;
    },

    /** يخفي/يظهر أزرار التنقل المرتبطة بالميزات المعطلة ويضبط أعمدة الشريط السفلي. */
    applyNav() {
      try {
        const tabs = new Map();
        registry.forEach((def) => { if (def.tab) tabs.set(def.tab, featureState(def.id)); });
        global.document.querySelectorAll('[data-nav]').forEach((el) => {
          const tab = el.getAttribute('data-nav');
          if (!tabs.has(tab)) return;
          const on = tabs.get(tab);
          el.hidden = !on;
          if (on) el.removeAttribute('hidden');
        });
        const inner = global.document.querySelector('.bottom-nav-inner');
        if (inner) {
          const visible = Array.from(inner.children).filter((c) => !c.hidden).length;
          if (visible > 0) inner.style.gridTemplateColumns = `repeat(${visible}, minmax(0, 1fr))`;
        }
      } catch {}
    }
  };
})(window);
