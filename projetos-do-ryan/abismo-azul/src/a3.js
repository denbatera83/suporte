
// =================== BICHOS DO MAR (todos inventados para este jogo) ===================
const ESPECIES = {
  pipoca: { nome: 'Peixe-pipoca', txt: 'Peixinho amarelo que nada em cardume. Quando leva um susto, todos fogem juntos, como pipoca estourando! Vive no Recife Raso.' },
  lanterninha: { nome: 'Peixe-lanterninha', txt: 'Tem uma bolinha azul que brilha na testa. Ajuda os outros peixes a enxergar na Floresta de Algas.' },
  espelho: { nome: 'Peixe-espelho', txt: 'As escamas são prateadas como um espelho. Nas Planícies de Areia, brilham quando o sol bate.' },
  raia: { nome: 'Raia-vela', txt: 'Plana devagar batendo as asas como uma pipa debaixo da água. É calma e adora seguir mergulhadores.' },
  medusa: { nome: 'Medusa-lume', txt: 'Uma água-viva que brilha cor-de-rosa. CUIDADO: os tentáculos dão um choquinho se você encostar!' },
  mordisco: { nome: 'Mordisco', txt: 'Peixe laranja e mal-humorado do Planalto Vermelho. Protege o território e dá mordidas em quem chega perto. Fuja nadando rápido!' },
  baleia: { nome: 'Baleia-gentil', txt: 'O maior animal do planeta! Tem 22 metros, canta músicas graves e nunca machuca ninguém. As manchas brilham à noite.' },
  serpente: { nome: 'Serpente-lanterna', txt: 'Um gigante comprido que vive em volta da Fenda Profunda. Usa a luz da antena para achar comida no escuro. Ela não gosta de visitas: se chegar perto, dá um ESBARRÃO forte e ruge!' },
  torre: { nome: 'Torre Antiga', txt: 'Uma construção muito antiga no fundo da Fenda. Ninguém sabe quem fez. Tem três buracos que parecem pedir três Cristais-luz...' },
};
const CRIATURAS = [];
const matCria = (extra) => comCausticas(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.55, metalness: 0.1 }, extra || {})));

// ---------- cardumes ----------
const CARDUMES = [];
function montarCardumes() { const sr = semente(71), corpo = new THREE.SphereGeometry(1, 8, 6); corpo.scale(0.11, 0.17, 0.34); const rabo = new THREE.ConeGeometry(0.14, 0.22, 4); rabo.rotateX(-Math.PI / 2); rabo.translate(0, 0, -0.4);
  const olho = new THREE.SphereGeometry(0.04, 5, 4); const geo = juntar([pintar(corpo, 0xffffff), pintar(rabo, 0xdddddd), pintar(olho.clone().translate(0.08, 0.05, 0.2), 0x111111), pintar(olho.clone().translate(-0.08, 0.05, 0.2), 0x111111)]);
  const defs = [['pipoca', ['recife'], 0xffd84a, 7], ['lanterninha', ['algas'], 0x4ab8ff, 5], ['espelho', ['areia', 'grama'], 0xd8e4ee, 5]]; let tot = 0; const lista = [];
  for (const [esp, biomas, cor, nC] of defs) for (let c = 0; c < nC * (OPC.q > 0 ? 1 : BATATA ? 0.4 : 0.6); c++) { const pt = pontoEm(sr, biomas); if (!pt) continue; const n = 10 + ((sr() * 8) | 0);
    const C = { esp, biomas, centro: V3(pt[0], pt[1] + 3 + sr() * 4, pt[2]), alvo: null, peixes: [], ini: tot, cor }; for (let k = 0; k < n; k++) C.peixes.push({ off: V3(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2)), pos: C.centro.clone(), fase: rnd(0, 6), vel: V3() }); tot += n; CARDUMES.push(C); }
  const im = new THREE.InstancedMesh(geo, matCria({ emissive: 0x000000 }), tot); im.frustumCulled = false; const c3 = new THREE.Color();
  for (const C of CARDUMES) C.peixes.forEach((p, k) => { c3.setHex(C.cor).offsetHSL(rnd(-0.03, 0.03), 0, rnd(-0.1, 0.1)); im.setColorAt(C.ini + k, c3); }); im.instanceColor.needsUpdate = true; cena.add(im); CARDUMES.im = im; }
const _f1 = V3(), _f2 = V3(), _mf = new THREE.Matrix4(), _qf = new THREE.Quaternion(), _sf = V3(1, 1, 1), _up = V3(0, 1, 0);
function tickCardumes(dt, P) { const im = CARDUMES.im; if (!im) return;
  for (const C of CARDUMES) { const longe = C.centro.distanceTo(P) > 90;
    if (!C.alvo || C.centro.distanceTo(C.alvo) < 2) { for (let k = 0; k < 8; k++) { const x = C.centro.x + rnd(-30, 30), z = C.centro.z + rnd(-30, 30); if (Math.abs(x) < LIM && Math.abs(z) < LIM && C.biomas.includes(bioma(x, z))) { const y = altura(x, z); C.alvo = V3(x, Math.min(-2, y + rnd(2, 8)), z); break; } } if (!C.alvo) C.alvo = C.centro.clone(); }
    const fugir = C.centro.distanceTo(P) < 7; _f1.copy(C.alvo).sub(C.centro); const d = _f1.length(); if (d > 0.01) C.centro.addScaledVector(_f1, Math.min(d, (fugir ? 4.5 : 1.6) * dt) / d);
    if (fugir) { _f2.copy(C.centro).sub(P); _f2.y *= 0.3; C.centro.addScaledVector(_f2.normalize(), 3 * dt); }
    if (longe) continue;
    C.peixes.forEach((p, k) => { const t = tempo * 0.9 + p.fase; _f1.set(C.centro.x + p.off.x + Math.sin(t) * 0.8, C.centro.y + p.off.y + Math.sin(t * 1.7) * 0.3, C.centro.z + p.off.z + Math.cos(t) * 0.8);
      const dp = p.pos.distanceTo(P); if (dp < 3.5) { _f2.copy(p.pos).sub(P).normalize(); _f1.addScaledVector(_f2, (3.5 - dp) * 2); }
      _f2.copy(_f1).sub(p.pos); p.vel.lerp(_f2.multiplyScalar(3), Math.min(1, dt * 3)); p.pos.addScaledVector(p.vel, dt); const ch = altura(p.pos.x, p.pos.z) + 0.6; if (p.pos.y < ch) p.pos.y = ch; if (p.pos.y > -0.5) p.pos.y = -0.5;
      if (p.vel.lengthSq() > 0.001) { _f2.copy(p.pos).add(p.vel); _mf.lookAt(_f2, p.pos, _up); _qf.setFromRotationMatrix(_mf); } _mf.compose(p.pos, _qf, _sf); im.setMatrixAt(C.ini + k, _mf); }); }
  im.instanceMatrix.needsUpdate = true; }

// ---------- bichos grandes ----------
function criatura(esp, mesh, pos, tick, extra) { mesh.position.copy(pos); cena.add(mesh); const c = Object.assign({ esp, mesh, pos: mesh.position, vel: V3(), tick, raioScan: 2.5, t: rnd(0, 10) }, extra || {}); CRIATURAS.push(c); return c; }
function nadarPara(c, alvo, vel, dt, giro = 2) { _f1.copy(alvo).sub(c.pos); const d = _f1.length(); if (d < 0.01) return d; _f1.multiplyScalar(1 / d); c.vel.lerp(_f1.multiplyScalar(vel), Math.min(1, dt * giro)); c.pos.addScaledVector(c.vel, dt);
  const ch = altura(c.pos.x, c.pos.z) + (c.alto || 1); if (c.pos.y < ch) c.pos.y = ch; if (c.pos.y > -(c.raso || 1)) c.pos.y = -(c.raso || 1);
  if (c.vel.lengthSq() > 0.01) { _f2.copy(c.pos).add(c.vel); const q = c.mesh.quaternion.clone(); c.mesh.lookAt(_f2); c.mesh.quaternion.slerp(q, 0.0).normalize(); } return d; }
function alvoNoBioma(c, biomas, raio, yMin, yMax) { for (let k = 0; k < 12; k++) { const x = (c.casa || c.pos).x + rnd(-raio, raio), z = (c.casa || c.pos).z + rnd(-raio, raio); if (Math.abs(x) > LIM - 5 || Math.abs(z) > LIM - 5 || !biomas.includes(bioma(x, z))) continue; const h = altura(x, z); return V3(x, clamp(h + rnd(yMin, yMax), h + 1, -1.5), z); } return (c.casa || c.pos).clone(); }

function montarRaias() { const sr = semente(81);
  for (let i = 0; i < 5; i++) { const pt = pontoEm(sr, ['areia', 'recife']); if (!pt) continue; const g = new THREE.Group();
    const corpo = new THREE.SphereGeometry(1, 12, 8); corpo.scale(0.9, 0.18, 1.1); const asa = new THREE.BufferGeometry(); asa.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.9, 2.6, 0, -0.2, 0, 0, -0.9], 3)); asa.computeVertexNormals();
    const m = matCria({ side: THREE.DoubleSide }); g.add(new THREE.Mesh(pintar(corpo, 0x3a6aa8), m)); const ad = new THREE.Mesh(pintar(asa, 0x4a7ab8), m), ae = new THREE.Mesh(pintar(asa.clone().scale(-1, 1, 1), 0x4a7ab8), m); g.add(ad); g.add(ae);
    const rabo = new THREE.Mesh(pintar(new THREE.CylinderGeometry(0.03, 0.08, 2.6, 4).rotateX(Math.PI / 2).translate(0, 0, -2.2), 0x2a4a78), m); g.add(rabo); g.scale.setScalar(1.3);
    criatura('raia', g, V3(pt[0], pt[1] + 4, pt[2]), (c, dt) => { if (!c.alvo || c.pos.distanceTo(c.alvo) < 3) c.alvo = alvoNoBioma(c, ['areia', 'recife'], 40, 2, 9); nadarPara(c, c.alvo, 2.4, dt, 0.8); const b = Math.sin(c.t * 2.2) * 0.45; ad.rotation.z = b; ae.rotation.z = -b; }, { asas: [ad, ae], casa: V3(pt[0], 0, pt[2]), raioScan: 4, alto: 1.5 }); } }

function montarMedusas() { const sr = semente(83);
  for (let i = 0; i < 16 * (OPC.q > 0 ? 1 : BATATA ? 0.4 : 0.7); i++) { const pt = pontoEm(sr, ['algas', 'recife', 'abismo', 'grama']); if (!pt) continue; const g = new THREE.Group();
    const sino = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8ad8, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); g.add(sino);
    const tm = new THREE.MeshBasicMaterial({ color: 0xffb8ec, transparent: true, opacity: 0.6 }); for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.01, 1.6, 3), tm); const a = k / 6 * 6.28; t.position.set(Math.cos(a) * 0.35, -0.8, Math.sin(a) * 0.35); g.add(t); }
    const y = lerp(pt[1] + 2, -3, sr()); criatura('medusa', g, V3(pt[0], y, pt[2]), (c, dt) => { const p = 1 + Math.sin(c.t * 2.5) * 0.12; sino.scale.set(p, 1 / p, p); c.pos.y += Math.sin(c.t * 0.6) * dt * 0.4; c.pos.x += Math.sin(c.t * 0.21) * dt * 0.3; }, { raioScan: 1.5, choque: true }); } }

function montarMordiscos() { const sr = semente(87);
  for (let i = 0; i < 6; i++) { const pt = pontoEm(sr, ['grama']); if (!pt) continue; const g = new THREE.Group(), m = matCria();
    const corpo = new THREE.SphereGeometry(1, 12, 8); corpo.scale(0.45, 0.55, 1.2); g.add(new THREE.Mesh(pintar(corpo, 0xff7a3a), m));
    const listra = new THREE.Mesh(pintar(new THREE.TorusGeometry(0.5, 0.06, 5, 14).scale(0.9, 1.05, 1), 0x3a1a10), m); listra.position.z = -0.2; g.add(listra);
    const queixo = new THREE.Group(); queixo.position.set(0, -0.15, 0.85); g.add(queixo); queixo.add(new THREE.Mesh(pintar(new THREE.BoxGeometry(0.55, 0.14, 0.5).translate(0, -0.07, 0.2), 0xe85a2a), m));
    for (let k = -2; k <= 2; k++) { const d = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.position.set(k * 0.1, 0.07, 0.42); queixo.add(d); }
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff08a })); o.position.set(s * 0.3, 0.25, 0.85); g.add(o); }
    const cauda = new THREE.Mesh(pintar(new THREE.ConeGeometry(0.5, 0.9, 4).rotateX(Math.PI / 2).scale(0.3, 1, 1).translate(0, 0, -1.5), 0xe85a2a), m); g.add(cauda);
    criatura('mordisco', g, V3(pt[0], pt[1] + 3, pt[2]), (c, dt) => { cauda.rotation.y = Math.sin(c.t * (c.estado === 'cacar' ? 14 : 6)) * 0.4; queixo.rotation.x = c.estado === 'cacar' ? 0.2 + Math.sin(c.t * 10) * 0.2 : 0;
      const dJ = c.pos.distanceTo(JOG.alvoPos), pode = JOG.naAgua && !JOG.dentro && bioma(c.pos.x, c.pos.z) === 'grama';
      if (c.estado === 'fugir') { c.fugaT -= dt; _f1.copy(c.pos).sub(JOG.alvoPos).normalize().multiplyScalar(20).add(c.pos); nadarPara(c, _f1, 6, dt); if (c.fugaT <= 0) c.estado = 'vagar'; return; }
      if (pode && dJ < 20 && bioma(JOG.alvoPos.x, JOG.alvoPos.z) === 'grama') { if (c.estado !== 'cacar') { c.estado = 'cacar'; tom(180, 0.4, 'sawtooth', 0.08, 120); } nadarPara(c, JOG.alvoPos, 7.2, dt, 3);
        if (dJ < 2.0) { morder(c, 12); c.estado = 'fugir'; c.fugaT = 4; } return; }
      c.estado = 'vagar'; if (!c.alvo || c.pos.distanceTo(c.alvo) < 2) c.alvo = alvoNoBioma(c, ['grama'], 35, 1, 6); nadarPara(c, c.alvo, 3, dt); }, { estado: 'vagar', casa: V3(pt[0], 0, pt[2]), raioScan: 3, alto: 1 }); } }
function morder(c, dano) { if (JOG.naBolha && BOLHA) { BOLHA.casco = Math.max(0, BOLHA.casco - dano * 0.6); msg('PDA: O casco da Bolha levou uma pancada!'); SOM.dano(); return; } ferir(dano, 'Ai! Uma mordida do ' + ESPECIES[c.esp].nome + '!'); _f1.copy(JOG.pos).sub(c.pos).normalize(); JOG.vel.addScaledVector(_f1, 6); }

function montarBaleias() { for (const [x, z] of [[-200, 160], [-260, -230]]) { const g = new THREE.Group(), m = matCria({ roughness: 0.8 });
    const corpo = new THREE.SphereGeometry(1, 20, 14); corpo.scale(3.6, 3.0, 11); g.add(new THREE.Mesh(pintar(corpo, 0x4a6a8a), m));
    const barriga = new THREE.SphereGeometry(1, 16, 10); barriga.scale(3.0, 2.2, 9.5); barriga.translate(0, -1.2, 0.5); g.add(new THREE.Mesh(pintar(barriga, 0xc8d4dc), m));
    const cauda = new THREE.Group(); cauda.position.z = -10; g.add(cauda); cauda.add(new THREE.Mesh(pintar(new THREE.SphereGeometry(1, 10, 6).scale(5, 0.35, 1.6).translate(0, 0, -2.5), 0x3a5a7a), m));
    for (const s of [-1, 1]) { const b = new THREE.Mesh(pintar(new THREE.SphereGeometry(1, 10, 6).scale(3.5, 0.3, 1.3), 0x3a5a7a), m); b.position.set(s * 4.5, -1, 3); b.rotation.z = s * 0.3; g.add(b); }
    const pint = new THREE.MeshBasicMaterial({ color: 0x8ae8ff }); for (let k = 0; k < 14; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), pint); const a = rnd(-1.2, 1.2), zz = rnd(-8, 8); p.position.set(Math.sin(a) * 3.3 * Math.sqrt(1 - (zz / 11) ** 2), Math.cos(a) * 2.7 * Math.sqrt(1 - (zz / 11) ** 2), zz); g.add(p); }
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0x101820 })); o.position.set(s * 2.6, 0.2, 8.5); g.add(o); }
    const c = criatura('baleia', g, V3(x, -22, z), (c, dt) => { c.ang += dt * 0.035; _f1.set(c.casa.x + Math.cos(c.ang) * 70, -20 + Math.sin(c.ang * 2) * 6, c.casa.z + Math.sin(c.ang) * 70); const h = altura(_f1.x, _f1.z) + 8; if (_f1.y < h) _f1.y = Math.min(-6, h); nadarPara(c, _f1, 3.2, dt, 0.4); cauda.rotation.x = Math.sin(c.t * 0.9) * 0.25;
      c.cantoT -= dt; if (c.cantoT <= 0) { c.cantoT = rnd(25, 45); if (c.pos.distanceTo(JOG.pos) < 110 && emJogo) SOM.baleia(); } }, { casa: V3(x, 0, z), ang: rnd(0, 6), raioScan: 14, cantoT: 10, alto: 6 }); } }

let SERPENTE = null;
function montarSerpente() { const n = OPC.q > 0 ? 26 : BATATA ? 12 : 18, segs = [], m = matCria({ roughness: 0.4, metalness: 0.2 }), pontos = new THREE.MeshBasicMaterial({ color: 0x5ae8ff }), geoS = pintar(new THREE.SphereGeometry(1, 12, 8), 0x1a2a58);
  for (let k = 0; k < n; k++) { const r = k === 0 ? 2.4 : 2.2 * (1 - k / n * 0.75), s = new THREE.Mesh(geoS, m); s.scale.set(r, r * 0.85, r * 1.4); cena.add(s);
    if (k % 2 === 0) for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), pontos); p.position.set(sd * 0.75, 0.45, 0); s.add(p); } segs.push(s); }
  const cab = segs[0]; for (const sd of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa83a })); o.position.set(sd * 0.55, 0.35, 0.7); cab.add(o); }
  const boca = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.8), new THREE.MeshBasicMaterial({ color: 0x050510 })); boca.position.set(0, -0.25, 0.75); cab.add(boca);
  const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 4), m); antena.position.set(0, 1.2, 0.5); antena.rotation.x = 0.6; cab.add(antena);
  const isca = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbffcff })); isca.position.set(0, 2.2, 1.2); cab.add(isca);
  const luz = new THREE.PointLight(0x7af0ff, 1.4, 30, 1.6); luz.position.copy(isca.position); cab.add(luz);
  const rastro = []; for (let k = 0; k < n * 6; k++) rastro.push(V3(FENDA.x + 90, -150, FENDA.z));
  SERPENTE = criatura('serpente', new THREE.Group(), V3(FENDA.x + 90, -150, FENDA.z), (c, dt) => {
    const P = JOG.alvoPos, dJ = c.cab.distanceTo(P), perto = (bioma(P.x, P.z) === 'fenda' || bioma(P.x, P.z) === 'abismo') && P.y < -80 && !JOG.dentro;
    if (c.estado === 'volta') { c.volT -= dt; if (c.volT <= 0) c.estado = 'ronda'; }
    if (c.estado === 'ronda' && perto && dJ < 48) { c.estado = 'ataque'; SOM.rugido(); grande('😱 Serpente-lanterna!', 2.5); }
    if (c.estado === 'ataque' && (!perto || dJ > 80)) c.estado = 'ronda';
    let alvo;
    if (c.estado === 'ataque') { alvo = P; if (dJ < 5.5) { c.estado = 'volta'; c.volT = 14; SOM.rugido(); if (JOG.naBolha && BOLHA) { BOLHA.casco = Math.max(0, BOLHA.casco - 30); msg('PDA: A Bolha levou um esbarrão enorme!'); } else ferir(25, 'A Serpente-lanterna te deu um esbarrão!'); _f1.copy(P).sub(c.cab).normalize(); (JOG.naBolha && BOLHA ? BOLHA.vel : JOG.vel).addScaledVector(_f1, 16); } }
    else { c.ang += dt * (c.estado === 'volta' ? 0.12 : 0.07); alvo = _f2.set(FENDA.x + Math.cos(c.ang) * 95, -140 + Math.sin(c.ang * 3) * 35, FENDA.z + Math.sin(c.ang) * 95); }
    const vel = c.estado === 'ataque' ? 11 : 7; _f1.copy(alvo).sub(c.cab); const d = _f1.length(); if (d > 0.01) c.dir.lerp(_f1.multiplyScalar(1 / d), Math.min(1, dt * (c.estado === 'ataque' ? 1.6 : 0.8))).normalize(); c.cab.addScaledVector(c.dir, vel * dt);
    const ch = altura(c.cab.x, c.cab.z) + 4; if (c.cab.y < ch) c.cab.y = ch; if (c.cab.y > -30) c.cab.y = -30;
    rastro.unshift(c.cab.clone()); rastro.length = n * 6; const longe = dJ > 260;
    segs.forEach((s, k) => { if (longe && k > 0) { s.visible = false; return; } s.visible = true; const p = rastro[Math.min(rastro.length - 1, k * 6)], q = rastro[Math.min(rastro.length - 1, k * 6 + 3)]; s.position.copy(p); s.position.y += Math.sin(c.t * 2 - k * 0.5) * 0.3; _f2.copy(p).add(p).sub(q); s.lookAt(_f2); });
    isca.scale.setScalar(1 + Math.sin(c.t * 4) * 0.2);
  }, { estado: 'ronda', ang: 0, cab: V3(FENDA.x + 90, -150, FENDA.z), dir: V3(0, 0, 1), raioScan: 9, segs });
  SERPENTE.pos = SERPENTE.cab; }

function tickCriaturas(dt) { for (const c of CRIATURAS) { c.t += dt; const d = c.pos.distanceTo(JOG.pos); if (d > 240 && c.esp !== 'serpente' && c.esp !== 'baleia') { c.mesh.visible = false; continue; } c.mesh.visible = true; c.tick(c, dt);
    if (c.choque && d < 1.3 && !JOG.naBolha && !JOG.dentro && (c.choqueT || 0) < tempo) { c.choqueT = tempo + 2; SOM.zap(); ferir(6, 'Ai! Choquinho da Medusa-lume!'); _f1.copy(JOG.pos).sub(c.pos).normalize(); JOG.vel.addScaledVector(_f1, 5); } } }
