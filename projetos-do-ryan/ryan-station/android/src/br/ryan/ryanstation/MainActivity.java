package br.ryan.ryanstation;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.InputStream;
import java.util.HashMap;

/** RYAN STATION para TV (Android TV, TV Box, TV Stick), celular e tablet. Tudo roda de dentro do app, sem internet. */
public class MainActivity extends Activity {
    private static final String CASA = "appassets.androidplatform.net";
    private WebView web;

    public class App { @JavascriptInterface public void sair() { runOnUiThread(new Runnable() { public void run() { finish(); } }); } }

    private static String tipo(String c) {
        if (c.endsWith(".html")) return "text/html"; if (c.endsWith(".js")) return "application/javascript";
        if (c.endsWith(".jpg")) return "image/jpeg"; if (c.endsWith(".png")) return "image/png"; return "application/octet-stream";
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new App(), "RyanApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return url == null || !url.startsWith("https://" + CASA); }
            @Override public void onPageFinished(WebView v, String url) { v.evaluateJavascript("window.close=function(){RyanApp.sair()}", null); v.requestFocus(); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!"https".equals(u.getScheme()) || !CASA.equals(u.getHost())) return null;
                String c = u.getPath(); if (c == null || c.equals("/")) c = "/index.html";
                try { InputStream in = getAssets().open(c.substring(1)); return new WebResourceResponse(tipo(c), "UTF-8", in); }
                catch (Exception e) { return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<String, String>(), null); }
            }
        });
        setContentView(web);
        web.setFocusable(true); web.setFocusableInTouchMode(true); web.requestFocus();
        esconderBarras();
        web.loadUrl("https://" + CASA + "/index.html");
    }
    private void esconderBarras() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) esconderBarras(); }
    private void tecla(int code) { long t = SystemClock.uptimeMillis(); web.dispatchKeyEvent(new KeyEvent(t, t, KeyEvent.ACTION_DOWN, code, 0)); web.dispatchKeyEvent(new KeyEvent(t, t + 50, KeyEvent.ACTION_UP, code, 0)); }
    // VOLTAR do controle remoto: dentro de um jogo abre o menu do console (F1); na tela inicial é o "voltar" (ESC)
    @Override public void onBackPressed() { if (web == null) { finish(); return; } String u = web.getUrl(); tecla(u != null && u.contains("/jogos/") ? KeyEvent.KEYCODE_F1 : KeyEvent.KEYCODE_ESCAPE); }
    @Override protected void onPause() { super.onPause(); if (web != null) { web.onPause(); web.pauseTimers(); } }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); web.resumeTimers(); } }
}
