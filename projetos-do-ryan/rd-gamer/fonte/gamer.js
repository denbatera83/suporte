/* =====================================================================
   RD GAMER — luz RGB (cor e efeito), papel de parede gamer e a parte
   "Luz RGB" das Configurações. A cor fica no CSS (--hue), então trocar
   a cor muda janelas, barra, menu e botões na hora.
   ===================================================================== */
const LUZ_CORES = { azul: { nome: 'Azul', hue: 205 }, vermelho: { nome: 'Vermelho', hue: 352 }, verde: { nome: 'Verde', hue: 140 }, roxo: { nome: 'Roxo', hue: 272 } };
const LUZ_EFEITOS = { parada: 'Parada', respirando: 'Respirando', arcoiris: 'Arco-íris' };
if (!LUZ_CORES[CFG.luz]) CFG.luz = 'azul';
if (!LUZ_EFEITOS[CFG.efeito]) CFG.efeito = 'respirando';
if (!CFG.fundoGamer) { CFG.fundoGamer = 1; if (CFG.fundo === 'lua') CFG.fundo = 'gamer'; }

function aplicarLuz() {
  const r = document.documentElement;
  r.style.setProperty('--hue', LUZ_CORES[CFG.luz].hue);
  r.dataset.efeito = CFG.efeito;
}
aplicarLuz();

// papel de parede: chão de grade neon (desenhado uma vez; redesenha ao trocar a cor)
const _fundos = Object.assign({}, FUNDOS);
for (const k in FUNDOS) delete FUNDOS[k];
Object.assign(FUNDOS, { gamer: { nome: 'RD Gamer', f(g, W, H) {
  const arco = CFG.efeito === 'arcoiris', hue = LUZ_CORES[CFG.luz].hue;
  const cor = a => {
    if (!arco) return `hsla(${hue},100%,60%,${a})`;
    const gr = g.createLinearGradient(0, 0, W, 0);
    [0, 60, 130, 200, 270, 330].forEach((h2, i) => gr.addColorStop(i / 5, `hsla(${h2},100%,60%,${a})`));
    return gr;
  };
  const ceu = g.createLinearGradient(0, 0, 0, H); ceu.addColorStop(0, '#020306'); ceu.addColorStop(1, '#07080e');
  g.fillStyle = ceu; g.fillRect(0, 0, W, H);
  const hz = H * 0.62, gh = arco ? 285 : hue;
  const gl = g.createRadialGradient(W / 2, hz, 0, W / 2, hz, W * 0.55);
  gl.addColorStop(0, `hsla(${gh},100%,55%,.32)`); gl.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gl; g.fillRect(0, 0, W, H);
  // RD grandão bem fraquinho no céu
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `900 ${Math.round(H * 0.3)}px system-ui,"DejaVu Sans",sans-serif`;
  g.fillStyle = cor(0.05); g.fillText('RD', W / 2, hz - H * 0.07);
  // chão de grade em perspectiva
  g.fillStyle = '#030408'; g.fillRect(0, hz, W, H - hz);
  g.lineWidth = Math.max(1, W / 1500);
  for (let i = 1; i <= 16; i++) { const t = i / 16, y = hz + (H - hz) * t * t; g.strokeStyle = cor(0.1 + 0.45 * t); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = cor(0.32);
  for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * 0.01, hz); g.lineTo(W / 2 + i * W * 0.14, H); g.stroke(); }
  g.strokeStyle = cor(0.95); g.lineWidth = Math.max(1.5, W / 800); g.beginPath(); g.moveTo(0, hz); g.lineTo(W, hz); g.stroke();
} } }, _fundos);

function mudarLuz(o) {
  Object.assign(CFG, o); salvarCfg(); aplicarLuz();
  if (CFG.fundo === 'gamer') desenharFundo();
}

// parte "Luz RGB" das Configurações
function secaoLuz(remontar) {
  const cores = h('div', { class: 'luz-op' }), efeitos = h('div', { class: 'luz-op' });
  for (const [k, c] of Object.entries(LUZ_CORES))
    cores.append(h('button', { type: 'button', class: 'bt luz-bt' + (CFG.luz === k ? ' on' : ''), style: `--c:hsl(${c.hue} 100% 60%)`, onclick: () => { mudarLuz({ luz: k }); remontar(); } }, h('i'), c.nome));
  for (const [k, nome] of Object.entries(LUZ_EFEITOS))
    efeitos.append(h('button', { type: 'button', class: 'bt luz-bt ef-' + k + (CFG.efeito === k ? ' on' : ''), onclick: () => { mudarLuz({ efeito: k }); remontar(); } }, h('i'), nome));
  return h('section', { class: 'luz' }, h('h3', { text: 'Luz RGB' }),
    h('p', { class: 'mem-nota', text: 'Cor da luz' }), cores,
    h('p', { class: 'mem-nota', text: 'Efeito' }), efeitos,
    h('p', { class: 'mem-nota', text: 'No modo batata a luz fica parada e sem brilho, para o computador fraco não ficar lento.' }));
}
