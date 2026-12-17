/* =====================================================================
   RYAN OS — PROCURAR (caixinha no menu Iniciar): acha programas e
   arquivos/pastas do pendrive pelo nome, sem ligar para acentos.
   ===================================================================== */
const BUSCA = { indice: null, fazendo: null };
// palavras extras para achar programas (ex.: "fundo" acha Configurações)
const PALAVRAS = {
  pendrive: 'arquivos pastas explorador documentos',
  jogos: 'games jogar',
  html: 'site pagina codigo programar',
  notas: 'texto escrever txt',
  desenho: 'pintar pincel imagem',
  calc: 'conta matematica numeros',
  musica: 'tocar som mp3 audio',
  lixeira: 'apagados lixo recuperar',
  memoria: 'espaco tamanho cheio livre',
  config: 'papel de parede fundo nome tema cores controle opcoes ajustes',
  navegador: 'internet google youtube site pesquisar navegar',
  central: 'jogos jogar games central favoritos capa',
  escudo: 'antivirus virus proteger seguranca quarentena',
  ajuda: 'duvida como usar'
};
const semAcento = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
BUS.addEventListener('mudou', () => { BUSCA.indice = null; });
BUS.addEventListener('raiz', () => { BUSCA.indice = null; });

// lista de tudo o que tem no pendrive (até 6000 itens, 8 pastas de fundo)
function indicePendrive() {
  if (!FS.raiz) return Promise.resolve([]);
  if (BUSCA.indice) return Promise.resolve(BUSCA.indice);
  if (BUSCA.fazendo) return BUSCA.fazendo;
  const res = [];
  const anda = async (d, pilha, prof) => {
    let it; try { it = await listar(d); } catch (e) { return; }
    for (const e of it) {
      if (res.length >= 6000) return;
      if (PULAR.test(e.nome) || e.nome.startsWith('.')) continue;
      res.push({ nome: e.nome, n: semAcento(e.nome), h: e.h, pasta: e.pasta, pilha });
      if (e.pasta && prof < 8 && !(pilha.length === 1 && e.nome === 'RyanOS')) await anda(e.h, [...pilha, e.h], prof + 1);
    }
  };
  BUSCA.fazendo = anda(FS.raiz, [FS.raiz], 0).then(() => { BUSCA.indice = res; return res; }).finally(() => { BUSCA.fazendo = null; });
  return BUSCA.fazendo;
}
function combina(texto, palavras) { return palavras.every(p => texto.includes(p)); }
function pontos(n, q) { return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(' ' + q) ? 2 : 3; }

function montarBusca(m, grade) {
  const caixa = h('input', { class: 'campo menu-busca', type: 'text', placeholder: 'Procurar programas e arquivos...', 'aria-label': 'Procurar', autocomplete: 'off', spellcheck: 'false' });
  const limpar = h('button', { class: 'menu-busca-x', type: 'button', title: 'Limpar', 'aria-label': 'Limpar a busca', html: si('fechar'), hidden: true });
  const res = h('div', { class: 'menu-res', hidden: true, role: 'list' });
  m.insertBefore(h('div', { class: 'menu-busca-caixa', html: si('lupa') }, caixa, limpar), grade);
  m.insertBefore(res, grade);
  let ger = 0, tm = null;
  const linha = (icone, nome, sub, f, menu) => {
    const b = h('button', { class: 'menu-r', type: 'button', role: 'listitem', html: icone + `<div><b>${esc(nome)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>` });
    b.onclick = () => { fecharMenu(); f(); };
    if (menu) b.oncontextmenu = e => { e.preventDefault(); menuCtx(e.clientX, e.clientY, menu); };
    return b;
  };
  async function buscar() {
    const g = ++ger, q = semAcento(caixa.value.trim());
    limpar.hidden = !caixa.value;
    if (!q) { res.hidden = true; grade.hidden = false; res.innerHTML = ''; return; }
    grade.hidden = true; res.hidden = false;
    const ps = q.split(/\s+/);
    const apps = Object.keys(APPS).filter(id => !APPS[id].escondido && combina(semAcento(APPS[id].nome + ' ' + (PALAVRAS[id] || '') + ' ' + id), ps))
      .sort((a, b) => pontos(semAcento(APPS[a].nome), q) - pontos(semAcento(APPS[b].nome), q));
    const desenha = (arqs, carregando) => {
      res.innerHTML = '';
      if (apps.length) {
        res.append(h('div', { class: 'menu-res-t', text: 'Programas' }));
        for (const id of apps) res.append(linha(ic(APPS[id].icone), APPS[id].nome, '', () => abrirApp(id)));
      }
      if (FS.raiz) {
        res.append(h('div', { class: 'menu-res-t', text: 'No pendrive' + (arqs && arqs.length >= 40 ? ' (os 40 primeiros)' : '') }));
        if (carregando) res.append(h('div', { class: 'menu-res-nada', text: 'Procurando no pendrive...' }));
        else if (!arqs.length) res.append(h('div', { class: 'menu-res-nada', text: `Nenhum arquivo com "${caixa.value.trim()}".` }));
        else for (const x of arqs) {
          const caminho = x.pilha.slice(1).map(d => d.name);
          const onde = 'Pendrive' + (caminho.length ? ' › ' + caminho.join(' › ') : '');
          const abrir = () => x.pasta ? abrirApp('pendrive', { pilha: [...x.pilha, x.h] }) : abrirArquivo(x.h);
          const mostrar = () => abrirApp('pendrive', { pilha: x.pilha });
          res.append(linha(icArquivo(x.nome, x.pasta), x.nome, onde, abrir, [
            { t: x.pasta ? 'Abrir pasta' : 'Abrir', ic: 'abrir', f: () => { fecharMenu(); abrir(); } },
            { t: 'Mostrar na pasta', ic: 'pendrive', f: () => { fecharMenu(); mostrar(); } }
          ]));
        }
      } else if (!apps.length) res.append(h('div', { class: 'menu-res-nada', text: 'Nada encontrado. Abra o seu pendrive para procurar nos arquivos também.' }));
      else res.append(h('div', { class: 'menu-res-nada', text: 'Abra o seu pendrive para procurar nos arquivos também.' }));
    };
    if (!FS.raiz) { desenha([], false); return; }
    if (!BUSCA.indice) desenha([], true);
    const idx = await indicePendrive();
    if (g !== ger) return;
    const arqs = idx.filter(x => combina(x.n, ps)).sort((a, b) => pontos(a.n, q) - pontos(b.n, q) || (b.pasta - a.pasta) || a.n.length - b.n.length).slice(0, 40);
    desenha(arqs, false);
  }
  caixa.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(buscar, CFG.batata ? 250 : 120); });
  caixa.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tm); buscar().then(() => { const b = $('.menu-r', res); if (b) b.click(); }); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); const b = res.hidden ? $('.menu-app', grade) : $('.menu-r', res); if (b) b.focus(); }
    else if (e.key === 'Escape' && caixa.value) { e.preventDefault(); e.stopPropagation(); caixa.value = ''; buscar(); }
  });
  limpar.onclick = () => { caixa.value = ''; buscar(); caixa.focus(); };
  indicePendrive(); // já vai preparando a lista enquanto o menu está aberto
  return caixa;
}
// com o menu aberto, é só começar a digitar que vai para a caixinha
document.addEventListener('keydown', e => {
  const m = $('#menu'); if (!m || m.hidden) return;
  const c = $('.menu-busca', m); if (!c || document.activeElement === c) return;
  if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey && e.key !== ' ') c.focus();
}, true);
