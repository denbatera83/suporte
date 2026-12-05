package br.ryan.cinemavr;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.PermissionRequest;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.view.Gravity;
import android.webkit.JavascriptInterface;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.InputStream;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.HashMap;

/** CINEMA VR: uma sala de cinema para o Cardboard. As fotos e vídeos da galeria passam no telão; nada sai do celular. */
public class MainActivity extends Activity {
    private static final String CASA = "appassets.androidplatform.net";
    private static final int ESCOLHER = 42, PEDIR_CAMERA = 43;
    private PermissionRequest pedidoCamera;
    private WebView web;
    private ValueCallback<Uri[]> escolha;
    private String compartilhado; // link que veio do Compartilhar do YouTube
    private boolean carregou = false;
    private FrameLayout raiz;
    // 🔎 YouTube dentro do app: escolhe o vídeo e aperta 🍿 Ver no Cinema VR
    private LinearLayout ytCaixa; private WebView ytWeb; private Button ytVer; private String ytAchado; private String ultimoClip = "";
    private static final Pattern ID_YT = Pattern.compile("(?:youtu\\.be/|[?&]v=|/shorts/|/live/)([A-Za-z0-9_-]{11})");

    private static String tipo(String c) {
        if (c.endsWith(".html")) return "text/html"; if (c.endsWith(".js")) return "application/javascript";
        if (c.endsWith(".png")) return "image/png"; if (c.endsWith(".json")) return "application/json"; return "application/octet-stream";
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) { carregou = true; entregaLink(); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return url == null || !(url.startsWith("https://" + CASA) || url.startsWith("blob:")); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!"https".equals(u.getScheme()) || !CASA.equals(u.getHost())) return null;
                String c = u.getPath(); if (c == null || c.equals("/")) c = "/index.html";
                try { InputStream in = getAssets().open(c.substring(1)); return new WebResourceResponse(tipo(c), "UTF-8", in); }
                catch (Exception e) { return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<String, String>(), null); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            // 🎬 Vídeos e 🖼️ Fotos: abre a galeria do celular (dá para escolher vários)
            // ✋ Mãos: a página pede a câmera de trás; o app pede a permissão do Android se ainda não tiver
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() { public void run() {
                    boolean querCamera = false;
                    for (String x : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) querCamera = true;
                    if (!querCamera) { r.deny(); return; }
                    if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                        pedidoCamera = r; requestPermissions(new String[]{ Manifest.permission.CAMERA }, PEDIR_CAMERA);
                    } else r.grant(new String[]{ PermissionRequest.RESOURCE_VIDEO_CAPTURE });
                }});
            }
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (escolha != null) escolha.onReceiveValue(null);
                escolha = cb;
                String t = "video/*"; String[] a = p.getAcceptTypes();
                if (a != null && a.length > 0 && a[0] != null && a[0].length() > 0) t = a[0];
                Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(t);
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(Intent.createChooser(i, t.startsWith("image") ? "Escolha as fotos" : "Escolha os vídeos"), ESCOLHER); }
                catch (Exception e) { escolha = null; return false; }
                return true;
            }
        });
        web.addJavascriptInterface(new Ponte(), "AppCinema");
        raiz = new FrameLayout(this); raiz.setBackgroundColor(Color.BLACK);
        raiz.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(raiz);
        esconderBarras();
        pegaLink(getIntent());
        web.loadUrl("https://" + CASA + "/index.html");
    }
    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != ESCOLHER || escolha == null) return;
        Uri[] r = null;
        if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) { int n = data.getClipData().getItemCount(); r = new Uri[n]; for (int k = 0; k < n; k++) r[k] = data.getClipData().getItemAt(k).getUri(); }
            else if (data.getData() != null) r = new Uri[]{ data.getData() };
        }
        escolha.onReceiveValue(r); escolha = null; esconderBarras();
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); pegaLink(i); }
    private void pegaLink(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        String t = i.getStringExtra(Intent.EXTRA_TEXT); if (t == null || t.length() == 0) return;
        compartilhado = t; entregaLink();
    }
    private void entregaLink() {
        if (!carregou || compartilhado == null || web == null) return;
        String t = compartilhado; compartilhado = null;
        web.evaluateJavascript("window.__compartilhado && window.__compartilhado(" + org.json.JSONObject.quote(t) + ")", null);
    }
    private void esconderBarras() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    // voltou para o app com um link do YouTube copiado? o cinema já coloca ele na caixinha
    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f); if (!f) return; esconderBarras();
        if (ytCaixa != null || !carregou) return;
        String t = leClip();
        if (t != null && t.contains("youtu") && !t.equals(ultimoClip)) { ultimoClip = t; web.evaluateJavascript("window.__linkCopiado && window.__linkCopiado(" + org.json.JSONObject.quote(t) + ")", null); }
    }
    private String leClip() {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (cm == null || !cm.hasPrimaryClip()) return null;
            ClipData c = cm.getPrimaryClip(); if (c == null || c.getItemCount() == 0) return null;
            CharSequence t = c.getItemAt(0).coerceToText(this); return t == null ? null : t.toString();
        } catch (Exception e) { return null; }
    }
    /** O que a página do cinema pode pedir para o app. */
    public class Ponte {
        @JavascriptInterface public void abrirYouTube() { runOnUiThread(new Runnable() { public void run() { abreYT(); } }); }
        // só devolve link do YouTube (o resto que estiver copiado fica em segredo)
        @JavascriptInterface public String colar() { String t = leClip(); return t != null && t.contains("youtu") ? t : ""; }
    }
    private void abreYT() {
        if (ytCaixa != null) return;
        ytCaixa = new LinearLayout(this); ytCaixa.setOrientation(LinearLayout.VERTICAL); ytCaixa.setBackgroundColor(Color.BLACK);
        LinearLayout topo = new LinearLayout(this); topo.setOrientation(LinearLayout.HORIZONTAL); topo.setGravity(Gravity.CENTER_VERTICAL); topo.setBackgroundColor(0xFF1A1A26);
        Button volta = new Button(this); volta.setText("✕ Voltar"); volta.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { fechaYT(); } });
        TextView dica = new TextView(this); dica.setText("Escolha um vídeo e aperte 🍿 Ver no Cinema VR"); dica.setTextColor(Color.WHITE); dica.setTextSize(16); dica.setPadding(20, 0, 20, 0);
        topo.addView(volta); topo.addView(dica, new LinearLayout.LayoutParams(0, -2, 1));
        ytWeb = new WebView(this);
        WebSettings s = ytWeb.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        ytWeb.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { if (url != null && (url.startsWith("https://") || url.startsWith("http://"))) { checaYT(url); return false; } return true; }
            @Override public void doUpdateVisitedHistory(WebView v, String url, boolean r) { checaYT(url); }
            @Override public void onPageFinished(WebView v, String url) { checaYT(url); }
        });
        ytVer = new Button(this); ytVer.setText("🍿 Ver no Cinema VR"); ytVer.setTextSize(22); ytVer.setTextColor(Color.WHITE); ytVer.setBackgroundColor(0xFFE01F1F); ytVer.setVisibility(View.GONE);
        ytVer.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { String t = ytAchado; fechaYT(); if (t != null) { compartilhado = t; entregaLink(); } } });
        ytCaixa.addView(topo, new LinearLayout.LayoutParams(-1, -2));
        ytCaixa.addView(ytWeb, new LinearLayout.LayoutParams(-1, 0, 1));
        ytCaixa.addView(ytVer, new LinearLayout.LayoutParams(-1, -2));
        raiz.addView(ytCaixa, new FrameLayout.LayoutParams(-1, -1));
        ytWeb.loadUrl("https://m.youtube.com/");
    }
    private void checaYT(String url) {
        if (ytVer == null) return;
        Matcher m = url == null ? null : ID_YT.matcher(url);
        if (m != null && m.find()) { ytAchado = "https://youtu.be/" + m.group(1); ytVer.setVisibility(View.VISIBLE); }
        else { ytAchado = null; ytVer.setVisibility(View.GONE); }
    }
    private void fechaYT() {
        if (ytCaixa == null) return;
        try { ytWeb.loadUrl("about:blank"); raiz.removeView(ytCaixa); ytWeb.destroy(); } catch (Exception e) { }
        ytCaixa = null; ytWeb = null; ytVer = null; ytAchado = null; esconderBarras();
    }
    // VOLTAR: no cinema volta para o menu; no menu fecha o app
    @Override public void onBackPressed() {
        if (ytWeb != null) { if (ytWeb.canGoBack()) ytWeb.goBack(); else fechaYT(); return; }
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(window.__voltar && window.__voltar()) ? 1 : 0", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"1".equals(v)) finish(); } });
    }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); if (ytWeb != null) ytWeb.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); if (ytWeb != null) ytWeb.onResume(); esconderBarras(); }
    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req != PEDIR_CAMERA || pedidoCamera == null) return;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) pedidoCamera.grant(new String[]{ PermissionRequest.RESOURCE_VIDEO_CAPTURE });
        else pedidoCamera.deny();
        pedidoCamera = null;
    }
}
