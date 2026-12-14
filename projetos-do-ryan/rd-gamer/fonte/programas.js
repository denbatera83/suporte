/* =====================================================================
   RYAN OS — programas: Bloco de Notas, Criador de HTML, Desenho, Calculadora
   ===================================================================== */

// pergunta se quer salvar antes de fechar
async function perguntarSalvar(st, salvarF) {
  if (!st.sujo) return true;
  const v = await dialogo({ titulo: 'Salvar as mudanças?', texto: `"${st.nome}" foi mudado e ainda não foi salvo.`, botoes: [{ t: 'Cancelar', v: 'cancelar' }, { t: 'Não salvar', v: 'nao' }, { t: 'Salvar', v: 'salvar', pri: true }], cancelar: 'cancelar' });
  if (v === 'cancelar') return false;
  if (v === 'nao') return true;
  return await salvarF();
}

// ====================== BLOCO DE NOTAS ======================
function abrirNotas(arg) {
  const st = { h: null, nome: 'Sem título.txt', sujo: false, fs: 16, quebra: true };
  const area = h('textarea', { class: 'notas-area', spellcheck: 'false', 'aria-label': 'Texto' });
  const status = h('div', { class: 'status' });
  const j = new Janela({ titulo: 'Bloco de Notas', icone: 'notas', w: 660, h: 480, sujo: () => st.sujo, antesFechar: () => perguntarSalvar(st, () => salvar()), teclas });
  const bQuebra = bt('texto', 'Quebrar linhas', () => { st.quebra = !st.quebra; area.classList.toggle('sem-quebra', !st.quebra); bQuebra.classList.toggle('on', st.quebra); }, 'on');
  j.corpo.append(h('div', { class: 'ferr' },
    bt('novoArq', 'Novo', async () => { if (await perguntarSalvar(st, () => salvar())) { area.value = ''; st.h = null; st.nome = 'Sem título.txt'; st.sujo = false; titulo(); } }),
    bt('abrir', 'Abrir', async () => { if (!(await perguntarSalvar(st, () => salvar()))) return; const r = await seletor({ modo: 'abrir', pasta: 'Minhas Notas', exts: [...TXT, 'html', 'htm'] }); if (r) carregar(r.h); }),
    bt('salvar', 'Salvar', () => salvar(), 'pri'), bt('salvar', 'Salvar como', () => salvar(true)), h('span', { class: 'sep' }),
    bt('menos', '', () => fonte(-2), '', 'Letra menor'), bt('mais', '', () => fonte(2), '', 'Letra maior'), bQuebra), area, status);
  function fonte(d) { st.fs = clamp(st.fs + d, 10, 40); area.style.fontSize = st.fs + 'px'; }
  function titulo() { j.titulo((st.sujo ? '• ' : '') + st.nome + ' — Bloco de Notas'); }
  function contar() {
    const ate = area.value.slice(0, area.selectionStart), lin = ate.split('\n').length, col = ate.length - ate.lastIndexOf('\n');
    status.textContent = `Linha ${lin}, coluna ${col} · ${area.value.length} letras${st.h ? ' · ' + st.nome : ''}`;
  }
  area.addEventListener('input', () => { if (!st.sujo) { st.sujo = true; titulo(); } contar(); });
  area.addEventListener('keyup', contar); area.addEventListener('click', contar);
  async function salvar(como) {
    const ok = await salvarDoc(st, () => new Blob([area.value], { type: 'text/plain' }), { pasta: 'Minhas Notas', ext: 'txt', como });
    if (ok) { st.sujo = false; titulo(); contar(); }
    return ok;
  }
  async function carregar(x) {
    try {
      const f = await lerArquivo(x);
      if (f.size > 8e6 && !(await confirmar('Arquivo grande', `"${x.name}" tem ${tamanhoTxt(f.size)}. Pode ficar lento. Abrir mesmo assim?`, 'Abrir'))) return;
      area.value = await f.text(); st.h = x; st.nome = x.name; st.sujo = false; titulo(); contar(); area.focus(); area.setSelectionRange(0, 0); area.scrollTop = 0;
    } catch (e) { aviso(msgErro(e), 'erro'); }
  }
  function teclas(e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { salvar(e.shiftKey); return true; } }
  titulo(); contar();
  if (arg && arg.h) carregar(arg.h); else setTimeout(() => area.focus(), 50);
  return j;
}

// ====================== CORES NO CÓDIGO ======================
const KW_JS = new Set('const let var function return if else for while do break continue new class extends this true false null undefined typeof instanceof switch case default try catch finally throw async await of in delete void yield import export from super static get set'.split(' '));
const sp = (c, t) => `<span class="t-${c}">${esc(t)}</span>`;
function corJS(s) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(\s*\()?/g;
  let o = '', last = 0, m;
  while ((m = re.exec(s))) {
    o += esc(s.slice(last, m.index)); last = re.lastIndex;
    if (m[1]) o += sp('com', m[1]);
    else if (m[2]) o += sp('str', m[2]);
    else if (m[3]) o += sp('num', m[3]);
    else { o += KW_JS.has(m[4]) ? sp('kw', m[4]) : m[5] ? sp('fn', m[4]) : esc(m[4]); if (m[5]) o += esc(m[5]); }
  }
  return o + esc(s.slice(last));
}
function corCSS(s) {
  const re = /(\/\*[\s\S]*?(?:\*\/|$))|("[^"\n]*"?|'[^'\n]*'?)|([{}])|(#[0-9a-fA-F]{3,8}\b)|(\b\d*\.?\d+(?:[a-z%]+)?)|([a-zA-Z-][\w-]*)/g;
  let o = '', last = 0, m, d = 0;
  const solto = t => t ? (d ? esc(t) : sp('sel', t)) : '';
  while ((m = re.exec(s))) {
    o += solto(s.slice(last, m.index)); last = re.lastIndex;
    if (m[1]) o += sp('com', m[1]);
    else if (m[2]) o += sp('str', m[2]);
    else if (m[3]) { d = Math.max(0, d + (m[3] === '{' ? 1 : -1)); o += sp('pun', m[3]); }
    else if (!d) o += sp('sel', m[0]);
    else if (m[4] || m[5]) o += sp('num', m[0]);
    else o += /^\s*:/.test(s.slice(last, last + 20)) ? sp('prop', m[6]) : sp('val', m[6]);
  }
  return o + solto(s.slice(last));
}
function corHTML(s) {
  const low = s.toLowerCase(), n = s.length;
  const reTag = /<\/?([a-zA-Z][\w-]*)|<!([a-zA-Z]+)/y, reAt = /(\s+)|([^\s=>"'\/]+)|(=)|("[^"]*"?|'[^']*'?)|(\/)/y;
  let o = '', i = 0;
  while (i < n) {
    const lt = s.indexOf('<', i);
    if (lt < 0) { o += esc(s.slice(i)); break; }
    o += esc(s.slice(i, lt)); i = lt;
    if (s.startsWith('<!--', i)) { let e = s.indexOf('-->', i + 4); e = e < 0 ? n : e + 3; o += sp('com', s.slice(i, e)); i = e; continue; }
    reTag.lastIndex = i; const m = reTag.exec(s);
    if (!m) { o += '&lt;'; i++; continue; }
    const nome = (m[1] || m[2]).toLowerCase(), fecha = s[i + 1] === '/';
    o += sp('pun', '<' + (fecha ? '/' : '') + (m[2] ? '!' : '')) + sp('tag', m[1] || m[2]); i += m[0].length;
    while (i < n && s[i] !== '>' && s[i] !== '<') {
      reAt.lastIndex = i; const a = reAt.exec(s);
      if (!a) { o += esc(s[i]); i++; continue; }
      if (a[1]) o += a[1]; else if (a[2]) o += sp('at', a[2]); else if (a[3]) o += sp('pun', '='); else if (a[4]) o += sp('str', a[4]); else o += sp('pun', '/');
      i += a[0].length;
    }
    if (s[i] === '>') { o += sp('pun', '>'); i++; }
    if (!fecha && (nome === 'style' || nome === 'script')) {
      const fim = low.indexOf('</' + nome, i), e = fim < 0 ? n : fim;
      o += nome === 'style' ? corCSS(s.slice(i, e)) : corJS(s.slice(i, e)); i = e;
    }
  }
  return o;
}

// ====================== CRIADOR DE HTML ======================
function abrirCriador(arg) {
  const st = { h: null, nome: 'Meu site.html', sujo: false, fs: 14, vivo: true, cores: true };
  const LIMITE = () => CFG.batata ? 40000 : 150000;
  const j = new Janela({ titulo: 'Criador de HTML', icone: 'html', w: 1040, h: 640, minW: 360, classe: 'ed', sujo: () => st.sujo, antesFechar: () => perguntarSalvar(st, () => salvar()), teclas });
  const ta = h('textarea', { spellcheck: 'false', wrap: 'off', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Código HTML' });
  const pre = h('pre', { 'aria-hidden': 'true' });
  const nums = h('pre', { class: 'ed-nums', 'aria-hidden': 'true' });
  const areaCod = h('div', { class: 'ed-area' }, pre, ta);
  const cod = h('div', { class: 'ed-cod' }, nums, areaCod);
  const prev = h('iframe', { title: 'Resultado', allow: 'fullscreen; gamepad; autoplay; pointer-lock', allowfullscreen: true });
  const ladoPrev = h('div', { class: 'ed-prev' }, prev);
  const div = h('div', { class: 'ed-div', title: 'Arraste para mudar o tamanho' });
  const corpo = h('div', { class: 'ed-corpo' }, cod, div, ladoPrev);
  const status = h('div', { class: 'status' });
  const bVivo = bt('olho', 'Ao vivo', () => { st.vivo = !st.vivo; bVivo.classList.toggle('on', st.vivo); if (st.vivo) atualizarPrev(); }, 'on', 'Mostrar o resultado enquanto escreve');
  const bLado = bt('codigo', 'Só código', () => { corpo.classList.toggle('so-cod'); bLado.classList.toggle('on'); });
  j.corpo.append(h('div', { class: 'ferr' },
    bt('novoArq', 'Novo', e => menuModelos(e)), bt('abrir', 'Abrir', () => abrirDoPendrive()), bt('salvar', 'Salvar', () => salvar(), 'pri'), bt('salvar', 'Salvar como', () => salvar(true)),
    h('span', { class: 'sep' }), bVivo, bt('play', 'Rodar', () => atualizarPrev(), '', 'Atualizar o resultado (Ctrl+Enter)'), bt('cheia', 'Tela cheia', () => { atualizarPrev(); ladoPrev.requestFullscreen().catch(() => {}); }), bt('novaAba', 'Nova aba', () => novaAba(ta.value)), bLado,
    h('span', { class: 'sep' }), bt('menos', '', () => fonte(-1), '', 'Letra menor'), bt('mais', '', () => fonte(1), '', 'Letra maior')), corpo, status);
  j.el.style.setProperty('--fs', st.fs + 'px');
  function fonte(d) { st.fs = clamp(st.fs + d, 10, 26); j.el.style.setProperty('--fs', st.fs + 'px'); j.el.style.setProperty('--lh', Math.round(st.fs * 1.45) + 'px'); }
  function titulo() { j.titulo((st.sujo ? '• ' : '') + st.nome + ' — Criador de HTML'); }
  let nLinhas = 0, rafCor = 0, tmPrev = 0;
  function colorir() {
    rafCor = 0;
    const v = ta.value, grande = v.length > LIMITE();
    if (grande !== !st.cores) { st.cores = !grande; areaCod.classList.toggle('simples', grande); if (grande) aviso('Arquivo grande: as cores do código foram desligadas para não ficar lento.', 'info', 5000); }
    if (st.cores) pre.innerHTML = corHTML(v) + '\n ';
    const n = v.split('\n').length;
    if (n !== nLinhas) { nLinhas = n; let s = ''; for (let i = 1; i <= n; i++) s += i + '\n'; nums.textContent = s; }
    rolar();
  }
  function rolar() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; nums.scrollTop = ta.scrollTop; }
  function atualizarPrev() { clearTimeout(tmPrev); prev.srcdoc = ta.value; }
  function mudou() {
    if (!st.sujo) { st.sujo = true; titulo(); }
    if (!rafCor) rafCor = requestAnimationFrame(colorir);
    if (st.vivo && ta.value.length < LIMITE()) { clearTimeout(tmPrev); tmPrev = setTimeout(atualizarPrev, CFG.batata ? 1200 : 450); }
    pos();
  }
  function pos() { const ate = ta.value.slice(0, ta.selectionStart), lin = ate.split('\n').length, col = ate.length - ate.lastIndexOf('\n'); status.textContent = `Linha ${lin}, coluna ${col} · ${ta.value.length} letras · ${st.h ? st.nome : 'ainda não salvo'} · Ctrl+S salva · Ctrl+Enter roda`; }
  ta.addEventListener('input', mudou);
  ta.addEventListener('scroll', rolar);
  ta.addEventListener('keyup', pos); ta.addEventListener('click', pos);
  ta.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ta.selectionStart, f = ta.selectionEnd, v = ta.value;
      if (s === f && !e.shiftKey) { ta.setRangeText('  ', s, f, 'end'); }
      else { // muda o recuo das linhas escolhidas
        const ini = v.lastIndexOf('\n', s - 1) + 1, bloco = v.slice(ini, f);
        const novo = e.shiftKey ? bloco.replace(/^ {1,2}/gm, '') : bloco.replace(/^/gm, '  ');
        ta.setRangeText(novo, ini, f, 'select');
      }
      mudou();
    } else if (e.key === 'Enter' && !e.ctrlKey) {
      e.preventDefault();
      const s = ta.selectionStart, v = ta.value, ini = v.lastIndexOf('\n', s - 1) + 1;
      let recuo = /^[ \t]*/.exec(v.slice(ini, s))[0];
      if (/<(?!\/)(?!br|img|meta|link|input|hr)[a-z][^>]*>$|[{(\[]$/i.test(v.slice(ini, s).trimEnd())) recuo += '  ';
      ta.setRangeText('\n' + recuo, s, ta.selectionEnd, 'end');
      mudou();
    }
  });
  // arrastar a divisória
  div.addEventListener('pointerdown', e => {
    e.preventDefault(); const r = corpo.getBoundingClientRect(), vertical = getComputedStyle(corpo).flexDirection === 'column';
    $('#escudo').hidden = false;
    const mv = ev => { const p = vertical ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width; const q = clamp(p, 0.15, 0.85); cod.style.flex = `${q} 1 0`; ladoPrev.style.flex = `${1 - q} 1 0`; };
    const up = () => { $('#escudo').hidden = true; document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  });
  function colocar(codigo, nome, x) {
    ta.value = codigo; st.nome = nome; st.h = x || null; st.sujo = false; nLinhas = 0;
    ta.scrollTop = 0; ta.setSelectionRange(0, 0);
    if (ta.value.length >= LIMITE() && st.vivo) { st.vivo = false; bVivo.classList.remove('on'); }
    colorir(); titulo(); pos();
    if (ta.value.length < LIMITE() * 4) atualizarPrev(); else prev.srcdoc = '<p style="font:16px sans-serif;padding:20px">Arquivo grande: clique em <b>Rodar</b> para ver o resultado.</p>';
  }
  function menuModelos(e) {
    const r = e.currentTarget.getBoundingClientRect();
    menuCtx(r.left, r.bottom + 4, Object.keys(MODELOS).map(k => ({ t: MODELOS[k].nome, ic: MODELOS[k].ic, f: async () => { if (await perguntarSalvar(st, () => salvar())) colocar(MODELOS[k].codigo(), MODELOS[k].arquivo); } })));
  }
  async function abrirDoPendrive() {
    if (!(await perguntarSalvar(st, () => salvar()))) return;
    const r = await seletor({ modo: 'abrir', pasta: 'Meus Sites', exts: ['html', 'htm', 'css', 'js', 'txt'] });
    if (r) carregar(r.h);
  }
  async function carregar(x) {
    try { const f = await lerArquivo(x); colocar(await f.text(), x.name, x); } catch (e) { aviso(msgErro(e), 'erro'); }
  }
  async function salvar(como) {
    const ok = await salvarDoc(st, () => new Blob([ta.value], { type: 'text/html' }), { pasta: 'Meus Sites', ext: 'html', como });
    if (ok) { st.sujo = false; titulo(); pos(); }
    return ok;
  }
  function teclas(e) {
    const c = e.ctrlKey || e.metaKey;
    if (c && e.key.toLowerCase() === 's') { salvar(e.shiftKey); return true; }
    if (c && e.key === 'Enter') { atualizarPrev(); return true; }
  }
  if (arg && arg.h) carregar(arg.h);
  else colocar(MODELOS.site.codigo(), MODELOS.site.arquivo);
  setTimeout(() => ta.focus(), 60);
  return j;
}

// ====================== DESENHO ======================
function abrirDesenho(arg) {
  const st = { fer: 'pincel', cor: '#ff5a5a', tam: 8, cheio: false, h: null, nome: 'Meu desenho.png', sujo: false, desf: [], ref: [] };
  const CORES = ['#000000', '#ffffff', '#7f8c8d', '#ff5a5a', '#ff9f43', '#ffc83d', '#38c172', '#1abc9c', '#4d8dff', '#2f3fbf', '#9b59b6', '#ff7ab8', '#8b5a2b', '#f5cba7'];
  const c = h('canvas', { width: 1000, height: 640 }), o = h('canvas', { width: 1000, height: 640, class: 'ds-sobre' });
  const g = c.getContext('2d', { willReadFrequently: true }), go = o.getContext('2d');
  const tela = h('div', { class: 'ds-tela' }, c, o);
  const j = new Janela({ titulo: 'Desenho', icone: 'desenho', w: 900, h: 620, minW: 360, sujo: () => st.sujo, antesFechar: () => perguntarSalvar(st, () => salvar()), aoMudarTamanho: () => ajustar(), teclas });
  const ferrs = {};
  const ferr = (id, icone, nome) => { const b = bt(icone, '', () => escolher(id), '', nome); ferrs[id] = b; return b; };
  const cores = h('div', { class: 'ds-cores' });
  for (const k of CORES) cores.append(h('button', { class: 'ds-cor', type: 'button', title: k, 'data-cor': k, style: { background: k }, onclick: () => cor(k) }));
  const livre = h('input', { type: 'color', class: 'ds-cor-livre', title: 'Outra cor', value: '#ff5a5a' }); livre.oninput = () => cor(livre.value);
  const tam = h('input', { type: 'range', min: 1, max: 60, value: st.tam, 'aria-label': 'Tamanho' }); tam.oninput = () => { st.tam = +tam.value; tamV.textContent = st.tam; };
  const tamV = h('span', { text: st.tam });
  const bCheio = bt('check', 'Cheio', () => { st.cheio = !st.cheio; bCheio.classList.toggle('on', st.cheio); }, '', 'Formas pintadas por dentro');
  const bDesf = bt('desfazer', '', () => desfazer(), '', 'Desfazer (Ctrl+Z)'), bRef = bt('refazer', '', () => refazer(), '', 'Refazer (Ctrl+Y)');
  j.corpo.append(
    h('div', { class: 'ferr' }, bt('novoArq', 'Novo', () => novo()), bt('abrir', 'Abrir', () => abrirDoPendrive()), bt('salvar', 'Salvar', () => salvar(), 'pri'), bt('salvar', 'Salvar como', () => salvar(true)), h('span', { class: 'sep' }), bDesf, bRef, h('span', { class: 'sep' }),
      ferr('pincel', 'pincel', 'Pincel'), ferr('borracha', 'borracha', 'Borracha'), ferr('balde', 'balde', 'Balde de tinta'), ferr('linha', 'linha', 'Linha'), ferr('ret', 'ret', 'Retângulo'), ferr('circ', 'circ', 'Círculo'), ferr('texto', 'texto', 'Escrever'), bCheio),
    h('div', { class: 'ferr' }, cores, livre, h('span', { class: 'sep' }), h('label', { class: 'ds-tam' }, 'Tamanho', tam, tamV)),
    tela);
  function escolher(id) { st.fer = id; for (const k in ferrs) ferrs[k].classList.toggle('on', k === id); tela.style.cursor = id === 'balde' ? 'cell' : id === 'texto' ? 'text' : 'crosshair'; }
  function cor(k) { st.cor = k; $$('.ds-cor', cores).forEach(b => b.classList.toggle('on', b.dataset.cor === k)); if (st.fer === 'borracha') escolher('pincel'); }
  function titulo() { j.titulo((st.sujo ? '• ' : '') + st.nome + ' — Desenho'); }
  function marcarSujo() { if (!st.sujo) { st.sujo = true; titulo(); } }
  function botoesDesf() { bDesf.disabled = !st.desf.length; bRef.disabled = !st.ref.length; }
  function guardar() { st.desf.push(g.getImageData(0, 0, c.width, c.height)); if (st.desf.length > (CFG.batata ? 6 : 18)) st.desf.shift(); st.ref = []; botoesDesf(); }
  function desfazer() { if (!st.desf.length) return; st.ref.push(g.getImageData(0, 0, c.width, c.height)); poe(st.desf.pop()); }
  function refazer() { if (!st.ref.length) return; st.desf.push(g.getImageData(0, 0, c.width, c.height)); poe(st.ref.pop()); }
  function poe(img) { if (img.width !== c.width || img.height !== c.height) { c.width = o.width = img.width; c.height = o.height = img.height; ajustar(); } g.putImageData(img, 0, 0); marcarSujo(); botoesDesf(); }
  function limparTela(w = 1000, hh = 640) { c.width = o.width = w; c.height = o.height = hh; g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); ajustar(); }
  function ajustar() {
    const W = tela.clientWidth - 16, H = tela.clientHeight - 16; if (W < 10 || H < 10) return;
    const s = Math.min(W / c.width, H / c.height, 1.5), w = Math.round(c.width * s) + 'px', hh = Math.round(c.height * s) + 'px';
    c.style.width = o.style.width = w; c.style.height = o.style.height = hh;
  }
  new ResizeObserver(ajustar).observe(tela);
  const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  let desenhando = false, x0 = 0, y0 = 0, ux = 0, uy = 0;
  function estilo(ctx) { ctx.strokeStyle = ctx.fillStyle = st.fer === 'borracha' ? '#ffffff' : st.cor; ctx.lineWidth = st.tam; ctx.lineCap = ctx.lineJoin = 'round'; }
  function forma(ctx, x1, y1) {
    estilo(ctx); ctx.beginPath();
    if (st.fer === 'linha') { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); return; }
    if (st.fer === 'ret') ctx.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    else ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, 7);
    st.cheio ? ctx.fill() : ctx.stroke();
  }
  c.addEventListener('pointerdown', async e => {
    if (e.button !== 0) return;
    e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (er) {}
    const [x, y] = pt(e);
    if (st.fer === 'balde') { guardar(); pintar(Math.floor(x), Math.floor(y)); marcarSujo(); return; }
    if (st.fer === 'texto') {
      const t = await dialogo({ titulo: 'Escrever no desenho', campo: { valor: '' }, botoes: [{ t: 'Cancelar', v: null }, { t: 'Escrever', v: 'campo', pri: true }] });
      if (!t) return;
      guardar(); g.fillStyle = st.cor; g.font = `700 ${Math.max(14, st.tam * 4)}px Arial, "DejaVu Sans", sans-serif`; g.textBaseline = 'middle'; g.fillText(t, x, y); marcarSujo(); return;
    }
    guardar(); desenhando = true; x0 = ux = x; y0 = uy = y;
    if (st.fer === 'pincel' || st.fer === 'borracha') { estilo(g); g.beginPath(); g.arc(x, y, st.tam / 2, 0, 7); g.fill(); }
  });
  c.addEventListener('pointermove', e => {
    if (!desenhando) return;
    const [x, y] = pt(e);
    if (st.fer === 'pincel' || st.fer === 'borracha') { estilo(g); g.beginPath(); g.moveTo(ux, uy); g.lineTo(x, y); g.stroke(); ux = x; uy = y; }
    else { go.clearRect(0, 0, o.width, o.height); forma(go, x, y); }
  });
  const soltar = e => { if (!desenhando) return; desenhando = false; const [x, y] = pt(e); if (st.fer === 'linha' || st.fer === 'ret' || st.fer === 'circ') { go.clearRect(0, 0, o.width, o.height); forma(g, x, y); } marcarSujo(); };
  c.addEventListener('pointerup', soltar); c.addEventListener('pointercancel', soltar);
  const soltarFora = e => { if (desenhando && e.target !== c) soltar(e); };
  document.addEventListener('pointerup', soltarFora);
  j.o.aoFechar = () => document.removeEventListener('pointerup', soltarFora);
  function pintar(x, y) { // balde de tinta
    const W = c.width, H = c.height; if (x < 0 || y < 0 || x >= W || y >= H) return;
    const img = g.getImageData(0, 0, W, H), d = img.data, k0 = (y * W + x) * 4;
    const alvo = [d[k0], d[k0 + 1], d[k0 + 2], d[k0 + 3]];
    const n = parseInt(st.cor.slice(1), 16), nova = [n >> 16 & 255, n >> 8 & 255, n & 255, 255];
    if (alvo.every((v, i) => Math.abs(v - nova[i]) < 3)) return;
    const igual = k => Math.abs(d[k] - alvo[0]) + Math.abs(d[k + 1] - alvo[1]) + Math.abs(d[k + 2] - alvo[2]) + Math.abs(d[k + 3] - alvo[3]) < 90;
    const visto = new Uint8Array(W * H), pilha = [x, y];
    while (pilha.length) {
      const py = pilha.pop(), px0 = pilha.pop(); let px = px0;
      while (px >= 0 && !visto[py * W + px] && igual((py * W + px) * 4)) px--;
      px++; let cima = false, baixo = false;
      while (px < W && !visto[py * W + px] && igual((py * W + px) * 4)) {
        const k = (py * W + px) * 4; d[k] = nova[0]; d[k + 1] = nova[1]; d[k + 2] = nova[2]; d[k + 3] = 255; visto[py * W + px] = 1;
        if (py > 0) { const ok = !visto[(py - 1) * W + px] && igual(((py - 1) * W + px) * 4); if (ok && !cima) { pilha.push(px, py - 1); cima = true; } else if (!ok) cima = false; }
        if (py < H - 1) { const ok = !visto[(py + 1) * W + px] && igual(((py + 1) * W + px) * 4); if (ok && !baixo) { pilha.push(px, py + 1); baixo = true; } else if (!ok) baixo = false; }
        px++;
      }
    }
    g.putImageData(img, 0, 0);
  }
  async function novo() { if (!(await perguntarSalvar(st, () => salvar()))) return; st.desf = []; st.ref = []; botoesDesf(); limparTela(); st.h = null; st.nome = 'Meu desenho.png'; st.sujo = false; titulo(); }
  async function abrirDoPendrive() {
    if (!(await perguntarSalvar(st, () => salvar()))) return;
    const r = await seletor({ modo: 'abrir', pasta: 'Meus Desenhos', exts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'] });
    if (r) carregar(r.h);
  }
  async function carregar(x) {
    try {
      const bm = await createImageBitmap(await lerArquivo(x));
      const s = Math.min(1, 2400 / Math.max(bm.width, bm.height));
      limparTela(Math.round(bm.width * s), Math.round(bm.height * s)); g.drawImage(bm, 0, 0, c.width, c.height);
      st.desf = []; st.ref = []; botoesDesf();
      st.h = ext(x.name) === 'png' ? x : null; st.nome = ext(x.name) === 'png' ? x.name : semExt(x.name) + '.png'; st.sujo = false; titulo();
    } catch (e) { aviso('Não consegui abrir essa imagem.', 'erro'); }
  }
  async function salvar(como) {
    const ok = await salvarDoc(st, () => new Promise(r => c.toBlob(r, 'image/png')), { pasta: 'Meus Desenhos', ext: 'png', como });
    if (ok) { st.sujo = false; titulo(); }
    return ok;
  }
  function teclas(e, emCampo) {
    if (emCampo) return; const k = e.key.toLowerCase(), cc = e.ctrlKey || e.metaKey;
    if (cc && k === 's') { salvar(e.shiftKey); return true; }
    if (cc && k === 'z') { desfazer(); return true; }
    if (cc && k === 'y') { refazer(); return true; }
  }
  limparTela(); escolher('pincel'); cor(st.cor); titulo(); botoesDesf();
  if (arg && arg.h) carregar(arg.h);
  return j;
}

// ====================== CALCULADORA ======================
function calcular(expr) {
  const toks = expr.replace(/,/g, '.').match(/\d*\.?\d+|\d+\.|[+\-×÷%]/g) || [];
  // números com sinal de menos na frente
  const t = [];
  for (let i = 0; i < toks.length; i++) {
    const k = toks[i];
    if (k === '-' && (i === 0 || /[+\-×÷]/.test(toks[i - 1])) && /\d/.test(toks[i + 1] || '')) { t.push(-parseFloat(toks[++i])); continue; }
    t.push(/\d/.test(k) ? parseFloat(k) : k);
  }
  // porcentagem: 50% = 0,5 ; 200+10% = 200+20
  for (let i = 0; i < t.length; i++) if (t[i] === '%') {
    const v = t[i - 1]; if (typeof v !== 'number') return NaN;
    const base = (t[i - 2] === '+' || t[i - 2] === '-') && typeof t[i - 3] === 'number' ? t[i - 3] : null;
    t.splice(i - 1, 2, base !== null ? base * v / 100 : v / 100); i--;
  }
  if (!t.length || typeof t[t.length - 1] !== 'number') { while (t.length && typeof t[t.length - 1] !== 'number') t.pop(); if (!t.length) return NaN; }
  const p = []; // primeiro × e ÷
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '×' || t[i] === '÷') { const a = p.pop(), b = t[++i]; if (typeof a !== 'number' || typeof b !== 'number') return NaN; if (t[i - 1] === '÷' && b === 0) return Infinity; p.push(t[i - 1] === '×' ? a * b : a / b); }
    else p.push(t[i]);
  }
  let r = p[0]; if (typeof r !== 'number') return NaN;
  for (let i = 1; i < p.length; i += 2) { const b = p[i + 1]; if (typeof b !== 'number') return NaN; r = p[i] === '+' ? r + b : r - b; }
  return r;
}
const numTxt = v => !isFinite(v) ? 'Não dá para dividir por zero' : isNaN(v) ? '' : (Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-9 && v !== 0)) ? v.toExponential(6).replace('.', ',') : (+v.toPrecision(12)).toLocaleString('pt-BR', { maximumFractionDigits: 10 });
function abrirCalc() {
  const ja = janelaDoApp('calc'); if (ja) { ja.focar(); return ja; }
  let ex = '', hist = '';
  const eHist = h('div', { class: 'calc-hist' }), eExp = h('div', { class: 'calc-exp', text: '0' }), eRes = h('div', { class: 'calc-res' });
  const j = new Janela({ app: 'calc', titulo: 'Calculadora', icone: 'calc', w: 340, h: 520, minW: 260, minH: 380, teclas });
  const grade = h('div', { class: 'calc-bts' });
  const BTS = [['C', 'lp'], ['⌫', 'lp', 'Apagar'], ['%', 'op'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['-', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['±'], ['0'], [','], ['=', 'ig']];
  for (const [t, cls, nome] of BTS) grade.append(h('button', { class: cls || '', type: 'button', text: t === '⌫' ? '<-' : t, title: nome || t, onclick: () => tecla(t) }));
  j.corpo.append(h('div', { class: 'calc' }, h('div', { class: 'calc-tela' }, eHist, eExp, eRes), grade));
  function mostrar() { eExp.textContent = ex ? ex.replace(/([+×÷])/g, ' $1 ').replace(/([\d%,])-/g, '$1 - ') : '0'; const v = calcular(ex); eRes.textContent = /[+\-×÷%]/.test(ex.slice(1)) && !isNaN(v) ? '= ' + numTxt(v) : ''; eHist.textContent = hist; }
  function tecla(t) {
    const ult = ex.slice(-1);
    if (/\d/.test(t)) ex += t;
    else if (t === ',') { const num = ex.split(/[+\-×÷]/).pop(); if (!num.includes(',')) ex += (num === '' ? '0,' : ','); }
    else if (/[+\-×÷]/.test(t)) { if (!ex) { if (t === '-') ex = '-'; } else if (/[+\-×÷]/.test(ult)) ex = ex.slice(0, -1) + t; else if (ult !== ',') ex += t; }
    else if (t === '%') { if (/[\d%]/.test(ult) && ult !== '%') ex += '%'; }
    else if (t === 'C') { ex = ''; hist = ''; }
    else if (t === '⌫') ex = ex.slice(0, -1);
    else if (t === '±') { const m = /(-?)([\d,]+%?)$/.exec(ex); if (m) { const ini = ex.length - m[0].length, antes = ex.slice(0, ini); if (m[1] && (ini === 0 || /[+\-×÷]/.test(antes.slice(-1)))) ex = antes + m[2]; else if (!m[1]) ex = antes + '-' + m[2]; } }
    else if (t === '=') { const v = calcular(ex); if (ex && !isNaN(v)) { hist = eExp.textContent + ' ='; ex = isFinite(v) ? numTxt(v).replace(/\./g, '') : ''; if (!isFinite(v)) { eExp.textContent = numTxt(v); eHist.textContent = hist; eRes.textContent = ''; return; } } }
    mostrar();
  }
  function teclas(e, emCampo) {
    if (emCampo || e.ctrlKey || e.altKey || e.metaKey) return;
    const m = { '*': '×', x: '×', X: '×', '/': '÷', Enter: '=', '=': '=', Backspace: '⌫', Escape: 'C', Delete: 'C', '.': ',', ',': ',' }[e.key] || (/^[\d+\-%]$/.test(e.key) ? e.key : null);
    if (m) { tecla(m); return true; }
  }
  mostrar();
  return j;
}
