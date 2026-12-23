package com.noor.athan;
import android.app.*;
import android.content.*;
import android.os.Build;
import org.json.*;

public class Alarms {
  static SharedPreferences prefs(Context c){ return c.getSharedPreferences("athan",0); }
  static int flags(){ return PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE; }
  // يجدول التنبيه التالي فقط، وبعد تنفيذه يجدول الذي يليه
  static synchronized void next(Context c, long after){
    AlarmManager am=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
    Intent i=new Intent(c,AthanReceiver.class);
    am.cancel(PendingIntent.getBroadcast(c,1,i,flags()));
    try{
      JSONArray a=new JSONArray(prefs(c).getString("events","[]"));
      for(int n=0;n<a.length();n++){
        JSONObject e=a.getJSONObject(n);
        long t=e.getLong("t");
        if(t<=after) continue;
        i.putExtra("event",e.toString());
        PendingIntent p=PendingIntent.getBroadcast(c,1,i,flags());
        if(Build.VERSION.SDK_INT<31||am.canScheduleExactAlarms()){
          PendingIntent open=PendingIntent.getActivity(c,2,c.getPackageManager().getLaunchIntentForPackage(c.getPackageName()),flags());
          am.setAlarmClock(new AlarmManager.AlarmClockInfo(t,open),p);
        } else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t,p);
        return;
      }
    }catch(JSONException ex){ android.util.Log.e("Athan","events",ex); }
  }
  static Notification note(Context c,String title,boolean stop){
    Notification.Builder b;
    if(Build.VERSION.SDK_INT>=26){
      String id=stop?"athan":"reminders";
      NotificationChannel ch=new NotificationChannel(id,stop?"الأذان":"التذكيرات",NotificationManager.IMPORTANCE_HIGH);
      if(stop) ch.setSound(null,null);
      c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
      b=new Notification.Builder(c,id);
    } else b=new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH);
    b.setSmallIcon(c.getApplicationInfo().icon).setContentTitle(title).setAutoCancel(true)
     .setContentIntent(PendingIntent.getActivity(c,2,c.getPackageManager().getLaunchIntentForPackage(c.getPackageName()),flags()));
    if(stop) b.addAction(0,"إيقاف",PendingIntent.getService(c,3,new Intent(c,AthanService.class).setAction("stop"),flags()));
    return b.build();
  }
  static void play(Context c,String title,String sound){
    Intent s=new Intent(c,AthanService.class).putExtra("title",title).putExtra("sound",sound);
    if(Build.VERSION.SDK_INT>=26) c.startForegroundService(s); else c.startService(s);
  }
}
