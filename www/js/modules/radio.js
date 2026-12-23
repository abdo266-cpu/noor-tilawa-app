/* نور التلاوة — الإذاعة القرآنية (NoorRadio)
 * بث مباشر عبر الإنترنت فقط (باقي التطبيق يبقى يعمل بدون إنترنت).
 * إذاعات: القرآن الكريم (السعودية)، تراتيل، سكينة، التفسير، التفسير الميسر، أذكار الصباح/المساء، وتلاوات قراء.
 * يُعرّض: NoorRadio.{ render, onTab, pause, stop, playStation, stations }
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const L = (ar, en) => (Noor.i18n ? Noor.i18n.L(ar, en) : ar);
  const isEn = () => (Noor.i18n ? Noor.i18n.lang() === 'en' : false);
  const latDigits = (v) => (Noor.i18n ? Noor.i18n.latDigits(String(v)) : String(v));
  const dsp = (v) => (isEn() ? latDigits(v) : (typeof arDigits === 'function' ? arDigits(String(v)) : String(v)));
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const qg = (slug) => `https://backup.qurango.net/radio/${slug}`;
  const PREFS_KEY = 'noor_radio_v1';

  const CATS = [
    { id: 'quran', ar: 'إذاعات القرآن الكريم', en: 'Quran Radio Stations' },
    { id: 'reciters', ar: 'تلاوات القراء', en: 'Reciters' },
    { id: 'tafsir', ar: 'التفسير', en: 'Tafsir' },
    { id: 'adhkar', ar: 'الأذكار والرقائق', en: 'Adhkar & Reflections' }
  ];

  const STATIONS = [
    { id: 'saudi_quran', cat: 'quran', ar: 'إذاعة القرآن الكريم (السعودية)', en: 'Quran Radio (Saudi Arabia)', url: 'https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8' },
    { id: 'quran_cairo', cat: 'quran', ar: 'إذاعة القرآن الكريم - القاهرة', en: 'Quran Radio – Cairo', url: 'https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eDj2EPG1TJSZ96I3501GHL8PEQn19iEPIDOufl8yq2RY/a_8zddwpw4qxwk.m3u8' },
    { id: 'tarateel', cat: 'quran', ar: 'إذاعة تراتيل', en: 'Tarateel Radio', url: qg('tarateel') },
    { id: 'sakeenah', cat: 'quran', ar: 'إذاعة سكينة', en: 'Sakeenah Radio', url: qg('sakeenah') },
    { id: 'tafseer', cat: 'tafsir', ar: 'إذاعة التفسير', en: 'Tafsir Radio', url: qg('tafseer') },
    { id: 'mukhtasartafsir', cat: 'tafsir', ar: 'إذاعة التفسير الميسر', en: 'Simplified Tafsir Radio', url: qg('mukhtasartafsir') },
    { id: 'athkar_sabah', cat: 'adhkar', ar: 'إذاعة أذكار الصباح', en: 'Morning Adhkar Radio', url: qg('athkar_sabah') },
    { id: 'athkar_masa', cat: 'adhkar', ar: 'إذاعة أذكار المساء', en: 'Evening Adhkar Radio', url: qg('athkar_masa') },
    { id: 'abdulbasit_abdulsamad', cat: 'reciters', ar: 'عبد الباسط عبد الصمد', en: 'Abdul Basit Abdul Samad', url: qg('abdulbasit_abdulsamad') },
    { id: 'abdulrahman_alsudaes', cat: 'reciters', ar: 'عبد الرحمن السديس', en: 'Abdulrahman Al-Sudais', url: qg('abdulrahman_alsudaes') },
    { id: 'saud_alshuraim', cat: 'reciters', ar: 'سعود الشريم', en: 'Saud Al-Shuraim', url: qg('saud_alshuraim') },
    { id: 'yasser_aldosari', cat: 'reciters', ar: 'ياسر الدوسري', en: 'Yasser Al-Dosari', url: qg('yasser_aldosari') },
    { id: 'maher', cat: 'reciters', ar: 'ماهر المعيقلي', en: 'Maher Al-Muaiqly', url: qg('maher') },
    { id: 'saad_alghamdi', cat: 'reciters', ar: 'سعد الغامدي', en: 'Saad Al-Ghamdi', url: qg('saad_alghamdi') },
    { id: 'ali_jaber', cat: 'reciters', ar: 'علي جابر', en: 'Ali Jaber', url: qg('ali_jaber') },
    { id: 'nasser_alqatami', cat: 'reciters', ar: 'ناصر القطامي', en: 'Nasser Al-Qatami', url: qg('nasser_alqatami') },
    { id: 'abdullah_aljohany', cat: 'reciters', ar: 'عبد الله الجهني', en: 'Abdullah Al-Juhany', url: qg('abdullah_aljohany') },
    { id: 'mohammed_ayyub', cat: 'reciters', ar: 'محمد أيوب', en: 'Muhammad Ayyub', url: qg('mohammed_ayyub') },
    { id: 'mohammed_siddiq_alminshawi', cat: 'reciters', ar: 'محمد صديق المنشاوي', en: 'Mohamed Siddiq Al-Minshawi', url: qg('mohammed_siddiq_alminshawi') },
    { id: 'mahmoud_khalil_alhussary', cat: 'reciters', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Hussary', url: qg('mahmoud_khalil_alhussary') },
    { id: 'khalid_aljileel', cat: 'reciters', ar: 'خالد الجليل', en: 'Khalid Al-Jalil', url: qg('khalid_aljileel') }
  ];

  let current = null;          // المحطة المختارة
  let status = 'idle';         // idle | connecting | playing | paused | stopped | offline | error
  let volume = 85;
  let connectTimer = 0;
  let bound = false;
  let suppressPauseStatus = false;
  let hls = null;              // نسخة hls.js الحالية لبث HLS (m3u8)

  const audioEl = () => $('radio-audio');
  const stationName = (s) => (isEn() ? s.en : s.ar);
  const stationById = (id) => STATIONS.find((s) => s.id === id) || null;
  const isHlsUrl = (u) => /\.m3u8(\?|$)/i.test(String(u || ''));
  const canUseHlsJs = () => Boolean(global.Hls && typeof global.Hls.isSupported === 'function' && global.Hls.isSupported());

  function destroyHls() {
    if (!hls) return;
    const h = hls;
    hls = null;
    try { if (typeof h.stopLoad === 'function') h.stopLoad(); } catch {}
    try { if (typeof h.detachMedia === 'function') h.detachMedia(); } catch {}
    try { h.destroy(); } catch {}
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p && Number.isFinite(Number(p.volume))) volume = Math.max(0, Math.min(100, Number(p.volume)));
      if (p && p.stationId) current = stationById(p.stationId);
    } catch {}
  }
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ stationId: current ? current.id : '', volume })); } catch {}
  }

  function statusInfo() {
    switch (status) {
      case 'connecting': return { text: L('جاري الاتصال بالمحطة...', 'Connecting to the station...'), cls: '' };
      case 'playing': return { text: L('يعمل الآن — بث مباشر', 'Now playing — live stream'), cls: 'is-live' };
      case 'paused': return { text: L('متوقف مؤقتًا — اضغط تشغيل للمتابعة', 'Paused — press Play to resume'), cls: '' };
      case 'stopped': return { text: L('تم إيقاف الإذاعة — اضغط تشغيل للاستماع مرة أخرى', 'Radio stopped — press Play to listen again'), cls: '' };
      case 'offline': return { text: L('لا يوجد اتصال بالإنترنت. تحتاج اتصالًا لتشغيل الإذاعة، وباقي التطبيق يعمل بدون إنترنت.', 'No internet connection. You need a connection to play the radio; the rest of the app works offline.'), cls: 'is-error' };
      case 'error': return { text: L('تعذر الاتصال بالمحطة — تحقق من الاتصال بالإنترنت أو اختر محطة أخرى.', 'Could not connect to the station — check your internet connection or pick another station.'), cls: 'is-error' };
      default: return { text: current ? L('جاهزة للتشغيل — اضغط تشغيل', 'Ready — press Play') : L('اختر إذاعة من القائمة وابدأ الاستماع', 'Pick a station from the list and start listening'), cls: '' };
    }
  }

  function updateNowUI() {
    const nameEl = $('radio-now-name');
    const statusEl = $('radio-now-status');
    const wrap = $('radio-now');
    const toggleLabel = $('radio-toggle-label');
    const toggleBtn = $('radio-toggle-btn');
    const stopBtn = $('radio-stop-btn');
    if (nameEl) {
      nameEl.setAttribute('data-station', '1');
      nameEl.textContent = current ? stationName(current) : L('لم يتم اختيار محطة', 'No station selected');
    }
    if (statusEl) {
      const info = statusInfo();
      statusEl.textContent = info.text;
      statusEl.className = `radio-status ${info.cls}`.trim();
    }
    const isPlaying = status === 'playing' || status === 'connecting';
    if (wrap) wrap.classList.toggle('is-playing', status === 'playing');
    if (toggleBtn) toggleBtn.disabled = !current;
    if (stopBtn) stopBtn.disabled = !current;
    if (toggleLabel) toggleLabel.textContent = isPlaying ? L('إيقاف مؤقت', 'Pause') : L('تشغيل', 'Play');
    // أيقونة زر التشغيل/الإيقاف المؤقت
    if (toggleBtn) {
      const use = toggleBtn.querySelector('use');
      if (use) use.setAttribute('href', isPlaying ? '#ic-stop' : '#ic-play');
    }
  }

  function renderStations() {
    const box = $('radio-stations');
    if (!box) return;
    let html = '';
    CATS.forEach((cat) => {
      const list = STATIONS.filter((s) => s.cat === cat.id);
      if (!list.length) return;
      html += `<div class="radio-cat-group" data-radio-cat="${cat.id}">
        <span class="radio-cat-title">${esc(isEn() ? cat.en : cat.ar)}</span>
        ${list.map((s) => {
          const active = current && current.id === s.id;
          const playing = active && status === 'playing';
          return `<button type="button" class="radio-station${active ? ' is-active' : ''}${playing ? ' is-playing' : ''}" data-station-id="${esc(s.id)}" aria-pressed="${active ? 'true' : 'false'}">
            <span class="radio-station-icon"><svg class="icon"><use href="#ic-audio"/></svg></span>
            <span class="radio-station-name">${esc(stationName(s))}</span>
            <span class="radio-eq" aria-hidden="true"><span></span><span></span><span></span></span>
          </button>`;
        }).join('')}
      </div>`;
    });
    box.innerHTML = html;
    const count = $('radio-count');
    if (count) count.textContent = L(`${dsp(STATIONS.length)} إذاعة`, `${latDigits(STATIONS.length)} stations`);
  }

  function render() {
    loadIfNeeded();
    renderStations();
    const vol = $('radio-volume');
    if (vol && document.activeElement !== vol) vol.value = String(volume);
    const a = audioEl();
    if (a) {
      try { a.volume = Math.max(0, Math.min(1, volume / 100)); } catch {}
    }
    updateNowUI();
  }

  function clearConnectTimer() { if (connectTimer) { clearTimeout(connectTimer); connectTimer = 0; } }

  function setStatus(next) {
    status = next;
    updateNowUI();
    renderStations();
  }

  function playStation(st) {
    const a = audioEl();
    if (!a || !st) return;
    if (global.navigator && navigator.onLine === false) {
      current = st;
      savePrefs();
      setStatus('offline');
      return;
    }
    current = st;
    savePrefs();
    clearConnectTimer();
    destroyHls();
    // إيقاف أي صوت آخر داخل التطبيق (تلاوات أوفلاين/أذان/سور)
    try {
      document.querySelectorAll('audio').forEach((el) => {
        if (el === a) return;
        try { if (!el.paused) el.pause(); } catch {}
      });
    } catch {}
    try { if (window.NoorExtras && NoorExtras.stopOfflineAudio) NoorExtras.stopOfflineAudio(); } catch {}
    setStatus('connecting');
    const useHlsJs = isHlsUrl(st.url) && canUseHlsJs();
    const failPlayback = () => {
      clearConnectTimer();
      destroyHls();
      if (status === 'connecting' || status === 'playing') {
        setStatus(global.navigator && navigator.onLine === false ? 'offline' : 'error');
      }
    };
    const startPlayback = () => {
      a.volume = Math.max(0, Math.min(1, volume / 100));
      const p = a.play();
      if (p && p.catch) {
        p.catch((err) => {
          if (err && err.name === 'AbortError') return;
          failPlayback();
        });
      }
    };
    try {
      if (useHlsJs) {
        // بث HLS (m3u8) عبر hls.js المحلي فوق HTTPS — بدون أي redirect إلى HTTP أو mixed content
        const Hls = global.Hls;
        hls = new Hls({ enableWorker: false, lowLatencyMode: false, backBufferLength: 30, maxBufferLength: 30 });
        hls.on(Hls.Events.MANIFEST_PARSED, () => { try { startPlayback(); } catch { failPlayback(); } });
        hls.on(Hls.Events.ERROR, (evt, data) => { if (data && data.fatal) failPlayback(); });
        hls.attachMedia(a);
        hls.loadSource(st.url);
      } else {
        a.src = st.url;
        startPlayback();
      }
    } catch (err) {
      failPlayback();
      return;
    }
    connectTimer = setTimeout(() => {
      connectTimer = 0;
      if (status === 'connecting' && a.readyState < 2) {
        try { a.pause(); } catch {}
        destroyHls();
        setStatus(global.navigator && navigator.onLine === false ? 'offline' : 'error');
      }
    }, useHlsJs ? 20000 : 14000);
  }

  function pause() {
    const a = audioEl();
    if (!a) return;
    clearConnectTimer();
    if (!a.paused) {
      try { a.pause(); } catch {}
    }
    if (status === 'playing' || status === 'connecting') setStatus('paused');
  }

  function stop() {
    const a = audioEl();
    if (!a) return;
    clearConnectTimer();
    destroyHls();
    suppressPauseStatus = true;
    try { a.pause(); a.removeAttribute('src'); a.load(); } catch {}
    suppressPauseStatus = false;
    if (current) setStatus('stopped'); else { status = 'idle'; updateNowUI(); }
  }

  function togglePlay() {
    const a = audioEl();
    if (!current || !a) return;
    if (status === 'playing' || status === 'connecting') { pause(); return; }
    if (status === 'offline' && global.navigator && navigator.onLine === false) { updateNowUI(); return; }
    playStation(current);
  }

  function bind() {
    if (bound) return;
    bound = true;
    loadPrefs();
    const a = audioEl();
    const stations = $('radio-stations');
    if (stations) {
      stations.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-station-id]');
        if (!btn) return;
        const st = stationById(btn.dataset.stationId);
        if (!st) return;
        // الضغط على المحطة الحالية أثناء التشغيل يوقف مؤقتًا
        if (current && current.id === st.id && (status === 'playing' || status === 'connecting')) { pause(); return; }
        playStation(st);
      });
    }
    const toggle = $('radio-toggle-btn');
    if (toggle) toggle.addEventListener('click', togglePlay);
    const stopBtn = $('radio-stop-btn');
    if (stopBtn) stopBtn.addEventListener('click', stop);
    const vol = $('radio-volume');
    if (vol) {
      vol.value = String(volume);
      const applyVol = () => {
        volume = Math.max(0, Math.min(100, Number(vol.value) || 0));
        if (a) { try { a.volume = Math.max(0, Math.min(1, volume / 100)); } catch {} }
        savePrefs();
      };
      vol.addEventListener('input', applyVol);
      vol.addEventListener('change', applyVol);
    }
    if (a) {
      a.addEventListener('playing', () => { clearConnectTimer(); setStatus('playing'); });
      a.addEventListener('waiting', () => { if (status === 'playing' || status === 'connecting') { setStatus('connecting'); } });
      a.addEventListener('pause', () => {
        clearConnectTimer();
        if (suppressPauseStatus) return;
        if (status === 'playing' || status === 'connecting') setStatus('paused');
      });
      a.addEventListener('error', () => {
        if (!a.getAttribute('src')) return;
        clearConnectTimer();
        if (status === 'connecting' || status === 'playing') {
          setStatus(global.navigator && navigator.onLine === false ? 'offline' : 'error');
        }
      });
      a.addEventListener('stalled', () => {
        if (status === 'playing' && global.navigator && navigator.onLine === false) setStatus('offline');
      });
      a.addEventListener('ended', () => { if (status === 'playing') setStatus('stopped'); });
    }
    // إيقاف الإذاعة تلقائيًا عند تشغيل أي صوت آخر داخل التطبيق
    document.addEventListener('play', (e) => {
      const el = e.target;
      if (!el || el === a) return;
      if (a && !a.paused) pause();
      else if (a && (status === 'playing' || status === 'connecting')) pause();
    }, true);
    global.addEventListener('offline', () => {
      if (status === 'playing' || status === 'connecting') {
        clearConnectTimer();
        try { a && a.pause(); } catch {}
        setStatus('offline');
      } else if (current) {
        updateNowUI();
      }
    });
    global.addEventListener('online', () => {
      if (status === 'offline') setStatus('idle');
    });
  }

  let loaded = false;
  function loadIfNeeded() { if (loaded) return; loaded = true; loadPrefs(); }

  function onTab(tab) {
    if (tab === 'radio') render();
  }

  global.NoorRadio = {
    render,
    onTab,
    pause,
    stop,
    playStation: (id) => { const st = typeof id === 'string' ? stationById(id) : id; if (st) playStation(st); },
    stations: STATIONS,
    _state: () => ({ status, current: current ? current.id : null, volume })
  };

  function init() {
    try { bind(); render(); } catch (err) { try { console.warn('[Noor] radio init:', err); } catch {} }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
