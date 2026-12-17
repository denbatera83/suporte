package br.ryan.duda;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;

/** Duda: o site roda de dentro do app. Voz e microfone usam os do próprio Android. */
public class MainActivity extends Activity {
    private static final String CASA = "appassets.androidplatform.net";
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsPronto = false, ttsFalhou = false;
    private final List<String[]> esperando = new ArrayList<String[]>();
    private SpeechRecognizer sr;
    private PermissionRequest pedido;

    private void js(final String code) {
        runOnUiThread(new Runnable() { public void run() { if (web != null) web.evaluateJavascript(code, null); } });
    }
    private static String q(String s) { return JSONObject.quote(s == null ? "" : s); }

    public class Ponte {
        @JavascriptInterface public void falar(String id, String texto, float vel, float tom) {
            synchronized (esperando) {
                if (ttsFalhou) { js("window.__tts&&__tts('end'," + q(id) + ")"); return; }
                if (!ttsPronto) { esperando.add(new String[]{id, texto, "" + vel, "" + tom}); return; }
            }
            dizer(id, texto, vel, tom);
        }
        @JavascriptInterface public void calar() { synchronized (esperando) { esperando.clear(); } if (tts != null && ttsPronto) tts.stop(); }
        @JavascriptInterface public void ouvir() { runOnUiThread(new Runnable() { public void run() { comecaOuvir(); } }); }
        @JavascriptInterface public void pararOuvir() { runOnUiThread(new Runnable() { public void run() { if (sr != null) sr.stopListening(); } }); }
        @JavascriptInterface public void cancelarOuvir() { runOnUiThread(new Runnable() { public void run() { if (sr != null) sr.cancel(); } }); }
        @JavascriptInterface public void telaLigada(final boolean on) {
            runOnUiThread(new Runnable() { public void run() {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } });
        }
        @JavascriptInterface public void sair() { runOnUiThread(new Runnable() { public void run() { finish(); } }); }
    }

    private void dizer(String id, String texto, float vel, float tom) {
        try {
            tts.setSpeechRate(Math.max(0.5f, Math.min(2f, vel)));
            tts.setPitch(Math.max(0.5f, Math.min(2f, tom)));
            tts.speak(texto, TextToSpeech.QUEUE_ADD, new Bundle(), id);
        } catch (Exception e) { js("window.__tts&&__tts('end'," + q(id) + ")"); }
    }

    private void escolheVoz() {
        try {
            Voice melhor = null; int nota = 0;
            for (Voice v : tts.getVoices()) {
                Locale l = v.getLocale();
                if (l == null || !"pt".equals(l.getLanguage()) || !"BR".equalsIgnoreCase(l.getCountry())) continue;
                String n = v.getName().toLowerCase(Locale.ROOT); int s = 20;
                if (n.contains("female") || n.contains("smtf")) s += 10;
                if (n.contains("#male") || n.contains("smtm")) s -= 15;
                if (v.isNetworkConnectionRequired()) s -= 3;
                if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) s -= 30;
                if (s > nota) { nota = s; melhor = v; }
            }
            if (melhor != null && nota >= 30) tts.setVoice(melhor);
        } catch (Exception e) { }
    }

    private void comecaOuvir() {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 2);
            js("window.__stt&&(__stt('erro','not-allowed'),__stt('fim'))"); return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { js("window.__stt&&(__stt('erro','service-not-allowed'),__stt('fim'))"); return; }
        if (sr != null) { try { sr.destroy(); } catch (Exception e) { } }
        final SpeechRecognizer meu = SpeechRecognizer.createSpeechRecognizer(this);
        sr = meu;
        {
            sr.setRecognitionListener(new RecognitionListener() {
                private void js(String c) { if (sr == meu) MainActivity.this.js(c); }
                public void onReadyForSpeech(Bundle b) { js("window.__stt&&__stt('start')"); }
                public void onBeginningOfSpeech() { }
                public void onRmsChanged(float v) { }
                public void onBufferReceived(byte[] b) { }
                public void onEndOfSpeech() { }
                public void onError(int e) {
                    String n = (e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) ? "no-speech"
                        : e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "not-allowed"
                        : (e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || e == SpeechRecognizer.ERROR_SERVER || e == 10 || e == 11) ? "network"
                        : (e == 12 || e == 13) ? "language-not-supported" : "aborted";
                    js("window.__stt&&(__stt('erro'," + q(n) + "),__stt('fim'))");
                }
                public void onResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String t = (r != null && r.size() > 0) ? r.get(0) : "";
                    if (t.length() > 0) js("window.__stt&&(__stt('final'," + q(t) + "),__stt('fim'))");
                    else js("window.__stt&&(__stt('erro','no-speech'),__stt('fim'))");
                }
                public void onPartialResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (r != null && r.size() > 0 && r.get(0).length() > 0) js("window.__stt&&__stt('parcial'," + q(r.get(0)) + ")");
                }
                public void onEvent(int t, Bundle b) { }
            });
        }
        Intent it = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
        it.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        it.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        try { sr.startListening(it); } catch (Exception x) { js("window.__stt&&(__stt('erro','aborted'),__stt('fim'))"); }
    }

    private static String tipo(String c) {
        if (c.endsWith(".html")) return "text/html"; if (c.endsWith(".js")) return "application/javascript";
        if (c.endsWith(".jpg")) return "image/jpeg"; if (c.endsWith(".png")) return "image/png"; return "application/octet-stream";
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            public void onInit(int st) {
                List<String[]> l;
                synchronized (esperando) {
                    if (st == TextToSpeech.SUCCESS) {
                        tts.setLanguage(new Locale("pt", "BR"));
                        escolheVoz();
                        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            public void onStart(String id) { js("window.__tts&&__tts('start'," + q(id) + ")"); }
                            public void onDone(String id) { js("window.__tts&&__tts('end'," + q(id) + ")"); }
                            public void onError(String id) { js("window.__tts&&__tts('end'," + q(id) + ")"); }
                        });
                        ttsPronto = true;
                    } else ttsFalhou = true;
                    l = new ArrayList<String[]>(esperando); esperando.clear();
                }
                for (String[] e : l) {
                    if (ttsPronto) dizer(e[0], e[1], Float.parseFloat(e[2]), Float.parseFloat(e[3]));
                    else js("window.__tts&&__tts('end'," + q(e[0]) + ")");
                }
            }
        });
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0f0d17"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Ponte(), "DudaNativo");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() { public void run() {
                    boolean cam = false;
                    for (String x : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) cam = true;
                    if (cam && Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                        pedido = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, 3); return;
                    }
                    r.grant(r.getResources());
                } });
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url != null && url.startsWith("https://" + CASA)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!"https".equals(u.getScheme()) || !CASA.equals(u.getHost())) return null;
                String c = u.getPath(); if (c == null || c.equals("/")) c = "/index.html";
                try { InputStream in = getAssets().open(c.substring(1)); return new WebResourceResponse(tipo(c), "UTF-8", in); }
                catch (Exception e) { return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<String, String>(), null); }
            }
        });
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
        web.loadUrl("https://" + CASA + "/index.html");
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
        if (code == 3 && pedido != null) {
            if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) pedido.grant(pedido.getResources()); else pedido.deny();
            pedido = null;
        }
    }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onPause() {
        super.onPause();
        if (tts != null && ttsPronto) tts.stop();
        if (sr != null) sr.cancel();
        if (web != null) web.onPause();
    }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (sr != null) sr.destroy();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
