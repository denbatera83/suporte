/* =====================================================================
   RYAN OS — programas: Música, Meus Jogos, Configurações e Ajuda
   ===================================================================== */

// ====================== MÚSICA ======================
function abrirMusica(arg) {
  const ja = janelaDoApp('musica'); if (ja) { ja.focar(); if (arg) ja.receber(arg); return ja; }
  const st = { lista: [], i: -1, aleatorio: false, repetir: false, url: null, grafo: null, raf: 0 };
  const audio = new Audio(); audio.preload = 'metadata';
  const vis = h('canvas'), visBox = h('div', { class: 'mus-vis' }, vis, h('span', { html: ic('musica') }));
  const nome = h('div', { class: 'mus-nome', text: 'Nenhuma música tocando' }), sub = h('div', { style: { color: 'var(--sub)', fontSize: '12.5px', minHeight: '18px' } });
  const barra = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Posição da música' });
  const tA = h('span', { text: '0:00' }), tT = h('span', { text: '0:00' });
  const bPlay = h('button', { class: 'bt play', type: 'button', title: 'Tocar / pausar', html: si('play') });
  const bAle = bt('aleatorio', '', () => { st.aleatorio = !st.aleatorio; bAle.classList.toggle('on', st.aleatorio); }, '', 'Misturar');
  const bRep = bt('repetir', '', () => { st.repetir = !st.repetir; bRep.classList.toggle('on', st.repetir); }, '', 'Repetir a lista');
  const vol = h('input', { type: 'range', min: 0, max: 100, value: 80, style: { width: '90px' }, 'aria-label': 'Volume' });
  const lista = h('div', { class: 'mus-lista' });
  const j = new Janela({ app: 'musica', titulo: 'Música', icone: 'musica', w: 820, h: 500, minW: 320,
    aoFechar: () => { audio.pause(); audio.removeAttribute('src'); if (st.url) URL.revokeObjectURL(st.url); cancelAnimationFrame(st.raf); if (st.grafo) st.grafo.ctx.close().catch(() => {}); },
    teclas: (e, emCampo) => { if (!emCampo && e.key === ' ') { alternar(); return true; } } });
  j.receber = receber;
  j.corpo.append(h('div', { class: 'mus' },
    h('div', { class: 'mus-esq' }, visBox, h('div', null, nome, sub), h('div', { class: 'mus-tempo' }, tA, barra, tT),
      h('div', { class: 'mus-ctl' }, bAle, bt('ant', '', () => pular(-1), '', 'Anterior'), bPlay, bt('prox', '', () => pular(1), '', 'Próxima'), bRep, h('span', { class: 'sep' }), h('span', { html: si('volume'), style: { color: 'var(--sub)', display: 'grid' } }), vol)),
    h('div', { class: 'mus-dir' },
      h('div', { class: 'ferr' }, bt('lupa', 'Procurar no pendrive', () => procurarMusicas(), 'pri'), bt('abrir', 'Adicionar', () => adicionar())),
      lista)));
  audio.volume = 0.8;
  vol.oninput = () => { audio.volume = vol.value / 100; };
  bPlay.onclick = () => alternar();
  let arrastando = false;
  barra.addEventListener('input', () => { arrastando = true; if (audio.duration) tA.textContent = hora(barra.value / 1000 * audio.duration); });
  barra.addEventListener('change', () => { if (audio.duration) audio.currentTime = barra.value / 1000 * audio.duration; arrastando = false; });
  const hora = s => { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  audio.addEventListener('timeupdate', () => { if (!arrastando && audio.duration) { barra.value = Math.round(audio.currentTime / audio.duration * 1000); tA.textContent = hora(audio.currentTime); } });
  audio.addEventListener('loadedmetadata', () => { tT.textContent = hora(audio.duration); });
  audio.addEventListener('play', () => { bPlay.innerHTML = si('pausa'); desenharVis(); });
  audio.addEventListener('pause', () => { bPlay.innerHTML = si('play'); });
  audio.addEventListener('ended', () => { if (st.i < st.lista.length - 1 || st.repetir || st.aleatorio) pular(1); });
  audio.addEventListener('error', () => { if (st.i >= 0) aviso(`Não consegui tocar "${st.lista[st.i].nome}". Este formato pode não funcionar neste navegador.`, 'erro', 5000); });
  function render() {
    lista.innerHTML = '';
    if (!st.lista.length) { lista.append(h('div', { class: 'vazio', style: { minHeight: '0' } }, h('p', { text: 'A lista está vazia. Clique em "Procurar no pendrive" para achar as suas músicas (.mp3, .ogg, .wav, .m4a).' }))); return; }
    st.lista.forEach((m, i) => lista.append(h('button', { class: i === st.i ? 'on' : '', type: 'button', title: m.pasta ? m.pasta + ' / ' + m.nome : m.nome, html: si(i === st.i ? 'volume' : 'play') + `<span>${esc(m.nome)}</span>`, onclick: () => tocar(i) })));
  }
  async function procurarMusicas() {
    if (!FS.raiz) { const r = await seletor({ modo: 'abrir', exts: [...AUD] }); if (r) receber({ arquivos: [r.h], tocar: r.h }); return; }
    const av = aviso('Procurando músicas no pendrive...', 'info', 0);
    const res = await procurar(FS.raiz, n => AUD.has(ext(n)), 6, 1500);
    av.fechar();
    const atualH = st.lista[st.i] && st.lista[st.i].h;
    st.lista = res.map(r => ({ h: r.h, nome: semExt(r.nome), pasta: r.caminho.join(' / ') }));
    st.i = atualH ? st.lista.findIndex(m => m.h === atualH || m.h.name === atualH.name) : -1;
    render();
    aviso(res.length ? `Achei ${res.length} música(s)!` : 'Não achei músicas no pendrive. Coloque arquivos .mp3 numa pasta (por exemplo, "Músicas").', res.length ? 'ok' : 'info', 5000);
  }
  async function adicionar() { const r = await seletor({ modo: 'abrir', pasta: null, exts: [...AUD] }); if (r) receber({ arquivos: [r.h], tocar: r.h }); }
  function receber(a) {
    if (a.procurar) { procurarMusicas(); return; }
    for (const x of a.arquivos || []) if (!st.lista.some(m => m.h === x)) st.lista.push({ h: x, nome: semExt(x.name), pasta: '' });
    render();
    if (a.tocar) { const i = st.lista.findIndex(m => m.h === a.tocar); if (i >= 0) tocar(i); }
  }
  async function ligarVis() {
    if (st.grafo || CFG.batata) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      await Promise.race([ctx.resume(), espera(400)]);
      if (ctx.state !== 'running') { ctx.close().catch(() => {}); return; }
      const fonte = ctx.createMediaElementSource(audio), an = ctx.createAnalyser(); an.fftSize = 128;
      fonte.connect(an); an.connect(ctx.destination);
      st.grafo = { ctx, an, dados: new Uint8Array(an.frequencyBinCount) };
    } catch (e) {}
  }
  function desenharVis() {
    cancelAnimationFrame(st.raf);
    const g = vis.getContext('2d');
    const passo = () => {
      if (!JANS.has(j)) return;
      const w = vis.clientWidth, hh = vis.clientHeight;
      if (vis.width !== w) vis.width = w; if (vis.height !== hh) vis.height = hh;
      g.clearRect(0, 0, w, hh);
      if (st.grafo && !CFG.batata && !j.min) {
        st.grafo.an.getByteFrequencyData(st.grafo.dados);
        const n = 40, bw = w / n;
        for (let i = 0; i < n; i++) {
          const v = st.grafo.dados[Math.floor(i * st.grafo.dados.length / n * 0.85)] / 255, bh = v * hh * 0.85;
          g.fillStyle = `hsl(${260 - v * 120},90%,${55 + v * 15}%)`;
          g.fillRect(i * bw + 2, hh - bh, bw - 4, bh);
        }
      }
      if (!audio.paused) st.raf = setTimeout(() => requestAnimationFrame(passo), 33);
    };
    passo();
  }
  async function tocar(i) {
    if (i < 0 || i >= st.lista.length) return;
    st.i = i; const m = st.lista[i];
    try {
      if (st.url) URL.revokeObjectURL(st.url);
      st.url = URL.createObjectURL(await lerArquivo(m.h));
      audio.src = st.url;
      await ligarVis();
      await audio.play();
    } catch (e) { if (e.name === 'NotAllowedError') aviso('Aperte o botão de tocar para começar a música.', 'info'); else if (e.name !== 'AbortError') aviso(msgErro(e), 'erro'); }
    nome.textContent = m.nome; sub.textContent = m.pasta ? 'Pasta: ' + m.pasta : '';
    j.titulo(m.nome + ' — Música');
    render();
    const el = lista.querySelector('.on'); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function pular(d) {
    if (!st.lista.length) return;
    let n = st.aleatorio && st.lista.length > 1 ? (st.i + 1 + Math.floor(Math.random() * (st.lista.length - 1))) % st.lista.length : st.i + d;
    if (n >= st.lista.length) n = st.repetir ? 0 : st.lista.length - 1;
    if (n < 0) n = 0;
    tocar(n);
  }
  async function alternar() {
    if (st.i < 0) { if (st.lista.length) tocar(0); else procurarMusicas(); return; }
    if (audio.paused) { await ligarVis(); audio.play().catch(() => {}); } else audio.pause();
  }
  render();
  if (arg) receber(arg);
  return j;
}

// ====================== MEUS JOGOS ======================
const CATALOGO = [
  ['FaxinaNaLua', 'Faxina na Lua', 5568, '#22305e', '#8fb3ff'], ['PunhoLendario', 'Punho Lendário', 6196, '#5a1020', '#ff7a45'],
  ['BairroPreHistorico', 'Bairro Pré-Histórico', 5736, '#2f5d1e', '#c9a24a'], ['TrilhaDourada', 'Trilha Dourada', 5508, '#6b4a00', '#ffd34d'],
  ['TrilhaVerde', 'Trilha Verde', 6800, '#0f4d2a', '#5fd38a'], ['RyanDino', 'Ryan Dino', 636, '#2a6b3d', '#a5e36b'],
  ['MundoVoxel', 'Mundo Voxel', 36, '#2c5aa0', '#7ed957'], ['MundoPulo', 'Mundo Pulo', 80, '#7a2fb8', '#ff9be0'],
  ['SelvaViva', 'Selva Viva', 732, '#124d2c', '#3fbf6a'], ['AbismoAzul', 'Abismo Azul', 740, '#062a52', '#2fa3ff'],
  ['OperacaoAreia', 'Operação Areia', 700, '#7a5520', '#f2c46d'], ['SalasSemFim', 'Salas Sem Fim', 780, '#3b3b4f', '#a9a9c9'],
  ['OAlerta', 'O Alerta', 828, '#5a1414', '#ff5a5a'], ['NeveNegra', 'Neve Negra', 832, '#1b2333', '#cfe0ff'],
  ['CacaPalavrasBiblico', 'Caça-Palavras Bíblico', 156, '#5b3a12', '#f5d48a'], ['CasteloDeFerro', 'Castelo de Ferro 3D', 84, '#3a3f4a', '#b7c0cf'],
  ['EstradaLonga', 'Estrada Longa', 788, '#3d2a1a', '#e0a060'], ['EsperandoAMamae', 'Esperando a Mamãe', 752, '#5a2a4a', '#ffb3d9'],
  ['BoaViagem', 'Boa Viagem', 96, '#0c5a6b', '#6fe0f0'], ['Getac', 'GETAC', 728, '#262c3a', '#7fa7ff'],
  ['TurboNoturno', 'Turbo Noturno', 1208, '#120a2e', '#ff4fd8'], ['UltimoAbrigo', 'Último Abrigo', 1976, '#2b2a20', '#c9b27a']
].map(([id, nome, kb, c1, c2]) => ({ id, nome, kb, c1, c2 }));
const normal = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const CAT = new Map(); for (const c of CATALOGO) { CAT.set(normal(c.id), c); CAT.set(normal(c.nome), c); }
function jogoDoArquivo(nome, caminho = []) {
  const n = normal(semExt(nome));
  return CAT.get(n) || (n === 'index' && caminho.length ? CAT.get(normal(caminho[caminho.length - 1])) : null) || null;
}
function tituloJogo(nome, caminho) {
  const c = jogoDoArquivo(nome, caminho); if (c) return c.nome;
  return semExt(nome).replace(/[-_]+/g, ' ').replace(/([a-zà-ú])([A-ZÀ-Ú])/g, '$1 $2').trim();
}
function ehJogo(nome, caminho) {
  if (!HTMLX.has(ext(nome)) || /^ryan ?os/i.test(nome)) return false;
  return caminho.some(p => /^(meus )?jogos?$/i.test(p)) || !!jogoDoArquivo(nome, caminho);
}
function capa(c, nome) {
  const ini = nome.split(/\s+/).filter(p => p.length > 2 || /^[A-Z0-9]/.test(p)).slice(0, 2).map(p => p[0]).join('').toUpperCase() || nome.slice(0, 2).toUpperCase();
  const c1 = c ? c.c1 : '#2a3456', c2 = c ? c.c2 : '#7f93cf';
  return h('div', { class: 'jg-capa', style: { background: `linear-gradient(135deg,${c1},${c2})` }, text: ini });
}
function abrirJogos() {
  const ja = janelaDoApp('jogos'); if (ja) { ja.focar(); return ja; }
  const j = new Janela({ app: 'jogos', titulo: 'Meus Jogos', icone: 'jogos', w: 900, h: 600, minW: 340 });
  const corpo = h('div', { class: 'jg' });
  j.corpo.append(h('div', { class: 'ferr' }, bt('atualizar', 'Procurar de novo', () => carregar()), bt('abrir', 'Abrir a pasta Jogos', () => abrirExplorador({ pasta: 'Jogos' })), h('span', { class: 'cresce' }),
    h('small', { style: { color: 'var(--sub)' }, text: 'Dica: coloque os jogos (.html) na pasta "Jogos" do pendrive.' })), corpo);
  let achados = [];
  async function carregar() {
    corpo.innerHTML = '';
    if (!FS.raiz) {
      corpo.append(h('div', { class: 'vazio' }, h('span', { html: ic('jogos') }), h('h2', { text: 'Abra o pendrive para ver os seus jogos' }),
        h('p', { text: 'O RD Gamer procura os jogos (.html) no pendrive, principalmente na pasta "Jogos".' }),
        FS.api ? bt('pendrive', FS.salvo ? `Continuar com ${FS.salvo.name}` : 'Abrir meu pendrive', () => FS.salvo ? continuarPendrive() : escolherPendrive(), 'pri grande') : bt('olho', 'Escolher a pasta', abrirSoLeitura, 'pri grande')));
      return;
    }
    corpo.append(h('p', { style: { color: 'var(--sub)' }, text: 'Procurando jogos no pendrive...' }));
    achados = await procurar(FS.raiz, ehJogo, 4, 300);
    corpo.innerHTML = '';
    corpo.append(h('h3', { html: ic('jogos').replace('class="ic ', 'style="width:24px;height:24px" class="ic ') + ` Jogos no pendrive (${achados.length})` }));
    if (!achados.length) corpo.append(h('div', { class: 'caixa-aviso', style: { marginBottom: '18px' }, html: 'Ainda não achei jogos no pendrive. Crie uma pasta chamada <b>Jogos</b> e coloque os arquivos .html dos jogos dentro dela, ou baixe os jogos aqui embaixo (precisa de internet).' }));
    const grade = h('div', { class: 'jg-grade' });
    const vistos = new Set();
    for (const a of achados) {
      const c = jogoDoArquivo(a.nome, a.caminho); if (c) vistos.add(c.id);
      const nome = tituloJogo(a.nome, a.caminho);
      grade.append(h('div', { class: 'jg-card' }, capa(c, nome), h('b', { text: nome }), h('small', { text: [...a.caminho, a.nome].join(' / ') }),
        h('div', { class: 'bts' }, bt('play', 'Jogar', () => abrirPagina(a.h, { jogo: true, titulo: nome }), 'pri'), bt('cheia', 'Tela cheia', () => abrirPagina(a.h, { jogo: true, titulo: nome, cheia: true })))));
    }
    corpo.append(grade);
    if (FS.soLer) return;
    const faltam = CATALOGO.filter(c => !vistos.has(c.id));
    if (!faltam.length) return;
    const total = faltam.reduce((s, c) => s + c.kb, 0);
    corpo.append(h('h3', { html: si('baixar') + ' Pegar mais jogos do site do Ryan (precisa de internet)' }));
    corpo.append(h('p', { style: { color: 'var(--sub)', margin: '0 0 10px' }, text: `Eles vão para a pasta "Jogos" do pendrive e depois funcionam sem internet. Faltam ${faltam.length} jogos (${tamanhoTxt(total * 1024)}).` }));
    const bTodos = bt('baixar', 'Baixar todos', async () => { bTodos.disabled = true; for (const c of faltam) { const b = grade2.querySelector(`[data-id="${c.id}"] .bt.pri`); if (b && !b.disabled) await baixarJogo(c, b, true); } bTodos.disabled = false; carregar(); });
    corpo.append(h('div', { style: { marginBottom: '10px' } }, bTodos));
    const grade2 = h('div', { class: 'jg-grade' });
    for (const c of faltam) {
      const b = bt('baixar', `Baixar (${tamanhoTxt(c.kb * 1024)})`, () => baixarJogo(c, b), 'pri');
      grade2.append(h('div', { class: 'jg-card', 'data-id': c.id }, capa(c, c.nome), h('b', { text: c.nome }), h('small', { text: 'No site: ' + c.id + '.html' }), h('div', { class: 'bts' }, b)));
    }
    corpo.append(grade2);
  }
  async function baixarJogo(c, b, varios) {
    if (!FS.raiz || FS.soLer) { aviso('Abra o pendrive primeiro.', 'erro'); return false; }
    b.disabled = true; const txt0 = b.innerHTML;
    try {
      const r = await fetch(SITE_JOGOS + c.id + '.html', { cache: 'no-store' });
      if (!r.ok) throw new Error('o site respondeu ' + r.status);
      const total = c.kb * 1024, partes = []; let n = 0;
      if (r.body && r.body.getReader) {
        const rd = r.body.getReader();
        for (;;) { const { done, value } = await rd.read(); if (done) break; partes.push(value); n += value.length; b.innerHTML = si('baixar') + `<span class="txt">${Math.min(99, Math.round(n / total * 100))}%</span>`; }
      } else partes.push(new Uint8Array(await r.arrayBuffer()));
      const dir = await FS.raiz.getDirectoryHandle('Jogos', { create: true });
      await gravar(dir, c.id + '.html', new Blob(partes, { type: 'text/html' }));
      b.innerHTML = si('check') + '<span class="txt">Pronto!</span>';
      if (!varios) { aviso(`"${c.nome}" está no pendrive!`, 'ok'); setTimeout(carregar, 800); }
      emit('mudou');
      return true;
    } catch (e) {
      b.disabled = false; b.innerHTML = txt0;
      aviso(e instanceof TypeError ? 'Sem internet agora (ou o site não respondeu). Tente de novo mais tarde.' : `Não consegui baixar "${c.nome}": ${msgErro(e)}`, 'erro', 6000);
      return false;
    }
  }
  const mudou = () => { if (JANS.has(j)) carregar(); };
  BUS.addEventListener('raiz', mudou);
  j.o.aoFechar = () => BUS.removeEventListener('raiz', mudou);
  carregar();
  return j;
}

// ====================== CONFIGURAÇÕES ======================
function abrirConfig() {
  const ja = janelaDoApp('config'); if (ja) { ja.focar(); return ja; }
  const j = new Janela({ app: 'config', titulo: 'Configurações', icone: 'config', w: 680, h: 600, minW: 320 });
  const corpo = h('div', { class: 'cfg' });
  j.corpo.append(corpo);
  function montar() {
    corpo.innerHTML = '';
    // papel de parede
    const fundos = h('div', { class: 'fundos' });
    for (const k of Object.keys(FUNDOS)) {
      const cv = h('canvas', { width: 192, height: 108 });
      FUNDOS[k].f(cv.getContext('2d'), 192, 108, sorte(7));
      fundos.append(h('button', { type: 'button', class: CFG.fundo === k ? 'on' : '', onclick: () => { CFG.fundo = k; salvarCfg(); desenharFundo(); montar(); } }, cv, FUNDOS[k].nome));
    }
    fundos.append(h('button', { type: 'button', class: CFG.fundo === 'foto' ? 'on' : '', onclick: async () => {
      const r = await seletor({ modo: 'abrir', exts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'] });
      if (r) { await usarFotoDeFundo(await lerArquivo(r.h)); montar(); }
    } }, h('div', { style: { aspectRatio: '16/9', display: 'grid', placeItems: 'center', background: '#1c2540' }, html: ic('imagem').replace('class="ic ', 'style="width:44px;height:44px" class="ic ') }), 'Foto do pendrive'));
    corpo.append(h('section', null, h('h3', { text: 'Papel de parede' }), fundos));
    corpo.append(secaoLuz(montar));
    // batata
    const cb = h('input', { type: 'checkbox' }); cb.checked = !!CFG.batata; cb.onchange = () => mudarBatata(cb.checked);
    corpo.append(h('section', null, h('h3', { text: 'Modo batata (computador fraco)' }),
      h('label', { class: 'linha' }, cb, h('span', { text: 'Ligar o modo batata' })),
      h('p', { text: 'Desliga sombras, animações, transparências, miniaturas de fotos e o desenho que pula na música. O RD Gamer fica bem mais leve.' })));
    // nome
    const nome = h('input', { class: 'campo', type: 'text', maxlength: 30, style: { maxWidth: '280px' } }); nome.value = CFG.nome || '';
    nome.onchange = () => { CFG.nome = nome.value.trim() || 'Ryan'; salvarCfg(); aviso(`Olá, ${CFG.nome}!`, 'ok'); };
    corpo.append(h('section', null, h('h3', { text: 'Seu nome' }), nome));
    // controle
    const vel = h('input', { type: 'range', min: 0.4, max: 2.2, step: 0.1, value: CFG.vel || 1, style: { width: '200px' } });
    vel.oninput = () => { CFG.vel = +vel.value; salvarCfg(); };
    const ab = h('input', { type: 'checkbox' }); ab.checked = !!CFG.trocarAB; ab.onchange = () => { CFG.trocarAB = ab.checked; salvarCfg(); };
    corpo.append(h('section', null, h('h3', { text: 'Controle de videogame' }),
      h('p', { text: PAD.nome ? 'Conectado: ' + PAD.nome : 'Nenhum controle conectado agora. Ligue o controle e aperte qualquer botão.' }),
      h('label', { class: 'linha' }, h('span', { text: 'Velocidade da setinha' }), vel),
      h('label', { class: 'linha' }, ab, h('span', { text: 'Trocar os botões A e B' })),
      h('div', { class: 'linha' }, bt('controle', 'Ensinar os botões do meu controle', () => ensinarBotoes()), CFG.mapa ? bt('apagar', 'Voltar ao normal', () => { CFG.mapa = null; salvarCfg(); montar(); aviso('Botões do controle voltaram ao normal.', 'ok'); }) : null)));
    // pendrive
    corpo.append(h('section', null, h('h3', { text: 'Pendrive' }),
      h('p', { text: FS.raiz ? `Aberto agora: ${FS.raiz.name}${FS.soLer ? ' (só olhar)' : ''}` : FS.salvo ? `Lembrado: ${FS.salvo.name} (precisa de um clique para continuar)` : 'Nenhum pendrive aberto.' }),
      h('div', { class: 'linha' }, FS.api ? bt('pendrive', 'Escolher o pendrive', escolherPendrive) : bt('olho', 'Escolher a pasta (só olhar)', abrirSoLeitura), FS.salvo ? bt('apagar', 'Esquecer o pendrive', () => esquecerPendrive().then(montar)) : null)));
    corpo.append(h('p', { style: { fontSize: '12px' }, text: `RD Gamer ${VERSAO} · feito para o Chrome e o Edge · funciona sem internet` }));
  }
  const re = () => { if (JANS.has(j)) montar(); };
  BUS.addEventListener('raiz', re); BUS.addEventListener('fundo', re); BUS.addEventListener('batata', re); BUS.addEventListener('pad', re);
  j.o.aoFechar = () => { for (const n of ['raiz', 'fundo', 'batata', 'pad']) BUS.removeEventListener(n, re); };
  montar();
  return j;
}

// ====================== AJUDA ======================
function abrirAjuda() {
  const ja = janelaDoApp('ajuda'); if (ja) { ja.focar(); return ja; }
  const j = new Janela({ app: 'ajuda', titulo: 'Ajuda do RD Gamer', icone: 'ajuda', w: 720, h: 600, minW: 320 });
  const sim = (ok, t) => `<span class="${ok ? 'ok' : 'nao'}">${ok ? 'SIM' : 'NÃO'}</span> ${t}`;
  const temIdb = typeof indexedDB !== 'undefined';
  const nav = /Edg\//.test(navigator.userAgent) ? 'Edge' : /Firefox\//.test(navigator.userAgent) ? 'Firefox' : /Chrome\//.test(navigator.userAgent) ? 'Chrome (ou Chromium)' : 'outro navegador';
  const caixa = h('div', { class: 'ajuda' });
  caixa.innerHTML = `
<h2>Bem-vindo ao RD Gamer!</h2>
<p>O RD Gamer é um "computador dentro do navegador". Ele mexe nos arquivos <b>de verdade</b> do seu pendrive: copia, cola, cria pastas, salva desenhos, textos e sites.</p>
${FS.api ? '' : '<div class="caixa-aviso"><b>Atenção:</b> este navegador não deixa o RD Gamer mexer nos arquivos. Abra o RyanOS.html no <b>Google Chrome</b> ou no <b>Microsoft Edge</b>. Aqui você só consegue olhar os arquivos e salvar baixando.</div>'}
<h2>O seu navegador</h2>
<table>
<tr><td>Navegador</td><td><b>${esc(nav)}</b></td></tr>
<tr><td>Mexer nos arquivos do pendrive</td><td>${sim(FS.api, FS.api ? '' : '(use Chrome ou Edge)')}</td></tr>
<tr><td>Lembrar o pendrive</td><td>${sim(FS.api && temIdb, '')}</td></tr>
<tr><td>Controle de videogame</td><td>${sim(!!navigator.getGamepads, '')}</td></tr>
<tr><td>Tela cheia</td><td>${sim(!!document.documentElement.requestFullscreen, '')}</td></tr>
</table>
<h2>Primeiros passos</h2>
<p>1. Clique duas vezes em <b>Meu Pendrive</b>.<br>2. Clique em <b>Abrir meu pendrive</b> e escolha o pendrive (por exemplo, <b>E:</b>).<br>3. Clique em <b>Editar arquivos</b> ou <b>Permitir</b>. Pronto!<br>Na próxima vez, o RD Gamer lembra do pendrive: é só clicar em <b>Continuar</b>.</p>
<p>Se o navegador disser que a pasta tem "arquivos do sistema", escolha a pasta <b>RyanOS</b> de dentro do pendrive.</p>
<h2>Janelas</h2>
<p>Arraste a barra de cima para mover. Arraste as bordas para mudar o tamanho. Os botões no canto: <b>—</b> esconde, <b>□</b> aumenta, <b>X</b> fecha. Clique duas vezes na barra de cima para aumentar.</p>
<h2>Atalhos do teclado</h2>
<table>
<tr><td><kbd>Ctrl</kbd> + <kbd>S</kbd></td><td>Salvar</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>C</kbd> / <kbd>X</kbd> / <kbd>V</kbd></td><td>Copiar / recortar / colar arquivos</td></tr>
<tr><td><kbd>Delete</kbd></td><td>Apagar o que está selecionado</td></tr>
<tr><td><kbd>F2</kbd></td><td>Renomear</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>Enter</kbd></td><td>Rodar o código no Criador de HTML</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>Z</kbd></td><td>Desfazer no Desenho</td></tr>
<tr><td><kbd>F11</kbd></td><td>Tela cheia do navegador</td></tr>
</table>
<h2>Controle de videogame</h2>
<table>
<tr><td>Analógico esquerdo ou setas</td><td>Mexe a setinha</td></tr>
<tr><td><b>A</b> (ou RT)</td><td>Clicar (segure para arrastar)</td></tr>
<tr><td><b>X</b></td><td>Clique duplo (abrir)</td></tr>
<tr><td><b>B</b></td><td>Voltar / fechar menus</td></tr>
<tr><td><b>LT</b></td><td>Botão direito (menu)</td></tr>
<tr><td><b>Y</b></td><td>Teclado na tela</td></tr>
<tr><td><b>START</b></td><td>Menu Iniciar</td></tr>
<tr><td><b>SELECT</b></td><td>Mostrar a área de trabalho</td></tr>
<tr><td><b>LB</b> / <b>RB</b></td><td>Trocar de janela</td></tr>
<tr><td>Analógico direito</td><td>Rolar a página</td></tr>
<tr><td>Segurar <b>SELECT + START</b></td><td>Sair do jogo e voltar ao RD Gamer</td></tr>
</table>
<p>Se os botões estiverem trocados, vá em <b>Configurações</b> e clique em <b>Ensinar os botões do meu controle</b>.</p>
<p><b>Importante:</b> para abrir o pendrive pela primeira vez, o navegador exige um clique de mouse ou a tecla Enter (o controle não vale nessa parte).</p>
<h2>Jogos</h2>
<p>Crie uma pasta <b>Jogos</b> no pendrive e coloque os jogos (.html) dentro. O programa <b>Meus Jogos</b> acha todos eles. Com internet, ele também baixa os jogos do site do Ryan direto para o pendrive.</p>
<h2>Modo batata</h2>
<p>Computador lento? Clique na batata da barra de baixo. O RD Gamer desliga os efeitos pesados e fica rapidinho.</p>
<h2>Cuidado</h2>
<p>Apagar no RD Gamer é <b>de verdade</b>: não tem lixeira. Antes de tirar o pendrive, salve tudo e feche o navegador.</p>`;
  j.corpo.append(caixa);
  return j;
}
