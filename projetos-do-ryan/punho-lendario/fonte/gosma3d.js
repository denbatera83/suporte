'use strict';
// =================== GOSMA 3D (Dr. Pirado) ===================
// A meleca de verdade: uma bola de gosma 3D que treme e se deforma, é molhada e brilhante (reflete o céu do cenário),
// meio transparente (dá para ver o fundo através dela), mais grossa nas beiradas, com miolo escuro e bolhas subindo dentro.
// A poça no chão é a mesma gosma achatada e lisinha. Se o 3D não funcionar, o jogo usa o desenho antigo.
(function () {
  if (!window.THREE || !window.L3D || !L3D.R) return;
  const R = L3D.R, glc = R.domElement, TAM = glc.width;
  const cena = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x3a3020, 0.6), sol = new THREE.DirectionalLight(0xffffff, 1.4), solR = new THREE.DirectionalLight(0xffffff, 0);
  sol.position.set(-1, 2, 2.5); cena.add(hemi, sol, solR);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -400, 400);
  const U = { t: { value: 0 }, a: { value: 0.1 }, f: { value: 1 } };
  const RUIDO = `uniform float plT; uniform float plA; uniform float plF;
float plD( vec3 p ) { p *= plF; return plA * ( sin( p.x * 3.1 + plT * 0.21 ) * sin( p.y * 2.7 - plT * 0.16 ) * sin( p.z * 3.3 + plT * 0.12 ) * 1.5
  + 0.45 * sin( p.x * 6.3 - plT * 0.33 + p.y * 4.1 ) * sin( p.z * 5.4 + plT * 0.29 ) + 0.18 * sin( p.y * 11.0 + plT * 0.4 + p.x * 7.0 ) ); }`;
  // a pele da gosma: os vértices se mexem com ondas, e a direção da luz é recalculada (fica lisa, sem facetas)
  function gelatina(m, alfa) {
    m.onBeforeCompile = sh => {
      sh.uniforms.plT = U.t; sh.uniforms.plA = U.a; sh.uniforms.plF = U.f;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RUIDO)
        .replace('#include <beginnormal_vertex>', `vec3 plP = normalize( position ); vec3 plU = abs( plP.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
  vec3 plT1 = normalize( cross( plP, plU ) ), plT2 = cross( plP, plT1 );
  vec3 plQ1 = normalize( plP + plT1 * 0.03 ), plQ2 = normalize( plP + plT2 * 0.03 );
  vec3 plA0 = plP * ( 1.0 + plD( plP ) ), plA1 = plQ1 * ( 1.0 + plD( plQ1 ) ), plA2 = plQ2 * ( 1.0 + plD( plQ2 ) );
  vec3 objectNormal = normalize( cross( plA1 - plA0, plA2 - plA0 ) ); if ( dot( objectNormal, plP ) < 0.0 ) objectNormal = -objectNormal;`)
        .replace('#include <begin_vertex>', 'vec3 transformed = plA0;');
      if (alfa) sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
  { vec3 plV = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : normalize( vViewPosition ); float fr = pow( 1.0 - saturate( dot( normal, plV ) ), 1.5 );
    gl_FragColor.a *= mix( ${alfa[0].toFixed(2)}, ${alfa[1].toFixed(2)}, fr ); }`);
    };
    m.customProgramCacheKey = () => 'pl-gelatina' + (alfa ? alfa.join() : '');
    return m;
  }
  const leve = () => !!window.PL_LEVE;
  const geoA = new THREE.IcosahedronGeometry(1, 4), geoB = new THREE.IcosahedronGeometry(1, 2), geoC = new THREE.SphereGeometry(1, 10, 8);
  const casca = gelatina(new THREE.MeshStandardMaterial({ color: 0x2e9a08, roughness: 0.06, metalness: 0, transparent: true, emissive: 0x0b2c03 }), [0.5, 0.96]);
  const miolo = gelatina(new THREE.MeshStandardMaterial({ color: 0x1d6a05, roughness: 0.5, metalness: 0, transparent: true, opacity: 0.7, emissive: 0x081f02 }));
  const bolhaM = new THREE.MeshStandardMaterial({ color: 0xd8ffc0, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, emissive: 0x1a4a10 });
  const corpo = new THREE.Mesh(geoA, casca), centro = new THREE.Mesh(geoB, miolo); centro.scale.setScalar(0.62);
  const bolhas = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(geoC, bolhaM); b.userData = { a: Math.random() * 6.28, r: 0.15 + Math.random() * 0.4, v: 0.4 + Math.random() * 0.6, s: 0.05 + Math.random() * 0.06 }; bolhas.push(b); }
  const g = new THREE.Group(); g.add(centro, corpo, ...bolhas); cena.add(g);
  corpo.renderOrder = 2; centro.renderOrder = 0; bolhas.forEach(b => b.renderOrder = 1);

  function luz() { // mesma luz dos lutadores (céu e sol do cenário)
    const Lz = L3D.luzes; cena.environment = L3D.cena.environment;
    if (Lz) { hemi.color.copy(Lz.hemi.color); hemi.groundColor.copy(Lz.hemi.groundColor); hemi.intensity = Math.max(0.25, Lz.hemi.intensity);
      sol.color.copy(Lz.sol.color); sol.intensity = Lz.sol.intensity + 0.5; sol.position.copy(Lz.sol.position);
      solR.color.copy(Lz.solReal.color); solR.intensity = Lz.solReal.intensity; solR.position.copy(Lz.solReal.position); }
  }
  // desenha a gosma em (x, y) com raio r (unidades do jogo). o = { vx, poca, alfa, amp }
  function desenhar(ctx, x, y, r, t, o = {}) {
    const m = ctx.getTransform(), esc = Math.min(leve() ? 1.5 : 4, Math.hypot(m.a, m.b) || 1);
    const poca = !!o.poca, bw = r * (poca ? 2.5 : 2.9), bh = r * (poca ? 1.1 : 2.9);
    let wpx = Math.ceil(bw * esc), hpx = Math.ceil(bh * esc); const lim = Math.max(wpx, hpx) > TAM ? TAM / Math.max(wpx, hpx) : 1;
    wpx = Math.max(8, Math.floor(wpx * lim)); hpx = Math.max(8, Math.floor(hpx * lim));
    U.t.value = t; U.a.value = o.amp ?? (poca ? 0.06 : 0.11); U.f.value = 1;
    const v = o.vx || 0, est = Math.min(0.3, Math.abs(v) * 0.05); // voando rápido: estica um pouco para trás
    if (poca) { g.scale.set(r, r * 0.12, r * 0.62); g.rotation.set(0.75, 0, 0); g.position.set(0, -bh * 0.08, 0); }
    else { g.scale.set(r * (1 + est), r * (1 - est * 0.5), r); g.rotation.set(0, 0, 0); g.position.set(0, 0, 0); }
    centro.visible = !poca; for (const b of bolhas) { const d = b.userData, k = ((t * 0.01 * d.v + d.a) % 1); b.visible = !poca && !leve();
      b.position.set(Math.cos(d.a * 3) * d.r, -0.5 + k * 1.0, Math.sin(d.a * 3) * d.r * 0.6); b.scale.setScalar(d.s * (0.6 + k * 0.6)); }
    luz();
    cam.left = -bw / 2; cam.right = bw / 2; cam.top = bh / 2; cam.bottom = -bh / 2; cam.position.set(0, 0, 100); cam.updateProjectionMatrix();
    R.setViewport(0, 0, wpx, hpx); R.setScissor(0, 0, wpx, hpx); R.clear(); R.render(cena, cam);
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; const ga = ctx.globalAlpha; ctx.globalAlpha = ga * (o.alfa ?? 1);
    ctx.drawImage(glc, 0, TAM - hpx, wpx, hpx, x - bw / 2, y - bh / 2, bw, bh); ctx.globalAlpha = ga; ctx.imageSmoothingEnabled = sm;
    return true;
  }
  function aquecer() { try { luz(); R.setViewport(0, 0, 8, 8); R.setScissor(0, 0, 8, 8); R.render(cena, cam); } catch (e) {} }
  window.GOSMA3D = { desenhar, aquecer };
})();
