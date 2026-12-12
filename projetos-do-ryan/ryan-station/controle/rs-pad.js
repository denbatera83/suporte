/* RYAN STATION · Controle universal
   Transforma o controle de videogame em teclado e mouse para jogos que só entendem teclado e mouse.
   Cada jogo diz os seus botões em window.RS_PAD (antes deste arquivo):
   {
     jogando: () => true/false,       // true = no meio do jogo (analógicos andam e olham); false = menus (o controle escolhe os botões da tela)
     mover: 'wasd' | 'setas' | 'toques' | (x, y) => {},   // analógico esquerdo e setinhas; 'toques' = um toque de seta por empurrão
     olhar: 900 | (dx, dy) => {},     // analógico direito: pixels de mouse por segundo, ou uma função
     botoes: { A: ' ', B: 'e', X: 'mouse0', RT: 'mouse0', LT: 'mouse2', LB: 'r', RB: ..., Y: ..., LS: 'Shift', RS: ..., START: 'pausa' },
         // valor: nome de tecla ('w', ' ', 'Shift', 'Escape', 'ArrowUp'...), 'mouse0' / 'mouse2', 'pausa', ou (apertou) => {}
     tela: () => elemento,            // onde o mouse "clica" e trava (padrão: o maior canvas)
     travar: true,                    // pede a trava do mouse sozinho quando o jogo não tem botões na tela
     arrastar: '#grade > *',          // elementos em que o A segura e arrasta (caça-palavras)
     voltar: () => {},                // botão B nos menus (padrão: tecla Escape)
     prefere: '#botao',              // botão que já começa escolhido nos menus
     olharVel: 900                    // velocidade quando olhar é uma função
   } */
(() => {
  'use strict';
  const C = Object.assign({ jogando: () => !!document.pointerLockElement, mover: 'wasd', olhar: 900, botoes: {}, travar: false }, window.RS_PAD || {});
  const agora = () => performance.now();
  let ultimoPad = -1e9;
  const usandoPad = () => agora() - ultimoPad < 5000;

  // ---------------- trava de mouse "de mentira" (o navegador só trava o mouse depois de um clique de verdade) ----------------
  const reqOrig = Element.prototype.requestPointerLock, sairOrig = Document.prototype.exitPointerLock;
  const descTrava = Object.getOwnPropertyDescriptor(Document.prototype, 'pointerLockElement');
  let virt = null;
  const avisaTrava = () => { document.documentElement.style.cursor = virt ? 'none' : ''; setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0); };
  if (descTrava && reqOrig) {
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, enumerable: true, get() { return virt || descTrava.get.call(this); } });
    Element.prototype.requestPointerLock = function (...a) {
      if (usandoPad()) { if (virt !== this) { virt = this; avisaTrava(); } return Promise.resolve(); }
      return reqOrig.apply(this, a);
    };
    Document.prototype.exitPointerLock = function () { if (virt) { virt = null; avisaTrava(); return; } return sairOrig.call(this); };
  }
  // mexeu no mouse ou no teclado de verdade: volta ao normal
  addEventListener('mousedown', e => { if (!e.isTrusted) return; ultimoPad = -1e9; limparFoco();
    if (virt) { const el = virt; virt = null; try { const p = reqOrig.call(el); if (p && p.catch) p.catch(() => avisaTrava()); } catch (er) { avisaTrava(); } } }, true);
  addEventListener('keydown', e => { if (e.isTrusted && e.key !== 'F1') { ultimoPad = -1e9; limparFoco(); } }, true);

  // ---------------- teclas e mouse de mentira ----------------
  const CODIGOS = { ' ': ['Space', 32], Shift: ['ShiftLeft', 16], Escape: ['Escape', 27], Enter: ['Enter', 13], Tab: ['Tab', 9],
    ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39] };
  function infoTecla(k) { if (CODIGOS[k]) return CODIGOS[k]; if (/^[a-z]$/i.test(k)) return ['Key' + k.toUpperCase(), k.toUpperCase().charCodeAt(0)]; if (/^[0-9]$/.test(k)) return ['Digit' + k, 48 + +k]; return [k, 0]; }
  const presas = new Set();
  function tecla(k, desce) {
    if (desce && presas.has(k)) return; if (!desce && !presas.has(k)) return;
    desce ? presas.add(k) : presas.delete(k);
    const [code, kc] = infoTecla(k);
    const ev = new KeyboardEvent(desce ? 'keydown' : 'keyup', { key: k, code, bubbles: true, cancelable: true });
    try { Object.defineProperty(ev, 'keyCode', { get: () => kc }); Object.defineProperty(ev, 'which', { get: () => kc }); } catch (e) {}
    (document.body || document.documentElement).dispatchEvent(ev);
  }
  const toque = k => { tecla(k, true); setTimeout(() => tecla(k, false), 60); };
  function tela() { if (virt) return virt; if (C.tela) { const t = C.tela(); if (t) return t; } let m = null, a = 0; document.querySelectorAll('canvas').forEach(c => { const r = c.getBoundingClientRect(), x = r.width * r.height; if (x > a) { a = x; m = c; } }); return m || document.body; }
  const mouseApertado = new Set();
  function mouse(bt, desce) {
    if (desce === mouseApertado.has(bt)) return; desce ? mouseApertado.add(bt) : mouseApertado.delete(bt);
    const el = tela(), r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: window, button: bt, buttons: desce ? (bt === 2 ? 2 : 1) : 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    el.dispatchEvent(new MouseEvent(desce ? 'mousedown' : 'mouseup', o));
    if (!desce && bt === 2) el.dispatchEvent(new MouseEvent('contextmenu', o));
  }
  function olhar(dx, dy) {
    if (typeof C.olhar === 'function') return C.olhar(dx, dy);
    const el = tela(), r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, cancelable: true, view: window, movementX: dx, movementY: dy, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
  }
  function pausa() { tecla('Escape', true); setTimeout(() => { tecla('Escape', false); if (virt) document.exitPointerLock(); }, 60); }
  function soltarTudo() { [...presas].forEach(k => tecla(k, false)); [...mouseApertado].forEach(b => mouse(b, false)); if (typeof C.mover === 'function') C.mover(0, 0); }

  // ---------------- menus: o controle escolhe os botões da tela ----------------
  const css = document.createElement('style');
  css.textContent = '.rs-pad-foco{outline:4px solid #4fd1ff!important;outline-offset:3px!important;box-shadow:0 0 0 7px rgba(79,209,255,.3),0 0 26px rgba(79,209,255,.75)!important;position:relative;z-index:5}';
  const por = () => document.head.appendChild(css); if (document.head) por(); else addEventListener('DOMContentLoaded', por);
  const SEL = 'button, a[href], [role=button], [role=checkbox], [role=switch], select, summary, [onclick]' + (C.arrastar ? ', ' + C.arrastar : '') + (C.extra ? ', ' + C.extra : '');
  let foco = null;
  function limparFoco() { if (foco) foco.classList.remove('rs-pad-foco'); foco = null; }
  function consoleAberto() { const m = document.getElementById('rs-menu'); return m && !m.hidden; }
  function visivel(el) {
    if (el.disabled || el.closest('[hidden], #rs-menu, #rs-toast')) return false;
    const r = el.getBoundingClientRect(); if (r.width < 6 || r.height < 6) return false;
    const arr = C.arrastar && el.matches(C.arrastar); const s0 = getComputedStyle(el); if (s0.visibility === 'hidden' || +s0.opacity < 0.05 || (s0.pointerEvents === 'none' && !arr)) return false;
    if (r.bottom < 2 || r.right < 2 || r.top > innerHeight - 2 || r.left > innerWidth - 2) return !!el.closest('[style*=overflow], main, section, div') && r.right > 0 && r.left < innerWidth;  // fora da tela: dá para rolar até ele
    const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const t = document.elementFromPoint(cx, cy); if (!t) return false;
    if (!(t === el || el.contains(t) || (C.arrastar && t.closest(C.arrastar.split('>')[0].trim()) && el.matches(C.arrastar)))) return false;
    return true;
  }
  const candidatos = () => [...document.querySelectorAll(SEL)].filter(visivel);
  const PREFERE = /jogar|continuar|come[cç]ar|entrar|correr|iniciar|ok\b|pronto|de novo/i;
  function marcar(el) { if (foco === el) return; limparFoco(); foco = el; if (!el) return; el.classList.add('rs-pad-foco'); try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} }
  function garantirFoco(lista) { if (foco && lista.includes(foco)) return foco; const pref = C.prefere ? lista.find(b => b.matches(C.prefere)) : null; const p = pref || lista.find(b => PREFERE.test(b.textContent || '')) || lista[0] || null; marcar(p); return p; }
  function andarFoco(dx, dy) {
    const lista = candidatos(); if (!lista.length) return; if (!foco || !lista.includes(foco)) { garantirFoco(lista); return; }
    const a = foco.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let melhor = null, nota = 1e9;
    for (const b of lista) { if (b === foco) continue; const r = b.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2;
      const p = (bx - ax) * dx + (by - ay) * dy, o = Math.abs((bx - ax) * dy) + Math.abs((by - ay) * dx); if (p <= 4) continue;
      const n = p + o * 2.2; if (n < nota) { nota = n; melhor = b; } }
    if (melhor) { marcar(melhor); if (arrasto) moverArrasto(melhor); }
  }
  // segurar o A em cima de uma letra do caça-palavras = arrastar o dedo
  let arrasto = null;
  const centro = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
  function pont(tipo, el) { const alvo = el.closest(C.arrastar.split('>')[0].trim()) || el; alvo.dispatchEvent(new PointerEvent(tipo, Object.assign({ bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch', isPrimary: true, buttons: tipo === 'pointerup' ? 0 : 1 }, centro(el)))); }
  function moverArrasto(el) { if (C.arrastar && el.matches(C.arrastar)) pont('pointermove', el); }
  function apertarA(desce) {
    if (desce) { const lista = candidatos(); const el = garantirFoco(lista); if (!el) return;
      if (C.arrastar && el.matches(C.arrastar)) { arrasto = el; pont('pointerdown', el); return; }
      el.click(); }
    else if (arrasto) { pont('pointerup', foco || arrasto); arrasto = null; }
  }

  // ---------------- leitura do controle ----------------
  const NOMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'LS', 'RS', 'CIMA', 'BAIXO', 'ESQ', 'DIR', 'HOME'];
  const lerN = k => { try { const v = localStorage.getItem(k); return v === null ? null : +v; } catch (e) { return null; } };
  let antes = {}, modoAntes = null, repete = { d: null, t: 0 }, ultimoT = agora(), dirAntes = null, menuMoveu = false;
  function lerPad() {
    const ps = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; const g = ps.find(p => p.mapping === 'standard') || ps[0]; if (!g) return null;
    const b = {}; NOMES.forEach((n, i) => { const x = g.buttons[i]; b[n] = !!x && (x.pressed || x.value > 0.5); });
    const bA = lerN('rs-bA'), bB = lerN('rs-bB'); if (bA !== null && g.buttons[bA]) b.A = g.buttons[bA].pressed; if (bB !== null && g.buttons[bB]) b.B = g.buttons[bB].pressed;
    const z = v => Math.abs(v || 0) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82;
    return { b, lx: z(g.axes[0]), ly: z(g.axes[1]), rx: z(g.axes[2]), ry: z(g.axes[3]) };
  }
  function acao(v, desce) {
    if (v == null) return;
    if (typeof v === 'function') return v(desce);
    if (Array.isArray(v)) return v.forEach(x => acao(x, desce));
    if (v === 'mouse0') return mouse(0, desce); if (v === 'mouse2') return mouse(2, desce);
    if (v === 'pausa') { if (desce) pausa(); return; }
    tecla(v, desce);
  }
  let moverAntes = { x: 0, y: 0 };
  function mover(x, y) {
    if (typeof C.mover === 'function') return C.mover(x, y);
    const L = C.mover === 'setas' || C.mover === 'toques' ? ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] : ['w', 's', 'a', 'd'];
    const q = { [L[0]]: y < -0.45, [L[1]]: y > 0.45, [L[2]]: x < -0.45, [L[3]]: x > 0.45 };
    if (C.mover === 'toques') { const ant = { [L[0]]: moverAntes.y < -0.45, [L[1]]: moverAntes.y > 0.45, [L[2]]: moverAntes.x < -0.45, [L[3]]: moverAntes.x > 0.45 };
      for (const k in q) if (q[k] && !ant[k]) toque(k); moverAntes = { x, y }; return; }
    for (const k in q) tecla(k, q[k]);
  }
  function quadro() {
    requestAnimationFrame(quadro);
    const t = agora(), dt = Math.min(0.05, (t - ultimoT) / 1000); ultimoT = t;
    const p = lerPad(); if (!p) return;
    const { b } = p; const mexeu = Object.values(b).some(Boolean) || Math.abs(p.lx) + Math.abs(p.ly) + Math.abs(p.rx) + Math.abs(p.ry) > 0;
    if (mexeu) ultimoPad = t;
    if (!usandoPad()) { antes = b; return; }
    if (consoleAberto() || b.SELECT) { if (modoAntes !== 'console') soltarTudo(); modoAntes = 'console'; antes = b; return; }
    const sobe = n => b[n] && !antes[n], desce = n => !b[n] && antes[n];
    let jogando = false; try { jogando = !!C.jogando(); } catch (e) {}
    const modo = jogando ? 'jogo' : 'menu';
    if (modo !== modoAntes) { soltarTudo(); limparFoco(); arrasto = null; moverAntes = { x: 0, y: 0 }; if (modo === 'jogo') antes = Object.assign({}, b); }
    modoAntes = modo;
    if (modo === 'jogo') {
      let x = p.lx, y = p.ly; if (b.ESQ) x = -1; if (b.DIR) x = 1; if (b.CIMA) y = -1; if (b.BAIXO) y = 1;
      mover(x, y);
      if (C.travar && !document.pointerLockElement) { const el = tela(); el.requestPointerLock && el.requestPointerLock(); }
      if (C.olhar && (p.rx || p.ry)) { const v = typeof C.olhar === 'number' ? C.olhar : (C.olharVel || 900); olhar(p.rx * Math.abs(p.rx) * v * dt, p.ry * Math.abs(p.ry) * v * 0.75 * dt); }
      for (const n of NOMES) { if (n === 'SELECT' || n === 'HOME' || ['CIMA', 'BAIXO', 'ESQ', 'DIR'].includes(n) && !C.botoes[n]) continue; if (sobe(n)) acao(C.botoes[n], true); else if (desce(n)) acao(C.botoes[n], false); }
    } else {
      // menus
      let d = null; if (b.CIMA || p.ly < -0.55) d = 'c'; else if (b.BAIXO || p.ly > 0.55) d = 'b'; else if (b.ESQ || p.lx < -0.55) d = 'e'; else if (b.DIR || p.lx > 0.55) d = 'd';
      if (d && (d !== repete.d || t > repete.t)) { repete = { d, t: t + (d !== repete.d ? 380 : 150) }; andarFoco(d === 'e' ? -1 : d === 'd' ? 1 : 0, d === 'c' ? -1 : d === 'b' ? 1 : 0); }
      if (!d) repete.d = null;
      if (!foco && candidatos().length) garantirFoco(candidatos());
      if (sobe('A') || sobe('START')) apertarA(true); if (desce('A') || desce('START')) apertarA(false);
      if (sobe('B')) { if (C.voltar) C.voltar(); else toque('Escape'); }
      if (C.travar && !foco && sobe('A') && !document.pointerLockElement) { const el = tela(); el.requestPointerLock && el.requestPointerLock(); }
    }
    antes = b;
  }
  // foco que sumiu da tela (o menu fechou)
  setInterval(() => { if (foco && !visivel(foco)) limparFoco(); let j = false; try { j = !!C.jogando(); } catch (e) {} if (C.travar && usandoPad() && !consoleAberto() && !document.pointerLockElement && !j && !candidatos().length) { const el = tela(); el.requestPointerLock && el.requestPointerLock(); } }, 400);
  requestAnimationFrame(quadro);
  window.rsPad = { tecla, toque, mouse, olhar, usandoPad, soltarTudo };
})();
