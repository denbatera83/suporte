
// =================== A ORCA: submarino gigante (40 m) onde dá para andar por dentro ===================
let ORCA = null;
function estrelaGeo(r1, r2) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 : r1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); }
function montarOrcaMesh() { const g = new THREE.Group(), D = THREE.DoubleSide;
  const branco = comCausticas(new THREE.MeshStandardMaterial({ color: 0xeef2f4, roughness: 0.4, metalness: 0.25 })), dentroM = new THREE.MeshStandardMaterial({ color: 0x7d8f9c, roughness: 0.7, metalness: 0.2, side: THREE.BackSide }), azul = new THREE.MeshStandardMaterial({ color: 0x1f7fb8, roughness: 0.45, metalness: 0.2, side: D });
  const vid = new THREE.MeshStandardMaterial({ color: 0x8fe0ff, roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false, side: D }), janela = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, side: D }), amarelo = new THREE.MeshBasicMaterial({ color: 0xffc23a, side: D });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const casca = (t0, tl, sx, sy, sz) => new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, t0, tl).rotateX(Math.PI / 2).scale(sx, sy, sz);
  add(casca(0, Math.PI * 0.84, 3.8, 3.5, 21), branco); add(casca(0, Math.PI * 0.84, 3.7, 3.4, 20.8), dentroM); add(casca(Math.PI * 0.84, Math.PI * 0.16, 3.78, 3.48, 20.9), vid);
  for (const t of [0.22, 0.5, 0.7]) add(casca(Math.PI * t, Math.PI * 0.035, 3.84, 3.54, 21.05), azul);
  const torre = add(new THREE.CylinderGeometry(1.1, 1.5, 2.2, 14), branco, 0, 4.1, 3); torre.scale.z = 2.6; add(new THREE.BoxGeometry(1.6, 0.4, 0.1), janela, 0, 4.4, 3 - 3.6);
  add(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 5), azul, 0.4, 6, 4); add(new THREE.SphereGeometry(0.2, 8, 6), amarelo, 0.4, 7.2, 4);
  const fin = new THREE.ConeGeometry(1.4, 4.5, 4); fin.scale(0.25, 1, 1); const fv = add(fin, azul, 0, 3.4, 18.5); fv.rotation.x = -0.5;
  for (const s of [-1, 1]) { const fh = add(fin.clone(), azul, s * 3.3, 0, 18.3); fh.rotation.set(-0.5, 0, s * Math.PI / 2); }
  const anelP = add(new THREE.TorusGeometry(1.7, 0.25, 8, 26), azul, 0, 0, 21.6); const helice = new THREE.Group(); helice.position.set(0, 0, 21.4); g.add(helice);
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, 0.08), MAT.escuro); p.position.y = 0.75; const pv = new THREE.Group(); pv.rotation.z = k * Math.PI / 2; pv.add(p); helice.add(pv); }
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.75, 0.9, 6, 14).rotateX(Math.PI / 2), azul, s * 4.2, -1.6, 11); add(new THREE.TorusGeometry(0.8, 0.12, 6, 16), MAT.escuro, s * 4.2, -1.6, 14.1);
    for (let z = -10; z <= 12; z += 5.5) { const r = 3.8 * Math.sqrt(1 - (z / 21) ** 2) + 0.03; const j = add(new THREE.CircleGeometry(0.42, 16), janela, s * r, 0.3, z); j.rotation.y = s * Math.PI / 2; add(new THREE.TorusGeometry(0.45, 0.07, 6, 16), azul, s * r, 0.3, z).rotation.y = s * Math.PI / 2; }
    const e = add(estrelaGeo(1.1, 0.5), amarelo, s * 3.83, 0.3, -1.5); e.rotation.y = s * Math.PI / 2; }
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.3, 8, 6), MAT.luzAmarela, s * 1.5, -2.3, -19.2);
  // por dentro
  add(new THREE.BoxGeometry(4.2, 0.2, 31), new THREE.MeshStandardMaterial({ color: 0x5a646c, roughness: 0.8 }), 0, -1.8, -0.5);
  add(new THREE.PlaneGeometry(0.6, 26).rotateX(Math.PI / 2), MAT.luzAmarela, 0, 2.7, -1);
  add(new THREE.BoxGeometry(2.6, 1, 0.8), MAT.escuro, 0, -1.2, -16); add(new THREE.PlaneGeometry(2, 0.5), MAT.luzAzul, 0, -0.6, -15.58).rotation.x = -0.6;
  const volante = add(new THREE.TorusGeometry(0.4, 0.06, 6, 18), MAT.laranja, 0, -0.3, -15.3); volante.rotation.x = -0.4; add(new THREE.BoxGeometry(0.8, 0.5, 0.8), MAT.escuro, 0, -1.45, -14);
  const fab = add(new THREE.BoxGeometry(0.5, 1.5, 1.2), MAT.metal, -2.55, -0.95, -6); const tf = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), MAT.luzAzul); tf.position.set(0.26, 0.3, 0); tf.rotation.y = Math.PI / 2; fab.add(tf);
  for (const z of [2, 5.5]) { add(new THREE.BoxGeometry(1.2, 0.4, 2.6), MAT.metal, 2.3, -1.5, z); add(new THREE.BoxGeometry(1.1, 0.15, 1.8), azul, 2.3, -1.25, z + 0.3); add(new THREE.BoxGeometry(0.8, 0.2, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff }), 2.3, -1.2, z - 0.9); }
  add(new THREE.BoxGeometry(0.9, 1.3, 2.4), vid, -2.3, -0.9, 4); add(new THREE.BoxGeometry(0.9, 0.1, 2.4), MAT.escuro, -2.3, -1.6, 4);
  const peixes = []; for (let k = 0; k < 5; k++) { const p = add(new THREE.SphereGeometry(0.09, 6, 4).scale(1, 0.8, 1.6), k % 2 ? amarelo : janela, -2.3, -1, 4); peixes.push(p); }
  const esc = add(new THREE.TorusGeometry(0.7, 0.1, 6, 20).rotateX(Math.PI / 2), amarelo, 0, -1.68, 11); add(new THREE.CircleGeometry(0.65, 16).rotateX(-Math.PI / 2), MAT.escuro, 0, -1.67, 11);
  const luzI = new THREE.PointLight(0xfff0d0, 0.6, 26, 1.5); luzI.position.set(0, 1.5, -2); g.add(luzI);
  const farol = new THREE.SpotLight(0xeaf6ff, 0, 70, 0.55, 0.5, 1.1); farol.position.set(0, -1.5, -20); g.add(farol); farol.target.position.set(0, -6, -60); g.add(farol.target);
  cena.add(g); return { g, helice, peixes, farol }; }
function criarOrca(p, dados) { if (ORCA) cena.remove(ORCA.g); const { g, helice, peixes, farol } = montarOrcaMesh();
  ORCA = Object.assign({ g, helice, peixes, farol, pos: g.position, yaw: 0, vel: 0, vy: 0, casco: 100, lim: 300, subindo: false, avisoT: 0, camYaw: 0, camPitch: 0.3,
    vol: { tipo: 'cx', hx: 1.85, z0: -15.4, z1: 15, h: 3.2, orca: true }, col: { hx: 3.6, hy: 3.3, hz: 19.5 } }, dados || {});
  g.position.copy(p); orcaAtualizar(); refazerBase(); return ORCA; }
function orcaAtualizar() { const O = ORCA, c = Math.cos(O.yaw), s = Math.sin(O.yaw); O.g.rotation.y = O.yaw;
  Object.assign(O.vol, { x: O.pos.x, z: O.pos.z, y: O.pos.y - 1.7, c, s }); Object.assign(O.col, { cx: O.pos.x, cy: O.pos.y, cz: O.pos.z, c, s, hy: 3.3 }); }
const orcaLocal = (p, v) => { const O = ORCA, dx = p.x - O.pos.x, dz = p.z - O.pos.z, c = Math.cos(O.yaw), s = Math.sin(O.yaw); return v.set(dx * c - dz * s, p.y - O.pos.y, dx * s + dz * c); };
const orcaMundo = (x, y, z, v = V3()) => { const O = ORCA, c = Math.cos(O.yaw), s = Math.sin(O.yaw); return v.set(O.pos.x + x * c + z * s, O.pos.y + y, O.pos.z - x * s + z * c); };
const _ol = V3(), _op = V3(), _od = V3(), _om = V3();
function tickOrca(dt) { const O = ORCA; if (!O) return; const leva = JOG.dentro && volEm(_op.set(JOG.pos.x, JOG.pos.y - 1.5, JOG.pos.z)) === O.vol; if (leva) orcaLocal(JOG.pos, _ol); const y0 = O.yaw;
  let alvoV = 0, alvoY = 0; if (JOG.naOrca) { if (O.subindo) alvoY = 5; else { alvoV = -ENT.my * (ENT.turbo ? 11 : 7); O.yaw -= ENT.mx * 0.5 * dt; alvoY = ((ENT.cima ? 1 : 0) - (ENT.baixo ? 1 : 0)) * 4; } }
  else if (O.subindo) alvoY = 5;
  O.vel = lerp(O.vel, alvoV, Math.min(1, dt * 0.7)); O.vy = lerp(O.vy, alvoY, Math.min(1, dt * 1.2));
  O.pos.x += -Math.sin(O.yaw) * O.vel * dt; O.pos.z += -Math.cos(O.yaw) * O.vel * dt; O.pos.y += O.vy * dt;
  O.col.hy = -1e4; _om.set(0, 0, 0); for (const lz of [-17, -8, 0, 8, 17]) { orcaMundo(0, 0, lz, _op); _od.copy(_op); colidir(_op, 3.4); _op.sub(_od); if (_op.lengthSq() > _om.lengthSq()) _om.copy(_op); }
  if (_om.lengthSq() > 1e-6) { O.pos.add(_om); if (Math.abs(O.vel) > 3 && (O.batT || 0) < tempo) { O.batT = tempo + 1.2; tom(60, 0.5, 'sine', 0.25, 35); O.vel *= 0.2; } }
  if (O.pos.y > -2.6) { O.pos.y = -2.6; if (O.vy > 0) O.vy = 0; } if (O.subindo && O.pos.y > -5) { O.subindo = false; msg('PDA: A Orca chegou perto da superfície. Use 2 titânios no fabricador dela... ou só entre: ela se conserta devagar!'); }
  const prof = -O.pos.y; if (prof > O.lim && !O.subindo) { O.casco = Math.max(0, O.casco - 4 * dt); if (O.avisoT < tempo) { O.avisoT = tempo + 3; SOM.alerta(); msg('PDA: A Orca está funda demais! O casco está rangendo! Suba!'); } if (O.casco <= 0) { O.subindo = true; O.casco = 20; grande('A Orca está subindo sozinha!', 3); } }
  else if (O.casco < 100 && prof < O.lim - 20) O.casco = Math.min(100, O.casco + dt * 0.8);
  O.helice.rotation.z += dt * (1 + Math.abs(O.vel) * 1.5); O.peixes.forEach((p, k) => { const t = tempo * (0.6 + k * 0.13) + k * 2; p.position.set(-2.3 + Math.sin(t * 1.3) * 0.25, -1.05 + Math.sin(t * 2) * 0.3, 4 + Math.cos(t) * 0.9); p.rotation.y = t; });
  O.farol.intensity = O.pos.y < -40 || JOG.naOrca && O.pos.y < -15 ? 2.2 : 0; orcaAtualizar();
  if (leva) { orcaMundo(_ol.x, _ol.y, _ol.z, JOG.pos); JOG.yaw += O.yaw - y0; }
  if (JOG.naOrca) { O.camYaw -= ENT.cx; O.camPitch = clamp(O.camPitch + ENT.cy, -0.5, 1.2); const a = O.yaw + O.camYaw, d = 30;
    camera.position.set(O.pos.x + Math.sin(a) * Math.cos(O.camPitch) * d, O.pos.y + 3 + Math.sin(O.camPitch) * d, O.pos.z + Math.cos(a) * Math.cos(O.camPitch) * d);
    camera.position.y = clamp(camera.position.y, altura(camera.position.x, camera.position.z) + 1.5, -1.2); camera.lookAt(O.pos.x, O.pos.y + 2, O.pos.z); } }
function pilotarOrca() { JOG.naOrca = true; ORCA.camYaw = 0; ORCA.camPitch = 0.15; grande('🐋 Pilotando a ORCA', 2); msg(temToque ? 'Joystick = andar e virar · ▲▼ = subir/descer · USAR = parar' : 'W/S = andar · A/D = virar · Espaço/C = subir/descer · E = parar de pilotar'); SOM.porta(); }
function pararOrca() { JOG.naOrca = false; orcaMundo(0, -1.7 + 1.55, -13.3, JOG.pos); JOG.yaw = ORCA.yaw; JOG.pitch = 0; JOG.pisoVel = 0; }
function portasOrca(lista) { const O = ORCA; if (!O) return;
  if (JOG.naOrca) return;
  if (JOG.dentro) { if (volEm(_op.set(JOG.pos.x, JOG.pos.y - 1.5, JOG.pos.z)) !== O.vol) return;
    lista.push({ p: orcaMundo(0, -0.4, -15.2), r: 2.2, txt: 'Pilotar a Orca', fazer: pilotarOrca });
    lista.push({ p: orcaMundo(-2.3, -0.9, -6), r: 2.3, txt: 'Usar fabricador', fazer: () => abrirPDA('fab') });
    lista.push({ p: orcaMundo(0, -1.4, 11), r: 1.8, txt: 'Sair para o mar', fazer: () => sairPara(orcaMundo(0, -5.8, 11), O.yaw) }); return; }
  if (JOG.naBolha) return;
  lista.push({ p: orcaMundo(0, -4, 11), r: 3.5, txt: 'Entrar na Orca', fazer: () => entrarVol(orcaMundo(0, 0, 9.3), O.vol.y, O.yaw) }); }
