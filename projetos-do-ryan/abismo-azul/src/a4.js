
// =================== MERGULHADOR, MINI-SUBMARINO "BOLHA" E BASES ===================
camera.rotation.order = 'YXZ';
const JOG = { pos: V3(0, 0.6, 0.6), vel: V3(), yaw: 0, pitch: 0, dentro: false, naBolha: false, naAgua: false, o2: 45, o2max: 45, vida: 100, fome: 100, luz: false,
  alvoPos: V3(), nadadeiras: false, casa: -1, desmaiando: false, construindo: null, avisoO2: 0, pisoVel: 0 };
const _a = V3(), _b = V3(), _c = V3(), _fw = V3(), _rt = V3(), UP = V3(0, 1, 0);
function frente(v, yaw, pitch) { return v.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); }
function direita(v, yaw) { return v.set(Math.cos(yaw), 0, -Math.sin(yaw)); }
const superficie = (x, z) => 0.25 + ondaEm(x, z) * 0.5;

// ---------- colisão (esferas, caixas giradas, cilindros e o chão) ----------
const COLB = { cil: [], cx: [] };   // coisas do jogador (bases, cápsula)
function empurrarCaixa(p, r, b) { const dx = p.x - b.cx, dy = p.y - b.cy, dz = p.z - b.cz; if (Math.abs(dy) > b.hy + r || dx * dx + dz * dz > (b.hx + b.hz + r) ** 2) return false;
  const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, qx = clamp(lx, -b.hx, b.hx), qy = clamp(dy, -b.hy, b.hy), qz = clamp(lz, -b.hz, b.hz);
  let px = lx - qx, py = dy - qy, pz = lz - qz, d = Math.hypot(px, py, pz);
  if (d < 1e-4) { const ex = b.hx - Math.abs(lx), ey = b.hy - Math.abs(dy), ez = b.hz - Math.abs(lz); px = py = pz = 0; if (ex < ey && ex < ez) px = Math.sign(lx) * (ex + r); else if (ey < ez) py = Math.sign(dy) * (ey + r); else pz = Math.sign(lz) * (ez + r); }
  else if (d < r) { const k = (r - d) / d; px *= k; py *= k; pz *= k; } else return false;
  p.x += px * b.c + pz * b.s; p.y += py; p.z += -px * b.s + pz * b.c; return true; }
function empurrarCil(p, r, c) { if (p.y < c.y0 - r || p.y > c.y1 + r) return false; const dx = p.x - c.x, dz = p.z - c.z, dh = Math.hypot(dx, dz); if (dh > c.r + r) return false;
  const pr = c.r + r - dh, pc = c.y1 + r - p.y, pb = p.y - (c.y0 - r); if (pr < pc && pr < pb) { const k = dh > 1e-4 ? pr / dh : 0; p.x += dx * k; p.z += dz * k; } else if (pc < pb) p.y += pc; else p.y -= pb; return true; }
function colidir(p, r, chao = true) { let bateu = false;
  if (chao) { const h = altura(p.x, p.z) + r * 0.8; if (p.y < h) { p.y = h; bateu = true; } }
  for (const e of COL.esf) { const dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, rr = e.r + r, d2 = dx * dx + dy * dy + dz * dz; if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1e-4, k = (rr - d) / d; p.x += dx * k; p.y += dy * k; p.z += dz * k; bateu = true; } }
  for (const b of COL.cx) if (empurrarCaixa(p, r, b)) bateu = true;
  for (const b of COLB.cx) if (empurrarCaixa(p, r, b)) bateu = true;
  for (const c of COLB.cil) if (empurrarCil(p, r, c)) bateu = true;
  p.x = clamp(p.x, -LIM + 3, LIM - 3); p.z = clamp(p.z, -LIM + 3, LIM - 3); return bateu; }

// ---------- ferimentos e desmaio (sem sangue: só a tela fica vermelha) ----------
function ferir(d, txt) { if (JOG.desmaiando || !emJogo) return; JOG.vida = Math.max(0, JOG.vida - d); const el = $('dano'); el.style.opacity = 1; setTimeout(() => el.style.opacity = 0, 260); SOM.dano(); if (txt) msg(txt); if (JOG.vida <= 0) desmaiar(); }
function desmaiar() { JOG.desmaiando = true; $('escuro').style.opacity = 1; grande('Você desmaiou...', 2);
  setTimeout(() => { if (JOG.naBolha) sairBolha(); acordarEmCasa(); JOG.vida = 60; JOG.o2 = JOG.o2max; JOG.fome = Math.max(JOG.fome, 40); $('escuro').style.opacity = 0; JOG.desmaiando = false; msg('Você acordou em casa. Ufa! Cuidado lá fora.'); }, 1400); }
function acordarEmCasa() { const m = BASE[JOG.casa]; if (m && (m.tipo === 'sala' || m.tipo === 'obs')) entrarVol(V3(m.x, m.y, m.z).add(dirAng(Math.PI / 4, _a).multiplyScalar(1.5)), m.y, Math.PI / 4 + Math.PI); else entrarCapsula(); }

// ---------- lugares por dentro (cápsula, salas, corredores) ----------
const VOLS = []; const VOL_CAP = { tipo: 'cil', x: 0, z: 0, y: -0.15, r: 1.95, h: 3, cap: true };
function dentroDe(v, p) { if (p.y < v.y - 0.6 || p.y > v.y + v.h) return false; const dx = p.x - v.x, dz = p.z - v.z;
  if (v.tipo === 'cil') return dx * dx + dz * dz < v.r * v.r; const lx = dx * v.c - dz * v.s, lz = dx * v.s + dz * v.c; return Math.abs(lx) < v.hx && lz > v.z0 && lz < v.z1; }
function volEm(p) { let m = null; for (const v of VOLS) if (dentroDe(v, p) && (!m || v.y > m.y)) m = v; return m; }
function entrarVol(pe, piso, yaw) { JOG.dentro = true; JOG.naAgua = false; JOG.vel.set(0, 0, 0); JOG.pos.set(pe.x, piso + 1.55, pe.z); JOG.yaw = yaw; JOG.pitch = 0; SOM.porta(); }
function entrarCapsula() { entrarVol(V3(0, 0, 0.9), VOL_CAP.y, 0); }
function sairPara(p, yaw) { JOG.dentro = false; JOG.vel.set(0, 0, 0); JOG.pos.copy(p); JOG.yaw = yaw; JOG.pitch = 0; const h = altura(p.x, p.z) + 1; if (JOG.pos.y < h) JOG.pos.y = h; SOM.porta(); SOM.bolhas(); }
function andarDentro(dt) { const pe = _a.set(JOG.pos.x, JOG.pos.y - 1.55, JOG.pos.z); _fw.set(-Math.sin(JOG.yaw), 0, -Math.cos(JOG.yaw)); direita(_rt, JOG.yaw);
  const sp = ENT.turbo ? 5 : 3.3, mx = (_fw.x * -ENT.my + _rt.x * ENT.mx) * sp * dt, mz = (_fw.z * -ENT.my + _rt.z * ENT.mx) * sp * dt;
  if (!volEm(pe)) { const perto = VOLS.reduce((a, v) => { const d = Math.hypot(v.x - pe.x, v.z - pe.z); return !a || d < a[1] ? [v, d] : a; }, null); if (perto) { pe.x = perto[0].x; pe.z = perto[0].z; pe.y = perto[0].y; } }
  pe.x += mx; if (!volEm(pe)) pe.x -= mx; pe.z += mz; if (!volEm(pe)) pe.z -= mz;
  JOG.pisoVel -= 20 * dt; pe.y += JOG.pisoVel * dt; const v = volEm(_b.set(pe.x, pe.y + 0.5, pe.z)); const piso = v ? v.y : pe.y; if (pe.y <= piso) { pe.y = piso; JOG.pisoVel = 0; }
  JOG.pos.set(pe.x, pe.y + 1.55, pe.z); }

// ---------- nadar ----------
function nadar(dt) { frente(_fw, JOG.yaw, JOG.pitch); direita(_rt, JOG.yaw); const P = JOG.pos, sup = superficie(P.x, P.z);
  const sp = 4.2 * (JOG.nadadeiras ? 1.3 : 1) * (ENT.turbo ? 1.6 : 1), sobe = (ENT.cima ? 1 : 0) - (ENT.baixo ? 1 : 0);
  _a.copy(_fw).multiplyScalar(-ENT.my * sp).addScaledVector(_rt, ENT.mx * sp); _a.y += sobe * sp * 0.8;
  if (P.y >= sup - 0.2 && _a.y > 0) _a.y = 0;
  JOG.vel.lerp(_a, Math.min(1, dt * 2.6)); if (P.y > sup) JOG.vel.y -= 9.8 * dt;
  P.addScaledVector(JOG.vel, dt); colidir(P, 0.45); if (P.y > sup) { P.y = sup; if (JOG.vel.y > 0) JOG.vel.y = 0; }
  JOG.naAgua = P.y < sup - 0.15; }

// ---------- a Bolha (mini-submarino) ----------
let BOLHA = null;
function montarBolhaMesh() { const g = new THREE.Group(); g.rotation.order = 'YXZ'; const lar = MAT.laranja.clone(); lar.side = THREE.DoubleSide;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14), MAT.vidro));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, Math.PI * 0.66, Math.PI * 0.34), lar));
  const anel = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.12, 8, 28), MAT.metal); anel.rotation.x = Math.PI / 2; anel.position.y = -0.7; anel.scale.setScalar(0.88); g.add(anel);
  const mot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 1.2, 12).rotateX(Math.PI / 2), MAT.metal); mot.position.set(0, -0.1, 1.7); g.add(mot);
  const hel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 6, 18), MAT.escuro); hel.position.set(0, -0.1, 2.3); g.add(hel);
  const pa = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.04), MAT.escuro); pa.position.copy(hel.position); g.add(pa);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 10).rotateX(Math.PI / 2), lar); t.position.set(s * 1.65, -0.35, 0.5); g.add(t);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), MAT.luzAmarela); f.position.set(s * 0.6, -1.0, -1.15); g.add(f); }
  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.7), MAT.escuro); banco.position.set(0, -0.95, 0.25); g.add(banco);
  const painel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.3), MAT.escuro); painel.position.set(0, -0.75, -0.85); g.add(painel);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), MAT.luzAzul); tela.position.set(0, -0.6, -0.95); tela.rotation.x = -0.5; g.add(tela);
  cena.add(g); return { g, pa }; }
function criarBolha(p, dados) { if (BOLHA) { cena.remove(BOLHA.g); } const { g, pa } = montarBolhaMesh();
  BOLHA = Object.assign({ g, pa, pos: g.position, vel: V3(), yaw: 0, pitch: 0, casco: 100, lim: 200, subindo: false, avisoT: 0 }, dados || {}); g.position.copy(p); return BOLHA; }
function entrarBolha() { const B = BOLHA; if (!B) return;
  if (B.casco < 100 && tem([['titanio', 1]])) { gastar([['titanio', 1]]); B.casco = 100; msg('Você consertou a Bolha com 1 titânio. 🔧'); }
  JOG.naBolha = true; JOG.dentro = false; JOG.yaw = B.yaw; JOG.pitch = 0; SOM.porta(); grande('🫧 Bolha', 1.5); }
function sairBolha() { const B = BOLHA; JOG.naBolha = false; JOG.vel.set(0, 0, 0); JOG.pos.copy(B.pos); JOG.pos.y += 2.4; if (JOG.pos.y > superficie(B.pos.x, B.pos.z)) JOG.pos.y = superficie(B.pos.x, B.pos.z); colidir(JOG.pos, 0.45); B.yaw = JOG.yaw; SOM.porta(); }
function tickBolha(dt) { const B = BOLHA; if (!B) return; const P = B.pos;
  B.pa.rotation.z += dt * (JOG.naBolha ? 4 + B.vel.length() * 2 : 0.3);
  if (!JOG.naBolha) { B.vel.multiplyScalar(Math.max(0, 1 - dt * 2)); P.addScaledVector(B.vel, dt); colidir(P, 1.6); if (P.y > -0.9) P.y = -0.9; B.g.rotation.set(Math.sin(tempo * 0.7) * 0.04, B.yaw, Math.sin(tempo * 0.5) * 0.05); return; }
  frente(_fw, JOG.yaw, JOG.pitch); direita(_rt, JOG.yaw); const sp = ENT.turbo ? 16 : 10, sobe = (ENT.cima ? 1 : 0) - (ENT.baixo ? 1 : 0);
  if (B.subindo) { _a.set(0, 7, 0); if (P.y > -4) { B.subindo = false; msg('PDA: A Bolha chegou na superfície. Entre nela com 1 titânio na mochila para consertar.'); } }
  else { _a.copy(_fw).multiplyScalar(-ENT.my * sp).addScaledVector(_rt, ENT.mx * sp * 0.7); _a.y += sobe * sp * 0.7; }
  B.vel.lerp(_a, Math.min(1, dt * 1.6)); const v0 = B.vel.length(); _b.copy(P); P.addScaledVector(B.vel, dt);
  if (colidir(P, 1.6) && v0 > 7 && (B.batidaT || 0) < tempo) { B.batidaT = tempo + 1; tom(90, 0.25, 'sine', 0.2, 50); B.vel.multiplyScalar(0.3); }
  if (P.y > -0.9) { P.y = -0.9; if (B.vel.y > 0) B.vel.y = 0; }
  B.yaw = JOG.yaw; B.g.rotation.set(JOG.pitch * 0.7, JOG.yaw, -ENT.mx * 0.12);
  const prof = -P.y; if (prof > B.lim && !B.subindo) { B.casco = Math.max(0, B.casco - 6 * dt); if (B.avisoT < tempo) { B.avisoT = tempo + 3; SOM.alerta(); msg('PDA: Fundo demais para a Bolha! O casco está rachando! Suba!'); }
    if (B.casco <= 0) { B.subindo = true; B.casco = 15; grande('A Bolha está subindo sozinha!', 3); } }
  camera.position.set(P.x, P.y + 0.2, P.z); camera.rotation.set(JOG.pitch, JOG.yaw, 0); JOG.pos.copy(camera.position); JOG.naAgua = false; }

// ---------- jogador por quadro ----------
function tickJogador(dt) { if (!JOG.naOrca) { JOG.yaw -= ENT.cx; JOG.pitch = clamp(JOG.pitch - ENT.cy, -1.45, 1.45); }
  if (ORCA) tickOrca(dt);
  if (JOG.naOrca) { tickBolha(dt); JOG.alvoPos.copy(ORCA.pos); return; }
  if (JOG.naBolha) { tickBolha(dt); JOG.alvoPos.copy(BOLHA.pos); return; }
  tickBolha(dt); if (JOG.dentro) andarDentro(dt); else nadar(dt);
  camera.position.copy(JOG.pos); camera.rotation.set(JOG.pitch, JOG.yaw, 0); JOG.alvoPos.copy(JOG.pos); }

// ---------- BASES ----------
const MODS = {
  sala: { nome: 'Sala', ic: '🏠', txt: 'Sala redonda com fabricador e ar para respirar. Sua casa no fundo do mar!', custo: [['titanio', 4], ['placa', 1]], raio: 4, alto: 3.6 },
  tubo: { nome: 'Corredor', ic: '🚇', txt: 'Liga uma sala a outra. Encoste na sala para grudar.', custo: [['titanio', 2]], raio: 3.2, alto: 2.8 },
  vidro: { nome: 'Corredor de vidro', ic: '🔭', txt: 'Corredor transparente para ver os peixes passando.', custo: [['vidro', 2], ['titanio', 1]], raio: 3.2, alto: 2.8 },
  obs: { nome: 'Observatório', ic: '🫧', txt: 'Uma bolha de vidro gigante para olhar o mar.', custo: [['vidro', 3], ['titanio', 2]], raio: 4, alto: 4.1 },
};
const BASE = [];
const ehTubo = t => t === 'tubo' || t === 'vidro';
const dirAng = (th, v) => v.set(Math.sin(th), 0, Math.cos(th));
function portas(m) { if (ehTubo(m.tipo)) { const ax = Math.sin(m.ry), az = Math.cos(m.ry); return [{ x: m.x + ax * 3, y: m.y, z: m.z + az * 3, dx: ax, dz: az, k: 1 }, { x: m.x - ax * 3, y: m.y, z: m.z - az * 3, dx: -ax, dz: -az, k: -1 }]; }
  return [0, 1, 2, 3].map(i => { const th = i * Math.PI / 2; return { x: m.x + Math.sin(th) * 4, y: m.y, z: m.z + Math.cos(th) * 4, dx: Math.sin(th), dz: Math.cos(th), k: i * 2 }; }); }
function portaLigada(m, p) { for (const n of BASE) if (n !== m) for (const q of portas(n)) if (Math.abs(q.x - p.x) + Math.abs(q.y - p.y) + Math.abs(q.z - p.z) < 0.6) return true; return false; }
const MAT_B = { metal: Object.assign(MAT.metal.clone(), { side: THREE.DoubleSide }), escuro: Object.assign(MAT.escuro.clone(), { side: THREE.DoubleSide }), piso: new THREE.MeshStandardMaterial({ color: 0x6a747c, roughness: 0.8 }), faixa: new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.6 }) };
const MAT_FANT = new THREE.MeshBasicMaterial({ color: 0x5aff8a, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
function visualModulo(m, fant) { const g = new THREE.Group(); g.position.set(m.x, m.y, m.z); const M = k => fant ? MAT_FANT : (MAT_B[k] || MAT[k]);
  const add = (geo, mat, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const pernas = pts => { for (const [lx, lz] of pts) { const wx = m.x + lx, wz = m.z + lz, len = m.y - altura(wx, wz); if (len > 0.3) add(new THREE.CylinderGeometry(0.18, 0.3, len, 6), M('escuro'), lx, -len / 2, lz); } };
  if (ehTubo(m.tipo)) { g.rotation.y = m.ry; const vd = m.tipo === 'vidro', pa = vd ? M('vidro') : M('metal');
    add(new THREE.BoxGeometry(2.6, 0.2, 6), M('piso'), 0, -0.1, 0); add(new THREE.BoxGeometry(2.6, 0.2, 6), pa, 0, 2.7, 0);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.15, 2.6, 6), pa, s * 1.3, 1.3, 0);
    if (vd) for (const z of [-2.95, 0, 2.95]) { add(new THREE.BoxGeometry(2.8, 0.18, 0.18), M('metal'), 0, 2.75, z); for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.18, 2.8, 0.18), M('metal'), s * 1.35, 1.3, z); }
    if (!fant) for (const p of portas(m)) if (!portaLigada(m, p)) { add(new THREE.BoxGeometry(2.6, 2.8, 0.15), M('metal'), 0, 1.3, p.k * 3); add(new THREE.CircleGeometry(0.45, 14), M('vidro'), 0, 1.5, p.k * 3.09, p.k > 0 ? 0 : Math.PI); }
    add(new THREE.PlaneGeometry(0.5, 5.6).rotateX(Math.PI / 2), M('luzAmarela'), 0, 2.58, 0);
    if (!fant) { const c = Math.cos(m.ry), s = Math.sin(m.ry); pernas([[s * 2.4, c * 2.4], [-s * 2.4, -c * 2.4]].map(([lx, lz]) => [lx, lz])); g.children.slice(-2).forEach(o => { const wx = o.position.x, wz = o.position.z; o.position.set(wx * c - wz * s, o.position.y, wx * s + wz * c); }); }
    return g; }
  add(new THREE.CylinderGeometry(4, 4, 0.3, 24), M('piso'), 0, -0.15, 0);
  const lig = fant ? [] : portas(m).filter(p => portaLigada(m, p)).map(p => p.k);
  if (m.tipo === 'obs') { add(new THREE.SphereGeometry(4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('vidro'), 0, 0, 0); add(new THREE.TorusGeometry(4, 0.2, 6, 32).rotateX(Math.PI / 2), M('metal'), 0, 0.1, 0); add(new THREE.TorusGeometry(2.8, 0.15, 6, 28).rotateX(Math.PI / 2 - 0.0), M('metal'), 0, 2.85, 0); }
  else { for (let k = 0; k < 8; k++) { if (lig.includes(k)) continue; const t0 = k * Math.PI / 4 - Math.PI / 8, jan = k % 2 === 1 && k !== 1 && k !== 5;
      if (jan) { add(new THREE.CylinderGeometry(4, 4, 1, 3, 1, true, t0, Math.PI / 4), M('metal'), 0, 0.5, 0); add(new THREE.CylinderGeometry(4, 4, 1.4, 3, 1, true, t0, Math.PI / 4), M('vidro'), 0, 1.7, 0); add(new THREE.CylinderGeometry(4, 4, 0.8, 3, 1, true, t0, Math.PI / 4), M('metal'), 0, 2.8, 0); }
      else add(new THREE.CylinderGeometry(4, 4, 3.2, 3, 1, true, t0, Math.PI / 4), M('metal'), 0, 1.6, 0); }
    add(new THREE.CylinderGeometry(4.05, 4.05, 0.3, 24), M('metal'), 0, 3.35, 0); add(new THREE.CylinderGeometry(2, 4.05, 0.8, 24), M('metal'), 0, 3.85, 0);
    add(new THREE.CircleGeometry(0.8, 16).rotateX(Math.PI / 2), M('luzAmarela'), 0, 3.18, 0);
    const fab = add(new THREE.BoxGeometry(1.2, 1.5, 0.5), M('metal'), Math.sin(5 * Math.PI / 4) * 3.5, 1.0, Math.cos(5 * Math.PI / 4) * 3.5, 5 * Math.PI / 4); const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), M('luzAzul')); tl.position.set(0, 0.3, 0.26); fab.add(tl); }
  const th = Math.PI / 4; const porta = add(new THREE.BoxGeometry(1.4, 2.3, 0.2), M('escuro'), Math.sin(th) * 4.02, 1.15, Math.cos(th) * 4.02, th); const fx = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.25), M('faixa')); fx.position.y = 1.2; porta.add(fx);
  for (const k of lig) { const t = k * Math.PI / 4; add(new THREE.BoxGeometry(3.0, 3.2, 0.3), M('escuro'), Math.sin(t) * 4, 1.6, Math.cos(t) * 4, t).scale.set(1, 1, 0.3); g.children[g.children.length - 1].visible = false; }
  if (!fant) pernas([[2.8, 2.8], [-2.8, 2.8], [2.8, -2.8], [-2.8, -2.8]]);
  return g; }
let LUZ_BASE = null;
function refazerBase() { for (const m of BASE) { if (m.g) cena.remove(m.g); m.g = visualModulo(m, false); cena.add(m.g); }
  VOLS.length = 0; VOLS.push(VOL_CAP); COLB.cil.length = 0; COLB.cx.length = 0; COLB.cil.push({ x: 0, z: 0, y0: -0.8, y1: 4.2, r: 2.5, cap: true });
  for (const m of BASE) { if (ehTubo(m.tipo)) { const ps = portas(m), z1 = portaLigada(m, ps[0]) ? 3.7 : 2.7, z0 = portaLigada(m, ps[1]) ? -3.7 : -2.7;
      VOLS.push({ tipo: 'cx', x: m.x, z: m.z, y: m.y, c: Math.cos(m.ry), s: Math.sin(m.ry), hx: 1.0, z0, z1, h: 2.5, m }); COLB.cx.push({ cx: m.x, cy: m.y + 1.3, cz: m.z, hx: 1.4, hy: 1.45, hz: 3, c: Math.cos(m.ry), s: Math.sin(m.ry) }); }
    else { VOLS.push({ tipo: 'cil', x: m.x, z: m.z, y: m.y, r: m.tipo === 'obs' ? 3.4 : 3.65, h: m.tipo === 'obs' ? 3.7 : 3.1, m }); COLB.cil.push({ x: m.x, z: m.z, y0: m.y - 0.3, y1: m.y + MODS[m.tipo].alto, r: 4.1 }); } }
  if (ORCA) { VOLS.push(ORCA.vol); COLB.cx.push(ORCA.col); }
  if (!LUZ_BASE) { LUZ_BASE = new THREE.PointLight(0xfff0d0, 0, 16, 1.5); cena.add(LUZ_BASE); } }
// fantasma (prévia) na hora de construir
const CONS = { tipo: null, g: null, ry: 0, ok: false, alvo: null, chave: '' };
function comecarConstruir(tipo) { JOG.construindo = tipo; CONS.tipo = tipo; CONS.ry = 0; CONS.chave = ''; fecharPDA(); msg('Escolha o lugar. ' + (temToque ? 'USAR = colocar · SCAN = girar · 📟 = cancelar' : 'E/clique = colocar · R = girar · Esc = cancelar')); }
function pararConstruir() { JOG.construindo = null; if (CONS.g) cena.remove(CONS.g); CONS.g = null; CONS.chave = ''; $('acao').hidden = true; }
function tickConstruir() { const t = CONS.tipo, D = MODS[t]; if (ENT.novo.cancelar || ENT.novo.pda) { pararConstruir(); return; } if (ENT.novo.girar || (temToque && ENT.novo.scan)) CONS.ry += Math.PI / 2;
  frente(_fw, JOG.yaw, JOG.pitch); const G = _a.copy(JOG.pos).addScaledVector(_fw, t === 'sala' || t === 'obs' ? 10 : 8); let alvo = { x: G.x, y: G.y - 1.4, z: G.z, ry: ehTubo(t) ? CONS.ry % Math.PI : 0, snap: false }, melhor = 11;
  for (const m of BASE) for (const p of portas(m)) { if (portaLigada(m, p)) continue; const off = ehTubo(t) ? 3 : 4, cx = p.x + p.dx * off, cz = p.z + p.dz * off, d = Math.hypot(cx - G.x, p.y - alvo.y, cz - G.z);
    if (d < melhor) { melhor = d; alvo = { x: cx, y: p.y, z: cz, ry: ehTubo(t) ? Math.atan2(p.dx, p.dz) : 0, snap: true }; } }
  let ok = true, pq = ''; if (alvo.y + D.alto > -0.8) { ok = false; pq = 'raso demais'; } if (altura(alvo.x, alvo.z) > alvo.y - 0.1) { ok = false; pq = 'dentro do chão'; }
  for (const m of BASE) if (Math.hypot(m.x - alvo.x, m.z - alvo.z) < D.raio + MODS[m.tipo].raio - 0.6 && Math.abs(m.y - alvo.y) < 4) { ok = false; pq = 'encostando em outra parte'; }
  if (Math.hypot(alvo.x, alvo.z) < 8 && alvo.y > -6) { ok = false; pq = 'perto da cápsula'; }
  const falta = !tem(D.custo); const chave = t + alvo.ry.toFixed(2); if (chave !== CONS.chave) { if (CONS.g) cena.remove(CONS.g); CONS.g = visualModulo({ tipo: t, x: 0, y: 0, z: 0, ry: alvo.ry }, true); cena.add(CONS.g); CONS.chave = chave; }
  CONS.g.position.set(alvo.x, alvo.y, alvo.z); MAT_FANT.color.setHex(ok && !falta ? 0x5aff8a : 0xff5a5a);
  const el = $('acao'); el.hidden = false; el.innerHTML = ok ? (falta ? '❌ Falta material para ' + D.nome : `<b>${temToque ? 'USAR' : 'E'}</b>Colocar ${D.nome}${alvo.snap ? ' 🔗' : ''}`) : '❌ Não dá: ' + pq;
  if (ENT.novo.usar && ok && !falta) { gastar(D.custo); BASE.push({ tipo: t, x: alvo.x, y: alvo.y, z: alvo.z, ry: alvo.ry }); refazerBase(); SOM.construir(); msg('✅ Construído: ' + D.ic + ' ' + D.nome); colidir(JOG.pos, 0.45); evento('construir', t); if (!tem(D.custo)) pararConstruir(); } }
// portas, fabricadores e luz das bases
function portasBase(lista) {
  const cap = CAPSULA.g.position; if (JOG.dentro) { const vc = volEm(_c.set(JOG.pos.x, JOG.pos.y - 1.5, JOG.pos.z));
    if (vc && vc.cap) { lista.push({ p: V3(0, VOL_CAP.y + 1.3, 1.9), r: 1.6, txt: 'Sair para o mar', fazer: () => sairPara(V3(0, -0.9, 4.6), Math.PI) }); lista.push({ p: V3(0, cap.y - 0.3, -2.0), r: 2.2, txt: 'Usar fabricador', fazer: () => abrirPDA('fab') }); }
    BASE.forEach((m, i) => { if (ehTubo(m.tipo)) return; const th = Math.PI / 4, d = dirAng(th, V3()); lista.push({ p: V3(m.x + d.x * 3.4, m.y + 1.3, m.z + d.z * 3.4), r: 1.8, txt: 'Sair para o mar', fazer: () => sairPara(V3(m.x + d.x * 6, m.y + 1.2, m.z + d.z * 6), th) });
      if (m.tipo === 'sala') { const f = dirAng(5 * Math.PI / 4, V3()); lista.push({ p: V3(m.x + f.x * 3.4, m.y + 1.1, m.z + f.z * 3.4), r: 2.2, txt: 'Usar fabricador', fazer: () => { JOG.casa = i; abrirPDA('fab'); } }); } });
    return; }
  if (JOG.naBolha) return;
  lista.push({ p: V3(0, cap.y - 0.4, 2.7), r: 2.8, txt: 'Entrar na cápsula', fazer: entrarCapsula });
  BASE.forEach((m, i) => { if (ehTubo(m.tipo)) return; const th = Math.PI / 4, d = dirAng(th, V3()); lista.push({ p: V3(m.x + d.x * 4.6, m.y + 1.2, m.z + d.z * 4.6), r: 2.8, txt: 'Entrar na base', fazer: () => { JOG.casa = i; entrarVol(V3(m.x + d.x * 2.4, 0, m.z + d.z * 2.4), m.y, th); } }); });
  if (BOLHA && !JOG.naBolha) lista.push({ p: BOLHA.pos, r: 4.2, txt: BOLHA.casco < 100 ? 'Entrar na Bolha (consertar 🔧)' : 'Entrar na Bolha', fazer: entrarBolha }); }
function tickLuzBase() { if (!LUZ_BASE) return; let m = null; if (JOG.dentro) { const v = volEm(_c.set(JOG.pos.x, JOG.pos.y - 1.5, JOG.pos.z)); if (v && v.m) m = v.m; }
  if (!m) { let md = 40; for (const n of BASE) { const d = Math.hypot(n.x - JOG.pos.x, n.y - JOG.pos.y, n.z - JOG.pos.z); if (d < md) { md = d; m = n; } } }
  if (m) { LUZ_BASE.position.set(m.x, m.y + 2.6, m.z); LUZ_BASE.intensity = 1.1; } else LUZ_BASE.intensity = 0; }
