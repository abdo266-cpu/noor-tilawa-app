package com.noor.athan;
import android.app.Service;
import android.content.Intent;
import android.media.*;
import android.net.Uri;
import android.os.*;

public class AthanService extends Service {
  private MediaPlayer mp;
  @Override public IBinder onBind(Intent i){ return null; }
  @Override public int onStartCommand(Intent i,int f,int id){
    if(i==null||"stop".equals(i.getAction())){ stopSelf(); return START_NOT_STICKY; }
    startForeground(77,Alarms.note(this,i.getStringExtra("title"),true));
    release();
    String sound=i.getStringExtra("sound");
    if(sound==null||!sound.matches("[a-z]{1,20}")){ stopSelf(); return START_NOT_STICKY; }
    try{
      int res=getResources().getIdentifier("adhan_"+sound,"raw",getPackageName());
      if(res==0){ stopSelf(); return START_NOT_STICKY; }
      mp=new MediaPlayer();
      mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
      mp.setWakeMode(this,PowerManager.PARTIAL_WAKE_LOCK);
      mp.setDataSource(this,Uri.parse("android.resource://"+getPackageName()+"/"+res));
      mp.setOnCompletionListener(m->stopSelf());
      mp.prepare(); mp.start();
    }catch(Exception e){ android.util.Log.e("Athan","play",e); stopSelf(); }
    return START_NOT_STICKY;
  }
  private void release(){ if(mp!=null){ mp.release(); mp=null; } }
  @Override public void onDestroy(){ release(); }
}
