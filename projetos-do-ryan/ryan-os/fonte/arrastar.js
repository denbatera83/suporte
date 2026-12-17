/* =====================================================================
   RYAN OS — área de trabalho (ícones em qualquer lugar + arquivos) e
   ARRASTAR arquivos para onde quiser: pastas, outra janela, barra do
   lado, caminho, área de trabalho e até em cima de um programa.
   Funciona com o mouse e com o controle (segure A e mexa o analógico).
   Segure Ctrl ao soltar para COPIAR em vez de mover.
   ===================================================================== */
const PASTA_MESA = 'Área de Trabalho';           // pasta do pendrive com os arquivos da área de trabalho
const MESA = { pasta: null, arqs: [], cw: 98, ch: 104, ox: 8, oy: 12, cols: 1, rows: 1, lendo: 0, ocup: new Map() };

// ---------- área de trabalho ----------
function montarMesa() {
  const mesa = $('#mesa');
  if (!mesa.__pronto) {
    mesa.__pronto = true;
    mesa.addEventListener('pointerdown', e => { if (e.target === mesa) $$('.icone.sel').forEach(x => x.classList.remove('sel')); });
    mesa.addEventListener('contextmenu', menuMesa);
    // arquivos do computador soltos na área de trabalho
    mesa.addEventListener('dragover', e => { if (!FS.raiz || FS.soLer || ![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    mesa.addEventListener('drop', async e => {
      if (!FS.raiz || FS.soLer) return;
      e.preventDefault();
      const cel = celulaEm(e.clientX, e.clientY), hs = await handlesDoDrop(e.dataTransfer);
      if (hs.length) soltarNaMesa(hs.map(x => ({ h: x, nome: x.name, pai: null })), 'copiar', cel);
    });
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(desenharMesa, 150); });
    BUS.addEventListener('raiz', () => lerMesa());
    BUS.addEventListener('mudou', () => lerMesa());
  }
  desenharMesa(); lerMesa();
}
async function handlesDoDrop(dt) {
  const itens = [...dt.items].filter(i => i.kind === 'file');
  const hs = await Promise.all(itens.map(async i => {
    try { if (i.getAsFileSystemHandle) { const x = await i.getAsFileSystemHandle(); if (x) return x; } } catch (er) {}
    const f = i.getAsFile(); return f ? { kind: 'file', name: f.name, file: f, virtual: true } : null;
  }));
  return hs.filter(Boolean);
}
async function lerMesa() {
  const g = ++MESA.lendo;
  let pasta = null, arqs = [];
  if (FS.raiz) {
    try {
      pasta = await filho(FS.raiz, PASTA_MESA);
      if (pasta && pasta.kind === 'directory') arqs = ordenar(await listar(pasta)).filter(e => !PULAR.test(e.nome) && !e.nome.startsWith('.')).slice(0, 120);
      else pasta = null;
    } catch (e) { pasta = null; arqs = []; }
  }
  if (g !== MESA.lendo) return;
  MESA.pasta = pasta; MESA.arqs = arqs;
  if (FS.raiz && CFG.posMesa) { // esquece o lugar de arquivos que saíram da área de trabalho
    const tem = new Set(arqs.map(e => 'f:' + e.nome));
    for (const k of Object.keys(CFG.posMesa)) if (k.startsWith('f:') && !tem.has(k)) delete CFG.posMesa[k];
  }
  desenharMesa();
}
function entradasMesa() {
  return [
    ...Object.keys(APPS).filter(id => !APPS[id].escondido).map(id => ({ chave: 'a:' + id, app: id, nome: APPS[id].nome, html: ic(id === 'lixeira' && LIXO.qtd ? 'lixeiraCheia' : APPS[id].icone) })),
    ...MESA.arqs.map(e => ({ chave: 'f:' + e.nome, arq: e, nome: e.pasta ? e.nome : e.nome.replace(/\.url$/i, ''), html: icArquivo(e.nome, e.pasta) })),
  ];
}
function desenharMesa() {
  const mesa = $('#mesa'); if (!mesa) return;
  const selAntes = ($('#mesa .icone.sel') || {}).dataset;
  const sel = selAntes ? selAntes.chave : null;
  mesa.innerHTML = '';
  MESA.cols = Math.max(1, Math.floor((mesa.clientWidth - MESA.ox) / MESA.cw));
  MESA.rows = Math.max(1, Math.floor((mesa.clientHeight - MESA.oy) / MESA.ch));
  const pos = CFG.posMesa || {}, ocup = new Map(), ents = entradasMesa(), k = p => p[0] + ',' + p[1];
  // 1º: quem tem lugar guardado; 2º: os outros nos lugares livres (de cima para baixo, coluna por coluna)
  for (const x of ents) { const p = pos[x.chave]; if (Array.isArray(p) && p[0] < MESA.cols && p[1] < MESA.rows && !ocup.has(k(p))) { x.cel = p; ocup.set(k(p), x); } }
  let c = 0, r = 0;
  for (const x of ents) {
    if (x.cel) continue;
    while (c < MESA.cols && ocup.has(k([c, r]))) { r++; if (r >= MESA.rows) { r = 0; c++; } }
    x.cel = c < MESA.cols ? [c, r] : [MESA.cols - 1, MESA.rows - 1];
    ocup.set(k(x.cel), x);
  }
  MESA.ocup = ocup;
  for (const x of ents) {
    const b = h('button', { class: 'icone' + (x.arq ? ' arq' : '') + (x.chave === sel ? ' sel' : ''), role: 'listitem', type: 'button', title: x.nome, 'data-chave': x.chave, html: x.html + `<span>${esc(x.nome)}</span>` });
    if (x.app) b.dataset.app = x.app;
    b.style.left = MESA.ox + x.cel[0] * MESA.cw + 'px';
    b.style.top = MESA.oy + x.cel[1] * MESA.ch + 'px';
    b.__ent = x;
    ligarIcone(b, x);
    mesa.append(b);
  }
}
function ligarIcone(b, x) {
  let toque = 'mouse';
  b.addEventListener('pointerdown', e => {
    toque = e.pointerType;
    prepararArrasto(e, () => [x.arq ? { h: x.arq.h, nome: x.arq.nome, pai: MESA.pasta, pasta: x.arq.pasta } : { app: x.app, nome: x.nome }], { tipo: 'mesa', ent: x, el: b });
  });
  b.addEventListener('click', () => { $$('.icone.sel').forEach(y => y.classList.remove('sel')); b.classList.add('sel'); if (toque === 'touch' || toque === 'pen') abrirDaMesa(x); });
  b.addEventListener('dblclick', () => abrirDaMesa(x));
  b.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); abrirDaMesa(x); } });
}
function abrirDaMesa(x) {
  if (x.app) return abrirApp(x.app);
  const e = x.arq;
  if (e.pasta) return abrirApp('pendrive', { pilha: [FS.raiz, MESA.pasta, e.h] });
  abrirArquivo(e.h, { irmaos: MESA.arqs.filter(k => !k.pasta).map(k => k.h) });
}
function celulaEm(x, y) {
  const r = $('#mesa').getBoundingClientRect();
  return [clamp(Math.floor((x - r.left - MESA.ox) / MESA.cw), 0, MESA.cols - 1), clamp(Math.floor((y - r.top - MESA.oy) / MESA.ch), 0, MESA.rows - 1)];
}
// guarda o lugar de todos os ícones (assim nada pula de lugar) e põe "chave" na célula "cel";
// se já tinha alguém lá, ele vai para o lugar antigo de quem chegou
function guardarLugar(chave, cel, celVelha) {
  const pos = CFG.posMesa = CFG.posMesa || {};
  for (const x of MESA.ocup.values()) pos[x.chave] = x.cel;
  const outro = MESA.ocup.get(cel[0] + ',' + cel[1]);
  if (outro && outro.chave !== chave) { if (celVelha) pos[outro.chave] = celVelha; else delete pos[outro.chave]; }
  pos[chave] = cel;
  salvarCfg();
}
function moverIcone(x, cel) { if (x.cel && x.cel[0] === cel[0] && x.cel[1] === cel[1]) return; guardarLugar(x.chave, cel, x.cel); desenharMesa(); }
async function pastaMesa() {
  if (MESA.pasta && !MESA.pasta.virtual) return MESA.pasta;
  MESA.pasta = await FS.raiz.getDirectoryHandle(PASTA_MESA, { create: true });
  return MESA.pasta;
}
// coloca itens na área de trabalho, a partir da célula "cel"
async function soltarNaMesa(itens, modo, cel) {
  let d; try { d = await pastaMesa(); } catch (e) { aviso(msgErro(e), 'erro'); return; }
  const pos = CFG.posMesa = CFG.posMesa || {};
  for (const x of MESA.ocup.values()) pos[x.chave] = x.cel;
  const usadas = new Set([...MESA.ocup.keys()]);
  let [c, r] = cel || [0, 0], primeiro = true;
  const proxima = () => {
    for (let n = 0; n < MESA.cols * MESA.rows; n++) {
      const k = c + ',' + r, livre = !usadas.has(k) || primeiro;
      if (livre) { primeiro = false; usadas.add(k); return [c, r]; }
      r++; if (r >= MESA.rows) { r = 0; c = (c + 1) % MESA.cols; }
    }
    return null;
  };
  // se a célula escolhida tem um ícone, ele vai para o próximo lugar livre
  const dono = cel && MESA.ocup.get(cel[0] + ',' + cel[1]);
  if (dono) delete pos[dono.chave];
  await colarItens(itens, modo, d, nome => { const p = proxima(); if (p) pos['f:' + nome] = p; });
  salvarCfg();
  lerMesa();
}
function menuMesa(e) {
  e.preventDefault();
  const ico = e.target.closest('.icone'), rw = !!FS.raiz && !FS.soLer;
  if (ico) {
    const x = ico.__ent;
    $$('.icone.sel').forEach(y => y.classList.remove('sel')); ico.classList.add('sel');
    if (x.app) { menuCtx(e.clientX, e.clientY, [{ t: 'Abrir', ic: 'abrir', f: () => abrirApp(x.app) }]); return; }
    menuCtx(e.clientX, e.clientY, [
      { t: x.arq.pasta ? 'Abrir pasta' : 'Abrir', ic: 'abrir', f: () => abrirDaMesa(x) },
      { t: 'Mostrar na pasta "Área de Trabalho"', ic: 'pendrive', f: () => abrirApp('pendrive', { pilha: [FS.raiz, MESA.pasta] }) },
      '-',
      { t: 'Renomear', ic: 'renomear', f: () => renomearNaMesa(x), off: !rw },
      { t: 'Mandar para a Lixeira', ic: 'apagar', f: () => apagarDaMesa(x), off: !rw },
      '-',
      { t: 'Propriedades', ic: 'info', f: () => propriedades(x.arq, MESA.pasta) },
    ]);
    return;
  }
  const cel = celulaEm(e.clientX, e.clientY);
  menuCtx(e.clientX, e.clientY, [
    { t: 'Nova pasta aqui', ic: 'novaPasta', f: () => novoNaMesa(cel, true), off: !rw },
    { t: 'Novo texto aqui', ic: 'novoArq', f: () => novoNaMesa(cel, false), off: !rw },
    { t: 'Arrumar os ícones', ic: 'grade', f: () => { CFG.posMesa = {}; salvarCfg(); desenharMesa(); } },
    '-',
    { t: 'Mudar papel de parede', ic: 'foto', f: () => abrirConfig() },
    { t: CFG.batata ? 'Desligar modo batata' : 'Ligar modo batata', ic: 'check', f: () => mudarBatata(!CFG.batata) },
    { t: (document.fullscreenElement || window.__cheiaNativa) ? 'Sair da tela cheia' : 'Tela cheia', ic: 'cheia', f: alternarTelaCheia },
    '-',
    { t: 'Abrir meu pendrive', ic: 'pendrive', f: () => abrirApp('pendrive') },
    { t: 'Memória do pendrive', ic: 'info', f: () => abrirApp('memoria') },
    { t: 'Ajuda', ic: 'info', f: () => abrirApp('ajuda') }
  ]);
}
async function novoNaMesa(cel, ehPasta) {
  const n = await perguntarNome(ehPasta ? 'Nome da nova pasta' : 'Nome do novo texto', ehPasta ? 'Nova pasta' : 'Novo texto.txt', !ehPasta); if (!n) return;
  try {
    const d = await pastaMesa();
    const nome = await nomeLivre(d, ehPasta ? n : (/\.[a-z0-9]+$/i.test(n) ? n : n + '.txt'), ehPasta);
    if (ehPasta) await d.getDirectoryHandle(nome, { create: true }); else await gravar(d, nome, '');
    guardarLugar('f:' + nome, cel, null);
    emit('mudou', null);
  } catch (e) { aviso(msgErro(e), 'erro'); }
}
async function renomearNaMesa(x) {
  const it = x.arq;
  const n = await perguntarNome('Novo nome', it.nome, !it.pasta); if (!n || n === it.nome) return;
  try {
    await renomearItem(it.h, MESA.pasta, n);
    const pos = CFG.posMesa = CFG.posMesa || {};
    pos['f:' + n] = x.cel; delete pos['f:' + it.nome]; salvarCfg();
    emit('mudou', null);
  } catch (e) { aviso(e.name === 'Existe' ? e.message : msgErro(e), 'erro', 6000); }
}
async function apagarDaMesa(x) {
  const it = x.arq;
  await mandarParaLixeira([{ h: it.h, nome: it.nome, pai: MESA.pasta, pasta: it.pasta }]);
}

// ---------- arrastar (mouse e controle) ----------
const ARR = { on: false };
// programas da área de trabalho que abrem o arquivo solto em cima deles
const ABRIR_COM = {
  notas: x => TXT.has(x) || HTMLX.has(x),
  html: x => HTMLX.has(x),
  desenho: x => IMG.has(x) && x !== 'svg',
  musica: x => AUD.has(x),
};
function abrirCom(app, it) {
  if (app === 'notas') abrirNotas({ h: it.h });
  else if (app === 'html') abrirCriador({ h: it.h });
  else if (app === 'desenho') abrirDesenho({ h: it.h });
  else abrirArquivo(it.h);
}
function prepararArrasto(e, pegar, info) {
  if (e.button !== 0 || e.pointerType === 'touch' || ARR.on) return;
  const x0 = e.clientX, y0 = e.clientY, id = e.pointerId;
  let itens = null, fant = null, alvo = null, ctrl = false;
  const mv = ev => {
    if (ev.pointerId !== id) return;
    if (!ARR.on) {
      if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 8) return;
      if (!ev.buttons) { fim(); return; }
      itens = pegar();
      if (!itens || !itens.length) { fim(); return; }
      ARR.on = true; fant = criarFantasma(itens);
      document.body.classList.add('arrastando'); fecharCtx();
      if (info.el) info.el.classList.add('arrastado');
    }
    ctrl = ev.ctrlKey;
    let fx = ev.clientX + 16, fy = ev.clientY + 14; // a etiqueta nunca sai da tela
    if (fx + fant.offsetWidth > innerWidth - 4) fx = ev.clientX - fant.offsetWidth - 10;
    if (fy + fant.offsetHeight > innerHeight - 4) fy = ev.clientY - fant.offsetHeight - 10;
    fant.style.transform = `translate(${Math.max(2, fx)}px,${Math.max(2, fy)}px)`;
    const a = acharAlvo(ev.clientX, ev.clientY, itens, info);
    if (!a || !alvo || a.el !== alvo.el || a.mesa !== alvo.mesa) {
      if (alvo && alvo.el) alvo.el.classList.remove('alvo-solta');
      if (a && a.el) a.el.classList.add('alvo-solta');
    }
    alvo = a;
    marcaCelula(alvo);
    textoFantasma(fant, alvo, ctrl, info);
  };
  const up = ev => {
    if (ev.pointerId !== id) return;
    const ia = ARR.on, a = alvo, c = ctrl || ev.ctrlKey;
    fim();
    if (ia) { engolirClique(); soltarEm(a, itens, info, c).catch(er => aviso(msgErro(er), 'erro')); }
  };
  const cancela = ev => { if (ev.pointerId === id) fim(); };
  const tecla = ev => { if (ev.key === 'Escape' && ARR.on) { ev.preventDefault(); ev.stopPropagation(); fim(); engolirClique(); } };
  function fim() {
    document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', cancela); document.removeEventListener('keydown', tecla, true);
    if (alvo && alvo.el) alvo.el.classList.remove('alvo-solta');
    marcaCelula(null);
    if (fant) fant.remove();
    if (info.el) info.el.classList.remove('arrastado');
    document.body.classList.remove('arrastando');
    ARR.on = false;
  }
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', cancela); document.addEventListener('keydown', tecla, true);
}
function engolirClique() { // depois de arrastar, o "clique" de soltar não abre nem seleciona nada
  const f = ev => { ev.stopPropagation(); ev.preventDefault(); };
  document.addEventListener('click', f, true);
  setTimeout(() => document.removeEventListener('click', f, true), 80);
}
function acharAlvo(x, y, itens, info) {
  const el = document.elementFromPoint(x, y); if (!el) return null;
  const rw = !!FS.raiz && !FS.soLer, ehApp = !!itens[0].app;
  const ehUmDeles = d => itens.some(k => k.h && d && k.h === d);
  if (rw && !ehApp) {
    // 1) uma pasta dentro do explorador
    const item = el.closest('.exp-main .item');
    if (item) { const exp = item.closest('.exp-main').__exp, it = exp && exp.item(+item.dataset.i); if (it && it.pasta && !ehUmDeles(it.h)) return { el: item, dir: it.h, nome: it.nome }; }
    // 2) pastas da barra do lado e do caminho
    const b = el.closest('button');
    if (b && b.__dir && !ehUmDeles(b.__dir)) return { el: b, dir: b.__dir, nome: b.__dir.name || 'Pendrive' };
    // 3) o fundo de um explorador: a pasta que ele está mostrando
    const main = el.closest('.exp-main');
    if (main && main.__exp) { const d = main.__exp.dir(); if (d) return { el: main, dir: d, nome: d.name || 'Pendrive' }; }
  }
  // 3b) a janela da Lixeira
  const lj = el.closest('.lixo-main');
  if (lj && rw && !ehApp) return { el: lj, lixo: true, nome: 'Lixeira' };
  // 4) área de trabalho: pasta, programa ou lugar vazio
  const ico = el.closest('#mesa .icone');
  if (ico && ico !== info.el && !ehApp) {
    const o = ico.__ent;
    if (rw && o.arq && o.arq.pasta && !ehUmDeles(o.arq.h)) return { el: ico, dir: o.arq.h, nome: o.nome };
    if (rw && o.app === 'lixeira') return { el: ico, lixo: true, nome: 'Lixeira' };
    if (o.app && ABRIR_COM[o.app] && itens.length === 1 && !itens[0].pasta && ABRIR_COM[o.app](ext(itens[0].nome))) return { el: ico, app: o.app, nome: APPS[o.app].nome };
  }
  if (el.closest('#mesa') && (info.tipo === 'mesa' || rw)) return { mesa: true, el: null, cel: celulaEm(x, y) };
  return null;
}
function criarFantasma(itens) {
  const p = itens[0];
  const f = h('div', { id: 'fantasma', html: (p.app ? ic(APPS[p.app].icone) : icArquivo(p.nome, p.pasta)) + '<div><b></b><span class="acao"></span></div>' + (itens.length > 1 ? `<i class="qtd">${itens.length}</i>` : '') });
  f.querySelector('b').textContent = itens.length > 1 ? `${itens.length} itens` : p.nome;
  document.body.append(f);
  return f;
}
function textoFantasma(f, a, ctrl, info) {
  let t = 'Solte numa pasta, numa janela ou na área de trabalho';
  if (a && a.app) t = `Abrir em: ${a.nome}`;
  else if (a && a.lixo) t = 'Jogar na Lixeira';
  else if (a && a.mesa) t = info.tipo === 'mesa' ? 'Colocar aqui' : `${ctrl ? 'Copiar' : 'Mover'} para a área de trabalho`;
  else if (a && a.dir) t = `${ctrl ? 'Copiar' : 'Mover'} para "${a.nome}"`;
  f.querySelector('.acao').textContent = t;
  f.classList.toggle('nao', !a);
}
function marcaCelula(a) {
  let m = $('#mesa-marca');
  if (!a || !a.mesa) { if (m) m.remove(); return; }
  if (!m) { m = h('div', { id: 'mesa-marca' }); $('#mesa').append(m); }
  m.style.left = MESA.ox + a.cel[0] * MESA.cw + 'px';
  m.style.top = MESA.oy + a.cel[1] * MESA.ch + 'px';
}
async function soltarEm(a, itens, info, ctrl) {
  if (!a) return;
  if (a.app) return abrirCom(a.app, itens[0]);
  if (a.lixo) return mandarParaLixeira(itens.filter(k => k.h && k.pai));
  if (a.mesa) {
    if (info.tipo === 'mesa') return moverIcone(info.ent, a.cel);
    return soltarNaMesa(itens, ctrl ? 'copiar' : 'recortar', a.cel);
  }
  if (a.dir) {
    if (!ctrl) { // já estão nessa pasta: nada a fazer
      const mesmo = await Promise.all(itens.map(k => k.pai ? k.pai.isSameEntry(a.dir).catch(() => false) : false));
      if (mesmo.every(Boolean)) return;
    }
    await colarItens(itens, ctrl ? 'copiar' : 'recortar', a.dir);
  }
}
