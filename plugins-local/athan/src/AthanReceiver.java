package com.noor.athan;
import android.app.NotificationManager;
import android.content.*;
import org.json.JSONObject;

public class AthanReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i){
    try{
      JSONObject e=new JSONObject(i.getStringExtra("event"));
      long t=e.getLong("t");
      Alarms.next(c,t);
      if(System.currentTimeMillis()-t>600000) return;
      String sound=e.optString("sound"), title=e.getString("title");
      if(!sound.isEmpty()) Alarms.play(c,title,sound);
      else ((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).notify((int)(t/60000),Alarms.note(c,title,false));
    }catch(Exception ex){ android.util.Log.e("Athan","alarm",ex); }
  }
}
