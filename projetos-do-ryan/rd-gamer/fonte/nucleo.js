'use strict';
/* =====================================================================
   RYAN OS — núcleo: ajudantes, configurações, ícones, janelas, barra,
   menu Iniciar, avisos, papel de parede e modo batata
   ===================================================================== */
const VERSAO = '1.0';
const SITE_JOGOS = 'https://denbatera83.github.io/suporte/';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, at, ...filhos) {
  const e = document.createElement(tag);
  if (at) for (const k in at) {
    const v = at[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f != null && f !== false) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return e;
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const espera = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ext = nome => { const i = nome.lastIndexOf('.'); return i > 0 ? nome.slice(i + 1).toLowerCase() : ''; };
const semExt = nome => { const i = nome.lastIndexOf('.'); return i > 0 ? nome.slice(0, i) : nome; };
function tamanhoTxt(n) {
  if (n == null || isNaN(n)) return '';
  const f = (v, c) => v.toFixed(c).replace('.', ',');
  if (n < 1024) return n + ' B';
  if (n < 1048576) return f(n / 1024, n < 10240 ? 1 : 0) + ' KB';
  if (n < 1073741824) return f(n / 1048576, 1) + ' MB';
  return f(n / 1073741824, 2) + ' GB';
}
function dataTxt(ms) { if (!ms) return ''; const d = new Date(ms); return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
const IMG = new Set('png jpg jpeg gif webp bmp svg ico avif jfif'.split(' '));
const AUD = new Set('mp3 ogg oga wav m4a aac flac opus weba'.split(' '));
const VID = new Set('mp4 webm ogv mov m4v mkv'.split(' '));
const TXT = new Set('txt md csv log json js css xml ini cfg conf bat sh py lua java c cpp h ts srt nfo inf yml yaml'.split(' '));
const HTMLX = new Set(['html', 'htm']);

// ---------- configurações (ficam guardadas no navegador) ----------
function lerJSON(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
const CFG = Object.assign({ batata: null, fundo: 'lua', nome: 'Ryan', vel: 1, trocarAB: false, mapa: null, vista: 'grade', ocultos: false }, lerJSON('rdgamer-cfg'));
function salvarCfg() { try { localStorage.setItem('rdgamer-cfg', JSON.stringify(CFG)); } catch (e) {} }

// ---------- IndexedDB (lembra o pendrive e a foto do papel de parede) ----------
let _db = null;
function idb() {
  if (_db) return _db;
  _db = new Promise((ok, erro) => {
    let r; try { r = indexedDB.open('rdgamer', 1); } catch (e) { erro(e); return; }
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
  _db.catch(() => {});
  return _db;
}
async function idbGet(k) {
  try { const db = await idb(); return await new Promise((ok, erro) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); }); }
  catch (e) { return undefined; }
}
async function idbSet(k, v) {
  try {
    const db = await idb();
    await new Promise((ok, erro) => { const t = db.transaction('kv', 'readwrite'); if (v === undefined) t.objectStore('kv').delete(k); else t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = () => erro(t.error); t.onabort = () => erro(t.error); });
    return true;
  } catch (e) { return false; }
}

// ---------- recados entre as partes do sistema ----------
const BUS = new EventTarget();
const emit = (n, d) => BUS.dispatchEvent(new CustomEvent(n, { detail: d }));
const on = (n, f) => BUS.addEventListener(n, e => f(e.detail));

// ---------- ícones coloridos (desenhados aqui dentro: não precisam de fontes de emoji) ----------
const IC = {
  logo: '<rect x="3.5" y="3.5" width="41" height="41" rx="11" fill="#0b0e16" style="stroke:var(--neon)" stroke-width="3"/><text x="24" y="31.5" text-anchor="middle" font-size="19" font-weight="900" font-family="Arial,DejaVu Sans,sans-serif" style="fill:var(--neon)">RD</text>',
  pendrive: '<rect x="13" y="16" width="22" height="29" rx="5" fill="#3f7cf0"/><rect x="13" y="16" width="22" height="7" rx="3" fill="#2a5fd6"/><rect x="17" y="3" width="14" height="14" rx="1.5" fill="#d3d9e6"/><rect x="19.5" y="7" width="3" height="3.5" fill="#7b869c"/><rect x="25.5" y="7" width="3" height="3.5" fill="#7b869c"/><circle cx="24" cy="34" r="4.5" fill="#9cc0ff"/>',
  pasta: '<path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e3a21a"/><path d="M4 18a2 2 0 0 1 2-2h36a2 2 0 0 1 2 2v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#ffc94a"/>',
  jogos: '<path d="M14 13h20c6 0 9 5 10 12l1 7c1 5-4 8-8 4l-4-4H15l-4 4c-4 4-9 1-8-4l1-7c1-7 4-12 10-12z" fill="#38c172"/><path d="M14 19v9M9.5 23.5h9" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="21" r="2.6" fill="#ffe066"/><circle cx="37" cy="26" r="2.6" fill="#ff7a7a"/>',
  html: '<rect x="4" y="6" width="40" height="36" rx="7" fill="#1f2b52"/><path d="M16 17l-7 7 7 7M32 17l7 7-7 7" stroke="#5fd0ff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 13l-6 22" stroke="#ffb84d" stroke-width="3.6" stroke-linecap="round"/>',
  notas: '<rect x="9" y="5" width="30" height="38" rx="3.5" fill="#ffe680"/><rect x="9" y="5" width="30" height="8" rx="3.5" fill="#f2a93b"/><path d="M14 20h20M14 26.5h20M14 33h13" stroke="#b08a2e" stroke-width="2.6" stroke-linecap="round"/>',
  desenho: '<path d="M24 5C13 5 5 13 5 23c0 9 7 15 14 15 3 0 3.5-3 2-5.5-1.4-2.6.6-5.5 4-5.5h6c7 0 12-4 12-10C43 11 35 5 24 5z" fill="#f4e3c8"/><circle cx="15" cy="20" r="3.6" fill="#ff5a5a"/><circle cx="21.5" cy="12.5" r="3.6" fill="#ffc83d"/><circle cx="30.5" cy="12.5" r="3.6" fill="#38c172"/><circle cx="36" cy="20.5" r="3.6" fill="#4d8dff"/>',
  calc: '<rect x="9" y="4" width="30" height="40" rx="6" fill="#2b3550"/><rect x="13" y="8" width="22" height="9" rx="2.5" fill="#9ef0c4"/><g fill="#6a7aa3"><rect x="13" y="21" width="6" height="5" rx="1.5"/><rect x="21" y="21" width="6" height="5" rx="1.5"/><rect x="13" y="28" width="6" height="5" rx="1.5"/><rect x="21" y="28" width="6" height="5" rx="1.5"/><rect x="13" y="35" width="6" height="5" rx="1.5"/><rect x="21" y="35" width="6" height="5" rx="1.5"/></g><rect x="29" y="21" width="6" height="19" rx="1.5" fill="#ff9f43"/>',
  musica: '<circle cx="24" cy="24" r="20" fill="#7c4dff"/><path d="M20 32V14l13-3.5v17" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="16.5" cy="32" r="4.2" fill="#fff"/><circle cx="29.5" cy="27.5" r="4.2" fill="#fff"/>',
  memoria: '<rect x="4" y="8" width="40" height="32" rx="8" fill="#22304f"/><path d="M11 31a13 13 0 0 1 26 0" stroke="#3a4a70" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M11 31a13 13 0 0 1 7-11.5" stroke="#43d17a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M24 31l-6.5-8" stroke="#ffc83d" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="31" r="3.2" fill="#ffc83d"/>',
  navegador: '<circle cx="24" cy="24" r="19" fill="#2f6fe0"/><path d="M9 20c6 3 11-3 17 1s8 9 14 6M12 34c5-4 10 1 15-2s6-8 11-6" stroke="#5fd18b" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="24" cy="24" rx="23" ry="8" transform="rotate(-25 24 24)" fill="none" stroke="#ffc83d" stroke-width="2.6"/><path d="M38 6l1.6 3.6L43 11l-3.4 1.4L38 16l-1.6-3.6L33 11l3.4-1.4z" fill="#fff"/>',
  sino: '<path d="M24 6c-7 0-12 5-12 12v8l-4 7h32l-4-7v-8c0-7-5-12-12-12z" fill="#ffc83d"/><path d="M19 37a5 5 0 0 0 10 0z" fill="#ffc83d"/><circle cx="24" cy="5" r="2.5" fill="#ffc83d"/>',
  escudo: '<path d="M24 4l17 6v12c0 11-7 19-17 23C14 41 7 33 7 22V10z" fill="#2fa865"/><path d="M24 4l17 6v12c0 11-7 19-17 23z" fill="#24924f"/><path d="M16 24l6 6 11-12" stroke="#fff" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  central: '<rect x="3.5" y="7.5" width="41" height="33" rx="9" fill="#0b0e16" style="stroke:var(--neon)" stroke-width="3"/><path d="M20 16.5l12 7.5-12 7.5z" style="fill:var(--neon)"/><path d="M38.5 4l1.4 3 3.1.4-2.3 2.1.6 3.1-2.8-1.6-2.8 1.6.6-3.1-2.3-2.1 3.1-.4z" fill="#ffd23d"/>',
  lixeira: '<path d="M12 15h24l-2.2 25.5a3 3 0 0 1-3 2.5H17.2a3 3 0 0 1-3-2.5z" fill="#7fa3d6"/><path d="M12 15h24l-.4 4.5H12.4z" fill="#5f84bd"/><rect x="8" y="9" width="32" height="6" rx="3" fill="#a9c4ec"/><rect x="19" y="5" width="10" height="5" rx="2.5" fill="#a9c4ec"/><g stroke="#4f72a8" stroke-width="2.4" stroke-linecap="round"><path d="M19 22v15"/><path d="M24 22v15"/><path d="M29 22v15"/></g>',
  lixeiraCheia: '<path d="M12 15h24l-2.2 25.5a3 3 0 0 1-3 2.5H17.2a3 3 0 0 1-3-2.5z" fill="#7fa3d6"/><path d="M14 13l6-7 5 4 4-5 6 8z" fill="#ffd36b"/><path d="M15 12.5l9-4.5 7 4.5z" fill="#f4f4f4"/><rect x="8" y="12" width="32" height="5" rx="2.5" fill="#a9c4ec"/><g stroke="#4f72a8" stroke-width="2.4" stroke-linecap="round"><path d="M19 22v15"/><path d="M24 22v15"/><path d="M29 22v15"/></g>',
  ajuda: '<circle cx="24" cy="24" r="20" fill="#2f9bff"/><path d="M18.5 18.5a5.6 5.6 0 1 1 7.8 5.2c-1.5.7-2.3 1.7-2.3 3.4v1.4" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round"/><circle cx="24" cy="35" r="2.4" fill="#fff"/>',
  config: '<circle cx="24" cy="24" r="13" fill="none" stroke="#9fb0d8" stroke-width="7" stroke-dasharray="5.2 4.4"/><circle cx="24" cy="24" r="10" fill="#9fb0d8"/><circle cx="24" cy="24" r="4.5" fill="#1b2338"/>',
  imagem: '<rect x="4" y="8" width="40" height="32" rx="4" fill="#4fb6ff"/><path d="M4 34l11-12 8 8 6-6 15 14v0a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#2e9c5e"/><circle cx="34" cy="17" r="4.2" fill="#ffe066"/>',
  video: '<rect x="4" y="9" width="40" height="30" rx="5" fill="#e0453a"/><path d="M20 17v14l12-7z" fill="#fff"/>',
  navegador: '<circle cx="24" cy="24" r="20" fill="#18a0c8"/><path d="M4 24h40M24 4c-6 6-8 13-8 20s2 14 8 20c6-6 8-13 8-20s-2-14-8-20z" stroke="#e8f8ff" stroke-width="2.4" fill="none"/><path d="M8 13h32M8 35h32" stroke="#e8f8ff" stroke-width="2.4"/>',
  batata: '<ellipse cx="24" cy="25" rx="19" ry="14" fill="#c8954f" transform="rotate(-12 24 25)"/><ellipse cx="22" cy="21" rx="13" ry="7" fill="#d9a865" transform="rotate(-12 22 21)"/><circle cx="15" cy="24" r="1.6" fill="#8a5f2c"/><circle cx="27" cy="20" r="1.4" fill="#8a5f2c"/><circle cx="31" cy="29" r="1.8" fill="#8a5f2c"/><circle cx="21" cy="31" r="1.3" fill="#8a5f2c"/>',
  pdf: '<path d="M11 3h18l11 11v29a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#eef2fa"/><path d="M29 3v9a2 2 0 0 0 2 2h9z" fill="#c3cbe0"/><rect x="5" y="25" width="30" height="13" rx="3" fill="#e0453a"/><text x="20" y="34.6" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" font-family="Arial,DejaVu Sans,sans-serif">PDF</text>'
};
const ic = (nome, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 48 48" aria-hidden="true">${IC[nome] || IC.pasta}</svg>`;
function icArquivo(nome, pasta) {
  if (pasta) return /^jogos?$/i.test(nome) ? ic('jogos') : ic('pasta');
  const e = ext(nome);
  if (e === 'url') return ic('navegador');
  if (IMG.has(e)) return ic('imagem');
  if (AUD.has(e)) return ic('musica');
  if (VID.has(e)) return ic('video');
  if (e === 'pdf') return ic('pdf');
  let cor = '#8a96b3';
  if (HTMLX.has(e)) cor = '#ff7a2f'; else if (TXT.has(e)) cor = '#4d8dff'; else if (/^(zip|rar|7z|gz|tar)$/.test(e)) cor = '#9a6cff'; else if (/^(exe|apk|msi|deb)$/.test(e)) cor = '#2fa865';
  const rot = (e || '?').slice(0, 4).toUpperCase();
  return `<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M11 3h18l11 11v29a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#eef2fa"/><path d="M29 3v9a2 2 0 0 0 2 2h9z" fill="#c3cbe0"/><rect x="5" y="25" width="30" height="13" rx="3" fill="${cor}"/><text x="20" y="34.6" text-anchor="middle" font-size="${rot.length > 3 ? 7.4 : 9}" font-weight="700" fill="#fff" font-family="Arial,DejaVu Sans,sans-serif">${esc(rot)}</text></svg>`;
}
// ícones de linha (botões)
const SI = {
  voltar: '<path d="M15 18l-6-6 6-6"/>', frente: '<path d="M9 18l6-6-6-6"/>', subir: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  atualizar: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  novaPasta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13h6"/>',
  novoArq: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/>',
  copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  recortar: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.2 16 19 4M15.8 16 5 4"/>',
  colar: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>',
  renomear: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  apagar: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  salvar: '<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>',
  abrir: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1"/><path d="M3 7v10a2 2 0 0 0 2 2h12l4-8H7l-4 8"/>',
  fechar: '<path d="M6 6l12 12M18 6 6 18"/>', min: '<path d="M5 13h14"/>', max: '<rect x="5" y="5" width="14" height="14" rx="1.5"/>',
  rest: '<rect x="4" y="8" width="12" height="12" rx="1.5"/><path d="M8 8V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3"/>',
  cheia: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', sairCheia: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pausa: '<rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/>',
  prox: '<path d="M5 4l10 8-10 8z" fill="currentColor"/><path d="M19 4v16"/>', ant: '<path d="M19 4 9 12l10 8z" fill="currentColor"/><path d="M5 4v16"/>',
  aleatorio: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  repetir: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>',
  desfazer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-4"/>', refazer: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h4"/>',
  pincel: '<path d="M18 3l3 3-9 9-3-3z"/><path d="M9 12c-3 0-5 2-5 5 0 1-1 2-2 2 2 2 7 2 9-1 1-1.5 1-3 1-3"/>',
  borracha: '<path d="M8 20h12M5 14l9-9 6 6-9 9H8z"/><path d="M10 9l6 6"/>',
  balde: '<path d="M5 11l7-7 8 8-7 7a2 2 0 0 1-3 0l-5-5a2 2 0 0 1 0-3z"/><path d="M5 12h14M20 16s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4z"/>',
  linha: '<path d="M5 19 19 5"/>', ret: '<rect x="4" y="6" width="16" height="12" rx="1"/>', circ: '<circle cx="12" cy="12" r="8"/>',
  texto: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', codigo: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  grade: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>', baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  olho: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', casa: '<path d="M3 11 12 4l9 7M5 10v10h14V10"/>',
  check: '<path d="M5 12l5 5 9-10"/>', girar: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', desligar: '<path d="M12 3v9"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/>',
  lupa: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',
  controle: '<path d="M6 8h12a4 4 0 0 1 4 4l-1 4a2.5 2.5 0 0 1-4.3 1.3L15 15H9l-1.7 2.3A2.5 2.5 0 0 1 3 16l-1-4a4 4 0 0 1 4-4z"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 13.5h.01"/>',
  teclado: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  pendrive: '<rect x="7" y="9" width="10" height="13" rx="2"/><path d="M9 9V3h6v6M11 5.5h.01M13 5.5h.01"/>',
  novaAba: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'
};
const si = n => `<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SI[n] || ''}</svg>`;
// botão pronto: bt('salvar', 'Salvar', () => ..., 'pri')
function bt(icone, texto, f, cls = '', titulo) {
  const b = h('button', { class: 'bt ' + cls + (texto ? '' : ' so-ic'), title: titulo || texto || '', type: 'button' });
  b.innerHTML = (icone ? si(icone) : '') + (texto ? `<span class="txt">${esc(texto)}</span>` : '');
  if (f) b.addEventListener('click', f);
  return b;
}

// ---------- avisos (mensagens que aparecem no canto) ----------
function aviso(texto, tipo = 'info', ms = 4000, botoes) {
  const a = h('div', { class: 'aviso ' + tipo, role: tipo === 'erro' ? 'alert' : 'status' });
  const t = h('div', { text: texto }); a.append(t);
  if (ms !== 0) try { guardarAviso(texto, tipo); } catch (e) {}
  if (botoes && botoes.length) a.append(h('div', { class: 'bts' }, botoes.map(([txt, f, cls]) => { const b = h('button', { class: 'bt ' + (cls || ''), text: txt, type: 'button' }); b.onclick = () => { fechar(); f(); }; return b; })));
  $('#avisos').append(a);
  let tm = null;
  const fechar = () => { clearTimeout(tm); a.remove(); };
  if (ms) tm = setTimeout(fechar, ms);
  a.addEventListener('click', e => { if (!e.target.closest('button') && ms) fechar(); });
  return { el: a, texto: s => { t.textContent = s; }, fechar };
}
function msgErro(e) {
  if (e && e.ryan) return e.message; // mensagem que já veio pronta do programa RD Gamer
  const n = e && e.name;
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'O navegador não deu permissão. Abra o pendrive de novo (botão "Abrir meu pendrive").';
  if (n === 'NotFoundError') return 'Não achei o arquivo ou a pasta. O pendrive foi tirado? Clique em Atualizar.';
  if (n === 'QuotaExceededError') return 'O pendrive está cheio! Apague alguma coisa para liberar espaço.';
  if (n === 'NoModificationAllowedError' || n === 'InvalidModificationError') return 'Esse arquivo não pode ser mudado agora (talvez esteja aberto em outro programa ou o pendrive esteja travado).';
  if (n === 'TypeMismatchError') return 'Já existe uma pasta ou arquivo com esse nome.';
  if (n === 'TypeError' && /fetch/i.test(e.message)) return 'Sem internet agora. Tente de novo quando a internet voltar.';
  return 'Ops, deu um erro: ' + ((e && e.message) || e);
}

// ---------- caixas de diálogo ----------
const MODAIS = [];
function dialogo({ titulo, texto, icone, conteudo, campo, botoes = [{ t: 'OK', v: true, pri: true }], cancelar = null, largo, foco }) {
  return new Promise(resolve => {
    const fundo = h('div', { class: 'modal' });
    const caixa = h('div', { class: 'dlg' + (largo ? ' largo' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo || 'Aviso' });
    if (titulo) caixa.append(h('h3', { html: (icone ? ic(icone) : '') + esc(titulo) }));
    if (texto) caixa.append(h('p', { text: texto }));
    if (conteudo) caixa.append(conteudo);
    let inp = null;
    if (campo) { inp = h('input', { class: 'campo', type: 'text', spellcheck: 'false', autocomplete: 'off' }); inp.value = campo.valor || ''; caixa.append(inp); }
    const fim = v => { fundo.remove(); const i = MODAIS.indexOf(api); if (i >= 0) MODAIS.splice(i, 1); resolve(v); };
    const valorDe = b => (b.v === 'campo' ? (inp ? inp.value : '') : b.v);
    const linha = h('div', { class: 'bts' });
    let primario = null;
    for (const b of botoes) {
      const el = h('button', { class: 'bt ' + (b.pri ? 'pri' : '') + (b.perigo ? ' perigo' : ''), text: b.t, type: 'button' });
      el.onclick = () => fim(valorDe(b));
      if (b.pri) primario = b;
      linha.append(el);
    }
    caixa.append(linha); fundo.append(caixa);
    fundo.addEventListener('pointerdown', e => { if (e.target === fundo) fim(cancelar); });
    caixa.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fim(cancelar); }
      else if (e.key === 'Enter' && primario && (e.target === inp || e.target === caixa)) { e.preventDefault(); fim(valorDe(primario)); }
    });
    caixa.tabIndex = -1;
    document.body.append(fundo);
    const api = { fechar: () => fim(cancelar), el: fundo };
    MODAIS.push(api);
    setTimeout(() => {
      if (foco) foco.focus();
      else if (inp) { inp.focus(); const v = inp.value, p = campo.selecionarNome && v.lastIndexOf('.') > 0 ? v.lastIndexOf('.') : v.length; inp.setSelectionRange(0, p); }
      else { const b = linha.querySelector('.pri') || linha.querySelector('button'); if (b) b.focus(); else caixa.focus(); }
    }, 20);
  });
}
const NOME_RUIM = /[\\/:*?"<>|]/;
async function perguntarNome(titulo, valor, selecionarNome = true) {
  for (;;) {
    const r = await dialogo({ titulo, campo: { valor, selecionarNome }, botoes: [{ t: 'Cancelar', v: null }, { t: 'OK', v: 'campo', pri: true }] });
    if (r == null) return null;
    const n = r.trim().replace(/[. ]+$/, '');
    if (!n) { aviso('O nome não pode ficar vazio.', 'erro'); valor = r; continue; }
    if (NOME_RUIM.test(n)) { aviso('O nome não pode ter estes sinais:  \\ / : * ? " < > |', 'erro', 6000); valor = r; continue; }
    return n;
  }
}
const confirmar = (titulo, texto, sim = 'Sim', perigo = false) => dialogo({ titulo, texto, botoes: [{ t: 'Cancelar', v: false }, { t: sim, v: true, pri: !perigo, perigo }], cancelar: false });

// ---------- janelas ----------
const AREA = () => $('#janelas');
const JANS = new Set();
let zTopo = 100, jAtiva = null, cascata = 0;
class Janela {
  constructor(o) {
    this.o = o; this.min = false; this.max = false;
    const area = AREA(), dw = area.clientWidth, dh = area.clientHeight;
    const w = Math.min(o.w || 720, dw - 16), hh = Math.min(o.h || 480, dh - 16);
    const x = Math.max(8, Math.round((dw - w) / 2 - 90 + cascata * 30)), y = Math.max(8, Math.round((dh - hh) / 2 - 50 + cascata * 30));
    cascata = (cascata + 1) % 6;
    this.el = h('div', { class: 'janela ' + (CFG.batata ? '' : 'abrindo ') + (o.classe || ''), role: 'dialog', 'aria-label': o.titulo });
    Object.assign(this.el.style, { left: Math.min(x, dw - w) + 'px', top: Math.min(y, dh - hh) + 'px', width: w + 'px', height: hh + 'px' });
    this.el.janela = this;
    const tb = h('div', { class: 'jt' });
    this.tIcone = h('span', { html: ic(o.icone) });
    this.tTitulo = h('div', { class: 'ti', text: o.titulo });
    const bMin = h('button', { class: 'jb', title: 'Minimizar', 'aria-label': 'Minimizar', html: si('min'), type: 'button' });
    this.bMax = h('button', { class: 'jb', title: 'Maximizar', 'aria-label': 'Maximizar', html: si('max'), type: 'button' });
    const bFechar = h('button', { class: 'jb fechar', title: 'Fechar', 'aria-label': 'Fechar', html: si('fechar'), type: 'button' });
    bMin.onclick = () => this.minimizar(); this.bMax.onclick = () => this.alternarMax(); bFechar.onclick = () => this.fechar();
    tb.append(this.tIcone, this.tTitulo, bMin, this.bMax, bFechar);
    tb.addEventListener('pointerdown', e => { if (!e.target.closest('.jb')) arrastar(e, this, 'mover'); });
    tb.addEventListener('dblclick', e => { if (!e.target.closest('.jb')) this.alternarMax(); });
    this.corpo = h('div', { class: 'jc' });
    this.el.append(tb, this.corpo);
    for (const d of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) { const r = h('div', { class: 'rz ' + d }); r.addEventListener('pointerdown', e => arrastar(e, this, d)); this.el.append(r); }
    this.el.addEventListener('pointerdown', () => this.focar(), true);
    this.el.addEventListener('animationend', () => this.el.classList.remove('abrindo'));
    area.append(this.el); JANS.add(this);
    this.tarefa = h('button', { class: 'tarefa', title: o.titulo, type: 'button', html: ic(o.icone) + `<span>${esc(o.titulo)}</span>` });
    this.tarefa.onclick = () => { if (this.min) this.restaurar(); else if (jAtiva === this) this.minimizar(); else this.focar(); };
    $('#tarefas').append(this.tarefa);
    if (o.max || dw < 640 || dh < 420) this.alternarMax(true);
    this.focar();
    fecharMenu();
  }
  titulo(t) { this.tTitulo.textContent = t; this.tarefa.querySelector('span').textContent = t; this.tarefa.title = t; this.el.setAttribute('aria-label', t); }
  focar() {
    if (this.min) { this.min = false; this.el.classList.remove('min'); this.tarefa.classList.remove('min'); }
    if (jAtiva !== this) {
      if (jAtiva) { jAtiva.el.classList.remove('ativa'); jAtiva.tarefa.classList.remove('ativa'); }
      jAtiva = this; this.el.style.zIndex = ++zTopo;
      this.el.classList.add('ativa'); this.tarefa.classList.add('ativa');
      if (this.o.aoFocar) this.o.aoFocar();
      emit('foco', this);
    }
  }
  minimizar() {
    this.min = true; this.el.classList.add('min'); this.tarefa.classList.add('min'); this.el.classList.remove('ativa'); this.tarefa.classList.remove('ativa');
    if (jAtiva === this) { jAtiva = null; focarTopo(); }
    if (document.fullscreenElement === this.el) document.exitFullscreen().catch(() => {});
    emit('foco', jAtiva);
  }
  restaurar() { this.focar(); }
  alternarMax(forca) {
    this.max = forca === undefined ? !this.max : forca;
    this.el.classList.toggle('max', this.max);
    this.bMax.innerHTML = si(this.max ? 'rest' : 'max'); this.bMax.title = this.max ? 'Restaurar' : 'Maximizar';
    if (!this.max) { // não deixa a janela fora da tela
      const a = AREA(), r = this.el;
      r.style.width = Math.min(parseFloat(r.style.width), a.clientWidth - 8) + 'px'; r.style.height = Math.min(parseFloat(r.style.height), a.clientHeight - 8) + 'px';
      r.style.left = clamp(parseFloat(r.style.left), 0, a.clientWidth - 120) + 'px'; r.style.top = clamp(parseFloat(r.style.top), 0, a.clientHeight - 40) + 'px';
    }
    if (this.o.aoMudarTamanho) setTimeout(() => this.o.aoMudarTamanho(), 0);
  }
  async fechar(forcar) {
    if (!forcar && this.o.antesFechar) { let ok = true; try { ok = await this.o.antesFechar(); } catch (e) {} if (ok === false) return false; }
    if (document.fullscreenElement === this.el) await document.exitFullscreen().catch(() => {});
    this.el.remove(); this.tarefa.remove(); JANS.delete(this);
    try { if (this.o.aoFechar) this.o.aoFechar(); } catch (e) {}
    if (jAtiva === this) { jAtiva = null; focarTopo(); }
    emit('fechou', this); emit('foco', jAtiva);
    return true;
  }
  telaCheia() {
    if (document.fullscreenElement === this.el) { document.exitFullscreen().catch(() => {}); return; }
    this.el.requestFullscreen().catch(() => aviso('O navegador não deixou usar a tela cheia agora.', 'erro'));
  }
}
function focarTopo() { let m = null; for (const j of JANS) if (!j.min && (!m || +j.el.style.zIndex > +m.el.style.zIndex)) m = j; if (m) m.focar(); }
function arrastar(e, j, modo) {
  if (e.button !== 0) return;
  if (modo !== 'mover' && j.max) return;
  e.preventDefault(); j.focar();
  const area = AREA().getBoundingClientRect();
  let r = j.el.getBoundingClientRect();
  let x0 = e.clientX, y0 = e.clientY;
  let L = r.left - area.left, T = r.top - area.top, W = r.width, H = r.height;
  let desmax = j.max && modo === 'mover', moveu = false;
  // o escudo só aparece quando o arrasto começa de verdade (senão o clique duplo na barra se perde)
  const esc_ = $('#escudo'), cursor = modo === 'mover' ? 'default' : getComputedStyle(e.target).cursor;
  if (modo !== 'mover') { esc_.hidden = false; esc_.style.cursor = cursor; }
  const mv = ev => {
    let dx = ev.clientX - x0, dy = ev.clientY - y0;
    if (!moveu && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!moveu) { esc_.hidden = false; esc_.style.cursor = cursor; }
    moveu = true;
    if (modo === 'mover') {
      if (desmax) { // tira do tamanho máximo e deixa a janela embaixo do mouse
        const frac = (x0 - r.left) / r.width; j.alternarMax(false); desmax = false;
        r = j.el.getBoundingClientRect(); W = r.width; H = r.height;
        L = x0 - area.left - frac * W; T = 0;
      }
      j.el.style.left = clamp(L + dx, -W + 90, area.width - 90) + 'px';
      j.el.style.top = clamp(T + dy, 0, area.height - 40) + 'px';
    } else {
      const minW = j.o.minW || 280, minH = j.o.minH || 170;
      let nl = L, nt = T, nw = W, nh = H;
      if (modo.includes('e')) nw = Math.max(minW, W + dx);
      if (modo.includes('s')) nh = Math.max(minH, H + dy);
      if (modo.includes('w')) { nw = Math.max(minW, W - dx); nl = L + W - nw; }
      if (modo.includes('n')) { nh = Math.max(minH, H - dy); nt = Math.max(0, T + H - nh); if (nt === 0) nh = T + H; }
      Object.assign(j.el.style, { left: nl + 'px', top: nt + 'px', width: nw + 'px', height: nh + 'px' });
      if (j.o.aoMudarTamanho) j.o.aoMudarTamanho();
    }
  };
  const up = ev => {
    document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
    esc_.hidden = true;
    if (modo === 'mover' && moveu && ev.clientY <= area.top + 2) j.alternarMax(true);
  };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}
// clique dentro de um jogo/página (iframe) também escolhe a janela
addEventListener('blur', () => setTimeout(() => {
  const a = document.activeElement; if (a && a.tagName === 'IFRAME') { const jEl = a.closest('.janela'); if (jEl && jEl.janela) jEl.janela.focar(); }
}, 0));
function janelaDoApp(id) { for (const j of JANS) if (j.o.app === id) return j; return null; }

// ---------- menu do botão direito ----------
let CTX = null;
function fecharCtx() { if (CTX) { CTX.remove(); CTX = null; } }
function menuCtx(x, y, itens) {
  fecharCtx();
  const m = h('div', { class: 'ctx', role: 'menu' });
  for (const it of itens) {
    if (!it) continue;
    if (it === '-') { m.append(h('hr')); continue; }
    const b = h('button', { class: it.perigo ? 'perigo' : '', role: 'menuitem', type: 'button', html: (it.ic ? si(it.ic) : '<span style="width:18px"></span>') + `<span>${esc(it.t)}</span>` });
    if (it.off) b.disabled = true;
    b.onclick = () => { fecharCtx(); it.f(); };
    m.append(b);
  }
  document.body.append(m); CTX = m;
  const r = m.getBoundingClientRect();
  m.style.left = clamp(x, 4, innerWidth - r.width - 4) + 'px';
  m.style.top = clamp(y, 4, innerHeight - r.height - 4) + 'px';
  const pb = m.querySelector('button:not([disabled])'); if (pb) pb.focus({ preventScroll: true });
}
document.addEventListener('pointerdown', e => { if (CTX && !CTX.contains(e.target)) fecharCtx(); if (!$('#menu').hidden && !e.target.closest('#menu,#b-iniciar')) fecharMenu(); }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (CTX) { fecharCtx(); e.preventDefault(); } else if (!$('#menu').hidden) { fecharMenu(); e.preventDefault(); } }
  if (CTX && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    const bs = $$('button:not([disabled])', CTX), i = bs.indexOf(document.activeElement);
    bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); e.preventDefault();
  }
});

// ---------- programas ----------
const APPS = {
  pendrive: { nome: 'Meu Pendrive', icone: 'pendrive', abrir: a => abrirExplorador(a) },
  central: { nome: 'Central de Jogos', icone: 'central', abrir: () => abrirCentral() },
  jogos: { nome: 'Meus Jogos', icone: 'jogos', abrir: () => abrirJogos() },
  html: { nome: 'Criador de HTML', icone: 'html', abrir: a => abrirCriador(a) },
  notas: { nome: 'Bloco de Notas', icone: 'notas', abrir: a => abrirNotas(a) },
  desenho: { nome: 'Desenho', icone: 'desenho', abrir: a => abrirDesenho(a) },
  calc: { nome: 'Calculadora', icone: 'calc', abrir: () => abrirCalc() },
  musica: { nome: 'Música', icone: 'musica', abrir: a => abrirMusica(a) },
  navegador: { nome: 'Ryan Navegador', icone: 'navegador', abrir: a => abrirNavegador(a) },
  lixeira: { nome: 'Lixeira', icone: 'lixeira', abrir: () => abrirLixeira() },
  escudo: { nome: 'Escudo do Ryan', icone: 'escudo', abrir: () => abrirEscudo() },
  memoria: { nome: 'Memória do Pendrive', icone: 'memoria', abrir: () => abrirMemoria() },
  config: { nome: 'Configurações', icone: 'config', abrir: () => abrirConfig() },
  ajuda: { nome: 'Ajuda', icone: 'ajuda', abrir: a => abrirAjuda(a) }
};
function abrirApp(id, arg) {
  fecharMenu();
  try { return APPS[id].abrir(arg); } catch (e) { console.error(e); aviso('Não deu para abrir ' + APPS[id].nome + ': ' + e.message, 'erro'); }
}

// ---------- área de trabalho ----------
// (a área de trabalho fica em arrastar.js: ícones livres, arquivos e arrastar)

// ---------- menu Iniciar ----------
function montarMenu() {
  const m = $('#menu'); m.innerHTML = '';
  m.append(h('div', { class: 'menu-topo', html: `${ic('logo')}<div><b>Olá, ${esc(CFG.nome || 'Ryan')}!</b><small>RD Gamer ${VERSAO}</small></div>` }));
  const grade = h('div', { class: 'menu-apps' });
  for (const id of Object.keys(APPS)) grade.append(h('button', { class: 'menu-app', type: 'button', html: ic(APPS[id].icone) + `<span>${esc(APPS[id].nome)}</span>`, onclick: () => abrirApp(id) }));
  m.append(grade);
  if (typeof montarBusca === 'function') montarBusca(m, grade);
  const pe = h('div', { class: 'menu-pe' });
  pe.append(
    bt(document.fullscreenElement ? 'sairCheia' : 'cheia', document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia', () => { fecharMenu(); alternarTelaCheia(); }),
    bt('check', CFG.batata ? 'Modo batata: ligado' : 'Modo batata: desligado', () => { mudarBatata(!CFG.batata); montarMenu(); }, CFG.batata ? 'on' : ''),
    bt('desligar', 'Desligar', () => { fecharMenu(); desligar(); }, 'perigo')
  );
  m.append(pe);
}
function abrirMenu() { montarMenu(); $('#menu').hidden = false; $('#b-iniciar').classList.add('aberto'); const b = $('#menu .menu-app'); if (b) b.focus({ preventScroll: true }); }
function fecharMenu() { const m = $('#menu'); if (m && !m.hidden) { m.hidden = true; $('#b-iniciar').classList.remove('aberto'); } }
function alternarMenu() { if ($('#menu').hidden) abrirMenu(); else fecharMenu(); }
// navegar no menu Iniciar com as setas do teclado
document.addEventListener('keydown', e => {
  const m = $('#menu'); if (m.hidden || !/^Arrow/.test(e.key)) return;
  const a = document.activeElement; if (!a || !m.contains(a) || a.tagName === 'INPUT') return;
  const naRes = !!a.closest('.menu-res'), naGrade = !!a.closest('.menu-apps');
  const lista = naRes ? $$('.menu-r', m) : naGrade ? $$('.menu-app', m) : $$('.menu-pe button', m);
  const i = lista.indexOf(a); if (i < 0) return;
  const passo = naRes ? { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key] : naGrade ? { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key] : { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 0, ArrowUp: -99 }[e.key];
  e.preventDefault();
  if (i + passo < 0 && e.key === 'ArrowUp') {
    if (!a.closest('.menu-pe')) { const c = $('.menu-busca', m); if (c) { c.focus(); return; } }
    const g = $$('.menu-app', m).filter(b => b.offsetParent).pop(); if (g) { g.focus(); return; }
  }
  if (i + passo >= lista.length && e.key === 'ArrowDown' && !a.closest('.menu-pe')) { const p = $('.menu-pe button', m); if (p) { p.focus(); return; } }
  lista[clamp(i + passo, 0, lista.length - 1)].focus();
});

// ---------- tela cheia ----------
function alternarTelaCheia() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => aviso('O navegador não deixou entrar em tela cheia. Aperte a tecla F11.', 'info', 5000));
}
document.addEventListener('fullscreenchange', () => {
  const b = $('#b-cheia'), c = !!document.fullscreenElement || !!window.__cheiaNativa;
  b.innerHTML = si(c ? 'sairCheia' : 'cheia'); b.title = c ? 'Sair da tela cheia' : 'Tela cheia'; b.setAttribute('aria-label', b.title);
});

// ---------- modo batata ----------
function mudarBatata(v, quieto) {
  CFG.batata = !!v; salvarCfg();
  document.body.classList.toggle('batata', CFG.batata);
  const b = $('#b-batata'); b.classList.toggle('on', CFG.batata); b.title = CFG.batata ? 'Modo batata ligado (clique para desligar)' : 'Modo batata desligado (clique para ligar)'; b.setAttribute('aria-label', b.title);
  desenharFundo();
  emit('batata', CFG.batata);
  if (!quieto) aviso(CFG.batata ? 'Modo batata ligado: sem efeitos pesados, para o computador fraco ficar rápido.' : 'Modo batata desligado: efeitos bonitos de volta.', 'ok');
}

// ---------- relógio ----------
function relogio() {
  const d = new Date();
  $('#hora').textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('#data').textContent = d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
  $('#relogio').title = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

// ---------- papel de parede (desenhado na hora, não pesa no arquivo) ----------
function sorte(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function estrelas(g, W, H, R, n, alturaMax = 1) {
  const k = Math.max(1, W / 1400);
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H * alturaMax, grande = R() < 0.06, r = (grande ? 0.9 + R() * 1.2 : 0.35 + R() * 0.7) * k;
    const tom = R(); g.fillStyle = `rgba(${tom < 0.15 ? '255,225,200' : tom < 0.3 ? '200,220,255' : '255,255,255'},${0.35 + R() * 0.65})`;
    if (r < 0.9) g.fillRect(x, y, r * 1.6, r * 1.6); else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
}
function terra(g, cx, cy, r, R) {
  const brilho = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.4);
  brilho.addColorStop(0, 'rgba(90,160,255,.45)'); brilho.addColorStop(1, 'rgba(90,160,255,0)');
  g.fillStyle = brilho; g.beginPath(); g.arc(cx, cy, r * 1.4, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
  const mar = g.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r);
  mar.addColorStop(0, '#5fb2ff'); mar.addColorStop(1, '#0b3a8c'); g.fillStyle = mar; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 3 ? '#3f9b4f' : '#a98a52';
    g.beginPath(); g.ellipse(cx + (R() - 0.5) * r * 1.5, cy + (R() - 0.5) * r * 1.5, r * (0.12 + R() * 0.3), r * (0.07 + R() * 0.18), R() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) { g.lineWidth = r * (0.03 + R() * 0.05); g.beginPath(); const a = R() * 6.3; g.arc(cx + (R() - 0.5) * r, cy + (R() - 0.5) * r, r * (0.2 + R() * 0.6), a, a + 0.5 + R()); g.stroke(); }
  const noite = g.createLinearGradient(cx - r * 0.3, cy - r * 0.3, cx + r, cy + r);
  noite.addColorStop(0.35, 'rgba(2,4,15,0)'); noite.addColorStop(0.75, 'rgba(2,4,15,.92)');
  g.fillStyle = noite; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  g.restore();
}
const FUNDOS = {
  lua: { nome: 'Lua', f(g, W, H, R) {
    const ceu = g.createLinearGradient(0, 0, 0, H); ceu.addColorStop(0, '#01020a'); ceu.addColorStop(0.7, '#0b1433'); g.fillStyle = ceu; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) { const nx = W * (0.2 + i * 0.25), ny = H * (0.15 + i * 0.12), nr = W * 0.25; const n = g.createRadialGradient(nx, ny, 0, nx, ny, nr); n.addColorStop(0, 'rgba(90,110,200,.10)'); n.addColorStop(1, 'rgba(90,110,200,0)'); g.fillStyle = n; g.fillRect(0, 0, W, H); }
    estrelas(g, W, H, R, Math.min(1100, W * H / 2200), 0.78);
    terra(g, W * 0.77, H * 0.23, Math.min(W, H) * 0.085, R);
    const y0 = H * 0.7;
    g.beginPath(); g.moveTo(0, y0 + H * 0.02); g.bezierCurveTo(W * 0.3, y0 - H * 0.045, W * 0.7, y0 + H * 0.035, W, y0 - H * 0.01); g.lineTo(W, H); g.lineTo(0, H); g.closePath();
    const chao = g.createLinearGradient(0, y0 - H * 0.04, 0, H); chao.addColorStop(0, '#b1b6c0'); chao.addColorStop(0.35, '#7c818b'); chao.addColorStop(1, '#3a3e47');
    g.fillStyle = chao; g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 46; i++) {
      const p = R(), y = y0 + H * 0.02 + p * p * (H - y0), perto = (y - y0) / (H - y0);
      const x = R() * W, rw = (0.012 + R() * 0.045) * W * (0.35 + perto), rh = rw * (0.22 + perto * 0.22);
      const cr = g.createRadialGradient(x, y - rh * 0.3, rw * 0.1, x, y, rw);
      cr.addColorStop(0, 'rgba(45,48,56,.75)'); cr.addColorStop(0.85, 'rgba(70,74,84,.35)'); cr.addColorStop(1, 'rgba(70,74,84,0)');
      g.fillStyle = cr; g.beginPath(); g.ellipse(x, y, rw, rh, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(235,238,245,.32)'; g.lineWidth = Math.max(1, rh * 0.12); g.beginPath(); g.ellipse(x, y, rw, rh, 0, 0.15, Math.PI - 0.15); g.stroke();
    }
    for (let i = 0; i < 120; i++) { const y = y0 + R() * (H - y0), x = R() * W, s = (1 + R() * 3) * (0.4 + (y - y0) / (H - y0)) * W / 1400; g.fillStyle = 'rgba(40,42,50,.55)'; g.beginPath(); g.ellipse(x, y, s * 1.6, s, 0, 0, 7); g.fill(); }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = Math.max(1, W / 1400);
    g.beginPath(); g.moveTo(0, y0 + H * 0.02); g.bezierCurveTo(W * 0.3, y0 - H * 0.045, W * 0.7, y0 + H * 0.035, W, y0 - H * 0.01); g.stroke();
    // bandeirinha do Ryan
    const fx = W * 0.16, fy = y0 + H * 0.075, fs = Math.min(W, H) * 0.06;
    g.strokeStyle = '#d9dde6'; g.lineWidth = Math.max(1.5, fs * 0.05); g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - fs * 1.6); g.stroke();
    g.fillStyle = '#2f6fe0'; g.fillRect(fx, fy - fs * 1.6, fs * 1.1, fs * 0.7);
    g.fillStyle = '#ffc83d'; g.font = `800 ${fs * 0.5}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('R', fx + fs * 0.55, fy - fs * 1.25);
    g.fillStyle = 'rgba(30,32,40,.5)'; g.beginPath(); g.ellipse(fx + fs * 0.3, fy + fs * 0.05, fs * 0.6, fs * 0.08, 0, 0, 7); g.fill();
  } },
  terra: { nome: 'Planeta Terra', f(g, W, H, R) {
    g.fillStyle = '#020309'; g.fillRect(0, 0, W, H);
    estrelas(g, W, H, R, Math.min(900, W * H / 2600), 0.75);
    terra(g, W * 0.62, H * 1.32, Math.max(W, H) * 0.62, R);
  } },
  galaxia: { nome: 'Galáxia', f(g, W, H, R) {
    g.fillStyle = '#05030f'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    const nb = [[0.3, 0.35, 0.45, '120,40,200'], [0.65, 0.55, 0.4, '30,120,220'], [0.5, 0.75, 0.35, '220,60,140'], [0.8, 0.2, 0.25, '60,200,200']];
    for (const [x, y, r, c] of nb) { const gr = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r); gr.addColorStop(0, `rgba(${c},.45)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
    estrelas(g, W, H, R, Math.min(1400, W * H / 1500), 1);
  } },
  azul: { nome: 'Azul calmo', f(g, W, H) {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0f2a5c'); gr.addColorStop(1, '#2366c9'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const l = g.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, W * 0.6); l.addColorStop(0, 'rgba(255,255,255,.18)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  } }
};
let fotoFundo = null;
async function desenharFundo() {
  const c = $('#fundo'), dpr = CFG.batata ? 0.75 : Math.min(devicePixelRatio || 1, 1.5);
  const W = Math.max(1, Math.round(innerWidth * dpr)), H = Math.max(1, Math.round(innerHeight * dpr));
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  $('#meteoro').hidden = CFG.fundo === 'gamer' || CFG.fundo === 'azul' || CFG.fundo === 'foto';
  if (CFG.fundo === 'foto') {
    try {
      if (!fotoFundo) { const b = await idbGet('fundo-foto'); if (b) fotoFundo = await createImageBitmap(b); }
      if (fotoFundo) { const s = Math.max(W / fotoFundo.width, H / fotoFundo.height), w = fotoFundo.width * s, hh = fotoFundo.height * s; g.drawImage(fotoFundo, (W - w) / 2, (H - hh) / 2, w, hh); return; }
    } catch (e) {}
  }
  (FUNDOS[CFG.fundo] || FUNDOS.lua).f(g, W, H, sorte(7));
}
async function usarFotoDeFundo(arquivo) {
  try { fotoFundo = await createImageBitmap(arquivo); await idbSet('fundo-foto', arquivo); CFG.fundo = 'foto'; salvarCfg(); desenharFundo(); aviso('Papel de parede trocado!', 'ok'); emit('fundo'); }
  catch (e) { aviso('Não consegui usar essa imagem como papel de parede.', 'erro'); }
}
let tmFundo = null;
addEventListener('resize', () => { clearTimeout(tmFundo); tmFundo = setTimeout(desenharFundo, 250); });

// ---------- desligar ----------
function desligar() {
  const sujos = [...JANS].filter(j => j.o.sujo && j.o.sujo());
  const fim = () => {
    for (const j of [...JANS]) j.fechar(true);
    if (window.ryanNativo) { window.ryanNativo.sair(); return; } // programa RD Gamer: fecha de verdade
    const d = h('div', { id: 'desligado' }, h('div', null, h('span', { html: ic('logo') }), h('h1', { text: `Até logo, ${CFG.nome || 'Ryan'}!` }), h('p', { text: 'Pode desligar o computador. Para fechar o navegador, aperte Alt + F4.' }), bt('desligar', 'Ligar de novo', () => location.reload(), 'pri grande')));
    d.querySelector('svg').style.cssText = 'width:90px;height:90px';
    document.body.append(d);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  if (!sujos.length) return fim();
  confirmar('Desligar?', `Tem ${sujos.length} arquivo(s) que ainda não foram salvos. Se desligar agora, as mudanças vão sumir.`, 'Desligar mesmo assim', true).then(ok => { if (ok) fim(); });
}
addEventListener('beforeunload', e => { if ([...JANS].some(j => j.o.sujo && j.o.sujo())) { e.preventDefault(); e.returnValue = ''; } });

// ---------- atalhos de teclado ----------
document.addEventListener('keydown', e => {
  if (MODAIS.length) return;
  const emCampo = e.target.closest && e.target.closest('input, textarea, [contenteditable]');
  if (jAtiva && jAtiva.o.teclas && jAtiva.el.contains(document.activeElement === document.body ? jAtiva.el : e.target)) { if (jAtiva.o.teclas(e, !!emCampo) === true) { e.preventDefault(); return; } }
  if (e.key === 'Meta' || (e.ctrlKey && e.key === 'Escape')) { alternarMenu(); e.preventDefault(); }
});
