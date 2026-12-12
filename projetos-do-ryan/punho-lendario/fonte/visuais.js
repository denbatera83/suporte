'use strict';
// =================== VISUAL DE CADA LUTADOR 3D ===================
// Roupas pintadas direto na textura (cada pixel sabe onde fica no corpo), cabelo, máscaras e peças presas nos ossos.
// Corpos: homem (rosto de verdade, careca), mulher, soldado (armadura) e robô.
(function () {
  if (!window.L3D) return;
  const VIS = L3D.VISUAL, V3 = L3D.V3;
  const T = () => L3D.t || 0;

  // ---------- cores ----------
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function cor(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  function mat(h, o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: cor(h), roughness: o.r ?? 0.6, metalness: o.m ?? 0, side: o.lado || THREE.FrontSide, transparent: !!o.alfa, opacity: o.alfa || 1, depthWrite: !o.alfa });
    if (o.e) { m.emissive = cor(o.e); m.emissiveIntensity = o.ei ?? 1; }
    return m;
  }
  // ruído fixo (fios do tecido / pelos)
  const RU = new Float32Array(4096); for (let i = 0; i < RU.length; i++) RU[i] = Math.random();
  const ruido = (i) => RU[(i * 2654435761 >>> 0) & 4095];

  // ---------- mapa da textura: cada pixel guarda sua posição no corpo (pose de descanso, em metros) ----------
  const MAPAS = {};
  // matriz que leva o vértice i da malha para o mundo, contando os ossos (pose de descanso)
  const _mv = new THREE.Matrix4(), _t = new THREE.Matrix4();
  function matrizVert(malha, i, out) {
    if (!malha.isSkinnedMesh) return out.copy(malha.matrixWorld);
    const sk = malha.skeleton, SI = malha.geometry.attributes.skinIndex, SW = malha.geometry.attributes.skinWeight;
    _mv.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    const ws = [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)], bs = [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)];
    for (let k = 0; k < 4; k++) { const w = ws[k]; if (!w) continue; const b = bs[k];
      _t.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]); for (let e = 0; e < 16; e++) _mv.elements[e] += _t.elements[e] * w; }
    return out.copy(malha.matrixWorld).multiply(malha.bindMatrixInverse).multiply(_mv).multiply(malha.bindMatrix);
  }
  function posDescanso(ch, malha) { // posições de todos os vértices no mundo, em metros
    ch.mod.updateMatrixWorld(true); const P = malha.geometry.attributes.position, out = new Float32Array(P.count * 3), M = new THREE.Matrix4(), v = V3();
    for (let i = 0; i < P.count; i++) { matrizVert(malha, i, M); v.fromBufferAttribute(P, i).applyMatrix4(M); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    return out;
  }
  function mapaUV(ch, malha, tam) {
    const k = ch.base + '/' + malha.name + '/' + tam + '/' + (malha.geometry.index ? malha.geometry.index.count : 0); if (MAPAS[k]) return MAPAS[k];
    const g = malha.geometry, P = g.attributes.position, UV = g.attributes.uv, I = g.index;
    const W = posDescanso(ch, malha);
    const pos = new Float32Array(tam * tam * 3), ok = new Uint8Array(tam * tam);
    const A = V3(), B = V3(), C = V3();
    const n = I ? I.count / 3 : P.count / 3;
    for (let t = 0; t < n; t++) {
      const ia = I ? I.getX(t * 3) : t * 3, ib = I ? I.getX(t * 3 + 1) : t * 3 + 1, ic = I ? I.getX(t * 3 + 2) : t * 3 + 2;
      A.fromArray(W, ia * 3); B.fromArray(W, ib * 3); C.fromArray(W, ic * 3);
      const fu = Math.floor(Math.min(UV.getX(ia), UV.getX(ib), UV.getX(ic)) + 1e-6), fv = Math.floor(Math.min(UV.getY(ia), UV.getY(ib), UV.getY(ic)) + 1e-6);
      const ax = (UV.getX(ia) - fu) * tam - 0.5, ay = (UV.getY(ia) - fv) * tam - 0.5, bx = (UV.getX(ib) - fu) * tam - 0.5, by = (UV.getY(ib) - fv) * tam - 0.5, cx = (UV.getX(ic) - fu) * tam - 0.5, cy = (UV.getY(ic) - fv) * tam - 0.5;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(tam - 1, Math.ceil(Math.max(ax, bx, cx)));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(tam - 1, Math.ceil(Math.max(ay, by, cy)));
      const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den, l3 = 1 - l1 - l2;
        if (l1 < -0.03 || l2 < -0.03 || l3 < -0.03) continue;
        const j = y * tam + x; ok[j] = 1;
        pos[j * 3] = l1 * A.x + l2 * B.x + l3 * C.x; pos[j * 3 + 1] = l1 * A.y + l2 * B.y + l3 * C.y; pos[j * 3 + 2] = l1 * A.z + l2 * B.z + l3 * C.z;
      }
    }
    // borda das ilhas (para não aparecer costura)
    for (let it = 0; it < 4; it++) {
      const ok2 = ok.slice();
      for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) { const j = y * tam + x; if (ok[j]) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= tam || yy >= tam) continue; const q = yy * tam + xx;
          if (ok[q] === 1) { ok2[j] = 2; pos[j * 3] = pos[q * 3]; pos[j * 3 + 1] = pos[q * 3 + 1]; pos[j * 3 + 2] = pos[q * 3 + 2]; break; } } }
      for (let j = 0; j < ok.length; j++) if (ok2[j] === 2) ok[j] = 1;
    }
    return (MAPAS[k] = { pos, ok, tam });
  }
  // pinta a textura de uma malha: fn(x, y, z, original, i) devolve [r, g, b] (0 a 255) ou null para manter o original
  function pintar(ch, nome, tam, fn, fundo) {
    const malha = ch.malhas[nome]; if (!malha) return;
    const M = mapaUV(ch, malha, tam), cv = document.createElement('canvas'); cv.width = cv.height = tam;
    const cx = cv.getContext('2d'); const mt = malha.material;
    if (fundo) { cx.fillStyle = fundo; cx.fillRect(0, 0, tam, tam); } else if (mt.map && mt.map.image) cx.drawImage(mt.map.image, 0, 0, tam, tam); else { cx.fillStyle = '#' + mt.color.clone().convertLinearToSRGB().getHexString(); cx.fillRect(0, 0, tam, tam); }
    const img = cx.getImageData(0, 0, tam, tam), d = img.data, o = [0, 0, 0];
    for (let j = 0; j < tam * tam; j++) { if (!M.ok[j]) continue;
      o[0] = d[j * 4]; o[1] = d[j * 4 + 1]; o[2] = d[j * 4 + 2];
      const c = fn(M.pos[j * 3], M.pos[j * 3 + 1], M.pos[j * 3 + 2], o, j); if (!c) continue;
      d[j * 4] = c[0]; d[j * 4 + 1] = c[1]; d[j * 4 + 2] = c[2]; d[j * 4 + 3] = 255; }
    cx.putImageData(img, 0, 0);
    const tx = new THREE.CanvasTexture(cv); tx.flipY = false; tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 4;
    if (mt.map) { tx.wrapS = mt.map.wrapS; tx.wrapT = mt.map.wrapT; }
    const nm = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.75, metalness: 0, skinning: true });
    malha.material = nm; return nm;
  }
  // tecido: cor com fios e um pouco de variação
  const pano = (c, i, k = 0.07) => mul(c, 1 - k / 2 + k * ruido(i));

  // ---------- peças presas nos ossos ----------
  const _m = new THREE.Matrix4(), _p = V3(), _qq = new THREE.Quaternion(), _s = V3();
  // off = deslocamento a partir do osso (em metros, eixos do corpo: x = esquerda do lutador, y = cima, z = frente)
  function peca(ch, osso, obj, off = [0, 0, 0], rot = [0, 0, 0], esc = 1) {
    const b = ch.ossos[osso]; if (!b) return obj;
    ch.mod.updateMatrixWorld(true);
    const bp = b.getWorldPosition(V3());
    const M = new THREE.Matrix4().compose(bp.add(V3(...off)), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V3(esc, esc, esc));
    _m.copy(b.matrixWorld).invert().multiply(M); _m.decompose(_p, _qq, _s);
    obj.position.copy(_p); obj.quaternion.copy(_qq); obj.scale.copy(_s); b.add(obj);
    obj.traverse(o => { if (o.isMesh) { o.frustumCulled = false; } });
    return obj;
  }
  function pecaMao(ch, lado, obj, ao = 0) {
    const H = ch.ossos[lado + 'Hand'], M1 = ch.ossos[lado + 'HandMiddle1']; if (!H || !M1) return obj;
    ch.mod.updateMatrixWorld(true);
    const ph = H.getWorldPosition(V3()), dir = M1.getWorldPosition(V3()).sub(ph).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir);
    const rz = new THREE.Quaternion().setFromAxisAngle(dir, ao); q.premultiply(rz);
    const M = new THREE.Matrix4().compose(ph.addScaledVector(dir, 0.05), q, V3(1, 1, 1));
    _m.copy(H.matrixWorld).invert().multiply(M); _m.decompose(_p, _qq, _s);
    obj.position.copy(_p); obj.quaternion.copy(_qq); obj.scale.copy(_s); H.add(obj);
    obj.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return obj;
  }
  const malha = (geo, m) => new THREE.Mesh(geo, m);
  const grupo = (...os) => { const g = new THREE.Group(); for (const o of os) g.add(o); return g; };
  const em = (o, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s !== 1) o.scale.setScalar(s); return o; };

  // ---------- corpo do homem (Ready Player Me, pose A) ----------
  // ombro (0.166, 1.503) cotovelo (0.31, 1.258) pulso (0.45, 1.069); quadril 1.02; joelho 0.567; tornozelo 0.126; cabeça 1.52 a 1.83
  const OMB = [0.166, 1.503], COT = [0.31, 1.258], PUL = [0.45, 1.069];
  // posição ao longo do braço: 0 = ombro, 1 = cotovelo, 2 = pulso; dist = distância até o osso
  function noBraco(x, y) {
    const ax = Math.abs(x);
    const seg = (p, q) => { const vx = q[0] - p[0], vy = q[1] - p[1], l2 = vx * vx + vy * vy; let t = ((ax - p[0]) * vx + (y - p[1]) * vy) / l2; t = Math.max(0, Math.min(1, t)); return [t, Math.hypot(ax - p[0] - vx * t, y - p[1] - vy * t)]; };
    const [t1, d1] = seg(OMB, COT), [t2, d2] = seg(COT, PUL);
    const d = Math.min(d1, d2), t = d1 < d2 ? t1 : 1 + t2;
    return { t, d, braco: ax > 0.13 && d < 0.075 && !(ax < 0.2 && y > 1.43 && t < 0.15) };
  }
  // corta pedaços da roupa (ex.: o rabo do fraque)
  function cortar(ch, nome, fora) {
    const m = ch.malhas[nome]; if (!m) return; const g = m.geometry, P = g.attributes.position, I = g.index; if (!I) return;
    m.updateMatrixWorld(true); const mw = m.matrixWorld, a = V3(), b = V3(), c = V3(), novo = [];
    for (let t = 0; t < I.count; t += 3) { a.fromBufferAttribute(P, I.getX(t)).applyMatrix4(mw); b.fromBufferAttribute(P, I.getX(t + 1)).applyMatrix4(mw); c.fromBufferAttribute(P, I.getX(t + 2)).applyMatrix4(mw);
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3; if (!fora(cx, cy, cz)) novo.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); }
    const ng = g.clone(); ng.setIndex(novo); m.geometry = ng;
  }
  const CENTRO = [0, 1.69, 0.02]; // centro da cabeça
  // cabelo curto pintado no couro cabeludo: devolve 0 (pele) a 1 (cabelo)
  function cabeloPintado(x, y, z, estilo = 'curto') {
    const ax = Math.abs(x); let lim;
    if (z > 0.06) lim = estilo === 'franja' ? 1.765 : 1.785; else if (z > -0.02) lim = 1.735 + (z - -0.02) * 0.6; else lim = estilo === 'longo' ? 1.56 : 1.62;
    if (ax > 0.075 && y < 1.75 && z > -0.03) lim = Math.max(lim, 1.745); // orelhas ficam de fora
    if (estilo === 'careca-lados') { if (y > 1.79 && z > -0.03) return 0; }
    return sstep(lim - 0.006, lim + 0.006, y);
  }
  let SKIN0 = null; // cor média da pele do rosto original
  function pintarCabeca(ch, C, opt = {}) {
    const pele = rgb(opt.pele || C.pele), cab = rgb(opt.cabelo || C.cabelo);
    ch.malhas.Wolf3D_Beard && (ch.malhas.Wolf3D_Beard.visible = !!opt.barba);
    if (opt.barba && ch.malhas.Wolf3D_Beard) { ch.malhas.Wolf3D_Beard.material = mat(opt.barbaCor || opt.cabelo || C.cabelo, { r: 0.9 }); ch.malhas.Wolf3D_Beard.material.skinning = true; }
    return pintar(ch, 'Wolf3D_Head', 512, (x, y, z, o, i) => {
      if (!SKIN0) SKIN0 = [212, 160, 135];
      let c = [o[0] * pele[0] / SKIN0[0], o[1] * pele[1] / SKIN0[1], o[2] * pele[2] / SKIN0[2]];
      if (opt.rosto) { const r = opt.rosto(x, y, z, c, i, o); if (r) c = r; }
      const h = opt.semCabelo ? 0 : cabeloPintado(x, y, z, opt.estilo);
      if (h > 0) c = mix(c, pano(cab, i, 0.25), h * 0.96);
      return c;
    });
  }
  function maos(ch, h, o = {}) { const m = ch.malhas.Wolf3D_Body; if (!m) return; m.material = o.pele ? pintarPeleMao(ch, h) : mat(h, { r: o.r ?? 0.7, m: o.m ?? 0, e: o.e, ei: o.ei }); m.material.skinning = true; }
  function pintarPeleMao(ch, h) { const pele = rgb(h); return pintar(ch, 'Wolf3D_Body', 256, (x, y, z, o) => [o[0] * pele[0] / 212, o[1] * pele[1] / 160, o[2] * pele[2] / 135]); }
  // roupa de cima / calça / sapato do homem
  const topo = (ch, fn, fundo) => pintar(ch, 'Wolf3D_Outfit_Top', 512, fn, fundo);
  const calca = (ch, fn, fundo) => pintar(ch, 'Wolf3D_Outfit_Bottom', 512, fn, fundo);
  const sapato = (ch, h, o = {}) => { const c = rgb(h); pintar(ch, 'Wolf3D_Outfit_Footwear', 256, (x, y, z, orig, i) => { const l = (orig[0] + orig[1] + orig[2]) / 3 / 110; return y < 0.02 ? mul(c, 0.45) : mul(c, Math.min(1.25, 0.7 + 0.35 * l)); }); };
  const semRabo = (ch, ate = 0.93) => cortar(ch, 'Wolf3D_Outfit_Top', (x, y) => y < ate);
  // tira enfeites do paletó (gravata-borboleta, botões, flor, corrente): pedacinhos soltos da malha
  function semEnfeites(ch) {
    const m = ch.malhas.Wolf3D_Outfit_Top; if (!m) return; const g = m.geometry, I = g.index, n = g.attributes.position.count; if (!I) return;
    const pai = new Int32Array(n).map((_, i) => i), f = i => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
    for (let t = 0; t < I.count; t += 3) { const a = f(I.getX(t)); pai[f(I.getX(t + 1))] = a; pai[f(I.getX(t + 2))] = f(a); }
    const cont = new Map(); for (let i = 0; i < n; i++) { const r = f(i); cont.set(r, (cont.get(r) || 0) + 1); }
    const fica = new Set([92]), novo = [];
    for (let t = 0; t < I.count; t += 3) { const c = cont.get(f(I.getX(t))); if (c >= 170 || fica.has(c)) novo.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); }
    const ng = g.clone(); ng.setIndex(novo); m.geometry = ng;
  }
  const homem = (ch) => { semEnfeites(ch); semRabo(ch); };

  // ---------- peças comuns ----------
  // cabelo espetado: pontas em volta do alto da cabeça
  function espetos(ch, h, o = {}) {
    const m = mat(h, { r: 0.75 }), g = new THREE.Group(), n = o.n || 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, el = o.alto ? 0.55 : 0.35;
      const dir = V3(Math.sin(a) * 0.8, 0.55 + Math.random() * 0.2, Math.cos(a) * 0.8 - 0.45).normalize();
      if (dir.z > 0.3) continue;
      const len = (o.len || 0.085) * (0.8 + Math.random() * 0.5), cone = malha(new THREE.ConeGeometry(o.r || 0.026, len, 7), m);
      cone.position.copy(dir.clone().multiplyScalar(0.085)).add(V3(0, 0.05, -0.02)); cone.position.addScaledVector(dir, len / 2);
      cone.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); g.add(cone);
      void el;
    }
    const tampa = malha(new THREE.SphereGeometry(0.103, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), m); tampa.position.set(0, 0.03, -0.012); tampa.scale.set(1, 1, 1.08); g.add(tampa);
    return peca(ch, 'Head', g, [0, 0.03, 0]);
  }
  function faixaCabeca(ch, h, rabo = true) {
    const m = mat(h, { r: 0.8 }), g = new THREE.Group();
    const anel = malha(new THREE.TorusGeometry(0.1, 0.013, 8, 28), m); anel.rotation.x = Math.PI / 2; anel.scale.set(1, 1.12, 1); g.add(anel);
    if (rabo) for (const s of [-1, 1]) { const f = malha(new THREE.BoxGeometry(0.03, 0.15, 0.008), m); f.position.set(s * 0.025, -0.07, -0.12); f.rotation.set(0.5, 0, s * 0.25); g.add(f); }
    peca(ch, 'Head', g, [0, 0.11, 0.01]);
    if (rabo) ch.anim.push(() => { g.children[1] && (g.children[1].rotation.x = 0.5 + Math.sin(T() * 0.25) * 0.25); g.children[2] && (g.children[2].rotation.x = 0.6 + Math.sin(T() * 0.25 + 1) * 0.25); });
    return g;
  }
  // fitas que voam atrás (cachecol, faixa da cintura)
  function fitas(ch, osso, h, off, n = 2, len = 0.4, larg = 0.06, caida = 1) {
    const m = mat(h, { r: 0.85, lado: THREE.DoubleSide }), g = new THREE.Group(), fs = [], N = 10;
    for (let k = 0; k < n; k++) {
      const geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 2 * 3), idx = [];
      for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
      const f = malha(geo, m); g.add(f); fs.push(geo);
    }
    peca(ch, osso, g, off);
    const c = V3(), d = V3();
    ch.anim.push(() => { const t = T(), ag = L3D.f && (L3D.f.estado === 'golpe' || L3D.f.estado === 'pulo' || L3D.f.estado === 'caindo'), vento = ag ? 1.7 : 1;
      fs.forEach((geo, k) => { const a = geo.attributes.position.array; c.set(k * 0.02 - 0.01, 0, 0);
        for (let i = 0; i <= N; i++) { const q = i / N;
          const ang = (0.45 + 0.6 * q) * (vento > 1 ? 1.5 : 1) / caida + Math.sin(t * 0.22 + q * 4 + k * 1.7) * 0.18 * q; // 0 = para baixo, 1.57 = para trás
          d.set(Math.sin(t * 0.17 + k + q * 3) * 0.15, -Math.cos(ang), -Math.sin(ang)).normalize();
          if (i > 0) c.addScaledVector(d, len / N);
          const w = larg * (1 - 0.35 * q) / 2, pz = d.y, py = -d.z; // largura perpendicular ao comprimento, no plano do lado
          a[i * 6] = c.x; a[i * 6 + 1] = c.y + py * w; a[i * 6 + 2] = c.z + pz * w;
          a[i * 6 + 3] = c.x; a[i * 6 + 4] = c.y - py * w; a[i * 6 + 5] = c.z - pz * w; }
        geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); }); });
    return g;
  }
  // rabo comprido (gato, dragão): tubo que balança
  // rabo: um tubo liso que balança; a malha é feita uma vez só e só os pontos mudam (leve no celular)
  function rabo(ch, h, o = {}) {
    const n = 12, rad = 9, len = o.len || 0.7, r0 = o.r0 || 0.035, r1 = o.r1 || 0.012, m = o.mat || mat(h, { r: 0.8 });
    const g = new THREE.Group(); peca(ch, 'Hips', g, [0, -0.05, -0.12]);
    const pos = new Float32Array((n + 1) * (rad + 1) * 3), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const tubo = malha(geo, m); tubo.frustumCulled = false; g.add(tubo);
    const pts = [], tg = [], nr = [], bn = []; for (let i = 0; i <= n; i++) { pts.push(V3()); tg.push(V3()); nr.push(V3()); bn.push(V3()); }
    const ponta = o.ponta || null; if (ponta) g.add(ponta);
    const esp = []; if (o.espinhos) for (let i = 2; i < n; i += 2) { const c = malha(new THREE.ConeGeometry(1, 2.2, 5), o.espinhos); g.add(c); esp.push([c, i]); }
    const X = V3(1, 0, 0), Y = V3(0, 1, 0), Zm = V3(0, 0, -1), raio = q => r0 + (r1 - r0) * q;
    ch.anim.push(() => { const t = T();
      for (let i = 0; i <= n; i++) { const q = i / n; pts[i].set(Math.sin(t * 0.12 + q * 3) * 0.12 * q, ((o.sobe ?? 0.25) * q * q - (o.cai || 0) * q) * len + Math.sin(t * 0.1 + q * 2) * 0.05 * q - 0.05 * q, -q * len); }
      for (let i = 0; i <= n; i++) { tg[i].subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize(); nr[i].crossVectors(tg[i], X).normalize(); bn[i].crossVectors(tg[i], nr[i]); }
      let k = 0; for (let i = 0; i <= n; i++) { const r = raio(i / n); for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2, c = Math.cos(a) * r, sn = Math.sin(a) * r;
        pos[k++] = pts[i].x + nr[i].x * c + bn[i].x * sn; pos[k++] = pts[i].y + nr[i].y * c + bn[i].y * sn; pos[k++] = pts[i].z + nr[i].z * c + bn[i].z * sn; } }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      for (const [c, i] of esp) { const r = raio(i / n); c.scale.setScalar(r * 0.45); c.position.copy(pts[i]).addScaledVector(nr[i], -r * 1.3); c.quaternion.setFromUnitVectors(Y, V3().copy(nr[i]).negate()); }
      if (ponta) { ponta.position.copy(pts[n]); ponta.quaternion.setFromUnitVectors(Zm, tg[n]); }
    });
    return g;
  }
  const ouro = () => mat('#ffd23f', { r: 0.3, m: 0.8 });

  // =================== OS LUTADORES ===================
  // TORA: caratê (kimono azul com gola em V, calça branca, faixa amarela), cabelo espetado e bandana
  VIS.tora = { base: 'homem', montar(ch, C) {
    homem(ch);
    pintarCabeca(ch, C, { estilo: 'franja' });
    const roupa = rgb(C.roupa), pele = rgb(C.pele), faixa = rgb(C.faixa), branco = rgb(C.roupa2);
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y); if (b.braco) return b.t > 1.05 ? mul(pele, 0.92) : pano(roupa, i);
      const v = 0.075 - (1.52 - y) * 0.32; if (z > 0.02 && y > 1.27 && Math.abs(x) < v) return mul(pele, 0.95);
      if (z > 0.02 && y > 1.25 && Math.abs(Math.abs(x) - v) < 0.012) return [235, 235, 240];
      if (y < 1.03) return pano(faixa, i); return pano(roupa, i); });
    calca(ch, (x, y, z, o, i) => y > 1.0 ? pano(faixa, i) : pano(branco, i, 0.05));
    sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.55 });
    espetos(ch, C.cabelo);
    faixaCabeca(ch, C.luva);
    fitas(ch, 'Hips', C.faixa, [0, 0.0, -0.11], 2, 0.3, 0.045);
  } };

  // BRUTO: luta livre — peito de fora, máscara verde, calça e botas
  VIS.bruto = { base: 'homem', montar(ch, C) {
    homem(ch);
    const masc = rgb(C.cabelo), borda = rgb(C.faixa), pele = rgb(C.pele), roupa2 = rgb(C.roupa2);
    pintarCabeca(ch, C, { semCabelo: true, rosto: (x, y, z, c, i) => {
      const olho = Math.min(Math.hypot(x - 0.033, (y - 1.726) * 1.3), Math.hypot(x + 0.033, (y - 1.726) * 1.3));
      const boca = z > 0.05 && Math.abs(y - 1.66) < 0.022 && Math.abs(x) < 0.04;
      if (y < 1.56) return null;
      if (z > 0.02 && olho < 0.024) return null; if (z > 0.02 && olho < 0.034) return pano(borda, i);
      if (boca) return null; if (z > 0.02 && Math.abs(Math.hypot(x, (y - 1.66) * 1.4) - 0.05) < 0.006 && y < 1.68) return pano(borda, i);
      if (Math.abs(x) < 0.008 && y > 1.75) return pano(borda, i);
      return pano(masc, i, 0.1); } });
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y);
      if (b.braco || y > 1.47 - (z > 0 ? Math.max(0, 0.06 - Math.abs(x)) * 2.2 : 0)) return mul(pele, 0.95);
      return pano(roupa2, i, 0.06); }, '#c88a5e');
    calca(ch, (x, y, z, o, i) => y > 1.0 ? pano(borda, i) : pano(roupa2, i, 0.06));
    sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.5 });
  } };

  // ÔMEGA: super-herói — roupa colante, emblema no peito, cabelo branco, cachecol vermelho
  VIS.omega = { base: 'homem', montar(ch, C) {
    homem(ch);
    pintarCabeca(ch, C, { estilo: 'franja' });
    const roupa = rgb(C.roupa), roupa2 = rgb(C.roupa2), am = rgb(C.faixa);
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y);
      if (b.braco) return b.t > 1.7 ? pano(am, i) : pano(roupa, i, 0.04);
      const e = Math.hypot(x, (y - 1.36) * 1.1);
      if (z > 0.02 && e < 0.045) return e < 0.024 ? [225, 50, 50] : pano(am, i, 0.03);
      if (y < 1.03) return pano(am, i); return pano(roupa, i, 0.04); });
    calca(ch, (x, y, z, o, i) => y > 1.0 ? pano(am, i) : pano(roupa2, i, 0.04));
    sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.5 });
    const top = malha(new THREE.SphereGeometry(0.104, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), mat(C.cabelo, { r: 0.6 })); top.scale.set(1, 0.9, 1.06);
    peca(ch, 'Head', grupo(em(top, 0, 0.0, -0.01)), [0, 0.085, 0]);
    fitas(ch, 'Spine2', '#e0302a', [0, 0.12, -0.1], 2, 0.5, 0.07);
  } };

  // DR. PIRADO: jaleco branco comprido, cabelo verde maluco, óculos de proteção e o Raio-Tudo
  VIS.cientista = { base: 'homem', montar(ch, C) {
    semEnfeites(ch);
    pintarCabeca(ch, C, { estilo: 'careca-lados' });
    const jal = rgb(C.roupa), roupa2 = rgb(C.roupa2);
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y);
      if (!b.braco && z > 0.03 && Math.abs(x) < 0.045 && y > 1.05 && y < 1.5) return Math.abs(x) < 0.012 && y < 1.45 ? [255, 138, 42] : [150, 190, 220];
      const l = (o[0] + o[1] + o[2]) / 3; return mul(jal, 0.86 + 0.12 * Math.min(1.2, l / 90)); }, C.roupa);
    calca(ch, (x, y, z, o, i) => pano(roupa2, i, 0.05)); sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.5 });
    // cabelo verde espetado para os lados
    const mc = mat(C.cabelo, { r: 0.8 }), g = new THREE.Group();
    for (let i = 0; i < 22; i++) { const a = Math.random() * Math.PI * 2, el = Math.random() * 0.8 - 0.1;
      const dir = V3(Math.cos(a) * Math.cos(el), Math.sin(el) * 0.8 + 0.15, Math.sin(a) * Math.cos(el) - 0.3).normalize(); if (dir.z > 0.4 && dir.y < 0.5) continue;
      const l = 0.07 + Math.random() * 0.06, c = malha(new THREE.ConeGeometry(0.028, l, 6), mc); c.position.copy(dir).multiplyScalar(0.09).addScaledVector(dir, l / 2); c.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); g.add(c); }
    peca(ch, 'Head', g, [0, 0.06, -0.01]);
    // óculos de proteção na testa
    const oc = new THREE.Group(), vid = mat('#9af0ff', { r: 0.1, m: 0.3, e: '#3aff9a', ei: 0.4 }), aro = mat('#5a4a3a', { r: 0.6 });
    for (const s of [-1, 1]) { const lente = malha(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 16).rotateX(Math.PI / 2), aro); lente.position.set(s * 0.034, 0, 0); oc.add(lente);
      const v = malha(new THREE.CircleGeometry(0.02, 16), vid); v.position.set(s * 0.034, 0, 0.011); oc.add(v); }
    const tira = malha(new THREE.TorusGeometry(0.103, 0.007, 6, 28), aro); tira.rotation.x = Math.PI / 2; tira.position.set(0, -0.005, -0.1); oc.add(tira);
    peca(ch, 'Head', oc, [0, 0.13, 0.1], [-0.25, 0, 0]);
    // Raio-Tudo na mão da frente
    const arma = new THREE.Group(), cinza = mat('#7a8090', { r: 0.35, m: 0.6 });
    arma.add(em(malha(new THREE.CylinderGeometry(0.03, 0.036, 0.24, 12), cinza), 0, 0.1, 0));
    arma.add(em(malha(new THREE.SphereGeometry(0.032, 12, 8), mat('#3aff9a', { e: '#3aff9a', ei: 1.4 })), 0, 0.23, 0));
    arma.add(em(malha(new THREE.TorusGeometry(0.038, 0.009, 6, 16), mat('#c0c8d8', { r: 0.3, m: 0.7 })), 0, 0.16, 0, Math.PI / 2));
    arma.add(em(malha(new THREE.BoxGeometry(0.04, 0.05, 0.05), mat('#3a6a5a', { r: 0.5 })), 0, 0.0, -0.05));
    pecaMao(ch, 'Right', arma);
    ch.anim.push(() => { arma.children[1].material.emissiveIntensity = 1 + Math.sin(T() * 0.3) * 0.5; });
  } };

  // PADRE LUZ: batina preta comprida, gola branca, estola roxa, cruz dourada, espada-Bíblia e Escudo da Fé
  VIS.padre = { base: 'homem', montar(ch, C) {
    semEnfeites(ch);
    pintarCabeca(ch, C, { estilo: 'careca-lados' });
    const preto = rgb(C.roupa), roxo = [122, 58, 160];
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y);
      if (!b.braco && z > 0.02 && y > 1.48 && Math.abs(x) < 0.03) return [245, 245, 245];
      if (!b.braco && z > 0.02 && Math.abs(Math.abs(x) - 0.06) < 0.014 && y < 1.5) return pano(roxo, i);
      const cx = Math.abs(x), cr = z > 0.02 && ((cx < 0.007 && y > 1.27 && y < 1.39) || (Math.abs(y - 1.355) < 0.007 && cx < 0.028));
      if (cr) return [255, 210, 63];
      return pano(preto, i, 0.12); }, C.roupa);
    calca(ch, (x, y, z, o, i) => pano(preto, i, 0.1)); sapato(ch, C.sapato); maos(ch, C.pele, { pele: true });
    // saia da batina até o joelho
    const saia = malha(new THREE.CylinderGeometry(0.17, 0.27, 0.5, 20, 1, true), mat(C.roupa, { r: 0.85, lado: THREE.DoubleSide }));
    peca(ch, 'Hips', saia, [0, -0.25, 0]);
    ch.anim.push((c, P2) => { const p = P2.pose; saia.rotation.z = 0; saia.scale.set(1 + Math.abs(p.fl1 - p.bl1) / 300, 1, 1); });
    // espada-Bíblia na mão da frente
    const e = new THREE.Group();
    e.add(em(malha(new THREE.BoxGeometry(0.11, 0.15, 0.045), mat('#5a2a1a', { r: 0.7 })), 0, 0.03, 0.03));
    e.add(em(malha(new THREE.BoxGeometry(0.1, 0.14, 0.035), mat('#f4ead0', { r: 0.8 })), 0.006, 0.03, 0.03));
    e.add(em(malha(new THREE.BoxGeometry(0.012, 0.06, 0.047), ouro()), 0, 0.04, 0.03)); e.add(em(malha(new THREE.BoxGeometry(0.04, 0.012, 0.047), ouro()), 0, 0.055, 0.03));
    const lam = malha(new THREE.BoxGeometry(0.05, 0.44, 0.012), mat('#fff6c0', { e: '#ffe98a', ei: 1.6, alfa: 0.85 })); lam.position.set(0, 0.36, 0.03); e.add(lam);
    e.children.forEach(o => { o.position.y -= 0.03; }); pecaMao(ch, 'Right', e);
    ch.anim.push(() => { lam.material.emissiveIntensity = 1.4 + Math.sin(T() * 0.25) * 0.4; });
    // Escudo da Fé no braço de trás
    const es = new THREE.Group(), esc = malha(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 28).rotateX(Math.PI / 2), mat('#c8ccd8', { r: 0.3, m: 0.8 }));
    es.add(esc); es.add(em(malha(new THREE.TorusGeometry(0.165, 0.012, 6, 28), ouro()), 0, 0, 0.014));
    es.add(em(malha(new THREE.BoxGeometry(0.03, 0.2, 0.01), ouro()), 0, 0, 0.018)); es.add(em(malha(new THREE.BoxGeometry(0.13, 0.03, 0.01), ouro()), 0, 0.04, 0.018));
    peca(ch, 'LeftForeArm', es, [0.12, -0.1, 0.06], [0, 0.4, 0]);
  } };

  // ---------- corpo da mulher (pose T): cabeça acima de 1.36, mãos além de 0.56 ----------
  const CABM = V3(0, 1.47, -0.01);
  function semCoques(ch, raio = 0.125) { // encolhe os coques do cabelo para dentro da cabeça
    const m = ch.malhas.Ch03 || Object.values(ch.malhas).find(o => o.isSkinnedMesh); const g = m.geometry.clone(), P = g.attributes.position, v = V3(), M = new THREE.Matrix4(), Mi = new THREE.Matrix4();
    ch.mod.updateMatrixWorld(true); m.geometry = g;
    for (let i = 0; i < P.count; i++) { matrizVert(m, i, M); v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.y < 1.36) continue; const d = v.distanceTo(CABM);
      if (d > raio) { v.sub(CABM).multiplyScalar((raio + (d - raio) * 0.12) / d).add(CABM); v.applyMatrix4(Mi.copy(M).invert()); P.setXYZ(i, v.x, v.y, v.z); } }
    P.needsUpdate = true; g.computeVertexNormals();
  }
  function pintarMulher(ch, C, fn) {
    const m = ch.malhas.Ch03 || Object.values(ch.malhas).find(o => o.isSkinnedMesh); ch.malhas.Ch03 = m;
    const cab = rgb(C.cabelo), pele = rgb(C.pele);
    return pintar(ch, 'Ch03', 1024, (x, y, z, o, i) => {
      const ax = Math.abs(x);
      if (y > 1.36 && ax < 0.17) { // cabeça: rosto original com a pele nova; cabelo escuro ganha a cor nova
        const l = (o[0] + o[1] + o[2]) / 3, sat = Math.max(...o) - Math.min(...o);
        if (l < 70 && sat < 40) return pano(mix(cab, [0, 0, 0], 0.15 + 0.4 * (1 - l / 70)), i, 0.2);
        if (o[0] > 150 && o[1] < 120 && o[2] < 90) return fn(x, y, z, o, i, 'oculos');
        return [o[0] * pele[0] / 120, o[1] * pele[1] / 78, o[2] * pele[2] / 58];
      }
      return fn(x, y, z, o, i, ax > 0.56 ? 'mao' : y < 0.1 ? 'pe' : ax > 0.13 && y > 1.16 ? 'braco' : 'corpo');
    });
  }
  // rabo de cavalo / cabelo comprido atrás da cabeça
  function cabeloLongo(ch, h, o = {}) {
    const m = mat(h, { r: 0.7, lado: THREE.DoubleSide }), g = new THREE.Group();
    const n = o.n || 7;
    for (let k = 0; k < n; k++) { const len = (o.len || 0.4) * (0.85 + 0.3 * Math.random());
      const r0 = o.r || 0.035, geo = new THREE.CylinderGeometry(r0, r0 * 0.2, len, 10, 8); geo.translate(0, -len / 2, 0);
      const P = geo.attributes.position; for (let q = 0; q < P.count; q++) { const t = -P.getY(q) / len, bojo = 1 + Math.sin(t * Math.PI) * 0.5; P.setX(q, P.getX(q) * 1.6 * bojo); P.setZ(q, P.getZ(q) * 0.7 * bojo - t * t * 0.06); }
      geo.computeVertexNormals(); const mecha = malha(geo, m);
      const a = n > 1 ? (k / (n - 1) - 0.5) * (o.abre || 1.4) : 0; mecha.position.set(Math.sin(a) * 0.07, 0, -0.02 + -Math.cos(a) * 0.03); mecha.rotation.set(0.35, 0, a * 0.5); g.add(mecha); }
    peca(ch, ch.ossos.Head ? 'Head' : 'Neck', g, o.off || [0, 0.08, -0.08]);
    ch.anim.push(() => { const t = T(); g.children.forEach((c, k) => { c.rotation.x = (o.caida ?? 0.35) + Math.sin(t * 0.12 + k) * 0.06 + (L3D.f && L3D.f.estado === 'pulo' ? 0.4 : 0); }); });
    return g;
  }

  // LUNA: ninja — roupa roxa, faixa rosa, cabelo branco com rabo de cavalo
  VIS.luna = { base: 'mulher', montar(ch, C) {
    semCoques(ch);
    const roupa = rgb(C.roupa), roupa2 = rgb(C.roupa2), faixa = rgb(C.faixa), luva = rgb(C.luva), pe = rgb(C.sapato);
    pintarMulher(ch, C, (x, y, z, o, i, parte) => {
      if (parte === 'oculos') return pano(roupa2, i);
      if (parte === 'mao') return pano(luva, i, 0.04); if (parte === 'pe' || y < 0.14) return pano(pe, i);
      if (parte === 'braco') return Math.abs(x) > 0.5 ? pano(luva, i, 0.04) : pano(roupa, i);
      if (y > 0.93 && y < 0.99) return pano(faixa, i);
      if (y > 1.0 && z > 0 && Math.abs((y - 1.0) * 0.55 - (x + 0.12) * 0.9) < 0.025) return pano(faixa, i);
      return pano(y > 0.95 ? roupa : roupa2, i); });
    const rabo2 = cabeloLongo(ch, C.cabelo, { n: 1, r: 0.05, len: 0.45, off: [0, 0.1, -0.1], caida: 0.25 });
    const prende = malha(new THREE.TorusGeometry(0.03, 0.012, 6, 12), mat(C.faixa)); peca(ch, 'Head', prende, [0, 0.1, -0.1], [0.4, 0, 0]); void rabo2;
  } };

  // TROVOA: vilã dos ventos — roupa escura, cabelo vermelho comprido, coroa e espiral de vento no peito
  VIS.trovoa = { base: 'mulher', montar(ch, C) {
    semCoques(ch);
    const roupa = rgb(C.roupa), roupa2 = rgb(C.roupa2), faixa = rgb(C.faixa), luva = rgb(C.luva), pe = rgb(C.sapato);
    pintarMulher(ch, C, (x, y, z, o, i, parte) => {
      if (parte === 'oculos') return [40, 30, 60];
      if (parte === 'mao') return pano(luva, i, 0.04); if (parte === 'pe' || y < 0.14) return pano(pe, i);
      if (parte === 'braco') return Math.abs(x) > 0.48 ? pano(luva, i, 0.04) : pano(roupa, i);
      const r = Math.hypot(x, y - 1.2), a = Math.atan2(y - 1.2, x);
      if (z > 0 && r < 0.075 && Math.abs(((r * 90 - a * 1.6) % 6.283 + 6.283) % 6.283 - 3.14) < 0.7) return pano(faixa, i);
      if (y > 0.93 && y < 0.98) return pano(faixa, i);
      return pano(y > 0.95 ? roupa : roupa2, i); });
    cabeloLongo(ch, C.cabelo, { n: 5, r: 0.045, len: 0.5, abre: 1.5, off: [0, 0.06, -0.06], caida: 0.2 });
    const topo2 = malha(new THREE.SphereGeometry(0.118, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), mat(C.cabelo, { r: 0.7 })); peca(ch, 'Head', topo2, [0, 0.07, -0.02]);
    // coroa
    const coroa = new THREE.Group(), cm = mat(C.faixa, { r: 0.25, m: 0.6, e: C.faixa, ei: 0.35 });
    coroa.add(em(malha(new THREE.CylinderGeometry(0.105, 0.11, 0.03, 24, 1, true), cm), 0, 0, 0));
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; coroa.add(em(malha(new THREE.ConeGeometry(0.016, k % 2 ? 0.05 : 0.08, 6), cm), Math.sin(a) * 0.105, 0.04, Math.cos(a) * 0.105)); }
    peca(ch, 'Head', coroa, [0, 0.13, 0]);
  } };

  // ZAP: robô ninja — corpo de metal, juntas que brilham, visor azul
  VIS.zap = { base: 'robo', montar(ch, C) {
    const sup = ch.malhas.Beta_Surface || Object.values(ch.malhas)[1], jun = ch.malhas.Beta_Joints || Object.values(ch.malhas)[0];
    if (sup) { sup.material = mat(C.roupa, { r: 0.3, m: 0.75 }); sup.material.skinning = true; }
    if (jun) { jun.material = mat(C.roupa2, { r: 0.4, m: 0.6, e: C.faixa, ei: 0.35 }); jun.material.skinning = true; }
    const vis = malha(new THREE.SphereGeometry(0.1, 20, 8, -0.9, 1.8, Math.PI * 0.4, Math.PI * 0.16), mat('#0b2230', { r: 0.1, m: 0.5, e: C.faixa, ei: 1.3 }));
    peca(ch, 'Head', vis, [0, 0.09, 0.012]);
    const nucleo = malha(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20).rotateX(Math.PI / 2), mat('#0b2230', { e: C.faixa, ei: 1.6 }));
    peca(ch, 'Spine2', nucleo, [0, 0.04, 0.12]);
    ch.anim.push(() => { const k = 1.2 + Math.sin(T() * 0.2) * 0.5; nucleo.material.emissiveIntensity = k; vis.material.emissiveIntensity = k + 0.2; });
  } };

  // GARRA: pele roxa, cabelo roxo escuro espetado, roupa roxa com listras e a garra brilhante
  VIS.garra = { base: 'homem', montar(ch, C) {
    homem(ch);
    pintarCabeca(ch, C, { estilo: 'longo' });
    const roupa = rgb(C.roupa), roupa2 = rgb(C.roupa2), faixa = rgb(C.faixa);
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y); if (b.braco) return pano(roupa, i);
      for (let k = -1; k <= 1; k++) if (z > 0 && Math.abs(x - k * 0.035 - (y - 1.3) * 0.25) < 0.008 && y > 1.12 && y < 1.45) return pano(faixa, i);
      return y < 1.03 ? pano(faixa, i) : pano(roupa, i); }, '#6d2bd0');
    calca(ch, (x, y, z, o, i) => pano(roupa2, i, 0.06), '#4a1a96'); sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.45 });
    espetos(ch, C.cabelo, { alto: true, len: 0.13, r: 0.03, n: 14 });
    const gm = mat('#e6c4ff', { r: 0.2, m: 0.3, e: C.fx, ei: 1.4 }), garra = new THREE.Group();
    for (let k = -1; k <= 1; k++) { const l = malha(new THREE.ConeGeometry(0.012, 0.2, 5), gm); l.position.set(k * 0.025, 0.12, 0.02); l.rotation.set(0.15, 0, -k * 0.08); garra.add(l); }
    pecaMao(ch, 'Right', garra);
    ch.anim.push(() => { gm.emissiveIntensity = 1.1 + Math.sin(T() * 0.3) * 0.5; });
  } };

  // MIAU: gato lutador — pintura de gato no rosto, orelhas, rabo, kimono verde e patinhas
  // pelo de gato: laranja com listras (feito uma vez por cor)
  const PELO = {};
  function texPelo(h, lis, cabeca) { const k = h + lis + !!cabeca; if (PELO[k]) return PELO[k];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'), c = rgb(h);
    g.fillStyle = h; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 900; i++) { const x = Math.random() * 256, y = Math.random() * 128, l = 0.85 + Math.random() * 0.3; g.fillStyle = `rgb(${mul(c, l).map(Math.round)})`; g.fillRect(x, y, 1, 3); }
    g.fillStyle = lis;
    if (cabeca) { // listras da testa (na frente, u = 0,25) e dos lados
      for (const [x, w, h2] of [[64, 6, 30], [54, 5, 22], [74, 5, 22]]) { g.beginPath(); g.ellipse(x, 6, w / 2, h2, 0, 0, 7); g.fill(); }
      for (const x of [4, 128, 252]) for (const y of [34, 50]) { g.beginPath(); g.ellipse(x, y, 10, 3, 0, 0, 7); g.fill(); }
    } else for (let y = 6; y < 128; y += 18) { g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x * 0.05) * 4); for (let x = 256; x >= 0; x -= 8) g.lineTo(x, y + 5 + Math.sin(x * 0.05 + 1) * 3); g.fill(); }
    const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return (PELO[k] = tx); }

  // MIAU: um gato de verdade lutando kung-fu — cabeça de gato com focinho, nariz rosa, bigodes, olhos de gato e orelhas; pelo listrado e patas
  VIS.miau = { base: 'homem', montar(ch, C) {
    homem(ch);
    for (const n of ['Wolf3D_Head', 'Wolf3D_Teeth', 'Wolf3D_Beard', 'EyeLeft', 'EyeRight']) if (ch.malhas[n]) ch.malhas[n].visible = false;
    const pelo = rgb(C.pele), listra = rgb(C.cabelo), creme = rgb(C.luva), roupa = rgb(C.roupa), roupa2 = rgb(C.roupa2), faixa = rgb(C.faixa);
    const peloP = (x, y, i) => (Math.sin(y * 70 + Math.sin(x * 30) * 2) > 0.55 ? listra : mul(pelo, 0.94 + 0.12 * ruido(i)));
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y); if (b.braco) return b.t > 0.9 ? peloP(x, y, i) : pano(roupa, i);
      if (z > 0.02 && y > 1.36 && Math.abs(x) < 0.06 - (1.52 - y) * 0.2) return pano(creme, i, 0.1); // peito claro na gola
      return y < 1.03 ? pano(faixa, i) : pano(roupa, i); }, C.roupa);
    calca(ch, (x, y, z, o, i) => y < 0.3 ? peloP(x, y, i) : pano(roupa2, i, 0.06), C.roupa2); sapato(ch, C.luva); maos(ch, C.luva, { r: 0.9 });
    const pm = new THREE.MeshStandardMaterial({ map: texPelo(C.pele, C.cabelo, true), roughness: 0.9 }), pc = mat(C.pele, { r: 0.9 }), cr = mat(C.luva, { r: 0.9 }), rosa = mat('#ff8fa8', { r: 0.6 });
    const esf = (r, sx, sy, sz, m, x, y, z) => { const o = em(malha(new THREE.SphereGeometry(r, 20, 14), m), x, y, z); o.scale.set(sx, sy, sz); return o; };
    const cab = new THREE.Group();
    cab.add(esf(0.105, 1.08, 0.95, 1.0, pm, 0, 0.08, 0));                      // cabeça redonda
    for (const sx of [-1, 1]) cab.add(esf(0.05, 1.1, 0.8, 0.9, pc, sx * 0.05, 0.042, 0.055)); // bochechas fofas
    for (const sx of [-1, 1]) cab.add(esf(0.03, 1.0, 0.8, 0.9, cr, sx * 0.019, 0.038, 0.1));   // focinho branquinho
    cab.add(esf(0.022, 1, 0.8, 0.9, cr, 0, 0.018, 0.09));                         // queixo
    cab.add(esf(0.014, 1.35, 0.8, 0.8, rosa, 0, 0.058, 0.122));                   // nariz rosa
    for (const sx of [-1, 1]) {
      const olho = esf(0.027, 1, 1.1, 0.75, mat('#9be04a', { r: 0.15, e: '#4a8a10', ei: 0.3 }), sx * 0.043, 0.097, 0.084); cab.add(olho);
      const pu = esf(0.011, 0.45, 1.6, 0.5, mat('#0a0a0a', { r: 0.1 }), sx * 0.05, 0.097, 0.103); cab.add(pu);
      cab.add(esf(0.005, 1, 1, 1, mat('#ffffff', { e: '#ffffff', ei: 0.6 }), sx * 0.052, 0.106, 0.106));
      // orelhas
      const o = new THREE.Group(); o.add(malha(new THREE.ConeGeometry(0.048, 0.1, 4), pc)); o.add(em(malha(new THREE.ConeGeometry(0.03, 0.07, 4), rosa), 0, -0.01, 0.014));
      o.children[0].rotation.y = Math.PI / 4; o.children[1].rotation.y = Math.PI / 4; cab.add(em(o, sx * 0.065, 0.18, -0.005, -0.1, 0, -sx * 0.32));
      // bigodes
      for (let k = 0; k < 3; k++) { const b = malha(new THREE.CylinderGeometry(0.0016, 0.0008, 0.13, 4), mat('#ffffff', { r: 0.4 })); b.geometry.translate(0, 0.065, 0);
        cab.add(em(b, sx * 0.04, 0.043 - k * 0.009, 0.1, 0, 0, -sx * (1.38 + (k - 1) * 0.16))); }
    }
    peca(ch, 'Head', cab, [0, -0.01, 0], [0, 0, 0], 1.15);
    peca(ch, 'Neck', malha(new THREE.CylinderGeometry(0.058, 0.068, 0.15, 14), pc), [0, 0.06, 0.012]);
    // patinhas: almofadinhas rosa nas mãos
    for (const lado of ['Right', 'Left']) { const gp = new THREE.Group(); for (let k = -1; k <= 1; k++) gp.add(esf(0.01, 1, 0.7, 1, rosa, k * 0.02, 0.045, 0.035)); pecaMao(ch, lado, gp); }
    const rm = new THREE.MeshStandardMaterial({ map: texPelo(C.pele, C.cabelo, false), roughness: 0.9 }); rm.map.repeat.set(1, 3);
    rabo(ch, C.pele, { mat: rm, len: 0.7, r0: 0.04, r1: 0.026, sobe: 0.9, ponta: esf(0.028, 1, 1, 1, mat(C.cabelo, { r: 0.9 }), 0, 0, 0) });
    ch.anim.push(() => { const f = L3D.f, bravo = f && (f.estado === 'golpe' || f.estado === 'atingido'); cab.children.forEach(o => {}); void bravo; });
  } };

  // INVENCÍVEL: corpo do espaço (azul-escuro com estrelas), olhos dourados e auréola
  VIS.infinito = { base: 'homem', montar(ch, C) {
    homem(ch);
    const fundo = rgb(C.roupa), pele = rgb(C.pele), faixa = rgb(C.faixa), est = (i) => ruido(i) > 0.993 ? [255, 255, 255] : ruido(i + 7) > 0.995 ? [200, 160, 255] : null;
    pintarCabeca(ch, C, { semCabelo: true, rosto: (x, y, z, c, i) => est(i) || [c[0] * 0.5 + pele[0] * 0.5, c[1] * 0.5 + pele[1] * 0.5, c[2] * 0.5 + pele[2] * 0.6] });
    for (const n of ['EyeLeft', 'EyeRight']) if (ch.malhas[n]) { ch.malhas[n].material = mat('#ffd23f', { e: '#ffd23f', ei: 1.5 }); ch.malhas[n].material.skinning = true; }
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y); const e = est(i); if (e) return e;
      if (!b.braco && z > 0.02) { const d1 = Math.hypot((x - 0.022) / 1.4, y - 1.35), d2 = Math.hypot((x + 0.022) / 1.4, y - 1.35); if (Math.abs(d1 - 0.016) < 0.004 || Math.abs(d2 - 0.016) < 0.004) return faixa; }
      if (!b.braco && y < 1.03) return pano(faixa, i); return pano(fundo, i, 0.12); }, '#241a5c');
    calca(ch, (x, y, z, o, i) => est(i) || pano(rgb(C.roupa2), i, 0.1), '#140e36'); sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.4, e: C.luva, ei: 0.25 });
    const aur = malha(new THREE.TorusGeometry(0.1, 0.012, 8, 32), mat('#ffd23f', { r: 0.2, m: 0.5, e: '#ffd23f', ei: 1.4 })); aur.rotation.x = Math.PI / 2;
    const ga = grupo(aur); peca(ch, 'Head', ga, [0, 0.27, 0]);
    ch.anim.push(() => { aur.position.y = Math.sin(T() * 0.08) * 0.015; });
  } };

  // TIC-TAC: um despertador que ganhou vida — a cabeça é um relógio, casaca azul e chave de corda nas costas
  VIS.tictac = { base: 'homem', montar(ch, C) {
    for (const n of ['Wolf3D_Head', 'Wolf3D_Teeth', 'Wolf3D_Beard', 'EyeLeft', 'EyeRight']) if (ch.malhas[n]) ch.malhas[n].visible = false;
    const roupa = rgb(C.roupa), roupa2 = rgb(C.roupa2), faixa = rgb(C.faixa);
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y); if (!b.braco && z > 0.02 && Math.abs(x) < 0.04 && y > 1.1) return [240, 232, 210];
      if (!b.braco && z > 0.02 && Math.abs(Math.abs(x) - 0.06) < 0.008 && [1.15, 1.25, 1.35].some(yy => Math.abs(y - yy) < 0.008)) return faixa;
      const l = (o[0] + o[1] + o[2]) / 3; return mul(roupa, 0.8 + 0.25 * Math.min(1.3, l / 80)); });
    calca(ch, (x, y, z, o, i) => pano(roupa2, i, 0.06), '#6a3f1a'); sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.45, m: 0.3 });
    // o relógio
    const rel = new THREE.Group(), caixa = mat(C.cabelo, { r: 0.3, m: 0.7 });
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g2 = cv.getContext('2d');
    g2.fillStyle = '#f6ecd4'; g2.fillRect(0, 0, 256, 256); g2.fillStyle = '#3a2a1a'; g2.font = 'bold 30px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; g2.fillText(k, 128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); }
    g2.fillStyle = '#2a1a0a'; for (const sx of [-1, 1]) { g2.beginPath(); g2.ellipse(128 + sx * 34, 104, 9, 14, 0, 0, 7); g2.fill(); }
    g2.strokeStyle = '#2a1a0a'; g2.lineWidth = 6; g2.beginPath(); g2.arc(128, 150, 26, 0.2, Math.PI - 0.2); g2.stroke();
    const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding;
    rel.add(em(malha(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 32).rotateX(Math.PI / 2), caixa), 0, 0, 0));
    rel.add(em(malha(new THREE.CircleGeometry(0.13, 32), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })), 0, 0, 0.046));
    rel.add(em(malha(new THREE.TorusGeometry(0.135, 0.012, 8, 32), caixa), 0, 0, 0.047));
    const pont = (l, w) => { const m = malha(new THREE.BoxGeometry(w, l, 0.006), mat('#2a1a0a')); m.geometry.translate(0, l / 2, 0); m.position.set(0, 0, 0.052); rel.add(m); return m; };
    const pm = pont(0.1, 0.01), ph = pont(0.065, 0.014);
    for (const sx of [-1, 1]) { rel.add(em(malha(new THREE.SphereGeometry(0.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), caixa), sx * 0.09, 0.14, 0, 0, 0, -sx * 0.4)); }
    rel.add(em(malha(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), caixa), 0, 0.17, 0)); rel.add(em(malha(new THREE.SphereGeometry(0.018, 8, 6), caixa), 0, 0.2, 0));
    peca(ch, 'Head', rel, [0, 0.09, 0.0]);
    // chave de corda nas costas
    const chv = new THREE.Group(); chv.add(em(malha(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8).rotateX(Math.PI / 2), caixa), 0, 0, 0.05));
    for (const sy of [-1, 1]) chv.add(em(malha(new THREE.TorusGeometry(0.035, 0.012, 6, 14), caixa), 0, sy * 0.04, 0.0));
    peca(ch, 'Spine1', chv, [0, 0.02, -0.25]);
    ch.anim.push(() => { const t = T(); pm.rotation.z = -t * 0.05; ph.rotation.z = -t * 0.004; chv.rotation.z = t * 0.06; });
  } };

  // DRAKO: menino-dragão — escamas verdes, barriga dourada, chifres, asas e rabo
  // textura de escamas (feita uma vez por cor)
  const ESC = {};
  function texEscamas(h) { if (ESC[h]) return ESC[h];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), c = rgb(h);
    g.fillStyle = h; g.fillRect(0, 0, 128, 128); g.strokeStyle = `rgb(${mul(c, 0.62).map(Math.round)})`; g.lineWidth = 2.2;
    for (let y = 0; y < 9; y++) for (let x = -1; x < 9; x++) { const cx = x * 16 + (y % 2) * 8, cy = y * 16; g.beginPath(); g.arc(cx, cy, 9, 0.15, Math.PI - 0.15); g.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 3); return (ESC[h] = tx); }

  // DRAKO: dragão de verdade — cabeça de dragão com focinho, dentes e chifres, escamas, garras, espinhos nas costas, asas e rabo
  VIS.drako = { base: 'homem', montar(ch, C) {
    homem(ch);
    for (const n of ['Wolf3D_Head', 'Wolf3D_Teeth', 'Wolf3D_Beard', 'EyeLeft', 'EyeRight']) if (ch.malhas[n]) ch.malhas[n].visible = false;
    const pele = rgb(C.pele), esc = mul(pele, 0.62), barriga = rgb('#ffe08a');
    const escama = (x, y, z, i) => { const u = x * 70 + (Math.floor(y * 70) % 2) * 0.5, v = y * 70; const d = Math.hypot(u - Math.round(u), (v - Math.round(v)) * 1.3); return d > 0.42 ? esc : mul(pele, 0.92 + 0.12 * ruido(i)); };
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y);
      if (!b.braco && z > 0.02 && Math.abs(x) < 0.085 && y > 1.0 && y < 1.5) return Math.abs(((y * 30) % 1) - 0.5) < 0.07 ? mul(barriga, 0.78) : barriga;
      return escama(x, y, z, i); }, C.pele);
    calca(ch, (x, y, z, o, i) => y > 0.98 ? pano(rgb(C.faixa), i) : y > 0.66 ? pano(rgb(C.roupa2), i, 0.06) : escama(x, y, z, i), C.pele);
    sapato(ch, C.pele); maos(ch, C.luva, { r: 0.6 });
    const pm = new THREE.MeshStandardMaterial({ map: texEscamas(C.pele), roughness: 0.55 }), claro = mat('#c8f07a', { r: 0.6 }), osso = mat('#f6e8c6', { r: 0.45 });
    const crista = mat(C.asa || '#ffa040', { r: 0.6 }), esf = (r, sx, sy, sz, m, x, y, z) => { const o = em(malha(new THREE.SphereGeometry(r, 18, 12), m), x, y, z); o.scale.set(sx, sy, sz); return o; };
    // cabeça
    const cab = new THREE.Group();
    cab.add(esf(0.1, 0.95, 0.86, 1.05, pm, 0, 0.075, -0.01));                 // crânio
    cab.add(esf(0.075, 0.8, 0.6, 1.5, pm, 0, 0.06, 0.115));                   // focinho
    const qx = new THREE.Group(); qx.position.set(0, 0.03, 0.04); cab.add(qx);  // queixo (abre)
    qx.add(esf(0.066, 0.72, 0.3, 1.45, claro, 0, -0.008, 0.085));
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) cab.add(em(malha(new THREE.ConeGeometry(0.007, 0.024, 5), osso), sx * (0.038 - k * 0.003), 0.028, 0.12 + k * 0.03, Math.PI, 0, 0));
    for (const sx of [-1, 1]) {
      cab.add(esf(0.009, 1, 0.7, 1, mat('#1a2a10'), sx * 0.024, 0.088, 0.218));   // narinas
      const olho = esf(0.025, 1, 1, 1, mat('#ffd23f', { r: 0.2, e: '#ffb000', ei: 0.5 }), sx * 0.056, 0.105, 0.07); cab.add(olho);
      const pu = malha(new THREE.BoxGeometry(0.006, 0.032, 0.006), mat('#120a00')); pu.position.set(sx * (0.056 + 0.6 * 0.022), 0.105, 0.07 + 0.8 * 0.022); pu.rotation.y = sx * 0.64; cab.add(pu);
      cab.add(esf(0.032, 1, 0.38, 1.25, pm, sx * 0.055, 0.133, 0.075));          // sobrancelha
      const ch2 = malha(new THREE.ConeGeometry(0.028, 0.17, 10), osso); ch2.geometry.translate(0, 0.085, 0); cab.add(em(ch2, sx * 0.055, 0.15, -0.03, -0.65, 0, -sx * 0.35)); // chifres
      cab.add(em(malha(new THREE.ConeGeometry(0.018, 0.07, 6), crista), sx * 0.09, 0.08, -0.03, 0, 0, -sx * 1.5)); // orelhinhas
    }
    for (let k = 0; k < 4; k++) cab.add(em(malha(new THREE.ConeGeometry(0.02 - k * 0.003, 0.07 - k * 0.01, 6), crista), 0, 0.17 - k * 0.045, -0.065 - k * 0.03, -1.0 - k * 0.15, 0, 0));
    peca(ch, 'Head', cab, [0, -0.01, 0], [0, 0, 0], 1.2);
    peca(ch, 'Neck', malha(new THREE.CylinderGeometry(0.06, 0.072, 0.17, 14), pm), [0, 0.06, 0.012]);
    // espinhos nas costas, garras nas mãos e nos pés
    [['Neck', 0.04, -0.07, 0.05], ['Spine2', 0.12, -0.13, 0.07], ['Spine2', 0.0, -0.14, 0.08], ['Spine1', 0.02, -0.14, 0.075], ['Spine', 0.02, -0.13, 0.065]].forEach(([b, y, z, h]) => {
      peca(ch, b, em(malha(new THREE.ConeGeometry(h * 0.4, h, 6), crista), 0, 0, 0, -Math.PI / 2 + 0.5, 0, 0), [0, y, z]); });
    for (const lado of ['Right', 'Left']) { const gr = new THREE.Group(); for (let k = -1; k <= 1; k++) gr.add(em(malha(new THREE.ConeGeometry(0.01, 0.06, 6), osso), k * 0.022, 0.07, 0.025, 0.5, 0, 0)); pecaMao(ch, lado, gr); }
    for (const lado of ['Right', 'Left']) if (ch.ossos[lado + 'ToeBase']) { const gp = new THREE.Group(); for (let k = -1; k <= 1; k++) gp.add(em(malha(new THREE.ConeGeometry(0.014, 0.06, 6), osso), k * 0.032, -0.01, 0.07, Math.PI / 2, 0, 0)); peca(ch, lado + 'ToeBase', gp, [0, 0, 0]); }
    // asas grandes com dedos
    const asaM = mat(C.asa || '#ffa040', { r: 0.7, lado: THREE.DoubleSide }), asas = [];
    for (const sx of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.7, 0.34); sh.quadraticCurveTo(0.62, 0.05, 0.76, -0.2); sh.quadraticCurveTo(0.55, -0.1, 0.52, -0.4); sh.quadraticCurveTo(0.34, -0.2, 0.2, -0.4); sh.quadraticCurveTo(0.14, -0.16, 0, -0.12); sh.lineTo(0, 0);
      const asa = malha(new THREE.ShapeGeometry(sh, 8), asaM); asa.scale.x = sx;
      const piv = new THREE.Group(); piv.add(asa);
      for (const [x, y] of [[0.7, 0.34], [0.76, -0.2], [0.52, -0.4], [0.2, -0.4]]) { const l = Math.hypot(x, y), d = malha(new THREE.CylinderGeometry(0.012, 0.006, l, 6), pm); d.geometry.translate(0, l / 2, 0); d.rotation.z = -sx * Math.atan2(x, y); piv.add(d); }
      peca(ch, 'Spine2', piv, [sx * 0.06, 0.08, -0.13], [0, sx * 0.55, 0]); asas.push([piv, sx]);
    }
    rabo(ch, C.pele, { mat: pm, len: 0.95, r0: 0.075, r1: 0.014, sobe: 0.55, cai: 0.9, espinhos: crista, ponta: malha(new THREE.ConeGeometry(0.05, 0.11, 4).rotateX(-Math.PI / 2), crista) });
    ch.anim.push(() => { const f = L3D.f, voa = f && (f.estado === 'pulo' || f.y < -2), w = voa ? 0.35 : 0.06;
      asas.forEach(([p, sx]) => { p.rotation.y = sx * (0.55 + Math.sin(L3D.t * w) * (voa ? 0.6 : 0.12)); });
      const bravo = f && (f.estado === 'golpe' || f.estado === 'atingido' || f.estado === 'vitoria');
      qx.rotation.x = bravo ? 0.45 : 0.05 + Math.sin(L3D.t * 0.05) * 0.04; });
  } };

  // ORIGEM: o centro dos poderes — pele clara que brilha, cabelo dourado, roupa de estrelas e o relógio de luz nas costas
  VIS.origem = { base: 'homem', montar(ch, C) {
    homem(ch);
    pintarCabeca(ch, C, { estilo: 'franja' });
    const fundo = rgb(C.roupa), cores = [[255, 74, 74], [255, 180, 74], [255, 210, 63], [95, 208, 106], [74, 176, 255], [176, 107, 255]];
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y); if (ruido(i) > 0.992) return [255, 255, 255];
      if (!b.braco && z > 0.02) { const r = Math.hypot(x, y - 1.35); if (r < 0.018) return [255, 255, 255]; if (r < 0.045 && r > 0.03) return cores[Math.floor((Math.atan2(y - 1.35, x) + Math.PI) / (Math.PI * 2) * 6) % 6]; }
      if (!b.braco && y < 1.03) return pano(rgb(C.faixa), i); return pano(fundo, i, 0.1); }, '#140f38');
    calca(ch, (x, y, z, o, i) => ruido(i) > 0.993 ? [255, 255, 255] : pano(rgb(C.roupa2), i, 0.1), '#0b0822'); sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.4, e: '#ffffff', ei: 0.2 });
    ch.malhas.Wolf3D_Head.material.emissive = cor('#ffe9a0'); ch.malhas.Wolf3D_Head.material.emissiveIntensity = 0.12;
    espetos(ch, C.cabelo, { len: 0.11, n: 18 }).traverse(o => { if (o.isMesh) { o.material = mat(C.cabelo, { r: 0.3, m: 0.4, e: C.cabelo, ei: 0.5 }); } });
    const rel = new THREE.Group(), lm = mat('#ffd23f', { e: '#ffd23f', ei: 1.6, alfa: 0.8 });
    rel.add(malha(new THREE.TorusGeometry(0.5, 0.012, 6, 60), lm));
    rel.add(malha(new THREE.CircleGeometry(0.5, 40), mat('#ffd23f', { e: '#ffd23f', ei: 0.6, alfa: 0.15, lado: THREE.DoubleSide })));
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; rel.add(em(malha(new THREE.BoxGeometry(k % 3 ? 0.02 : 0.035, k % 3 ? 0.05 : 0.08, 0.01), lm), Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0, 0, 0, -a)); }
    const pp = (l) => { const m = malha(new THREE.BoxGeometry(0.018, l, 0.01), mat('#ffffff', { e: '#ffffff', ei: 1.5 })); m.geometry.translate(0, l / 2, 0); rel.add(m); return m; };
    const p1 = pp(0.36), p2 = pp(0.24);
    peca(ch, 'Spine2', rel, [0, 0.08, -0.3]);
    ch.anim.push(() => { p1.rotation.z = -L3D.t * 0.07; p2.rotation.z = -L3D.t * 0.006; });
  } };

  // SOMBRA: o campeão misterioso — armadura escura, capuz e olhos roxos que brilham
  VIS.sombra = { base: 'soldado', montar(ch, C) {
    const corpo = ch.malhas.vanguard_Mesh || Object.values(ch.malhas).find(o => o.isSkinnedMesh), visor = ch.malhas.vanguard_visor;
    const esc = rgb(C.roupa), fx = rgb(C.faixa);
    pintar(ch, corpo.name, 1024, (x, y, z, o, i) => { const l = (o[0] + o[1] + o[2]) / 3; return mix(mul(esc, 0.6 + l / 140), fx, l > 200 ? 0.4 : 0); });
    if (visor) { visor.material = mat('#2a0a40', { r: 0.1, m: 0.6, e: C.faixa, ei: 1.6 }); visor.material.skinning = true; }
    fitas(ch, 'Spine2', C.faixa, [0, 0.1, -0.14], 2, 0.5, 0.05, 1.4);
  } };

  // TRIO TATU: TICO (capuz ninja), TECO (chapéu de palha) e TUCO (boné e óculos) — armadura de tatu nas costas
  VIS.trio = { base: 'homem', montar(ch, C, def) {
    homem(ch);
    const irm = def.irmao || 0;
    pintarCabeca(ch, C, { estilo: 'curto' });
    const roupa = rgb(C.roupa), roupa2 = rgb(C.roupa2), faixa = rgb(C.faixa);
    topo(ch, (x, y, z, o, i) => { const b = noBraco(x, y); if (b.braco) return b.t > 1.05 ? mul(rgb(C.pele), 0.95) : pano(roupa, i);
      return y < 1.03 ? pano(faixa, i) : pano(roupa, i); }, '#8a6a4a');
    calca(ch, (x, y, z, o, i) => pano(roupa2, i, 0.06)); sapato(ch, C.sapato); maos(ch, C.luva, { r: 0.6 });
    // casco de tatu: faixas curvas da nuca até a cintura
    const cm = mat(C.casco || '#b08a60', { r: 0.55 }), cm2 = mat(C.casco2 || '#8a6a40', { r: 0.6 }), casco = new THREE.Group();
    for (let k = 0; k < 7; k++) { const fa = malha(new THREE.CylinderGeometry(0.2 - Math.abs(k - 3) * 0.01, 0.2 - Math.abs(k - 3) * 0.01, 0.075, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), k % 2 ? cm2 : cm);
      fa.material.side = THREE.DoubleSide; fa.position.set(0, 0.24 - k * 0.07, 0); fa.rotation.y = 0; casco.add(fa); }
    peca(ch, 'Spine1', casco, [0, 0.0, 0.0]);
    for (const sx of [-1, 1]) { const om = malha(new THREE.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), cm); om.scale.set(1, 0.6, 1); peca(ch, sx > 0 ? 'LeftArm' : 'RightArm', om, [0, 0.02, 0]); }
    const cab = mat(C.chapeu || '#2a2a3a', { r: 0.7 });
    if (irm === 0) { // capuz ninja com a faixa colorida
      const cp = malha(new THREE.SphereGeometry(0.118, 20, 14, Math.PI * 0.68, Math.PI * 1.64, 0, Math.PI * 0.62), mat(C.chapeu || '#2a2a3a', { r: 0.8, lado: THREE.DoubleSide })); peca(ch, 'Head', cp, [0, 0.06, -0.01]);
      faixaCabeca(ch, C.faixa);
    } else if (irm === 1) { // chapéu de palha
      const ch2 = new THREE.Group(); ch2.add(malha(new THREE.CylinderGeometry(0.22, 0.24, 0.012, 28), cab)); ch2.add(em(malha(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 20), cab), 0, 0.045, 0));
      ch2.add(em(malha(new THREE.CylinderGeometry(0.112, 0.112, 0.02, 20, 1, true), mat(C.faixa)), 0, 0.02, 0)); peca(ch, 'Head', ch2, [0, 0.15, 0.01], [-0.1, 0, 0]);
    } else { // boné e óculos
      const bn = new THREE.Group(); bn.add(malha(new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cab)); bn.add(em(malha(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 18, 1, false, -Math.PI / 2, Math.PI), cab), 0, 0, 0.06, 0, 0, 0));
      peca(ch, 'Head', bn, [0, 0.11, 0.01], [-0.05, 0, 0]);
      const oc = new THREE.Group(), am = mat('#1a1a1a', { r: 0.4 });
      for (const sx of [-1, 1]) { oc.add(em(malha(new THREE.TorusGeometry(0.019, 0.004, 6, 16), am), sx * 0.033, 0, 0)); oc.add(em(malha(new THREE.CircleGeometry(0.018, 16), mat('#9ad8ff', { r: 0.1, alfa: 0.4 })), sx * 0.033, 0, 0)); }
      oc.add(em(malha(new THREE.BoxGeometry(0.03, 0.004, 0.004), am), 0, 0, 0)); peca(ch, 'Head', oc, [0, 0.09, 0.105]);
    }
  } };

  // =================== LUTADORES REALISTAS ===================
  // Gente de verdade: roupas comuns de luta, cores da vida real, sem máscaras, bichos nem enfeites.
  // Os poderes continuam (são desenhados pelo jogo). O robô (ZAP) e o chefe de armadura ficam como estão.
  const PELE = { clara: '#e6bea4', media: '#c99674', morena: '#a8714e', escura: '#6e4632' };
  const CAB = { preto: '#17120e', castanho: '#3b2a1d', marrom: '#5a4030', loiro: '#a8854f', ruivo: '#6a2e1c', grisalho: '#8e8a84', branco: '#c9c5be' };
  const tecido = (c, i, o, k = 0.35) => { const l = (o[0] * 0.3 + o[1] * 0.59 + o[2] * 0.11) / 95; return mul(c, Math.max(0.55, Math.min(1.35, 1 + (l - 1) * k)) * (0.97 + 0.06 * ruido(i))); };
  // pessoa de verdade com o corpo do homem: cabeça, mãos, roupa de cima, calça e sapato
  function pessoa(ch, o) {
    if (o.cauda) semEnfeites(ch); else homem(ch);
    for (const n of ['EyeLeft', 'EyeRight', 'Wolf3D_Head', 'Wolf3D_Teeth']) if (ch.malhas[n]) ch.malhas[n].visible = true;
    pintarCabeca(ch, { pele: o.pele, cabelo: o.cabelo || '#000000' }, { estilo: o.estilo || 'curto', semCabelo: o.careca, barba: !!o.barba, barbaCor: o.barba });
    const pele = rgb(o.pele), top = rgb(o.top), cal = rgb(o.calca), det = o.detalhe ? rgb(o.detalhe) : null, faixa = o.faixa ? rgb(o.faixa) : null;
    topo(ch, (x, y, z, og, i) => { const b = noBraco(x, y);
      if (b.braco && o.manga && b.t > o.manga) return mul(pele, 0.93);
      if (b.braco && det && o.punho && b.t > o.punho) return tecido(det, i, og);
      if (o.gola && !b.braco && z > 0.02) { const v = 0.06 - (1.52 - y) * o.gola; if (y > 1.3 && Math.abs(x) < v) return mul(pele, 0.94); }
      if (faixa && !b.braco && y < 1.03 && y > 0.955) return tecido(faixa, i, og, 0.2);
      if (o.camisa && !b.braco && z > 0.03 && Math.abs(x) < o.camisa && y > 1.12) return tecido(rgb(o.camisaCor || '#d8d8d4'), i, og, 0.25);
      return tecido(top, i, og, o.dobras ?? 0.35); });
    calca(ch, (x, y, z, og, i) => faixa && y > 0.955 ? tecido(faixa, i, og, 0.2) : tecido(cal, i, og, 0.3));
    sapato(ch, o.sapato || '#2a2826'); maos(ch, o.pele, { pele: true });
  }
  const real = (base, o, extra) => ({ base, montar(ch, C, def) { pessoa(ch, typeof o === 'function' ? o(def) : o); if (extra) extra(ch, C, def); } });
  // óculos de verdade (armação fina)
  function oculos(ch, h = '#1a1a1a') { const oc = new THREE.Group(), am = mat(h, { r: 0.35, m: 0.3 });
    for (const sx of [-1, 1]) { oc.add(em(malha(new THREE.TorusGeometry(0.018, 0.0028, 6, 18), am), sx * 0.033, 0, 0)); oc.add(em(malha(new THREE.CircleGeometry(0.017, 16), mat('#cfe4ee', { r: 0.05, alfa: 0.18 })), sx * 0.033, 0, 0)); }
    oc.add(em(malha(new THREE.BoxGeometry(0.03, 0.003, 0.003), am), 0, 0.003, 0)); peca(ch, 'Head', oc, [0, 0.09, 0.105]); }

  VIS.tora = real('homem', { pele: PELE.media, cabelo: CAB.preto, estilo: 'curto', top: '#e8e5de', calca: '#e8e5de', faixa: '#141414', manga: 1.55, gola: 0.3, sapato: '#232323', dobras: 0.55 });
  VIS.bruto = real('homem', { pele: PELE.morena, cabelo: CAB.preto, estilo: 'careca-lados', barba: CAB.preto, top: '#1d2a22', calca: '#151515', sapato: '#141414' });
  VIS.omega = real('homem', { pele: PELE.clara, cabelo: CAB.loiro, estilo: 'franja', top: '#26324a', calca: '#2c3444', camisa: 0.05, camisaCor: '#9aa0a8', sapato: '#d6d6d2', dobras: 0.5 });
  VIS.cientista = real('homem', { cauda: true, pele: PELE.clara, cabelo: CAB.branco, estilo: 'longo', barba: CAB.grisalho, top: '#ecebe6', calca: '#4c4f55', camisa: 0.045, camisaCor: '#8fa6c0', sapato: '#4a3326', dobras: 0.5 }, ch => oculos(ch));
  VIS.garra = real('homem', { pele: PELE.clara, cabelo: CAB.castanho, estilo: 'longo', barba: CAB.castanho, top: '#1c1a1c', calca: '#2b3240', camisa: 0.05, camisaCor: '#3a3040', sapato: '#1a1512', dobras: 0.6 });
  VIS.miau = real('homem', { pele: PELE.clara, cabelo: CAB.marrom, estilo: 'franja', top: '#2b2b2e', calca: '#1b1b1d', detalhe: '#d9d6cf', punho: 1.85, gola: 0.12, sapato: '#1a1a1a' });
  VIS.infinito = real('homem', { pele: PELE.media, cabelo: CAB.castanho, estilo: 'curto', top: '#e9e9e6', calca: '#3a4a66', manga: 0.55, sapato: '#e2e2de', dobras: 0.5 });
  VIS.tictac = real('homem', { cauda: true, pele: PELE.clara, cabelo: CAB.grisalho, estilo: 'careca-lados', barba: CAB.grisalho, top: '#4a4036', calca: '#3a3633', camisa: 0.045, camisaCor: '#e4e0d6', sapato: '#3a2416', dobras: 0.7 }, ch => oculos(ch, '#6a5030'));
  VIS.drako = real('homem', { pele: PELE.media, cabelo: CAB.preto, estilo: 'franja', top: '#5a1c18', calca: '#1a1a1a', detalhe: '#2a0e0c', punho: 1.85, gola: 0.18, sapato: '#1a1a1a' });
  VIS.origem = real('homem', { pele: PELE.morena, careca: true, barba: CAB.grisalho, top: '#cdbf9f', calca: '#b2a586', faixa: '#7a6448', manga: 1.6, gola: 0.2, sapato: '#5a4330', dobras: 0.45 });
  VIS.trio = real('homem', def => { const i = def.irmao || 0; return { pele: [PELE.media, PELE.clara, PELE.morena][i], cabelo: [CAB.preto, CAB.castanho, CAB.preto][i], estilo: ['curto', 'franja', 'careca-lados'][i],
    top: '#2a2d38', calca: '#2a2d38', faixa: ['#7a2420', '#2a4a8a', '#8a2a24'][i], manga: 1.6, gola: 0.3, sapato: '#1e1e1e' }; });
  // mulheres: roupa de treino de verdade, cabelo preso, pele com a sombra original
  function mulherReal(ch, o) {
    const m = ch.malhas.Ch03 || Object.values(ch.malhas).find(q => q.isSkinnedMesh); ch.malhas.Ch03 = m;
    semCoques(ch, 0.118); // cabelo preso rente à cabeça, como atleta de verdade (sem os coques gigantes de desenho)
    const pele = rgb(o.pele), cab = rgb(o.cabelo), top = rgb(o.top), cal = rgb(o.calca), pe = rgb(o.sapato), det = o.detalhe ? rgb(o.detalhe) : null;
    const pelePx = q => { const l = (q[0] + q[1] + q[2]) / 3 / 85; return mul(pele, Math.max(0.6, Math.min(1.25, l))); };
    pintar(ch, 'Ch03', 1024, (x, y, z, q, i) => { const ax = Math.abs(x), l = (q[0] + q[1] + q[2]) / 3, sat = Math.max(...q) - Math.min(...q);
      if (y > 1.36 && ax < 0.17) { if (l < 70 && sat < 40) return tecido(cab, i, q, 0.6); if (q[0] > 150 && q[1] < 120 && q[2] < 90) return tecido(cab, i, q, 0.3); return [q[0] * pele[0] / 120, q[1] * pele[1] / 78, q[2] * pele[2] / 58]; }
      if (ax > 0.56) return pelePx(q);
      if (y < 0.14) return tecido(pe, i, q, 0.4);
      if (ax > 0.13 && y > 1.16) return ax > (o.manga || 0.6) ? pelePx(q) : tecido(top, i, q, 0.25);
      if (det && y > 0.95 && y < 0.99) return tecido(det, i, q, 0.2);
      return y > (o.cintura || 0.96) ? tecido(top, i, q, 0.3) : tecido(cal, i, q, 0.3); });
  }
  VIS.luna = { base: 'mulher', montar(ch) { mulherReal(ch, { pele: '#e3bca0', cabelo: '#141110', top: '#232838', calca: '#18191e', sapato: '#2a2a2e', detalhe: '#3a4058' }); } };
  VIS.trovoa = { base: 'mulher', montar(ch) { mulherReal(ch, { pele: '#d9a88a', cabelo: '#4a1e16', top: '#3a1c22', calca: '#1c1a1c', sapato: '#1e1a1a', manga: 0.45 }); } };
  // padre: batina preta de verdade, colarinho branco; a espada e o escudo continuam (são os golpes dele)
  const padreVelho = VIS.padre.montar;
  VIS.padre = { base: 'homem', montar(ch, C, def) { padreVelho(ch, Object.assign({}, C, { pele: PELE.clara, cabelo: CAB.grisalho }), def); } };
})();
