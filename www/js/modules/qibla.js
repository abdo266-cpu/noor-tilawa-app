/* نور التلاوة — بوصلة القبلة (NoorQibla)
 * - زاوية القبلة تُحسب من إحداثيات الموقع (المدينة المختارة في الإعدادات أو موقع GPS).
 * - البوصلة تعتمد على مستشعر الاتجاه (deviceorientationabsolute / webkitCompassHeading).
 * - عند غياب المستشعر نعرض زاوية القبلة من الشمال، وعند رفض إذن الموقع نعرض رسالة واضحة ونكمل بالمدينة المختارة.
 * يُعرّض: NoorQibla.{ start, stop, onTab, onLanguageChange, render }
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const L = (ar, en) => (Noor.i18n ? Noor.i18n.L(ar, en) : ar);
  const isEn = () => (Noor.i18n ? Noor.i18n.lang() === 'en' : false);
  const latDigits = (v) => (Noor.i18n ? Noor.i18n.latDigits(String(v)) : String(v));
  const dsp = (v) => (isEn() ? latDigits(v) : (typeof arDigits === 'function' ? arDigits(String(v)) : String(v)));
  const $ = (id) => document.getElementById(id);
  const save = () => { try { if (typeof saveState === 'function') saveState(); else if (Noor.App && Noor.App.save) Noor.App.save(); } catch {} };

  const KAABA = { lat: 21.4225, lon: 39.8262 };

  let active = false;
  let listening = false;
  let coords = null;        // { lat, lon, label }
  let heading = null;       // اتجاه الجهاز (درجة من الشمال) أو null إن لم يتوفر مستشعر
  let sensorSeen = false;
  let statusOverride = null; // { text, cls } رسائل مؤقتة (GPS/أذونات)
  let locating = false;

  const DIRS_AR = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'];
  const DIRS_EN = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
  function dirName(deg) {
    const i = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
    return isEn() ? DIRS_EN[i] : DIRS_AR[i];
  }

  function qiblaBearing(lat, lon) {
    const toRad = (d) => (d * Math.PI) / 180;
    const p1 = toRad(Number(lat) || 0);
    const p2 = toRad(KAABA.lat);
    const dl = toRad(KAABA.lon - (Number(lon) || 0));
    const x = Math.sin(dl) * Math.cos(p2);
    const y = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    const deg = (Math.atan2(x, y) * 180) / Math.PI;
    return ((deg % 360) + 360) % 360;
  }

  function buildTicks() {
    const g = $('qibla-ticks');
    if (!g || g.childNodes.length) return;
    const NS = 'http://www.w3.org/2000/svg';
    for (let deg = 0; deg < 360; deg += 10) {
      const major = deg % 30 === 0;
      const rad = ((deg - 90) * Math.PI) / 180;
      const outer = 114;
      const inner = major ? 100 : 107;
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', (120 + Math.cos(rad) * inner).toFixed(2));
      ln.setAttribute('y1', (120 + Math.sin(rad) * inner).toFixed(2));
      ln.setAttribute('x2', (120 + Math.cos(rad) * outer).toFixed(2));
      ln.setAttribute('y2', (120 + Math.sin(rad) * outer).toFixed(2));
      ln.setAttribute('class', major ? 'qd-tick is-major' : 'qd-tick');
      g.appendChild(ln);
    }
  }

  function readSavedLocation() {
    try {
      if (typeof prayerLoc === 'function') {
        const l = prayerLoc();
        if (l && Number.isFinite(Number(l.lat)) && Number.isFinite(Number(l.lon))) {
          return { lat: Number(l.lat), lon: Number(l.lon), label: l.label || '' };
        }
      }
    } catch {}
    return null;
  }

  function applyDial() {
    const rose = $('qibla-rose');
    const needle = $('qibla-needle');
    if (!coords) {
      if (rose) rose.style.transform = 'rotate(0deg)';
      if (needle) needle.style.transform = 'rotate(0deg)';
      return;
    }
    const bearing = qiblaBearing(coords.lat, coords.lon);
    const hasCompass = heading != null;
    if (rose) rose.style.transform = `rotate(${hasCompass ? (-heading).toFixed(1) : 0}deg)`;
    if (needle) needle.style.transform = `rotate(${(bearing - (hasCompass ? heading : 0)).toFixed(1)}deg)`;
  }

  function render() {
    buildTicks();
    const headingEl = $('qibla-heading');
    const statusEl = $('qibla-status');
    const locEl = $('qibla-loc-label');

    if (!coords) coords = readSavedLocation();
    applyDial();

    if (coords) {
      const bearing = qiblaBearing(coords.lat, coords.lon);
      const deg = Math.round(bearing);
      if (headingEl) headingEl.textContent = `${dsp(deg)}° ${dirName(bearing)}`;
      if (locEl) {
        const lblAr = coords.label || 'المدينة المختارة';
        const lblEn = (coords.label && Noor.i18n && Noor.i18n.t) ? (Noor.i18n.t(coords.label) || coords.label) : (coords.label || 'selected city');
        locEl.textContent = L(
          `الموقع: ${lblAr} (${dsp(Number(coords.lat).toFixed(2))}، ${dsp(Number(coords.lon).toFixed(2))})`,
          `Location: ${lblEn} (${latDigits(Number(coords.lat).toFixed(2))}, ${latDigits(Number(coords.lon).toFixed(2))})`
        );
      }
    } else {
      if (headingEl) headingEl.textContent = '—';
      if (locEl) locEl.textContent = '';
    }

    if (statusEl) {
      let text = '';
      let cls = '';
      if (locating) {
        text = L('جاري تحديد موقعك...', 'Determining your location...');
      } else if (statusOverride) {
        text = overrideText(statusOverride);
        cls = statusOverride.cls || '';
      } else if (!coords) {
        text = L('تعذر تحديد موقع — اختر مدينتك من الإعدادات أو استخدم موقعك الحالي (GPS).', 'Could not determine a location — choose your city in Settings or use your current location (GPS).');
        cls = 'is-error';
      } else if (heading != null) {
        text = L('البوصلة تعمل — أدر الجهاز حتى يشير السهم نحو الكعبة.', 'Compass active — rotate your device until the arrow points to the Kaaba.');
        cls = 'is-ok';
      } else {
        const deg = Math.round(qiblaBearing(coords.lat, coords.lon));
        text = L(
          `لا يوجد مستشعر اتجاه في هذا الجهاز — وجّه أعلى الجهاز نحو الشمال، فالقبلة على بُعد ${dsp(deg)}° من الشمال.`,
          `No orientation sensor on this device — point the top of the device toward North; the Qibla is ${latDigits(deg)}° from North.`
        );
      }
      statusEl.textContent = text;
      statusEl.className = `qibla-status ${cls}`.trim();
    }
  }

  function onOrientation(e) {
    if (!active) return;
    let h = null;
    try {
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading) && e.webkitCompassHeading >= 0) {
        h = e.webkitCompassHeading;
      } else if ((e.absolute === true || e.type === 'deviceorientationabsolute') && typeof e.alpha === 'number') {
        h = (360 - e.alpha) % 360;
      }
    } catch {}
    if (h == null || Number.isNaN(h)) return;
    sensorSeen = true;
    heading = ((h % 360) + 360) % 360;
    statusOverride = null;
    render();
  }

  function attachListeners() {
    if (listening) return;
    listening = true;
    global.addEventListener('deviceorientationabsolute', onOrientation, true);
    global.addEventListener('deviceorientation', onOrientation, true);
  }
  function detachListeners() {
    if (!listening) return;
    listening = false;
    global.removeEventListener('deviceorientationabsolute', onOrientation, true);
    global.removeEventListener('deviceorientation', onOrientation, true);
  }

  async function requestCompassPermission() {
    try {
      const DOE = global.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res !== 'granted') {
          statusOverride = { kind: 'compassDenied', cls: 'is-error' };
          render();
        }
      }
    } catch {}
  }

  function geoErrorMessage(err) {
    const code = err && Number(err.code);
    if (code === 1) {
      return L('الإذن بالوصول إلى الموقع مرفوض. يمكنك السماح به من إعدادات التطبيق أو المتصفح، أو استخدام المدينة المختارة في الإعدادات.', 'Location permission denied. You can allow it from the app or browser settings, or use the city selected in Settings.');
    }
    if (code === 2) {
      return L('خدمة تحديد الموقع (GPS) غير متاحة حاليًا — تأكد من تشغيلها أو استخدم المدينة المختارة في الإعدادات.', 'Location service (GPS) is currently unavailable — make sure it is on, or use the city selected in Settings.');
    }
    if (code === 3) {
      return L('انتهت مهلة تحديد الموقع — حاول مرة أخرى.', 'Location request timed out — please try again.');
    }
    return L('تعذر تحديد موقعك حاليًا — نستخدم المدينة المختارة في الإعدادات.', 'Could not determine your location — using the city selected in Settings.');
  }

  function overrideText(ov) {
    if (!ov) return '';
    if (ov.kind === 'compassDenied') return L('الإذن بمستشعر الاتجاه مرفوض — يمكنك اتباع زاوية القبلة من الشمال.', 'Orientation sensor permission denied — you can follow the Qibla angle from North.');
    if (ov.kind === 'noGeo') return L('جهازك أو متصفحك لا يدعم تحديد الموقع — نستخدم المدينة المختارة في الإعدادات.', 'Your device or browser does not support geolocation — using the city selected in Settings.');
    if (ov.kind === 'geo') return geoErrorMessage({ code: ov.code });
    return ov.text || '';
  }

  function useGps() {
    if (!global.navigator || !navigator.geolocation) {
      statusOverride = { kind: 'noGeo', cls: 'is-error' };
      render();
      return;
    }
    locating = true;
    statusOverride = null;
    render();
    try {
      navigator.geolocation.getCurrentPosition((pos) => {
        locating = false;
        const c = pos && pos.coords;
        if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) {
          statusOverride = { kind: 'geo', code: 0, cls: 'is-error' };
          render();
          return;
        }
        coords = { lat: c.latitude, lon: c.longitude, label: L('موقعي الحالي (GPS)', 'My current location (GPS)') };
        try {
          if (typeof state !== 'undefined' && state && state.prayer) {
            state.prayer.useGps = true;
            state.prayer.lat = c.latitude;
            state.prayer.lon = c.longitude;
            save();
          }
        } catch {}
        statusOverride = null;
        render();
      }, (err) => {
        locating = false;
        statusOverride = { kind: 'geo', code: err && err.code, cls: 'is-error' };
        // نُبقي زاوية المدينة المختارة معروضة
        if (!coords) coords = readSavedLocation();
        render();
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    } catch (err) {
      locating = false;
      statusOverride = { kind: 'geo', code: 0, cls: 'is-error' };
      render();
    }
  }

  function start() {
    buildTicks();
    active = true;
    // عند الدخول لأول مرة نقرأ الموقع المحفوظ (مدينة أو GPS سابق)
    if (!coords) coords = readSavedLocation();
    attachListeners();
    render();
  }
  function stop() {
    active = false;
    detachListeners();
  }

  function onTab(tab) {
    if (tab === 'qibla') start();
    else stop();
  }

  function onLanguageChange() { render(); }

  function bind() {
    const gpsBtn = $('qibla-gps-btn');
    if (gpsBtn) gpsBtn.addEventListener('click', () => { requestCompassPermission(); useGps(); });
    const locBtn = $('qibla-locate-btn');
    if (locBtn) locBtn.addEventListener('click', () => {
      requestCompassPermission();
      statusOverride = null;
      locating = false;
      coords = readSavedLocation();
      render();
    });
  }

  function init() {
    try {
      buildTicks();
      bind();
      coords = readSavedLocation();
      try {
        const tab = (typeof state !== 'undefined' && state && state.activeTab) || '';
        if (tab === 'qibla') start();
      } catch {}
    } catch (err) { try { console.warn('[Noor] qibla init:', err); } catch {} }
  }

  global.NoorQibla = {
    start,
    stop,
    onTab,
    onLanguageChange,
    render,
    _bearing: qiblaBearing,
    _state: () => ({ active, coords, heading, sensorSeen, statusOverride, locating }),
    _onOrientation: onOrientation,
    _useGps: useGps
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
