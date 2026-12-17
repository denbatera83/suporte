'use strict';
// =================== ABISMO AZUL — núcleo: utilidades, ruído, cena, som, entrada ===================
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const angDif = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const temToque = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const OPC0 = Object.assign({ q: temToque ? 0 : 1, sens: 1, inv: false, som: 1 }, (() => { try { return JSON.parse(localStorage.getItem('abismo-opc') || '{}'); } catch (e) { return {}; } })());
const OPC = OPC0, BATATA = OPC.q < 0;   // q: -1 batata, 0 leve, 1 bonito
if (BATATA) { const tira = p => { const q = Object.assign({}, p || {}); for (const k of ['roughness', 'metalness', 'specular', 'shininess', 'envMapIntensity']) delete q[k]; return q; };
  class Leve extends THREE.MeshLambertMaterial { constructor(p) { super(tira(p)); } } THREE.MeshStandardMaterial = Leve; THREE.MeshPhongMaterial = Leve; }
const salvarOpc = () => { try { localStorage.setItem('abismo-opc', JSON.stringify(OPC)); } catch (e) {} };

// ---------- ruído (sempre igual: o mapa é o mesmo em todo jogo) ----------
function hash2(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), ux), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), ux), uz); }
function fbm(x, z, o = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let k = 0; k < o; k++) { s += a * vnoise(x * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }
function semente(s) { let a = s * 9301 + 49297; return () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; }

// ---------- cena ----------
const canvas = $('cena');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: OPC.q > 0, powerPreference: BATATA ? 'low-power' : 'high-performance', precision: BATATA ? 'mediump' : 'highp' });
renderer.setPixelRatio(BATATA ? 0.5 : Math.min(window.devicePixelRatio || 1, OPC.q > 0 ? 1.5 : 1));
renderer.outputEncoding = THREE.sRGBEncoding;
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, BATATA ? 320 : 900);
cena.add(camera);
cena.fog = new THREE.FogExp2(0x1a7090, 0.02);
cena.background = new THREE.Color(0x1a7090);
const hemi = new THREE.HemisphereLight(0x9fe4ff, 0x203040, 0.85); cena.add(hemi);
const sol = new THREE.DirectionalLight(0xfff2d8, 1.0); sol.position.set(60, 120, 40); cena.add(sol); cena.add(sol.target);
const amb = new THREE.AmbientLight(0x204060, 0.25); cena.add(amb);
const lanterna = new THREE.SpotLight(0xeaf6ff, 0, 38, 0.5, 0.45, 1.2); lanterna.position.set(0.25, -0.15, 0); camera.add(lanterna); lanterna.target.position.set(0, -0.6, -10); camera.add(lanterna.target);
const U = { t: { value: 0 }, dia: { value: 1 }, caus: { value: 1 } };
function redimensionar() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', redimensionar); redimensionar();

// cáusticas (luz dançando no fundo do mar) em qualquer material
function comCausticas(mat, forca = 0.22) { if (BATATA) return mat;
  mat.onBeforeCompile = sh => { sh.uniforms.uT = U.t; sh.uniforms.uDia = U.dia; sh.uniforms.uCaus = U.caus;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvMundo = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMundo; uniform float uT; uniform float uDia; uniform float uCaus;
float caus(vec2 p) { float c = 0.0; for (int i = 0; i < 3; i++) { p += vec2(sin(p.y * 1.3 + uT * (0.7 + float(i) * 0.25)), cos(p.x * 1.1 - uT * 0.55)); c += pow(abs(sin(p.x) * sin(p.y)), 5.0); } return c; }`)
      .replace('#include <fog_fragment>', `float pr = clamp(-vMundo.y / 70.0, 0.0, 1.0); gl_FragColor.rgb += vec3(0.5, 0.75, 0.8) * caus(vMundo.xz * 0.32) * ${forca.toFixed(2)} * (1.0 - pr) * uDia * uCaus * step(vMundo.y, 0.0);
#include <fog_fragment>`); };
  return mat; }
// balançar com a água (algas, grama): usa a posição de cada cópia
function comBalanco(mat, forca) {
  mat.onBeforeCompile = sh => { sh.uniforms.uT = U.t;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
float ph = 0.0;
#ifdef USE_INSTANCING
ph = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;
#endif
transformed.x += sin(uT * 1.1 + ph + position.y * 0.22) * position.y * ${forca.toFixed(3)};
transformed.z += cos(uT * 0.9 + ph * 1.3 + position.y * 0.19) * position.y * ${(forca * 0.7).toFixed(3)};`); };
  return mat; }
// juntar várias geometrias numa só (menos coisas para a placa de vídeo desenhar)
function juntar(lista) { const gs = lista.map(g => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); return n; });
  let tot = 0; for (const g of gs) tot += g.attributes.position.count; const P = new Float32Array(tot * 3), N = new Float32Array(tot * 3), C = new Float32Array(tot * 3); let o = 0;
  for (const g of gs) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) C.set(g.attributes.color.array, o * 3); else C.fill(1, o * 3, (o + c) * 3); o += c; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); return r; }
function pintar(g, cor) { const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function texCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
const MAT = {
  metal: new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.35, metalness: 0.55 }),
  laranja: new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: 0.5, metalness: 0.2 }),
  escuro: new THREE.MeshStandardMaterial({ color: 0x2a323a, roughness: 0.6, metalness: 0.4 }),
  vidro: new THREE.MeshStandardMaterial({ color: 0x9fe8ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
  luzAzul: new THREE.MeshBasicMaterial({ color: 0x7fe6ff }), luzAmarela: new THREE.MeshBasicMaterial({ color: 0xffd27a }),
  ferrugem: new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.85, metalness: 0.3 }),
};

// ---------- som (tudo feito na hora, sem arquivos) ----------
let AC = null, master = null, ambNo = null;
function audio() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.7 * OPC.som; master.connect(AC.destination); iniciarAmbiente(); } catch (e) { AC = null; } }
function ruidoBuf(seg) { const b = AC.createBuffer(1, AC.sampleRate * seg, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function tom(f, dur, tipo = 'sine', vol = 0.15, f2 = null, ini = 0) { if (!AC) return; const t = AC.currentTime + ini, o = AC.createOscillator(), g = AC.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05); }
function chiado(dur, freq, vol = 0.15, q = 1) { if (!AC) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = ruidoBuf(dur); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(); }
function iniciarAmbiente() { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = ruidoBuf(4); s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.0; s.connect(f); f.connect(g); g.connect(master); s.start(); ambNo = { g, f }; }
const SOM = {
  bolhas: () => { for (let i = 0; i < 4; i++) tom(rnd(500, 900), 0.08, 'sine', 0.05, rnd(1000, 1600), i * 0.05); },
  pegar: () => { tom(660, 0.09, 'triangle', 0.14); tom(990, 0.12, 'triangle', 0.12, null, 0.07); },
  clique: () => tom(520, 0.05, 'square', 0.05),
  scan: () => tom(1200, 0.05, 'sine', 0.04),
  scanOk: () => { tom(880, 0.1, 'sine', 0.12); tom(1320, 0.18, 'sine', 0.12, null, 0.1); },
  fabricar: () => { chiado(0.6, 2200, 0.08, 2); tom(400, 0.5, 'sawtooth', 0.04, 900); tom(1046, 0.2, 'triangle', 0.1, null, 0.55); },
  construir: () => { chiado(0.8, 1400, 0.1, 1.5); tom(300, 0.6, 'sine', 0.08, 700); },
  alerta: () => { tom(880, 0.15, 'square', 0.06); tom(660, 0.2, 'square', 0.06, null, 0.18); },
  dano: () => { chiado(0.3, 300, 0.25, 0.8); tom(120, 0.3, 'sawtooth', 0.1, 60); },
  rugido: () => { tom(70, 2.2, 'sawtooth', 0.2, 38); tom(110, 1.8, 'square', 0.06, 55, 0.2); chiado(2, 220, 0.18, 0.6); },
  baleia: () => { tom(220, 2.6, 'sine', 0.1, 330); tom(330, 2.2, 'sine', 0.06, 180, 1.6); },
  zap: () => { chiado(0.25, 3200, 0.15, 3); tom(1800, 0.2, 'square', 0.05, 400); },
  porta: () => { chiado(0.5, 600, 0.12, 1); tom(200, 0.4, 'sine', 0.08, 320); },
  motor: null,
};

// ---------- entrada: teclado, mouse, controle e toque ----------
const teclas = new Set(); let mouseDX = 0, mouseDY = 0, cliqueE = false, travado = false;
addEventListener('keydown', e => { audio(); const k = e.key.toLowerCase(); if (k === 'tab') e.preventDefault(); teclas.add(k); });
addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()));
addEventListener('blur', () => teclas.clear());
canvas.addEventListener('pointerdown', e => { audio(); if (e.pointerType === 'touch') return; if (!travado && emJogo && !pausado) { canvas.requestPointerLock && canvas.requestPointerLock(); } else if (e.button === 0) cliqueE = true; });
document.addEventListener('pointerlockchange', () => { travado = document.pointerLockElement === canvas; });
addEventListener('mousemove', e => { if (travado) { mouseDX += e.movementX; mouseDY += e.movementY; } });
const TOQ = { mx: 0, my: 0, cx: 0, cy: 0, cima: false, baixo: false, usar: false, scan: false, turbo: false, pda: false, luz: false, pausa: false, lt: {} };
(() => { const st = $('t-stick'), bola = st.querySelector('i'); let id = null, c = null;
  st.addEventListener('pointerdown', e => { audio(); id = e.pointerId; const r = st.getBoundingClientRect(); c = [r.left + r.width / 2, r.top + r.height / 2]; st.setPointerCapture(id); mover(e); });
  const mover = e => { if (e.pointerId !== id) return; let dx = (e.clientX - c[0]) / 55, dy = (e.clientY - c[1]) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } TOQ.mx = dx; TOQ.my = dy; bola.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; };
  st.addEventListener('pointermove', mover); const fim = e => { if (e.pointerId !== id) return; id = null; TOQ.mx = TOQ.my = 0; bola.style.transform = ''; }; st.addEventListener('pointerup', fim); st.addEventListener('pointercancel', fim);
  const ol = $('t-olhar'); let oid = null, u = null; ol.addEventListener('pointerdown', e => { audio(); oid = e.pointerId; u = [e.clientX, e.clientY]; ol.setPointerCapture(oid); });
  ol.addEventListener('pointermove', e => { if (e.pointerId !== oid) return; TOQ.cx += e.clientX - u[0]; TOQ.cy += e.clientY - u[1]; u = [e.clientX, e.clientY]; });
  const of = e => { if (e.pointerId === oid) oid = null; }; ol.addEventListener('pointerup', of); ol.addEventListener('pointercancel', of);
  for (const [id2, k] of [['t-cima', 'cima'], ['t-baixo', 'baixo'], ['t-usar', 'usar'], ['t-scan', 'scan'], ['t-turbo', 'turbo'], ['t-pda', 'pda'], ['t-luz', 'luz'], ['t-pausa', 'pausa']]) { const el = $(id2);
    el.addEventListener('pointerdown', e => { e.preventDefault(); audio(); TOQ[k] = true; TOQ.lt[k] = true; }); const up = () => { TOQ[k] = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up); } })();
const ENT = { mx: 0, my: 0, cx: 0, cy: 0, novo: {}, ant: {} };
let usandoPad = false;
function lerEntrada(dt) {
  const t = k => teclas.has(k), tq = k => TOQ[k] || !!TOQ.lt[k]; let P = null;
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
  if (gp) { const b = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4)), a = i => { const v = gp.axes[i] || 0; return Math.abs(v) > 0.18 ? v : 0; };
    P = { mx: a(0), my: a(1), cx: a(2), cy: a(3), A: b(0), B: b(1), X: b(2), Y: b(3), LB: b(4), RB: b(5), LT: b(6), RT: b(7), SEL: b(8), ST: b(9), cima: b(12), baixo: b(13), esq: b(14), dir: b(15) };
    if (P.A || P.B || Math.abs(P.mx) + Math.abs(P.cx) > 0.3) usandoPad = true; }
  let mx = (t('d') || t('arrowright') ? 1 : 0) - (t('a') || t('arrowleft') ? 1 : 0), my = (t('s') || t('arrowdown') ? 1 : 0) - (t('w') || t('arrowup') ? 1 : 0);
  mx += TOQ.mx; my += TOQ.my; if (P) { mx += P.mx; my += P.my; } const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  const v = { usar: t('e') || cliqueE || tq('usar') || !!(P && P.A), cancelar: t('escape') || t('backspace') || !!(P && P.B), scan: t('q') || tq('scan') || !!(P && P.X), pda: t('tab') || t('i') || tq('pda') || !!(P && P.Y),
    luz: t('f') || tq('luz') || !!(P && P.LB), pausa: t('escape') || t('p') || tq('pausa') || !!(P && P.ST), girar: t('r') || !!(P && P.RB), cima: t(' ') || tq('cima') || !!(P && P.RT), baixo: t('c') || t('control') || tq('baixo') || !!(P && P.LT),
    turbo: t('shift') || tq('turbo') || !!(P && P.SEL), construir: t('b'), ok: t('enter') || !!(P && P.A), sobe: (P && P.cima) || t('arrowup'), desce: (P && P.baixo) || t('arrowdown'), esq: (P && P.esq) || t('arrowleft'), dir: (P && P.dir) || t('arrowright') };
  for (const k in v) { ENT.novo[k] = v[k] && !ENT.ant[k]; ENT[k] = v[k]; ENT.ant[k] = v[k]; }
  TOQ.lt = {}; cliqueE = false; ENT.mx = mx; ENT.my = my;
  const s = OPC.sens; ENT.cx = mouseDX * 0.0022 * s + TOQ.cx * 0.006 * s + (P ? P.cx * 2.6 * s * dt : 0); ENT.cy = mouseDY * 0.0022 * s + TOQ.cy * 0.006 * s + (P ? P.cy * 2.2 * s * dt : 0); if (OPC.inv) ENT.cy = -ENT.cy;
  mouseDX = mouseDY = 0; TOQ.cx = TOQ.cy = 0; }

// mensagens na tela
function msg(txt) { const d = document.createElement('div'); d.textContent = txt; $('msgs').appendChild(d); while ($('msgs').children.length > 4) $('msgs').firstChild.remove(); setTimeout(() => d.remove(), 6000); }
let grandeT = null; function grande(txt, seg = 3) { const g = $('grande'); g.textContent = txt; g.style.opacity = 1; clearTimeout(grandeT); grandeT = setTimeout(() => g.style.opacity = 0, seg * 1000); }
let emJogo = false, pausado = false, tempo = 0;
