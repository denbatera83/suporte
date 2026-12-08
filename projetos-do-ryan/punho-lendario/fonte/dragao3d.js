'use strict';
// =================== DRAGÃO 3D (super do Drako) ===================
// Um dragão de verdade em 3D: pele contínua (um tubo que dobra a cada quadro) com escamas e brasa brilhando
// entre elas, barriga de placas, chifres, olhos de fogo, mandíbula que abre, espinhos nas costas, patas com garras
// e asas de couro (membrana esticada entre os "dedos") que batem. O fogo que sai da boca continua em 2D, no jogo.
// Se o 3D não funcionar no aparelho, o jogo usa o dragão de chamas 2D.
(function () {
  if (!window.THREE || !window.L3D || !L3D.R) return;
  const R = L3D.R, glc = R.domElement, TAM = glc.width;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V3(0, 1, 0), Y = V3(0, 1, 0);
  let D = null; // dragão montado (null = ainda não; false = não deu)

  // ---------- texturas pintadas na hora (u = comprimento, v = volta; v 0 = costas, v 0.5 = barriga) ----------
  function texturas() {
    const w = 256, h = 512, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const cor = mk(), alt = mk(), bri = mk(), gc = cor.getContext('2d'), ga = alt.getContext('2d'), gb = bri.getContext('2d');
    gc.fillStyle = '#1a0605'; gc.fillRect(0, 0, w, h); ga.fillStyle = '#202020'; ga.fillRect(0, 0, w, h); gb.fillStyle = '#000'; gb.fillRect(0, 0, w, h);
    const hs = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    // barriga: placas largas de bronze, com brasa nas emendas
    const PB = 16, pu = w / PB, b0 = h * 0.33, b1 = h * 0.67;
    for (let i = PB; i >= -1; i--) { const x = i * pu, ti = hs((i + PB) % PB, 3) * 0.25;
      const forma = g => { g.beginPath(); g.moveTo(x - pu * 0.15, b0); g.lineTo(x + pu * 0.75, b0); g.quadraticCurveTo(x + pu * 1.2, h * 0.5, x + pu * 0.75, b1); g.lineTo(x - pu * 0.15, b1); g.closePath(); };
      let gr = gc.createLinearGradient(x - pu * 0.15, 0, x + pu, 0); gr.addColorStop(0, '#2a1006'); gr.addColorStop(0.6, `rgb(${130 + ti * 80},${70 + ti * 40},${30 + ti * 20})`); gr.addColorStop(1, '#b8783e'); gc.fillStyle = gr; forma(gc); gc.fill();
      gr = ga.createLinearGradient(x - pu * 0.15, 0, x + pu, 0); gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#d0d0d0'); gr.addColorStop(1, '#ffffff'); ga.fillStyle = gr; forma(ga); ga.fill();
      gb.fillStyle = '#000'; forma(gb); gb.fill(); gb.strokeStyle = `rgba(255,${110 + ti * 200},30,0.9)`; gb.lineWidth = 2.2; gb.beginPath(); gb.moveTo(x + pu * 0.75, b0); gb.quadraticCurveTo(x + pu * 1.2, h * 0.5, x + pu * 0.75, b1); gb.stroke(); }
    // escamas: cada uma cobre o começo da de trás; a brasa aparece na fresta
    const CU = 8, CV = 26, su = w / CU, sv = h / CV;
    for (let i = CU; i >= -1; i--) for (let j = -1; j <= CV; j++) {
      const off = (i & 1) ? sv / 2 : 0, cx = i * su, cy = j * sv + off, vv = ((cy / h) % 1 + 1) % 1;
      if (Math.abs(vv - 0.5) < 0.15) continue;
      const ii = (i + CU) % CU, jj = (j + CV) % CV, r = hs(ii, jj), costas = 0.5 + 0.5 * Math.cos(vv * Math.PI * 2);
      const forma = g => { g.beginPath(); g.moveTo(cx - su * 0.2, cy - sv * 0.6); g.quadraticCurveTo(cx + su * 1.0, cy - sv * 0.62, cx + su * 0.95, cy); g.quadraticCurveTo(cx + su * 1.0, cy + sv * 0.62, cx - su * 0.2, cy + sv * 0.6); g.closePath(); };
      const rr = Math.round((110 + r * 50) * (1 - 0.45 * costas)), gg = Math.round((28 + r * 14) * (1 - 0.35 * costas)), bb = Math.round((18 + r * 8) * (1 - 0.3 * costas));
      let gr = gc.createLinearGradient(cx - su * 0.2, 0, cx + su, 0); gr.addColorStop(0, '#2a0906'); gr.addColorStop(0.55, `rgb(${rr},${gg},${bb})`); gr.addColorStop(0.88, `rgb(${Math.min(255, rr + 40)},${gg + 16},${bb + 8})`); gr.addColorStop(1, `rgb(${rr * 0.6 | 0},${gg * 0.6 | 0},${bb * 0.6 | 0})`);
      gc.fillStyle = gr; forma(gc); gc.fill();
      gr = ga.createLinearGradient(cx - su * 0.2, 0, cx + su, 0); gr.addColorStop(0, '#101010'); gr.addColorStop(0.75, '#f0f0f0'); gr.addColorStop(1, '#707070'); ga.fillStyle = gr; forma(ga); ga.fill();
      gb.fillStyle = '#000'; forma(gb); gb.fill(); const q = hs(jj, ii + 9);
      if (q > 0.25) { gb.strokeStyle = `rgba(255,${80 + q * 90 | 0},20,${0.35 + q * 0.6})`; gb.lineWidth = 1.5; gb.beginPath(); gb.moveTo(cx - su * 0.05, cy - sv * 0.6); gb.quadraticCurveTo(cx + su * 1.0, cy - sv * 0.62, cx + su * 0.95, cy); gb.quadraticCurveTo(cx + su * 1.0, cy + sv * 0.62, cx - su * 0.05, cy + sv * 0.6); gb.stroke(); } }
    // pintinhas (a pele não é lisa)
    for (let k = 0; k < 2600; k++) { const x = hs(k, 1) * w, y = hs(k, 2) * h; gc.globalAlpha = 0.1; gc.fillStyle = hs(k, 4) < 0.5 ? '#000' : '#ff9a70'; gc.fillRect(x, y, 1.5, 1.5); } gc.globalAlpha = 1;
    const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
    return { cor: tex(cor, true), alt: tex(alt, false), bri: tex(bri, true) };
  }

  // ---------- tubo de pele (passa por pontos, com raio de largura e altura em cada um) ----------
  const _p = V3(), _t = V3(), _s = V3(), _u = V3();
  function tubo(aneis, lados, mat, repU) {
    const nv = aneis * (lados + 1), pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
    for (let i = 0; i < aneis; i++) for (let k = 0; k <= lados; k++) { const o = (i * (lados + 1) + k) * 2; uv[o] = i / (aneis - 1) * repU; uv[o + 1] = k / lados; }
    for (let i = 0; i < aneis - 1; i++) for (let k = 0; k < lados; k++) { const a = i * (lados + 1) + k, b = a + lados + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
    m.userData.atualizar = (pts, raios, cima) => moldar(m, aneis, lados, pts, raios, cima);
    return m;
  }
  function moldar(m, aneis, lados, pts, raios, cima) {
    const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n = pts.length, g = m.geometry, P = g.attributes.position.array;
    const fr = cima ? null : curva.computeFrenetFrames(aneis - 1, false);
    for (let i = 0; i < aneis; i++) {
      const t = i / (aneis - 1); curva.getPoint(t, _p);
      if (cima) { curva.getTangent(t, _t); _s.crossVectors(_t, cima); if (_s.lengthSq() < 1e-6) _s.set(0, 0, 1); _s.normalize(); _u.crossVectors(_s, _t).normalize(); }
      else { _u.copy(fr.normals[i]); _s.copy(fr.binormals[i]); }
      const f = t * (n - 1), i0 = Math.min(n - 2, Math.floor(f)), k0 = f - i0, k = k0 * k0 * (3 - 2 * k0), R0 = raios[i0], R1 = raios[i0 + 1];
      const rx = R0[0] + (R1[0] - R0[0]) * k, ry = R0[1] + (R1[1] - R0[1]) * k;
      for (let q = 0; q <= lados; q++) { const a = q / lados * Math.PI * 2, c = Math.cos(a) * ry, sn = Math.sin(a) * rx, o = (i * (lados + 1) + q) * 3;
        P[o] = _p.x + _u.x * c + _s.x * sn; P[o + 1] = _p.y + _u.y * c + _s.y * sn; P[o + 2] = _p.z + _u.z * c + _s.z * sn; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    const N = g.attributes.normal.array; // costura sem risco: junta a normal do primeiro e do último vértice de cada anel
    for (let i = 0; i < aneis; i++) { const a = i * (lados + 1) * 3, b = (i * (lados + 1) + lados) * 3; for (let c = 0; c < 3; c++) { const v = (N[a + c] + N[b + c]) / 2; N[a + c] = N[b + c] = v; } }
  }
  const CONE = new THREE.ConeGeometry(1, 1, 7), BOLA = new THREE.SphereGeometry(1, 16, 12);
  function espinho(pai, mat, base, dir, h, r) { const m = new THREE.Mesh(CONE, mat); m.quaternion.setFromUnitVectors(Y, dir.clone().normalize()); m.position.copy(base).addScaledVector(dir.clone().normalize(), h / 2); m.scale.set(r, h, r); pai.add(m); return m; }
  function bola(pai, mat, x, y, z, sx, sy, sz) { const m = new THREE.Mesh(BOLA, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); pai.add(m); return m; }

  // ---------- asa: membrana de couro esticada entre o braço, os dedos e o corpo ----------
  const RR = 4, NP = [8, 8, 8, 8, 9];
  function membrana(mat) {
    let nv = 0; const ofs = []; for (const n of NP) { ofs.push(nv); nv += (RR + 1) * n; }
    const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
    NP.forEach((n, p) => { const o = ofs[p]; for (let r = 0; r <= RR; r++) for (let j = 0; j < n; j++) {
        const fino = Math.pow(Math.sin(Math.PI * r / RR) * Math.sin(Math.PI * j / (n - 1)), 0.7), borda = r === RR ? 0.55 : 1, c = (o + r * n + j) * 3;
        col[c] = (0.028 + 0.17 * fino) * borda; col[c + 1] = (0.007 + 0.028 * fino) * borda; col[c + 2] = (0.006 + 0.01 * fino) * borda; }
      for (let r = 0; r < RR; r++) for (let j = 0; j < n - 1; j++) { const a = o + r * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return { m, ofs };
  }
  const _a = V3(), _b = V3(), _n = V3();
  function moldarMembrana(M, w, bordas, enche) {
    const P = M.m.geometry.attributes.position.array;
    bordas.forEach((E, p) => { const n = E.length, o = M.ofs[p]; _n.crossVectors(_a.subVectors(E[0], w), _b.subVectors(E[n - 1], w)); if (_n.lengthSq() > 1e-6) _n.normalize();
      for (let r = 0; r <= RR; r++) { const k = r / RR; for (let j = 0; j < n; j++) { const e = E[j], b = enche * Math.sin(Math.PI * k) * Math.sin(Math.PI * j / (n - 1)), i3 = (o + r * n + j) * 3;
          P[i3] = w.x + (e.x - w.x) * k + _n.x * b; P[i3 + 1] = w.y + (e.y - w.y) * k + _n.y * b; P[i3 + 2] = w.z + (e.z - w.z) * k + _n.z * b; } } });
    M.m.geometry.attributes.position.needsUpdate = true; M.m.geometry.computeVertexNormals();
  }
  const bez = (A, C, B, u, v) => { const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return v.set(A.x * a + C.x * b + B.x * c, A.y * a + C.y * b + B.y * c, A.z * a + C.z * b + B.z * c); };

  // ---------- montar o dragão ----------
  const N = 20, SEG = 9;
  const RAIOS = [[4.8, 5.4], [5.4, 6], [6.4, 6.8], [8, 8.6], [10, 10.8], [11.4, 12], [12, 12.4], [11.6, 12], [10.6, 11], [9.4, 9.8], [8, 8.4], [6.6, 7], [5.4, 5.8], [4.4, 4.7], [3.5, 3.8], [2.8, 3], [2.1, 2.3], [1.5, 1.6], [0.9, 1], [0.3, 0.35]];
  // perfil da cabeça (x para a frente): altura do centro, largura e altura
  const CR = [[-7, 0.5, 5.8, 6], [-1, 1.8, 7.2, 7], [6, 2.2, 6.6, 6.2], [13, 1, 5, 4.4], [20, -0.4, 4, 3.3], [26, -1.2, 3.2, 2.6], [30, -1.6, 2.2, 1.9], [31.5, -1.8, 0.5, 0.5]];
  const perfil = x => { for (let i = 0; i < CR.length - 1; i++) if (x <= CR[i + 1][0]) { const k = (x - CR[i][0]) / (CR[i + 1][0] - CR[i][0]); return CR[i].map((v, j) => v + (CR[i + 1][j] - v) * k); } return CR[CR.length - 1]; };
  const DEDO_ANG = [0.18, 0.6, 0.98, 1.34], DEDO_L = [52, 55, 49, 40];
  function montar() {
    const leve = !!window.PL_LEVE, T = texturas();
    const pele = new THREE.MeshStandardMaterial({ map: T.cor, bumpMap: T.alt, bumpScale: 0.55, roughness: 0.5, metalness: 0.12, emissive: 0xffffff, emissiveMap: T.bri, emissiveIntensity: 0.8 });
    const chifre = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.42, metalness: 0.05 }), garra = new THREE.MeshStandardMaterial({ color: 0x1c1612, roughness: 0.35 });
    const dente = new THREE.MeshStandardMaterial({ color: 0xece0c4, roughness: 0.3 }), olho = new THREE.MeshBasicMaterial({ color: 0xffc23a }), pupila = new THREE.MeshBasicMaterial({ color: 0x0a0400 });
    const fogo = new THREE.MeshBasicMaterial({ color: 0xffa030 }), couro = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, emissive: 0x160301 });
    const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000); cam.position.set(0, 0, 700);
    const hemi = new THREE.HemisphereLight(0xffe2c4, 0x3a2a24, 0.8), sol = new THREE.DirectionalLight(0xfff0dc, 1.25), contra = new THREE.DirectionalLight(0xff8a3a, 1.2);
    sol.position.set(-1, 2, 3); contra.position.set(1.5, 0.4, -2); cena.add(hemi, sol, contra);
    const chao = new THREE.PointLight(0xff7a2a, 0, 200, 1); cena.add(chao);
    const raiz = new THREE.Group(), vira = new THREE.Group(); raiz.add(vira); cena.add(raiz);
    const corpo = tubo(leve ? 44 : 70, leve ? 12 : 18, pele, 11); vira.add(corpo);
    // cabeça
    const cab = new THREE.Group(); cab.scale.setScalar(1.18); vira.add(cab);
    const cranio = tubo(22, leve ? 12 : 18, pele, 1.3); cab.add(cranio); cranio.userData.atualizar(CR.map(c => V3(c[0], c[1], 0)), CR.map(c => [c[2], c[3]]), CIMA);
    const queixo = new THREE.Group(); queixo.position.set(-1, -3.4, 0); cab.add(queixo);
    const JW = [[-3, 0, 5.2, 3.2], [4, -1.4, 5, 2.8], [12, -2, 4.2, 2.2], [20, -1.8, 3.2, 1.7], [26, -1.2, 2, 1.2], [28.5, -1, 0.5, 0.5]];
    const mand = tubo(16, leve ? 10 : 14, pele, 1); queixo.add(mand); mand.userData.atualizar(JW.map(c => V3(c[0], c[1], 0)), JW.map(c => [c[2], c[3]]), CIMA);
    const brasa = bola(cab, fogo, 12, -3.6, 0, 11, 2.2, 3.4); // fogo dentro da boca (aparece quando abre)
    const bocaLuz = new THREE.PointLight(0xff7a20, 0.4, 80, 1); bocaLuz.position.set(22, -4, 0); cab.add(bocaLuz);
    const bocaP = new THREE.Object3D(); bocaP.position.set(29, -4.5, 0); cab.add(bocaP);
    for (const s of [-1, 1]) {
      for (const x of [9, 12, 15, 18, 21, 24, 27]) { const [, y, rx, ry] = perfil(x), presa = x === 21 ? 1.5 : 1; espinho(cab, dente, V3(x, y - ry * 0.55, s * rx * 0.72), V3(0, -1, 0), 2.4 * presa, 0.55 * presa); }
      for (const x of [8, 13, 18, 23]) espinho(queixo, dente, V3(x, -1.4, s * (3.8 - x * 0.08)), V3(0, 1, 0), 1.9, 0.5);
      bola(cab, olho, 9.5, 3.4, s * 5.1, 1.7, 1.0, 1.0); bola(cab, pupila, 9.9, 3.4, s * 6.0, 0.28, 1.1, 0.22);
      const sob = bola(cab, pele, 8.5, 5.4, s * 4.6, 5.2, 1.4, 1.9); sob.rotation.z = -0.12;
      bola(cab, fogo, 29.6, 0.2, s * 1.3, 0.55, 0.45, 0.45); // narinas em brasa
      const ch = tubo(14, 8, chifre, 1); cab.add(ch); ch.userData.atualizar([V3(0.5, 5.5, s * 3.2), V3(-6, 9, s * 4.6), V3(-14, 10.5, s * 6), V3(-22, 8.5, s * 7), V3(-27, 5, s * 7.2)], [[2.7, 2.7], [2.1, 2.1], [1.5, 1.5], [0.8, 0.8], [0.12, 0.12]]);
      const ch2 = tubo(10, 7, chifre, 1); cab.add(ch2); ch2.userData.atualizar([V3(-3, 1.5, s * 6), V3(-9, 0.5, s * 8.4), V3(-15, -1.5, s * 9.4)], [[1.5, 1.5], [0.9, 0.9], [0.1, 0.1]]);
      espinho(queixo, chifre, V3(-2, -1.5, s * 4.5), V3(-1, -0.6, s * 0.7), 6, 1.1);
    }
    // espinhos nas costas
    const esps = []; for (let i = 1; i <= 16; i++) { const m = new THREE.Mesh(CONE, chifre); vira.add(m); esps.push(m); }
    // patas encolhidas (voando) com garras
    const patas = [];
    for (const [i, tras] of [[5, 0], [11, 1]]) for (const s of [-1, 1]) { const gp = new THREE.Group(); vira.add(gp);
      const P = tras ? [V3(2, 0, 0), V3(5, -8, s * 2), V3(-2, -14, s * 2.5), V3(-9, -16, s * 2)] : [V3(1, 0, 0), V3(4, -6, s * 1.5), V3(9, -10, s * 2), V3(13, -10.5, s * 2)];
      const RP = tras ? [[4.6, 5.4], [3.2, 3.4], [2, 2.2], [1.6, 1.4]] : [[3.4, 3.8], [2.4, 2.6], [1.6, 1.6], [1.2, 1]];
      const tb = tubo(14, 9, pele, 0.6); gp.add(tb); tb.userData.atualizar(P, RP, CIMA); const pe = P[3];
      for (let c = -1; c <= 1; c++) espinho(gp, garra, pe, tras ? V3(-1, -0.5, c * 0.45) : V3(1, -0.4, c * 0.45), 3.2, 0.55);
      patas.push({ gp, i, s, tras }); }
    // asas
    const asas = [];
    for (const s of [1, -1]) { const A = { s, sh: V3(), cot: V3(), pul: V3(), ponta: [0, 1, 2, 3].map(() => V3()), meio: [0, 1, 2, 3].map(() => V3()), preso: Array.from({ length: 8 }, () => V3()), E: NP.map(n => Array.from({ length: n }, () => V3())) };
      A.M = membrana(couro); vira.add(A.M.m);
      A.braco = tubo(12, 8, pele, 1.2); vira.add(A.braco); A.dedos = [0, 1, 2, 3].map(() => { const m = tubo(10, 6, pele, 1); vira.add(m); return m; });
      A.dedao = new THREE.Mesh(CONE, garra); vira.add(A.dedao); asas.push(A); }
    const esp = Array.from({ length: N }, () => V3());
    return { cena, cam, raiz, vira, corpo, cab, queixo, brasa, bocaLuz, bocaP, chao, pele, fogo, esps, patas, asas, esp, inc: 0, ab: 0.05 };
  }

  // ---------- pose de cada quadro ----------
  const _v = V3(), _o = V3(), _dir = V3(), _T = V3(), _U = V3();
  function posar(p, d, t) {
    const e = D.esp, A0 = 1.6;
    for (let i = 0; i < N; i++) { const A = 1.6 + i * 0.6, s = Math.min(1, i / 5), desce = 9 * s * s * (3 - 2 * s);
      e[i].set(-i * SEG, -(A * Math.sin(t * 0.2 - i * 0.5) - A0 * Math.sin(t * 0.2)) - desce, 2.5 * Math.sin(t * 0.13 - i * 0.4) * i / N); }
    D.raiz.rotation.set(0.3, -0.26 * d, 0); D.vira.rotation.y = d > 0 ? 0 : Math.PI;
    D.corpo.userData.atualizar(e, RAIOS, CIMA);
    // cabeça olha para a frente; soltando fogo, abaixa para o chão
    const sopra = p.fase === 1, ruge = p.fase === 0 && t % 70 < 16;
    D.inc += ((sopra ? -0.5 : 0.04 * Math.sin(t * 0.1)) - D.inc) * 0.12; D.cab.position.copy(e[0]);
    D.cab.rotation.set(0.05 * Math.sin(t * 0.07), 0, Math.atan2(e[0].y - e[1].y, e[0].x - e[1].x) * 0.6 + D.inc);
    D.ab += ((sopra ? 0.55 + 0.05 * Math.sin(t * 0.9) : ruge ? 0.38 : 0.05) - D.ab) * 0.2; D.queixo.rotation.z = -D.ab;
    D.brasa.scale.set(11, 1.6 + D.ab * 5, 3.2); D.fogo.color.setHSL(0.07 + 0.02 * Math.sin(t * 0.7), 1, 0.55 + D.ab * 0.2);
    D.bocaLuz.intensity = 0.3 + D.ab * 3.2; D.pele.emissiveIntensity = 0.7 + 0.2 * Math.sin(t * 0.15) + (sopra ? 0.35 : 0);
    D.chao.intensity = sopra ? 1.6 : 0; D.chao.position.set(d * 18, -(typeof CHAO !== 'undefined' ? CHAO : 196) + p.y + 4, 30);
    // espinhos das costas
    D.esps.forEach((m, k) => { const i = k + 1; _T.subVectors(e[i - 1], e[i + 1]).normalize(); _U.copy(CIMA).addScaledVector(_T, -_T.dot(CIMA)).normalize();
      const h = Math.max(1.3, 6.2 - i * 0.3), r = h * 0.26; _dir.copy(_U).addScaledVector(_T, -0.55).normalize();
      m.quaternion.setFromUnitVectors(Y, _dir); m.position.copy(e[i]).addScaledVector(_U, RAIOS[i][1] * 0.85).addScaledVector(_dir, h / 2); m.scale.set(r, h, r); });
    // patas
    for (const P of D.patas) { const i = P.i; P.gp.position.copy(e[i]).add(_v.set(0, -RAIOS[i][1] * 0.35, P.s * RAIOS[i][0] * 0.55)); P.gp.rotation.z = Math.atan2(e[i - 1].y - e[i + 1].y, e[i - 1].x - e[i + 1].x) + (P.tras ? 0.12 * Math.sin(t * 0.1) : 0.1 * Math.sin(t * 0.13 + 1)); }
    // asas batendo (a ponta vem um pouco atrasada, como uma onda)
    const ph = t * 0.25, a1 = 0.3 + 0.85 * Math.sin(ph), a2 = 0.3 + 0.9 * Math.sin(ph - 0.55), a3 = 0.25 + 0.95 * Math.sin(ph - 0.95);
    const O = (a, s, v) => v.set(0, Math.sin(a), s * Math.cos(a));
    for (const A of D.asas) { const s = A.s;
      A.sh.copy(e[4]).add(_v.set(0, RAIOS[4][1] * 0.55, s * RAIOS[4][0] * 0.55));
      A.cot.copy(A.sh).addScaledVector(O(a1, s, _o), 24).add(_v.set(5, 0, 0));
      A.pul.copy(A.cot).addScaledVector(O(a2, s, _o), 24).add(_v.set(-8, 0, 0));
      O(a3, s, _o);
      for (let k = 0; k < 4; k++) { _dir.copy(_o).multiplyScalar(Math.cos(DEDO_ANG[k])).add(_v.set(-Math.sin(DEDO_ANG[k]), 0, 0));
        A.ponta[k].copy(A.pul).addScaledVector(_dir, DEDO_L[k]); A.meio[k].copy(A.pul).addScaledVector(_dir, DEDO_L[k] * 0.5).add(_v.set(0, 1.5, 0)); }
      for (let i = 4; i <= 11; i++) A.preso[i - 4].copy(e[i]).add(_v.set(0, RAIOS[i][1] * 0.35, s * RAIOS[i][0] * 0.7));
      const E = A.E;
      for (let k = 0; k < 4; k++) { const a = A.ponta[k], b = k < 3 ? A.ponta[k + 1] : A.preso[7], n = E[k].length; _a.addVectors(a, b).multiplyScalar(0.5).lerp(A.pul, k < 3 ? 0.32 : 0.25);
        for (let j = 0; j < n; j++) bez(a, _a, b, j / (n - 1), E[k][j]); }
      for (let j = 0; j < 8; j++) E[4][j].copy(A.preso[7 - j]); E[4][8].copy(A.cot);
      moldarMembrana(A.M, A.pul, E, 3 * Math.cos(ph));
      A.braco.userData.atualizar([A.sh, A.cot, A.pul], [[2.7, 2.7], [2.1, 2.1], [1.7, 1.7]]);
      A.dedos.forEach((m, k) => m.userData.atualizar([A.pul, A.meio[k], A.ponta[k]], [[1.5, 1.5], [1, 1], [0.25, 0.25]]));
      _dir.copy(O(a2, s, _o)).add(_v.set(1.2, 0.3, 0)).normalize(); A.dedao.quaternion.setFromUnitVectors(Y, _dir); A.dedao.position.copy(A.pul).addScaledVector(_dir, 2.5); A.dedao.scale.set(0.8, 5, 0.8); }
  }

  // ---------- desenhar no canvas do jogo ----------
  function criar() { if (D !== null) return D; try { D = montar(); aquecer(); } catch (e) { console.warn('dragão 3D', e); D = false; } return D; }
  function aquecer() { try { posar({ fase: 0, y: 100 }, 1, 0); const tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setViewport(0, 0, 8, 8); R.setScissor(0, 0, 8, 8); R.render(D.cena, D.cam); R.toneMapping = tm; } catch (e) {} }
  const _w = V3();
  function desenhar(ctx, p, camX) {
    if (!criar()) return null;
    const d = p.dir > 0 ? 1 : -1, hx = p.x - camX, hy = p.y, t = p.t;
    posar(p, d, t);
    const x0 = d > 0 ? -215 : -66, x1 = d > 0 ? 66 : 215, y0 = -72, y1 = 122;
    const m = ctx.getTransform(), esc = Math.min(window.PL_LEVE ? 1.5 : 4, Math.hypot(m.a, m.b) || 1);
    let wpx = Math.ceil((x1 - x0) * esc), hpx = Math.ceil((y1 - y0) * esc); const lim = Math.max(wpx, hpx) > TAM ? TAM / Math.max(wpx, hpx) : 1;
    wpx = Math.max(8, Math.floor(wpx * lim)); hpx = Math.max(8, Math.floor(hpx * lim));
    const C = D.cam; C.left = x0; C.right = x1; C.top = y1; C.bottom = y0; C.updateProjectionMatrix();
    const tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setViewport(0, 0, wpx, hpx); R.setScissor(0, 0, wpx, hpx); R.clear(); R.render(D.cena, C); R.toneMapping = tm;
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(glc, 0, TAM - hpx, wpx, hpx, hx + x0, hy - y1, x1 - x0, y1 - y0); ctx.imageSmoothingEnabled = sm;
    // onde ficam a boca, a ponta do rabo e o corpo na tela (para o fogo 2D)
    D.raiz.updateMatrixWorld(true); const tela = o => [hx + o.x, hy - o.y];
    const boca = tela(D.bocaP.getWorldPosition(_w)), corpo = D.esp.map(v => tela(D.vira.localToWorld(_w.copy(v))));
    return { boca, cauda: corpo[N - 1], corpo };
  }
  window.D3 = { desenhar, preparar: () => !!criar() };
})();
