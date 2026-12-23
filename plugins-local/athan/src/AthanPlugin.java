package com.noor.athan;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import org.apache.cordova.*;
import org.json.*;

public class AthanPlugin extends CordovaPlugin {
  private static final java.util.Set<String> SOUNDS=new java.util.HashSet<>(java.util.Arrays.asList("makka","madina","abdulbasit","refaat"));
  @Override public boolean execute(String a,JSONArray args,CallbackContext cb) throws JSONException {
    Context c=cordova.getActivity().getApplicationContext();
    if(a.equals("schedule")){
      JSONArray ev=args.optJSONArray(0);
      if(ev!=null) Alarms.prefs(c).edit().putString("events",cleanEvents(ev)).apply();
      Alarms.next(c,System.currentTimeMillis());
    } else if(a.equals("test")){
      String snd=args.optString(0,"madina");
      Alarms.play(c,"تجربة الأذان",SOUNDS.contains(snd)?snd:"madina");
    }
    else if(a.equals("stop")) c.stopService(new Intent(c,AthanService.class));
    else if(a.equals("permissions")) permissions(c,args.optBoolean(0,false));
    else return false;
    cb.success(); return true;
  }
  // تنظيف قائمة المواعيد القادمة من الويب: أرقام فقط، عدد محدود، صوت من القائمة المعتمدة
  private static String cleanEvents(JSONArray ev){
    JSONArray out=new JSONArray();
    for(int n=0;n<ev.length()&&n<1000;n++){
      JSONObject o=ev.optJSONObject(n); if(o==null) continue;
      long t=o.optLong("t",0); if(t<=0) continue;
      String title=o.optString("title",""); if(title.length()>200) title=title.substring(0,200);
      String sound=o.optString("sound",""); if(!sound.isEmpty()&&!SOUNDS.contains(sound)) sound="";
      try{ out.put(new JSONObject().put("t",t).put("title",title).put("sound",sound)); }catch(JSONException ignored){}
    }
    return out.toString();
  }
  private void permissions(Context c,boolean first){
    if(Build.VERSION.SDK_INT>=33 && !cordova.hasPermission("android.permission.POST_NOTIFICATIONS")){
      cordova.requestPermission(this,1,"android.permission.POST_NOTIFICATIONS"); return;
    }
    if(first) return;
    Uri me=Uri.parse("package:"+c.getPackageName());
    if(Build.VERSION.SDK_INT>=31 && !c.getSystemService(AlarmManager.class).canScheduleExactAlarms())
      cordova.getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,me));
    else cordova.getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,me));
  }
}
