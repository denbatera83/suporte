/* =====================================================================
   RYAN OS — MEMÓRIA DO PENDRIVE: quanto está usado (%), quanto está
   livre e o que mais ocupa espaço. Aparece na barra do explorador, no
   relógio da barra de tarefas e no programa "Memória do Pendrive".
   ===================================================================== */
const MEM = { r: null, quando: 0, medindo: null };
const GB = 1073741824; // 1 GB do jeito que o Windows conta
BUS.addEventListener('mudou', () => { MEM.r = null; atualizarMemorias(); });
BUS.addEventListener('raiz', () => { MEM.r = null; atualizarMemorias(); });

// mede o pendrive. No programa: o espaço de verdade do pendrive.
// No navegador: soma o tamanho dos arquivos e divide pelo tamanho que você escolheu.
function medirPendrive(forcar) {
  if (!FS.raiz) return Promise.resolve(null);
  if (!forcar && MEM.r && Date.now() - MEM.quando < 60000) return Promise.resolve(MEM.r);
  if (MEM.medindo) return MEM.medindo;
  MEM.medindo = (async () => {
    let r = null;
    if (window.ryanNativo && window.ryanNativo.espaco) {
      try { const x = await window.ryanNativo.espaco(); if (x && x.ok && x.ok.total > 0) r = { total: x.ok.total, livre: x.ok.livre, usado: x.ok.total - x.ok.livre, real: true }; } catch (e) {}
    }
    if (!r) {
      const usado = await somarPasta(FS.raiz, { n: 0 });
      const total = Math.max((+CFG.tamPen || 4) * GB, usado);
      r = { total, usado, livre: Math.max(0, total - usado), real: false };
    }
    r.pct = r.total ? r.usado / r.total * 100 : 0;
    MEM.r = r; MEM.quando = Date.now();
    return r;
  })().finally(() => { MEM.medindo = null; });
  return MEM.medindo;
}
// soma o tamanho de tudo o que tem numa pasta (com limite para não travar)
async function somarPasta(d, cont) {
  if (window.ryanNativo && window.ryanNativo.medir && d._rel !== undefined) {
    try { const x = await window.ryanNativo.medir(d._rel); if (x && typeof x.ok === 'number') return x.ok; } catch (e) {}
  }
  let t = 0, it;
  try { it = await listar(d); } catch (e) { return 0; }
  for (const e of it) {
    if (++cont.n > 20000) break;
    if (e.pasta) { if (!PULAR.test(e.nome)) t += await somarPasta(e.h, cont); }
    else { try { t += (await lerArquivo(e.h)).size; } catch (er) {} }
  }
  return t;
}
async function tamanhoItem(e) {
  if (e.pasta) return somarPasta(e.h, { n: 0 });
  try { return (await lerArquivo(e.h)).size; } catch (er) { return 0; }
}
const pctTxt = p => p > 0 && p < 1 ? 'menos de 1%' : Math.round(p) + '%';
const corMem = p => p >= 90 ? '#ff5b5b' : p >= 70 ? '#ffc83d' : '#43d17a';
function barraHtml(p, grande) {
  const w = p > 0 ? Math.max(1.5, Math.min(100, p)) : 0;
  return `<div class="mem-barra${grande ? ' grande' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}"><i style="width:${w}%;background:${corMem(p)}"></i></div>`;
}

// mini medidor (barra do lado do explorador)
function barraMemoria() {
  const el = h('div', { class: 'mem', role: 'button', tabindex: '0', title: 'Memória do pendrive: clique para ver mais' });
  el.__mem = true;
  el.addEventListener('click', () => abrirApp('memoria'));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirApp('memoria'); } });
  desenharMini(el);
  return el;
}
async function desenharMini(el) {
  if (!FS.raiz) { el.innerHTML = ''; return; }
  if (!MEM.r) el.innerHTML = `<div class="mem-t">Memória: medindo...</div>${barraHtml(0)}`;
  const r = await medirPendrive();
  if (!r || !el.isConnected) return;
  el.innerHTML = `<div class="mem-t"><b>${pctTxt(r.pct)} usado</b><span>${tamanhoTxt(r.livre)} livres</span></div>${barraHtml(r.pct)}`;
}
let memT = null;
function atualizarMemorias() {
  clearTimeout(memT);
  memT = setTimeout(async () => {
    for (const el of $$('.mem')) desenharMini(el);
    const r = FS.raiz ? await medirPendrive() : null;
    const b = $('#b-drive');
    if (b && r && FS.raiz) { b.title = b.title.replace(/ · .*% usado$/, '') + ` · ${pctTxt(r.pct)} usado`; b.setAttribute('aria-label', b.title); }
    for (const j of JANS) if (j.o.app === 'memoria' && j.__redesenhar) j.__redesenhar(false);
  }, 400);
}

// ---------- o programa "Memória do Pendrive" ----------
function abrirMemoria() {
  const ja = janelaDoApp('memoria'); if (ja) { ja.focar(); return ja; }
  const j = new Janela({ app: 'memoria', titulo: 'Memória do Pendrive', icone: 'memoria', w: 560, h: 620, minW: 320 });
  const caixa = h('div', { class: 'memoria' });
  j.corpo.append(caixa);
  let geracao = 0;
  async function redesenhar(forcar) {
    const g = ++geracao;
    if (!FS.raiz) {
      caixa.innerHTML = '';
      caixa.append(h('div', { class: 'mem-grande', html: '<b>?</b><span>Abra o seu pendrive para ver a memória.</span>' }),
        h('div', { class: 'mem-bts' }, bt('pendrive', 'Abrir meu pendrive', () => abrirApp('pendrive'), 'pri')));
      return;
    }
    if (forcar || !MEM.r) caixa.innerHTML = '<div class="mem-grande"><b>...</b><span>Medindo a memória do pendrive...</span></div>' + barraHtml(0, true);
    const r = await medirPendrive(forcar);
    if (g !== geracao || !JANS.has(j) || !r) return;
    caixa.innerHTML = '';
    const dica = r.pct >= 90 ? 'O pendrive está quase cheio! Apague ou leve para outro lugar o que você não usa mais.'
      : r.pct >= 70 ? 'Já está ficando cheio. Ainda cabe coisa, mas fique de olho.'
      : 'Tem bastante espaço livre. Pode guardar seus jogos, desenhos e músicas!';
    caixa.append(
      h('div', { class: 'mem-grande', html: `<b style="color:${corMem(r.pct)}">${pctTxt(r.pct)}</b><span>usado</span>` }),
      h('div', { html: barraHtml(r.pct, true) }),
      h('div', { class: 'mem-caixas', html:
        `<div><i style="background:${corMem(r.pct)}"></i><small>Usado</small><b>${tamanhoTxt(r.usado)}</b></div>` +
        `<div><i style="background:#3a4a70"></i><small>Livre</small><b>${tamanhoTxt(r.livre)}</b></div>` +
        `<div><i style="background:#9fb0d8"></i><small>Tamanho do pendrive</small><b>${tamanhoTxt(r.total)}</b></div>` }),
      h('p', { class: 'mem-dica', text: dica })
    );
    if (!r.real) {
      const tam = +CFG.tamPen || 4;
      const linha = h('div', { class: 'mem-tam' }, h('span', { text: 'Qual é o tamanho do seu pendrive?' }));
      for (const n of [1, 2, 4, 8, 16, 32, 64, 128]) {
        const b = bt('', n + ' GB', () => { CFG.tamPen = n; salvarCfg(); MEM.r = null; atualizarMemorias(); redesenhar(false); }, n === tam ? 'on' : '');
        linha.append(b);
      }
      caixa.append(linha, h('p', { class: 'mem-nota', text: 'No navegador o RD Gamer não consegue perguntar ao pendrive o tamanho dele, então escolha acima (está escrito no pendrive). No programa RD Gamer (RyanOS.exe) isso é automático.' }));
    }
    const lista = h('div', { class: 'mem-lista' }, h('div', { class: 'mem-sub', text: 'O que mais ocupa espaço' }));
    const carregando = h('div', { class: 'mem-nota', text: 'Somando as pastas...' });
    lista.append(carregando);
    caixa.append(lista, h('div', { class: 'mem-bts' },
      bt('atualizar', 'Medir de novo', () => { MEM.r = null; redesenhar(true); }),
      bt('pendrive', 'Abrir meu pendrive', () => abrirApp('pendrive'))));
    // os maiores itens do pendrive (pastas e arquivos de fora)
    let itens = [];
    try { itens = (await listar(FS.raiz)).filter(e => !PULAR.test(e.nome)); } catch (e) {}
    const medidos = [];
    for (const e of itens.slice(0, 200)) { if (g !== geracao) return; medidos.push({ e, t: await tamanhoItem(e) }); }
    if (g !== geracao || !JANS.has(j)) return;
    medidos.sort((a, b) => b.t - a.t);
    carregando.remove();
    const top = medidos.filter(m => m.t > 0).slice(0, 8);
    if (!top.length) lista.append(h('div', { class: 'mem-nota', text: 'O pendrive está vazio.' }));
    for (const m of top) {
      const p = r.total ? m.t / r.total * 100 : 0, rel = r.usado ? m.t / r.usado * 100 : 0;
      const l = h('button', { class: 'mem-item', type: 'button', title: m.e.pasta ? 'Abrir a pasta' : 'Abrir', html:
        icArquivo(m.e.nome, m.e.pasta) + `<div><div class="mem-n"><span>${esc(m.e.nome)}</span><b>${tamanhoTxt(m.t)} · ${pctTxt(p)}</b></div><div class="mem-barra mini"><i style="width:${Math.max(1, rel)}%"></i></div></div>` });
      l.onclick = () => m.e.pasta ? abrirApp('pendrive', { pilha: [FS.raiz, m.e.h] }) : abrirArquivo(m.e.h);
      lista.append(l);
    }
  }
  j.__redesenhar = redesenhar;
  redesenhar(false);
  return j;
}
