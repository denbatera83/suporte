/* =====================================================================
   RYAN OS — LIXEIRA. O que você apaga vai para a pasta ".lixeira" dentro
   do pendrive (nada fica no computador). Dá para pegar de volta (volta
   para a pasta de onde veio) ou apagar para sempre.
   ===================================================================== */
const LIXO = { pasta: '.lixeira', qtd: 0 };

async function pastaLixo(criar) {
  if (!FS.raiz || FS.soLer) return null;
  try { return await FS.raiz.getDirectoryHandle(LIXO.pasta, { create: !!criar }); } catch (e) { if (criar) throw e; return null; }
}
async function lerLixo(d) {
  d = d || await pastaLixo(false);
  if (!d) return [];
  let indice = [];
  try { const fh = await d.getFileHandle('indice.json'); indice = JSON.parse(await (await fh.getFile()).text()); if (!Array.isArray(indice)) indice = []; } catch (e) {}
  const tem = new Map();
  for (const e of await listar(d)) if (e.nome !== 'indice.json') tem.set(e.nome, e);
  const lista = [];
  for (const x of indice) { const e = tem.get(x.id); if (e) { lista.push(Object.assign({}, x, { h: e.h, pasta: e.pasta })); tem.delete(x.id); } }
  for (const [n, e] of tem) lista.push({ id: n, nome: n, caminho: [], quando: 0, h: e.h, pasta: e.pasta }); // sem anotação: mostra assim mesmo
  return lista.sort((a, b) => b.quando - a.quando);
}
async function gravarLixo(d, lista) {
  await gravar(d, 'indice.json', JSON.stringify(lista.map(({ id, nome, caminho, quando, pasta }) => ({ id, nome, caminho, quando, pasta }))));
}
async function contarLixo() {
  const antes = LIXO.qtd;
  try { LIXO.qtd = (await lerLixo()).length; } catch (e) { LIXO.qtd = 0; }
  if (!!antes !== !!LIXO.qtd && typeof desenharMesa === 'function') desenharMesa();
  return LIXO.qtd;
}
async function ehDaLixeira(dir) {
  const d = await pastaLixo(false);
  if (!d || !dir) return false;
  try { return (await d.isSameEntry(dir)) || !!(await d.resolve(dir)); } catch (e) { return false; }
}

// itens: [{h, nome, pai, pasta}]  →  vão para a lixeira (com "Desfazer")
async function mandarParaLixeira(itens, quieto) {
  if (!itens.length) return 0;
  if (await ehDaLixeira(itens[0].pai)) return apagarParaSempre(itens);
  let d; try { d = await pastaLixo(true); } catch (e) { aviso(msgErro(e), 'erro'); return 0; }
  const lista = await lerLixo(d), feitos = [];
  const av = itens.length > 2 ? aviso('Levando para a Lixeira...', 'info', 0) : null;
  for (const it of itens) {
    try {
      let caminho = [];
      try { caminho = (await FS.raiz.resolve(it.pai)) || []; } catch (e) {}
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      await moverItem(it.h, it.pai, d, id);
      const reg = { id, nome: it.nome, caminho, quando: Date.now(), pasta: !!it.pasta };
      lista.unshift(reg); feitos.push(reg);
      await gravarLixo(d, lista);
    } catch (e) { aviso(`"${it.nome}": ${msgErro(e)}`, 'erro', 6000); }
  }
  if (av) av.fechar();
  if (typeof som === 'function') som('lixo');
  LIXO.qtd = lista.length;
  emit('mudou', null);
  if (feitos.length && !quieto) {
    const txt = feitos.length === 1 ? `"${feitos[0].nome}" foi para a Lixeira.` : `${feitos.length} itens foram para a Lixeira.`;
    aviso(txt, 'ok', 6000, [['Desfazer', () => tirarDaLixeira(feitos.map(f => f.id))], ['Ver a Lixeira', () => abrirApp('lixeira')]]);
  }
  return feitos.length;
}
async function apagarParaSempre(itens) {
  const txt = itens.length === 1 ? `Apagar "${itens[0].nome}" para sempre?` : `Apagar ${itens.length} itens para sempre?`;
  if (!(await confirmar('Apagar para sempre?', txt + ' Não dá para pegar de volta depois.', 'Apagar para sempre', true))) return 0;
  let n = 0;
  for (const e of itens) { try { await e.pai.removeEntry(e.h.name, { recursive: true }); n++; } catch (er) { aviso(`"${e.nome}": ${msgErro(er)}`, 'erro', 6000); } }
  if (n) aviso(n === 1 ? 'Apagado para sempre.' : `${n} itens apagados para sempre.`, 'ok', 2500);
  emit('mudou', null);
  return n;
}
// pega de volta: volta para a pasta de onde veio (se ela sumiu, é criada de novo)
async function tirarDaLixeira(ids) {
  const d = await pastaLixo(false); if (!d) return 0;
  let lista = await lerLixo(d), n = 0, ultimo = null;
  for (const id of ids) {
    const x = lista.find(k => k.id === id); if (!x) continue;
    try {
      let dest = FS.raiz;
      for (const p of x.caminho || []) dest = await dest.getDirectoryHandle(p, { create: true });
      const nome = await nomeLivre(dest, x.nome, x.pasta);
      await moverItem(x.h, d, dest, nome);
      lista = lista.filter(k => k.id !== id); n++; ultimo = { x, nome };
      await gravarLixo(d, lista);
    } catch (e) { aviso(`"${x.nome}": ${msgErro(e)}`, 'erro', 6000); }
  }
  LIXO.qtd = lista.length;
  if (n) aviso(n === 1 ? `"${ultimo.nome}" voltou para ${ultimo.x.caminho.length ? '"' + ultimo.x.caminho[ultimo.x.caminho.length - 1] + '"' : 'o pendrive'}.` : `${n} itens voltaram para o lugar deles.`, 'ok', 3500);
  emit('mudou', null);
  return n;
}
async function apagarDaLixeira(ids) {
  const d = await pastaLixo(false); if (!d) return;
  let lista = await lerLixo(d);
  for (const id of ids) {
    try { await d.removeEntry(id, { recursive: true }); } catch (e) { if (e.name !== 'NotFoundError') { aviso(msgErro(e), 'erro'); continue; } }
    lista = lista.filter(k => k.id !== id);
  }
  await gravarLixo(d, lista);
  LIXO.qtd = lista.length;
  emit('mudou', null);
}
BUS.addEventListener('raiz', () => { contarLixo(); });

// ---------- o programa "Lixeira" ----------
function quandoTxt(t) {
  if (!t) return '';
  const d = new Date(t), hoje = new Date(), ontem = new Date(Date.now() - 864e5);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === hoje.toDateString()) return 'hoje, ' + hora;
  if (d.toDateString() === ontem.toDateString()) return 'ontem, ' + hora;
  return d.toLocaleDateString('pt-BR') + ', ' + hora;
}
function abrirLixeira() {
  const ja = janelaDoApp('lixeira'); if (ja) { ja.focar(); return ja; }
  const j = new Janela({ app: 'lixeira', titulo: 'Lixeira', icone: 'lixeira', w: 640, h: 500, minW: 320 });
  const st = { lista: [], sel: new Set() };
  const bVolta = bt('desfazer', 'Pegar de volta', () => acao('voltar'), 'pri');
  const bApaga = bt('apagar', 'Apagar para sempre', () => acao('apagar'));
  const bEsvazia = bt('apagar', 'Esvaziar a lixeira', () => acao('esvaziar'));
  const lista = h('div', { class: 'lixo-lista', role: 'list' });
  const rodape = h('div', { class: 'status' });
  const main = h('div', { class: 'lixo-main' }, lista);
  main.__lixo = true;
  j.corpo.append(h('div', { class: 'ferr' }, bVolta, bApaga, h('span', { class: 'sep' }), bEsvazia), main, rodape);
  function botoes() {
    const s = st.sel.size, rw = !!FS.raiz && !FS.soLer;
    bVolta.disabled = !s || !rw; bApaga.disabled = !s || !rw; bEsvazia.disabled = !st.lista.length || !rw;
    rodape.textContent = !FS.raiz ? 'Abra o seu pendrive para ver a Lixeira.' : st.lista.length ? `${st.lista.length} ${st.lista.length === 1 ? 'item' : 'itens'} na Lixeira${s ? ` · ${s} selecionado(s)` : ''}` : 'A Lixeira está vazia.';
  }
  async function carregar() {
    st.lista = FS.raiz ? await lerLixo().catch(() => []) : [];
    const ids = new Set(st.lista.map(x => x.id));
    st.sel = new Set([...st.sel].filter(id => ids.has(id)));
    lista.innerHTML = '';
    if (!st.lista.length) {
      lista.append(h('div', { class: 'vazio', html: ic('lixeira') + `<b>${FS.raiz ? 'A Lixeira está vazia' : 'Sem pendrive'}</b><span>${FS.raiz ? 'O que você apagar aparece aqui, e dá para pegar de volta.' : 'Abra o seu pendrive primeiro.'}</span>` }));
    }
    for (const x of st.lista) {
      const de = x.caminho && x.caminho.length ? 'Pendrive › ' + x.caminho.join(' › ') : (x.quando ? 'Pendrive' : '');
      const el = h('button', { class: 'lixo-item' + (st.sel.has(x.id) ? ' sel' : ''), type: 'button', role: 'listitem', html: icArquivo(x.nome, x.pasta) + `<div><b>${esc(x.nome)}</b><span>${esc(de)}${de && x.quando ? ' · ' : ''}${esc(quandoTxt(x.quando))}</span></div>` });
      el.onclick = ev => {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) { if (st.sel.has(x.id)) st.sel.delete(x.id); else st.sel.add(x.id); }
        else st.sel = new Set([x.id]);
        $$('.lixo-item', lista).forEach((b, i) => b.classList.toggle('sel', st.sel.has(st.lista[i].id)));
        botoes();
      };
      el.ondblclick = () => { st.sel = new Set([x.id]); acao('voltar'); };
      el.oncontextmenu = ev => {
        ev.preventDefault(); if (!st.sel.has(x.id)) { st.sel = new Set([x.id]); el.onclick({}); }
        menuCtx(ev.clientX, ev.clientY, [{ t: 'Pegar de volta', ic: 'desfazer', f: () => acao('voltar') }, '-', { t: 'Apagar para sempre', ic: 'apagar', perigo: true, f: () => acao('apagar') }]);
      };
      lista.append(el);
    }
    botoes();
  }
  async function acao(qual) {
    if (qual === 'voltar') { await tirarDaLixeira([...st.sel]); st.sel.clear(); }
    else if (qual === 'apagar') {
      const n = st.sel.size; if (!n) return;
      if (!(await confirmar('Apagar para sempre?', `Apagar ${n === 1 ? 'este item' : n + ' itens'} para sempre? Não dá para pegar de volta depois.`, 'Apagar para sempre', true))) return;
      await apagarDaLixeira([...st.sel]); st.sel.clear();
    } else if (qual === 'esvaziar') {
      if (!(await confirmar('Esvaziar a Lixeira?', `Apagar para sempre tudo o que está na Lixeira (${st.lista.length} ${st.lista.length === 1 ? 'item' : 'itens'})? Não dá para pegar de volta depois.`, 'Esvaziar', true))) return;
      await apagarDaLixeira(st.lista.map(x => x.id)); st.sel.clear();
      aviso('A Lixeira está vazia.', 'ok', 2500);
    }
  }
  const aoMudar = () => { if (JANS.has(j)) carregar(); };
  BUS.addEventListener('mudou', aoMudar); BUS.addEventListener('raiz', aoMudar);
  const fecharOrig = j.fechar.bind(j);
  j.fechar = async (...a) => { const r = await fecharOrig(...a); if (!JANS.has(j)) { BUS.removeEventListener('mudou', aoMudar); BUS.removeEventListener('raiz', aoMudar); } return r; };
  j.o.teclas = e => { if (e.key === 'Delete') { acao('apagar'); return true; } if (e.key === 'Enter') { acao('voltar'); return true; } };
  carregar();
  return j;
}
