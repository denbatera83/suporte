// CINEMA VR para iPhone: o mesmo cinema do Android, dentro de um app.
// A página do cinema (cinema.html) vai junto no app; fotos e vídeos não saem do celular.
import UIKit
import WebKit
import AVFoundation

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // o som toca mesmo com o iPhone no silencioso
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
        try? AVAudioSession.sharedInstance().setActive(true)
        UIApplication.shared.isIdleTimerDisabled = true // a tela não apaga durante o filme
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = CinemaViewController()
        window?.makeKeyAndVisible()
        return true
    }
}

/// Transforma um texto em texto de JavaScript (com aspas), para mandar para a página.
func textoJS(_ t: String) -> String {
    guard let d = try? JSONSerialization.data(withJSONObject: [t]), let a = String(data: d, encoding: .utf8) else { return "''" }
    return "(\(a))[0]"
}

/// Acha o número do vídeo num link do YouTube.
func idDoYouTube(_ s: String?) -> String? {
    guard let s = s, let re = try? NSRegularExpression(pattern: "(?:youtu\\.be/|[?&]v=|/shorts/|/live/)([A-Za-z0-9_-]{11})") else { return nil }
    guard let m = re.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)), let r = Range(m.range(at: 1), in: s) else { return nil }
    return String(s[r])
}

final class CinemaViewController: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private var carregou = false

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override func loadView() {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true                 // vídeo dentro do cinema, não em tela cheia
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.userContentController.add(self, name: "cinema") // a página chama o app por aqui
        cfg.userContentController.addUserScript(WKUserScript(source: "window.__appIOS = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: .zero, configuration: cfg)
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.backgroundColor = .black
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        if #available(iOS 16.4, *) { web.isInspectable = true }
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        carregaCinema()
    }
    private func carregaCinema() {
        guard let url = Bundle.main.url(forResource: "cinema", withExtension: "html"),
              let html = try? String(contentsOf: url, encoding: .utf8) else { return }
        // endereço "https" para a página poder usar a câmera, o YouTube e a sala com o amigo
        web.loadHTMLString(html, baseURL: URL(string: "https://denbatera83.github.io/suporte/cinema-vr/"))
    }

    // giroscópio e passos: o app já deixa (só a página do cinema, não os vídeos de dentro)
    func webView(_ webView: WKWebView, requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(frame.isMainFrame ? .grant : .deny)
    }
    // câmera para as mãos (o iPhone ainda pergunta na primeira vez)
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(frame.isMainFrame && type == .camera ? .grant : .deny)
    }
    // links que tentam abrir janela nova: YouTube abre aqui dentro; o resto, no Safari
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = navigationAction.request.url {
            if (u.host ?? "").contains("youtube.com") { abreYouTube() } else { UIApplication.shared.open(u) }
        }
        return nil
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // o cinema nunca sai da página dele; um link de fora abre no Safari
        if carregou, navigationAction.targetFrame?.isMainFrame == true, let u = navigationAction.request.url, u.scheme == "http" || u.scheme == "https" {
            UIApplication.shared.open(u); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { carregou = true }
    // se o iPhone fechar a página por falta de memória, abre de novo
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { carregou = false; carregaCinema() }

    // pedidos da página: "youtube" (procurar vídeo) e "colar" (link copiado)
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let pedido = message.body as? String else { return }
        if pedido == "youtube" { abreYouTube() }
        else if pedido == "colar" { manda("window.__colado", UIPasteboard.general.string ?? "") }
    }
    private func manda(_ funcao: String, _ texto: String) {
        web.evaluateJavaScript("\(funcao) && \(funcao)(\(textoJS(texto)))", completionHandler: nil)
    }
    private func abreYouTube() {
        guard presentedViewController == nil else { return }
        let yt = YouTubeViewController()
        yt.aoEscolher = { [weak self] link in self?.manda("window.__compartilhado", link) }
        yt.modalPresentationStyle = .fullScreen
        present(yt, animated: true)
    }
}

/// 🔎 O YouTube dentro do app: escolha o vídeo e aperte 🍿 Ver no Cinema VR.
final class YouTubeViewController: UIViewController, WKNavigationDelegate {
    var aoEscolher: ((String) -> Void)?
    private let web: WKWebView = {
        let c = WKWebViewConfiguration(); c.allowsInlineMediaPlayback = true
        return WKWebView(frame: .zero, configuration: c)
    }()
    private let ver = UIButton(type: .system)
    private var achado: String?
    private var olhaLink: NSKeyValueObservation?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.1, green: 0.1, blue: 0.15, alpha: 1)
        let voltar = UIButton(type: .system)
        voltar.setTitle("✕ Voltar", for: .normal)
        voltar.titleLabel?.font = .boldSystemFont(ofSize: 18)
        voltar.tintColor = .white
        voltar.addTarget(self, action: #selector(fechar), for: .touchUpInside)
        let dica = UILabel()
        dica.text = "Escolha um vídeo e aperte 🍿"
        dica.textColor = .white
        dica.font = .systemFont(ofSize: 15)
        let topo = UIStackView(arrangedSubviews: [voltar, dica])
        topo.spacing = 16
        ver.setTitle("🍿 Ver no Cinema VR", for: .normal)
        ver.titleLabel?.font = .boldSystemFont(ofSize: 22)
        ver.backgroundColor = UIColor(red: 0.88, green: 0.12, blue: 0.12, alpha: 1)
        ver.tintColor = .white
        ver.layer.cornerRadius = 14
        ver.isHidden = true
        ver.addTarget(self, action: #selector(escolher), for: .touchUpInside)
        for v in [topo, web, ver] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            topo.topAnchor.constraint(equalTo: g.topAnchor, constant: 6),
            topo.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 12),
            topo.trailingAnchor.constraint(lessThanOrEqualTo: g.trailingAnchor, constant: -12),
            topo.heightAnchor.constraint(equalToConstant: 40),
            web.topAnchor.constraint(equalTo: topo.bottomAnchor, constant: 6),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: ver.topAnchor, constant: -8),
            ver.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 12),
            ver.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            ver.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -8),
            ver.heightAnchor.constraint(equalToConstant: 56),
        ])
        web.navigationDelegate = self
        // o YouTube troca de vídeo sem recarregar a página, então olhamos o endereço o tempo todo
        olhaLink = web.observe(\.url, options: [.new]) { [weak self] w, _ in self?.checa(w.url?.absoluteString) }
        web.load(URLRequest(url: URL(string: "https://m.youtube.com/")!))
    }
    private func checa(_ link: String?) {
        if let id = idDoYouTube(link) { achado = "https://youtu.be/" + id; ver.isHidden = false }
        else { achado = nil; ver.isHidden = true }
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let s = navigationAction.request.url?.scheme ?? ""
        decisionHandler(["http", "https", "about", "blob", "data"].contains(s) ? .allow : .cancel) // não pula para o app do YouTube
    }
    @objc private func fechar() { web.loadHTMLString("", baseURL: nil); dismiss(animated: true) }
    @objc private func escolher() {
        guard let link = achado else { return }
        web.loadHTMLString("", baseURL: nil)
        let cb = aoEscolher
        dismiss(animated: true) { cb?(link) }
    }
}
