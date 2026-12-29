package ca.hellbound604;
import android.app.Activity;
import android.content.*;
import android.graphics.Color;
import android.net.wifi.WifiManager;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

public class Main extends Activity implements Lan.In {
  private static final String HOME = "https://hellbound.local/index.html", FILM = "https://hellbound.local/film.webm";
  private WebView w; private Lan lan; private WifiManager.MulticastLock lock; private long back;
  private static final int SAVE = 7; private Bridge bridge; private File asked; private final java.util.concurrent.atomic.AtomicInteger waiting = new java.util.concurrent.atomic.AtomicInteger();

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) try { // draw under the camera cutout
      WindowManager.LayoutParams p = getWindow().getAttributes();
      WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1); getWindow().setAttributes(p);
    } catch (Exception e) { }
    // 60 steady frames beat 90 or 120 uneven ones, and keep the phone cooler
    { WindowManager.LayoutParams p = getWindow().getAttributes(); p.preferredRefreshRate = 60f; getWindow().setAttributes(p); }
    WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
    if (wm != null) { lock = wm.createMulticastLock("hellbound"); lock.setReferenceCounted(false); }
    lan = new Lan(this);
    w = new WebView(this); w.setBackgroundColor(Color.BLACK); w.setOverScrollMode(View.OVER_SCROLL_NEVER); w.setVerticalScrollBarEnabled(false); w.setHorizontalScrollBarEnabled(false);
    w.setHapticFeedbackEnabled(false); w.setLongClickable(true);
    w.setOnLongClickListener(new View.OnLongClickListener() { public boolean onLongClick(View v) { int t = w.getHitTestResult().getType(); return t != WebView.HitTestResult.EDIT_TEXT_TYPE; } });
    WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false);
    w.addJavascriptInterface(bridge = new Bridge(), "Native");
    w.setWebChromeClient(new WebChromeClient());
    w.setWebViewClient(new WebViewClient() {
      // The game is served from inside the app. Nothing is ever loaded from the internet.
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (HOME.equals(r.getUrl().toString())) try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { }
        if (FILM.equals(r.getUrl().toString())) try { return new WebResourceResponse("video/webm", null, getAssets().open("film.webm")); } catch (IOException e) { }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
      }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
      // Android may kill the page to reclaim memory. Start it again instead of letting the whole app crash.
      public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v == w) { ((ViewGroup) w.getParent()).removeView(w); w.destroy(); w = null; recreate(); } return true; }
    });
    setContentView(w); w.loadUrl(HOME); hide();
  }
  private void hide() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hide(); }
  @Override protected void onResume() { super.onResume(); if (w != null) w.onResume(); if (lock != null) lock.acquire(); lan.start(); }
  @Override protected void onPause() { super.onPause(); if (w != null) w.onPause(); lan.stop(); if (lock != null && lock.isHeld()) lock.release(); }
  @Override protected void onDestroy() { if (w != null) { w.destroy(); w = null; } super.onDestroy(); }
  @Override public void onBackPressed() {
    if (w == null) { finish(); return; }
    w.evaluateJavascript("window.onBack?window.onBack():false", new ValueCallback<String>() { public void onReceiveValue(String r) {
      if ("true".equals(r)) return; long n = System.currentTimeMillis();
      if (n - back < 2500) finish(); else { back = n; android.widget.Toast.makeText(Main.this, "Press back again to quit", android.widget.Toast.LENGTH_SHORT).show(); } } });
  }
  @Override protected void onActivityResult(int q, int r, Intent i) { if (q != SAVE || asked == null) return; File f = asked; asked = null; bridge.picked(f, r == RESULT_OK && i != null ? i.getData() : null); }
  // at most 40 messages from the Wi-Fi may wait for the game at once; a phone that floods us only loses its own messages
  @Override public void on(final String ip, final String m) { if (waiting.get() > 40) return; waiting.incrementAndGet(); runOnUiThread(new Runnable() { public void run() { waiting.decrementAndGet(); if (w != null) w.evaluateJavascript("window.onLan&&onLan(" + JSONObject.quote(ip) + "," + JSONObject.quote(m) + ")", null); } }); }
  class Bridge {
    @JavascriptInterface public String ip() { return Lan.ip(); }
    @JavascriptInterface public void send(String ip, String m) { lan.send(ip, m); }
    @JavascriptInterface public void beacon(String m) { lan.beacon(m); }
    @JavascriptInterface public void buzz(int ms) { Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE); if (v != null) try { v.vibrate(Math.max(1, Math.min(200, ms))); } catch (Exception e) { } }
    // ---- clips: the page hands over a finished MP4 in pieces, and it goes into the gallery under Movies/Hellbound604
    private File tmp; private FileOutputStream out; private String name; private long size;
    private final Set<String> mine = Collections.synchronizedSet(new HashSet<String>());
    // No storage permission on any phone. From Android 10 an app may add its own files to the gallery; on 8 and 9 the player picks the place
    @JavascriptInterface public boolean clipAllowed() { return true; }
    private void drop() { try { if (out != null) out.close(); } catch (IOException e) { } out = null; if (tmp != null) tmp.delete(); tmp = null; }
    @JavascriptInterface public synchronized boolean clipBegin(String n) {
      drop(); if (n == null || !n.matches("Hellbound604_[0-9]{8}_[0-9]{6}\\.mp4")) return false;
      try { name = n; size = 0; tmp = File.createTempFile("clip", ".mp4", getCacheDir()); out = new FileOutputStream(tmp); return true; } catch (IOException e) { drop(); return false; }
    }
    @JavascriptInterface public synchronized boolean clipPart(String b64) {
      if (out == null) return false;
      try { byte[] d = android.util.Base64.decode(b64, android.util.Base64.DEFAULT); size += d.length; if (size > 60000000L) { drop(); return false; } out.write(d); return true; } catch (Exception e) { drop(); return false; }
    }
    private void told(final String uri) { runOnUiThread(new Runnable() { public void run() { if (w != null) w.evaluateJavascript("window.onClip&&onClip(" + JSONObject.quote(uri) + ")", null); } }); }
    @JavascriptInterface public synchronized void clipEnd() {
      final File f = tmp; final String n = name; try { if (out != null) out.close(); } catch (IOException e) { } out = null; tmp = null;
      if (f == null) { told(""); return; }
      if (Build.VERSION.SDK_INT < 29) { runOnUiThread(new Runnable() { public void run() {
        if (asked != null) asked.delete(); asked = f;
        try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("video/mp4").putExtra(Intent.EXTRA_TITLE, n), SAVE); } catch (Exception e) { asked = null; f.delete(); told(""); } } }); return; }
      new Thread(new Runnable() { public void run() { String u = ""; try { u = store(f, n); mine.add(u); } catch (Exception e) { u = ""; } f.delete(); told(u); } }).start();
    }
    private String store(File f, String n) throws IOException {
      ContentResolver cr = getContentResolver(); ContentValues v = new ContentValues();
      v.put("_display_name", n); v.put("mime_type", "video/mp4"); v.put("title", n.replace(".mp4", ""));
      v.put("relative_path", "Movies/Hellbound604"); v.put("is_pending", 1);
      android.net.Uri u = cr.insert(android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v); if (u == null) throw new IOException("gallery");
      try { copy(f, cr.openOutputStream(u)); v.clear(); v.put("is_pending", 0); cr.update(u, v, null, null); } catch (IOException e) { cr.delete(u, null, null); throw e; }
      return u.toString();
    }
    // the player chose where to keep it, or changed their mind
    void picked(final File f, final android.net.Uri u) { if (u == null) { f.delete(); told(""); return; }
      new Thread(new Runnable() { public void run() { String r = ""; try { copy(f, getContentResolver().openOutputStream(u)); r = u.toString(); mine.add(r); } catch (Exception e) { r = ""; } f.delete(); told(r); } }).start(); }
    private void copy(File f, OutputStream o) throws IOException { if (o == null) throw new IOException("closed"); InputStream i = new FileInputStream(f); try { byte[] b = new byte[65536]; int k; while ((k = i.read(b)) > 0) o.write(b, 0, k); o.flush(); } finally { i.close(); o.close(); } }
    @JavascriptInterface public void clipShare(final String u) {
      if (u == null || !mine.contains(u)) return; // only what this app saved
      runOnUiThread(new Runnable() { public void run() { try { android.net.Uri x = android.net.Uri.parse(u); Intent i = new Intent(Intent.ACTION_SEND).setType("video/mp4").putExtra(Intent.EXTRA_STREAM, x).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", x)); startActivity(Intent.createChooser(i, "Share clip")); } catch (Exception e) { } } });
    }
    @JavascriptInterface public void copy(final String t) { runOnUiThread(new Runnable() { public void run() { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Hellbound code", t)); } }); }
  }
}
