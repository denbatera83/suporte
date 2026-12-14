package br.ryan.rdgamer;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.InputStream;
import java.util.HashMap;

/** RD Gamer: o computador gamer inteiro roda de dentro do app. O "pendrive" é uma pasta guardada no app. */
public class MainActivity extends Activity {
    private static final String CASA = "appassets.androidplatform.net";
    private WebView web;
    private boolean pronto = false;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setVisibility(View.INVISIBLE);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true); // tela de computador (1280 de largura) encaixada no celular
        s.setSupportZoom(false); s.setBuiltInZoomControls(false); s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url == null) return true;
                if (url.startsWith("https://" + CASA)) return false;
                // sites (YouTube etc.) abrem no navegador do celular; a Netflix continua bloqueada
                if ((url.startsWith("https://") || url.startsWith("http://")) && !url.toLowerCase().contains("netflix")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) {}
                }
                return true;
            }
            @Override public void onPageFinished(WebView v, String url) { esperaPronto(0); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!"https".equals(u.getScheme()) || !CASA.equals(u.getHost())) return null;
                String c = u.getPath(); if (c == null || c.equals("/")) c = "/index.html";
                try { InputStream in = getAssets().open(c.substring(1)); return new WebResourceResponse(c.endsWith(".html") ? "text/html" : "application/octet-stream", "UTF-8", in); }
                catch (Exception e) { return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<String, String>(), null); }
            }
        });
        setContentView(web);
        telaCheia();
        web.loadUrl("https://" + CASA + "/index.html");
    }
    private void esperaPronto(final int tentativa) {
        if (web == null || pronto) return;
        web.evaluateJavascript("!!(document.getElementById('entrada') || window.__ryanos)", new ValueCallback<String>() {
            public void onReceiveValue(String r) {
                if ("true".equals(r) || tentativa > 40) mostrar();
                else new Handler().postDelayed(new Runnable() { public void run() { esperaPronto(tentativa + 1); } }, 200);
            }
        });
    }
    private void mostrar() {
        if (pronto || web == null) return; pronto = true;
        web.setAlpha(0f); web.setVisibility(View.VISIBLE); web.animate().alpha(1f).setDuration(350).start();
        new Handler().postDelayed(new Runnable() { public void run() { getWindow().setBackgroundDrawable(null); } }, 500);
    }
    private void telaCheia() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) telaCheia(); }
    // VOLTAR: fecha o menu ou a janela da frente; sem nada aberto, pergunta se quer desligar
    @Override public void onBackPressed() {
        if (web == null || !pronto) { finish(); return; }
        web.evaluateJavascript("window.__rdVoltar ? __rdVoltar() : false", new ValueCallback<String>() {
            public void onReceiveValue(String r) { if (!"true".equals(r)) perguntaSair(); }
        });
    }
    private void perguntaSair() {
        new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle("Desligar o RD Gamer?")
            .setMessage("Seus jogos, favoritos e configurações ficam guardados no app.")
            .setPositiveButton("Desligar", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { finish(); } })
            .setNegativeButton("Continuar", null)
            .setOnDismissListener(new DialogInterface.OnDismissListener() { public void onDismiss(DialogInterface d) { telaCheia(); } })
            .show();
    }
    @Override protected void onPause() { super.onPause(); if (web != null) { web.onPause(); web.pauseTimers(); } }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); web.resumeTimers(); } telaCheia(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
