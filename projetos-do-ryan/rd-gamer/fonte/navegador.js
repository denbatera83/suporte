/* =====================================================================
   RYAN OS — RYAN NAVEGADOR. Página inicial com "Ryan Navegador" no meio
   e uma caixa para pesquisar qualquer coisa (Google com Busca Segura) ou
   escrever "youtube". A Netflix não abre aqui.
   No programa (RyanOS.exe) os sites abrem dentro do RD Gamer e o login fica
   no pendrive. No RyanOS.html a pesquisa abre aqui e o YouTube numa aba nova.
   ===================================================================== */
const NAV_PROG = !!window.ryanNativo;
const ehNetflix = u => /netflix|nflx/i.test(u);
function destinoNav(txt) {
  const t = String(txt || '').trim(); if (!t) return null;
  const n = semAcento(t);
  if (ehNetflix(n)) return { netflix: true };
  if (/^(youtube|you tube|yt)$/.test(n)) return { url: 'https://www.youtube.com/' };
  if (/^(youtube kids|youtubekids)$/.test(n)) return { url: 'https://www.youtubekids.com/' };
  if (/^you\s*tube\s+/.test(n)) return { url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(t.replace(/^you\s*tube\s+/i, '')) };
  if (/^google$/.test(n)) return { url: 'https://www.google.com/?safe=active' };
  let url = null;
  if (/^https?:\/\/\S+$/i.test(t)) url = t;
  else if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(t)) url = 'https://' + t;
  if (url) return ehNetflix(url) ? { netflix: true } : { url };
  return { url: 'https://www.google.com/search?safe=active&q=' + encodeURIComponent(t), busca: t };
}
function abrirNavegador(arg) {
  const ja = janelaDoApp('navegador'); if (ja && !(arg && arg.nova)) { ja.focar(); if (arg && arg.ir) ja.__ir(arg.ir); return ja; }
  const j = new Janela({ app: 'navegador', titulo: 'Ryan Navegador', icone: 'navegador', w: 1060, h: 680, minW: 360 });
  const st = { wv: null, ifr: null, naCasa: true, url: '' };
  const end = h('input', { class: 'campo nav-end', type: 'text', placeholder: 'Pesquise ou escreva youtube', 'aria-label': 'Pesquisar ou endereço', autocomplete: 'off', spellcheck: 'false' });
  const bVoltar = bt('voltar', '', () => voltar(), '', 'Voltar'), bAvancar = bt('voltar', '', () => avancar(), 'nav-avancar', 'Avançar');
  const bRecarregar = bt('atualizar', '', () => recarregar(), '', 'Recarregar'), bCasa = h('button', { class: 'bt', type: 'button', title: 'Página inicial', 'aria-label': 'Página inicial', html: ic('navegador') });
  bCasa.onclick = () => casa();
  const bEstrela = bt('', '⭐ Pôr na área de trabalho', () => porNaMesa(), 'nav-estrela', 'Criar um ícone deste site na área de trabalho');
  const area = h('div', { class: 'nav-area' });
  const busca = h('input', { class: 'campo nav-busca', type: 'text', placeholder: 'Pesquise qualquer coisa...', 'aria-label': 'Pesquisar', autocomplete: 'off', spellcheck: 'false' });
  const atalho = (txt, icone, alvo) => { const b = h('button', { class: 'nav-atalho', type: 'button', html: icone + `<span>${esc(txt)}</span>` }); b.onclick = () => ir(alvo); return b; };
  const pagCasa = h('div', { class: 'nav-casa' },
    h('div', { class: 'nav-logo', html: `${ic('navegador')}<div><b>Ryan</b> <span>Navegador</span></div>` }),
    h('div', { class: 'nav-busca-caixa', html: si('lupa') }, busca, bt('lupa', 'Pesquisar', () => ir(busca.value), 'pri')),
    h('div', { class: 'nav-atalhos' },
      atalho('YouTube', '<svg viewBox="0 0 48 48" class="ic"><rect x="4" y="10" width="40" height="28" rx="9" fill="#ff3b3b"/><path d="M20 17l12 7-12 7z" fill="#fff"/></svg>', 'youtube'),
      atalho('YouTube Kids', '<svg viewBox="0 0 48 48" class="ic"><rect x="4" y="10" width="40" height="28" rx="9" fill="#ff8a3d"/><path d="M20 17l12 7-12 7z" fill="#fff"/><circle cx="38" cy="12" r="6" fill="#ffd23d"/></svg>', 'youtube kids'),
      atalho('Pesquisar', '<svg viewBox="0 0 48 48" class="ic"><circle cx="24" cy="24" r="20" fill="#4d8dff"/><circle cx="21" cy="21" r="8" stroke="#fff" stroke-width="4" fill="none"/><path d="M27 27l8 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>', null)),
    h('p', { class: 'nav-nota', text: NAV_PROG ? 'Busca Segura e YouTube com Modo Restrito ligados. O que você baixar vai para a pasta Downloads do pendrive.' : 'Busca Segura ligada. No RyanOS.html o YouTube abre numa aba nova e o que você baixar vai para o computador; no programa RyanOS.exe tudo abre aqui dentro e os downloads vão para o pendrive.' }));
  const aviso2 = h('div', { class: 'nav-msg', hidden: true });
  area.append(pagCasa, aviso2);
  j.corpo.append(h('div', { class: 'ferr nav-barra' }, bVoltar, bAvancar, bRecarregar, bCasa, end, bt('lupa', 'Ir', () => ir(end.value), 'pri'), bEstrela), area);
  busca.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ir(busca.value); } });
  end.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ir(end.value); } });
  end.addEventListener('focus', () => end.select());

  function mostrar(qual) { // 'casa' | 'pagina' | 'msg'
    st.naCasa = qual === 'casa';
    pagCasa.hidden = qual !== 'casa'; aviso2.hidden = qual !== 'msg';
    if (st.wv) st.wv.classList.toggle('escondido', qual !== 'pagina');
    if (st.ifr) st.ifr.hidden = qual !== 'pagina';
    botoes();
  }
  function botoes() {
    const w = st.wv && !st.naCasa && aviso2.hidden;
    let pode = false, frente = false;
    try { pode = w && st.wv.canGoBack(); frente = st.wv && st.wv.canGoForward(); } catch (e) {}
    bVoltar.disabled = st.naCasa && !frente && !st.url; bAvancar.disabled = !frente && !(st.naCasa && st.url);
  }
  function mensagem(html) { aviso2.innerHTML = html; mostrar('msg'); }
  function casa() { mostrar('casa'); end.value = ''; j.titulo('Ryan Navegador'); setTimeout(() => busca.focus(), 30); }
  function ir(txt) {
    if (txt === null) { busca.focus(); return; }
    const d = destinoNav(txt); if (!d) { busca.focus(); return; }
    busca.value = '';
    if (d.netflix) {
      end.value = String(txt).trim();
      mensagem(`${ic('navegador')}<b>A Netflix não abre no Ryan Navegador.</b><span>Peça para o pai abrir a Netflix no Chrome, no Edge ou no aplicativo da Netflix.</span>`);
      return;
    }
    abrirUrl(d.url, d);
  }
  function abrirUrl(url, d = {}) {
    st.url = url; end.value = d.busca || url;
    if (NAV_PROG) {
      if (!st.wv) {
        st.wv = document.createElement('webview');
        st.wv.setAttribute('partition', 'persist:navegador');
        st.wv.setAttribute('allowpopups', '');
        st.wv.className = 'nav-web';
        st.wv.src = url;
        area.append(st.wv);
        const atualiza = () => { try { const u = st.wv.getURL(); if (u && document.activeElement !== end) end.value = u; } catch (e) {} botoes(); };
        st.wv.addEventListener('did-navigate', atualiza);
        st.wv.addEventListener('did-navigate-in-page', atualiza);
        st.wv.addEventListener('page-title-updated', e => j.titulo((e.title || 'Ryan Navegador') + ' — Ryan Navegador'));
        st.wv.addEventListener('will-navigate', e => { if (ehNetflix(e.url)) { try { st.wv.stop(); } catch (er) {} ir('netflix'); } });
        st.wv.addEventListener('did-fail-load', e => { if (e.isMainFrame && e.errorCode !== -3 && !ehNetflix(e.validatedURL || '')) mensagem(`${ic('navegador')}<b>Não deu para abrir essa página.</b><span>Veja se o computador está ligado na internet e tente de novo.</span>`); });
      } else st.wv.loadURL(url).catch(() => {});
      mostrar('pagina');
      return;
    }
    // RyanOS.html: só a pesquisa do Google aceita abrir dentro de outra página
    if (/^https:\/\/www\.google\.com\/search\?/.test(url)) {
      if (!st.ifr) { st.ifr = h('iframe', { class: 'nav-web', title: 'Página', referrerpolicy: 'no-referrer' }); area.append(st.ifr); }
      st.ifr.src = url.replace('/search?', '/search?igu=1&');
      j.titulo((d.busca || 'Pesquisa') + ' — Ryan Navegador');
      mostrar('pagina');
      return;
    }
    const w = window.open(url, '_blank', 'noopener');
    mensagem(`${ic('navegador')}<b>${w === null ? 'O navegador não deixou abrir a aba.' : 'Abriu numa aba nova do navegador!'}</b><span>Este site não deixa abrir dentro do RD Gamer no RyanOS.html. No programa RyanOS.exe ele abre aqui dentro.</span>`);
    const b = bt('novaAba', 'Abrir de novo', () => window.open(url, '_blank', 'noopener'), 'pri'); aviso2.append(b);
  }
  async function porNaMesa() {
    if (st.naCasa || !st.url || !aviso2.hidden) { aviso('Abra um site primeiro, depois aperte a estrela.', 'info'); return; }
    let url = st.url, titulo = '';
    if (st.wv) { try { url = st.wv.getURL() || url; titulo = st.wv.getTitle() || ''; } catch (e) {} }
    if (ehNetflix(url)) { aviso('A Netflix continua bloqueada no Ryan Navegador.', 'erro'); return; }
    if (!FS.raiz || FS.soLer) { aviso('Abra o seu pendrive primeiro (Meu Pendrive): o atalho fica guardado nele.', 'info'); return; }
    if (!titulo || /^https?:/.test(titulo)) { try { titulo = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { titulo = 'Site'; } }
    const n = await perguntarNome('Nome do ícone na área de trabalho', titulo.replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 50), false); if (!n) return;
    try {
      const d = await pastaMesa(), nome = await nomeLivre(d, n.replace(/[\\/:*?"<>|]/g, ' ').trim() + '.url', false);
      await gravar(d, nome, `[InternetShortcut]\r\nURL=${url}\r\n`);
      emit('mudou', null); aviso(`⭐ "${n}" está na área de trabalho! Dois cliques nele abrem o site.`, 'ok', 5000);
    } catch (e) { aviso(msgErro(e), 'erro'); }
  }
  function voltar() {
    if (!aviso2.hidden) { if (st.wv && st.url) mostrar('pagina'); else casa(); return; }
    if (st.naCasa) return;
    try { if (st.wv && st.wv.canGoBack()) { st.wv.goBack(); return; } } catch (e) {}
    casa();
  }
  function avancar() {
    if (st.naCasa && st.url && (st.wv || st.ifr)) { mostrar('pagina'); return; }
    try { if (st.wv && st.wv.canGoForward()) st.wv.goForward(); } catch (e) {}
  }
  function recarregar() { if (st.naCasa) return; try { if (st.wv) st.wv.reload(); else if (st.ifr) st.ifr.src = st.ifr.src; } catch (e) {} }
  j.o.teclas = (e, emCampo) => {
    if (e.altKey && e.key === 'ArrowLeft') { voltar(); return true; }
    if (e.altKey && e.key === 'ArrowRight') { avancar(); return true; }
    if (e.key === 'F5' || (e.ctrlKey && e.key.toLowerCase() === 'r')) { recarregar(); return true; }
    if (e.ctrlKey && e.key.toLowerCase() === 'l') { end.focus(); return true; }
  };
  j.__ir = ir;
  if (arg && arg.ir) ir(arg.ir); else casa();
  return j;
}
