/* =====================================================================
   RYAN OS — sininho (central de notificações com o histórico de avisos)
   e "Propriedades" (tamanho, data e onde o arquivo está).
   ===================================================================== */
// ---------- central de notificações ----------
const NOTIF = { lista: lerJSON('rdgamer-avisos') || [], novas: 0 };
if (!Array.isArray(NOTIF.lista)) NOTIF.lista = [];
function guardarAviso(texto, tipo) {
  NOTIF.lista.unshift({ t: String(texto).slice(0, 300), tipo, q: Date.now() });
  NOTIF.lista.length = Math.min(NOTIF.lista.length, 60);
  try { localStorage.setItem('rdgamer-avisos', JSON.stringify(NOTIF.lista)); } catch (e) {}
  const p = $('#notif');
  if (p && !p.hidden) desenharNotif(); else { NOTIF.novas++; marcaSino(); }
}
function marcaSino() {
  const b = $('#b-sino'); if (!b) return;
  b.innerHTML = ic('sino') + (NOTIF.novas ? `<i class="sino-n">${NOTIF.novas > 9 ? '9+' : NOTIF.novas}</i>` : '');
  b.title = NOTIF.novas ? `Notificações (${NOTIF.novas} nova${NOTIF.novas > 1 ? 's' : ''})` : 'Notificações'; b.setAttribute('aria-label', b.title);
}
function desenharNotif() {
  const p = $('#notif'); p.innerHTML = '';
  const lista = h('div', { class: 'notif-lista' });
  p.append(h('div', { class: 'notif-topo', html: ic('sino') + '<b>Notificações</b>' }, bt('apagar', 'Limpar tudo', () => {
    NOTIF.lista = []; try { localStorage.removeItem('rdgamer-avisos'); } catch (e) {} desenharNotif();
  }, '', 'Apagar o histórico')), lista);
  if (!NOTIF.lista.length) lista.append(h('div', { class: 'notif-vazio', text: 'Nenhuma notificação por enquanto.' }));
  for (const n of NOTIF.lista) {
    const d = new Date(n.q), hoje = d.toDateString() === new Date().toDateString();
    const quando = (hoje ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ') + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const el = h('div', { class: 'notif-item ' + (n.tipo || 'info'), html: `<i></i><div><span>${esc(n.t)}</span><small>${esc(quando)}</small></div>` });
    if (n.abrir) { const b = bt('abrir', 'Abrir', () => { alternarNotif(false); abrirBaixado(n.abrir); }, 'pri'); $('div', el).append(b); }
    lista.append(el);
  }
}
function alternarNotif(abrir) {
  const p = $('#notif'), ab = abrir === undefined ? p.hidden : abrir;
  if (ab) { fecharMenu(); NOTIF.novas = 0; marcaSino(); desenharNotif(); p.hidden = false; $('#b-sino').classList.add('aberto'); }
  else if (!p.hidden) { p.hidden = true; $('#b-sino').classList.remove('aberto'); }
}
function montarSino() {
  if ($('#b-sino')) return;
  const b = h('button', { class: 'bt-bandeja', id: 'b-sino', type: 'button' });
  b.onclick = e => { e.stopPropagation(); alternarNotif(); };
  $('#b-drive').before(b);
  document.body.append(h('div', { id: 'notif', hidden: true, role: 'dialog', 'aria-label': 'Notificações' }));
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#notif, #b-sino')) alternarNotif(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#notif').hidden) { alternarNotif(false); e.stopPropagation(); } }, true);
  marcaSino();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montarSino); else montarSino();

// ---------- Propriedades ----------
function tipoTxt(nome, pasta) {
  if (pasta) return 'Pasta';
  const e = ext(nome);
  if (IMG.has(e)) return 'Imagem (.' + e + ')';
  if (AUD.has(e)) return 'Música / som (.' + e + ')';
  if (VID.has(e)) return 'Vídeo (.' + e + ')';
  if (HTMLX.has(e)) return 'Página HTML: jogo ou site (.' + e + ')';
  if (TXT.has(e)) return 'Texto (.' + e + ')';
  if (e === 'pdf') return 'Documento PDF';
  if (/^(zip|rar|7z|gz|tar)$/.test(e)) return 'Arquivo compactado (.' + e + ')';
  return e ? 'Arquivo .' + e.toUpperCase() : 'Arquivo sem extensão';
}
async function contarPasta(d, r) {
  let it; try { it = await listar(d); } catch (e) { return r; }
  for (const e of it) {
    if (r.n > 20000) break;
    if (e.pasta) { r.pastas++; r.n++; await contarPasta(e.h, r); }
    else { r.arqs++; r.n++; try { r.tam += (await lerArquivo(e.h)).size; } catch (er) {} }
  }
  return r;
}
async function propriedades(it, pai) {
  const linhas = h('div', { class: 'props' });
  const linha = (rot, val) => { const v = h('span', { text: val }); linhas.append(h('b', { text: rot }), v); return v; };
  linhas.append(h('div', { class: 'props-ic', html: icArquivo(it.nome, it.pasta) }), h('div', { class: 'props-nome', text: it.nome }));
  linha('Tipo', tipoTxt(it.nome, it.pasta));
  let onde = 'Pendrive';
  try { const c = pai && FS.raiz && await FS.raiz.resolve(pai); if (c && c.length) onde += ' › ' + c.join(' › '); } catch (e) {}
  linha('Onde está', onde);
  const vTam = linha('Tamanho', it.pasta ? 'calculando...' : '');
  const vCont = it.pasta ? linha('Tem dentro', 'contando...') : null;
  const vData = linha('Modificado', '—');
  const fmt = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) + ', às ' + new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const bytes = n => n >= 1024 ? ` (${n.toLocaleString('pt-BR')} bytes)` : '';
  (async () => {
    if (!it.pasta) {
      try { const f = await lerArquivo(it.h); vTam.textContent = tamanhoTxt(f.size) + bytes(f.size); if (f.lastModified) vData.textContent = fmt(f.lastModified); } catch (e) { vTam.textContent = '—'; }
      return;
    }
    if (window.ryanNativo && it.h._rel !== undefined) { try { const s = await window.ryanNativo.stat(it.h._rel); if (s && s.ok && s.ok.m) vData.textContent = fmt(s.ok.m); } catch (e) {} }
    const r = await contarPasta(it.h, { arqs: 0, pastas: 0, tam: 0, n: 0 });
    vTam.textContent = tamanhoTxt(r.tam) + bytes(r.tam);
    vCont.textContent = `${r.arqs} arquivo${r.arqs === 1 ? '' : 's'} e ${r.pastas} pasta${r.pastas === 1 ? '' : 's'}`;
  })();
  return dialogo({ titulo: 'Propriedades', icone: 'info', conteudo: linhas, botoes: [{ t: 'OK', v: true, pri: true }] });
}

// ---------- Wi-Fi (tem internet?) e Bluetooth (o computador tem?) na barra ----------
const REDE = { net: navigator.onLine, bt: false, checado: false };
const icWifi = on => `<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><g opacity="${on ? 1 : 0.35}"><path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0"/><path d="M8.8 16a5 5 0 0 1 6.4 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor"/></g>${on ? '' : '<path d="M4 4l16 16" stroke="#ff5b5b"/>'}</svg>`;
const icBt = '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l10 10-5 4V3l5 4L7 17"/></svg>';
async function checarNet() {
  let ok = navigator.onLine;
  if (ok) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
    try { await fetch('https://www.gstatic.com/generate_204', { mode: 'no-cors', cache: 'no-store', signal: c.signal }); } catch (e) { ok = false; }
    clearTimeout(t);
  }
  REDE.net = ok; REDE.checado = true; marcaRede();
}
async function checarBt() {
  try { REDE.bt = !!(navigator.bluetooth && navigator.bluetooth.getAvailability && await navigator.bluetooth.getAvailability()); } catch (e) { REDE.bt = false; }
  marcaRede();
}
function marcaRede() {
  const w = $('#b-wifi'), b = $('#b-bt'); if (!w) return;
  w.innerHTML = icWifi(REDE.net); w.classList.toggle('sem', !REDE.net);
  w.title = REDE.net ? 'Internet: conectado' : (REDE.checado ? 'Sem internet' : 'Vendo se tem internet...'); w.setAttribute('aria-label', w.title);
  b.hidden = !REDE.bt;
  if (!$('#rede').hidden) desenharRede();
}
function desenharRede() {
  const p = $('#rede');
  p.innerHTML = `<div class="rede-l ${REDE.net ? 'ok' : 'erro'}">${icWifi(REDE.net)}<div><b>Internet</b><span>${REDE.net ? 'Conectado! O Ryan Navegador e o YouTube funcionam.' : 'Sem internet. O Ryan Navegador e o YouTube precisam de internet.'}</span></div></div>` +
    `<div class="rede-l ${REDE.bt ? 'ok' : 'nao'}">${icBt}<div><b>Bluetooth</b><span>${REDE.bt ? 'Este computador tem Bluetooth.' : 'Este computador não tem Bluetooth (ou ele está desligado).'}</span></div></div>`;
  p.append(bt('atualizar', 'Ver de novo', () => { REDE.checado = false; marcaRede(); checarNet(); checarBt(); }));
}
function montarRede() {
  if ($('#b-wifi')) return;
  const w = h('button', { class: 'bt-bandeja', id: 'b-wifi', type: 'button' }), b = h('button', { class: 'bt-bandeja', id: 'b-bt', type: 'button', title: 'Bluetooth: este computador tem', 'aria-label': 'Bluetooth', html: icBt, hidden: true });
  const p = h('div', { id: 'rede', hidden: true, role: 'dialog', 'aria-label': 'Internet e Bluetooth' });
  const abre = e => { e.stopPropagation(); if (p.hidden) { fecharMenu(); alternarNotif(false); desenharRede(); p.hidden = false; } else p.hidden = true; };
  w.onclick = abre; b.onclick = abre;
  ($('#b-sino') || $('#b-drive')).before(w, b);
  document.body.append(p);
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#rede, #b-wifi, #b-bt')) p.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !p.hidden) { p.hidden = true; e.stopPropagation(); } }, true);
  addEventListener('online', checarNet); addEventListener('offline', checarNet);
  marcaRede(); checarNet(); checarBt();
  setInterval(checarNet, CFG.batata ? 300000 : 120000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montarRede); else montarRede();
