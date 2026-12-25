// مواقيت محلية + جدولة الأذان الأصلي
const AKEY='noor_athan_v1';
const athanCfg=(()=>{const d={on:[1,1,1,1,1],off:[0,0,0,0,0],sound:'madina',hanafi:false};try{const v=JSON.parse(localStorage.getItem(AKEY)||'{}');return Object.assign(d,v&&typeof v==='object'?v:{});}catch{return d;}})();
function athanTimes(d){
  if(typeof adhan==='undefined'||typeof prayerLoc!=='function'||typeof state==='undefined')return null;
  try{
    const l=prayerLoc(),M=adhan.CalculationMethod;
    const p=({5:M.Egyptian,4:M.UmmAlQura,3:M.MuslimWorldLeague}[state.prayer.method]||M.Egyptian)();
    p.madhab=athanCfg.hanafi?adhan.Madhab.Hanafi:adhan.Madhab.Shafi;
    const t=new adhan.PrayerTimes(new adhan.Coordinates(l.lat,l.lon),d,p);
    return ['fajr','dhuhr','asr','maghrib','isha'].map((k,i)=>new Date(t[k].getTime()+(Number(athanCfg.off[i])||0)*60000));
  }catch{return null;}
}
function athanSync(){
  if(!window.Athan) return;
  try{
    const s=state.settings,now=Date.now(),ev=[];
    const leadEl=document.getElementById('prayer-lead');
    const lead=Number(leadEl&&leadEl.value)||0;
    const alertOn=state.prayer.alert!==false;
    // 45 يومًا كحد أقصى: 15 حدثًا/يوم كحد أعلى = 675 حدثًا، أقل من حد الإضافة الأصلي (1000 حدث).
    // وتُعاد الجدولة تلقائيًا عند فتح التطبيق أو العودة إليه أو تغيّر الإعدادات أو اليوم.
    const ATHAN_RANGE_DAYS=45;
    for(let n=0;n<ATHAN_RANGE_DAYS;n++){
      const d=new Date();d.setDate(d.getDate()+n);
      const ts=athanTimes(d);
      if(ts) ts.forEach((t,i)=>{
        const name=prayerName(i,d);
        if(athanCfg.on[i]&&alertOn){
          ev.push({t:t.getTime(),title:'حان وقت صلاة '+name,sound:s.prayerAdhan===false?'':athanCfg.sound});
          if(lead) ev.push({t:t.getTime()-lead*60000,title:'اقتربت صلاة '+name,sound:''});
        }
      });
      [[s.quranReminderEnabled,s.quranReminderTime,'حان وقت وردك من القرآن'],[s.adhkarReminderEnabled,s.adhkarReminderTime,'حان وقت الأذكار'],[s.morningAdhkarEnabled,s.morningAdhkarTime||'06:30','حان وقت أذكار الصباح'],[s.eveningAdhkarEnabled,s.eveningAdhkarTime||'18:00','حان وقت أذكار المساء'],[s.khatmaReminderEnabled,s.khatmaReminderTime||'20:30','حان وقت ورد الختمة اليومي']].forEach(([on,v,title])=>{
        if(on&&v){const x=new Date(d);x.setHours(...String(v).split(':').map(Number),0,0);ev.push({t:x.getTime(),title,sound:''});}
      });
    }
    Athan.schedule(ev.filter(e=>e.t>now).sort((a,b)=>a.t-b.t));
  }catch(err){try{console.warn('[Noor] athanSync:',err);}catch{}}
}
function athanUI(){
  const btn=document.getElementById('test-adhan-btn');
  const row=btn&&btn.closest('.srow');
  if(!row||document.getElementById('athan-box'))return;
  const box=document.createElement('div');
  box.id='athan-box';
  box.className='athan-box';
  box.innerHTML=`<div class="athan-row"><span class="athan-head">المؤذن</span><select id="a-sound" class="field-select" aria-label="اختيار المؤذن"><option value="madina">المدينة المنورة</option><option value="makka">علي ملا (مكة)</option><option value="abdulbasit">عبد الباسط</option><option value="refaat">محمد رفعت</option></select></div>
  <div class="athan-row"><label class="athan-check" for="a-hanafi"><input type="checkbox" id="a-hanafi"> العصر على المذهب الحنفي</label></div>`
  +PRAYERS.map((p,i)=>`<div class="athan-row"><label class="athan-check"><input type="checkbox" data-on="${i}"> أذان ${p[1]}</label><label class="athan-check"><span>تصحيح (دقيقة)</span><input type="number" data-off="${i}" min="-60" max="60" class="athan-off-input" aria-label="تصحيح وقت أذان ${p[1]}"></label></div>`).join('')
  +`<div class="athan-actions"><button type="button" id="a-stop" class="btn btn-soft btn-sm">إيقاف الأذان</button><button type="button" id="a-perm" class="btn btn-soft btn-sm">صلاحيات التنبيه والبطارية</button></div>`;
  row.after(box);
  const q=(x)=>box.querySelector(x);
  q('#a-sound').value=athanCfg.sound;q('#a-hanafi').checked=!!athanCfg.hanafi;
  box.querySelectorAll('[data-on]').forEach(e=>e.checked=!!athanCfg.on[e.dataset.on]);
  box.querySelectorAll('[data-off]').forEach(e=>e.value=Number(athanCfg.off[e.dataset.off])||0);
  box.addEventListener('change',e=>{
    try{
      const t=e.target;
      if(t.dataset.on!==undefined)athanCfg.on[t.dataset.on]=t.checked?1:0;
      if(t.dataset.off!==undefined)athanCfg.off[t.dataset.off]=Number(t.value)||0;
      athanCfg.sound=q('#a-sound').value;athanCfg.hanafi=q('#a-hanafi').checked;
      localStorage.setItem(AKEY,JSON.stringify(athanCfg));
    }catch{}
    try{renderPrayer();}catch{}
    try{queueNativeNotificationRefresh();}catch{}
  });
  q('#a-stop').onclick=()=>{try{window.Athan?Athan.stop():(document.getElementById('adhan-audio')&&(document.getElementById('adhan-audio').pause(),document.getElementById('adhan-audio').currentTime=0));}catch{}};
  // تغيير المؤذن: أوقف أي تشغيل سابق واسمح للصوت الجديد بالتشغيل فورًا
  q('#a-sound').addEventListener('change',()=>{
    try{
      const snd=q('#a-sound').value;
      const audio=document.getElementById('adhan-audio');
      if(audio){try{audio.pause();audio.currentTime=0;}catch{} try{delete audio.dataset.soundFile;delete audio.dataset.retries;}catch{}}
      if(window.Athan){try{Athan.stop();Athan.test(snd);}catch{}}
      else if(typeof playAdhan==='function'&&typeof state!=='undefined'&&state.settings&&state.settings.prayerAdhan!==false){
        playAdhan(snd);
        try{if(typeof showToast==='function')showToast('صوت الأذان: '+(typeof ADHAN_SOUND_LABELS!=='undefined'?(ADHAN_SOUND_LABELS[snd]||snd):snd));}catch{}
      }
    }catch(err){try{console.warn('[Noor] adhan sound change:',err);}catch{}}
  });
  q('#a-perm').onclick=()=>{try{if(window.Athan){Athan.permissions();setTimeout(()=>{try{queueNativeNotificationRefresh();}catch{}},1200);}}catch{}};
  let last='';let lastDay='';
  setInterval(()=>{
    try{
      const k=JSON.stringify([state.prayer,state.settings]);
      const day=localDayKey();
      if(k!==last||day!==lastDay){last=k;lastDay=day;athanSync();}
    }catch{}
  },3000);
  document.addEventListener('deviceready',()=>{try{if(window.Athan){Athan.permissions(true);athanSync();}}catch{}});
  document.addEventListener('resume',()=>{try{athanSync();}catch{}});
}
