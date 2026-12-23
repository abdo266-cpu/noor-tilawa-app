package com.noor.media;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.view.KeyEvent;

import org.json.JSONObject;

import com.noor.tilawa.R;

import java.util.ArrayList;
import java.util.List;

/**
 * خدمة أمامية (foreground service) تعرض إشعار تشغيل بأسلوب الميديا (MediaStyle)
 * وتربطه بجلسة MediaSession حتى تعمل أزرار الإشعار وشاشة القفل والسماعات والتطبيق في الخلفية.
 */
public class MediaNotificationService extends Service {
  public static final String ACTION_UPDATE = "com.noor.media.action.UPDATE";
  public static final String ACTION_PLAY = "com.noor.media.action.PLAY";
  public static final String ACTION_PAUSE = "com.noor.media.action.PAUSE";
  public static final String ACTION_STOP = "com.noor.media.action.STOP";
  public static final String ACTION_NEXT = "com.noor.media.action.NEXT";
  public static final String ACTION_PREV = "com.noor.media.action.PREV";

  private static final String EXTRA_TITLE = "title";
  private static final String EXTRA_SUBTITLE = "subtitle";
  private static final String EXTRA_PLAYING = "playing";
  private static final String EXTRA_CAN_NEXT = "canNext";
  private static final String EXTRA_CAN_PREV = "canPrev";

  private static final String CHANNEL_ID = "noor_media_playback";
  private static final int NOTIFICATION_ID = 4201;
  private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

  private static volatile boolean running = false;

  private MediaSession session;
  private boolean playing = false;
  private boolean canNext = false;
  private boolean canPrev = false;
  private String title = "";
  private String subtitle = "";

  public static boolean isRunning() { return running; }

  public static void update(Context c, JSONObject o) {
    Intent i = new Intent(c, MediaNotificationService.class);
    i.setAction(ACTION_UPDATE);
    i.putExtra(EXTRA_TITLE, safeText(o.optString("title", ""), 180));
    i.putExtra(EXTRA_SUBTITLE, safeText(o.optString("subtitle", ""), 200));
    i.putExtra(EXTRA_PLAYING, o.optBoolean("playing", true));
    i.putExtra(EXTRA_CAN_NEXT, o.optBoolean("canNext", false));
    i.putExtra(EXTRA_CAN_PREV, o.optBoolean("canPrev", false));
    try {
      if (running) c.startService(i);
      else if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i);
      else c.startService(i);
    } catch (Exception e) {
      android.util.Log.e("NoorMedia", "update", e);
    }
  }

  public static void stop(Context c) {
    try {
      c.stopService(new Intent(c, MediaNotificationService.class));
    } catch (Exception ignored) {}
    try {
      NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
      if (nm != null) nm.cancel(NOTIFICATION_ID);
    } catch (Exception ignored) {}
  }

  private static String safeText(String v, int max) {
    if (v == null) return "";
    v = v.replaceAll("[\\r\\n\\t]+", " ").trim();
    return v.length() > max ? v.substring(0, max) : v;
  }

  @Override
  public void onCreate() {
    super.onCreate();
    running = true;
    createChannel();
    session = new MediaSession(this, "NoorTilawaPlayback");
    session.setCallback(new MediaSession.Callback() {
      @Override public void onPlay() { dispatch("play"); }
      @Override public void onPause() { dispatch("pause"); }
      @Override public void onStop() { dispatch("stop"); }
      @Override public void onSkipToNext() { dispatch("next"); }
      @Override public void onSkipToPrevious() { dispatch("prev"); }
      @Override public boolean onMediaButtonEvent(Intent mediaButtonIntent) {
        KeyEvent ev = mediaButtonIntent != null ? (KeyEvent) mediaButtonIntent.getParcelableExtra(Intent.EXTRA_KEY_EVENT) : null;
        if (ev != null && ev.getAction() == KeyEvent.ACTION_DOWN) {
          switch (ev.getKeyCode()) {
            case KeyEvent.KEYCODE_HEADSETHOOK:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
              dispatch(playing ? "pause" : "play");
              return true;
            case KeyEvent.KEYCODE_MEDIA_PLAY:
              dispatch("play");
              return true;
            case KeyEvent.KEYCODE_MEDIA_PAUSE:
              dispatch("pause");
              return true;
            case KeyEvent.KEYCODE_MEDIA_STOP:
              dispatch("stop");
              return true;
            case KeyEvent.KEYCODE_MEDIA_NEXT:
              dispatch("next");
              return true;
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS:
              dispatch("prev");
              return true;
            default:
              break;
          }
        }
        return super.onMediaButtonEvent(mediaButtonIntent);
      }
    }, new Handler(Looper.getMainLooper()));
  }

  private void createChannel() {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null) return;
    NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "تشغيل الصوت", NotificationManager.IMPORTANCE_LOW);
    ch.setDescription("التحكم في تشغيل القرآن الكريم والإذاعة");
    ch.setShowBadge(false);
    ch.setSound(null, null);
    ch.enableVibration(false);
    ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
    nm.createNotificationChannel(ch);
  }

  @Override
  public int onStartCommand(Intent intent, int flags, int startId) {
    if (intent == null) {
      stopSelf();
      return START_NOT_STICKY;
    }
    String action = intent.getAction();
    if (ACTION_UPDATE.equals(action)) {
      title = intent.getStringExtra(EXTRA_TITLE) != null ? intent.getStringExtra(EXTRA_TITLE) : "";
      subtitle = intent.getStringExtra(EXTRA_SUBTITLE) != null ? intent.getStringExtra(EXTRA_SUBTITLE) : "";
      playing = intent.getBooleanExtra(EXTRA_PLAYING, true);
      canNext = intent.getBooleanExtra(EXTRA_CAN_NEXT, false);
      canPrev = intent.getBooleanExtra(EXTRA_CAN_PREV, false);
      applyState();
      return START_NOT_STICKY;
    }
    if (ACTION_PLAY.equals(action)) { dispatch("play"); return START_NOT_STICKY; }
    if (ACTION_PAUSE.equals(action)) { dispatch("pause"); return START_NOT_STICKY; }
    if (ACTION_NEXT.equals(action)) { dispatch("next"); return START_NOT_STICKY; }
    if (ACTION_PREV.equals(action)) { dispatch("prev"); return START_NOT_STICKY; }
    if (ACTION_STOP.equals(action)) {
      dispatch("stop");
      stopForeground(STOP_FOREGROUND_REMOVE);
      stopSelf();
      return START_NOT_STICKY;
    }
    stopSelf();
    return START_NOT_STICKY;
  }

  private void dispatch(String jsAction) {
    MediaPlugin.emitAction(jsAction);
  }

  private void applyState() {
    if (session == null) return;
    MediaMetadata.Builder md = new MediaMetadata.Builder()
        .putString(MediaMetadata.METADATA_KEY_TITLE, title)
        .putString(MediaMetadata.METADATA_KEY_ARTIST, subtitle)
        .putString(MediaMetadata.METADATA_KEY_ALBUM, "نور التلاوة")
        .putString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE, title)
        .putString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE, subtitle);
    session.setMetadata(md.build());

    long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_STOP | PlaybackState.ACTION_PLAY_PAUSE;
    if (canNext) actions |= PlaybackState.ACTION_SKIP_TO_NEXT;
    if (canPrev) actions |= PlaybackState.ACTION_SKIP_TO_PREVIOUS;
    PlaybackState.Builder pb = new PlaybackState.Builder()
        .setActions(actions)
        .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, playing ? 1f : 0f);
    session.setPlaybackState(pb.build());
    session.setActive(true);

    Notification notification = buildNotification();
    try {
      if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
      else startForeground(NOTIFICATION_ID, notification);
    } catch (Exception e) {
      android.util.Log.e("NoorMedia", "startForeground", e);
      stopSelf();
    }
  }

  private PendingIntent servicePendingIntent(String action, int requestCode) {
    Intent i = new Intent(this, MediaNotificationService.class).setAction(action);
    return PendingIntent.getService(this, requestCode, i, FLAGS);
  }

  private Notification buildNotification() {
    Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
    if (open == null) open = new Intent();
    open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent contentIntent = PendingIntent.getActivity(this, 10, open, FLAGS);

    Notification.Builder b = Build.VERSION.SDK_INT >= 26
        ? new Notification.Builder(this, CHANNEL_ID)
        : new Notification.Builder(this);
    b.setSmallIcon(R.drawable.ic_stat_noor)
        .setContentTitle(title)
        .setContentText(subtitle)
        .setContentIntent(contentIntent)
        .setDeleteIntent(servicePendingIntent(ACTION_STOP, 20))
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setOnlyAlertOnce(true)
        .setShowWhen(false)
        .setOngoing(playing)
        .setCategory(Notification.CATEGORY_TRANSPORT);
    if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_LOW);

    List<Integer> compact = new ArrayList<>();
    int idx = 0;
    if (canPrev) {
      b.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_previous, "السابق", servicePendingIntent(ACTION_PREV, 31)).build());
      compact.add(idx++);
    }
    b.addAction(new Notification.Action.Builder(
        playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
        playing ? "إيقاف مؤقت" : "تشغيل",
        servicePendingIntent(playing ? ACTION_PAUSE : ACTION_PLAY, 32)).build());
    compact.add(idx++);
    if (canNext) {
      b.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, "التالي", servicePendingIntent(ACTION_NEXT, 33)).build());
      compact.add(idx++);
    }
    b.addAction(new Notification.Action.Builder(R.drawable.ic_notif_stop, "إيقاف", servicePendingIntent(ACTION_STOP, 34)).build());
    if (compact.size() < 3) compact.add(idx); // زر الإيقاف يظهر أيضًا في العرض المختصر للإذاعة

    int[] compactArr = new int[Math.min(3, compact.size())];
    for (int n = 0; n < compactArr.length; n++) compactArr[n] = compact.get(n);

    Notification.MediaStyle style = new Notification.MediaStyle()
        .setMediaSession(session.getSessionToken())
        .setShowActionsInCompactView(compactArr);
    b.setStyle(style);
    return b.build();
  }

  @Override
  public void onTaskRemoved(Intent rootIntent) {
    // عند إزالة التطبيق من قائمة التطبيقات الحديثة تتوقف واجهة الويب، فلا نترك إشعارًا معلقًا
    dispatch("stop");
    stopForeground(STOP_FOREGROUND_REMOVE);
    stopSelf();
    super.onTaskRemoved(rootIntent);
  }

  @Override
  public void onDestroy() {
    running = false;
    try {
      if (session != null) {
        session.setActive(false);
        session.release();
        session = null;
      }
    } catch (Exception ignored) {}
    try { stopForeground(STOP_FOREGROUND_REMOVE); } catch (Exception ignored) {}
    try {
      NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
      if (nm != null) nm.cancel(NOTIFICATION_ID);
    } catch (Exception ignored) {}
    super.onDestroy();
  }

  @Override
  public IBinder onBind(Intent intent) { return null; }
}
