/* =====================================================================
   RYAN OS — ESCUDO DO RYAN (antivírus simples de pendrive), quarentena,
   downloads do Ryan Navegador (programa) e atalhos de sites (.url).
   Ele procura truques comuns de vírus de pendrive. NÃO substitui o
   antivírus do computador (Windows Defender).
   ===================================================================== */
const ESC = { pasta: '.quarentena', rodando: false };
const PROG_EXT = /\.(exe|bat|cmd|com|msi|apk|vbs|vbe|jse|wsf|wsh|scr|pif|ps1|hta|cpl|jar|reg)$/i;
const DISFARCE = /\.(jpe?g|png|gif|bmp|webp|pdf|docx?|xlsx?|pptx?|txt|mp3|mp4|avi|wav|html?|zip)\s*\.(exe|scr|bat|cmd|com|pif|vbs|js|jse|lnk|hta|msi)$/i;
const SEGURO_EXT = new Set([...IMG, ...AUD, ...VID, 'pdf', 'txt', 'md', 'html', 'htm']);
const ehDoRyanOS = (caminho, nome) => !caminho.length && /^(RyanOS|RyanOS\.exe|RD Gamer \(Linux\)\.sh|\.lixeira|\.quarentena)$/i.test(nome);

// por que este arquivo é suspeito? (null = parece ok)
async function examinar(nome, caminho, h) {
  if (!caminho.length && nome.toLowerCase() === 'autorun.inf') return olharAutorun(h);
  if (DISFARCE.test(nome)) return 'nome disfarçado: parece um arquivo comum, mas é um programa';
  if (/\.lnk$/i.test(nome)) return 'atalho do Windows (vírus de pendrive criam atalhos falsos no lugar das pastas)';
  if (PROG_EXT.test(nome)) return (nome.startsWith('.') ? 'programa escondido' : 'programa') + ` (.${ext(nome)}) solto no pendrive`;
  const e = ext(nome);
  if (SEGURO_EXT.has(e)) {
    try { const b = new Uint8Array(await (await lerArquivo(h)).slice(0, 2).arrayBuffer()); if (b[0] === 0x4d && b[1] === 0x5a) return `parece .${e}, mas por dentro é um programa (.exe) disfarçado`; } catch (er) {}
  }
  return null;
}
// autorun.inf que só tem icon= (um .ico) e label= é seguro: só troca a figura e o nome do pendrive
async function olharAutorun(h) {
  let txt = '';
  try { const f = await lerArquivo(h); if (f.size > 4096) return 'autorun.inf grande demais (pode esconder comandos)'; txt = await f.text(); }
  catch (e) { return 'autorun.inf: não deu para ler'; }
  let perigo = false, estranho = false;
  for (let l of txt.replace(/^﻿/, '').split(/\r?\n/)) {
    l = l.trim(); if (!l || l.startsWith(';')) continue;
    if (/^\[.*\]$/.test(l)) { if (!/^\[autorun\]$/i.test(l)) estranho = true; continue; }
    const m = l.match(/^([^=]+?)\s*=\s*(.*)$/); if (!m) { estranho = true; continue; }
    const k = m[1].trim().toLowerCase(), v = m[2].replace(/^"|"$/g, '').trim();
    if (k === 'label') continue;
    if (k === 'icon' && /^[^:*?"<>|]+\.ico(\s*,\s*-?\d+)?$/i.test(v)) continue;
    if (/^(open|shellexecute|shell|action|usedriveicon)/.test(k) || k === 'icon') perigo = true; else estranho = true;
  }
  if (perigo) return 'autorun.inf: faz programas abrirem sozinhos quando o pendrive é ligado';
  if (estranho) return 'autorun.inf com comandos que o Escudo não conhece';
  return { seguro: '✅ autorun.inf seguro: só troca a figura do pendrive' };
}
async function listarTudo(d, caminho, res, prof) {
  let it; try { it = await listar(d); } catch (e) { return res; }
  for (const e of it) {
    if (res.length >= 40000) break;
    if (PULAR.test(e.nome) || ehDoRyanOS(caminho, e.nome)) continue;
    if (e.pasta) { if (prof < 14) await listarTudo(e.h, [...caminho, e.nome], res, prof + 1); }
    else res.push({ h: e.h, nome: e.nome, caminho, pai: d });
  }
  return res;
}

// ---------- quarentena (pasta .quarentena dentro do pendrive) ----------
async function pastaQ(criar) { try { return await FS.raiz.getDirectoryHandle(ESC.pasta, { create: !!criar }); } catch (e) { if (criar) throw e; return null; } }
async function lerQ(d) {
  d = d || await pastaQ(false); if (!d) return [];
  let ind = []; try { ind = JSON.parse(await (await (await d.getFileHandle('indice.json')).getFile()).text()); } catch (e) {}
  const tem = new Map(); for (const e of await listar(d)) if (e.nome !== 'indice.json') tem.set(e.nome, e);
  return (Array.isArray(ind) ? ind : []).filter(x => tem.has(x.id)).map(x => Object.assign({}, x, { h: tem.get(x.id).h }));
}
const gravarQ = (d, l) => gravar(d, 'indice.json', JSON.stringify(l.map(({ id, nome, caminho, motivo, quando }) => ({ id, nome, caminho, motivo, quando }))));
async function porNaQuarentena(itens) {
  const d = await pastaQ(true), l = await lerQ(d); let n = 0;
  for (const it of itens) {
    try {
      const id = 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); // sem extensão: não abre sozinho
      await moverItem(it.h, it.pai, d, id);
      l.unshift({ id, nome: it.nome, caminho: it.caminho, motivo: it.motivo, quando: Date.now() }); n++;
      await gravarQ(d, l);
    } catch (e) { aviso(`"${it.nome}": ${msgErro(e)}`, 'erro', 6000); }
  }
  if (n) aviso(`${n} ${n === 1 ? 'coisa foi' : 'coisas foram'} para a quarentena. Lá elas não fazem mal.`, 'ok', 5000);
  emit('mudou', null); return n;
}
async function soltarDaQuarentena(id) {
  const d = await pastaQ(false); if (!d) return; let l = await lerQ(d); const x = l.find(k => k.id === id); if (!x) return;
  try {
    let dest = FS.raiz; for (const p of x.caminho || []) dest = await dest.getDirectoryHandle(p, { create: true });
    const nome = await nomeLivre(dest, x.nome, false);
    await moverItem(x.h, d, dest, nome);
    l = l.filter(k => k.id !== id); await gravarQ(d, l);
    aviso(`"${nome}" voltou para o lugar dele.`, 'ok', 3500);
  } catch (e) { aviso(msgErro(e), 'erro'); }
  emit('mudou', null);
}
async function apagarDaQuarentena(id) {
  const d = await pastaQ(false); if (!d) return; let l = await lerQ(d);
  try { await d.removeEntry(id, { recursive: true }); } catch (e) {}
  l = l.filter(k => k.id !== id); await gravarQ(d, l); emit('mudou', null);
}

// ---------- o programa "Escudo do Ryan" ----------
function abrirEscudo() {
  const ja = janelaDoApp('escudo'); if (ja) { ja.focar(); return ja; }
  const j = new Janela({ app: 'escudo', titulo: 'Escudo do Ryan', icone: 'escudo', w: 640, h: 620, minW: 320 });
  const cx = h('div', { class: 'escudo' });
  j.corpo.append(cx);
  const topo = h('div', { class: 'esc-topo' }), barra = h('div', { class: 'esc-prog', hidden: true, html: '<div class="mem-barra grande"><i style="width:0%"></i></div><span></span>' });
  const bEsc = bt('lupa', 'Escanear o pendrive', () => escanear(), 'pri');
  const achados = h('div', { class: 'esc-lista' }), quar = h('div', { class: 'esc-lista' });
  let ultimos = null, bons = [];
  cx.append(topo, h('div', { class: 'esc-bts' }, bEsc), barra, achados, quar,
    h('p', { class: 'mem-nota', text: 'O Escudo do Ryan procura truques comuns de vírus de pendrive (autorun.inf, atalhos falsos, nomes disfarçados e programas escondidos) e verifica tudo o que é baixado no Ryan Navegador. Ele NÃO substitui o antivírus do computador (Windows Defender).' }));
  function status() {
    const u = CFG.escudo;
    let t = '<b>Escudo do Ryan</b><span>Aperte "Escanear o pendrive" para procurar vírus.</span>', cls = '';
    if (ultimos !== null) { t = ultimos.length ? `<b>⚠️ Achei ${ultimos.length} ${ultimos.length === 1 ? 'coisa suspeita' : 'coisas suspeitas'}</b><span>Veja a lista abaixo. Ponha na quarentena o que você não conhece.</span>` : '<b>✅ Tudo protegido!</b><span>Não achei nada suspeito no pendrive.</span>'; cls = ultimos.length ? 'alerta' : 'ok'; for (const b of bons) t += `<span class="esc-bom">${esc(b)}</span>`; }
    else if (u && u.quando) t = `<b>${u.achou ? `⚠️ Da última vez achei ${u.achou}` : '✅ Tudo protegido!'}</b><span>Último escaneamento: ${esc(quandoTxt(u.quando))}</span>`;
    topo.className = 'esc-topo ' + cls; topo.innerHTML = ic('escudo') + `<div>${t}</div>`;
  }
  const linha = (x, botoes) => h('div', { class: 'esc-item' }, h('div', { html: icArquivo(x.nome, false) }), h('div', { class: 'esc-txt', html: `<b>${esc(x.nome)}</b><span>${esc('Pendrive' + (x.caminho.length ? ' › ' + x.caminho.join(' › ') : ''))}</span><small>${esc(x.motivo)}</small>` }), h('div', { class: 'esc-ac' }, ...botoes));
  function desenharAchados() {
    achados.innerHTML = '';
    if (!ultimos || !ultimos.length) return;
    achados.append(h('div', { class: 'mem-sub', text: 'Coisas suspeitas' }));
    for (const x of ultimos) achados.append(linha(x, [bt('', 'Quarentena', async () => { if (await porNaQuarentena([x])) { ultimos = ultimos.filter(k => k !== x); desenharAchados(); status(); } }, 'pri')]));
    if (ultimos.length > 1) achados.append(h('div', { class: 'esc-bts' }, bt('', 'Pôr tudo na quarentena', async () => { await porNaQuarentena(ultimos); ultimos = []; desenharAchados(); status(); })));
  }
  async function desenharQ() {
    const l = FS.raiz && !FS.soLer ? await lerQ().catch(() => []) : [];
    quar.innerHTML = '';
    if (!l.length) return;
    quar.append(h('div', { class: 'mem-sub', text: `Quarentena (${l.length})` }));
    for (const x of l) quar.append(linha(x, [
      bt('', 'Soltar', async () => { if (await confirmar('Soltar da quarentena?', `Só solte "${x.nome}" se você tiver certeza de que não é vírus (por exemplo, se foi o pai que colocou).`, 'Soltar')) await soltarDaQuarentena(x.id); }),
      bt('apagar', 'Apagar', async () => { if (await confirmar('Apagar para sempre?', `Apagar "${x.nome}" para sempre?`, 'Apagar', true)) await apagarDaQuarentena(x.id); }, 'perigo')]));
  }
  async function escanear() {
    if (!FS.raiz) { aviso('Abra o seu pendrive primeiro (Meu Pendrive).', 'info'); return; }
    if (ESC.rodando) return; ESC.rodando = true; bEsc.disabled = true;
    const i = $('i', barra), s = $('span', barra); barra.hidden = false; i.style.width = '3%'; s.textContent = 'Contando os arquivos...';
    try {
      const todos = await listarTudo(FS.raiz, [], [], 0), achou = []; bons = [];
      for (let k = 0; k < todos.length; k++) {
        const x = todos[k], m = await examinar(x.nome, x.caminho, x.h);
        if (m && m.seguro) bons.push(m.seguro); else if (m) achou.push(Object.assign(x, { motivo: m }));
        if (k % 40 === 0) { i.style.width = Math.max(3, (k + 1) / todos.length * 100) + '%'; s.textContent = `Olhando ${k + 1} de ${todos.length} arquivos...`; await espera(0); if (!JANS.has(j)) return; }
      }
      i.style.width = '100%'; s.textContent = `Pronto! Olhei ${todos.length} arquivos.`;
      ultimos = achou; CFG.escudo = { quando: Date.now(), achou: achou.length }; salvarCfg();
      if (achou.length) aviso(`Escudo do Ryan: achei ${achou.length} ${achou.length === 1 ? 'coisa suspeita' : 'coisas suspeitas'}.`, 'erro', 6000);
    } finally { ESC.rodando = false; bEsc.disabled = false; }
    status(); desenharAchados(); desenharQ();
  }
  const aoMudar = () => { if (JANS.has(j)) desenharQ(); };
  BUS.addEventListener('mudou', aoMudar);
  status(); desenharQ();
  return j;
}

// ---------- downloads do Ryan Navegador (programa): vão para o pendrive ----------
async function abrirBaixado(rel) {
  try { let d = FS.raiz; const p = rel.split('/'); for (const n of p.slice(0, -1)) d = await d.getDirectoryHandle(n); abrirArquivo(await d.getFileHandle(p[p.length - 1])); }
  catch (e) { aviso('Não achei o arquivo baixado. Ele pode ter sido apagado ou mudado de lugar.', 'erro'); }
}
if (window.ryanNativo && window.ryanNativo.aoDownload) window.ryanNativo.aoDownload(async d => {
  if (d.tipo === 'perguntar') {
    let extra = 'Ele vai para a pasta "' + (/\.html?$/i.test(d.nome) ? 'Jogos' : 'Downloads') + '" do pendrive. O Escudo do Ryan verifica antes de guardar.';
    try { const m = await medirPendrive(true); if (m && (m.pct >= 90 || (d.tam && d.tam > m.livre))) extra = `⚠️ O pendrive está quase cheio (${pctTxt(m.pct)} usado, ${tamanhoTxt(m.livre)} livres). ` + extra; } catch (e) {}
    const sim = await confirmar('Baixar?', `Baixar "${d.nome}"${d.tam ? ` (${tamanhoTxt(d.tam)})` : ''} para o pendrive? ${extra}`, 'Baixar');
    window.ryanNativo.respostaDownload(d.id, !!sim);
    if (sim) aviso(`Baixando "${d.nome}"...`, 'info', 3000);
  } else if (d.tipo === 'pronto') {
    aviso(`"${d.nome}" foi baixado para a pasta ${d.pasta}${d.pasta === 'Jogos' ? ' (aparece no Meus Jogos)' : ''}.`, 'ok', 9000, [['Abrir', () => abrirBaixado(d.rel), 'pri']]);
    try { NOTIF.lista[0].abrir = d.rel; localStorage.setItem('rdgamer-avisos', JSON.stringify(NOTIF.lista)); } catch (e) {}
    emit('mudou', null);
  } else if (d.tipo === 'bloqueado') aviso(`🛡️ "${d.nome}" foi bloqueado: ${d.motivo}.`, 'erro', 9000);
  else if (d.tipo === 'falhou') aviso(`Não deu para baixar "${d.nome}".`, 'erro', 6000);
});

// ---------- atalhos de sites (.url) na área de trabalho ----------
async function abrirAtalhoSite(x) {
  let url = ''; try { const m = (await (await lerArquivo(x)).text()).match(/^\s*URL\s*=\s*(\S+)/mi); url = m ? m[1] : ''; } catch (e) {}
  if (!/^https?:\/\//i.test(url)) { aviso('Esse atalho não tem o endereço de um site.', 'erro'); return; }
  return abrirNavegador({ ir: url });
}
