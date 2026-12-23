package com.noor.media;

import android.content.Context;
import android.os.Build;
import org.apache.cordova.*;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class MediaPlugin extends CordovaPlugin {
  private static final int REQ_NOTIFICATION = 9102;
  private static volatile CallbackContext eventCallback;
  private CallbackContext permissionCallback;

  @Override
  public boolean execute(String action, JSONArray args, CallbackContext cb) throws JSONException {
    Context c = cordova.getActivity().getApplicationContext();
    if ("init".equals(action)) {
      eventCallback = cb;
      PluginResult r = new PluginResult(PluginResult.Status.NO_RESULT);
      r.setKeepCallback(true);
      cb.sendPluginResult(r);
      return true;
    }
    if ("update".equals(action)) {
      JSONObject o = args.optJSONObject(0);
      MediaNotificationService.update(c, o == null ? new JSONObject() : o);
      cb.success();
      return true;
    }
    if ("stop".equals(action)) {
      MediaNotificationService.stop(c);
      cb.success();
      return true;
    }
    if ("permission".equals(action)) {
      if (Build.VERSION.SDK_INT >= 33 && !cordova.hasPermission("android.permission.POST_NOTIFICATIONS")) {
        permissionCallback = cb;
        cordova.requestPermission(this, REQ_NOTIFICATION, "android.permission.POST_NOTIFICATIONS");
      } else {
        cb.sendPluginResult(new PluginResult(PluginResult.Status.OK, true));
      }
      return true;
    }
    return false;
  }

  @Override
  public void onRequestPermissionResult(int requestCode, String[] permissions, int[] grantResults) throws JSONException {
    if (requestCode == REQ_NOTIFICATION && permissionCallback != null) {
      boolean granted = grantResults != null && grantResults.length > 0 && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED;
      permissionCallback.sendPluginResult(new PluginResult(PluginResult.Status.OK, granted));
      permissionCallback = null;
    }
  }

  @Override
  public void onReset() {
    eventCallback = null;
    permissionCallback = null;
  }

  /** يُستدعى من الخدمة/جلسة الوسائط لإرسال أمر من الإشعار أو شاشة القفل إلى واجهة الويب. */
  static void emitAction(String action) {
    CallbackContext cb = eventCallback;
    if (cb == null || action == null) return;
    try {
      JSONObject ev = new JSONObject();
      ev.put("action", action);
      PluginResult r = new PluginResult(PluginResult.Status.OK, ev);
      r.setKeepCallback(true);
      cb.sendPluginResult(r);
    } catch (Exception ignored) {}
  }
}
