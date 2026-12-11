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
  // tom de cinema (curva ACES, a mesma dos filmes): sombras macias, luz forte sem estourar
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  const cena = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xfff4ea, 0x5a4a44, 0.85); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 1.35); sol.position.set(-1.4, 2.2, 3); cena.add(sol);
  const recorte = new THREE.DirectionalLight(0xffffff, 0.8); recorte.position.set(1.6, 1.2, -2.2); cena.add(recorte);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000); cam.position.set(0, 0, 2000);
  const silMat = new THREE.MeshBasicMaterial({ color: 0xffffff, skinning: true }); silMat.toneMapped = false;
  const SC = document.createElement('canvas'); SC.width = SC.height = 8; // sombra
  const CP = document.createElement('canvas'); CP.width = CP.height = 8; const cpx = CP.getContext('2d'); // cópia do corpo (uma só por quadro)
  // ---------- GOSMA no corpo: uma camada de meleca molhada em volta do lutador grudado ----------
  // Brilha (reflete o céu do cenário), é meio transparente, mais grossa nas beiradas, e escorre devagar para baixo.
  const GOS = { t: { value: 0 }, k: { value: 1 }, inf: { value: 1.3 } };
  const gosMat = new THREE.MeshStandardMaterial({ color: 0x2c9406, roughness: 0.07, metalness: 0, transparent: true, emissive: 0x092602, skinning: true });
  const RUIDO_G = `uniform float plT; uniform float plK;
float plH( vec3 p ) { return fract( sin( dot( p, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ); }
float plN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( plH( i ), plH( i + vec3( 1, 0, 0 ) ), f.x ), mix( plH( i + vec3( 0, 1, 0 ) ), plH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( plH( i + vec3( 0, 0, 1 ) ), plH( i + vec3( 1, 0, 1 ) ), f.x ), mix( plH( i + vec3( 0, 1, 1 ) ), plH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float plG( vec3 w ) { vec3 q = w * vec3( 0.12, 0.05, 0.12 ) + vec3( 0.0, plT * 0.006, 0.0 ); return plN( q ) * 0.62 + plN( q * 2.4 + 7.1 ) * 0.38; }`;
  gosMat.onBeforeCompile = sh => {
    sh.uniforms.plT = GOS.t; sh.uniforms.plK = GOS.k; sh.uniforms.plInf = GOS.inf;
    // a gosma é mais grossa onde tem mais meleca (fica empelotada), e escorre devagar para baixo
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float plInf;\nvarying vec3 plW;\n' + RUIDO_G)
      .replace('#include <project_vertex>', 'plW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n\tfloat plA0 = 0.62 - 0.14 * plK, plGr = smoothstep( plA0, plA0 + 0.26, plG( plW ) );\n'
        + '\tvec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );\n\tmvPosition.xyz += normalize( transformedNormal ) * plInf * ( 0.2 + 2.6 * plGr );\n\tgl_Position = projectionMatrix * mvPosition;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 plW;\n' + RUIDO_G)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
{ float n = plG( plW );
  float a0 = 0.62 - 0.14 * plK, cobre = smoothstep( a0, a0 + 0.05, n ), grosso = smoothstep( a0, a0 + 0.26, n );
  vec3 plV = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : normalize( vViewPosition );
  float fr = pow( 1.0 - saturate( abs( dot( normalize( normal ), plV ) ) ), 1.8 );
  gl_FragColor.rgb *= mix( 1.0, 0.55, grosso * ( 1.0 - fr ) );
  gl_FragColor.a *= cobre * mix( 0.6, 0.93, max( fr, grosso * 0.8 ) );
  if ( gl_FragColor.a < 0.02 ) discard; }`);
  };
  gosMat.customProgramCacheKey = () => 'pl-gosma';

  // ---------- CINEMA: pele de verdade, tecido e luz do próprio cenário ----------
  // Pele: a luz "atravessa" um pouco a pele (fica avermelhada na beira da sombra, como orelha contra o sol).
  // Tecido: um brilho macio na borda. Os pixels de pele são achados pela cor, então vale para todo lutador.
  const PL_SSS = { value: new THREE.Vector3(0.55, 0.22, 0.12) }, PL_RIM = { value: new THREE.Color(0.5, 0.5, 0.55) };
  const CH = THREE.ShaderChunk.lights_physical_pars_fragment;
  const A1 = 'float dotNL = saturate( dot( geometry.normal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;';
  const A2 = 'reflectedLight.directDiffuse += ( 1.0 - clearcoatDHR ) * irradiance * BRDF_Diffuse_Lambert( material.diffuseColor );';
  const CHUNK = CH.includes(A1) && CH.includes(A2) ? CH.replace(A1, 'float plD = dot( geometry.normal, directLight.direction );\n\tfloat dotNL = saturate( plD );\n\tvec3 irradiance = dotNL * directLight.color;\n\t'
      + 'vec3 plIrr = mix( vec3( dotNL ), clamp( ( vec3( plD ) + plSSS ) / ( 1.0 + plSSS ), 0.0, 1.0 ), plSk ) * directLight.color;\n\t#ifndef PHYSICALLY_CORRECT_LIGHTS\n\t\tplIrr *= PI;\n\t#endif')
    .replace(A2, 'reflectedLight.directDiffuse += ( 1.0 - clearcoatDHR ) * plIrr * BRDF_Diffuse_Lambert( material.diffuseColor );') : null;
  const MASCARA = '\n{ vec3 plC = diffuseColor.rgb; float plR = max( plC.r, 1e-4 ), plG = plC.g / plR, plB = plC.b / plR;\n'
    + '  plSk = smoothstep( 0.012, 0.05, plC.r ) * step( plC.b, plC.g ) * smoothstep( 0.14, 0.26, plG ) * ( 1.0 - smoothstep( 0.72, 0.86, plG ) ) * ( 1.0 - smoothstep( 0.58, 0.78, plB ) ) * ( 1.0 - metalnessFactor );\n'
    + '  roughnessFactor = mix( roughnessFactor, 0.5, plSk * 0.6 ); }\n';
  const BORDA = '\n{ vec3 plV = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : normalize( vViewPosition );\n'
    + '  float plF = pow( 1.0 - saturate( dot( normal, plV ) ), 3.0 );\n'
    + '  reflectedLight.indirectSpecular += plF * plRim * ( 0.1 + 0.14 * plSk ) * ( 1.0 - metalnessFactor ) * ( 0.35 + diffuseColor.rgb ); }\n';
  function cinema(m) {
    if (!CHUNK || !m || !m.isMeshStandardMaterial || m.userData.plCine) return;
    m.userData.plCine = 1;
    m.onBeforeCompile = sh => {
      sh.uniforms.plSSS = PL_SSS; sh.uniforms.plRim = PL_RIM;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 plSSS;\nuniform vec3 plRim;\nfloat plSk;')
        .replace('#include <lights_physical_pars_fragment>', CHUNK)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + MASCARA)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>' + BORDA);
    };
    m.customProgramCacheKey = () => 'pl-cinema';
    if (/Eye/.test(m.name || '')) { m.roughness = 0.06; m.metalness = 0; } // olho molhado: brilho de vida
    m.needsUpdate = true;
  }
  // Luz do cenário: a foto do fundo vira o "céu" que ilumina o lutador (a cor da luz bate com a do lugar)
  let pmrem = null; const AMB = { k: null, rt: null };
  const texCanvas = pinta => () => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; pinta(cv.getContext('2d'), 256, 128);
    const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.mapping = THREE.EquirectangularReflectionMapping; return tx; };
  // foto 360° HDR do cenário (RGBE): guarda até a força do sol e das lâmpadas
  const texHDR = a => () => { const bin = atob(a.rgbe), d = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) d[i] = bin.charCodeAt(i);
    const tx = new THREE.DataTexture(d, a.w, a.h, THREE.RGBAFormat, THREE.UnsignedByteType); tx.encoding = THREE.RGBEEncoding; tx.mapping = THREE.EquirectangularReflectionMapping;
    tx.minFilter = tx.magFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.flipY = false; tx.needsUpdate = true; return tx; };
  function fazAmbiente(k, cria) {
    if (AMB.k === k) return; AMB.k = k;
    try {
      const tx = cria();
      pmrem = pmrem || new THREE.PMREMGenerator(R);
      const rt = pmrem.fromEquirectangular(tx); tx.dispose();
      if (AMB.rt) AMB.rt.dispose(); AMB.rt = rt; cena.environment = rt.texture;
    } catch (e) { cena.environment = null; }
  }
  const estudio = (c, w, h) => { // luz de estúdio para os menus: janela grande em cima, chão escuro
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff3e6'); g.addColorStop(0.42, '#9a8f96'); g.addColorStop(0.55, '#4a4450'); g.addColorStop(1, '#1c1820');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const s = (x, y, r, cor) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, cor); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); };
    s(w * 0.3, h * 0.28, w * 0.16, 'rgba(255,240,220,.9)'); s(w * 0.8, h * 0.35, w * 0.12, 'rgba(150,185,255,.55)');
  };
  const daFoto = im => (c, w, h) => { // equiretangular feito da foto: céu em cima, chão embaixo, espelhado para não ter emenda
    const iw = im.naturalWidth, ih = im.naturalHeight, y0 = h * 0.18, y1 = h * 0.82;
    for (const [x, sx] of [[0, 1], [w, -1]]) { c.save(); c.translate(x, 0); c.scale(sx, 1);
      c.drawImage(im, 0, 0, iw, 2, 0, 0, w / 2, y0); c.drawImage(im, 0, 0, iw, ih, 0, y0, w / 2, y1 - y0); c.drawImage(im, 0, ih - 2, iw, 2, 0, y1, w / 2, h - y1); c.restore(); }
  };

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
    try { acertaLuz(); cena.add(ch.esp); R.setViewport(0, 0, 8, 8); R.setScissor(0, 0, 8, 8); R.render(cena, cam);
      cena.overrideMaterial = gosMat; R.render(cena, cam); cena.overrideMaterial = null; cena.remove(ch.esp); } catch (e) { cena.overrideMaterial = null; cena.remove(ch.esp); }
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
    ch.esp.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(cinema); });
    ch.fase = Math.random() * 6.28; // respiração de cada um num tempo diferente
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
    // golpe de verdade sai do quadril: o tronco gira junto com o braço que soca (e a cabeça continua olhando o rival)
    const alc = (a1, a2) => Math.max(0, Math.min(1, ((Math.sin(a1 * RADG) + Math.sin(a2 * RADG)) / 2 - 0.35) / 0.6));
    const tw = (alc(p.ba1, p.ba2) * 0.62 - alc(p.fa1, p.fa2) * 0.22) * (L3D.semTorcao ? 0 : 1);
    if (tw && O.Spine1 && O.Spine2 && O.Neck) { const ex = O.Neck.getWorldPosition(V3()).sub(O.Spine1.getWorldPosition(V3())).normalize();
      if (ch.sinal === undefined) { const a = O.LeftArm.getWorldPosition(V3()).x; girarMundo(O.Spine2, ex, 0.3); ch.sinal = O.LeftArm.getWorldPosition(V3()).x > a ? 1 : -1; girarMundo(O.Spine2, ex, -0.3); }
      girarMundo(O.Spine1, ex, tw * ch.sinal * 0.45); girarMundo(O.Spine2, ex, tw * ch.sinal * 0.55); girarMundo(O.Neck, ex, -tw * ch.sinal * 0.7); }
    const ta = (p.t + p.cb) * RADG, dh = V3(Math.sin(ta), Math.cos(ta), 0);
    mirar(O.Neck, O.Head, dh, 0.6); if (O.HeadTop_End) mirar(O.Head, O.HeadTop_End, dh, 0.8);
    // respiração: os ombros sobem e descem devagar (mais rápido quando está cansado)
    const rsp = Math.sin((L3D.t || 0) * (P2.cansado ? 0.11 : 0.055) + (ch.fase || 0)) * 0.035;
    for (const L of ['Left', 'Right']) { const sh = O[L + 'Shoulder'], ar = O[L + 'Arm']; if (!sh || !ar) continue;
      sh.getWorldPosition(_a); ar.getWorldPosition(_b); _b.sub(_a).normalize(); _b.y += rsp; mirar(sh, ar, _b.normalize(), 1); }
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
  const AMBS = window.PL_AMB || [];
  const solReal = new THREE.DirectionalLight(0xffffff, 0); cena.add(solReal); // o sol (ou a lâmpada) de verdade do lugar
  const lum = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  let SOMBRA = { dx: -0.5, dz: -0.6, a: 0.3 };
  function acertaLuz() { const J = window.__jogo, luta = !!(J && J.G.tela === 'luta' && J.L), pal = luta ? J.L.palco : -1, l = luta ? LUZES[pal] || LUZ0 : LUZ0;
    const leve = !!window.PL_LEVE, A = pal >= 0 ? AMBS[pal] : null;
    const fot = typeof FOTOS !== 'undefined' && pal >= 0 ? FOTOS[pal] : null, temFoto = !!(fot && fot.complete && fot.naturalWidth);
    const k = leve ? 'leve' : A ? 'hdr' + pal : temFoto ? 'p' + pal : 'estudio';
    if (l === luzAtual && k === AMB.k) return; luzAtual = l;
    if (leve) { AMB.k = k; cena.environment = null; } else fazAmbiente(k, A ? texHDR(A) : temFoto ? texCanvas(daFoto(fot)) : texCanvas(estudio));
    const ibl = !!cena.environment;
    sol.position.set(...l[5]);
    if (A) { // luz medida na foto 360°: céu, chão e sol de verdade
      const ls = lum(A.solCor), f = Math.min(ls, A.cap || 1.8) / Math.max(ls, 1e-3);
      solReal.position.set(...A.sol); solReal.color.setRGB(A.solCor[0] / ls, A.solCor[1] / ls, A.solCor[2] / ls); solReal.intensity = ls * f * 1.35;
      hemi.color.setRGB(...A.ceu); hemi.groundColor.setRGB(...A.chao); hemi.intensity = ibl ? 0 : 1.1;
      sol.color.setRGB(...A.ceu).lerp(new THREE.Color(1, 1, 1), 0.6); sol.intensity = ibl ? 0.42 : 0.7; // rebatedor de cinema: clareia o rosto
      PL_RIM.value.setRGB(...A.ceu).multiplyScalar(0.7);
      const sy = Math.max(0.12, A.sol[1]); // sombra no chão: para o lado contrário do sol, mais escura quando o sol manda
      SOMBRA = { dx: Math.max(-1.4, Math.min(1.4, -A.sol[0] / sy)), dz: Math.max(-1.6, Math.min(1.6, -A.sol[2] / sy)), a: Math.min(0.62, 0.16 + 0.24 * ls * f) };
    } else {
      solReal.intensity = 0;
      hemi.color.set(l[0]); hemi.groundColor.set(l[1]); hemi.intensity = l[2] * (ibl ? 0.35 : 1); sol.color.set(l[3]); sol.intensity = l[4] * (ibl ? 1.05 : 1);
      PL_RIM.value.set(l[0]).multiplyScalar(ibl ? 0.9 : 0.6);
    }
  }
  function desenhar(ctx, f, camX, sil, pts, gosma) {
    const P2 = pts || f.pts; if (!P2 || !P2.pose) return false;
    let ch = obter(f.def);
    if (!ch) { // cor diferente ainda montando: usa o mesmo lutador com a cor normal enquanto isso
      const b = window.__jogo && __jogo.LUTADORES.find(d => d.id === f.def.id && d !== f.def); const cb = b && CACHE.get(chave(b));
      if (cb) ch = cb; else return false; }
    const s = P2.s, cx = P2.hip[0] - camX, cy = P2.hip[1];
    const x0 = -66 * s, x1 = 66 * s, y0 = -100 * s, y1 = 42 * s; // caixa em volta do quadril (y para baixo)
    const m = ctx.getTransform(), esc = Math.min(L3D.escMax || (window.PL_LEVE ? 1.75 : 4), Math.hypot(m.a, m.b) || 1); // na resolução da tela: nítido (no modo batata, um pouco menos)
    let wpx = Math.ceil((x1 - x0) * esc), hpx = Math.ceil((y1 - y0) * esc);
    const lim = Math.max(wpx, hpx) > TAM ? TAM / Math.max(wpx, hpx) : 1;
    wpx = Math.max(8, Math.floor(wpx * lim)); hpx = Math.max(8, Math.floor(hpx * lim));
    L3D.t = (window.__jogo && __jogo.G.t) || 0; L3D.f = f;
    posar(ch, P2); acertaLuz();
    cam.left = x0; cam.right = x1; cam.top = -y0; cam.bottom = -y1; cam.updateProjectionMatrix();
    recorte.color.set(f.def.cor.fx || '#ffffff');
    cena.add(ch.esp);
    if (gosma) { GOS.t.value = L3D.t; GOS.k.value = Math.max(0.2, Math.min(1, gosma)); GOS.inf.value = 1.3 * s; }
    cena.overrideMaterial = sil ? (silMat.color.set(sil), silMat) : gosma ? gosMat : null;
    R.setViewport(0, 0, wpx, hpx); R.setScissor(0, 0, wpx, hpx); R.clear(); R.render(cena, cam);
    cena.remove(ch.esp); cena.overrideMaterial = null;
    let mz = 1, gy = cy;
    if (f.menu && P2.hc) { // nos menus: aumenta um pouco para a cabeça ficar onde o desenho esperava
      const O = ch.ossos, a = O.Head.getWorldPosition(V3()), t = O.HeadTop_End ? O.HeadTop_End.getWorldPosition(V3()) : a.clone().add(V3(0, 0.2 * ch.mod.scale.x, 0));
      const hy = cy - (a.y + t.y) / 2; gy = cy + 28 * s; mz = Math.max(1, Math.min(1.5, (gy - P2.hc[1]) / Math.max(1, gy - hy)));
    }
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; // liso, sem quadradinhos
    let fonte = glc, fy = TAM - hpx;
    // sombra de verdade no chão: o próprio corpo, deitado no chão para o lado contrário do sol (mexe junto com cada golpe)
    if (!sil && !pts && !gosma && !f.menu && !window.PL_LEVE && f.x !== undefined && window.__jogo && __jogo.G.tela === 'luta' && SOMBRA.a > 0) {
      const sw = Math.max(4, Math.ceil(wpx / 3)), sh = Math.max(4, Math.ceil(hpx / 3));
      if (SC.width < sw || SC.height < sh) { SC.width = Math.max(SC.width, sw); SC.height = Math.max(SC.height, sh); }
      if (CP.width < wpx || CP.height < hpx) { CP.width = Math.max(CP.width, wpx); CP.height = Math.max(CP.height, hpx); }
      cpx.globalCompositeOperation = 'copy'; cpx.drawImage(glc, 0, TAM - hpx, wpx, hpx, 0, 0, wpx, hpx); cpx.globalCompositeOperation = 'source-over'; fonte = CP; fy = 0;
      const sx = SC.getContext('2d'); sx.clearRect(0, 0, SC.width, SC.height); sx.imageSmoothingEnabled = true; sx.drawImage(CP, 0, 0, wpx, hpx, 0, 0, sw, sh);
      sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#0a0806'; sx.fillRect(0, 0, sw, sh); sx.globalCompositeOperation = 'source-over';
      const G = typeof CHAO !== 'undefined' ? CHAO : 196; let dz = Math.max(-0.45, Math.min(0.16, SOMBRA.dz * 0.3)); if (Math.abs(dz) < 0.1) dz = dz < 0 ? -0.1 : 0.1; // para a frente cabe pouco chão na tela
      ctx.save(); ctx.globalAlpha *= SOMBRA.a * Math.max(0.25, Math.min(1, 1 + (f.y || 0) / 90));
      ctx.transform(1, 0, -SOMBRA.dx, -dz, SOMBRA.dx * G, G * (1 + dz));
      ctx.drawImage(SC, 0, 0, sw, sh, cx + x0, cy + y0, x1 - x0, y1 - y0); ctx.restore();
    }
    ctx.drawImage(fonte, 0, fy, wpx, hpx, cx + x0 * mz, gy + (cy + y0 - gy) * mz, (x1 - x0) * mz, (y1 - y0) * mz);
    ctx.imageSmoothingEnabled = sm;
    return true;
  }
  // no começo da luta: monta os efeitos de cada lutador com a luz do cenário (o primeiro golpe não trava mais)
  function aquecerLuta() { const J = window.__jogo; if (!J || !J.L) return; acertaLuz();
    for (const f of J.L.f) { const ch = obter(f.def, false); if (!ch) continue;
      try { cena.add(ch.esp); R.setViewport(0, 0, 8, 8); R.setScissor(0, 0, 8, 8); R.render(cena, cam); for (const m of [silMat, gosMat]) { cena.overrideMaterial = m; R.render(cena, cam); } } catch (e) {}
      cena.overrideMaterial = null; cena.remove(ch.esp); } }
  // deixa todos prontos aos poucos (para não travar a luta)
  function preparar(lista) { for (const d of lista) obter(d, false); L3D.lista = lista;
    return new Promise(ok => { const ve = () => progresso(lista) >= 1 ? ok() : setTimeout(ve, 100); ve(); }); }
  function progresso(lista = L3D.lista || []) { if (!lista.length) return 1; let n = 0; for (const d of lista) { const c = CACHE.get(chave(d)); if (c !== null && c !== undefined) n++; } return n / lista.length; }
  const pronto = def => !!CACHE.get(chave(def));

  const L3D = window.L3D = { desenhar, preparar, aquecerLuta, progresso, pronto, mirar, girarMundo, V3, VISUAL: { padrao: { base: 'homem' } }, R, cena, luzes: { hemi, sol, solReal } };
})();
