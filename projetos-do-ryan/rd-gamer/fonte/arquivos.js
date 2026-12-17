/* =====================================================================
   RYAN OS — arquivos de verdade (File System Access API do Chrome/Edge),
   explorador "Meu Pendrive", janela de salvar/abrir e visualizadores
   ===================================================================== */
const FS = { api: typeof window.showDirectoryPicker === 'function', raiz: null, salvo: null, soLer: false };
const PULAR = /^(\$recycle\.bin|system volume information|recycler|lost\+found|node_modules|\.git|\.trash.*|\.spotlight.*|\.fseventsd)$/i;

async function escolherPendrive() {
  if (!FS.api) { avisoNavegador(); return false; }
  try {
    const d = await window.showDirectoryPicker({ id: 'rdgamer', mode: 'readwrite' });
    await usarRaiz(d);
    return true;
  } catch (e) {
    if (e.name === 'AbortError') aviso('Nenhuma pasta escolhida. Dica: se o navegador não deixar escolher o pendrive inteiro, escolha a pasta RyanOS que fica dentro dele.', 'info', 8000);
    else if (e.name === 'SecurityError' && PAD.usando) aviso('O navegador só deixa abrir o pendrive com um clique de verdade. Use o mouse (ou a tecla Enter) nesta parte.', 'erro', 8000);
    else aviso(msgErro(e), 'erro', 7000);
    return false;
  }
}
async function usarRaiz(d) {
  FS.raiz = d; FS.salvo = d; FS.soLer = false;
  await idbSet('raiz', d);
  emit('raiz'); atualizarDrive();
  aviso(`Pendrive aberto: ${d.name}`, 'ok');
}
async function lembrarPendrive() {
  if (!FS.api) return 'sem-api';
  const d = await idbGet('raiz');
  if (!d || typeof d.queryPermission !== 'function') return 'nada';
  FS.salvo = d;
  let p = 'prompt';
  try { p = await d.queryPermission({ mode: 'readwrite' }); } catch (e) {}
  if (p === 'granted') { FS.raiz = d; emit('raiz'); atualizarDrive(); return 'ok'; }
  atualizarDrive();
  return 'pedir';
}
async function continuarPendrive() {
  const d = FS.salvo; if (!d) return escolherPendrive();
  try { if ((await d.requestPermission({ mode: 'readwrite' })) === 'granted') { await usarRaiz(d); return true; } } catch (e) {
    if (e.name === 'SecurityError' && PAD.usando) { aviso('Para dar a permissão, use o mouse ou a tecla Enter (o navegador não aceita o controle nesta parte).', 'erro', 8000); return false; }
  }
  aviso('Sem permissão. Escolha o pendrive de novo.', 'erro');
  return escolherPendrive();
}
async function esquecerPendrive() { FS.raiz = null; FS.salvo = null; FS.soLer = false; await idbSet('raiz', undefined); emit('raiz'); atualizarDrive(); aviso('O RD Gamer esqueceu o pendrive.', 'ok'); }
// Firefox e outros: só dá para OLHAR os arquivos (escolhendo a pasta)
function abrirSoLeitura() {
  const inp = h('input', { type: 'file', multiple: true });
  inp.webkitdirectory = true;
  inp.onchange = () => {
    const fs = [...inp.files]; if (!fs.length) return;
    const raiz = { kind: 'directory', name: (fs[0].webkitRelativePath || '').split('/')[0] || 'Pasta', filhos: new Map(), virtual: true };
    for (const f of fs) {
      const partes = (f.webkitRelativePath || f.name).split('/').slice(1); if (!partes.length) partes.push(f.name);
      let d = raiz;
      for (let i = 0; i < partes.length - 1; i++) { let n = d.filhos.get(partes[i]); if (!n) { n = { kind: 'directory', name: partes[i], filhos: new Map(), virtual: true }; d.filhos.set(partes[i], n); } d = n; }
      const nome = partes[partes.length - 1]; d.filhos.set(nome, { kind: 'file', name: nome, file: f, virtual: true });
    }
    FS.raiz = raiz; FS.soLer = true; emit('raiz'); atualizarDrive();
    aviso('Pasta aberta só para olhar. Para mudar arquivos, use o Chrome ou o Edge.', 'info', 6000);
  };
  inp.click();
}
function atualizarDrive() {
  const b = $('#b-drive'); if (!b) return;
  b.innerHTML = si('pendrive'); b.classList.toggle('on', !!FS.raiz);
  b.title = FS.raiz ? `Pendrive aberto: ${FS.raiz.name}${FS.soLer ? ' (só olhar)' : ''}` : (FS.salvo ? 'Clique para continuar com o seu pendrive' : 'Clique para abrir o seu pendrive');
  b.setAttribute('aria-label', b.title);
}
function avisoNavegador() {
  dialogo({ titulo: 'Use o Chrome ou o Edge', icone: 'ajuda', texto: 'Este navegador não deixa o RD Gamer mexer nos arquivos do pendrive (copiar, salvar, apagar). Abra o arquivo RyanOS.html no Google Chrome ou no Microsoft Edge. Aqui você ainda pode usar a calculadora, o desenho e os outros programas, e salvar baixando o arquivo.', botoes: [{ t: 'Só olhar os arquivos', v: 'olhar' }, { t: 'Entendi', v: true, pri: true }] })
    .then(v => { if (v === 'olhar') abrirSoLeitura(); });
}

// ---------- ajudantes de arquivos ----------
async function listar(d) {
  const r = [];
  if (d.virtual) { for (const [nome, x] of d.filhos) r.push({ nome, h: x, pasta: x.kind === 'directory' }); }
  else for await (const [nome, x] of d.entries()) r.push({ nome, h: x, pasta: x.kind === 'directory' });
  return r;
}
const ordenar = it => it.sort((a, b) => (b.pasta - a.pasta) || a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true, sensitivity: 'base' }));
const lerArquivo = x => x.virtual ? Promise.resolve(x.file) : x.getFile();
async function filho(d, nome) {
  if (d.virtual) return d.filhos.get(nome) || null;
  try { return await d.getFileHandle(nome); } catch (e) { try { return await d.getDirectoryHandle(nome); } catch (e2) { return null; } }
}
async function nomeLivre(d, nome, pasta) {
  if (!(await filho(d, nome))) return nome;
  const temExt = !pasta && nome.lastIndexOf('.') > 0;
  const base = temExt ? semExt(nome) : nome, e = temExt ? '.' + nome.slice(nome.lastIndexOf('.') + 1) : '';
  for (let i = 2; i < 500; i++) { const n = `${base} (${i})${e}`; if (!(await filho(d, n))) return n; }
  return `${base} ${Date.now()}${e}`;
}
async function gravarHandle(fh, dados) {
  const w = await fh.createWritable();
  try { await w.write(dados); await w.close(); } catch (e) { try { await w.abort(); } catch (e2) {} throw e; }
}
async function gravar(dir, nome, dados) { const fh = await dir.getFileHandle(nome, { create: true }); await gravarHandle(fh, dados); return fh; }
async function pastaDentro(src, dest) { // dest está dentro de src?
  if (src.kind !== 'directory' || src.virtual) return false;
  try { if (await src.isSameEntry(dest)) return true; return !!(await src.resolve(dest)); } catch (e) { return false; }
}
async function copiarItem(src, destDir, nome, prog) {
  if (src.kind === 'file') {
    const f = await lerArquivo(src);
    const fh = await destDir.getFileHandle(nome, { create: true });
    const w = await fh.createWritable();
    try { await w.write(f); await w.close(); } catch (e) { try { await w.abort(); } catch (e2) {} throw e; }
    if (prog) prog(f.size);
    return fh;
  }
  const nd = await destDir.getDirectoryHandle(nome, { create: true });
  for (const e of await listar(src)) await copiarItem(e.h, nd, e.nome, prog);
  return nd;
}
async function moverItem(src, pai, destDir, nome) {
  if (typeof src.move === 'function') { try { await src.move(destDir, nome); return src; } catch (e) {} }
  const novo = await copiarItem(src, destDir, nome);
  await pai.removeEntry(src.name, { recursive: true });
  return novo;
}
async function renomearItem(src, pai, novo) {
  if (src.name === novo) return src;
  if (src.name.toLowerCase() === novo.toLowerCase()) { // só mudou maiúscula/minúscula: passa por um nome provisório
    const tmp = await nomeLivre(pai, '~ryanos ' + novo, src.kind === 'directory');
    const x = await renomearItem(src, pai, tmp); return renomearItem(x, pai, novo);
  }
  if (await filho(pai, novo)) { const e = new Error('Já existe um item chamado "' + novo + '" aqui.'); e.name = 'Existe'; throw e; }
  if (typeof src.move === 'function') { try { await src.move(novo); return src; } catch (e) {} }
  const n = await copiarItem(src, pai, novo);
  await pai.removeEntry(src.name, { recursive: true });
  return n;
}
// copiar/mover vários itens para a pasta dest (usado pelo Colar e pelo arrastar)
async function colarItens(itens, modo, dest, aoFazer) {
  if (OCUPADO) { aviso('Espere: ainda estou terminando a outra cópia.', 'info'); return false; }
  OCUPADO = true;
  const av = aviso(modo === 'recortar' ? 'Movendo...' : 'Copiando...', 'info', 0);
  let feitos = 0, bytes = 0, erros = 0;
  try {
    for (const it of itens) {
      try {
        if (it.h.kind === 'directory' && await pastaDentro(it.h, dest)) { aviso(`Não dá para colocar a pasta "${it.nome}" dentro dela mesma.`, 'erro', 5000); erros++; continue; }
        if (modo === 'recortar' && it.pai && await it.pai.isSameEntry(dest)) { feitos++; continue; } // mesmo lugar: nada a fazer
        const nome = await nomeLivre(dest, it.nome, it.h.kind === 'directory');
        av.texto(`${modo === 'recortar' ? 'Movendo' : 'Copiando'} "${it.nome}"... (${feitos + 1} de ${itens.length})`);
        if (modo === 'recortar' && it.pai) await moverItem(it.h, it.pai, dest, nome);
        else await copiarItem(it.h, dest, nome, n => { bytes += n; av.texto(`${modo === 'recortar' ? 'Movendo' : 'Copiando'} "${it.nome}"... ${tamanhoTxt(bytes)}`); });
        feitos++; if (aoFazer) aoFazer(nome, it);
      } catch (e) { erros++; aviso(`"${it.nome}": ${msgErro(e)}`, 'erro', 7000); }
    }
  } finally { OCUPADO = false; av.fechar(); }
  if (feitos) aviso(`${feitos} ${feitos === 1 ? 'item' : 'itens'} ${modo === 'recortar' ? 'movido(s)' : 'colado(s)'}!`, 'ok', 2500);
  emit('mudou', null);
  return !erros;
}
async function procurar(d, teste, prof = 5, max = 400, caminho = [], res = []) {
  if (res.length >= max) return res;
  let it; try { it = await listar(d); } catch (e) { return res; }
  ordenar(it);
  for (const e of it) {
    if (res.length >= max) break;
    if (e.pasta) { if (prof > 0 && !PULAR.test(e.nome) && !e.nome.startsWith('.')) await procurar(e.h, teste, prof - 1, max, [...caminho, e.nome], res); }
    else if (teste(e.nome, caminho)) res.push({ h: e.h, nome: e.nome, caminho, pai: d });
  }
  return res;
}
function baixar(nome, dados) {
  const url = URL.createObjectURL(dados instanceof Blob ? dados : new Blob([dados]));
  const a = h('a', { href: url, download: nome }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  aviso(`"${nome}" foi baixado (procure na pasta Downloads).`, 'ok', 6000);
}
// área de transferência do RD Gamer (copiar / recortar / colar)
const AREA_TR = { modo: null, itens: [] };
let OCUPADO = false;

// ---------- janela de Salvar / Abrir ----------
async function seletor({ modo, titulo, nome = '', pasta, exts }) {
  if (modo === 'salvar' && (!FS.api || FS.soLer)) {
    const ok = await dialogo({ titulo: 'Salvar baixando', icone: 'ajuda', texto: 'Este navegador não deixa salvar direto no pendrive. Quer baixar o arquivo? Ele vai para a pasta Downloads. (No Chrome ou no Edge dá para salvar direto no pendrive.)', botoes: [{ t: 'Cancelar', v: false }, { t: 'Baixar', v: true, pri: true }], cancelar: false });
    return ok ? { baixar: true, nome } : null;
  }
  if (!FS.raiz) {
    const v = await dialogo({ titulo: 'Abra o seu pendrive primeiro', icone: 'pendrive', texto: FS.api ? 'Para ' + (modo === 'salvar' ? 'salvar' : 'abrir') + ' arquivos, o RD Gamer precisa da permissão para usar o seu pendrive.' : 'Escolha uma pasta para olhar os arquivos.', botoes: [{ t: 'Cancelar', v: false }, { t: FS.salvo ? `Continuar com ${FS.salvo.name}` : 'Abrir meu pendrive', v: true, pri: true }], cancelar: false });
    if (!v) return null;
    if (!FS.api) { abrirSoLeitura(); return null; }
    if (!(FS.salvo ? await continuarPendrive() : await escolherPendrive())) return null;
  }
  let pilha = [FS.raiz];
  if (pasta) { try { pilha.push(FS.soLer ? (FS.raiz.filhos.get(pasta) || null) : await FS.raiz.getDirectoryHandle(pasta, { create: modo === 'salvar' })); } catch (e) {} if (!pilha[1]) pilha = [FS.raiz]; }
  const extOk = n => !exts || !exts.length || exts.includes(ext(n));
  return new Promise(resolve => {
    const caminho = h('div', { class: 'caminho' });
    const lista = h('div', { class: 'lista rolar', style: { height: '260px', background: 'var(--fundo-lista)', borderRadius: '10px', padding: '4px', border: '1px solid var(--borda)' } });
    const inp = h('input', { class: 'campo', type: 'text', spellcheck: 'false', placeholder: 'Nome do arquivo' }); inp.value = nome;
    const conteudo = h('div', { style: { display: 'grid', gap: '8px' } },
      h('div', { class: 'linha', style: { display: 'flex', gap: '6px' } }, bt('subir', '', () => { if (pilha.length > 1) { pilha.pop(); mostrar(); } }, '', 'Subir uma pasta'), caminho, modo === 'salvar' ? bt('novaPasta', '', async () => {
        const n = await perguntarNome('Nome da nova pasta', 'Nova pasta', false); if (!n) return;
        try { const d = pilha[pilha.length - 1]; pilha.push(await d.getDirectoryHandle(await nomeLivre(d, n, true), { create: true })); mostrar(); } catch (e) { aviso(msgErro(e), 'erro'); }
      }, '', 'Nova pasta') : null),
      lista, inp);
    let sel = null;
    async function mostrar() {
      caminho.innerHTML = '';
      pilha.forEach((d, i) => { if (i) caminho.append(h('i', { text: '›' })); caminho.append(h('button', { type: 'button', text: d.name, onclick: () => { pilha = pilha.slice(0, i + 1); mostrar(); } })); });
      lista.innerHTML = '<div style="padding:10px;color:var(--sub)">Carregando...</div>';
      let it = [];
      try { it = ordenar(await listar(pilha[pilha.length - 1])); } catch (e) { lista.innerHTML = ''; lista.append(h('div', { style: { padding: '10px' }, text: msgErro(e) })); return; }
      lista.innerHTML = '';
      it = it.filter(e => !PULAR.test(e.nome) && (CFG.ocultos || !e.nome.startsWith('.')));
      for (const e of it) {
        const serve = e.pasta || extOk(e.nome);
        const b = h('button', { class: 'item', type: 'button', html: icArquivo(e.nome, e.pasta) + `<span class="nm">${esc(e.nome)}</span>`, style: serve ? null : { opacity: '.4' } });
        if (e.pasta) { b.onclick = () => { pilha.push(e.h); mostrar(); }; }
        else if (serve) {
          b.onclick = () => { $$('.item.sel', lista).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = e; inp.value = e.nome; };
          b.ondblclick = () => { sel = e; inp.value = e.nome; feito(); };
        }
        lista.append(b);
      }
      if (!it.length) lista.append(h('div', { style: { padding: '10px', color: 'var(--sub)' }, text: 'Pasta vazia.' }));
    }
    async function feito() {
      const dir = pilha[pilha.length - 1];
      let n = inp.value.trim().replace(/[. ]+$/, '');
      if (!n) { aviso('Escreva o nome do arquivo.', 'erro'); return; }
      if (NOME_RUIM.test(n)) { aviso('O nome não pode ter estes sinais:  \\ / : * ? " < > |', 'erro', 6000); return; }
      if (modo === 'salvar') {
        if (exts && exts.length && !exts.includes(ext(n))) n += '.' + exts[0];
        const ja = await filho(dir, n);
        if (ja && ja.kind === 'directory') { aviso('Já existe uma pasta com esse nome.', 'erro'); return; }
        if (ja && !(await confirmar('Trocar o arquivo?', `Já existe "${n}" nesta pasta. Quer gravar por cima dele?`, 'Gravar por cima'))) return;
        fim({ dir, nome: n });
      } else {
        const x = sel && sel.nome === n ? sel.h : await filho(dir, n);
        if (!x || x.kind !== 'file') { aviso('Escolha um arquivo da lista.', 'erro'); return; }
        fim({ dir, nome: n, h: x });
      }
    }
    let fimDlg = null;
    const fim = v => { resolve(v); if (fimDlg) fimDlg(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); feito(); } });
    const p = dialogo({ foco: inp, titulo: titulo || (modo === 'salvar' ? 'Salvar no pendrive' : 'Abrir do pendrive'), icone: 'pendrive', conteudo, largo: true, botoes: [{ t: 'Cancelar', v: null }, { t: modo === 'salvar' ? 'Salvar' : 'Abrir', v: '__ok', pri: true }] });
    const api = MODAIS[MODAIS.length - 1];
    fimDlg = () => api.fechar();
    p.then(v => { if (v === '__ok') feito(); else resolve(null); });
    // o botão principal não fecha sozinho: só fecha quando der certo
    const bOk = api.el.querySelector('.bt.pri'); if (bOk) { const nb = bOk.cloneNode(true); bOk.replaceWith(nb); nb.onclick = feito; }
    inp.focus();
    mostrar();
    setTimeout(() => { inp.focus(); inp.setSelectionRange(0, inp.value.lastIndexOf('.') > 0 ? inp.value.lastIndexOf('.') : inp.value.length); }, 30);
  });
}
// salvar documento de um programa (usado no bloco de notas, desenho e criador de HTML)
async function salvarDoc(st, dados, { pasta, ext: e, como }) {
  try {
    if (st.h && !st.h.virtual && !como) { await gravarHandle(st.h, await dados()); aviso(`Salvo: ${st.nome}`, 'ok', 2500); return true; }
    const r = await seletor({ modo: 'salvar', nome: st.nome, pasta, exts: [e] });
    if (!r) return false;
    if (r.baixar) { baixar(r.nome, await dados()); st.nome = r.nome; return true; }
    st.h = await gravar(r.dir, r.nome, await dados()); st.nome = r.nome; st.dir = r.dir;
    aviso(`Salvo no pendrive: ${r.nome}`, 'ok', 3000); emit('mudou');
    return true;
  } catch (err) { aviso(msgErro(err), 'erro', 7000); return false; }
}

// ---------- abrir um arquivo com o programa certo ----------
async function abrirArquivo(x, ctx = {}) {
  const e = ext(x.name);
  try {
    if (e === 'url') return abrirAtalhoSite(x);
    if (IMG.has(e)) return abrirImagem(x, ctx.irmaos);
    if (AUD.has(e)) return abrirMusica({ arquivos: ctx.irmaos ? ctx.irmaos.filter(i => AUD.has(ext(i.name))) : [x], tocar: x });
    if (VID.has(e)) return abrirVideo(x);
    if (HTMLX.has(e)) return abrirPagina(x, { jogo: ctx.jogo });
    if (e === 'pdf') return abrirPDF(x);
    if (TXT.has(e) || !e) return abrirNotas({ h: x });
    const v = await dialogo({ titulo: 'Abrir como?', texto: `O RD Gamer não conhece arquivos .${e}. Quer tentar abrir como texto?`, botoes: [{ t: 'Cancelar', v: false }, { t: 'Abrir como texto', v: true, pri: true }], cancelar: false });
    if (v) abrirNotas({ h: x });
  } catch (err) { aviso(msgErro(err), 'erro'); }
}

// ---------- explorador "Meu Pendrive" ----------
function abrirExplorador(arg) {
  const st = { pilha: [], itens: [], sel: new Set(), ultimoSel: -1, urls: [], toque: 'mouse' };
  const j = new Janela({ app: 'pendrive', titulo: 'Meu Pendrive', icone: 'pendrive', w: 860, h: 540, minW: 320, teclas, aoFechar: () => limparUrls() });
  const bVoltar = bt('voltar', '', () => voltar(), '', 'Voltar (pasta de cima)');
  const bAtual = bt('atualizar', '', () => carregar(), '', 'Atualizar');
  const caminho = h('div', { class: 'caminho' });
  const bVista = bt(CFG.vista === 'lista' ? 'grade' : 'lista', '', () => { CFG.vista = CFG.vista === 'lista' ? 'grade' : 'lista'; salvarCfg(); bVista.innerHTML = si(CFG.vista === 'lista' ? 'grade' : 'lista'); render(); }, '', 'Mudar o jeito de mostrar');
  const barra1 = h('div', { class: 'ferr' }, bVoltar, bAtual, caminho, bVista);
  const B = {
    pasta: bt('novaPasta', 'Nova pasta', () => novaPasta()), arq: bt('novoArq', 'Novo texto', () => novoTexto()),
    copiar: bt('copiar', 'Copiar', () => copiar('copiar')), recortar: bt('recortar', 'Recortar', () => copiar('recortar')), colar: bt('colar', 'Colar', () => colar()),
    renomear: bt('renomear', 'Renomear', () => renomear()), apagar: bt('apagar', 'Apagar', () => apagar(), '', 'Mandar para a Lixeira (Delete)'), abrir: bt('abrir', 'Abrir', () => abrirSel())
  };
  const barra2 = h('div', { class: 'ferr' }, B.pasta, B.arq, h('span', { class: 'sep' }), B.copiar, B.recortar, B.colar, h('span', { class: 'sep' }), B.renomear, B.apagar, h('span', { class: 'sep' }), B.abrir);
  const lado = h('div', { class: 'exp-lado' });
  const main = h('div', { class: 'exp-main', tabIndex: 0 });
  const status = h('div', { class: 'status' });
  j.corpo.append(barra1, barra2, h('div', { class: 'exp' }, lado, main), status);
  const atual = () => st.pilha[st.pilha.length - 1];
  const selecionados = () => [...st.sel].map(i => st.itens[i]).filter(Boolean);
  function limparUrls() { st.urls.forEach(u => URL.revokeObjectURL(u)); st.urls = []; }

  function botoes() {
    const temRaiz = !!FS.raiz, n = st.sel.size, rw = temRaiz && !FS.soLer;
    B.pasta.disabled = B.arq.disabled = !rw;
    B.copiar.disabled = B.recortar.disabled = !rw || !n;
    B.apagar.disabled = !rw || !n; B.renomear.disabled = !rw || n !== 1; B.abrir.disabled = !temRaiz || n !== 1;
    B.colar.disabled = !rw || !AREA_TR.itens.length;
    bVoltar.disabled = st.pilha.length <= 1;
    const it = selecionados();
    let txt = temRaiz ? `${st.itens.length} itens` : '';
    if (n === 1) txt += ` · selecionado: ${it[0].nome}${it[0].tam != null ? ' (' + tamanhoTxt(it[0].tam) + ')' : ''}`; else if (n > 1) txt += ` · ${n} selecionados`;
    if (AREA_TR.itens.length) txt += ` · ${AREA_TR.itens.length} para ${AREA_TR.modo === 'recortar' ? 'mover' : 'colar'}`;
    if (FS.soLer) txt += ' · só olhar (use o Chrome ou o Edge para mudar arquivos)';
    status.textContent = txt;
  }
  function montarCaminho() {
    caminho.innerHTML = '';
    if (!FS.raiz) { caminho.append(h('i', { text: 'Nenhum pendrive aberto' })); return; }
    st.pilha.forEach((d, i) => {
      if (i) caminho.append(h('i', { text: '›' }));
      caminho.append(h('button', { type: 'button', html: i === 0 ? si('pendrive') : '', text: null }, d.name || 'Pendrive'));
      caminho.lastChild.onclick = () => { st.pilha = st.pilha.slice(0, i + 1); carregar(); };
      caminho.lastChild.__dir = d;
    });
    caminho.scrollLeft = 1e6;
    j.titulo(st.pilha.length > 1 ? atual().name + ' — Meu Pendrive' : 'Meu Pendrive' + (FS.raiz ? ` (${FS.raiz.name})` : ''));
  }
  let ladoGer = 0;
  async function montarLado() {
    const g = ++ladoGer;
    if (!FS.raiz) { lado.innerHTML = ''; lado.append(h('h4', { text: 'Pendrive' }), h('button', { type: 'button', html: ic('pendrive') + '<span>Abrir meu pendrive</span>', onclick: () => FS.api ? escolherPendrive() : avisoNavegador() })); return; }
    let pastas = [];
    try { pastas = ordenar(await listar(FS.raiz)).filter(e => e.pasta && !PULAR.test(e.nome) && !e.nome.startsWith('.')).slice(0, 30); } catch (e) {}
    if (g !== ladoGer) return; // outra montagem começou depois: ela vence (evita lista repetida)
    lado.innerHTML = '';
    lado.append(h('h4', { text: 'Pendrive' }));
    const bR = h('button', { type: 'button', html: ic('pendrive') + `<span>${esc(FS.raiz.name)}</span>`, onclick: () => { st.pilha = [FS.raiz]; carregar(); } });
    bR.__dir = FS.raiz;
    lado.append(bR, barraMemoria());
    if (pastas.length) lado.append(h('h4', { text: 'Pastas' }));
    for (const p of pastas) { const b = h('button', { type: 'button', html: icArquivo(p.nome, true) + `<span>${esc(p.nome)}</span>`, onclick: () => { st.pilha = [FS.raiz, p.h]; carregar(); } }); b.__dir = p.h; lado.append(b); }
    lado.append(h('h4', { text: 'Atalhos' }),
      h('button', { type: 'button', html: ic('jogos') + '<span>Meus Jogos</span>', onclick: () => abrirApp('jogos') }),
      h('button', { type: 'button', html: ic('musica') + '<span>Músicas</span>', onclick: () => abrirApp('musica', { procurar: true }) }),
      h('button', { type: 'button', html: '<span style="width:24px;display:grid;place-items:center">' + si('girar') + '</span><span>Trocar de pendrive</span>', onclick: () => FS.api ? escolherPendrive() : abrirSoLeitura() }));
  }
  function semPendrive() {
    main.innerHTML = ''; st.itens = []; st.sel.clear();
    const v = h('div', { class: 'vazio' });
    if (!FS.api) {
      v.append(h('span', { html: ic('ajuda') }), h('h2', { text: 'Use o Chrome ou o Edge' }),
        h('div', { class: 'caixa-aviso', html: '<b>Este navegador não deixa mexer nos arquivos do pendrive.</b><br>Para copiar, colar, salvar e apagar arquivos de verdade, abra o <b>RyanOS.html</b> no <b>Google Chrome</b> ou no <b>Microsoft Edge</b>. Aqui dá só para olhar.' }),
        bt('olho', 'Só olhar os arquivos', abrirSoLeitura, 'pri grande'));
    } else if (FS.salvo) {
      v.append(h('span', { html: ic('pendrive') }), h('h2', { text: `Continuar com "${FS.salvo.name}"?` }),
        h('p', { text: 'O RD Gamer lembra do seu pendrive. Clique no botão e depois em "Permitir" para ele mostrar os arquivos de novo.' }),
        h('div', { class: 'linha', style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } }, bt('check', `Continuar com ${FS.salvo.name}`, continuarPendrive, 'pri grande'), bt('pendrive', 'Escolher outro', escolherPendrive, 'grande')));
    } else {
      v.append(h('span', { html: ic('pendrive') }), h('h2', { text: 'Abrir meu pendrive' }),
        h('p', { text: 'Clique no botão. O navegador vai perguntar qual pasta abrir: escolha o seu pendrive (por exemplo, "E:") e depois clique em "Editar arquivos" ou "Permitir".' }),
        bt('pendrive', 'Abrir meu pendrive', escolherPendrive, 'pri grande'),
        h('p', { style: { fontSize: '12.5px' }, text: 'Se aparecer "esta pasta contém arquivos do sistema", escolha a pasta RyanOS de dentro do pendrive.' }));
    }
    main.append(v); montarCaminho(); botoes();
  }
  async function carregar(manterSel) {
    if (!FS.raiz) { st.pilha = []; montarLado(); return semPendrive(); }
    if (!st.pilha.length || st.pilha[0] !== FS.raiz) { st.pilha = [FS.raiz]; montarLado(); }
    const nomesSel = manterSel ? new Set(selecionados().map(i => i.nome)) : new Set();
    try {
      let it = await listar(atual());
      it = it.filter(e => !PULAR.test(e.nome) && (CFG.ocultos || !e.nome.startsWith('.')));
      st.itens = ordenar(it);
    } catch (e) {
      main.innerHTML = ''; st.itens = []; st.sel.clear();
      main.append(h('div', { class: 'vazio' }, h('span', { html: ic('pendrive') }), h('h2', { text: 'Não consegui abrir esta pasta' }), h('p', { text: msgErro(e) }),
        h('div', { style: { display: 'flex', gap: '8px' } }, bt('atualizar', 'Tentar de novo', () => carregar(), 'pri'), bt('pendrive', 'Abrir o pendrive de novo', escolherPendrive))));
      montarCaminho(); botoes(); return;
    }
    st.sel = new Set(st.itens.map((e, i) => nomesSel.has(e.nome) ? i : -1).filter(i => i >= 0));
    montarCaminho(); render();
  }
  function render() {
    limparUrls();
    main.innerHTML = '';
    const cont = h('div', { class: CFG.vista === 'lista' ? 'lista' : 'grade' });
    const cortados = AREA_TR.modo === 'recortar' ? new Set(AREA_TR.itens.map(i => i.h)) : null;
    st.itens.forEach((e, i) => {
      const b = h('div', { class: 'item' + (st.sel.has(i) ? ' sel' : '') + (cortados && cortados.has(e.h) ? ' cortado' : ''), 'data-i': i, tabIndex: -1, role: 'button', title: e.nome });
      b.innerHTML = icArquivo(e.nome, e.pasta) + `<span class="nm">${esc(e.nome)}</span><span class="info"></span>`;
      cont.append(b);
    });
    main.append(cont);
    if (!st.itens.length) main.append(h('div', { class: 'vazio', style: { minHeight: '60%' } }, h('p', { text: FS.soLer ? 'Pasta vazia.' : 'Pasta vazia. Você pode criar uma pasta nova ou arrastar arquivos para cá.' })));
    botoes();
    detalhes();
  }
  // tamanho, data e miniaturas das fotos
  let geracao = 0;
  async function detalhes() {
    const g = ++geracao, mini = !CFG.batata && st.itens.length < 300, lista = CFG.vista === 'lista';
    const fila = st.itens.map((e, i) => [e, i]).filter(([e]) => !e.pasta && (lista || (mini && IMG.has(ext(e.nome)))));
    for (const [e, i] of fila.slice(0, 400)) {
      if (g !== geracao) return;
      let f; try { f = await lerArquivo(e.h); } catch (er) { continue; }
      if (g !== geracao) return;
      e.tam = f.size; e.data = f.lastModified;
      const el = main.querySelector(`.item[data-i="${i}"]`); if (!el) continue;
      if (lista) el.querySelector('.info').textContent = tamanhoTxt(f.size) + '  ' + dataTxt(f.lastModified);
      if (mini && IMG.has(ext(e.nome)) && f.size < 8e6) {
        const u = URL.createObjectURL(f); st.urls.push(u);
        const im = h('img', { src: u, alt: '', loading: 'lazy', decoding: 'async', draggable: false });
        im.onerror = () => { im.replaceWith(h('span', { html: icArquivo(e.nome) }).firstChild); };
        el.querySelector('svg').replaceWith(im);
      }
    }
    if (g === geracao) botoes();
  }
  function marcar() { $$('.item', main).forEach(el => el.classList.toggle('sel', st.sel.has(+el.dataset.i))); botoes(); }
  main.addEventListener('pointerdown', e => {
    st.toque = e.pointerType;
    const el = e.target.closest('.item'); if (!el || !FS.raiz || FS.soLer) return;
    const i = +el.dataset.i;
    prepararArrasto(e, () => {
      if (!st.sel.has(i)) { st.sel = new Set([i]); st.ultimoSel = i; marcar(); }
      return selecionados().map(x => ({ h: x.h, nome: x.nome, pai: atual(), pasta: x.pasta }));
    }, { tipo: 'arquivos' });
  });
  main.addEventListener('dragstart', e => e.preventDefault()); // as fotos não saem arrastando sozinhas
  main.__exp = { dir: () => atual(), item: i => st.itens[i] };
  main.addEventListener('click', e => {
    const el = e.target.closest('.item'); if (!el || !main.contains(el)) { if (e.target === main || e.target.classList.contains('grade') || e.target.classList.contains('lista')) { st.sel.clear(); marcar(); } return; }
    const i = +el.dataset.i;
    if (e.ctrlKey || e.metaKey) { st.sel.has(i) ? st.sel.delete(i) : st.sel.add(i); }
    else if (e.shiftKey && st.ultimoSel >= 0) { const [a, b] = [Math.min(i, st.ultimoSel), Math.max(i, st.ultimoSel)]; for (let k = a; k <= b; k++) st.sel.add(k); }
    else { const ja = st.sel.size === 1 && st.sel.has(i); st.sel = new Set([i]); if (ja && (st.toque === 'touch' || st.toque === 'pen')) { abrirItem(st.itens[i]); } else if (st.toque === 'touch' || st.toque === 'pen') { if (st.itens[i].pasta) abrirItem(st.itens[i]); } }
    st.ultimoSel = i; marcar(); main.focus({ preventScroll: true });
  });
  main.addEventListener('dblclick', e => { const el = e.target.closest('.item'); if (el) abrirItem(st.itens[+el.dataset.i]); });
  main.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (!FS.raiz) return;
    const el = e.target.closest('.item');
    const rw = !FS.soLer;
    if (el) {
      const i = +el.dataset.i; if (!st.sel.has(i)) { st.sel = new Set([i]); st.ultimoSel = i; marcar(); }
      const it = st.itens[i], n = st.sel.size, x = ext(it.nome);
      menuCtx(e.clientX, e.clientY, [
        { t: it.pasta ? 'Abrir pasta' : 'Abrir', ic: 'abrir', f: () => abrirItem(it), off: n !== 1 },
        !it.pasta && HTMLX.has(x) ? { t: 'Editar no Criador de HTML', ic: 'codigo', f: () => abrirCriador({ h: it.h }) } : null,
        !it.pasta && HTMLX.has(x) ? { t: 'Jogar em tela cheia', ic: 'cheia', f: () => abrirPagina(it.h, { jogo: true, cheia: true }) } : null,
        !it.pasta && (TXT.has(x) || HTMLX.has(x)) ? { t: 'Abrir no Bloco de Notas', ic: 'texto', f: () => abrirNotas({ h: it.h }) } : null,
        !it.pasta && IMG.has(x) && x !== 'svg' ? { t: 'Editar no Desenho', ic: 'pincel', f: () => abrirDesenho({ h: it.h }) } : null,
        !it.pasta && IMG.has(x) ? { t: 'Usar como papel de parede', ic: 'foto', f: async () => usarFotoDeFundo(await lerArquivo(it.h)) } : null,
        !it.pasta && AUD.has(x) ? { t: 'Tocar no Música', ic: 'play', f: () => abrirArquivo(it.h, { irmaos: st.itens.filter(k => !k.pasta).map(k => k.h) }) } : null,
        '-',
        { t: 'Copiar', ic: 'copiar', f: () => copiar('copiar'), off: !rw },
        { t: 'Recortar', ic: 'recortar', f: () => copiar('recortar'), off: !rw },
        it.pasta ? { t: 'Colar dentro desta pasta', ic: 'colar', f: () => colar(it.h), off: !rw || !AREA_TR.itens.length } : null,
        { t: 'Renomear', ic: 'renomear', f: () => renomear(), off: !rw || n !== 1 },
        { t: 'Propriedades', ic: 'info', f: () => propriedades(it, atual()), off: n !== 1 },
        { t: 'Baixar uma cópia', ic: 'baixar', f: async () => baixar(it.nome, await lerArquivo(it.h)), off: it.pasta || n !== 1 },
        '-',
        { t: n > 1 ? `Mandar ${n} itens para a Lixeira` : 'Mandar para a Lixeira', ic: 'apagar', f: () => apagar(), off: !rw },
        { t: 'Apagar para sempre', ic: 'apagar', f: () => apagar(true), perigo: true, off: !rw }
      ]);
    } else {
      st.sel.clear(); marcar();
      menuCtx(e.clientX, e.clientY, [
        { t: 'Nova pasta', ic: 'novaPasta', f: novaPasta, off: !rw },
        { t: 'Novo texto (.txt)', ic: 'novoArq', f: novoTexto, off: !rw },
        { t: 'Nova página HTML', ic: 'codigo', f: novaPagina, off: !rw },
        '-',
        { t: 'Colar', ic: 'colar', f: () => colar(), off: !rw || !AREA_TR.itens.length },
        { t: 'Atualizar', ic: 'atualizar', f: () => carregar() },
        { t: CFG.ocultos ? 'Esconder arquivos ocultos' : 'Mostrar arquivos ocultos', ic: 'olho', f: () => { CFG.ocultos = !CFG.ocultos; salvarCfg(); carregar(); } }
      ]);
    }
  });
  // arrastar arquivos do computador para dentro do pendrive
  main.addEventListener('dragover', e => { if (!FS.raiz || FS.soLer) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; main.classList.add('solta'); });
  main.addEventListener('dragleave', e => { if (e.target === main) main.classList.remove('solta'); });
  main.addEventListener('drop', async e => {
    main.classList.remove('solta'); if (!FS.raiz || FS.soLer) return; e.preventDefault();
    const itens = [...e.dataTransfer.items].filter(i => i.kind === 'file');
    const handles = await Promise.all(itens.map(async i => { try { if (i.getAsFileSystemHandle) { const x = await i.getAsFileSystemHandle(); if (x) return x; } } catch (er) {} const f = i.getAsFile(); return f ? { kind: 'file', name: f.name, file: f, virtual: true } : null; }));
    await colarItens(handles.filter(Boolean).map(x => ({ h: x, nome: x.name, pai: null })), 'copiar', atual());
  });

  async function abrirItem(it) {
    if (!it) return;
    if (it.pasta) { st.pilha.push(it.h); st.sel.clear(); await carregar(); main.scrollTop = 0; return; }
    const noJogos = st.pilha.some(d => /^jogos?$/i.test(d.name));
    abrirArquivo(it.h, { irmaos: st.itens.filter(k => !k.pasta).map(k => k.h), jogo: noJogos });
  }
  function abrirSel() { const it = selecionados(); if (it.length === 1) abrirItem(it[0]); }
  function voltar() { if (st.pilha.length > 1) { const sai = st.pilha.pop(); carregar().then(() => { const i = st.itens.findIndex(e => e.h === sai || e.nome === sai.name); if (i >= 0) { st.sel = new Set([i]); marcar(); } }); } }
  async function novaPasta() {
    const n = await perguntarNome('Nome da nova pasta', 'Nova pasta', false); if (!n) return;
    try { const nome = await nomeLivre(atual(), n, true); await atual().getDirectoryHandle(nome, { create: true }); await carregar(); selecionarNome(nome); emit('mudou', j); if (st.pilha.length === 1) montarLado(); } catch (e) { aviso(msgErro(e), 'erro'); }
  }
  async function novoTexto() {
    const n = await perguntarNome('Nome do novo texto', 'Novo texto.txt'); if (!n) return;
    try { const nome = await nomeLivre(atual(), /\.[a-z0-9]+$/i.test(n) ? n : n + '.txt'); await gravar(atual(), nome, ''); await carregar(); selecionarNome(nome); emit('mudou', j); } catch (e) { aviso(msgErro(e), 'erro'); }
  }
  async function novaPagina() {
    const n = await perguntarNome('Nome da nova página', 'Minha página.html'); if (!n) return;
    try { const nome = await nomeLivre(atual(), /\.html?$/i.test(n) ? n : n + '.html'); const fh = await gravar(atual(), nome, MODELOS.site.codigo()); await carregar(); selecionarNome(nome); abrirCriador({ h: fh }); emit('mudou', j); } catch (e) { aviso(msgErro(e), 'erro'); }
  }
  function selecionarNome(nome) { const i = st.itens.findIndex(e => e.nome === nome); if (i >= 0) { st.sel = new Set([i]); st.ultimoSel = i; marcar(); const el = main.querySelector(`.item[data-i="${i}"]`); if (el) el.scrollIntoView({ block: 'nearest' }); } }
  function copiar(modo) {
    const it = selecionados(); if (!it.length) return;
    AREA_TR.modo = modo; AREA_TR.itens = it.map(e => ({ h: e.h, nome: e.nome, pai: atual() }));
    aviso(`${it.length === 1 ? '"' + it[0].nome + '"' : it.length + ' itens'} ${modo === 'recortar' ? 'recortado(s). Vá até outra pasta e clique em Colar para mover.' : 'copiado(s). Vá até outra pasta e clique em Colar.'}`, 'info', 3500);
    emit('area'); render();
  }
  async function colar(destino) { if (!AREA_TR.itens.length) return; const modo = AREA_TR.modo; const ok = await colarItens(AREA_TR.itens, modo, destino || atual()); if (ok && modo === 'recortar') { AREA_TR.itens = []; AREA_TR.modo = null; emit('area'); } }
  async function renomear() {
    const [it] = selecionados(); if (!it) return;
    const n = await perguntarNome('Novo nome', it.nome, !it.pasta); if (!n || n === it.nome) return;
    if (!it.pasta && ext(it.nome) && !ext(n) && !(await confirmar('Tirar a extensão?', `O nome novo não tem ".${ext(it.nome)}" no final. Sem isso o RD Gamer não sabe qual programa usa para abrir. Quer continuar?`, 'Continuar'))) return;
    const av = aviso('Renomeando...', 'info', 0);
    try { await renomearItem(it.h, atual(), n); av.fechar(); await carregar(); selecionarNome(n); emit('mudou', j); if (st.pilha.length === 1 && it.pasta) montarLado(); }
    catch (e) { av.fechar(); aviso(e.name === 'Existe' ? e.message : msgErro(e), 'erro', 6000); }
  }
  async function apagar(paraSempre) { // vai para a Lixeira (Shift+Delete: apaga para sempre)
    const it = selecionados(); if (!it.length) return;
    const itens = it.map(e => ({ h: e.h, nome: e.nome, pai: atual(), pasta: e.pasta }));
    const n = paraSempre ? await apagarParaSempre(itens) : await mandarParaLixeira(itens);
    if (!n) return;
    st.sel.clear(); await carregar();
    if (st.pilha.length === 1) montarLado();
  }
  function teclas(e, emCampo) {
    if (emCampo || !FS.raiz) return;
    const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (c && k === 'c') { copiar('copiar'); return true; }
    if (c && k === 'x') { copiar('recortar'); return true; }
    if (c && k === 'v') { colar(); return true; }
    if (c && k === 'a') { st.sel = new Set(st.itens.map((_, i) => i)); marcar(); return true; }
    if (e.key === 'Delete') { apagar(e.shiftKey); return true; }
    if (e.key === 'F2') { renomear(); return true; }
    if (e.key === 'F5') { carregar(); return true; }
    if (e.key === 'Enter') { abrirSel(); return true; }
    if (e.key === 'Backspace' || (e.altKey && e.key === 'ArrowUp')) { voltar(); return true; }
    if (/^Arrow/.test(e.key) && st.itens.length) {
      const cols = CFG.vista === 'lista' ? 1 : Math.max(1, Math.round(main.clientWidth / 104));
      const p = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      const i = clamp((st.ultimoSel < 0 ? -1 : st.ultimoSel) + p, 0, st.itens.length - 1);
      st.sel = new Set([i]); st.ultimoSel = i; marcar(); const el = main.querySelector(`.item[data-i="${i}"]`); if (el) el.scrollIntoView({ block: 'nearest' }); return true;
    }
  }
  const tirarRaiz = () => { st.pilha = []; carregar(); montarLado(); };
  BUS.addEventListener('raiz', tirarRaiz);
  const recarregar = ev => { if (JANS.has(j) && ev.detail !== j && FS.raiz) carregar(true); };
  BUS.addEventListener('mudou', recarregar);
  const area = () => { if (JANS.has(j)) { if (AREA_TR.modo) render(); else botoes(); } };
  BUS.addEventListener('area', area);
  j.o.aoFechar = () => { limparUrls(); BUS.removeEventListener('raiz', tirarRaiz); BUS.removeEventListener('mudou', recarregar); BUS.removeEventListener('area', area); };
  // abrir já numa pasta (ex.: pasta Jogos)
  (async () => {
    if (arg && arg.pilha && FS.raiz) st.pilha = arg.pilha;
    else if (arg && arg.pasta && FS.raiz) { try { st.pilha = [FS.raiz, await FS.raiz.getDirectoryHandle(arg.pasta, { create: !FS.soLer })]; } catch (e) {} }
    if (FS.raiz) montarLado();
    carregar();
  })();
  return j;
}

// ---------- visualizadores ----------
async function abrirImagem(x, irmaos) {
  const lista = (irmaos || [x]).filter(k => IMG.has(ext(k.name)));
  let i = Math.max(0, lista.findIndex(k => k === x || k.name === x.name)), url = null;
  const img = h('img', { alt: '' });
  const area = h('div', { class: 'ver-img' }, img);
  const nome = h('span', { style: { fontWeight: 700, padding: '0 6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } });
  const j = new Janela({ titulo: x.name, icone: 'imagem', w: 760, h: 540, teclas: e => { if (e.key === 'ArrowRight') { ir(1); return true; } if (e.key === 'ArrowLeft') { ir(-1); return true; } }, aoFechar: () => url && URL.revokeObjectURL(url) });
  const bReal = bt('lupa', 'Tamanho real', () => { area.classList.toggle('real'); bReal.classList.toggle('on'); });
  j.corpo.append(h('div', { class: 'ferr' }, bt('voltar', '', () => ir(-1), '', 'Anterior'), bt('frente', '', () => ir(1), '', 'Próxima'), nome, h('span', { class: 'cresce' }), bReal,
    bt('pincel', 'Editar', () => abrirDesenho({ h: lista[i] })), bt('foto', 'Papel de parede', async () => usarFotoDeFundo(await lerArquivo(lista[i])))), area);
  async function mostrar() {
    const a = lista[i]; if (url) URL.revokeObjectURL(url);
    try { url = URL.createObjectURL(await lerArquivo(a)); img.src = url; } catch (e) { aviso(msgErro(e), 'erro'); }
    j.titulo(a.name); nome.textContent = `${a.name}  (${i + 1} de ${lista.length})`;
  }
  function ir(d) { if (lista.length < 2) return; i = (i + d + lista.length) % lista.length; mostrar(); }
  mostrar();
  return j;
}
async function abrirVideo(x) {
  const url = URL.createObjectURL(await lerArquivo(x));
  const v = h('video', { class: 'quadro', src: url, controls: true, autoplay: true });
  const j = new Janela({ titulo: x.name, icone: 'video', w: 800, h: 520, aoFechar: () => { v.pause(); URL.revokeObjectURL(url); } });
  j.corpo.append(v);
  v.onerror = () => aviso('Este vídeo não pode ser tocado neste navegador (formato não aceito).', 'erro', 6000);
  return j;
}
async function abrirPDF(x) {
  const url = URL.createObjectURL(await lerArquivo(x));
  const j = new Janela({ titulo: x.name, icone: 'pdf', w: 820, h: 600, aoFechar: () => URL.revokeObjectURL(url) });
  j.corpo.append(h('iframe', { class: 'quadro', src: url, title: x.name }));
  return j;
}
function novaAba(txt) {
  const w = window.open('', '_blank');
  if (!w) { aviso('O navegador bloqueou a nova aba.', 'erro'); return; }
  w.document.open(); w.document.write(txt); w.document.close();
}
// páginas HTML e jogos: rodam numa janela (iframe com o código dentro)
async function abrirPagina(x, { jogo, cheia, titulo } = {}) {
  let txt;
  try { txt = await (await lerArquivo(x)).text(); } catch (e) { aviso(msgErro(e), 'erro'); return; }
  const nomeBonito = titulo || (jogo ? tituloJogo(x.name) : x.name);
  const fr = h('iframe', { class: 'quadro', title: nomeBonito, allow: 'fullscreen; gamepad; autoplay; pointer-lock', allowfullscreen: true });
  const j = new Janela({ app: jogo ? 'jogo' : null, titulo: nomeBonito, icone: jogo ? 'jogos' : 'navegador', w: 960, h: 620, max: jogo, classe: 'j-pag',
    aoFocar: () => setTimeout(() => { try { if (!PAD.usando) fr.contentWindow.focus(); } catch (e) {} }, 0),
    aoFechar: () => { if (PAD.noJogo === fr) PAD.noJogo = null; try { fr.src = 'about:blank'; } catch (e) {} } });
  j.iframe = fr;
  const bCheia = bt('cheia', 'Tela cheia', () => j.telaCheia());
  j.corpo.append(h('div', { class: 'ferr' },
    bt('atualizar', 'Recomeçar', () => { fr.srcdoc = txt + '\n<!-- ' + Date.now() + ' -->'; }), bCheia, bt('novaAba', 'Nova aba', () => novaAba(txt)), bt('codigo', 'Ver o código', () => abrirCriador({ h: x })),
    h('span', { class: 'cresce' }), h('small', { style: { color: 'var(--sub)' }, text: jogo ? 'Controle: segure SELECT + START para voltar ao RD Gamer' : '' })), fr);
  fr.addEventListener('load', () => { try { if (jAtiva === j) fr.contentWindow.focus(); } catch (e) {} if (PAD.usando && jAtiva === j) entrarNoJogo(fr, true); });
  fr.srcdoc = txt;
  if (cheia) setTimeout(() => j.telaCheia(), 50);
  if (jogo && typeof comecarContagem === 'function') try { comecarContagem(j, x.name); } catch (e) {}
  return j;
}
