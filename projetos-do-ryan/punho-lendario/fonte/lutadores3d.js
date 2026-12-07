'use strict';
// =================== LUTADORES 3D ===================
// Cada lutador é um corpo 3D de gente de verdade (esqueleto + pele). A luta continua sendo calculada em 2D
// (golpes, pulos, caixas de acerto) e aqui cada pose do jogo vira rotação dos ossos do corpo 3D.
// O corpo é desenhado num canvas WebGL escondido e colado no canvas do jogo, no lugar do desenho antigo.
// Se o 3D não funcionar no aparelho, o jogo continua com o desenho antigo.
(function () {
  const MOD = window.PL_MODELOS;
  if (!MOD || !window.THREE || !THREE.GLTFLoader) return;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const RADG = Math.PI / 180, TAM = 1024, YAW = 1.22; // YAW: de lado, com o peito um pouco virado para a câmera
  const glc = document.createElement('canvas'); glc.width = glc.height = TAM;
  let R;
  try { const batata = (() => { try { return JSON.parse(localStorage.getItem('punho-cfg') || '{}').batata === 'ligado'; } catch (e) { return false; } })();
  R = new THREE.WebGLRenderer({ canvas: glc, alpha: true, antialias: !batata, premultipliedAlpha: true, preserveDrawingBuffer: true }); // guarda a imagem: no celular a cópia não sai em branco/transparente
    glc.addEventListener('webglcontextlost', e => e.preventDefault(), false); } catch (e) { return; }
  if (!R || !R.getContext()) return;
  R.outputEncoding = THREE.sRGBEncoding; R.setPixelRatio(1); R.setSize(TAM, TAM, false); R.setClearColor(0x000000, 0); R.setScissorTest(true);
  const cena = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xfff4ea, 0x5a4a44, 0.85); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 1.35); sol.position.set(-1.4, 2.2, 3); cena.add(sol);
  const recorte = new THREE.DirectionalLight(0xffffff, 0.8); recorte.position.set(1.6, 1.2, -2.2); cena.add(recorte);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000); cam.position.set(0, 0, 2000);
  const silMat = new THREE.MeshBasicMaterial({ color: 0xffffff, skinning: true });

  // ---------- modelos ----------
  const BUF = {};
  const buf = nome => BUF[nome] || (BUF[nome] = Uint8Array.from(atob(MOD[nome]), c => c.charCodeAt(0)).buffer);
  const CACHE = new Map();
  const chave = def => def.id + ':' + (def.irmao || 0) + ':' + JSON.stringify(def.cor);
  // fila com prioridade: o que aparece na tela agora vem primeiro; o resto só carrega fora da luta, com folga entre um e outro
  const espera = []; let ocupado = false;
  const emLuta = () => !!(window.__jogo && __jogo.G && __jogo.G.tela === 'luta');
  function bombear() {
    if (ocupado || !espera.length) return;
    let i = espera.findIndex(e => e.urg); if (i < 0) { if (emLuta()) { setTimeout(bombear, 500); return; } i = 0; }
    const [e] = espera.splice(i, 1); ocupado = true;
    montar(e.def, e.k).then(() => { ocupado = false; setTimeout(bombear, espera.some(x => x.urg) ? 0 : 30); });
  }
  function obter(def, urg = true) {
    const k = chave(def); const ch = CACHE.get(k);
    if (ch === undefined) { CACHE.set(k, null); espera.push({ def, k, urg }); setTimeout(bombear, 0); return null; }
    if (ch === null && urg) { const e = espera.find(x => x.k === k); if (e) e.urg = true; }
    return ch;
  }
  // cada modelo (homem, mulher, soldado, robô) é lido do arquivo uma vez só; cada lutador ganha uma cópia
  const BASES = {};
  function base(nome) {
    return BASES[nome] || (BASES[nome] = new Promise((ok, no) => { try { new THREE.GLTFLoader().parse(buf(nome), '', ok, no); } catch (e) { no(e); } }));
  }
  function copia(g) {
    const c = g.scene.clone(true), ossos = {};
    c.traverse(o => { if (o.isBone) ossos[o.name] = o; });
    const cm = m => Array.isArray(m) ? m.map(x => x.clone()) : m.clone();
    c.traverse(o => {
      if (o.isSkinnedMesh) { const sk = o.skeleton; o.bind(new THREE.Skeleton(sk.bones.map(b => ossos[b.name]), sk.boneInverses.map(m => m.clone())), o.bindMatrix.clone()); o.material = cm(o.material); }
      else if (o.isMesh) o.material = cm(o.material);
    });
    return { scene: c };
  }
  function montar(def, k) {
    const vis = L3D.VISUAL[def.id] || L3D.VISUAL.padrao;
    return base(vis.base || 'homem').then(g => {
      try { const t0 = performance.now(); const ch = construir(copia(g), def, vis); const t1 = performance.now(); aquecer(ch); (L3D.tempos = L3D.tempos || []).push([def.id, Math.round(t1 - t0), Math.round(performance.now() - t1)]); CACHE.set(k, ch); }
      catch (e) { console.warn('lutador 3D', def.id, e); CACHE.set(k, false); }
    }, e => { console.warn('lutador 3D', def.id, e); CACHE.set(k, false); });
  }

  function aquecer(ch) { // manda as texturas para a placa de vídeo agora, e não no meio da luta
    try { cena.add(ch.esp); R.setViewport(0, 0, 8, 8); R.setScissor(0, 0, 8, 8); R.render(cena, cam); cena.remove(ch.esp); } catch (e) { cena.remove(ch.esp); }
  }
  function construir(g, def, vis) {
    const mod = g.scene, ossos = {}, malhas = {};
    mod.traverse(o => {
      if (o.isBone) ossos[o.name.replace(/^mixamorig:?/, '')] = o;
      if (o.isMesh) { malhas[o.name] = o; o.frustumCulled = false; }
    });
    const ch = { def, base: vis.base || 'homem', mod, ossos, malhas, esp: new THREE.Group(), piv: new THREE.Group(), anim: [], C: def.cor };
    ch.esp.add(ch.piv); ch.piv.add(mod);
    mod.updateMatrixWorld(true);
    const w = n => ossos[n].getWorldPosition(V3());
    ch.quadril = w('Hips');
    ch.perna = w('RightUpLeg').distanceTo(w('RightLeg')) + w('RightLeg').distanceTo(w('RightFoot'));
    if (vis.montar) vis.montar(ch, def.cor, def);
    mod.updateMatrixWorld(true);
    fechaMaos(ch);
    ch.pose0 = []; for (const n in ossos) ch.pose0.push([ossos[n], ossos[n].quaternion.clone(), ossos[n].scale.clone()]);
    return ch;
  }

  // ---------- ossos ----------
  const _a = V3(), _b = V3(), _q = new THREE.Quaternion(), _qo = new THREE.Quaternion(), _qp = new THREE.Quaternion();
  // gira o osso para o filho ficar na direção "dir" (no mundo); k = quanto (0 a 1)
  function mirar(osso, filho, dir, k = 1) {
    if (!osso || !filho) return;
    osso.getWorldPosition(_a); filho.getWorldPosition(_b); _b.sub(_a); if (_b.lengthSq() < 1e-12) return; _b.normalize();
    _q.setFromUnitVectors(_b, dir); osso.getWorldQuaternion(_qo); _q.multiply(_qo);
    osso.parent.getWorldQuaternion(_qp); _qp.invert().multiply(_q);
    if (k >= 1) osso.quaternion.copy(_qp); else osso.quaternion.slerp(_qp, k);
    osso.updateMatrixWorld(true);
  }
  function girarMundo(b, eixo, ang) {
    b.updateMatrixWorld(true);
    const qw = b.getWorldQuaternion(new THREE.Quaternion()), qr = new THREE.Quaternion().setFromAxisAngle(eixo, ang), qp = b.parent.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.copy(qp.invert().multiply(qr).multiply(qw)); b.updateMatrixWorld(true);
  }
  // mãos fechadas (punho de lutador)
  function fechaMaos(ch) {
    const O = ch.ossos;
    for (const L of ['Left', 'Right']) {
      const H = O[L + 'Hand'], M1 = O[L + 'HandMiddle1'], I1 = O[L + 'HandIndex1'], P1 = O[L + 'HandPinky1'] || O[L + 'HandRing1'];
      if (!H || !M1 || !I1 || !P1) continue;
      const ph = H.getWorldPosition(V3()), fd = M1.getWorldPosition(V3()).sub(ph).normalize();
      const ac = I1.getWorldPosition(V3()).sub(P1.getWorldPosition(V3())).normalize();
      const n = V3().crossVectors(fd, ac).normalize();
      const th = O[L + 'HandThumb2'] || O[L + 'HandThumb1'];
      if (th && th.getWorldPosition(V3()).sub(ph).dot(n) < 0) n.negate();
      const eixo = V3().crossVectors(fd, n).normalize();
      for (const dedo of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) { const b = O[L + 'Hand' + dedo + i]; if (b) girarMundo(b, eixo, i === 1 ? 1.4 : 1.5); }
      for (let i = 2; i <= 3; i++) { const b = O[L + 'HandThumb' + i]; if (b) girarMundo(b, eixo, 0.7); }
    }
  }

  const dirA = (a, z = 0) => V3(Math.sin(a * RADG), -Math.cos(a * RADG), z).normalize();
  const _h = V3();
  // aplica a pose 2D do jogo no esqueleto (antes de espelhar: o lutador olha para +X)
  function posar(ch, P2) {
    const p = P2.pose, O = ch.ossos, s = P2.s;
    for (const [o, q, e] of ch.pose0) { o.quaternion.copy(q); o.scale.copy(e); }
    const k = 28 * s / ch.perna; // pixels do jogo por metro
    ch.esp.scale.set(1, 1, 1); ch.esp.position.set(0, 0, 0); ch.esp.rotation.set(0, 0, 0); ch.piv.rotation.set(0, 0, 0);
    ch.mod.scale.setScalar(k); ch.mod.rotation.set(0, YAW, 0);
    _h.copy(ch.quadril).applyAxisAngle(V3(0, 1, 0), YAW).multiplyScalar(k); ch.mod.position.copy(_h).negate();
    ch.esp.updateMatrixWorld(true);
    const tr = V3(Math.sin(p.t * RADG), Math.cos(p.t * RADG), 0);
    mirar(O.Spine, O.Neck, tr, 0.4); mirar(O.Spine1, O.Neck, tr, 0.6); mirar(O.Spine2, O.Neck, tr, 1);
    const ta = (p.t + p.cb) * RADG, dh = V3(Math.sin(ta), Math.cos(ta), 0);
    mirar(O.Neck, O.Head, dh, 0.6); if (O.HeadTop_End) mirar(O.Head, O.HeadTop_End, dh, 0.8);
    const braco = (L, a1, a2, z) => {
      mirar(O[L + 'Arm'], O[L + 'ForeArm'], dirA(a1, z), 1);
      const d2 = dirA(a2, z * 0.5); mirar(O[L + 'ForeArm'], O[L + 'Hand'], d2, 1); mirar(O[L + 'Hand'], O[L + 'HandMiddle1'], d2, 1);
    };
    braco('Right', p.fa1, p.fa2, 0.1); braco('Left', p.ba1, p.ba2, -0.1);
    const perna = (L, a1, a2, z) => {
      mirar(O[L + 'UpLeg'], O[L + 'Leg'], dirA(a1, z), 1);
      const sh = dirA(a2, z); mirar(O[L + 'Leg'], O[L + 'Foot'], sh, 1);
      if (O[L + 'ToeBase']) mirar(O[L + 'Foot'], O[L + 'ToeBase'], V3(-sh.y, sh.x, 0).applyAxisAngle(V3(0, 0, 1), -0.55), 1);
    };
    perna('Right', p.fl1, p.fl2, 0.03); perna('Left', p.bl1, p.bl2, -0.03);
    for (const fn of ch.anim) fn(ch, P2);
    ch.piv.rotation.z = -(p.rot || 0) * RADG;
    ch.esp.scale.x = P2.d;
    ch.esp.updateMatrixWorld(true);
  }

  // ---------- desenho ----------
  // luz que combina com cada cenário: [céu, chão, força, cor do sol, força do sol, posição do sol]
  const LUZES = [['#ffd0a0', '#6a5040', 0.8, '#ffb070', 1.5, [2.5, 0.9, 1.6]], ['#e8f0ff', '#7a6a58', 0.9, '#fff4e0', 1.3, [-1.4, 2.2, 3]],
    ['#b8a8d8', '#403848', 0.75, '#fff0d0', 1.2, [-0.6, 1.6, 2.4]], ['#e8ffd8', '#4a5a30', 0.9, '#fff4d0', 1.35, [2, 2.5, 2]],
    ['#ffd890', '#3a3020', 0.75, '#ffd28a', 1.3, [0, 1.5, 3]], ['#ff9a70', '#401010', 0.7, '#ff8040', 1.4, [1, 0.6, 2.5]]];
  const LUZ0 = ['#fff4ea', '#5a4a44', 0.85, '#ffffff', 1.35, [-1.4, 2.2, 3]]; let luzAtual = null;
  function acertaLuz() { const J = window.__jogo, l = J && J.G.tela === 'luta' && J.L ? LUZES[J.L.palco] || LUZ0 : LUZ0; if (l === luzAtual) return; luzAtual = l;
    hemi.color.set(l[0]); hemi.groundColor.set(l[1]); hemi.intensity = l[2]; sol.color.set(l[3]); sol.intensity = l[4]; sol.position.set(...l[5]); }
  function desenhar(ctx, f, camX, sil, pts) {
    const P2 = pts || f.pts; if (!P2 || !P2.pose) return false;
    let ch = obter(f.def);
    if (!ch) { // cor diferente ainda montando: usa o mesmo lutador com a cor normal enquanto isso
      const b = window.__jogo && __jogo.LUTADORES.find(d => d.id === f.def.id && d !== f.def); const cb = b && CACHE.get(chave(b));
      if (cb) ch = cb; else return false; }
    const s = P2.s, cx = P2.hip[0] - camX, cy = P2.hip[1];
    const x0 = -66 * s, x1 = 66 * s, y0 = -100 * s, y1 = 42 * s; // caixa em volta do quadril (y para baixo)
    const m = ctx.getTransform(), esc = Math.min(window.PL_LEVE ? 1.25 : 2, Math.hypot(m.a, m.b) || 1); // até 2x: bonito e leve
    let wpx = Math.ceil((x1 - x0) * esc), hpx = Math.ceil((y1 - y0) * esc);
    const lim = Math.max(wpx, hpx) > TAM ? TAM / Math.max(wpx, hpx) : 1;
    wpx = Math.max(8, Math.floor(wpx * lim)); hpx = Math.max(8, Math.floor(hpx * lim));
    L3D.t = (window.__jogo && __jogo.G.t) || 0; L3D.f = f;
    posar(ch, P2); acertaLuz();
    cam.left = x0; cam.right = x1; cam.top = -y0; cam.bottom = -y1; cam.updateProjectionMatrix();
    recorte.color.set(f.def.cor.fx || '#ffffff');
    cena.add(ch.esp);
    cena.overrideMaterial = sil ? (silMat.color.set(sil), silMat) : null;
    R.setViewport(0, 0, wpx, hpx); R.setScissor(0, 0, wpx, hpx); R.clear(); R.render(cena, cam);
    cena.remove(ch.esp); cena.overrideMaterial = null;
    let mz = 1, gy = cy;
    if (f.menu && P2.hc) { // nos menus: aumenta um pouco para a cabeça ficar onde o desenho esperava
      const O = ch.ossos, a = O.Head.getWorldPosition(V3()), t = O.HeadTop_End ? O.HeadTop_End.getWorldPosition(V3()) : a.clone().add(V3(0, 0.2 * ch.mod.scale.x, 0));
      const hy = cy - (a.y + t.y) / 2; gy = cy + 28 * s; mz = Math.max(1, Math.min(1.5, (gy - P2.hc[1]) / Math.max(1, gy - hy)));
    }
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; // liso, sem quadradinhos
    ctx.drawImage(glc, 0, TAM - hpx, wpx, hpx, cx + x0 * mz, gy + (cy + y0 - gy) * mz, (x1 - x0) * mz, (y1 - y0) * mz);
    ctx.imageSmoothingEnabled = sm;
    return true;
  }
  // deixa todos prontos aos poucos (para não travar a luta)
  function preparar(lista) { for (const d of lista) obter(d, false); L3D.lista = lista;
    return new Promise(ok => { const ve = () => progresso(lista) >= 1 ? ok() : setTimeout(ve, 100); ve(); }); }
  function progresso(lista = L3D.lista || []) { if (!lista.length) return 1; let n = 0; for (const d of lista) { const c = CACHE.get(chave(d)); if (c !== null && c !== undefined) n++; } return n / lista.length; }
  const pronto = def => !!CACHE.get(chave(def));

  const L3D = window.L3D = { desenhar, preparar, progresso, pronto, mirar, girarMundo, V3, VISUAL: { padrao: { base: 'homem' } }, R, cena };
})();
