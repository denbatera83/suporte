
// =================== MOCHILA, FABRICADOR, SCANNER, PDA, OBJETIVOS, MENU, SALVAR E O LAÇO DO JOGO ===================
const INV = {}, EQUIP = new Set(), ESC = new Set(), FRAGS_OK = { bolha: 0, construtor: 0, tanque: 0, orca: 0 }, BIOMAS_VISTOS = new Set();
let ACHOU_CRISTAL = false, OBJ_I = 0; TORRE.colocados = 0;
const FRAG_PRECISA = { bolha: 3, construtor: 2, tanque: 2, orca: 3 };
const NOME_FRAG = { bolha: 'Bolha', construtor: 'Construtor', tanque: 'Tanque gigante', orca: 'ORCA' };
function tem(custo) { return custo.every(([k, n]) => (INV[k] || 0) >= n); }
function gastar(custo) { for (const [k, n] of custo) { INV[k] -= n; if (INV[k] <= 0) delete INV[k]; } }
function dar(k, n = 1, calado) { INV[k] = (INV[k] || 0) + n; if (!calado) msg(`+${n} ${ITENS[k].ic} ${ITENS[k].nome}`); if (k === 'cristal' && !ACHOU_CRISTAL) { ACHOU_CRISTAL = true; grande('🔷 Cristal-luz! Nova receita liberada', 3); } }

const FAB = {
  vidro: { custo: [['quartzo', 2]], da: 'vidro' }, fio: { custo: [['cobre', 2]], da: 'fio' }, bateria: { custo: [['cobre', 2], ['fibra', 1]], da: 'bateria' }, placa: { custo: [['titanio', 2]], da: 'placa' },
  barra: { custo: [['fruta', 1], ['fibra', 1]], da: 'barra' }, kit: { custo: [['fibra', 2], ['fruta', 1]], da: 'kit' },
  tanque: { nome: 'Tanque de ar', ic: '🫁', txt: 'Dobra o seu oxigênio (90 segundos).', custo: [['titanio', 3], ['vidro', 1]], equip: true },
  nadadeiras: { nome: 'Nadadeiras', ic: '🦶', txt: 'Nade 30% mais rápido.', custo: [['fibra', 3], ['prata', 1]], equip: true },
  tanqueG: { nome: 'Tanque gigante', ic: '🛢️', txt: 'Oxigênio para 135 segundos!', custo: [['titanio', 4], ['vidro', 2], ['prata', 2]], equip: true, precisa: 'tanque' },
  construtor: { nome: 'Construtor', ic: '🛠️', txt: 'Ferramenta para construir bases no fundo do mar.', custo: [['bateria', 1], ['fio', 1], ['titanio', 2]], equip: true, precisa: 'construtor' },
  bolha: { nome: 'Bolha', ic: '🫧', txt: 'Mini-submarino rápido para 1 pessoa. Vai até 200 m.', custo: [['placa', 2], ['vidro', 2], ['bateria', 1], ['fio', 1]], veiculo: true, precisa: 'bolha' },
  orca: { nome: 'ORCA', ic: '🐋', txt: 'Submarino GIGANTE de 40 m: camas, aquário e fabricador. Vai até 300 m!', custo: [['placa', 4], ['vidro', 3], ['bateria', 2], ['fio', 2], ['prata', 2]], veiculo: true, precisa: 'orca' },
  modProf: { nome: 'Módulo de profundidade', ic: '🔷', txt: 'A Bolha vai até 400 m e a Orca até 500 m.', custo: [['cristal', 2], ['placa', 1]], equip: true, precisa: 'cristal' },
};
const infoFab = id => { const f = FAB[id]; return f.da ? { nome: ITENS[f.da].nome, ic: ITENS[f.da].ic, txt: ITENS[f.da].comida ? 'Comida: +' + ITENS[f.da].comida : ITENS[f.da].cura ? 'Cura: +' + ITENS[f.da].cura : 'Material para fabricar' } : f; };
const liberado = id => { const p = FAB[id].precisa; return !p || (p === 'cristal' ? ACHOU_CRISTAL : FRAGS_OK[p] >= FRAG_PRECISA[p]); };
function aplicarEquip() { JOG.o2max = EQUIP.has('tanqueG') ? 135 : EQUIP.has('tanque') ? 90 : 45; JOG.nadadeiras = EQUIP.has('nadadeiras'); if (BOLHA) BOLHA.lim = EQUIP.has('modProf') ? 400 : 200; if (ORCA) ORCA.lim = EQUIP.has('modProf') ? 500 : 300; }
function lugarLivre(raio, fundoMin) { for (let k = 0; k < 60; k++) { const a = rnd(0, 6.28), r = rnd(raio, raio + 30), x = clamp(JOG.pos.x + Math.cos(a) * r, -LIM + 30, LIM - 30), z = clamp(JOG.pos.z + Math.sin(a) * r, -LIM + 30, LIM - 30), h = altura(x, z);
    if (h > -fundoMin || Math.hypot(x, z) < raio) continue; if (BASE.some(m => Math.hypot(m.x - x, m.z - z) < raio + 6)) continue; return V3(x, Math.min(-4, h + fundoMin * 0.5), z); } return V3(JOG.pos.x + 20, -8, JOG.pos.z); }
function fabricar(id) { const f = FAB[id], I = infoFab(id); if (!liberado(id) || !tem(f.custo)) { SOM.alerta(); return; } if (f.equip && EQUIP.has(id)) return; if (id === 'bolha' && BOLHA || id === 'orca' && ORCA) { msg('Você já tem esse submarino!'); return; }
  gastar(f.custo); SOM.fabricar();
  if (f.da) dar(f.da, 1); else if (f.equip) { EQUIP.add(id); aplicarEquip(); grande(I.ic + ' ' + I.nome + '!', 2.5); }
  else if (id === 'bolha') { criarBolha(lugarLivre(8, 6)); aplicarEquip(); grande('🫧 A Bolha está pronta lá fora!', 3); }
  else if (id === 'orca') { criarOrca(lugarLivre(28, 16)); aplicarEquip(); grande('🐋 A ORCA está pronta lá fora!', 3.5); msg('PDA: A ORCA apareceu perto de você. Procure a escotilha embaixo dela!'); }
  verObjetivos(); desenharPDA(); }
function usarItem(k) { const I = ITENS[k]; if (I.comida) { JOG.fome = Math.min(100, JOG.fome + I.comida); gastar([[k, 1]]); tom(300, 0.12, 'triangle', 0.1); tom(220, 0.12, 'triangle', 0.1, null, 0.1); msg('Nham! ' + I.ic); }
  else if (I.cura) { JOG.vida = Math.min(100, JOG.vida + I.cura); gastar([[k, 1]]); SOM.pegar(); msg('Curado! 🩹'); } desenharPDA(); }

// ---------- objetivos ----------
const OBJETIVOS = [
  { txt: 'Saia da cápsula, pegue titânio e quartzo e fabrique um Tanque de ar 🫁 no fabricador da cápsula.', ok: () => EQUIP.has('tanque') },
  { txt: 'Escaneie 3 bichos diferentes: segure SCAN olhando para eles.', ok: () => [...ESC].filter(e => e !== 'torre').length >= 3 },
  { txt: 'Ache a nave que caiu e escaneie 3 pedaços da Bolha 🫧.', ok: () => FRAGS_OK.bolha >= 3, alvo: () => NAVE },
  { txt: 'Fabrique a Bolha (mini-submarino) num fabricador.', ok: () => !!BOLHA },
  { txt: 'Escaneie 2 pedaços do Construtor 🛠️ na nave, fabrique ele e construa uma Sala 🏠.', ok: () => BASE.some(m => m.tipo === 'sala'), alvo: () => FRAGS_OK.construtor < 2 ? NAVE : null },
  { txt: 'Vá até a Fenda Profunda e escaneie a Serpente-lanterna (cuidado!).', ok: () => ESC.has('serpente'), alvo: () => FENDA },
  { txt: 'Pegue Cristais-luz 🔷, faça o Módulo de profundidade e leve 3 cristais até a Torre Antiga no fundo da Fenda.', ok: () => TORRE.ativa, alvo: () => TORRE },
  { txt: 'Você zerou! Continue explorando, construa bases e pilote a ORCA 🐋.', ok: () => false },
];
const EXTRA = { txt: 'EXTRA: escaneie 3 pedaços da ORCA 🐋 perto da nave e fabrique o submarino gigante!', ok: () => !!ORCA };
function verObjetivos() { let mudou = false; while (OBJ_I < OBJETIVOS.length - 1 && OBJETIVOS[OBJ_I].ok()) { OBJ_I++; mudou = true; } if (mudou) { SOM.scanOk(); grande('✅ Objetivo completo!', 2.5); msg('Novo objetivo: ' + OBJETIVOS[OBJ_I].txt); } $('obj-txt').textContent = OBJETIVOS[OBJ_I].txt; }
function evento() { verObjetivos(); }

// ---------- pegar coisas, abrir caixas, Torre ----------
function pegarNo(n) { for (const [k, q] of TIPOS_NO[n.tipo].da()) dar(k, q); esconderNo(n, false); n.volta = tempo + 480; SOM.pegar(); chiado(0.15, 1800, 0.06, 2); }
function abrirCaixa(c) { c.aberta = true; c.m.rotation.z = 0.5; c.m.position.y -= 0.2; for (const [k, q] of c.da) dar(k, q); SOM.porta(); SOM.pegar(); }
function colocarCristais() { const n = Math.min(INV.cristal || 0, 3 - TORRE.colocados); if (!n) { msg('A Torre quer Cristais-luz 🔷. Eles brilham na Fenda e no Abismo.'); SOM.alerta(); return; }
  gastar([['cristal', n]]); TORRE.colocados += n; pintarTorre(); SOM.scanOk(); msg(`Cristais na Torre: ${TORRE.colocados}/3`); if (TORRE.colocados >= 3) finalTorre(); }
function pintarTorre() { TORRE.encaixes.forEach((s, i) => s.material.color.setHex(i < TORRE.colocados ? 0x7af0ff : 0x223040)); if (TORRE.ativa) { TORRE.raio.visible = true; TORRE.anel.material.color.setHex(0x9affe8); TORRE.luz.intensity = 4; TORRE.luz.distance = 160; } }
function finalTorre() { TORRE.ativa = true; pintarTorre(); for (let i = 0; i < 6; i++) tom(392 * Math.pow(1.26, i % 4), 0.9, 'sine', 0.1, null, i * 0.28); grande('✨ O SEGREDO DO OCEANO ✨', 5); verObjetivos(); salvar();
  setTimeout(() => painel(`<h2>Você conseguiu, Ryan! 🎉</h2><p>A Torre Antiga acordou! Um raio de luz subiu do fundo da Fenda até o céu, e agora o planeta inteiro sabe que você é o maior explorador do oceano.</p><p>Os bichos, as bases e os submarinos continuam aqui. Você pode continuar explorando, construir mais salas e pilotar a ORCA pelo Abismo!</p><div class="linha" data-f data-a="fechar">Continuar explorando <b>▶</b></div>`), 3500); }

// ---------- interação (botão USAR / E) ----------
const _ic = V3(), _id = V3();
function tickInteracao() { const el = $('acao'), K = temToque ? 'USAR' : usandoPad ? 'A' : 'E'; camera.getWorldDirection(_fw); const E = camera.position;
  if (JOG.naOrca) { el.hidden = false; el.innerHTML = `<b>${K}</b>Parar de pilotar`; if (ENT.novo.usar) pararOrca(); return; }
  const L = [];
  if (!JOG.dentro && !JOG.naBolha) { for (const n of NOS) { if (!n.ativo) continue; const dx = n.x - E.x, dy = n.y - E.y, dz = n.z - E.z; if (dx * dx + dy * dy + dz * dz < 13) L.push({ p: V3(n.x, n.y, n.z), r: 3.6, txt: TIPOS_NO[n.tipo].acao, fazer: () => pegarNo(n) }); }
    for (const c of CAIXAS) if (!c.aberta && Math.hypot(c.x - E.x, c.y - E.y, c.z - E.z) < 3.6) L.push({ p: V3(c.x, c.y, c.z), r: 3.6, txt: 'Abrir caixa de suprimentos', fazer: () => abrirCaixa(c) }); }
  portasBase(L); portasOrca(L);
  if (!TORRE.ativa && !JOG.dentro) L.push({ p: V3(TORRE.x, TORRE.y + 2.5, TORRE.z), r: JOG.naBolha ? 16 : 10, txt: `Colocar Cristais-luz (${TORRE.colocados}/3)`, fazer: colocarCristais });
  let best = null, bs = 1e9; for (const c of L) { _id.copy(c.p).sub(E); const d = _id.length(); if (d > c.r) continue; const ang = d > 0.01 ? Math.acos(clamp(_fw.dot(_id.multiplyScalar(1 / d)), -1, 1)) : 0; if (ang > 0.6 && d > 1.4) continue; const s = ang + d * 0.04; if (s < bs) { bs = s; best = c; } }
  if (!best && JOG.naBolha) best = { txt: 'Sair da Bolha', fazer: sairBolha };
  if (!best) { el.hidden = true; return; } el.hidden = false; el.innerHTML = `<b>${K}</b>${best.txt}`; if (ENT.novo.usar) best.fazer(); }

// ---------- scanner ----------
let scanT = 0, scanAlvo = null, scanSomT = 0;
function alvosScan() { const L = []; for (const c of CRIATURAS) if (c.mesh.visible) L.push({ p: c.esp === 'serpente' ? c.cab : c.pos, r: c.raioScan, esp: c.esp });
  for (const C of CARDUMES) L.push({ p: C.centro, r: 3.5, esp: C.esp }); for (const f of FRAGS) if (!f.feito) L.push({ p: f.m.position, r: 1.6, frag: f });
  L.push({ p: V3(TORRE.x, TORRE.y + 8, TORRE.z), r: 12, esp: 'torre' }); return L; }
function tickScanner(dt) { const anel = $('scanAnel'); if (!ENT.scan || JOG.construindo || JOG.naOrca) { scanT = 0; anel.hidden = true; return; }
  camera.getWorldDirection(_fw); const E = camera.position; let best = null, bs = 1e9;
  for (const a of alvosScan()) { _id.copy(a.p).sub(E); const d = _id.length(); if (d > 16 + a.r) continue; const ang = Math.acos(clamp(_fw.dot(_id.multiplyScalar(1 / d)), -1, 1)); if (ang > 0.22 + Math.atan(a.r / d)) continue; if (ang < bs) { bs = ang; best = a; } }
  const el = $('acao'); anel.hidden = false;
  if (!best) { scanT = 0; $('scanArco').style.strokeDashoffset = 163.4; el.hidden = false; el.textContent = '📡 Mire num bicho ou pedaço de máquina'; return; }
  const nome = best.frag ? 'pedaço da ' + NOME_FRAG[best.frag.tipo] : ESPECIES[best.esp].nome;
  if (best.esp && ESC.has(best.esp)) { el.hidden = false; el.textContent = '✔️ Já escaneado: ' + nome; scanT = 0; $('scanArco').style.strokeDashoffset = 0; return; }
  if (scanAlvo !== best.esp + (best.frag ? best.frag.id : '')) { scanAlvo = best.esp + (best.frag ? best.frag.id : ''); scanT = 0; }
  scanT += dt / 1.5; scanSomT -= dt; if (scanSomT <= 0) { scanSomT = 0.22; SOM.scan(); } $('scanArco').style.strokeDashoffset = 163.4 * (1 - Math.min(1, scanT)); el.hidden = false; el.textContent = '📡 Escaneando ' + nome + '... ' + Math.min(100, scanT * 100 | 0) + '%';
  if (scanT >= 1) { scanT = 0; scanAlvo = null; SOM.scanOk();
    if (best.frag) { const f = best.frag; f.feito = true; cena.remove(f.m); FRAGS_OK[f.tipo]++; const n = FRAGS_OK[f.tipo], q = FRAG_PRECISA[f.tipo];
      if (n === q) grande(`🔓 Nova receita: ${NOME_FRAG[f.tipo]}!`, 3); else if (n < q) msg(`Pedaço da ${NOME_FRAG[f.tipo]}: ${n}/${q}`); }
    else { ESC.add(best.esp); grande('📖 ' + ESPECIES[best.esp].nome, 2); msg('Novo na enciclopédia: ' + ESPECIES[best.esp].nome); }
    verObjetivos(); } }

// ---------- PDA ----------
const PDA = { aba: 'mochila', fab: false, ency: null };
function sairLock() { ignorarLock = true; if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); setTimeout(() => ignorarLock = false, 300); }
let ignorarLock = false;
function abrirPDA(aba) { PDA.fab = aba === 'fab'; PDA.aba = aba || 'mochila'; $('pda').hidden = false; pausado = true; FOCO = 0; sairLock(); SOM.clique(); desenharPDA(); }
function fecharPDA() { $('pda').hidden = true; pausado = !$('painel').hidden; }
const custoHTML = c => c.map(([k, n]) => `<span class="${(INV[k] || 0) >= n ? 'tem' : 'falta'}">${ITENS[k].ic}${INV[k] || 0}/${n}</span>`).join(' ');
const DICAS = { planeta: ['🌍 O planeta', 'Um planeta quase todo coberto de oceano. Sua nave caiu aqui e você precisa sobreviver, explorar e descobrir o segredo da Torre Antiga.'],
  recife: ['🪸 Recife Raso', 'Água clarinha, corais coloridos e muitos peixes. Bom para pegar titânio, cobre e batata-coral.'], algas: ['🌿 Floresta de Algas', 'Algas gigantes que balançam. Tem frutas-bolha e fibra.'],
  grama: ['🟥 Planalto Vermelho', 'Grama vermelha e os Mordiscos mal-humorados. Tem arenito com prata e cobre.'], areia: ['🏜️ Planícies de Areia', 'Muito espaço aberto. As Baleias-gentis passeiam por aqui.'],
  abismo: ['🌑 Abismo', 'Muito fundo e escuro. Use a lanterna! Aqui tem Cristais-luz.'], fenda: ['🕳️ Fenda Profunda', 'O lugar mais fundo do planeta: 255 m! A Serpente-lanterna mora aqui, e a Torre Antiga está lá no fundo.'] };
function desenharPDA() { if ($('pda').hidden) return; const abas = [['mochila', '🎒 Mochila'], ...(PDA.fab ? [['fab', '🏭 Fabricar']] : []), ['construir', '🛠️ Construir'], ['ency', '📖 Enciclopédia'], ['obj', '🎯 Objetivos']];
  $('pda-abas').innerHTML = abas.map(([k, t]) => `<button type="button" data-f data-a="aba" data-v="${k}" class="${PDA.aba === k ? 'on' : ''}">${t}</button>`).join('') + '<button type="button" class="fechar" data-f data-a="fecharPDA">✖ Fechar</button>';
  let h = '';
  if (PDA.aba === 'mochila') { const ks = Object.keys(INV); h = `<p>❤️ Vida ${JOG.vida | 0} · 🍎 Fome ${JOG.fome | 0} · 🫁 Oxigênio ${JOG.o2max} s${EQUIP.size ? ' · Equipado: ' + [...EQUIP].map(e => FAB[e].ic + ' ' + FAB[e].nome).join(', ') : ''}</p>`;
    h += ks.length ? '<div class="grade">' + ks.map(k => `<div class="cartao" data-f data-a="usar" data-v="${k}"><div class="ic">${ITENS[k].ic}</div><h4>${ITENS[k].nome} ×${INV[k]}</h4><p>${ITENS[k].comida ? 'Toque para comer (+' + ITENS[k].comida + ')' : ITENS[k].cura ? 'Toque para se curar' : 'Material'}</p></div>`).join('') + '</div>' : '<p>A mochila está vazia. Pegue coisas no fundo do mar!</p>'; }
  if (PDA.aba === 'fab') h = '<div class="grade">' + Object.keys(FAB).filter(liberado).map(id => { const f = FAB[id], I = infoFab(id), feito = f.equip && EQUIP.has(id) || id === 'bolha' && BOLHA || id === 'orca' && ORCA, pode = tem(f.custo) && !feito;
    return `<div class="cartao ${pode ? '' : 'nao'}" data-f data-a="fab" data-v="${id}"><div class="ic">${I.ic}</div><h4>${I.nome}</h4><p>${feito ? '✔️ Já tem!' : I.txt}</p><div class="custo">${custoHTML(f.custo)}</div></div>`; }).join('') + '</div>' +
    `<p style="margin-top:10px">🔒 Escaneie pedaços na nave que caiu para liberar mais receitas. ${Object.keys(FRAG_PRECISA).map(k => FRAGS_OK[k] < FRAG_PRECISA[k] && FRAGS_OK[k] > 0 ? NOME_FRAG[k] + ' ' + FRAGS_OK[k] + '/' + FRAG_PRECISA[k] : '').filter(Boolean).join(' · ')}</p>`;
  if (PDA.aba === 'construir') h = !EQUIP.has('construtor') ? '<p>Você ainda não tem o Construtor 🛠️. Escaneie 2 pedaços dele na nave que caiu e fabrique num fabricador.</p>' :
    '<p>Escolha o que construir. Depois mire no lugar (embaixo da água) e aperte USAR. Corredores grudam nas salas sozinhos!</p><div class="grade">' + Object.keys(MODS).map(t => { const D = MODS[t]; return `<div class="cartao ${tem(D.custo) ? '' : 'nao'}" data-f data-a="cons" data-v="${t}"><div class="ic">${D.ic}</div><h4>${D.nome}</h4><p>${D.txt}</p><div class="custo">${custoHTML(D.custo)}</div></div>`; }).join('') + '</div>';
  if (PDA.aba === 'ency') { const itens = [['planeta', ...DICAS.planeta], ...[...BIOMAS_VISTOS].map(b => [b, ...DICAS[b]]), ...[...ESC].map(e => [e, '🐟 ' + ESPECIES[e].nome, ESPECIES[e].txt])]; const sel = itens.find(i => i[0] === PDA.ency) || itens[0];
    h = `<div class="ency"><div class="lista">${itens.map(i => `<div data-f data-a="ency" data-v="${i[0]}" class="${i === sel ? 'on' : ''}">${i[1]}</div>`).join('')}</div><div class="txt"><h3>${sel[1]}</h3><p>${sel[2]}</p><p style="opacity:.7">Bichos escaneados: ${ESC.size} de ${Object.keys(ESPECIES).length}</p></div></div>`; }
  if (PDA.aba === 'obj') h = '<div class="objs">' + OBJETIVOS.map((o, i) => i > OBJ_I ? '' : `<div class="${i < OBJ_I ? 'feito' : 'atual'}">${o.txt}</div>`).join('') + `<div class="${EXTRA.ok() ? 'feito' : ''}">${EXTRA.txt}</div></div>`;
  $('pda-corpo').innerHTML = h; }
$('pda').addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a, v = t.dataset.v; SOM.clique();
  if (a === 'aba') PDA.aba = v; else if (a === 'fecharPDA') { fecharPDA(); return; } else if (a === 'usar') usarItem(v); else if (a === 'fab') fabricar(v); else if (a === 'ency') PDA.ency = v;
  else if (a === 'cons') { if (tem(MODS[v].custo)) comecarConstruir(v); else SOM.alerta(); return; } desenharPDA(); });

// ---------- painéis: pausa, opções, ajuda ----------
function painel(html) { $('painel-cx').innerHTML = html; $('painel').hidden = false; pausado = true; FOCO = 0; sairLock(); }
function fecharPainel() { $('painel').hidden = true; pausado = !$('pda').hidden; if (!emJogo) $('menu').hidden = false; }
function abrirPausa() { painel(`<h2>⏸ Pausado</h2><div class="linha" data-f data-a="fechar">Continuar <b>▶</b></div><div class="linha" data-f data-a="opc">Opções <b>⚙️</b></div><div class="linha" data-f data-a="ajuda">Como jogar <b>❓</b></div><div class="linha" data-f data-a="sair">Salvar e voltar ao menu <b>💾</b></div>`); }
function abrirOpcoes() { const sim = b => b ? 'Sim' : 'Não'; painel(`<h2>⚙️ Opções</h2>
  <div class="linha" data-f data-a="q">Gráficos <b>${OPC.q > 0 ? '✨ Bonitos' : BATATA ? '🥔 Batata (PC bem fraco)' : '📱 Leves (celular)'}</b></div><div class="linha" data-f data-a="sens">Sensibilidade da câmera <b>${OPC.sens.toFixed(2)}</b></div>
  <div class="linha" data-f data-a="inv">Inverter olhar para cima/baixo <b>${sim(OPC.inv)}</b></div><div class="linha" data-f data-a="som">Volume <b>${Math.round(OPC.som * 100)}%</b></div>
  <p style="font-size:12px;opacity:.7">Mudar os gráficos reinicia a página (o jogo é salvo antes).</p><div class="linha" data-f data-a="${emJogo ? 'pausa' : 'fechar'}">Voltar <b>↩</b></div>`); }
function abrirAjuda() { painel(`<h2>❓ Como jogar</h2>
  <p><b>Objetivo:</b> sobreviver no planeta-oceano, fabricar equipamentos e submarinos, construir bases e descobrir o segredo da Torre Antiga.</p>
  <p>⌨️ <b>Teclado e mouse:</b> WASD nadar · mouse olhar · Espaço subir · C descer · Shift turbo · E/clique usar · Q (segurar) escanear · Tab abrir PDA · F lanterna · R girar peça · Esc pausa</p>
  <p>🎮 <b>Controle:</b> analógico esquerdo nadar · direito olhar · RT subir · LT descer · A usar · X escanear · Y PDA · LB lanterna · RB girar · Select turbo · Start pausa</p>
  <p>📱 <b>Celular:</b> joystick à esquerda · arraste à direita para olhar · ▲▼ subir/descer · USAR · SCAN · 📟 PDA · 🔦 lanterna</p>
  <p>🫁 Fique de olho no oxigênio! Suba para a superfície ou entre na cápsula, numa base ou num submarino para respirar.</p>
  <p>🫧 A <b>Bolha</b> é o submarino pequeno e rápido. 🐋 A <b>ORCA</b> é o submarino gigante: entre pela escotilha de baixo, ande lá dentro e use o volante para pilotar.</p>
  <div class="linha" data-f data-a="${emJogo ? 'pausa' : 'fechar'}">Voltar <b>↩</b></div>`); }
$('painel').addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a; SOM.clique();
  if (a === 'fechar') fecharPainel(); else if (a === 'opc') abrirOpcoes(); else if (a === 'ajuda') abrirAjuda(); else if (a === 'pausa') abrirPausa();
  else if (a === 'sair') { salvar(); emJogo = false; $('hud').hidden = true; $('toque').hidden = true; fecharPainel(); prepararMenu(); }
  else if (a === 'q') { OPC.q = OPC.q > 0 ? 0 : OPC.q === 0 ? -1 : 1; salvarOpc(); if (emJogo) { salvar(); sessionStorage.setItem('abismo-auto', 'cont'); } location.reload(); }
  else if (a === 'naoLento') { try { localStorage.setItem('abismo-semaviso', '1'); } catch (e) {} fecharPainel(); }
  else if (a === 'batata') { OPC.q = -1; salvarOpc(); salvar(); sessionStorage.setItem('abismo-auto', 'cont'); location.reload(); }
  else if (a === 'sens') { OPC.sens = OPC.sens >= 2 ? 0.5 : OPC.sens + 0.25; salvarOpc(); abrirOpcoes(); } else if (a === 'inv') { OPC.inv = !OPC.inv; salvarOpc(); abrirOpcoes(); }
  else if (a === 'som') { OPC.som = OPC.som >= 1 ? 0 : OPC.som + 0.5; salvarOpc(); if (master) master.gain.value = 0.7 * OPC.som; abrirOpcoes(); }
  else if (a === 'novoSim') { localStorage.removeItem('abismo-save'); sessionStorage.setItem('abismo-auto', 'novo'); location.reload(); } });
// navegação por controle/teclado nos menus
let FOCO = 0;
function focaveis() { const top = !$('painel').hidden ? $('painel') : !$('pda').hidden ? $('pda') : !$('menu').hidden ? $('menu') : null; return top ? [...top.querySelectorAll('[data-f]')].filter(e => e.offsetParent !== null && !e.disabled) : []; }
function navegar() { const l = focaveis(); if (!l.length) return; const mov = ENT.novo.sobe || ENT.novo.desce || ENT.novo.esq || ENT.novo.dir;
  if (mov) FOCO = (FOCO + (ENT.novo.desce || ENT.novo.dir ? 1 : -1) + l.length) % l.length; FOCO = Math.min(FOCO, l.length - 1);
  if (mov || usandoPad) { l.forEach((e, i) => e.classList.toggle('foco', i === FOCO)); if (mov) l[FOCO].scrollIntoView({ block: 'nearest' }); }
  if (ENT.novo.ok) l[FOCO].click(); }

// ---------- salvar ----------
function salvar() { if (!emJogo) return; try { const P = JOG.naBolha && BOLHA ? BOLHA.pos : JOG.pos; const v = o => o && { x: o.pos.x, y: o.pos.y, z: o.pos.z, yaw: o.yaw, casco: o.casco };
  localStorage.setItem('abismo-save', JSON.stringify({ v: 1, pos: [P.x, P.y + (JOG.naBolha ? 2.4 : 0), P.z], yaw: JOG.yaw, dentro: JOG.dentro || JOG.naOrca, inv: INV, equip: [...EQUIP], esc: [...ESC], frags: FRAGS.filter(f => f.feito).map(f => f.id), fragsOk: FRAGS_OK,
    caixas: CAIXAS.filter(c => c.aberta).map(c => c.id), base: BASE.map(({ tipo, x, y, z, ry }) => ({ tipo, x, y, z, ry })), bolha: v(BOLHA), orca: v(ORCA), torre: TORRE.colocados, ativa: TORRE.ativa, obj: OBJ_I,
    vida: JOG.vida, o2: JOG.o2, fome: JOG.fome, tempo, casa: JOG.casa, cristal: ACHOU_CRISTAL, biomas: [...BIOMAS_VISTOS], luz: JOG.luz })); } catch (e) {} }
const lerSave = () => { try { return JSON.parse(localStorage.getItem('abismo-save') || 'null'); } catch (e) { return null; } };
function carregar(d) { Object.assign(INV, d.inv || {}); (d.equip || []).forEach(e => EQUIP.add(e)); (d.esc || []).forEach(e => ESC.add(e)); Object.assign(FRAGS_OK, d.fragsOk || {}); (d.biomas || []).forEach(b => BIOMAS_VISTOS.add(b));
  for (const f of FRAGS) if ((d.frags || []).includes(f.id)) { f.feito = true; cena.remove(f.m); } for (const c of CAIXAS) if ((d.caixas || []).includes(c.id)) { c.aberta = true; c.m.rotation.z = 0.5; c.m.position.y -= 0.2; }
  BASE.length = 0; (d.base || []).forEach(m => BASE.push(m)); if (d.bolha) criarBolha(V3(d.bolha.x, d.bolha.y, d.bolha.z), { yaw: d.bolha.yaw, casco: d.bolha.casco }); if (d.orca) criarOrca(V3(d.orca.x, d.orca.y, d.orca.z), { yaw: d.orca.yaw, casco: d.orca.casco }); refazerBase();
  TORRE.colocados = d.torre || 0; TORRE.ativa = !!d.ativa; pintarTorre(); OBJ_I = d.obj || 0; JOG.vida = d.vida ?? 100; JOG.fome = d.fome ?? 100; tempo = d.tempo || 0; JOG.casa = d.casa ?? -1; ACHOU_CRISTAL = !!d.cristal; JOG.luz = !!d.luz;
  aplicarEquip(); JOG.o2 = Math.min(d.o2 ?? JOG.o2max, JOG.o2max);
  if (d.dentro) acordarEmCasa(); else { JOG.dentro = false; JOG.pos.set(d.pos[0], d.pos[1], d.pos[2]); JOG.yaw = d.yaw || 0; colidir(JOG.pos, 0.45); } }

// ---------- começar ----------
if (temToque) document.body.classList.add('toque');
function comecar() { emJogo = true; pausado = false; $('menu').hidden = true; $('hud').hidden = false; $('toque').hidden = !temToque; audio(); verObjetivos(); }
let jaCarregou = false;
function novoJogo() { jaCarregou = true;
  INV.barra = 1; JOG.o2 = 45; entrarCapsula(); comecar(); grande('ABISMO AZUL', 3);
  const fala = ['PDA: Sua nave caiu num planeta de oceano! Você está numa cápsula de fuga.', 'PDA: O fabricador fica aqui dentro. Ele transforma o que você pegar em coisas úteis.', 'PDA: Saia pela porta, pegue recursos e cuidado com o oxigênio! 🫁'];
  fala.forEach((t, i) => setTimeout(() => emJogo && msg(t), 1200 + i * 4200)); }
function continuar() { if (jaCarregou) { comecar(); return; } const d = lerSave(); if (!d) return novoJogo(); jaCarregou = true; carregar(d); comecar(); msg('Jogo carregado. Bem-vindo de volta!'); }
function prepararMenu() { $('menu').hidden = false; $('m-cont').disabled = !lerSave(); FOCO = $('m-cont').disabled ? 1 : 0; }
document.querySelectorAll('#menu .op').forEach(e => e.dataset.f = 1);
$('m-cont').onclick = () => { audio(); continuar(); };
$('m-novo').onclick = () => { audio(); if (lerSave()) painel(`<h2>Novo jogo?</h2><p>O jogo salvo vai ser apagado.</p><div class="linha" data-f data-a="novoSim">Sim, começar de novo <b>✔</b></div><div class="linha" data-f data-a="fechar">Não <b>✖</b></div>`); else { $('menu').hidden = true; novoJogo(); } };
$('m-batata').textContent = BATATA ? '🥔 Modo Batata: LIGADO' : '🥔 PC fraco? Modo Batata';
$('m-batata').onclick = () => { OPC.q = BATATA ? 1 : -1; salvarOpc(); location.reload(); };
$('m-opc').onclick = () => { $('menu').hidden = true; abrirOpcoes(); }; $('m-ajuda').onclick = () => { $('menu').hidden = true; abrirAjuda(); };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && emJogo && !pausado && !ignorarLock && !temToque) { if (JOG.construindo) pararConstruir(); else abrirPausa(); } });

// ---------- ambiente: luz do dia, neblina, cor da água, neve marinha ----------
const NEVE = (() => { const n = OPC.q > 0 ? 700 : BATATA ? 0 : 300, pos = new Float32Array(n * 3), base = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) base[i] = Math.random() * 40;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd8f0ff, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false }));
  p.frustumCulled = false; cena.add(p); return { p, pos, base, n }; })();
const COR_RASO = new THREE.Color(0x2a92b8), COR_FUNDO = new THREE.Color(0x05213a), COR_CEU = new THREE.Color(0x9fd8f0), COR_NOITE = new THREE.Color(0x06101c), _cor = new THREE.Color();
let dicaLuz = false, avisoFome = false, bolhaT = 5, biomaAtual = '';
function tickAmbiente(dt) { const cy = camera.position.y, sup = superficie(camera.position.x, camera.position.z), debaixo = cy < sup - 0.05, d = Math.max(0, -cy);
  const fase = (tempo / 1200 + 0.3) % 1, dia = clamp(Math.sin(fase * Math.PI * 2) * 1.6 + 0.55, 0.22, 1); U.dia.value = dia;
  if (debaixo) { _cor.copy(COR_RASO).lerp(COR_FUNDO, sstep(0, 190, d)).multiplyScalar(0.35 + 0.65 * dia); cena.fog.density = (JOG.dentro ? 0.011 : BATATA ? 0.024 : 0.016) + sstep(0, 250, d) * 0.006; }
  else { _cor.copy(COR_NOITE).lerp(COR_CEU, dia); cena.fog.density = BATATA ? 0.007 : 0.0032; }
  cena.fog.color.copy(_cor); cena.background.copy(_cor);
  const luzFundo = 1 - sstep(0, 230, d) * 0.88, dn = JOG.dentro && !JOG.naOrca; hemi.intensity = (0.85 * dia * (debaixo ? luzFundo : 1) + 0.1) * (dn ? 0.45 : 1); sol.intensity = dia * (debaixo ? 1 - sstep(0, 110, d) : 1) * (dn ? 0.2 : 1); amb.intensity = 0.25 + (dn ? 0.15 : 0); U.caus.value = dn ? 0 : 1;
  if (agua) agua.visible = !(dn && VOL_CAP && volEm(_c.set(JOG.pos.x, JOG.pos.y - 1.5, JOG.pos.z)) === VOL_CAP);
  lanterna.intensity = JOG.luz ? 1.9 : 0; $('visor').classList.toggle('fora', !debaixo || JOG.dentro);
  if (ambNo) { ambNo.g.gain.value = debaixo ? 0.32 : 0.1; ambNo.f.frequency.value = debaixo ? 260 - Math.min(180, d) : 900; }
  tickCeu(dt, debaixo, dia, d); NEVE.p.material.color.setHex(d > 70 ? 0x8af0ff : 0xd8f0ff); NEVE.p.material.size = d > 70 ? 0.12 : 0.07;
  NEVE.p.visible = NEVE.n > 0 && debaixo && !JOG.dentro; if (NEVE.p.visible) { const C = camera.position, P = NEVE.pos, B = NEVE.base; for (let i = 0; i < NEVE.n; i++) { const j = i * 3; B[j + 1] -= dt * 0.15; P[j] = C.x - 20 + ((B[j] - C.x) % 40 + 40) % 40; P[j + 1] = C.y - 20 + ((B[j + 1] - C.y) % 40 + 40) % 40; P[j + 2] = C.z - 20 + ((B[j + 2] - C.z) % 40 + 40) % 40; } NEVE.p.geometry.attributes.position.needsUpdate = true; }
  if (d > 55 && !JOG.luz && !dicaLuz && debaixo) { dicaLuz = true; msg('PDA: Está escuro! Aperte ' + (temToque ? '🔦' : usandoPad ? 'LB' : 'F') + ' para ligar a lanterna.'); }
  if (debaixo && !JOG.dentro && !JOG.naBolha && !JOG.naOrca) { bolhaT -= dt; if (bolhaT <= 0) { bolhaT = rnd(5, 10); SOM.bolhas(); } }
  const b = bioma(JOG.alvoPos.x, JOG.alvoPos.z); if (b !== biomaAtual && JOG.alvoPos.y < -2) { biomaAtual = b; if (!BIOMAS_VISTOS.has(b)) { BIOMAS_VISTOS.add(b); grande(NOMES_BIOMA[b], 2.5); } }
  CAPSULA.g.position.y = 1.4 + Math.sin(tempo * 0.8) * 0.04; CAPSULA.g.rotation.z = Math.sin(tempo * 0.6) * 0.015;
  if (TORRE.ativa) { TORRE.raio.material.opacity = 0.28 + Math.sin(tempo * 2) * 0.1; TORRE.anel.rotation.z += dt * 0.5; } }

// ---------- oxigênio, fome e vida ----------
function tickVitais(dt) { if (JOG.desmaiando) return; const respira = !JOG.naAgua || JOG.dentro || JOG.naBolha || JOG.naOrca;
  if (respira) JOG.o2 = Math.min(JOG.o2max, JOG.o2 + dt * 22); else JOG.o2 = Math.max(0, JOG.o2 - dt * (ENT.turbo ? 1.3 : 1));
  if (!respira && JOG.o2 < 12 && JOG.avisoO2 < tempo) { JOG.avisoO2 = tempo + 4; SOM.alerta(); msg(JOG.o2 <= 0 ? 'PDA: SEM OXIGÊNIO! Suba agora!' : 'PDA: Oxigênio acabando! Suba para respirar! 🫁'); }
  if (JOG.o2 <= 0) { JOG.vida -= 8 * dt; $('dano').style.opacity = 0.6 + Math.sin(tempo * 8) * 0.3; if (JOG.vida <= 0) { $('dano').style.opacity = 0; desmaiar(); } } else if ($('dano').style.opacity > 0.5 && JOG.o2 > 1) $('dano').style.opacity = 0;
  JOG.fome = Math.max(0, JOG.fome - dt * 100 / (15 * 60)); if (JOG.fome < 25 && !avisoFome) { avisoFome = true; msg('PDA: Você está com fome! Abra a mochila 🎒 e coma alguma coisa.'); } if (JOG.fome > 40) avisoFome = false;
  if (JOG.fome <= 0) { JOG.vida -= 0.4 * dt; if (JOG.vida <= 0) desmaiar(); } else if (JOG.fome > 40 && JOG.o2 > 0) JOG.vida = Math.min(100, JOG.vida + 0.6 * dt); }

// ---------- HUD ----------
const SETAS = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'], CARD = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
let hudT = 0;
function tickHUD(dt) { hudT -= dt; if (hudT > 0) return; hudT = 0.1; camera.getWorldDirection(_fw); const rumo = Math.atan2(_fw.x, -_fw.z), oct = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
  const o = OBJETIVOS[OBJ_I], alvo = o.alvo && o.alvo(); let t = CARD[oct(rumo)] + ' ' + ((rumo * 180 / Math.PI + 360) % 360 | 0) + '°';
  if (alvo) { const P = JOG.alvoPos, dx = alvo.x - P.x, dz = alvo.z - P.z; t += ` · 📍 ${Math.hypot(dx, dz) | 0} m ${SETAS[oct(Math.atan2(dx, -dz) - rumo)]}`; } $('bus-txt').textContent = t;
  const P = JOG.alvoPos; $('prof').textContent = `${Math.max(0, -P.y) | 0} m · ${NOMES_BIOMA[bioma(P.x, P.z)]}`;
  $('o2arco').style.strokeDashoffset = 100.5 * (1 - JOG.o2 / JOG.o2max); $('o2n').textContent = JOG.o2 | 0; $('o2arco').style.stroke = JOG.o2 < 12 ? '#ff6a5a' : '#5fd8ff';
  $('b-vida').style.width = JOG.vida + '%'; $('b-fome').style.width = JOG.fome + '%';
  $('casco').textContent = JOG.naBolha && BOLHA ? `🫧 Casco ${BOLHA.casco | 0}% · Limite ${BOLHA.lim} m` : JOG.naOrca && ORCA ? `🐋 Casco ${ORCA.casco | 0}% · Limite ${ORCA.lim} m · Velocidade ${Math.abs(ORCA.vel).toFixed(1)}` : ''; }

// ---------- o laço ----------
let avisoLento = (() => { try { return localStorage.getItem('abismo-semaviso') === '1'; } catch (e) { return false; } })(), fpsN = 0, fpsT = 0, fpsU = 0;
let ult = performance.now(), salvarT = 30, recT = 5, menuAng = 0;
function quadro(agora) { requestAnimationFrame(quadro); const dt = Math.min(0.05, (agora - ult) / 1000); ult = agora; lerEntrada(dt);
  if (!emJogo || pausado) { fpsU = 0; navegar(); if (!$('pda').hidden && (ENT.novo.pda || ENT.novo.cancelar)) fecharPDA(); else if (!$('painel').hidden && ENT.novo.cancelar) { if (emJogo) fecharPainel(); else fecharPainel(); }
    if (!emJogo) { menuAng += dt * 0.06; camera.position.set(Math.sin(menuAng) * 16, -3 + Math.sin(menuAng * 2) * 1.5, Math.cos(menuAng) * 16); camera.lookAt(0, -2, 0); tempo += dt; U.t.value = tempo; tickAmbiente(dt); tickCardumes(dt, V3(0, -50, 0)); }
    renderer.render(cena, camera); return; }
  if (JOG.construindo) tickConstruir(); else if (ENT.novo.pausa) { abrirPausa(); renderer.render(cena, camera); return; } else if (ENT.novo.pda) { abrirPDA(); renderer.render(cena, camera); return; }
  if (ENT.novo.luz) { JOG.luz = !JOG.luz; SOM.clique(); }
  tempo += dt; U.t.value = tempo;
  tickJogador(dt); tickCriaturas(dt); tickCardumes(dt, JOG.alvoPos); tickVitais(dt); if (!JOG.construindo && !ENT.scan) tickInteracao(); tickScanner(dt); tickAmbiente(dt); tickHUD(dt); tickLuzBase();
  recT -= dt; if (recT <= 0) { recT = 5; for (const n of NOS) if (!n.ativo && n.volta < tempo && Math.hypot(n.x - JOG.pos.x, n.z - JOG.pos.z) > 25) esconderNo(n, true); verObjetivos(); }
  salvarT -= dt; if (salvarT <= 0) { salvarT = 30; salvar(); }
  if (!BATATA && !avisoLento) { fpsN++; fpsT += (agora - (fpsU || agora)) / 1000; fpsU = agora; if (fpsT > 8) { if (fpsN / fpsT < 22) { avisoLento = true; painel(`<h2>🐢 O jogo está lento?</h2><p>Seu computador parece estar sofrendo. Quer ligar o modo 🥔 <b>BATATA</b>? Fica bem mais leve (e um pouco mais simples).</p><div class="linha" data-f data-a="batata">Sim, ligar modo Batata 🥔 <b>✔</b></div><div class="linha" data-f data-a="naoLento">Não, deixar assim <b>✖</b></div>`); } fpsN = 0; fpsT = 0; } }
  renderer.render(cena, camera); }
addEventListener('beforeunload', salvar); document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); });

// ---------- montar o mundo e abrir o menu ----------
montarTerreno(); montarAgua(); montarCeu(); montarRochas(); montarFlora(); montarNos(); montarNave(); montarTorre(); montarCapsula(); CAPSULA.g.position.set(0, 1.4, 0);
(() => { const g = CAPSULA.g, m = new THREE.MeshStandardMaterial({ color: 0x6f808c, roughness: 0.75, metalness: 0.2, side: THREE.BackSide }); const p = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 3.1, 20, 1, true), m); p.position.y = 0.05; g.add(p);
  const t = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); t.position.y = 1.6; g.add(t);
  const fx = new THREE.Mesh(new THREE.CylinderGeometry(2.28, 2.28, 0.25, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xff8a2a, side: THREE.BackSide })); fx.position.y = 0.9; g.add(fx);
  for (const a of [1.2, -1.2, 2.4]) { const j = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: 0x8fd8f0 })); j.position.set(Math.sin(a) * 2.27, 0.3, Math.cos(a) * 2.27); j.rotation.y = a + Math.PI; g.add(j); }
  const cx = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.6), MAT.laranja); cx.position.set(1.4, -1.25, -0.6); g.add(cx); })();
montarCardumes(); montarRaias(); montarMedusas(); montarMordiscos(); montarBaleias(); montarSerpente(); refazerBase();
window.__abismo = { JOG, INV, EQUIP, ESC, FRAGS_OK, BASE, get BOLHA() { return BOLHA; }, get ORCA() { return ORCA; }, TORRE, dar, fabricar, comecarConstruir, criarOrca, criarBolha, entrarBolha, pilotarOrca, abrirPDA, verObjetivos, get OBJ() { return OBJ_I; }, ENT, TOQ, teclas };
(() => { const auto = sessionStorage.getItem('abismo-auto'); sessionStorage.removeItem('abismo-auto'); prepararMenu(); if (auto === 'novo') { $('menu').hidden = true; novoJogo(); } else if (auto === 'cont' && lerSave()) continuar(); })();
requestAnimationFrame(quadro);
