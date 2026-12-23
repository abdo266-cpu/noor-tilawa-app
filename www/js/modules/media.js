/*
 * نور التلاوة — ربط التشغيل بإشعار الميديا الأصلية (Android MediaStyle + MediaSession)
 * يراقب عناصر الصوت الثلاثة (تلاوة السور / الإذاعة / التلاوات المحفوظة) ويُرسل الاسم والحالة
 * إلى الإضافة الأصلية cordova-plugin-noor-media، ويستقبل أوامر أزرار الإشعار وشاشة القفل.
 * في المتصفح (بدون Cordova) يعمل كوحدة صامتة بلا أخطاء.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const L = (ar, en) => (Noor.i18n && Noor.i18n.L ? Noor.i18n.L(ar, en) : ar);
  const isEn = () => (Noor.i18n && Noor.i18n.lang ? Noor.i18n.lang() === 'en' : false);
  const $ = (id) => document.getElementById(id);

  let bound = false;
  let nativeInited = false;
  let activeEl = null;
  let visible = false;
  let playing = false;
  let permissionAsked = false;
  let pauseTimer = 0;

  const nativeApi = () => global.NoorMediaNative || null;
  const surahList = () => (typeof SURAHS !== 'undefined' && Array.isArray(SURAHS) ? SURAHS : []);
  const surahName = (id) => {
    const su = surahList().find((s) => Number(s.id) === Number(id));
    return isEn() ? (Noor.i18n && Noor.i18n.surahEn ? Noor.i18n.surahEn(Number(id)) : ('Surah ' + id)) : (su ? su.name : '');
  };
  const radioEl = () => $('radio-audio');
  const surahEl = () => $('surah-audio-player');
  const offlineEl = () => $('offline-audio');
  const isRadio = (el) => el && el === radioEl();
  const isSurah = (el) => el && el === surahEl();
  const isOffline = (el) => el && el === offlineEl();

  function stationName(id) {
    const list = (global.NoorRadio && Array.isArray(global.NoorRadio.stations)) ? global.NoorRadio.stations : [];
    const st = list.find((s) => s.id === id);
    if (!st) return L('الإذاعة القرآنية', 'Quran Radio');
    return isEn() ? st.en : st.ar;
  }

  function sourceInfo(el) {
    if (isSurah(el)) {
      const id = Number(el.getAttribute('data-surah')) || 1;
      const name = surahName(id);
      return {
        title: isEn() ? `Surah ${name}` : `سورة ${name}`.trim(),
        subtitle: isEn() ? 'Reciter: Mishary Rashid Alafasy' : 'القارئ: مشاري راشد العفاسي',
        canNext: true,
        canPrev: true
      };
    }
    if (isRadio(el)) {
      const st = global.NoorRadio && global.NoorRadio._state ? global.NoorRadio._state() : null;
      return {
        title: stationName(st && st.current),
        subtitle: L('بث مباشر • نور التلاوة', 'Live radio • Noor Tilawa'),
        canNext: false,
        canPrev: false
      };
    }
    if (isOffline(el)) {
      return {
        title: el.dataset.mediaTitle || L('تلاوة', 'Recitation'),
        subtitle: el.dataset.mediaSubtitle || L('تلاوة محفوظة • نور التلاوة', 'Offline recitation • Noor Tilawa'),
        canNext: false,
        canPrev: false
      };
    }
    return { title: L('نور التلاوة', 'Noor Tilawa'), subtitle: '', canNext: false, canPrev: false };
  }

  function ensurePermission() {
    if (permissionAsked) return;
    permissionAsked = true;
    const api = nativeApi();
    if (api && api.ensurePermission) {
      try {
        api.ensurePermission(() => {
          // بعد منح إذن الإشعارات (أندرويد 13+) نعيد إرسال الحالة الحالية حتى يظهر الإشعار فورًا
          if (visible && activeEl) push(playing);
        });
      } catch (_) {}
    }
  }

  function push(nextPlaying) {
    if (!activeEl) return;
    const info = sourceInfo(activeEl);
    playing = !!nextPlaying;
    if (!playing && !visible) return;
    visible = true;
    ensurePermission();
    const api = nativeApi();
    if (api && api.update) {
      try {
        api.update({
          title: info.title,
          subtitle: info.subtitle,
          playing,
          canNext: !!info.canNext,
          canPrev: !!info.canPrev
        });
      } catch (_) {}
    }
  }

  function hideNative() {
    visible = false;
    playing = false;
    const api = nativeApi();
    if (api && api.stop) {
      try { api.stop(); } catch (_) {}
    }
  }

  function clearPauseTimer() {
    if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = 0; }
  }

  function schedulePauseCheck(el) {
    clearPauseTimer();
    pauseTimer = setTimeout(() => {
      pauseTimer = 0;
      if (activeEl !== el) return;
      if (isRadio(el)) {
        const st = global.NoorRadio && global.NoorRadio._state ? global.NoorRadio._state() : null;
        const status = st && st.status;
        if (status === 'stopped' || status === 'idle' || status === 'error' || status === 'offline') {
          activeEl = null;
          hideNative();
        } else if (status === 'paused') {
          push(false);
        } else if (el.paused) {
          push(false);
        }
        return;
      }
      if (isOffline(el) && !el.getAttribute('src')) {
        activeEl = null;
        hideNative();
        return;
      }
      if (el.paused) push(false);
    }, 140);
  }

  function playSurahId(id, autoplay) {
    const el = surahEl();
    if (!el) return;
    const n = Math.max(1, Math.min(114, Number(id) || 1));
    const padded = String(n).padStart(3, '0');
    el.setAttribute('data-surah', padded);
    el.src = `https://server8.mp3quran.net/afs/${padded}.mp3`;
    const nameEl = $('audio-surah-name');
    if (nameEl) {
      const name = surahName(n);
      if (name) nameEl.textContent = name;
    }
    activeEl = el;
    clearPauseTimer();
    if (autoplay !== false) {
      try {
        const p = el.play();
        if (p && p.catch) p.catch(() => {});
      } catch (_) {}
      push(true);
    }
  }

  function stepSurah(delta) {
    const el = surahEl();
    if (!el) return;
    const cur = Number(el.getAttribute('data-surah')) || 1;
    const next = cur + delta;
    const wrapped = next < 1 ? 114 : (next > 114 ? 1 : next);
    playSurahId(wrapped, true);
  }

  function handleAction(ev) {
    const action = ev && typeof ev === 'object' ? ev.action : ev;
    if (!action) return;
    if (action === 'stop') {
      const el = activeEl;
      if (isRadio(el) && global.NoorRadio && global.NoorRadio.stop) {
        try { global.NoorRadio.stop(); } catch (_) {}
      } else if (isOffline(el) && global.NoorExtras && global.NoorExtras.stopOfflineAudio) {
        try { global.NoorExtras.stopOfflineAudio(); } catch (_) {}
      } else if (el) {
        try { el.pause(); } catch (_) {}
        try { if (Number.isFinite(el.duration)) el.currentTime = 0; } catch (_) {}
      }
      activeEl = null;
      hideNative();
      return;
    }
    if (action === 'next' || action === 'prev') {
      if (isSurah(activeEl)) stepSurah(action === 'next' ? 1 : -1);
      return;
    }
    if (action === 'pause') {
      if (isRadio(activeEl)) {
        const st = global.NoorRadio && global.NoorRadio._state ? global.NoorRadio._state() : null;
        if (st && (st.status === 'playing' || st.status === 'connecting') && global.NoorRadio.pause) {
          try { global.NoorRadio.pause(); } catch (_) {}
        }
      } else if (activeEl) {
        try { activeEl.pause(); } catch (_) {}
      }
      return;
    }
    if (action === 'play') {
      if (isRadio(activeEl)) {
        const st = global.NoorRadio && global.NoorRadio._state ? global.NoorRadio._state() : null;
        const id = st && st.current;
        if (id && (!st.status || st.status !== 'playing') && global.NoorRadio.playStation) {
          try { global.NoorRadio.playStation(id); } catch (_) {}
        }
      } else if (activeEl) {
        try {
          const p = activeEl.play();
          if (p && p.catch) p.catch(() => {});
        } catch (_) {}
      }
    }
  }

  function onNativeEvent(ev) {
    try { handleAction(ev); } catch (err) { try { console.warn('[Noor] media action:', err); } catch (_) {} }
  }

  function bind() {
    const els = [surahEl(), radioEl(), offlineEl()].filter(Boolean);
    els.forEach((el) => {
      el.addEventListener('play', () => {
        activeEl = el;
        clearPauseTimer();
      });
      el.addEventListener('playing', () => {
        activeEl = el;
        clearPauseTimer();
        push(true);
      });
      el.addEventListener('pause', () => {
        if (activeEl !== el) return;
        schedulePauseCheck(el);
      });
      el.addEventListener('ended', () => {
        if (activeEl !== el) return;
        activeEl = null;
        clearPauseTimer();
        hideNative();
      });
      el.addEventListener('error', () => {
        if (activeEl === el) schedulePauseCheck(el);
      });
    });
    document.addEventListener('play', (e) => {
      const el = e.target;
      if (el === surahEl() || el === radioEl() || el === offlineEl()) {
        activeEl = el;
        clearPauseTimer();
      }
    }, true);
  }

  function init() {
    if (!bound && surahEl() && radioEl() && offlineEl()) {
      bound = true;
      bind();
    }
    if (nativeInited) return;
    const api = nativeApi();
    if (api && api.init) {
      nativeInited = true;
      try { api.init(onNativeEvent); } catch (err) { nativeInited = false; try { console.warn('[Noor] media init:', err); } catch (_) {} }
    }
  }

  // إذا حُمّلت الوحدة بعد جاهزية الصفحة نربط الأحداث فورًا، ونعيد محاولة ربط الجسر الأصلي حتى يجهز Cordova
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  document.addEventListener('deviceready', init);
  let initTries = 0;
  const initTimer = setInterval(() => {
    init();
    if (nativeInited || ++initTries > 40) clearInterval(initTimer);
  }, 150);
  setTimeout(init, 60);

  global.NoorMedia = {
    init,
    _state: () => ({
      active: activeEl ? activeEl.id : null,
      playing,
      visible,
      info: activeEl ? sourceInfo(activeEl) : null
    }),
    _handleAction: handleAction,
    _playSurahId: playSurahId
  };
})(window);
