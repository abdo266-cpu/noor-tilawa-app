package com.noor.athan;
import android.app.Service;
import android.content.Intent;
import android.media.*;
import android.net.Uri;
import android.os.*;

public class AthanService extends Service {
  private MediaPlayer mp;
  private AudioManager am;
  private AudioFocusRequest focusRequest;
  private AudioManager.OnAudioFocusChangeListener focusListener;

  @Override public IBinder onBind(Intent i){ return null; }
  @Override public int onStartCommand(Intent i,int f,int id){
    if(i==null||"stop".equals(i.getAction())){ stopSelf(); return START_NOT_STICKY; }
    // startForeground أولًا (متطلب أندرويد 8+) قبل أي عمل قد يفشل
    startForeground(77,Alarms.note(this,i.getStringExtra("title"),true));
    release();
    String sound=i.getStringExtra("sound");
    if(sound==null||!sound.matches("[a-z]{1,20}")){ stopSelf(); return START_NOT_STICKY; }
    try{
      int res=getResources().getIdentifier("adhan_"+sound,"raw",getPackageName());
      if(res==0){ stopSelf(); return START_NOT_STICKY; }
      AudioAttributes attrs=new AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .build();
      // طلب تركيز الصوت (Audio Focus) مؤقتًا: يوقف/يخفض الموسيقى أو الإذاعة أو التلاوة أثناء الأذان
      // ويعيد التركيز تلقائيًا عند انتهاء الأذان أو إيقافه.
      requestFocus(attrs);
      mp=new MediaPlayer();
      mp.setAudioAttributes(attrs);
      mp.setWakeMode(this,PowerManager.PARTIAL_WAKE_LOCK);
      mp.setDataSource(this,Uri.parse("android.resource://"+getPackageName()+"/"+res));
      mp.setOnCompletionListener(m->stopSelf());
      mp.prepare(); mp.start();
    }catch(Exception e){ android.util.Log.e("Athan","play",e); stopSelf(); }
    return START_NOT_STICKY;
  }

  private void requestFocus(AudioAttributes attrs){
    try{
      am=(AudioManager)getSystemService(AUDIO_SERVICE);
      if(am==null) return;
      focusListener=change->{
        if(change==AudioManager.AUDIOFOCUS_LOSS||change==AudioManager.AUDIOFOCUS_LOSS_TRANSIENT){ stopSelf(); }
      };
      if(Build.VERSION.SDK_INT>=26){
        focusRequest=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attrs)
            .setAcceptsDelayedFocusGain(false)
            .setOnAudioFocusChangeListener(focusListener)
            .build();
        am.requestAudioFocus(focusRequest);
      }else{
        am.requestAudioFocus(focusListener,AudioManager.STREAM_ALARM,AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
      }
    }catch(Exception ignored){}
  }

  private void abandonFocus(){
    try{
      if(am!=null){
        if(Build.VERSION.SDK_INT>=26 && focusRequest!=null) am.abandonAudioFocusRequest(focusRequest);
        else if(focusListener!=null) am.abandonAudioFocus(focusListener);
      }
    }catch(Exception ignored){}
    focusRequest=null; focusListener=null; am=null;
  }

  private void release(){ abandonFocus(); if(mp!=null){ mp.release(); mp=null; } }
  @Override public void onDestroy(){ release(); }
}
