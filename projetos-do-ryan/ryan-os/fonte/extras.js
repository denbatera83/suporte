/* =====================================================================
   RYAN OS — sininho (central de notificações com o histórico de avisos)
   e "Propriedades" (tamanho, data e onde o arquivo está).
   ===================================================================== */
// ---------- central de notificações ----------
const NOTIF = { lista: lerJSON('ryanos-avisos') || [], novas: 0 };
if (!Array.isArray(NOTIF.lista)) NOTIF.lista = [];
function guardarAviso(texto, tipo) {
  NOTIF.lista.unshift({ t: String(texto).slice(0, 300), tipo, q: Date.now() });
  NOTIF.lista.length = Math.min(NOTIF.lista.length, 60);
  try { localStorage.setItem('ryanos-avisos', JSON.stringify(NOTIF.lista)); } catch (e) {}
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
    NOTIF.lista = []; try { localStorage.removeItem('ryanos-avisos'); } catch (e) {} desenharNotif();
  }, '', 'Apagar o histórico')), lista);
  if (!NOTIF.lista.length) lista.append(h('div', { class: 'notif-vazio', text: 'Nenhuma notificação por enquanto.' }));
  for (const n of NOTIF.lista) {
    const d = new Date(n.q), hoje = d.toDateString() === new Date().toDateString();
    const quando = (hoje ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ') + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    lista.append(h('div', { class: 'notif-item ' + (n.tipo || 'info'), html: `<i></i><div><span>${esc(n.t)}</span><small>${esc(quando)}</small></div>` }));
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
