
// =================== O MUNDO: fundo do mar, biomas, plantas, rochas, recursos, nave naufragada, Fenda e Torre ===================
const LIM = 470;                                   // tamanho do mapa (de -LIM a +LIM)
const FENDA = { x: 250, z: 270, r: 70 };           // o buraco mais fundo do planeta
const NAVE = { x: -150, z: -95, ry: 0.55 };        // a nave que caiu
const QM = OPC.q > 0 ? 1 : 0.5;                    // menos coisas no modo leve
function altura(x, z) { const R = Math.hypot(x, z), n = fbm(x * 0.012 + 7.3, z * 0.012 - 3.1), m = fbm(x * 0.045 + 1.7, z * 0.045 + 9.2, 3);
  let h = -11 - n * 11 - m * 3.5;
  h = lerp(h, -36 - n * 20 - m * 5, sstep(95, 175, R));
  const a = Math.atan2(z, x); if (a > -0.6 && a < 1.0) h += sstep(120, 200, R) * (1 - sstep(300, 360, R)) * 8 * (0.5 + m);   // planalto da grama vermelha
  h = lerp(h, -135 - n * 55 - m * 8, sstep(340, 430, R));
  const df = Math.hypot(x - FENDA.x, z - FENDA.z); h = lerp(h, -255 - m * 18, 1 - sstep(FENDA.r * 0.5, FENDA.r + 35, df));
  const dc = Math.hypot(x, z); if (dc < 30) h = lerp(-15 - m * 2, h, sstep(12, 30, dc));   // lugar calmo embaixo da cápsula
  return h; }
function bioma(x, z) { const R = Math.hypot(x, z), df = Math.hypot(x - FENDA.x, z - FENDA.z);
  if (df < FENDA.r + 40) return 'fenda'; if (R > 360) return 'abismo'; if (R < 105) return 'recife';
  const a = Math.atan2(z, x); if (a > -0.6 && a < 1.0) return 'grama'; if (a < -0.6 && a > -2.4) return 'algas'; return 'areia'; }
const NOMES_BIOMA = { recife: 'Recife Raso', algas: 'Floresta de Algas', grama: 'Planalto Vermelho', areia: 'Planícies de Areia', abismo: 'Abismo', fenda: 'Fenda Profunda' };

// ---------- chão ----------
const COL = { esf: [], cx: [] };                    // colisão: esferas e caixas
function montarTerreno() { const seg = OPC.q > 0 ? 230 : 150, g = new THREE.PlaneGeometry(LIM * 2, LIM * 2, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cor = new Float32Array(p.count * 3), c = new THREE.Color();
  const CORES = { recife: [0xdcc79a, 0xb89566], algas: [0x8a8256, 0x5e6a3a], grama: [0xb0644a, 0x8a3a2a], areia: [0xd8c690, 0xbfa874], abismo: [0x4a4a5a, 0x34324a], fenda: [0x3a3450, 0x24203a] };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = altura(x, z); p.setY(i, y); const [a, b] = CORES[bioma(x, z)], k = fbm(x * 0.08, z * 0.08, 2);
    c.setHex(a).lerp(new THREE.Color(b), k); const fundo = clamp((-y - 60) / 200, 0, 0.5); c.multiplyScalar(1 - fundo); cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, comCausticas(new THREE.MeshLambertMaterial({ vertexColors: true }))); cena.add(m); }

// ---------- superfície da água (ondas) e céu ----------
let agua = null;
function montarAgua() { const g = new THREE.PlaneGeometry(1600, 1600, OPC.q > 0 ? 120 : 70, OPC.q > 0 ? 120 : 70); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshPhongMaterial({ color: 0x1c7fa0, specular: 0xbfefff, shininess: 80, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.t; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; transformed.y += sin(wp.x * 0.09 + uT * 1.3) * 0.35 + cos(wp.z * 0.07 + uT * 1.05) * 0.3 + sin((wp.x + wp.z) * 0.21 + uT * 2.1) * 0.12;`); };
  agua = new THREE.Mesh(g, m); agua.renderOrder = 5; cena.add(agua); }
const ondaEm = (x, z) => Math.sin(x * 0.09 + tempo * 1.3) * 0.35 + Math.cos(z * 0.07 + tempo * 1.05) * 0.3 + Math.sin((x + z) * 0.21 + tempo * 2.1) * 0.12;

// ---------- espalhar coisas pelo mapa ----------
function pontoEm(sr, quer, tentativas = 30) { for (let k = 0; k < tentativas; k++) { const x = (sr() * 2 - 1) * (LIM - 10), z = (sr() * 2 - 1) * (LIM - 10), b = bioma(x, z); if (quer.includes(b) && Math.hypot(x, z) > 9) return [x, altura(x, z), z, b]; } return null; }
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _e4 = new THREE.Euler(), _s4 = V3(), _p4 = V3();
function instanciar(geo, mat, lista, comCor) { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, lista.length));
  lista.forEach((o, i) => { _e4.set(o.rx || 0, o.ry || 0, o.rz || 0); _q4.setFromEuler(_e4); _m4.compose(_p4.set(o.x, o.y, o.z), _q4, _s4.set(o.sx || o.s, o.sy || o.s, o.sz || o.s)); im.setMatrixAt(i, _m4); if (comCor && o.cor !== undefined) im.setColorAt(i, new THREE.Color(o.cor)); });
  im.count = lista.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; cena.add(im); return im; }
function rochaGeo(det = 1, seed = 1) { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)), k = 0.75 + vnoise(v.x * 2.1 + seed, v.z * 2.1 + v.y * 1.7) * 0.5; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * 0.8, v.z); } g.computeVertexNormals(); return g; }

function montarRochas() { const sr = semente(11), lista = [];
  for (let i = 0; i < 170 * QM; i++) { const pt = pontoEm(sr, ['recife', 'algas', 'areia', 'grama', 'abismo', 'fenda']); if (!pt) continue; const s = pt[3] === 'areia' ? 1 + sr() * 3 : 0.8 + sr() * 5 * (pt[3] === 'abismo' || pt[3] === 'fenda' ? 1.6 : 1);
    lista.push({ x: pt[0], y: pt[1] + s * 0.2, z: pt[2], s, sy: s * (0.6 + sr() * 0.6), ry: sr() * 6, rx: sr() * 0.4, cor: pt[3] === 'grama' ? 0x8a6058 : pt[3] === 'abismo' || pt[3] === 'fenda' ? 0x4a4a5c : 0x9a948a }); COL.esf.push({ x: pt[0], y: pt[1] + s * 0.2, z: pt[2], r: s * 0.85 }); }
  instanciar(rochaGeo(1, 3), comCausticas(new THREE.MeshLambertMaterial({ color: 0xffffff })), lista, true);
  // arcos de pedra no planalto e ilhas que saem da água
  const arco = new THREE.TorusGeometry(12, 3.2, 8, 18, Math.PI); const pa = arco.attributes.position; for (let i = 0; i < pa.count; i++) { const k = 0.8 + vnoise(pa.getX(i) * 0.3, pa.getY(i) * 0.3) * 0.45; pa.setXYZ(i, pa.getX(i) * (0.95 + 0.1 * k), pa.getY(i), pa.getZ(i) * k); } arco.computeVertexNormals();
  const ma = comCausticas(new THREE.MeshLambertMaterial({ color: 0x8a5a4e }));
  for (const [x, z, ry, s] of [[215, 40, 0.4, 1], [180, 150, 1.6, 1.2], [290, -60, 2.4, 0.9]]) { const y = altura(x, z) - 1, m = new THREE.Mesh(arco, ma); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); cena.add(m);
    for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI, lx = Math.cos(a) * 12 * s, ly = Math.sin(a) * 12 * s; COL.esf.push({ x: x + lx * Math.cos(ry), y: y + ly, z: z - lx * Math.sin(ry), r: 3.2 * s }); } }
  const ilhaG = rochaGeo(2, 7), mi = new THREE.MeshLambertMaterial({ color: 0x6a5a50 });
  for (const [x, z, s] of [[-320, 230, 34], [360, -260, 28], [-80, 380, 22]]) { const m = new THREE.Mesh(ilhaG, mi); m.position.set(x, altura(x, z) + s * 0.55, z); m.scale.set(s, s * 1.6, s * 0.8); cena.add(m); COL.esf.push({ x, y: m.position.y, z, r: s * 0.95 }); } }

// ---------- plantas ----------
function montarFlora() { const sr = semente(23);
  // algas gigantes
  const fita = new THREE.PlaneGeometry(1.3, 1, 1, 8); fita.translate(0, 0.5, 0); const fita2 = fita.clone(); fita2.rotateY(Math.PI / 2);
  const geoAlga = juntar([pintar(fita, 0x6a8a2a), pintar(fita2, 0x5a7a22)]); const algas = [];
  for (let i = 0; i < 420 * QM; i++) { const pt = pontoEm(sr, ['algas', 'algas', 'recife']); if (!pt || (pt[3] === 'recife' && sr() < 0.85)) continue; const h = Math.min(-pt[1] - 2, 10 + sr() * 22); algas.push({ x: pt[0], y: pt[1], z: pt[2], s: 1, sy: h, sx: 0.8 + sr() * 0.6, ry: sr() * 3 }); }
  instanciar(geoAlga, comBalanco(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.025), algas);
  ALGAS.push(...algas);
  // grama vermelha
  const lam = new THREE.ConeGeometry(0.12, 1.6, 3); lam.translate(0, 0.8, 0); const grama = [];
  for (let i = 0; i < 2200 * QM; i++) { const pt = pontoEm(sr, ['grama']); if (!pt) continue; grama.push({ x: pt[0], y: pt[1], z: pt[2], s: 0.7 + sr() * 1.1, ry: sr() * 3, rz: (sr() - 0.5) * 0.4, cor: [0xd0402a, 0xb83a30, 0xe8604a][(sr() * 3) | 0] }); }
  instanciar(lam, comBalanco(comCausticas(new THREE.MeshLambertMaterial({ color: 0xffffff })), 0.06), grama, true);
  // corais do recife
  const cerebro = new THREE.SphereGeometry(1, 12, 8); cerebro.scale(1, 0.6, 1);
  const galhos = juntar([0, 1, 2, 3, 4].map(k => { const c = new THREE.CylinderGeometry(0.06, 0.14, 1.6, 5); c.translate(0, 0.8, 0); c.rotateZ((k - 2) * 0.35); c.rotateY(k * 1.3); return c; }));
  const leque = new THREE.CircleGeometry(1.1, 14, 0, Math.PI); const tubos = juntar([0, 1, 2, 3, 4, 5].map(k => { const c = new THREE.CylinderGeometry(0.18, 0.2, 0.8 + (k % 3) * 0.5, 7, 1, true); c.translate(Math.cos(k) * 0.35, 0.5, Math.sin(k) * 0.35); return c; }));
  const anemona = juntar([0, 1, 2, 3, 4, 5, 6, 7].map(k => { const c = new THREE.ConeGeometry(0.06, 0.7, 4); c.translate(0, 0.35, 0); c.rotateZ(0.5); c.rotateY(k * 0.785); return c; }).concat([new THREE.CylinderGeometry(0.3, 0.35, 0.3, 8)]));
  const coresCoral = [0xff7aa8, 0xb07aff, 0xffb04a, 0x5ae0c8, 0xff5a5a, 0xf0e06a, 0x7ab0ff];
  for (const [geo, n, s0, s1, lados] of [[cerebro, 130, 0.5, 1.6, false], [galhos, 170, 0.7, 1.8, false], [leque, 120, 0.6, 1.5, true], [tubos, 110, 0.6, 1.4, true], [anemona, 160, 0.6, 1.3, false]]) { const l = [];
    for (let i = 0; i < n * QM; i++) { const pt = pontoEm(sr, ['recife', 'recife', 'recife', 'areia', 'algas']); if (!pt) continue; const s = s0 + sr() * (s1 - s0); l.push({ x: pt[0], y: pt[1], z: pt[2], s, ry: sr() * 6, cor: coresCoral[(sr() * coresCoral.length) | 0] }); }
    instanciar(geo, comCausticas(new THREE.MeshLambertMaterial({ color: 0xffffff, side: lados ? THREE.DoubleSide : THREE.FrontSide })), l, true); }
  // cogumelos que brilham no escuro (abismo e fenda)
  const haste = new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6); haste.translate(0, 0.6, 0); const chapeu = new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); chapeu.translate(0, 1.15, 0);
  const cog = juntar([pintar(haste, 0x6a8aa0), pintar(chapeu, 0xffffff)]), lc = [];
  for (let i = 0; i < 360 * QM; i++) { const pt = pontoEm(sr, ['abismo', 'fenda', 'fenda']); if (!pt) continue; lc.push({ x: pt[0], y: pt[1], z: pt[2], s: 0.8 + sr() * 2.4, ry: sr() * 6, cor: [0x5ae8ff, 0x9a7aff, 0x5aff9a][(sr() * 3) | 0] }); }
  instanciar(cog, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff }), lc, true);
  // plantinhas de areia (bulbos)
  const bulbo = juntar([pintar(new THREE.SphereGeometry(0.35, 8, 6).translate(0, 0.3, 0), 0x9ad06a), pintar(new THREE.ConeGeometry(0.08, 0.9, 4).translate(0, 0.8, 0), 0x6aa04a)]), lb = [];
  for (let i = 0; i < 260 * QM; i++) { const pt = pontoEm(sr, ['areia']); if (!pt) continue; lb.push({ x: pt[0], y: pt[1], z: pt[2], s: 0.7 + sr() * 1.2, ry: sr() * 6 }); }
  instanciar(bulbo, comCausticas(new THREE.MeshLambertMaterial({ vertexColors: true })), lb); }
const ALGAS = [];

// ---------- recursos para pegar (cada tipo é uma InstancedMesh; pegar = esconder) ----------
const ITENS = {
  titanio: { nome: 'Titânio', ic: '🔩' }, cobre: { nome: 'Cobre', ic: '🟠' }, quartzo: { nome: 'Quartzo', ic: '💎' }, prata: { nome: 'Prata', ic: '⚪' }, fibra: { nome: 'Fibra de alga', ic: '🌿' },
  fruta: { nome: 'Fruta-bolha', ic: '🍈', comida: 22 }, batata: { nome: 'Batata-coral', ic: '🥔', comida: 14 }, cristal: { nome: 'Cristal-luz', ic: '🔷' },
  vidro: { nome: 'Vidro', ic: '🪟' }, bateria: { nome: 'Bateria', ic: '🔋' }, fio: { nome: 'Fio de cobre', ic: '➰' }, placa: { nome: 'Placa de titânio', ic: '⬜' },
  barra: { nome: 'Barra nutritiva', ic: '🍫', comida: 45 }, kit: { nome: 'Kit de primeiros socorros', ic: '🩹', cura: 50 },
};
const TIPOS_NO = {
  sucata: { nome: 'Sucata de metal', da: () => [['titanio', 2]], biomas: ['recife', 'areia', 'algas'], n: 55, acao: 'Pegar sucata' },
  calcario: { nome: 'Pedra calcária', da: () => [[Math.random() < 0.55 ? 'titanio' : 'cobre', 1]], biomas: ['recife', 'algas'], n: 70, acao: 'Quebrar pedra' },
  arenito: { nome: 'Arenito', da: () => [[Math.random() < 0.6 ? 'cobre' : 'prata', 1]], biomas: ['grama', 'areia'], n: 60, acao: 'Quebrar arenito' },
  quartzo: { nome: 'Quartzo', da: () => [['quartzo', 1]], biomas: ['areia', 'grama', 'recife'], n: 45, acao: 'Pegar quartzo' },
  fibra: { nome: 'Planta-fibra', da: () => [['fibra', 2]], biomas: ['algas', 'recife'], n: 50, acao: 'Colher fibra' },
  fruta: { nome: 'Fruta-bolha', da: () => [['fruta', 1]], biomas: ['algas'], n: 45, acao: 'Colher fruta' },
  batata: { nome: 'Batata-coral', da: () => [['batata', 1]], biomas: ['recife'], n: 40, acao: 'Colher batata' },
  cristal: { nome: 'Cristal-luz', da: () => [['cristal', 1]], biomas: ['fenda', 'fenda', 'abismo'], n: 22, acao: 'Pegar cristal' },
};
const NOS = []; const NOS_IM = {};
function geoNo(t) {
  if (t === 'sucata') return juntar([pintar(new THREE.BoxGeometry(0.9, 0.18, 0.6).rotateZ(0.3), 0xb8c4cc), pintar(new THREE.BoxGeometry(0.5, 0.15, 0.7).rotateY(0.8).translate(0.3, 0.1, 0.1), 0x8a969e), pintar(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 6).rotateZ(1.4).translate(-0.2, 0.15, -0.2), 0xff8a2a)]);
  if (t === 'calcario') return juntar([pintar(rochaGeo(1, 5).scale(0.6, 0.6, 0.6).translate(0, 0.3, 0), 0xe0d2a8), pintar(new THREE.SphereGeometry(0.12, 6, 4).translate(0.35, 0.45, 0.2), 0xd8b040), pintar(new THREE.SphereGeometry(0.1, 6, 4).translate(-0.3, 0.5, -0.1), 0xc07a40)]);
  if (t === 'arenito') return juntar([pintar(rochaGeo(1, 9).scale(0.65, 0.55, 0.65).translate(0, 0.3, 0), 0xb05a40), pintar(new THREE.SphereGeometry(0.11, 6, 4).translate(0.3, 0.5, 0.25), 0xd0d4dc)]);
  if (t === 'quartzo') return juntar([0, 1, 2, 3, 4].map(k => pintar(new THREE.ConeGeometry(0.13, 0.7 + (k % 2) * 0.3, 6).translate(0, 0.35, 0).rotateZ((k - 2) * 0.3).rotateY(k * 1.2), 0xf0f8ff)));
  if (t === 'fibra') return juntar([0, 1, 2, 3, 4, 5].map(k => pintar(new THREE.ConeGeometry(0.07, 1.1, 3).translate(0, 0.55, 0).rotateZ(0.35).rotateY(k * 1.05), 0x4ac05a)));
  if (t === 'fruta') return juntar([pintar(new THREE.SphereGeometry(0.22, 10, 8).translate(0, 0.5, 0), 0xffe05a), pintar(new THREE.SphereGeometry(0.17, 8, 6).translate(0.26, 0.32, 0.1), 0xffc83a), pintar(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 5).translate(0, 0.25, 0), 0x6a8a2a)]);
  if (t === 'batata') return juntar([pintar(new THREE.SphereGeometry(0.2, 8, 6).scale(1, 0.7, 1.2).translate(0, 0.15, 0), 0xff9a4a), pintar(new THREE.SphereGeometry(0.16, 8, 6).scale(1, 0.7, 1).translate(0.25, 0.12, 0.15), 0xe87a3a)]);
  if (t === 'cristal') return juntar([0, 1, 2, 3].map(k => pintar(new THREE.OctahedronGeometry(0.3 + (k % 2) * 0.12).scale(0.6, 1.6, 0.6).translate(0, 0.45, 0).rotateZ((k - 1.5) * 0.35).rotateY(k * 1.5), 0x7af0ff))); }
function montarNos() { const sr = semente(37);
  for (const t in TIPOS_NO) { const T = TIPOS_NO[t], l = [];
    for (let i = 0; i < T.n; i++) { const pt = pontoEm(sr, T.biomas); if (!pt) continue; const s = t === 'cristal' ? 1.4 + sr() * 0.8 : 0.9 + sr() * 0.4; l.push({ x: pt[0], y: pt[1], z: pt[2], s, ry: sr() * 6 }); }
    if (t === 'sucata') for (let i = 0; i < 12; i++) { const a = sr() * 6.28, r = 20 + sr() * 35, x = NAVE.x + Math.cos(a) * r, z = NAVE.z + Math.sin(a) * r; l.push({ x, y: altura(x, z), z, s: 1.1, ry: sr() * 6 }); }
    if (t === 'calcario' || t === 'fibra' || t === 'batata') for (let i = 0; i < 6; i++) { const a = sr() * 6.28, r = 14 + sr() * 30, x = Math.cos(a) * r, z = Math.sin(a) * r; l.push({ x, y: altura(x, z), z, s: 1, ry: sr() * 6 }); }
    const mat = t === 'cristal' ? new THREE.MeshBasicMaterial({ vertexColors: true }) : comCausticas(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: t === 'quartzo' ? 0.1 : 0.7, metalness: t === 'sucata' ? 0.6 : 0.05, emissive: t === 'fruta' ? 0x4a3a00 : 0x000000 }));
    NOS_IM[t] = instanciar(geoNo(t), mat, l); l.forEach((o, i) => NOS.push({ tipo: t, x: o.x, y: o.y + 0.4 * o.s, z: o.z, s: o.s, ry: o.ry, i, ativo: true, volta: 0, id: t + i })); } }
function esconderNo(n, on) { const im = NOS_IM[n.tipo]; _e4.set(0, n.ry, 0); _q4.setFromEuler(_e4); _m4.compose(_p4.set(n.x, n.y - 0.4 * n.s, n.z), _q4, _s4.setScalar(on ? n.s : 0.0001)); im.setMatrixAt(n.i, _m4); im.instanceMatrix.needsUpdate = true; n.ativo = on; }

// ---------- a nave que caiu ----------
const CAIXAS = [], FRAGS = [];
function caixaCol(cx, cy, cz, hx, hy, hz, ry) { COL.cx.push({ cx, cy, cz, hx, hy, hz, c: Math.cos(ry), s: Math.sin(ry) }); }
function montarNave() { const g = new THREE.Group(), { x, z, ry } = NAVE, y0 = altura(x, z); g.position.set(x, y0, z); g.rotation.y = ry; cena.add(g);
  const casco = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.55, metalness: 0.5 }), listra = new THREE.MeshStandardMaterial({ color: 0xe8702a, roughness: 0.6 }), queimado = new THREE.MeshStandardMaterial({ color: 0x3a3634, roughness: 0.9 });
  const jan = new THREE.MeshBasicMaterial({ color: 0x3a6a7a });
  const peca = (w, h, d, px, py, pz, m, rx = 0, rz = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(px, py, pz); b.rotation.set(rx, 0, rz); g.add(b); return b; };
  peca(64, 14, 20, 0, 7, 0, casco, 0, 0.06); peca(64.2, 2, 20.2, 0, 9, 0, listra, 0, 0.06); for (let k = -28; k < 28; k += 4) peca(2, 1.2, 0.2, k, 11.5, 10.05, jan, 0, 0.06);
  peca(12, 34, 12, -14, 17, 0, casco); peca(12.2, 1.6, 12.2, -14, 30, 0, listra); for (let k = 0; k < 4; k++) peca(10, 1.4, 0.2, -14, 22 + k * 2.4, 6.05, jan);   // torre de comando (sai da água!)
  peca(16, 6, 10, -14, 35, 0, queimado, 0.1, 0.12);
  for (const [px, pz] of [[30, -7], [30, 7]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 18, 12), queimado); m.rotation.z = Math.PI / 2; m.position.set(px + 6, 6, pz); g.add(m); }
  const quebrado = peca(22, 10, 16, 52, 4, 14, casco, 0.3, -0.25); quebrado.rotation.y = 0.5;
  // colisões (caixas giradas)
  const cs = Math.cos(ry), sn = Math.sin(ry), mundo = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  for (const [lx, ly, lz, hx, hy, hz] of [[0, 7, 0, 32, 7, 10], [-14, 17, 0, 6, 17, 6], [-14, 35, 0, 8, 3, 5], [36, 6, -7, 9, 5, 5], [36, 6, 7, 9, 5, 5], [52, 4, 14, 11, 5, 8]]) { const [wx, wz] = mundo(lx, lz); caixaCol(wx, y0 + ly, wz, hx, hy, hz, ry); }
  // um buraco no casco para entrar: dentro tem caixas de suprimento
  // caixas de suprimento espalhadas
  const sr = semente(51), cxG = juntar([pintar(new THREE.BoxGeometry(1.2, 0.8, 0.8), 0xe8a02a), pintar(new THREE.BoxGeometry(1.25, 0.12, 0.85).translate(0, 0.2, 0), 0x3a3a3a)]), cxM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  for (let i = 0; i < 7; i++) { const a = sr() * 6.28, r = 18 + sr() * 26, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, py = altura(px, pz) + 0.4; const m = new THREE.Mesh(cxG, cxM); m.position.set(px, py, pz); m.rotation.y = sr() * 6; cena.add(m);
    CAIXAS.push({ m, x: px, y: py, z: pz, id: 'cx' + i, aberta: false, da: [[['bateria', 1], ['titanio', 2]], [['kit', 1], ['barra', 1]], [['vidro', 1], ['fio', 1]], [['barra', 2]], [['bateria', 1], ['cobre', 2]], [['placa', 1], ['kit', 1]], [['titanio', 3], ['barra', 1]]][i] }); }
  // fragmentos para escanear (desbloqueiam receitas)
  const fragM = new THREE.MeshStandardMaterial({ color: 0xd0d8de, roughness: 0.4, metalness: 0.6, emissive: 0x0a2a1a });
  const fragGeo = { bolha: juntar([pintar(new THREE.SphereGeometry(0.9, 10, 8, 0, Math.PI), 0xe8eef2), pintar(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 8).rotateZ(1.57).translate(0.9, -0.3, 0), 0xff8a2a)]),
    construtor: juntar([pintar(new THREE.BoxGeometry(0.5, 0.35, 0.9), 0xe8eef2), pintar(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8).rotateX(1.57).translate(0, 0.05, -0.6), 0x5ad8ff)]),
    orca: juntar([pintar(new THREE.SphereGeometry(1, 12, 8).scale(1.1, 0.8, 2.2), 0xeef2f4), pintar(new THREE.BoxGeometry(0.15, 0.4, 3.4).translate(1.05, 0.15, 0), 0x1f7fb8), pintar(new THREE.TorusGeometry(0.7, 0.15, 6, 14).translate(0, 0, 2.3), 0x1f7fb8)]),
    tanque: juntar([pintar(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 10).rotateZ(1.4), 0xff8a2a), pintar(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 6).translate(0.65, 0.1, 0), 0x3a3a3a)]) };
  const lugares = { bolha: [[22, -14], [-30, 16], [8, 24], [46, -20]], construtor: [[-26, -18], [30, 20], [-40, 0]], tanque: [[10, -20], [-4, 30]], orca: [[64, -6], [-58, -22], [26, 44]] };
  for (const t in lugares) for (const [lx, lz] of lugares[t]) { const [wx, wz] = mundo(lx, lz), wy = altura(wx, wz) + 0.6, m = new THREE.Mesh(fragGeo[t], fragM); m.position.set(wx, wy, wz); m.rotation.set(rnd(-0.4, 0.4), rnd(0, 6), rnd(-0.4, 0.4)); m.scale.setScalar(1.3); cena.add(m);
    FRAGS.push({ tipo: t, m, x: wx, y: wy, z: wz, id: 'fr-' + t + lx }); } }

// ---------- a Fenda e a Torre Antiga ----------
const TORRE = { x: FENDA.x, z: FENDA.z, y: 0, ativa: false, anel: null, raio: null, pedestal: null };
function montarTorre() { const y0 = altura(TORRE.x, TORRE.z); TORRE.y = y0; const g = new THREE.Group(); g.position.set(TORRE.x, y0, TORRE.z); cena.add(g);
  const pedra = new THREE.MeshStandardMaterial({ color: 0x2a2440, roughness: 0.5, metalness: 0.3, emissive: 0x0a0618 }), luz = new THREE.MeshBasicMaterial({ color: 0x5affd8 });
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, ob = new THREE.Mesh(new THREE.ConeGeometry(3, 38, 5), pedra); ob.position.set(Math.cos(a) * 11, 18, Math.sin(a) * 11); ob.rotation.set(Math.sin(a) * 0.15, a, -Math.cos(a) * 0.15); g.add(ob);
    const veio = new THREE.Mesh(new THREE.BoxGeometry(0.3, 30, 0.3), luz); veio.position.copy(ob.position); veio.position.y = 16; veio.rotation.copy(ob.rotation); veio.translateX(1.9); g.add(veio);
    COL.esf.push({ x: TORRE.x + Math.cos(a) * 11, y: y0 + 6, z: TORRE.z + Math.sin(a) * 11, r: 3.5 }); COL.esf.push({ x: TORRE.x + Math.cos(a) * 11, y: y0 + 16, z: TORRE.z + Math.sin(a) * 11, r: 2.2 }); }
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 2.4, 6), pedra); ped.position.y = 1.2; g.add(ped); COL.esf.push({ x: TORRE.x, y: y0 + 1, z: TORRE.z, r: 2.6 });
  TORRE.encaixes = []; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5, s = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshBasicMaterial({ color: 0x223040 })); s.position.set(Math.cos(a) * 1.6, 2.7, Math.sin(a) * 1.6); s.scale.y = 1.6; g.add(s); TORRE.encaixes.push(s); }
  const anel = new THREE.Mesh(new THREE.TorusGeometry(7, 0.5, 8, 40), new THREE.MeshBasicMaterial({ color: 0x3a8a7a })); anel.position.y = 26; anel.rotation.x = Math.PI / 2; g.add(anel); TORRE.anel = anel;
  const raio = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 300, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x7affe8, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); raio.position.y = 150; raio.visible = false; g.add(raio); TORRE.raio = raio;
  const pl = new THREE.PointLight(0x5affd8, 1.2, 60, 1.5); pl.position.y = 20; g.add(pl); TORRE.luz = pl; }

// ---------- a cápsula de fuga (casa do começo) ----------
const CAPSULA = { x: 0, z: 0, g: null };
function montarCapsula() { const g = new THREE.Group(); cena.add(g); CAPSULA.g = g;
  const casco = new THREE.MeshStandardMaterial({ color: 0xe8ecef, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 20, 1, true), casco); corpo.position.y = 0; g.add(corpo);
  const topo = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), casco); topo.position.y = 1.6; g.add(topo);
  const fundo = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.0, 0.6, 20), casco); fundo.position.y = -1.9; g.add(fundo);
  const piso = new THREE.Mesh(new THREE.CircleGeometry(2.35, 20), new THREE.MeshStandardMaterial({ color: 0x5a646c, roughness: 0.8 })); piso.rotation.x = -Math.PI / 2; piso.position.y = -1.55; g.add(piso);
  const faixa = new THREE.Mesh(new THREE.CylinderGeometry(2.43, 2.43, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xff8a2a, side: THREE.DoubleSide })); faixa.position.y = 0.9; g.add(faixa);
  const porta = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.12, 8, 20), MAT.escuro); porta.position.set(0, -0.4, 2.42); g.add(porta);
  // fabricador e rádio lá dentro
  const fab = new THREE.Group(); fab.position.set(0, -0.3, -2.05); g.add(fab); fab.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 0.5), MAT.metal)); const tela = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), MAT.luzAzul); tela.position.set(0, 0.3, 0.26); fab.add(tela);
  const luzI = new THREE.PointLight(0xbfe8ff, 0.9, 7); luzI.position.y = 1.2; g.add(luzI);
  const banco = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.7), MAT.escuro); banco.position.set(-1.4, -1.2, 0); banco.rotation.y = Math.PI / 2; g.add(banco); }
