/* =====================================================================
   RD GAMER — CENTRAL DE JOGOS: cartões grandes com capa, Jogar,
   favoritos, "Jogados por último" e tempo jogado.
   Os dados ficam no pendrive: Jogos/.rdgamer-central.json
   Capa: uma imagem com o mesmo nome do jogo (Jogo.png/.jpg/.webp) ou,
   se não tiver, uma capa desenhada com o nome dele.
   ===================================================================== */
const CENTRAL = { dados: null, arq: '.rdgamer-central.json' };
const chaveJogo = nome => String(nome).toLowerCase();
BUS.addEventListener('raiz', () => { CENTRAL.dados = null; });

async function dadosJogos() {
  if (CENTRAL.dados) return CENTRAL.dados;
  const d = { fav: {}, tempo: {}, ultimo: {}, vezes: {} };
  try { const dir = await FS.raiz.getDirectoryHandle('Jogos'); Object.assign(d, JSON.parse(await (await (await dir.getFileHandle(CENTRAL.arq)).getFile()).text())); } catch (e) {}
  for (const k of ['fav', 'tempo', 'ultimo', 'vezes']) if (!d[k] || typeof d[k] !== 'object') d[k] = {};
  return (CENTRAL.dados = d);
}
async function salvarDadosJogos() {
  if (!FS.raiz || FS.soLer || !CENTRAL.dados) return;
  try { await gravar(await FS.raiz.getDirectoryHandle('Jogos', { create: true }), CENTRAL.arq, JSON.stringify(CENTRAL.dados)); } catch (e) {}
}
// conta o tempo de qualquer jogo aberto (pela Central, Meus Jogos ou pelo pendrive)
function comecarContagem(j, nome) {
  if (!FS.raiz) return;
  const k = chaveJogo(nome); let marco = Date.now();
  dadosJogos().then(d => { d.ultimo[k] = Date.now(); d.vezes[k] = (d.vezes[k] || 0) + 1; salvarDadosJogos(); emit('jogos-dados'); });
  const soma = async () => {
    const agora = Date.now(), s = Math.min(120, (agora - marco) / 1000); marco = agora;
    if (s < 1) return;
    const d = await dadosJogos(); d.tempo[k] = (d.tempo[k] || 0) + s; await salvarDadosJogos(); emit('jogos-dados');
  };
  const tm = setInterval(() => { if (!JANS.has(j)) { clearInterval(tm); soma(); return; } if (!document.hidden) soma(); else marco = Date.now(); }, 60000);
  const f0 = j.fechar.bind(j);
  j.fechar = async (...a) => { clearInterval(tm); soma(); return f0(...a); };
}
function tempoJogado(s) {
  s = Math.round(s || 0);
  if (!s) return 'Ainda não jogado';
  if (s < 60) return 'Menos de 1 min jogado';
  const hs = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return hs ? `${hs} h ${m} min jogados` : `${m} min jogados`;
}
function corDoNome(nome) {
  let n = 0; for (const c of nome) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  const h1 = n % 360; return [`hsl(${h1} 75% 38%)`, `hsl(${(h1 + 55) % 360} 85% 22%)`];
}
async function acharCapa(a) {
  const base = semExt(a.nome), nomes = [];
  for (const e of ['png', 'jpg', 'jpeg', 'webp', 'gif']) nomes.push(base + '.' + e, base + '-capa.' + e);
  if (/^index$/i.test(base)) for (const e of ['png', 'jpg', 'webp']) nomes.push('capa.' + e);
  for (const n of nomes) { try { return URL.createObjectURL(await lerArquivo(await a.pai.getFileHandle(n))); } catch (e) {} }
  return null;
}

function abrirCentral() {
  const ja = janelaDoApp('central'); if (ja) { ja.focar(); return ja; }
  const j = new Janela({ app: 'central', titulo: 'Central de Jogos', icone: 'central', w: 1040, h: 680, minW: 360 });
  const corpo = h('div', { class: 'cj', tabindex: -1 });
  j.corpo.append(corpo);
  let jogos = [], urls = [], focoK = null;
  const limparUrls = () => { for (const u of urls) URL.revokeObjectURL(u); urls = []; };

  async function carregar() {
    limparUrls(); corpo.innerHTML = '';
    if (!FS.raiz) {
      corpo.append(h('div', { class: 'vazio' }, h('span', { html: ic('central') }), h('h2', { text: 'Abra o pendrive para ver os seus jogos' }),
        h('p', { text: 'A Central procura os jogos (.html) na pasta "Jogos" do pendrive.' }),
        FS.api ? bt('pendrive', FS.salvo ? `Continuar com ${FS.salvo.name}` : 'Abrir meu pendrive', () => FS.salvo ? continuarPendrive() : escolherPendrive(), 'pri grande') : bt('olho', 'Escolher a pasta', abrirSoLeitura, 'pri grande')));
      return;
    }
    corpo.append(h('p', { class: 'cj-carregando', text: 'Procurando jogos no pendrive...' }));
    const achados = await procurar(FS.raiz, ehJogo, 4, 300);
    jogos = await Promise.all(achados.map(async a => {
      const c = jogoDoArquivo(a.nome, a.caminho), img = await acharCapa(a);
      if (img) urls.push(img);
      return { a, k: chaveJogo(a.nome), nome: tituloJogo(a.nome, a.caminho), cores: c ? [c.c1, c.c2] : corDoNome(a.nome), img };
    }));
    await dadosJogos();
    desenhar();
  }
  function capaDe(g) {
    if (g.img) return h('div', { class: 'cj-capa', style: `background-image:url("${g.img}")` });
    const ini = g.nome.split(/\s+/).filter(p => p.length > 2 || /^[A-Z0-9]/.test(p)).slice(0, 2).map(p => p[0]).join('').toUpperCase() || g.nome.slice(0, 2).toUpperCase();
    return h('div', { class: 'cj-capa gerada', style: `--c1:${g.cores[0]};--c2:${g.cores[1]}` }, h('span', { text: ini }), h('em', { text: g.nome }));
  }
  function cartao(g, sec) {
    const d = CENTRAL.dados, fav = !!d.fav[g.k];
    const el = h('div', { class: 'cj-card', tabindex: 0, 'data-k': g.k, 'data-sec': sec, role: 'button', 'aria-label': g.nome },
      capaDe(g),
      h('button', { type: 'button', class: 'cj-fav' + (fav ? ' on' : ''), title: fav ? 'Tirar dos favoritos' : 'Pôr nos favoritos', text: fav ? '★' : '☆', onclick: ev => { ev.stopPropagation(); favoritar(g); } }),
      h('div', { class: 'cj-info' }, h('b', { text: g.nome }), h('small', { text: '⏱ ' + tempoJogado(d.tempo[g.k]) })),
      bt('play', 'Jogar', ev => { ev.stopPropagation(); jogar(g); }, 'pri cj-jogar'));
    el.__jogo = g;
    el.addEventListener('dblclick', () => jogar(g));
    return el;
  }
  function secao(titulo, lista, sec) {
    if (!lista.length) return null;
    return h('section', { class: 'cj-sec' }, h('h3', { text: titulo }), h('div', { class: 'cj-grade' }, lista.map(g => cartao(g, sec))));
  }
  function desenhar() {
    const d = CENTRAL.dados, ativo = document.activeElement, eraFoco = corpo.contains(ativo) && ativo.classList.contains('cj-card') ? [ativo.dataset.k, ativo.dataset.sec] : null;
    const rolagem = corpo.scrollTop;
    corpo.innerHTML = '';
    const total = jogos.reduce((s, g) => s + (d.tempo[g.k] || 0), 0);
    corpo.append(h('div', { class: 'cj-topo' },
      h('div', null, h('h2', { text: 'Central de Jogos' }), h('small', { text: `${jogos.length} ${jogos.length === 1 ? 'jogo' : 'jogos'} no pendrive · ${tempoJogado(total).replace('Ainda não jogado', 'nada jogado ainda')}` })),
      h('div', { class: 'cj-acoes' }, bt('atualizar', 'Procurar de novo', () => carregar()), bt('abrir', 'Pasta Jogos', () => abrirExplorador({ pasta: 'Jogos' })))));
    if (!jogos.length) {
      corpo.append(h('div', { class: 'caixa-aviso', html: 'Ainda não achei jogos. Coloque os arquivos <b>.html</b> dos jogos na pasta <b>Jogos</b> do pendrive. Para ter capa, ponha uma imagem com o mesmo nome do jogo (por exemplo <b>MeuJogo.png</b> ao lado de <b>MeuJogo.html</b>).' }),
        h('div', { class: 'cj-acoes', style: 'margin-top:12px' }, bt('baixar', 'Pegar os jogos do site do Ryan', () => abrirApp('jogos'), 'pri')));
      return;
    }
    const recentes = jogos.filter(g => d.ultimo[g.k]).sort((x, y) => d.ultimo[y.k] - d.ultimo[x.k]).slice(0, 4);
    const favs = jogos.filter(g => d.fav[g.k]).sort((x, y) => d.fav[x.k] - d.fav[y.k]);
    corpo.append(...[secao('Jogados por último', recentes, 'r'), secao('⭐ Favoritos', favs, 'f'), secao('Todos os jogos', jogos, 't')].filter(Boolean),
      h('p', { class: 'mem-nota', text: 'Setas ou controle: escolher · Enter ou A: jogar · F: favorito. Para ter capa, ponha uma imagem com o mesmo nome do jogo na pasta Jogos.' }));
    corpo.scrollTop = rolagem;
    const k = eraFoco || (focoK && [focoK, 't']);
    if (k) { const el = corpo.querySelector(`.cj-card[data-k="${CSS.escape(k[0])}"][data-sec="${k[1]}"]`) || corpo.querySelector(`.cj-card[data-k="${CSS.escape(k[0])}"]`); if (el) el.focus({ preventScroll: true }); }
  }
  async function jogar(g) {
    focoK = g.k;
    const jj = await abrirPagina(g.a.h, { jogo: true, titulo: g.nome });
    if (jj) setTimeout(desenhar, 300);
  }
  async function favoritar(g) {
    if (FS.soLer) { aviso('O pendrive está só para ler: não dá para guardar favoritos.', 'erro'); return; }
    const d = await dadosJogos();
    if (d.fav[g.k]) delete d.fav[g.k]; else d.fav[g.k] = Date.now();
    await salvarDadosJogos(); desenhar();
  }
  function mover(at, tecla) {
    const cards = [...corpo.querySelectorAll('.cj-card')], r0 = at.getBoundingClientRect(), cx = r0.x + r0.width / 2, cy = r0.y + r0.height / 2;
    let melhor = null, md = 1e9;
    for (const c of cards) {
      if (c === at) continue;
      const r = c.getBoundingClientRect(), x = r.x + r.width / 2 - cx, y = r.y + r.height / 2 - cy;
      const [p, s] = tecla === 'ArrowRight' ? [x, y] : tecla === 'ArrowLeft' ? [-x, y] : tecla === 'ArrowDown' ? [y, x] : [-y, x];
      if (p <= 8) continue;
      const dd = p + Math.abs(s) * 3; if (dd < md) { md = dd; melhor = c; }
    }
    if (melhor) { melhor.focus({ preventScroll: true }); melhor.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
  corpo.addEventListener('keydown', ev => {
    const at = ev.target;
    if (!at.classList || !at.classList.contains('cj-card')) {
      if (ev.key.startsWith('Arrow') && at === corpo) { const c = corpo.querySelector('.cj-card'); if (c) { c.focus(); ev.preventDefault(); } }
      return;
    }
    if (ev.key.startsWith('Arrow')) { mover(at, ev.key); ev.preventDefault(); ev.stopPropagation(); }
    else if (ev.key === 'Enter' || ev.key === ' ') { jogar(at.__jogo); ev.preventDefault(); }
    else if (ev.key.toLowerCase() === 'f') { favoritar(at.__jogo); ev.preventDefault(); }
  });
  // controle de videogame: setas do controle pulam de cartão em cartão, A joga
  j.padSetas = tecla => {
    const cards = corpo.querySelectorAll('.cj-card'); if (!cards.length) return false;
    const at = document.activeElement, dentro = corpo.contains(at) && at.classList.contains('cj-card');
    if (tecla === 'Enter') { if (!dentro) return false; jogar(at.__jogo); return true; }
    if (!dentro) { cards[0].focus(); cards[0].scrollIntoView({ block: 'nearest' }); return true; }
    mover(at, tecla); return true;
  };
  const aoMudar = () => { if (JANS.has(j)) carregar(); }, aoDados = () => { if (JANS.has(j) && jogos.length) desenhar(); };
  BUS.addEventListener('raiz', aoMudar); BUS.addEventListener('jogos-dados', aoDados);
  const f0 = j.fechar.bind(j);
  j.fechar = async (...a) => { BUS.removeEventListener('raiz', aoMudar); BUS.removeEventListener('jogos-dados', aoDados); limparUrls(); return f0(...a); };
  carregar().then(() => { const c = corpo.querySelector('.cj-card'); if (c && jAtiva === j) c.focus({ preventScroll: true }); });
  return j;
}
