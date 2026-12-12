/* =====================================================================
   RYAN OS — programa portátil (Windows e Linux), feito com Electron.
   Roda direto do pendrive, sem Chrome nem Edge, e guarda TUDO dentro
   da pasta RyanOS do pendrive (nada fica no computador).

   Pendrive:
     RyanOS.exe                 (Windows: abre o programa)
     Ryan OS (Linux).sh         (Linux/Puppy: abre o programa)
     RyanOS/RyanOS.html         (o sistema; também abre no Chrome/Edge)
     RyanOS/windows/            (este programa, versão Windows)
     RyanOS/linux/              (este programa, versão Linux)
     RyanOS/dados/              (configurações, papel de parede, progresso)
   ===================================================================== */
'use strict';
const { app, BrowserWindow, ipcMain, Menu, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const WIN = process.platform === 'win32';
// ---------- onde fica cada coisa ----------
const PASTA_PROG = path.dirname(process.execPath);          // RyanOS/windows ou RyanOS/linux
const PASTA_RYAN = path.resolve(PASTA_PROG, '..');           // RyanOS
const RAIZ = path.resolve(PASTA_RYAN, '..');                 // o pendrive (onde está a pasta RyanOS)
const DADOS = path.join(PASTA_RYAN, 'dados');
const SISTEMA = path.join(DADOS, WIN ? 'sistema-windows' : 'sistema-linux');
const TEMP = path.join(SISTEMA, 'temp');
const SALVO = path.join(DADOS, 'salvo.json');

// ---------- tudo que o "navegador de dentro" grava vai para o pendrive ----------
for (const p of [DADOS, SISTEMA, TEMP]) { try { fs.mkdirSync(p, { recursive: true }); } catch (e) {} }
process.env.TMP = process.env.TEMP = process.env.TMPDIR = TEMP;
if (!WIN) {
  const casaVelha = process.env.HOME || '/root';
  if (!process.env.XAUTHORITY && fs.existsSync(path.join(casaVelha, '.Xauthority'))) process.env.XAUTHORITY = path.join(casaVelha, '.Xauthority');
  const casa = path.join(SISTEMA, 'casa');
  try { fs.mkdirSync(casa, { recursive: true }); } catch (e) {}
  process.env.HOME = casa;
  process.env.XDG_CONFIG_HOME = path.join(casa, '.config');
  process.env.XDG_CACHE_HOME = path.join(casa, '.cache');
  process.env.XDG_DATA_HOME = path.join(casa, '.local', 'share');
  if (process.getuid && process.getuid() === 0) app.commandLine.appendSwitch('no-sandbox'); // o Puppy roda como root
}
app.setPath('appData', SISTEMA);
app.setPath('userData', SISTEMA);
app.setPath('sessionData', SISTEMA);
app.setPath('temp', TEMP);
app.setPath('crashDumps', path.join(SISTEMA, 'crash'));
app.setPath('logs', path.join(SISTEMA, 'logs'));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disk-cache-size', String(16 * 1024 * 1024)); // cache pequeno: pendrive é lento
app.commandLine.appendSwitch('disable-features', 'Translate,MediaRouter,SpareRendererForSitePerProcess');

// ---------- só um Ryan OS aberto por vez ----------
function travaUnica() {
  if (WIN) return app.requestSingleInstanceLock();
  // Linux: o pendrive (FAT32) não aceita os "atalhos" e sockets que o Electron usa para isso,
  // então a trava é um arquivo com o número do processo.
  const trava = path.join(SISTEMA, 'aberto.pid');
  try {
    const pid = parseInt(fs.readFileSync(trava, 'utf8'), 10);
    if (pid && pid !== process.pid) { process.kill(pid, 0); if (/ryanos|electron/i.test(fs.readlinkSync('/proc/' + pid + '/exe'))) return false; }
  } catch (e) {}
  try { fs.writeFileSync(trava, String(process.pid)); } catch (e) {}
  process.on('exit', () => { try { fs.rmSync(trava, { force: true }); } catch (e) {} });
  return true;
}
if (!travaUnica()) app.exit(0);

// ---------- caminhos seguros: só dentro do pendrive ----------
const PROTEGIDAS = ['windows', 'linux', 'dados'].map(n => path.join(PASTA_RYAN, n));
const ARQS_PROTEGIDOS = [path.join(RAIZ, 'RyanOS.exe'), path.join(RAIZ, 'Ryan OS (Linux).sh'), path.join(PASTA_RYAN, 'RyanOS.html')];
const NOME_RUIM = WIN ? /[\\:*?"<>|\0]/ : /\0/;
function caminho(rel) {
  if (typeof rel !== 'string') throw erro('Caminho inválido.', 'TypeError');
  const partes = rel.split('/').filter(Boolean);
  if (partes.some(p => p === '.' || p === '..' || NOME_RUIM.test(p))) throw erro('Nome inválido.', 'TypeError');
  const p = path.resolve(RAIZ, ...partes);
  const r = path.relative(RAIZ, p);
  if (r.startsWith('..') || path.isAbsolute(r)) throw erro('Isso fica fora do pendrive.', 'SecurityError');
  return p;
}
const igual = (a, b) => WIN ? a.toLowerCase() === b.toLowerCase() : a === b;
// p fica DENTRO da pasta pai (e não é a própria pasta)?
const dentro = (pai, p) => { const r = path.relative(pai, p); return r !== '' && !r.startsWith('..') && !path.isAbsolute(r); };
function protegido(p, tambemAPasta) {
  if (tambemAPasta && igual(p, PASTA_RYAN)) return true;
  if (ARQS_PROTEGIDOS.some(l => igual(l, p))) return true;
  return PROTEGIDAS.some(d => igual(d, p) || dentro(d, p));
}
function proibir(p, tambemAPasta) { if (protegido(p, tambemAPasta)) throw erro('Esta parte é do próprio Ryan OS e não pode ser mudada.', 'NoModificationAllowedError'); }
function erro(msg, nome) { const e = new Error(msg); e.nomeDom = nome; return e; }
function traduz(e) {
  if (e.nomeDom) return { erro: e.message, nome: e.nomeDom };
  const c = e.code;
  if (c === 'ENOENT') return { erro: 'Não achei esse arquivo ou pasta (o pendrive foi tirado?).', nome: 'NotFoundError' };
  if (c === 'EEXIST' || c === 'ERR_FS_CP_EEXIST' || c === 'ENOTEMPTY') return { erro: 'Já existe um item com esse nome aqui.', nome: 'InvalidModificationError' };
  if (c === 'EACCES' || c === 'EPERM' || c === 'EROFS') return { erro: 'Sem permissão para mexer aqui (o pendrive pode estar travado contra gravação).', nome: 'NotAllowedError' };
  if (c === 'ENOSPC') return { erro: 'O pendrive está cheio.', nome: 'QuotaExceededError' };
  if (c === 'EBUSY') return { erro: 'Esse arquivo está sendo usado por outro programa.', nome: 'NoModificationAllowedError' };
  if (c === 'ENAMETOOLONG') return { erro: 'O nome é comprido demais.', nome: 'TypeError' };
  return { erro: e.message || String(e), nome: 'UnknownError' };
}
// cada pedido devolve {ok: valor} ou {erro, nome}: a página transforma em erro bonito
function trata(canal, f) { ipcMain.handle(canal, async (ev, ...a) => { try { return { ok: await f(...a) }; } catch (e) { return traduz(e); } }); }

trata('listar', async rel => {
  const p = caminho(rel), r = [];
  for (const d of await fs.promises.readdir(p, { withFileTypes: true })) {
    let pasta = d.isDirectory();
    if (d.isSymbolicLink()) { try { pasta = (await fs.promises.stat(path.join(p, d.name))).isDirectory(); } catch (e) { continue; } }
    else if (!d.isFile() && !pasta) continue;
    r.push([d.name, pasta]);
  }
  return r;
});
trata('stat', async rel => { try { const s = await fs.promises.stat(caminho(rel)); return { d: s.isDirectory(), t: s.size, m: s.mtimeMs }; } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null; throw e; } });
trata('ler', async rel => fs.promises.readFile(caminho(rel)));
trata('gravar', async (rel, dados) => { const p = caminho(rel); proibir(p, true); await fs.promises.writeFile(p, Buffer.from(dados)); return true; });
trata('criar-pasta', async rel => { const p = caminho(rel); proibir(p, true); await fs.promises.mkdir(p, { recursive: true }); return true; });
trata('apagar', async rel => { const p = caminho(rel); if (igual(p, RAIZ)) throw erro('Não dá para apagar o pendrive inteiro.', 'NoModificationAllowedError'); proibir(p, true); await fs.promises.rm(p, { recursive: true, force: false }); return true; });
trata('mover', async (de, para) => {
  const a = caminho(de), b = caminho(para);
  proibir(a, true); proibir(b, true);
  if (a.toLowerCase() !== b.toLowerCase() && fs.existsSync(b)) throw erro('Já existe um item com esse nome aqui.', 'InvalidModificationError');
  if (dentro(a, b)) throw erro('Não dá para pôr uma pasta dentro dela mesma.', 'InvalidModificationError');
  await fs.promises.rename(a, b); return true;
});
trata('copiar', async (de, para) => {
  const a = caminho(de), b = caminho(para);
  proibir(b, true);
  if (fs.existsSync(b)) throw erro('Já existe um item com esse nome aqui.', 'InvalidModificationError');
  if (dentro(a, b)) throw erro('Não dá para pôr uma pasta dentro dela mesma.', 'InvalidModificationError');
  await fs.promises.cp(a, b, { recursive: true, errorOnExist: true, force: false, preserveTimestamps: true });
  let total = 0; const soma = async p => { const s = await fs.promises.stat(p); if (s.isDirectory()) { for (const n of await fs.promises.readdir(p)) await soma(path.join(p, n)); } else total += s.size; };
  try { await soma(b); } catch (e) {}
  return total;
});
// memória do pendrive: espaço total/livre de verdade e tamanho de uma pasta
trata('espaco', async () => { const s = await fs.promises.statfs(RAIZ); return { total: s.blocks * s.bsize, livre: s.bavail * s.bsize }; });
async function tamanhoDe(p, cont) {
  let s; try { s = await fs.promises.lstat(p); } catch (e) { return 0; }
  if (!s.isDirectory()) return s.isFile() ? s.size : 0;
  let t = 0, l = [];
  try { l = await fs.promises.readdir(p); } catch (e) { return 0; }
  for (const n of l) { if (++cont.n > 200000) break; t += await tamanhoDe(path.join(p, n), cont); }
  return t;
}
trata('medir', async rel => tamanhoDe(caminho(rel), { n: 0 }));
// arquivos do próprio Ryan OS (papel de parede com foto etc.), na pasta RyanOS/dados
const nomeDado = n => { if (typeof n !== 'string' || !/^[\w.-]{1,60}$/.test(n)) throw erro('Nome inválido.', 'TypeError'); return path.join(DADOS, n); };
trata('dados-ler', async n => { try { return await fs.promises.readFile(nomeDado(n)); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } });
trata('dados-gravar', async (n, dados) => { gravarSeguro(nomeDado(n), Buffer.from(dados)); return true; });
trata('dados-apagar', async n => { await fs.promises.rm(nomeDado(n), { force: true }); return true; });

function nomeDoPendrive() {
  if (WIN) { const raiz = path.parse(RAIZ).root; return igual(raiz, RAIZ) ? `Pendrive (${RAIZ.slice(0, 2).toUpperCase()})` : path.basename(RAIZ); }
  try { // Linux: nome (etiqueta) do pendrive
    const linhas = fs.readFileSync('/proc/mounts', 'utf8').split('\n').map(l => l.split(' ')).filter(x => x[1]);
    let melhor = null; for (const [dev, ponto] of linhas) { const pt = ponto.replace(/\\040/g, ' '); if ((RAIZ === pt || RAIZ.startsWith(pt.endsWith('/') ? pt : pt + '/')) && (!melhor || pt.length > melhor[1].length)) melhor = [dev, pt]; }
    if (melhor && melhor[1] === RAIZ && fs.existsSync('/dev/disk/by-label')) {
      const alvo = fs.realpathSync(melhor[0]);
      for (const n of fs.readdirSync('/dev/disk/by-label')) { try { if (fs.realpathSync(path.join('/dev/disk/by-label', n)) === alvo) return n.replace(/\\x20/g, ' '); } catch (e) {} }
    }
  } catch (e) {}
  return path.basename(RAIZ) || 'Pendrive';
}
ipcMain.handle('info', () => ({ nome: nomeDoPendrive(), plataforma: process.platform, versao: app.getVersion() }));

// ---------- configurações e progresso dos jogos (localStorage) em RyanOS/dados/salvo.json ----------
function gravarSeguro(arq, dados) { const tmp = arq + '.novo'; fs.writeFileSync(tmp, dados); try { fs.renameSync(tmp, arq); } catch (e) { fs.copyFileSync(tmp, arq); fs.rmSync(tmp, { force: true }); } }
ipcMain.on('salvo-ler', ev => { try { ev.returnValue = fs.readFileSync(SALVO, 'utf8'); } catch (e) { ev.returnValue = ''; } });
const gravarSalvo = t => { if (typeof t === 'string' && t.length < 64 * 1024 * 1024) gravarSeguro(SALVO, t); };
ipcMain.on('salvo-gravar', (ev, t) => { try { gravarSalvo(t); } catch (e) {} });
ipcMain.on('salvo-gravar-ja', (ev, t) => { try { gravarSalvo(t); } catch (e) {} ev.returnValue = true; });

// ---------- Ryan Navegador (sites dentro do Ryan OS; login guardado no pendrive) ----------
const NETFLIX = /netflix|nflx/i;
function navegadorSeguro() {
  const sn = session.fromPartition('persist:navegador'); // fica em RyanOS/dados (pendrive)
  sn.setUserAgent(sn.getUserAgent().replace(/\s(Electron|ryanos|ryan-os)\/\S+/gi, ''));
  sn.setPermissionRequestHandler((wc, perm, ok) => ok(['fullscreen', 'clipboard-sanitized-write'].includes(perm)));
  sn.on('will-download', baixarNoPendrive); // só coisas seguras, para a pasta Downloads do pendrive
  // Netflix bloqueada; Google sempre com Busca Segura
  sn.webRequest.onBeforeRequest({ urls: ['*://*.netflix.com/*', '*://netflix.com/*', '*://*.nflxvideo.net/*', '*://*.google.com/search*', '*://*.google.com.br/search*'] }, (d, cb) => {
    if (NETFLIX.test(new URL(d.url).hostname)) return cb({ cancel: true });
    if (/\/search\?/.test(d.url) && !/[?&]safe=active/.test(d.url)) return cb({ redirectURL: d.url + '&safe=active' });
    cb({});
  });
  // YouTube com Modo Restrito
  sn.webRequest.onBeforeSendHeaders({ urls: ['*://*.youtube.com/*', '*://youtube.com/*', '*://*.youtube-nocookie.com/*', '*://youtubei.googleapis.com/*'] }, (d, cb) => {
    d.requestHeaders['YouTube-Restrict'] = 'Moderate'; cb({ requestHeaders: d.requestHeaders });
  });
}
// ---------- downloads do Ryan Navegador: só coisas seguras, para o pendrive ----------
const PODE_BAIXAR = new Set('png jpg jpeg gif webp bmp svg mp3 ogg oga wav m4a aac flac opus weba mp4 webm mkv mov avi m4v pdf txt md csv json srt html htm'.split(' '));
const PROGRAMAS = /\.(exe|bat|cmd|com|msi|apk|vbs|vbe|js|jse|wsf|wsh|scr|pif|ps1|lnk|hta|cpl|jar|reg|dll|sys|sh|run|bin|appimage|deb|rpm)$/i;
const extDe = n => ((n.match(/\.([^.]+)$/) || [])[1] || '').toLowerCase();
function motivoBloqueio(nome) {
  if (/\.(jpe?g|png|gif|bmp|webp|pdf|docx?|txt|mp3|mp4|wav|html?)\s*\.[a-z0-9]{2,8}$/i.test(nome) && PROGRAMAS.test(nome)) return 'nome disfarçado (parece foto ou arquivo comum, mas é programa)';
  if (PROGRAMAS.test(nome)) return 'é um programa, e programas não podem ser baixados no Ryan Navegador';
  if (!PODE_BAIXAR.has(extDe(nome))) return 'esse tipo de arquivo não pode ser baixado (só fotos, músicas, vídeos, PDFs, textos e jogos .html)';
  return null;
}
async function olharPorDentro(p) {
  const fh = await fs.promises.open(p, 'r'), b = Buffer.alloc(4);
  try { await fh.read(b, 0, 4, 0); } finally { await fh.close(); }
  if (b[0] === 0x4d && b[1] === 0x5a) return 'por dentro é um programa (.exe) disfarçado';
  if (b[0] === 0x7f && b.toString('latin1', 1, 4) === 'ELF') return 'por dentro é um programa disfarçado';
  if (b[0] === 0x50 && b[1] === 0x4b) return 'por dentro é um arquivo compactado (pode esconder programas)';
  return null;
}
const limpaNomeDl = n => (String(n || 'arquivo').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/^[.\s]+/, '').trim().slice(0, 120) || 'arquivo');
function nomeLivreFs(dir, nome) { const m = nome.match(/^(.*?)(\.[^.]*)?$/); let n = nome, i = 2; while (fs.existsSync(path.join(dir, n))) n = `${m[1]} (${i++})${m[2] || ''}`; return n; }
const DLS = new Map(); let dlId = 0;
const avisaDl = d => { if (jan && !jan.isDestroyed()) jan.webContents.send('download', d); };
function baixarNoPendrive(e, item) {
  const nome = limpaNomeDl(item.getFilename()), motivo = motivoBloqueio(nome);
  if (motivo) { e.preventDefault(); avisaDl({ tipo: 'bloqueado', nome, motivo }); return; }
  const id = ++dlId, tmp = path.join(TEMP, `baixando-${id}-${Date.now()}`);
  fs.mkdirSync(TEMP, { recursive: true });
  item.setSavePath(tmp); item.pause(); DLS.set(id, item);
  avisaDl({ tipo: 'perguntar', id, nome, tam: item.getTotalBytes() });
  item.on('done', async (ev, estado) => {
    DLS.delete(id);
    try {
      if (estado !== 'completed') { if (estado !== 'cancelled') avisaDl({ tipo: 'falhou', nome }); return; }
      const m2 = await olharPorDentro(tmp);
      if (m2) { avisaDl({ tipo: 'bloqueado', nome, motivo: m2 + ' (o Escudo do Ryan não guardou)' }); return; }
      const pasta = /^html?$/.test(extDe(nome)) ? 'Jogos' : 'Downloads', dir = path.join(RAIZ, pasta);
      await fs.promises.mkdir(dir, { recursive: true });
      const final = nomeLivreFs(dir, nome);
      try { await fs.promises.rename(tmp, path.join(dir, final)); } catch (er) { await fs.promises.copyFile(tmp, path.join(dir, final)); }
      avisaDl({ tipo: 'pronto', nome: final, pasta, rel: pasta + '/' + final });
    } catch (er) { avisaDl({ tipo: 'falhou', nome }); }
    finally { fs.promises.rm(tmp, { force: true }).catch(() => {}); }
  });
}
ipcMain.handle('download-resposta', (ev, id, sim) => { const it = DLS.get(id); if (!it) return false; if (sim) it.resume(); else it.cancel(); return true; });

app.on('web-contents-created', (ev, wc) => {
  // a página do Ryan OS só pode criar <webview> do navegador, sem poderes especiais
  wc.on('will-attach-webview', (e, prefs, params) => {
    delete prefs.preload; prefs.nodeIntegration = false; prefs.contextIsolation = true; prefs.sandbox = true; prefs.webviewTag = false;
    if (params.partition !== 'persist:navegador' || !/^(https?:|about:blank)/i.test(params.src || 'about:blank')) e.preventDefault();
  });
  if (wc.getType() !== 'webview') return;
  const bloqueia = (e, url) => { if (!/^https?:/i.test(url) || NETFLIX.test(url)) e.preventDefault(); };
  wc.on('will-navigate', bloqueia); wc.on('will-redirect', bloqueia);
  // "abrir em nova janela" abre na mesma página do navegador
  wc.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url) && !NETFLIX.test(url)) wc.loadURL(url).catch(() => {}); return { action: 'deny' }; });
});

// ---------- a janela ----------
let jan = null, podeFechar = false, pedidoEm = 0;
const ICONE = path.join(__dirname, 'icone.png');
function abrir() {
  Menu.setApplicationMenu(null);
  const ses = session.fromPartition('persist:ryanos');
  ses.setPermissionRequestHandler((wc, perm, ok) => ok(['fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'clipboard-read', 'keyboardLock'].includes(perm)));
  ses.on('will-download', (e, item) => { item.setSavePath(path.join(TEMP, 'baixado-' + Date.now())); }); // nunca no computador
  navegadorSeguro();
  jan = new BrowserWindow({
    width: 1280, height: 760, fullscreen: true, show: false, backgroundColor: '#05060f', autoHideMenuBar: true, title: 'Ryan OS',
    icon: fs.existsSync(ICONE) ? ICONE : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, partition: 'persist:ryanos', backgroundThrottling: false, webviewTag: true },
  });
  const pagina = [path.join(PASTA_RYAN, 'RyanOS.html'), path.join(__dirname, 'RyanOS.html')].find(p => fs.existsSync(p));
  jan.loadFile(pagina);
  jan.once('ready-to-show', () => jan.show());
  const avisaCheia = () => { if (jan && !jan.isDestroyed()) jan.webContents.send('tela-cheia', jan.isFullScreen()); };
  jan.on('enter-full-screen', avisaCheia); jan.on('leave-full-screen', avisaCheia);
  jan.webContents.on('did-finish-load', avisaCheia);
  // F11 liga/desliga a tela cheia (o menu do navegador não existe aqui)
  jan.webContents.on('before-input-event', (e, inp) => { if (inp.type === 'keyDown' && inp.key === 'F11') { e.preventDefault(); jan.setFullScreen(!jan.isFullScreen()); } });
  // a página nunca sai do Ryan OS (ex.: arrastar um arquivo para a janela)
  jan.webContents.on('will-navigate', (e, url) => { if (url !== jan.webContents.getURL()) e.preventDefault(); });
  jan.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'about:blank' || url === '') return { action: 'allow', overrideBrowserWindowOptions: { fullscreen: false, width: 1100, height: 720, autoHideMenuBar: true, backgroundColor: '#ffffff', icon: fs.existsSync(ICONE) ? ICONE : undefined } };
    if (/^https:\/\//i.test(url)) shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });
  // fechar (Alt+F4 / X): primeiro o Ryan OS pergunta se tem coisa sem salvar
  jan.on('close', e => {
    if (podeFechar) return;
    e.preventDefault();
    if (Date.now() - pedidoEm < 4000) { podeFechar = true; jan.close(); return; } // pediu de novo: fecha mesmo
    pedidoEm = Date.now(); jan.webContents.send('pedir-sair');
  });
  jan.webContents.on('will-prevent-unload', e => { if (podeFechar) e.preventDefault(); });
  jan.on('closed', () => { jan = null; });
}
ipcMain.on('sair', () => { podeFechar = true; if (jan) jan.close(); else app.quit(); });
ipcMain.handle('tela-cheia', () => { if (!jan) return false; jan.setFullScreen(!jan.isFullScreen()); return jan.isFullScreen(); });

app.on('second-instance', () => { if (jan) { if (jan.isMinimized()) jan.restore(); jan.focus(); } });
app.whenReady().then(abrir);
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { try { fs.rmSync(TEMP, { recursive: true, force: true }); } catch (e) {} });
