/* RYAN STATION · Configurar controle (scanner) — cada jogo tem a SUA configuração, com os nomes das ações daquele jogo
   O jogo diz quais ações tem em window.RS_CONTROLE = { jogo, titulo, acoes: [{ k, nome, tipo: 'botao' | 'gatilho' | 'eixo', dica }] } */
(() => {
  const orig = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
  try { localStorage.removeItem('rs-mapa'); for (const k of Object.keys(localStorage)) if (k.startsWith('rs-ctl:')) localStorage.removeItem(k); } catch (e) {}
  const cfg = () => window.RS_CONTROLE || { jogo: 'geral', titulo: 'JOGO', acoes: [] };
  let mapa = null, mapaJogo = null;
  function lerMapa() { const j = cfg().jogo; if (mapaJogo === j) return mapa; mapaJogo = j; try { mapa = JSON.parse(localStorage.getItem('rs-ctl2:' + j) || 'null'); } catch (e) { mapa = null; } return mapa; }
  function gravar(m) { mapa = m && Object.keys(m).length ? m : null; mapaJogo = cfg().jogo; try { if (mapa) localStorage.setItem('rs-ctl2:' + mapaJogo, JSON.stringify(mapa)); else localStorage.removeItem('rs-ctl2:' + mapaJogo); } catch (e) {} }
  const c01 = v => Math.min(1, Math.max(0, v));
  function valor(g, m) { if (m.hat !== undefined) { const v = g.axes[m.hat]; return v !== undefined && Math.abs(v) <= 1.02 && Math.abs(v - m.hv) < 0.15 ? 1 : 0; } if (m.b !== undefined) { const b = g.buttons[m.b]; return b ? Math.max(b.value || 0, b.pressed ? 1 : 0) : 0; }
    const v = g.axes[m.a]; if (v === undefined || Math.abs(v) > 1.05) return 0; if (m.r !== undefined) return c01((v - m.r) * m.s / Math.max(0.5, 1 - m.r * m.s)); return v * m.s; }
  // usados pelos jogos
  window.rsAplicar = (g, r) => { const m = lerMapa(); if (!m || !g) return r; for (const k in m) { if (m[k].eixo) continue; const v = valor(g, m[k]); r[k] = v > 0.5; if (k === 'LT') r.LTv = v; if (k === 'RT') r.RTv = v; } return r; };
  window.rsEixo = (g, k) => { const m = lerMapa(); if (!m || !m[k] || !g) return undefined; const v = valor(g, m[k]); return Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85; };
  window.rsBotaoNum = k => { const m = lerMapa(); return m && m[k] && m[k].b !== undefined ? m[k].b : null; };
  window.rsEnsinando = false;

  // ---------------- visual ----------------
  const css = document.createElement('style');
  css.textContent = `#rs-bt[hidden]{display:none!important}
#rs-bt{position:fixed;inset:0;z-index:2147483100;display:grid;place-items:center;background:radial-gradient(ellipse at 30% 10%,#16244e 0%,#070b1c 55%,#03050d 100%);font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#e8eeff;-webkit-font-smoothing:antialiased}
#rs-bt *{box-sizing:border-box}
#rs-bt .cx{width:min(96vw,980px);max-height:96vh;overflow:auto;display:grid;gap:14px;padding:20px 22px;background:linear-gradient(180deg,rgba(26,36,74,.92),rgba(12,17,38,.95));border:1px solid rgba(140,170,255,.22);border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.08)}
#rs-bt .top{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
#rs-bt .tt small{display:block;font-size:11px;letter-spacing:.28em;color:#7f93cf;font-weight:600}
#rs-bt .tt h2{margin:2px 0 0;font-size:24px;font-weight:700;letter-spacing:.02em}
#rs-bt .pad{display:flex;align-items:center;gap:10px;padding:8px 14px;border-radius:999px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);font-size:13px;font-weight:600}
#rs-bt .pad .dot{width:10px;height:10px;border-radius:50%;background:#ff5a5a;box-shadow:0 0 10px #ff5a5a}
#rs-bt .pad.on .dot{background:#3ddc84;box-shadow:0 0 12px #3ddc84;animation:rsp 1.6s ease-in-out infinite}
#rs-bt .pad small{color:#8a9bd0;font-weight:500}
@keyframes rsp{50%{box-shadow:0 0 2px #3ddc84}}
#rs-bt .grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:16px;align-items:start}
@media (max-width:760px){#rs-bt .grid{grid-template-columns:1fr}#rs-bt .col2{order:-1}}
#rs-bt .lista{display:grid;gap:6px}
#rs-bt .ac{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;text-align:left;font:600 14.5px inherit;font-family:inherit;padding:10px 12px;background:rgba(255,255,255,.04);color:#e8eeff;border:1px solid rgba(255,255,255,.08);border-radius:12px;cursor:pointer;transition:background .12s,border-color .12s,transform .12s}
#rs-bt .ac:hover{background:rgba(255,255,255,.08)}
#rs-bt .ac.s{background:rgba(79,209,255,.14);border-color:#4fd1ff;box-shadow:0 0 0 2px rgba(79,209,255,.25);transform:translateX(3px)}
#rs-bt .ac.on{background:rgba(61,220,132,.22);border-color:#3ddc84}
#rs-bt .ac .nm{display:flex;flex-direction:column;gap:2px}#rs-bt .ac .nm em{font-style:normal;font-size:11px;color:#ffcf5a;font-weight:600}
#rs-bt .chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font:700 12px "Segoe UI",system-ui,sans-serif;background:#0b1230;border:1px solid rgba(120,150,255,.35);color:#cfe0ff;white-space:nowrap}
#rs-bt .chip.pad0{color:#7f8cc8;border-style:dashed}
#rs-bt .chip b{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#4fd1ff;color:#04101e;font-size:11px}
#rs-bt .ac .bar{width:130px;height:10px;background:#0b1230;border-radius:6px;position:relative;overflow:hidden;border:1px solid rgba(255,255,255,.12)}
#rs-bt .ac .bar i{position:absolute;top:0;bottom:0;left:50%;background:linear-gradient(90deg,#4fd1ff,#3ddc84);border-radius:6px}
#rs-bt .ac .bar:after{content:"";position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(255,255,255,.35)}
#rs-bt .card{background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:14px}
#rs-bt svg.gp{width:100%;height:auto;display:block}
#rs-bt svg .k{fill:#1c2754;stroke:#5a6ab0;stroke-width:1.5;transition:fill .08s}
#rs-bt svg .k.on{fill:#4fd1ff;stroke:#c8f2ff;filter:drop-shadow(0 0 6px #4fd1ff)}
#rs-bt svg .k.ok{fill:#3ddc84;stroke:#d6ffe6;filter:drop-shadow(0 0 8px #3ddc84)}
#rs-bt svg .k.dica{stroke:#ffcf5a;stroke-width:2.5;animation:rsd 1s ease-in-out infinite}
@keyframes rsd{50%{stroke:#ffcf5a33}}
#rs-bt svg .lbl{fill:#9fb0e8;font:700 11px "Segoe UI",system-ui,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none}
#rs-bt svg .k.on+.lbl,#rs-bt svg .k.ok+.lbl{fill:#04101e}
#rs-bt .raw{display:grid;gap:8px;margin-top:10px}
#rs-bt .raw .bts{display:flex;flex-wrap:wrap;gap:4px}
#rs-bt .raw .bts span{min-width:26px;height:22px;display:grid;place-items:center;border-radius:6px;font:700 11px "Consolas",monospace;background:#0b1230;border:1px solid rgba(255,255,255,.1);color:#6d7cb6}
#rs-bt .raw .bts span.on{background:#4fd1ff;color:#04101e;border-color:#c8f2ff}
#rs-bt .raw .axs{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:5px}
#rs-bt .raw .ax{display:grid;grid-template-columns:34px 1fr 40px;gap:6px;align-items:center;font:600 11px "Consolas",monospace;color:#7f8cc8}
#rs-bt .raw .ax .t{height:8px;border-radius:4px;background:#0b1230;position:relative;overflow:hidden}
#rs-bt .raw .ax .t i{position:absolute;top:0;bottom:0;background:#4fd1ff}
#rs-bt .raw .ax.hat .t i{background:#ffcf5a}
#rs-bt .rotulo{font-size:11px;letter-spacing:.2em;color:#7f93cf;font-weight:700;margin:0 0 6px}
#rs-bt .scan{display:grid;justify-items:center;gap:10px;text-align:center;padding:18px 12px}
#rs-bt .radar{width:120px;height:120px;border-radius:50%;position:relative;border:2px solid rgba(79,209,255,.35);background:radial-gradient(circle,rgba(79,209,255,.12),transparent 65%)}
#rs-bt .radar:before,#rs-bt .radar:after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid #4fd1ff;opacity:0;animation:rsr 1.8s ease-out infinite}
#rs-bt .radar:after{animation-delay:.9s}
#rs-bt .radar i{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(79,209,255,.55),transparent 28%);animation:rsg 1.4s linear infinite}
#rs-bt .radar span{position:absolute;inset:0;display:grid;place-items:center;font-size:42px}
#rs-bt .radar.ok{border-color:#3ddc84;background:radial-gradient(circle,rgba(61,220,132,.35),transparent 70%)}#rs-bt .radar.ok i,#rs-bt .radar.ok:before,#rs-bt .radar.ok:after{display:none}
#rs-bt .radar.pausa{opacity:.5}
@keyframes rsr{0%{transform:scale(.6);opacity:.9}100%{transform:scale(1.35);opacity:0}}
@keyframes rsg{to{transform:rotate(360deg)}}
#rs-bt .pede{font-size:14px;color:#9fb0e8}
#rs-bt .acao{font-size:28px;font-weight:800;letter-spacing:.01em;line-height:1.1}
#rs-bt .acao.ok{color:#3ddc84}
#rs-bt .live{min-height:20px;font:600 13px "Consolas",monospace;color:#4fd1ff}
#rs-bt .aviso{min-height:18px;font-size:12.5px;color:#ffcf5a;font-weight:600}
#rs-bt .tempo{width:100%;height:4px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden}#rs-bt .tempo i{display:block;height:100%;background:#4fd1ff;transition:width .1s linear}
#rs-bt .prog{height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden}#rs-bt .prog i{display:block;height:100%;background:linear-gradient(90deg,#4fd1ff,#3ddc84)}
#rs-bt .passos{display:flex;gap:4px;flex-wrap:wrap}#rs-bt .passos span{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.12)}#rs-bt .passos span.f{background:#3ddc84}#rs-bt .passos span.a{background:#4fd1ff;box-shadow:0 0 8px #4fd1ff}
#rs-bt .linha{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
#rs-bt .bt2{font:700 14px "Segoe UI",system-ui,sans-serif;padding:11px 18px;border-radius:12px;background:rgba(255,255,255,.07);color:#e8eeff;border:1px solid rgba(255,255,255,.16);cursor:pointer;transition:background .12s}
#rs-bt .bt2:hover{background:rgba(255,255,255,.14)}
#rs-bt .bt2.p{background:linear-gradient(180deg,#5fd8ff,#2fa8e0);color:#04101e;border-color:#9fe6ff}
#rs-bt .bt2.s{box-shadow:0 0 0 3px #4fd1ff;transform:translateY(-1px)}
#rs-bt .dica{color:#7f8cc8;font-size:12px;text-align:center;line-height:1.5}
#rs-bt kbd{display:inline-block;padding:1px 6px;border-radius:5px;background:#0b1230;border:1px solid rgba(255,255,255,.18);font:700 11px "Segoe UI",sans-serif;color:#cfe0ff}
#rs-bt .calib{font-size:12px;color:#ffcf5a}`;
  const tela = document.createElement('div'); tela.id = 'rs-bt'; tela.hidden = true;
  const por = () => { document.head.appendChild(css); document.body.appendChild(tela); };
  if (document.body) por(); else addEventListener('DOMContentLoaded', por);

  // desenho do controle (SVG). Cada peça tem data-p = nome da peça
  const SVG = `<svg class="gp" viewBox="0 0 420 250" aria-hidden="true">
    <path d="M118 52 C80 52 52 64 40 100 C22 154 12 206 40 224 C64 240 88 214 108 186 C118 172 134 166 150 166 L270 166 C286 166 302 172 312 186 C332 214 356 240 380 224 C408 206 398 154 380 100 C368 64 340 52 302 52 Z" fill="#141d40" stroke="#3a4a8a" stroke-width="2"/>
    <rect class="k" data-p="LT" x="70" y="8" width="64" height="20" rx="8"/><text class="lbl" x="102" y="18">LT · L2</text>
    <rect class="k" data-p="RT" x="286" y="8" width="64" height="20" rx="8"/><text class="lbl" x="318" y="18">RT · R2</text>
    <rect class="k" data-p="LB" x="64" y="32" width="76" height="16" rx="8"/><text class="lbl" x="102" y="40">LB · L1</text>
    <rect class="k" data-p="RB" x="280" y="32" width="76" height="16" rx="8"/><text class="lbl" x="318" y="40">RB · R1</text>
    <g transform="translate(104 108)"><rect class="k" data-p="CIMA" x="-11" y="-36" width="22" height="26" rx="4"/><text class="lbl" x="0" y="-23">▲</text>
      <rect class="k" data-p="BAIXO" x="-11" y="10" width="22" height="26" rx="4"/><text class="lbl" x="0" y="23">▼</text>
      <rect class="k" data-p="ESQ" x="-36" y="-11" width="26" height="22" rx="4"/><text class="lbl" x="-23" y="0">◀</text>
      <rect class="k" data-p="DIR" x="10" y="-11" width="26" height="22" rx="4"/><text class="lbl" x="23" y="0">▶</text></g>
    <g transform="translate(316 108)"><circle class="k" data-p="Y" cx="0" cy="-26" r="13"/><text class="lbl" x="0" y="-26">△</text>
      <circle class="k" data-p="A" cx="0" cy="26" r="13"/><text class="lbl" x="0" y="26">✕</text>
      <circle class="k" data-p="X" cx="-26" cy="0" r="13"/><text class="lbl" x="-26" y="0">□</text>
      <circle class="k" data-p="B" cx="26" cy="0" r="13"/><text class="lbl" x="26" y="0">○</text></g>
    <rect class="k" data-p="SEL" x="168" y="92" width="30" height="14" rx="7"/><text class="lbl" x="183" y="116" style="font-size:9px">SELECT</text>
    <rect class="k" data-p="ST" x="222" y="92" width="30" height="14" rx="7"/><text class="lbl" x="237" y="116" style="font-size:9px">START</text>
    <circle class="k" data-p="HOME" cx="210" cy="68" r="10"/>
    <g transform="translate(156 152)"><circle class="k" data-p="L3" r="24"/><circle data-st="L" r="11" fill="#5a6ab0" stroke="#c8d4ff" stroke-width="1.5"/></g>
    <g transform="translate(264 152)"><circle class="k" data-p="R3" r="24"/><circle data-st="R" r="11" fill="#5a6ab0" stroke="#c8d4ff" stroke-width="1.5"/></g>
  </svg>`;
  // qual peça do desenho cada número de botão é (padrão e genérico)
  const PECA_STD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SEL', 'ST', 'L3', 'R3', 'CIMA', 'BAIXO', 'ESQ', 'DIR', 'HOME'];
  const PECA_GEN = ['Y', 'B', 'A', 'X', 'LB', 'RB', 'LT', 'RT', 'SEL', 'ST', 'L3', 'R3', 'CIMA', 'BAIXO', 'ESQ', 'DIR', 'HOME'];
  const pecaDoBotao = (g, i) => (g && g.mapping === 'standard' ? PECA_STD : PECA_GEN)[i];
  // sugestão de onde fica cada ação (só um brilho amarelo de dica)
  const SUGERE = { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', LT: 'LT', RT: 'RT', ST: 'ST', SEL: 'SEL', ESQ: 'ESQ', DIR: 'DIR', CIMA: 'CIMA', BAIXO: 'BAIXO', MX: 'L3', MY: 'L3', CX: 'R3', CY: 'R3' };
  const HAT = [[-1, '↑'], [-0.714, '↗'], [-0.428, '→'], [-0.143, '↘'], [0.143, '↓'], [0.428, '↙'], [0.714, '←'], [1, '↖']];
  const hatNome = v => { let m = HAT[0]; for (const h of HAT) if (Math.abs(h[0] - v) < Math.abs(m[0] - v)) m = h; return m[1]; };
  const hatPecas = v => { const n = hatNome(v); return { '↑': ['CIMA'], '↓': ['BAIXO'], '←': ['ESQ'], '→': ['DIR'], '↗': ['CIMA', 'DIR'], '↘': ['BAIXO', 'DIR'], '↙': ['BAIXO', 'ESQ'], '↖': ['CIMA', 'ESQ'] }[n] || []; };

  const pads = () => { try { return [...orig()].filter(Boolean); } catch (e) { return []; } };
  const foto = () => pads().map(g => ({ i: g.index, b: g.buttons.map(b => b.pressed || b.value > 0.5), a: [...g.axes] }));
  const parado = () => pads().every(g => !g.buttons.some(b => b.pressed || b.value > 0.5));
  let repouso = [];
  const restDe = (i, k) => { const r = repouso.find(x => x.i === i); return r && r.a[k] !== undefined ? r.a[k] : 0; };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nomePad = g => { if (!g) return ''; let n = g.id.replace(/\(.*?\)/g, '').replace(/Vendor:.*$/i, '').replace(/\s+/g, ' ').trim(); if (!n || /^[0-9a-f-]+$/i.test(n)) n = 'Controle'; if (n.length > 28) n = n.slice(0, 27) + '…'; return n; };
  const tipoPad = g => !g ? '' : g.mapping === 'standard' ? 'padrão (Xbox / PlayStation)' : 'genérico USB';
  // texto bonito do que está gravado para uma ação
  function chip(m) { if (!m) return '<span class="chip pad0">padrão do jogo</span>';
    if (m.hat !== undefined) return `<span class="chip">Direcional <b>${hatNome(m.hv)}</b></span>`;
    if (m.b !== undefined) { const p = pecaDoBotao(padAtivo(), m.b); const nome = { A: '✕ / A', B: '○ / B', X: '□ / X', Y: '△ / Y', LB: 'LB / L1', RB: 'RB / R1', LT: 'LT / L2', RT: 'RT / R2', ST: 'START', SEL: 'SELECT', L3: 'L3', R3: 'R3', CIMA: 'Direcional ↑', BAIXO: 'Direcional ↓', ESQ: 'Direcional ←', DIR: 'Direcional →', HOME: 'HOME' }[p];
      return `<span class="chip">${nome ? esc(nome) + ' ' : 'Botão '}<b>${m.b}</b></span>`; }
    if (m.eixo) return `<span class="chip">Analógico <b>${m.a}${m.s > 0 ? '+' : '−'}</b></span>`;
    return `<span class="chip">Gatilho <b>eixo ${m.a}</b></span>`; }
  const igual = (x, y) => x && y && ((x.b !== undefined && x.b === y.b) || (x.hat !== undefined && x.hat === y.hat && Math.abs(x.hv - y.hv) < 0.1) || (x.a !== undefined && x.a === y.a && x.s === y.s && !!x.eixo === !!y.eixo));
  function conflito(k, m, mp) { const A = cfg().acoes; for (const a of A) if (a.k !== k && mp && igual(mp[a.k], m)) return a.nome; return ''; }
  const PEDIDO = a => a.tipo === 'eixo' ? (a.dica || 'Empurre o analógico para a DIREITA') : a.tipo === 'gatilho' ? 'Aperte o GATILHO (ou um botão) que vai ser' : 'Aperte o botão que vai ser';

  let modo = '', sel = 0, novo = {}, fila = [], atual = -1, base = null, esperaSoltar = false, esperaT = 0, tPasso = 0, timer = 0, ant = {}, dirAnt = '', dirT = 0, ativo = -1, ultFoto = {}, calibT = 0, achado = null, achadoT = 0, rawPad = -1;
  const temPad = () => pads().length > 0;
  // controle "ativo" = o último que mexeu (ignora o controle fantasma dos receptores duplos)
  function padAtivo() { const l = pads(); if (!l.length) return null; for (const g of l) { const s = g.buttons.map(b => b.pressed || b.value > 0.5).join() + '|' + g.axes.map(v => v.toFixed(1)).join(); if (ultFoto[g.index] !== undefined && ultFoto[g.index] !== s) ativo = g.index; ultFoto[g.index] = s; }
    return l.find(g => g.index === ativo) || l[0]; }
  function soltou() { for (const p of foto()) { const b0 = (base || []).find(x => x.i === p.i); for (let i = 0; i < p.b.length; i++) if (p.b[i] && !(b0 && b0.b[i])) return false; for (let i = 0; i < p.a.length; i++) { const r = restDe(p.i, i); if (Math.abs(r) > 1.05) { if (Math.abs(p.a[i]) <= 1.02) return false; continue; } if (Math.abs(p.a[i]) > 1.05) continue; if (Math.abs(p.a[i] - r) > 0.35) return false; } } return true; }
  function agoraTxt() { const ps = []; for (const g of pads()) { g.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) ps.push('botão ' + i); }); g.axes.forEach((v, i) => { const r = restDe(g.index, i); if (Math.abs(r) > 1.05) { if (Math.abs(v) <= 1.02) ps.push('direcional ' + hatNome(v)); return; } if (Math.abs(v) <= 1.05 && Math.abs(v - r) > 0.45) ps.push('eixo ' + i + (v - r > 0 ? ' +' : ' −')); }); } return ps.slice(0, 3).join('   ·   '); }

  // cabeçalho com o status do controle
  const topo = (sub, titulo) => `<div class="top"><div class="tt"><small>${esc(sub)}</small><h2>${esc(titulo)}</h2></div><div class="pad" id="rsbt-pad"><i class="dot"></i><span></span></div></div>`;
  const painelPad = () => `<div class="card col2"><p class="rotulo">SCANNER DO CONTROLE</p>${SVG}<div class="raw" id="rsbt-raw"></div><div class="live" id="rsbt-live" style="margin-top:8px;text-align:center"></div></div>`;
  function atualizarTopo() { const el = document.getElementById('rsbt-pad'); if (!el) return; const g = padAtivo(), n = pads().length;
    el.classList.toggle('on', !!g); el.querySelector('span').innerHTML = g ? `${esc(nomePad(g))} <small>· ${tipoPad(g)}${n > 1 ? ' · ' + n + ' conectados' : ''}</small>` : 'Nenhum controle — ligue e aperte um botão nele'; }
  // monitor cru: todos os botões e eixos do controle ativo
  function atualizarRaw(g) { const box = document.getElementById('rsbt-raw'); if (!box) return;
    if (!g) { box.innerHTML = '<div class="dica">Esperando o controle… (aperte qualquer botão: alguns controles só "acordam" assim)</div>'; rawPad = -1; return; }
    if (rawPad !== g.index || box.dataset.n !== g.buttons.length + ':' + g.axes.length) { rawPad = g.index; box.dataset.n = g.buttons.length + ':' + g.axes.length;
      box.innerHTML = `<div class="bts">${g.buttons.map((_, i) => `<span data-rb="${i}">${i}</span>`).join('')}</div><div class="axs">${g.axes.map((_, i) => `<div class="ax" data-ra="${i}"><span>E${i}</span><span class="t"><i></i></span><span class="v">0.00</span></div>`).join('')}</div>`; }
    g.buttons.forEach((b, i) => { const el = box.querySelector(`[data-rb="${i}"]`); if (el) el.classList.toggle('on', b.pressed || b.value > 0.5); });
    g.axes.forEach((v, i) => { const el = box.querySelector(`[data-ra="${i}"]`); if (!el) return; const hat = Math.abs(restDe(g.index, i)) > 1.05; el.classList.toggle('hat', hat); const bar = el.querySelector('i');
      if (hat) { const on = Math.abs(v) <= 1.02; bar.style.left = '0'; bar.style.width = on ? '100%' : '0'; el.querySelector('.v').textContent = on ? hatNome(v) : '—'; }
      else { const x = Math.max(-1, Math.min(1, v)); bar.style.left = (x < 0 ? 50 + x * 50 : 50) + '%'; bar.style.width = Math.abs(x) * 50 + '%'; el.querySelector('.v').textContent = (v >= 0 ? '+' : '') + v.toFixed(2); } }); }
  // acende as peças do desenho
  function atualizarDesenho(g, dica) { const svg = tela.querySelector('svg.gp'); if (!svg) return; const on = new Set();
    if (g) { g.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) { const p = pecaDoBotao(g, i); if (p) on.add(p); } });
      g.axes.forEach((v, i) => { if (Math.abs(restDe(g.index, i)) > 1.05 && Math.abs(v) <= 1.02) hatPecas(v).forEach(p => on.add(p)); });
      const lt = g.buttons[6], rt = g.buttons[7]; if (lt && lt.value > 0.15) on.add('LT'); if (rt && rt.value > 0.15) on.add('RT');
      // analógicos
      const ax = g.axes, ok = i => ax[i] !== undefined && Math.abs(ax[i]) <= 1.05 ? ax[i] : 0;
      const rIdx = g.mapping === 'standard' ? [2, 3] : ax.length >= 6 ? [2, 5] : [2, 3];
      const L = svg.querySelector('[data-st="L"]'), R = svg.querySelector('[data-st="R"]');
      if (L) L.setAttribute('transform', `translate(${ok(0) * 12} ${ok(1) * 12})`); if (R) R.setAttribute('transform', `translate(${ok(rIdx[0]) * 12} ${ok(rIdx[1]) * 12})`); }
    const okP = achado && performance.now() - achadoT < 700 ? achado : null;
    svg.querySelectorAll('.k').forEach(el => { const p = el.dataset.p; el.classList.toggle('on', on.has(p)); el.classList.toggle('ok', p === okP); el.classList.toggle('dica', !!dica && p === dica && !on.has(p)); }); }

  function listar() { modo = 'lista'; const A = cfg().acoes, m = lerMapa() || {};
    tela.innerHTML = `<div class="cx">${topo('CONFIGURAR CONTROLE · SÓ DESTE JOGO', cfg().titulo)}
      <div class="grid"><div><p class="rotulo">AÇÕES DO JOGO</p><div class="lista">
      ${A.map((a, i) => { const c = m[a.k] && conflito(a.k, m[a.k], m); return `<button class="ac" type="button" data-i="${i}"><span class="nm">${esc(a.nome)}${c ? `<em>⚠ mesmo botão de: ${esc(c)}</em>` : ''}</span>${chip(m[a.k])}</button>`; }).join('')}
      </div></div>${painelPad()}</div>
      <div class="linha"><button class="bt2 p" type="button" data-x="tudo">▶ Configurar tudo</button><button class="bt2" type="button" data-x="teste">🔎 Testar</button><button class="bt2" type="button" data-x="padrao">↺ Voltar ao padrão</button><button class="bt2" type="button" data-x="sair">✓ Pronto</button></div>
      <div class="dica">Escolha uma ação para trocar só ela · Direcional ▲▼ para andar · qualquer botão (✕ ○ □ △) escolhe · <kbd>START</kbd> fecha · Teclado: <kbd>↑</kbd><kbd>↓</kbd> <kbd>ENTER</kbd> <kbd>ESC</kbd></div>
      <div class="calib" id="rsbt-cal" style="text-align:center"></div></div>`; marcar(); atualizarTopo(); }
  const itens = () => [...tela.querySelectorAll('.ac[data-i], .bt2')];
  function marcar() { itens().forEach((b, i) => b.classList.toggle('s', i === sel)); const b = itens()[sel]; if (b) b.scrollIntoView({ block: 'nearest' }); }
  function aprender(lista) { fila = lista.slice(); novo = Object.assign({}, lerMapa() || {}); proximo(); }
  function proximo() { atual = fila.shift(); if (atual === undefined) { gravar(novo); return testar(); } const A = cfg().acoes, a = A[atual], total = A.length; modo = 'aprender'; base = foto(); esperaSoltar = true; esperaT = performance.now(); tPasso = performance.now(); achado = null;
    tela.innerHTML = `<div class="cx">${topo('CONFIGURAR · PASSO ' + (atual + 1) + ' DE ' + total, cfg().titulo)}
      <div class="prog"><i style="width:${atual / total * 100}%"></i></div>
      <div class="passos">${A.map((_, i) => `<span class="${i < atual ? 'f' : i === atual ? 'a' : ''}"></span>`).join('')}</div>
      <div class="grid"><div class="card scan"><div class="radar" id="rsbt-radar"><i></i><span>🎮</span></div>
        <div class="pede">${PEDIDO(a)}</div><div class="acao" id="rsbt-big">${esc(a.nome)}</div>
        <div class="live" id="rsbt-st"></div><div class="aviso" id="rsbt-av"></div><div class="tempo"><i id="rsbt-t" style="width:100%"></i></div>
        <div class="linha"><button class="bt2" type="button" data-x="pular">Pular (deixa como está)</button><button class="bt2" type="button" data-x="lista">Voltar</button></div></div>
        ${painelPad()}</div>
      <div class="dica">O brilho amarelo no desenho é só uma sugestão: aperte o botão que VOCÊ quiser · <kbd>ESPAÇO</kbd> pula · <kbd>ESC</kbd> volta</div></div>`; atualizarTopo(); }
  function achou(m) { const a = cfg().acoes[atual]; const c = conflito(a.k, m, novo); novo[a.k] = m; gravar(novo);
    const big = document.getElementById('rsbt-big'), rd = document.getElementById('rsbt-radar'), av = document.getElementById('rsbt-av'), st = document.getElementById('rsbt-st');
    if (big) { big.classList.add('ok'); big.textContent = '✓ ' + a.nome; } if (rd) { rd.classList.add('ok'); rd.querySelector('span').textContent = '✓'; }
    if (st) st.innerHTML = 'Detectado: ' + chip(m); if (av) av.textContent = c ? '⚠ Esse botão também está em "' + c + '"' : '';
    const g = padAtivo(); achado = m.b !== undefined ? pecaDoBotao(g, m.b) : m.hat !== undefined ? hatPecas(m.hv)[0] : m.eixo ? 'L3' : 'LT'; achadoT = performance.now();
    try { const AC = window.__rsAC || (window.__rsAC = new (window.AudioContext || window.webkitAudioContext)()); [880, 1320].forEach((f, i) => { const o = AC.createOscillator(), gn = AC.createGain(), t = AC.currentTime + i * 0.07; o.type = 'sine'; o.frequency.value = f; gn.gain.setValueAtTime(0.06, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(gn); gn.connect(AC.destination); o.start(t); o.stop(t + 0.2); }); } catch (e) {}
    modo = 'espera'; setTimeout(proximo, c ? 1300 : 650); }
  function testar() { modo = 'teste'; sel = 0; const A = cfg().acoes, m = lerMapa() || {};
    tela.innerHTML = `<div class="cx">${topo('TESTE AO VIVO', cfg().titulo)}
      <div class="grid"><div><p class="rotulo">APERTE OS BOTÕES — A AÇÃO ACENDE</p><div class="lista">
      ${A.map(a => `<div class="ac" data-k="${a.k}" data-t="${a.tipo}"><span class="nm">${esc(a.nome)}</span>${a.tipo === 'eixo' ? '<span class="bar"><i></i></span>' : chip(m[a.k])}</div>`).join('')}
      </div></div>${painelPad()}</div>
      <div class="linha"><button class="bt2 p s" type="button" data-x="lista">✓ Voltar à lista</button></div><div class="dica"><kbd>START</kbd> ou <kbd>ESC</kbd> para voltar</div></div>`; atualizarTopo(); }
  function fechar() { clearInterval(timer); timer = 0; modo = ''; tela.hidden = true; setTimeout(() => { window.rsEnsinando = false; }, 300); }
  function abrir() { if (!tela.isConnected) por(); window.rsEnsinando = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
    tela.hidden = false; sel = 0; ant = { A: true, ST: true }; repouso = foto(); calibT = performance.now(); rawPad = -1; listar(); clearInterval(timer); timer = setInterval(ciclo, 30); }
  function padSimples() { const g = pads().find(p => p.buttons.some(b => b.pressed)) || padAtivo(); if (!g) return null; const p = i => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes;
    let d = ''; for (let i = 0; i < ax.length; i++) { const r = restDe(g.index, i); if (Math.abs(r) > 1.05 && Math.abs(ax[i]) <= 1.02) { const n = hatNome(ax[i]); if ('↑↗↖'.includes(n)) d = 'cima'; if ('↓↘↙'.includes(n)) d = 'baixo'; } }
    if (p(12) || (ax[1] || 0) < -0.6) d = 'cima'; if (p(13) || (ax[1] || 0) > 0.6) d = 'baixo';
    const n = window.rsBotaoNum && window.rsBotaoNum('ST'); return { g, d, A: p(0) || p(1) || p(2) || p(3), ST: p(n !== null && n !== undefined ? n : 9) }; }
  function ciclo() {
    const g = padAtivo(); atualizarTopo(); atualizarRaw(g);
    const a = modo === 'aprender' || modo === 'espera' ? cfg().acoes[atual] : null;
    atualizarDesenho(g, a ? SUGERE[a.k] : null);
    const live = document.getElementById('rsbt-live'); if (live) { const t = agoraTxt(); live.textContent = g ? (t ? '◉ ' + t : 'pronto · aperte algo no controle') : ''; }
    const cal = document.getElementById('rsbt-cal'); if (cal) cal.textContent = performance.now() - calibT < 900 && temPad() ? 'Calibrando os analógicos… não mexa no controle' : '';
    if (modo === 'lista' && parado()) { const f = foto(); if (f.every(p => p.a.every(v => Math.abs(v) > 1.05 || Math.abs(v) < 0.2))) repouso = f; }
    if (modo === 'lista' || modo === 'teste') { const s = padSimples(); if (!s) return;
      if (modo === 'lista') { if (s.d && (s.d !== dirAnt || dirT <= 0)) { const n = itens().length; sel = (sel + (s.d === 'baixo' ? 1 : n - 1)) % n; marcar(); dirT = s.d === dirAnt ? 4 : 10; } dirAnt = s.d; dirT--;
        if (s.A && !ant.A) { const b = itens()[sel]; if (b) b.click(); } if (s.ST && !ant.ST) fechar(); }
      else { const r = window.rsAplicar(s.g, {}); tela.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; if (el.dataset.t === 'eixo') { const v = window.rsEixo(s.g, k); const i = el.querySelector('i'); const x = v === undefined ? 0 : v; i.style.left = (x < 0 ? 50 + x * 50 : 50) + '%'; i.style.width = Math.abs(x) * 50 + '%'; el.classList.toggle('on', Math.abs(x) > 0.3); } else el.classList.toggle('on', !!r[k]); });
        if (s.ST && !ant.ST) listar(); }
      ant = { A: s.A, ST: s.ST }; return; }
    if (modo !== 'aprender') return;
    const stEl = document.getElementById('rsbt-st'), tEl = document.getElementById('rsbt-t'), rd = document.getElementById('rsbt-radar');
    if (stEl) stEl.textContent = !temPad() ? 'Ligue o controle e aperte um botão nele' : esperaSoltar ? 'solte tudo…' : 'procurando…';
    if (esperaSoltar) { if (soltou() || performance.now() - esperaT > 1200) { esperaSoltar = false; base = foto(); tPasso = performance.now(); if (rd) rd.classList.remove('pausa'); } else { if (rd) rd.classList.add('pausa'); return; } }
    const resta = 1 - (performance.now() - tPasso) / 12000; if (tEl) tEl.style.width = Math.max(0, resta * 100) + '%';
    if (resta <= 0) return proximo();
    for (const p of foto()) { const b0 = base.find(x => x.i === p.i); if (!b0) continue;
      if (a.tipo !== 'eixo') for (let i = 0; i < p.b.length; i++) if (p.b[i] && !b0.b[i]) return achou({ b: i });
      if (a.tipo === 'botao') for (let i = 0; i < p.a.length; i++) { const r = restDe(p.i, i); if (Math.abs(r) > 1.05 && Math.abs(b0.a[i]) > 1.05 && Math.abs(p.a[i]) <= 1.02) return achou({ hat: i, hv: p.a[i] }); }
      if (a.tipo !== 'botao') for (let i = 0; i < p.a.length; i++) { const r = restDe(p.i, i); if (Math.abs(r) > 1.05 || Math.abs(p.a[i]) > 1.05) continue; const d = p.a[i] - r; if (Math.abs(d) > 0.6) {
        if (a.tipo === 'eixo') return achou({ eixo: 1, a: i, s: Math.sign(d) }); return achou({ a: i, r: Math.abs(r) > 0.8 ? Math.sign(r) : 0, s: Math.sign(d) }); } } } }
  tela.addEventListener('click', e => { const ac = e.target.closest('.ac[data-i]'); if (ac) { sel = itens().indexOf(ac); return aprender([+ac.dataset.i]); } const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
    if (x === 'tudo') aprender(cfg().acoes.map((_, i) => i)); if (x === 'teste') testar(); if (x === 'padrao') { gravar(null); listar(); } if (x === 'sair') fechar(); if (x === 'lista') listar(); if (x === 'pular') proximo(); });
  addEventListener('keydown', e => { if (e.key === 'F2') { e.preventDefault(); tela.hidden ? abrir() : fechar(); return; } if (tela.hidden) return; e.stopImmediatePropagation();
    if (e.key === 'Escape') { modo === 'lista' ? fechar() : listar(); } if (e.key === ' ' && modo === 'aprender') { e.preventDefault(); proximo(); }
    if (modo === 'lista') { const n = itens().length; if (e.key === 'ArrowDown') { sel = (sel + 1) % n; marcar(); } if (e.key === 'ArrowUp') { sel = (sel + n - 1) % n; marcar(); } if (e.key === 'Enter') { e.preventDefault(); const b = itens()[sel]; if (b) b.click(); } } }, true);
  window.rsArrumarBotoes = abrir;
})();
