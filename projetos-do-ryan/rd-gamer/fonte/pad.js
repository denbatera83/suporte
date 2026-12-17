/* =====================================================================
   RYAN OS — controle de videogame (setinha na tela) e teclado na tela
   Mesmos botões do RYAN STATION: A clica, B volta, START = menu.
   ===================================================================== */
const PAD = { x: innerWidth / 2, y: innerHeight / 2, usando: false, ant: {}, segurando: false, alvo: null, range: null, noJogo: null, nome: '', loop: 0, t: 0, hat: -1, segST: 0, ensinando: null, hover: null };
const cursorEl = () => $('#cursor-pad');
function lerPad() {
  let ps = [];
  try { ps = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; } catch (e) {}
  const g = ps.find(p => p.mapping === 'standard') || ps[0];
  if (!g) return null;
  const m = CFG.mapa || {};
  const bt_ = i => { const x = g.buttons[i]; return !!x && (x.pressed || x.value > 0.5); };
  const idx = (n, d) => m[n] !== undefined ? m[n] : d;
  const b = { A: bt_(idx('A', 0)), B: bt_(idx('B', 1)), X: bt_(idx('X', 2)), Y: bt_(idx('Y', 3)), LB: bt_(4), RB: bt_(5), LT: bt_(6), RT: bt_(7), SELECT: bt_(idx('SELECT', 8)), START: bt_(idx('START', 9)), CIMA: bt_(12), BAIXO: bt_(13), ESQ: bt_(14), DIR: bt_(15), HOME: bt_(16) };
  if (CFG.trocarAB) { const t = b.A; b.A = b.B; b.B = t; }
  // controles genéricos: setas num "eixo chapéu"
  if (g.mapping !== 'standard') {
    for (let i = 0; i < g.axes.length; i++) if (Math.abs(g.axes[i]) > 1.05) PAD.hat = i;
    if (PAD.hat >= 0) {
      const v = g.axes[PAD.hat];
      if (Math.abs(v) <= 1.02) {
        const POS = [[-1, 'CIMA'], [-0.714, 'CIMA', 'DIR'], [-0.428, 'DIR'], [-0.143, 'BAIXO', 'DIR'], [0.143, 'BAIXO'], [0.428, 'BAIXO', 'ESQ'], [0.714, 'ESQ'], [1, 'CIMA', 'ESQ']];
        for (const [p, ...ds] of POS) if (Math.abs(v - p) < 0.1) ds.forEach(d => { b[d] = true; });
      }
    }
  }
  const z = v => Math.abs(v || 0) < 0.15 || Math.abs(v || 0) > 1.05 ? 0 : (v - Math.sign(v) * 0.15) / 0.85;
  return { b, lx: z(g.axes[0]), ly: z(g.axes[1]), rx: z(g.axes[2]), ry: z(g.axes[3]), nome: g.id, g };
}
function ligarPad() { if (!PAD.loop) PAD.loop = requestAnimationFrame(loopPad); }
addEventListener('gamepadconnected', e => { PAD.nome = e.gamepad.id; ligarPad(); emit('pad'); aviso('Controle conectado! Mexa o analógico para usar a setinha.', 'ok'); atualizarPadBandeja(); });
addEventListener('gamepaddisconnected', () => { setTimeout(() => { if (!lerPad()) { PAD.nome = ''; esconderCursor(); emit('pad'); atualizarPadBandeja(); } }, 100); });
function atualizarPadBandeja() { const b = $('#b-pad'); b.hidden = !PAD.nome; b.innerHTML = si('controle'); b.title = PAD.nome ? 'Controle: ' + PAD.nome : ''; }
function mostrarCursor() {
  if (!PAD.usando) { PAD.usando = true; cursorEl().hidden = false; document.documentElement.style.cursor = 'none'; }
}
function esconderCursor() {
  if (PAD.usando) { PAD.usando = false; cursorEl().hidden = true; document.documentElement.style.cursor = ''; marcarHover(null); }
}
addEventListener('mousemove', e => { if (e.isTrusted && (Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) esconderCursor(); }, true);
addEventListener('mousedown', e => { if (e.isTrusted) esconderCursor(); }, true);
function alvoEm() { return document.elementFromPoint(PAD.x, PAD.y); }
function marcarHover(el) {
  const c = el && el.closest ? el.closest('button, .item, .icone, .tarefa, input, a, [role=button]') : null;
  if (c === PAD.hover) return;
  if (PAD.hover) PAD.hover.classList.remove('pad-hover');
  PAD.hover = c; if (c) c.classList.add('pad-hover');
}
function evento(tipo, alvo, botao = 0, extra = {}) {
  if (!alvo) return;
  const base = Object.assign({ bubbles: true, cancelable: true, composed: true, view: window, clientX: PAD.x, clientY: PAD.y, screenX: PAD.x, screenY: PAD.y, button: botao, buttons: PAD.segurando ? (botao === 2 ? 2 : 1) : 0 }, extra);
  if (tipo.startsWith('pointer')) alvo.dispatchEvent(new PointerEvent(tipo, Object.assign(base, { pointerId: 77, pointerType: 'mouse', isPrimary: true })));
  else alvo.dispatchEvent(new MouseEvent(tipo, base));
}
function moverCursor(dx, dy) {
  PAD.x = clamp(PAD.x + dx, 0, innerWidth - 2); PAD.y = clamp(PAD.y + dy, 0, innerHeight - 2);
  cursorEl().style.transform = `translate(${PAD.x}px,${PAD.y}px)`;
  const a = alvoEm();
  marcarHover(a);
  if (PAD.range) { ajustarRange(PAD.range); return; }
  evento('pointermove', a || document.body); evento('mousemove', a || document.body);
}
function ajustarRange(r) {
  const b = r.getBoundingClientRect(), p = clamp((PAD.x - b.left) / b.width, 0, 1);
  const min = +r.min || 0, max = r.max === '' ? 100 : +r.max, passo = +r.step || 1;
  r.value = Math.round((min + p * (max - min)) / passo) * passo;
  r.dispatchEvent(new Event('input', { bubbles: true }));
}
function apertar() {
  const a = alvoEm(); if (!a) return;
  if (a.tagName === 'IFRAME') { entrarNoJogo(a); return; }
  if (a.tagName === 'WEBVIEW') { PAD.wv = a; PAD.segurando = true; a.focus(); mouseWebview(a, 'mouseDown'); return; }
  if (a.closest('#teclado')) { const k = a.closest('button'); if (k) k.click(); return; }
  const r = a.closest('input[type=range]');
  if (r) { PAD.range = r; PAD.segurando = true; ajustarRange(r); return; }
  PAD.segurando = true; PAD.alvo = a;
  evento('pointerdown', a); evento('mousedown', a);
  const f = a.closest('input, textarea, button, [tabindex], a');
  if (f && !f.disabled) f.focus({ preventScroll: true });
  else if (document.activeElement && document.activeElement !== document.body && !document.activeElement.closest('#teclado')) document.activeElement.blur();
}
function soltar() {
  if (!PAD.segurando) return;
  PAD.segurando = false;
  if (PAD.wv) { mouseWebview(PAD.wv, 'mouseUp'); PAD.wv = null; return; }
  if (PAD.range) { PAD.range.dispatchEvent(new Event('change', { bubbles: true })); PAD.range = null; return; }
  const a = alvoEm() || document.body, a0 = PAD.alvo; PAD.alvo = null;
  evento('pointerup', a); evento('mouseup', a);
  if (!a0 || !document.contains(a0)) return;
  let alvoClique = a0.contains(a) ? a : a.contains(a0) ? a0 : null;
  while (alvoClique && !(alvoClique instanceof HTMLElement)) alvoClique = alvoClique.parentElement; // ícones (SVG) não têm .click()
  if (alvoClique) { if (alvoClique.tagName === 'INPUT' && alvoClique.type === 'color') aviso('Para escolher outra cor, use as bolinhas de cores.', 'info'); else alvoClique.click(); }
}
function duploClique() { const a = alvoEm(); if (!a) return; evento('click', a); evento('dblclick', a, 0, { detail: 2 }); }
function cliqueDireito() { const a = alvoEm(); if (!a) return; evento('contextmenu', a, 2); }
function mouseWebview(w, tipo, extra) {
  const r = w.getBoundingClientRect();
  try { w.sendInputEvent(Object.assign({ type: tipo, x: Math.round(PAD.x - r.left), y: Math.round(PAD.y - r.top), button: 'left', clickCount: 1 }, extra || {})); } catch (e) {}
}
function rolar(dx, dy) {
  { const a = alvoEm(); if (a && a.tagName === 'WEBVIEW') { mouseWebview(a, 'mouseWheel', { deltaX: -dx, deltaY: -dy, canScroll: true }); return; } }
  let el = alvoEm();
  while (el && el !== document.body) {
    const s = getComputedStyle(el);
    if ((/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1 && dy) || (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1 && dx)) { el.scrollBy(dx, dy); return; }
    el = el.parentElement;
  }
}
function voltarPad() {
  if (!$('#teclado').hidden) { fecharTeclado(); return; }
  if (CTX) { fecharCtx(); return; }
  if (!$('#menu').hidden) { fecharMenu(); return; }
  if (MODAIS.length) { MODAIS[MODAIS.length - 1].fechar(); return; }
  if (document.fullscreenElement && document.fullscreenElement !== document.documentElement) { document.exitFullscreen().catch(() => {}); return; }
  const a = document.activeElement || document.body;
  a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
}
function trocarJanela(d) {
  const js = [...JANS].sort((a, b) => +a.el.style.zIndex - +b.el.style.zIndex);
  if (!js.length) return;
  const i = js.indexOf(jAtiva);
  const n = js[(i < 0 ? js.length - 1 : i + (d > 0 ? 1 : -1) + js.length) % js.length];
  n.focar();
}
let MESA_ESCONDIDAS = null;
function mostrarMesa() {
  const abertas = [...JANS].filter(j => !j.min);
  if (abertas.length) { MESA_ESCONDIDAS = abertas; abertas.forEach(j => j.minimizar()); }
  else if (MESA_ESCONDIDAS) { MESA_ESCONDIDAS.filter(j => JANS.has(j)).forEach(j => j.restaurar()); MESA_ESCONDIDAS = null; }
}
function entrarNoJogo(fr, quieto) {
  PAD.noJogo = fr; esconderCursor();
  const jEl = fr.closest('.janela'); if (jEl && jEl.janela) jEl.janela.focar();
  try { fr.focus(); fr.contentWindow.focus(); } catch (e) {}
  if (!quieto) aviso('O controle agora joga! Para voltar ao RD Gamer, segure SELECT + START.', 'info', 5000);
}
function sairDoJogo() {
  PAD.noJogo = null;
  if (document.fullscreenElement && document.fullscreenElement !== document.documentElement) document.exitFullscreen().catch(() => {});
  try { window.focus(); document.activeElement && document.activeElement.blur(); } catch (e) {}
  PAD.x = innerWidth / 2; PAD.y = innerHeight / 2; mostrarCursor(); moverCursor(0, 0);
  aviso('De volta ao RD Gamer. Aperte A em cima do jogo para jogar de novo.', 'info', 4000);
}
on('foco', j => { if (PAD.noJogo && (!j || j.iframe !== PAD.noJogo)) PAD.noJogo = null; });
on('fechou', j => { if (PAD.noJogo && j.iframe === PAD.noJogo) PAD.noJogo = null; });
function loopPad(t) {
  PAD.loop = 0;
  const p = lerPad();
  if (!p) { PAD.ant = {}; if (PAD.usando) esconderCursor(); setTimeout(() => { if (lerPad()) ligarPad(); }, 1000); return; }
  PAD.loop = requestAnimationFrame(loopPad);
  if (PAD.nome !== p.nome) { PAD.nome = p.nome; atualizarPadBandeja(); emit('pad'); }
  const dt = Math.min(0.05, (t - (PAD.t || t)) / 1000); PAD.t = t;
  const b = p.b, ant = PAD.ant;
  const desceu = k => b[k] && !ant[k], subiu = k => !b[k] && ant[k];
  PAD.ant = b;
  if (PAD.ensinando) { PAD.ensinando(p); return; }
  // segurar SELECT + START (ou o botão do meio) volta do jogo
  if (b.SELECT && b.START) { if (!PAD.segST) PAD.segST = t; else if (PAD.segST > 0 && t - PAD.segST > 400) { PAD.segST = -1; if (PAD.noJogo) sairDoJogo(); } } else PAD.segST = 0;
  if (PAD.noJogo) { if (desceu('HOME')) sairDoJogo(); return; }
  if (document.hidden) return;
  // janela com cartões (Central de Jogos): as setas do controle pulam de cartão em cartão e o A joga
  const setas = jAtiva && !PAD.segurando && typeof jAtiva.padSetas === 'function' ? jAtiva.padSetas : null;
  if (setas) {
    for (const [k, tecla] of [['CIMA', 'ArrowUp'], ['BAIXO', 'ArrowDown'], ['ESQ', 'ArrowLeft'], ['DIR', 'ArrowRight']]) if (desceu(k)) { PAD.modoSetas = true; setas(tecla); }
    if (p.lx || p.ly) PAD.modoSetas = false;
    if (desceu('A') && PAD.modoSetas && setas('Enter')) PAD.aUsado = true;
  }
  const aLivre = !PAD.aUsado; if (PAD.aUsado && !b.A) PAD.aUsado = false;
  let vx = p.lx, vy = p.ly;
  if (!setas) { if (b.ESQ) vx -= 0.45; if (b.DIR) vx += 0.45; if (b.CIMA) vy -= 0.45; if (b.BAIXO) vy += 0.45; }
  const algum = vx || vy || p.rx || p.ry || Object.values(b).some(Boolean);
  if (algum) mostrarCursor();
  const mag = Math.hypot(vx, vy);
  if (mag > 0) { const k = 1150 * (CFG.vel || 1) * Math.pow(Math.min(1, mag), 1.7) / mag; moverCursor(vx * k * dt, vy * k * dt); }
  if (p.rx || p.ry) rolar(p.rx * 900 * dt, p.ry * 900 * dt);
  if ((desceu('A') && aLivre) || desceu('RT')) { if (!PAD.segurando) apertar(); }
  if ((subiu('A') && aLivre && !b.RT) || (subiu('RT') && !b.A)) soltar();
  if (desceu('X')) duploClique();
  if (desceu('LT')) cliqueDireito();
  if (desceu('B')) voltarPad();
  if (desceu('Y')) alternarTeclado();
  if (desceu('START') && !b.SELECT) alternarMenu();
  if (desceu('HOME')) alternarMenu();
  if (desceu('SELECT') && !b.START) mostrarMesa();
  if (desceu('LB')) trocarJanela(-1);
  if (desceu('RB')) trocarJanela(1);
}
// ensinar os botões de um controle diferente
function ensinarBotoes() {
  if (!lerPad()) { aviso('Ligue o controle e aperte qualquer botão primeiro.', 'erro'); return; }
  const PASSOS = [['A', 'CLICAR (o botão A)'], ['B', 'VOLTAR (o botão B)'], ['X', 'ABRIR / clique duplo (o botão X)'], ['START', 'MENU INICIAR (START)']];
  const mapa = {}; let i = 0, antes = null;
  const txt = h('p', { style: { fontSize: '18px', color: '#fff' } });
  const atualizar = () => { txt.textContent = `Aperte o botão para: ${PASSOS[i][1]}`; };
  atualizar();
  dialogo({ titulo: 'Ensinar os botões', icone: 'jogos', conteudo: h('div', null, txt, h('p', { text: 'Aperte um botão de cada vez no controle. (Esc cancela)' })), botoes: [{ t: 'Cancelar', v: false }], cancelar: false }).then(() => { PAD.ensinando = null; });
  PAD.ensinando = p => {
    const g = p.g, agora = g.buttons.map(x => x.pressed || x.value > 0.5);
    if (!antes) { antes = agora; return; }
    const n = agora.findIndex((v, k) => v && !antes[k]);
    antes = agora;
    if (n < 0) return;
    mapa[PASSOS[i][0]] = n; i++;
    if (i >= PASSOS.length) {
      PAD.ensinando = null; CFG.mapa = mapa; CFG.trocarAB = false; salvarCfg();
      if (MODAIS.length) MODAIS[MODAIS.length - 1].fechar();
      aviso('Pronto! O RD Gamer aprendeu os botões do seu controle.', 'ok'); emit('pad');
    } else atualizar();
  };
}

// ---------- teclado na tela ----------
let ULTIMO_CAMPO = null, MAIUSC = false;
document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('textarea, input[type=text], input:not([type])')) ULTIMO_CAMPO = e.target; });
function montarTeclado() {
  const t = $('#teclado'); t.innerHTML = '';
  const LINHAS = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', ['Apagar', '\b']], ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'ç'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ã', 'é'], [['Maiúsc', 'M'], 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-'], ['á', 'ó', 'í', 'ú', 'ê', 'õ', '!', '?', ['Espaço', ' '], ['Enter', '\n'], ['Fechar', 'F']]];
  for (const l of LINHAS) {
    const linha = h('div', { class: 'tl' });
    for (const k of l) {
      const [rot, val] = Array.isArray(k) ? k : [MAIUSC ? k.toUpperCase() : k, null];
      const b = h('button', { type: 'button', tabindex: '-1', class: (Array.isArray(k) ? 'lg' : '') + (val === 'M' && MAIUSC ? ' on' : ''), text: rot });
      b.addEventListener('pointerdown', e => e.preventDefault());
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => digitar(val === null ? (MAIUSC ? k.toUpperCase() : k) : val));
      linha.append(b);
    }
    t.append(linha);
  }
}
function digitar(v) {
  if (v === 'F') { fecharTeclado(); return; }
  if (v === 'M') { MAIUSC = !MAIUSC; montarTeclado(); return; }
  const c = ULTIMO_CAMPO;
  if (!c || !document.contains(c)) { aviso('Primeiro clique num lugar para escrever.', 'info'); return; }
  c.focus({ preventScroll: true });
  const s = c.selectionStart ?? c.value.length, f = c.selectionEnd ?? s;
  if (v === '\b') { if (s === f && s > 0) c.setRangeText('', s - 1, s, 'end'); else c.setRangeText('', s, f, 'end'); }
  else if (v === '\n' && c.tagName !== 'TEXTAREA') { c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })); return; }
  else { c.setRangeText(v, s, f, 'end'); if (MAIUSC && v.length === 1 && /[a-zà-ú]/i.test(v)) { MAIUSC = false; montarTeclado(); } }
  c.dispatchEvent(new Event('input', { bubbles: true }));
}
function alternarTeclado() { const t = $('#teclado'); if (t.hidden) { montarTeclado(); t.hidden = false; } else fecharTeclado(); }
function fecharTeclado() { $('#teclado').hidden = true; }
