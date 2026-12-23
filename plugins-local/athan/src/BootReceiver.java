package com.noor.athan;
import android.content.*;

public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i){ Alarms.next(c,System.currentTimeMillis()); }
}
