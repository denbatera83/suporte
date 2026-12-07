package br.ryan.trilhadourada;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.JavascriptInterface;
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

/** Trilha Dourada: o jogo inteiro roda de dentro do app, sem internet. */
public class MainActivity extends Activity {
    private static final String CASA = "appassets.androidplatform.net";
    private WebView web;
    private boolean pronto = false;
    private static final String PERM_NOTIF = "android.permission.POST_NOTIFICATIONS";

    /** Ponte com o jogo: guarda recorde e cofre (para as mensagens) e liga/desliga os lembretes. */
    public class Ponte {
        @JavascriptInterface public void salva(int recorde, int cofre) { Lembrete.prefs(MainActivity.this).edit().putInt("recorde", recorde).putInt("cofre", cofre).apply(); }
        @JavascriptInterface public boolean ligados() { return Lembrete.ligado(MainActivity.this); }
        @JavascriptInterface public void liga(final boolean on) {
            Lembrete.prefs(MainActivity.this).edit().putBoolean("lembretes", on).apply();
            Lembrete.agenda(MainActivity.this);
            if (on) runOnUiThread(new Runnable() { public void run() { pedeNotificacao(true); } });
        }
    }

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
        web.addJavascriptInterface(new Ponte(), "AppTrilha");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return url == null || !url.startsWith("https://" + CASA); }
            @Override public void onPageFinished(WebView v, String url) {
                new Handler().postDelayed(new Runnable() { public void run() { mostrar(); } }, 700);
            }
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
    private void mostrar() {
        if (pronto || web == null) return; pronto = true;
        web.setAlpha(0f); web.setVisibility(View.VISIBLE); web.animate().alpha(1f).setDuration(350).start();
        new Handler().postDelayed(new Runnable() { public void run() { getWindow().setBackgroundDrawable(null); } }, 500);
        new Handler().postDelayed(new Runnable() { public void run() { pedeNotificacao(false); } }, 1500);
    }
    /** Pede licença para mandar notificação (Android 13+) e manda uma de boas-vindas na primeira vez. */
    private void pedeNotificacao(boolean confirma) {
        if (!Lembrete.ligado(this)) return;
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(PERM_NOTIF) != PackageManager.PERMISSION_GRANTED) {
            if (confirma || !Lembrete.prefs(this).getBoolean("pediu", false)) { Lembrete.prefs(this).edit().putBoolean("pediu", true).apply(); requestPermissions(new String[] { PERM_NOTIF }, 5); }
            return;
        }
        boasVindas(confirma);
    }
    private void boasVindas(boolean sempre) {
        if (!sempre && Lembrete.prefs(this).getBoolean("boasVindas", false)) return;
        Lembrete.prefs(this).edit().putBoolean("boasVindas", true).apply();
        Lembrete.mostra(this, "🔔 Lembretes ligados!", "Todo dia às 17:30 eu te chamo para correr e pegar moedas na Trilha Dourada. 🪙");
        Lembrete.agenda(this);
    }
    @Override public void onRequestPermissionsResult(int cod, String[] perms, int[] res) {
        if (cod == 5 && res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) boasVindas(false);
    }
    private void telaCheia() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) telaCheia(); }
    // VOLTAR: no jogo pausa; na pausa continua; no fim volta ao menu; no menu pergunta se quer sair
    @Override public void onBackPressed() {
        if (web == null || !pronto) { finish(); return; }
        web.evaluateJavascript("window.__trilha ? __trilha.voltar() : false", new ValueCallback<String>() {
            public void onReceiveValue(String r) { if (!"true".equals(r)) perguntaSair(); }
        });
    }
    private void perguntaSair() {
        new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle("Sair da Trilha Dourada?")
            .setMessage("Suas moedas e o seu recorde ficam guardados.")
            .setPositiveButton("Sair", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { finish(); } })
            .setNegativeButton("Continuar jogando", null)
            .setOnDismissListener(new DialogInterface.OnDismissListener() { public void onDismiss(DialogInterface d) { telaCheia(); } })
            .show();
    }
    @Override protected void onPause() {
        super.onPause();
        if (web != null) { web.evaluateJavascript("window.__trilha && __trilha.pausar()", null); web.onPause(); web.pauseTimers(); }
    }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); web.resumeTimers(); } telaCheia(); }
    @Override protected void onStop() { super.onStop(); Lembrete.agenda(this); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
