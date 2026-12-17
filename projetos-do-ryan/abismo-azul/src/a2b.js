
// =================== CÉU, NUVENS, SOL E RAIOS DE LUZ DEBAIXO DA ÁGUA ===================
const CEU = { g: null, raios: [], nuvens: [] };
function montarCeu() { const g = new THREE.Group(); cena.add(g); CEU.g = g;
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(850, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uDia: U.dia },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vD; uniform float uDia; void main(){ float h = clamp(vD.y, 0.0, 1.0); vec3 dia = mix(vec3(0.75,0.9,0.97), vec3(0.18,0.5,0.88), pow(h, 0.6)); vec3 noite = mix(vec3(0.05,0.08,0.16), vec3(0.01,0.02,0.06), h); gl_FragColor = vec4(mix(noite, dia, uDia), 1.0); }' }));
  ceu.renderOrder = -10; g.add(ceu);
  const sol = new THREE.Sprite(new THREE.SpriteMaterial({ map: texCanvas(128, 128, (c, w) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.2, 'rgba(255,245,200,.9)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }), fog: false, depthWrite: false, transparent: true }));
  sol.scale.setScalar(140); sol.position.set(300, 520, 200); g.add(sol); CEU.sol = sol;
  if (BATATA) return;
  const tn = texCanvas(256, 128, (c) => { for (let i = 0; i < 26; i++) { const x = 30 + Math.random() * 196, y = 50 + Math.random() * 40, r = 18 + Math.random() * 34, gr = c.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 128); } });
  for (let i = 0; i < 16; i++) { const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: tn, fog: false, depthWrite: false, transparent: true, opacity: 0.9 })); const a = rnd(0, 6.28), r = rnd(250, 650); n.position.set(Math.cos(a) * r, rnd(110, 220), Math.sin(a) * r); n.scale.set(rnd(160, 300), rnd(60, 100), 1); g.add(n); CEU.nuvens.push(n); }
  // raios de sol debaixo da água
  const tr = texCanvas(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); const gx = c.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = gx; c.fillRect(0, 0, w, h); });
  for (let i = 0; i < (OPC.q > 0 ? 18 : 10); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ map: tr, color: 0xcff6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.scale.set(rnd(2, 6), rnd(30, 55), 1); m.rotation.z = rnd(-0.18, 0.18); m.userData = { fase: rnd(0, 6), ok: false }; cena.add(m); CEU.raios.push(m); } }
function tickCeu(dt, debaixo, dia, prof) { if (!CEU.g) return; const C = camera.position; CEU.g.position.set(C.x, 0, C.z); CEU.g.visible = !debaixo || JOG.dentro && !JOG.naOrca;
  for (const n of CEU.nuvens) { n.position.x += dt * 1.5; if (n.position.x > 650) n.position.x = -650; }
  const forca = debaixo ? 0.13 * dia * (1 - sstep(8, 70, prof)) : 0;
  for (const r of CEU.raios) { const u = r.userData, dx = r.position.x - C.x, dz = r.position.z - C.z; if (!u.ok || dx * dx + dz * dz > 45 * 45) { const a = rnd(0, 6.28), d = rnd(4, 40); r.position.set(C.x + Math.cos(a) * d, 0.2, C.z + Math.sin(a) * d); u.ok = true; }
    r.visible = forca > 0.005; if (!r.visible) continue; r.rotation.y = Math.atan2(C.x - r.position.x, C.z - r.position.z); r.material.opacity = forca * (0.55 + 0.45 * Math.sin(tempo * 0.6 + u.fase)); } }
