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
  private static final String HOME = "https://hellbound.local/index.html";
  private WebView w; private Lan lan; private WifiManager.MulticastLock lock; private long back;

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
    w.addJavascriptInterface(new Bridge(), "Native");
    w.setWebChromeClient(new WebChromeClient());
    w.setWebViewClient(new WebViewClient() {
      // The game is served from inside the app. Nothing is ever loaded from the internet.
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (HOME.equals(r.getUrl().toString())) try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { }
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
  @Override public void on(final String ip, final String m) { runOnUiThread(new Runnable() { public void run() { if (w != null) w.evaluateJavascript("window.onLan&&onLan(" + JSONObject.quote(ip) + "," + JSONObject.quote(m) + ")", null); } }); }
  class Bridge {
    @JavascriptInterface public String ip() { return Lan.ip(); }
    @JavascriptInterface public void send(String ip, String m) { lan.send(ip, m); }
    @JavascriptInterface public void beacon(String m) { lan.beacon(m); }
    @JavascriptInterface public void buzz(int ms) { Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE); if (v != null) try { v.vibrate(Math.max(1, Math.min(200, ms))); } catch (Exception e) { } }
    @JavascriptInterface public void copy(final String t) { runOnUiThread(new Runnable() { public void run() { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Hellbound code", t)); } }); }
  }
}
