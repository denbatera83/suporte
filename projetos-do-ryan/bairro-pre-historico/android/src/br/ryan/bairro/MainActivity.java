package br.ryan.bairro;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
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

/** Bairro Pré-Histórico: o jogo inteiro roda de dentro do app, sem internet. */
public class MainActivity extends Activity {
    private static final String CASA = "appassets.androidplatform.net";
    private WebView web;
    private boolean pronto = false;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setVisibility(View.INVISIBLE); // a tela de abertura fica até o jogo estar desenhado
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return url == null || !url.startsWith("https://" + CASA); }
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
    /** Espera o jogo terminar de carregar a menina e o mundo (window.__pronto) antes de tirar a abertura. */
    private void esperaPronto(final int tentativa) {
        if (web == null || pronto) return;
        web.evaluateJavascript("!!window.__pronto", new ValueCallback<String>() {
            public void onReceiveValue(String r) {
                if ("true".equals(r) || tentativa > 60) mostrar();
                else new Handler().postDelayed(new Runnable() { public void run() { esperaPronto(tentativa + 1); } }, 250);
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
    // VOLTAR: no jogo pausa; na pausa continua; no menu pergunta se quer sair
    @Override public void onBackPressed() {
        if (web == null || !pronto) { finish(); return; }
        web.evaluateJavascript("window.__jogo ? __jogo.voltar() : false", new ValueCallback<String>() {
            public void onReceiveValue(String r) { if (!"true".equals(r)) perguntaSair(); }
        });
    }
    private void perguntaSair() {
        new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle("Sair do Bairro Pré-Histórico?")
            .setMessage("Seu recorde fica guardado.")
            .setPositiveButton("Sair", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { finish(); } })
            .setNegativeButton("Continuar jogando", null)
            .setOnDismissListener(new DialogInterface.OnDismissListener() { public void onDismiss(DialogInterface d) { telaCheia(); } })
            .show();
    }
    @Override protected void onPause() {
        super.onPause();
        if (web != null) { web.evaluateJavascript("window.__jogo && __jogo.pausar()", null); web.onPause(); web.pauseTimers(); }
    }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); web.resumeTimers(); } telaCheia(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
