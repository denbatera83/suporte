// ===== NEVE NEGRA (Último Abrigo 2): neve radioativa + colossos por cima do mundo do O Alerta =====
(() => {
  const RLG = new THREE.Clock();
  // neve preta/esverdeada caindo
  const NFL = 650, posN = new Float32Array(NFL * 3), velN = [];
  for (let i = 0; i < NFL; i++) { posN[i * 3] = rnd(-40, 40); posN[i * 3 + 1] = rnd(0, 40); posN[i * 3 + 2] = rnd(-40, 40); velN.push(rnd(2, 5)); }
  const geoN = new THREE.BufferGeometry(); geoN.setAttribute('position', new THREE.BufferAttribute(posN, 3));
  const neve = new THREE.Points(geoN, new THREE.PointsMaterial({ color: 0xcdd8c2, size: 0.17, transparent: true, opacity: 0.92, depthWrite: false })); neve.frustumCulled = false; neve.renderOrder = 2; cena.add(neve);
  const NG = 140, posG = new Float32Array(NG * 3); for (let i = 0; i < NG; i++) { posG[i * 3] = rnd(-40, 40); posG[i * 3 + 1] = rnd(0, 40); posG[i * 3 + 2] = rnd(-40, 40); }
  const geoG = new THREE.BufferGeometry(); geoG.setAttribute('position', new THREE.BufferAttribute(posG, 3));
  const neveV = new THREE.Points(geoG, new THREE.PointsMaterial({ color: 0x7dff8a, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false })); neveV.frustumCulled = false; cena.add(neveV);
  // colossos no horizonte, atrás da escola
  const COL = [];
  function colosso(x, z, alt) { const g = new THREE.Group(); g.position.set(x, 0, z); cena.add(g); const cor = new THREE.MeshBasicMaterial({ color: 0x05080a, fog: true });
    const box = (w, h, d, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cor); m.position.y = y; g.add(m); return m; };
    box(3.2, alt * 0.6, 2.6, alt * 0.35); const peito = box(4, alt * 0.3, 3, alt * 0.72); peito.rotation.x = 0.1;
    const cab = new THREE.Group(); cab.position.set(0, alt * 0.95, 0.3); cab.rotation.z = 0.15; g.add(cab); cab.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, alt * 0.22, 1.6), cor));
    const olhos = []; for (let k = 0; k < 5; k++) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.14), new THREE.MeshBasicMaterial({ color: 0x6dff7a, fog: false })); o.position.set(rnd(-0.5, 0.5), rnd(-0.6, 0.6), 0.85); cab.add(o); olhos.push(o); }
    const bracos = []; for (const sgn of [-1, 1]) { const b = new THREE.Group(); b.position.set(sgn * 2.5, alt * 0.74, 0); b.rotation.z = sgn * 0.3; g.add(b); const bb = new THREE.Mesh(new THREE.BoxGeometry(0.6, alt * 0.6, 0.6), cor); bb.position.y = -alt * 0.3; b.add(bb); bracos.push(b); }
    const pernas = []; for (const sgn of [-1, 1]) { const pn = box(1, alt * 0.45, 1, alt * 0.22); pn.position.x = sgn * 0.85; pernas.push(pn); }
    COL.push({ g, olhos, bracos, pernas, base: alt * 0.22, fase: rnd(0, 6), vx: rnd(-0.2, 0.2) }); return g; }
  colosso(-42, -95, 36); colosso(58, -130, 48); colosso(-85, -65, 42); colosso(95, -45, 40); colosso(0, -150, 52);
  const tint = document.getElementById('neve-tint');
  const laFora = () => { try { return mundoAtual === 'escola' && grama.visible === true; } catch (e) { return false; } };
  function tick() { requestAnimationFrame(tick); const dt = Math.min(0.05, RLG.getDelta()), t = performance.now() / 1000, cx = camera.position.x, cz = camera.position.z;
    const mover = (geo, arr) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - (arr ? arr[i] : 3.5) * dt; if (y < 0) { y = rnd(22, 40); p.setX(i, cx + rnd(-30, 30)); p.setZ(i, cz + rnd(-30, 30)); } p.setY(i, y); } p.needsUpdate = true; };
    const ligado = laFora(); neve.visible = neveV.visible = ligado;
    if (ligado) { mover(geoN, velN); mover(geoG, null); cena.fog.color.lerp(lin(0x0b150e), 0.05); }
    for (const c of COL) { c.g.visible = ligado; if (!ligado) continue; c.fase += dt * 0.3; c.g.position.x += c.vx * dt; c.pernas[0].position.y = c.base + Math.max(0, Math.sin(c.fase)) * 0.5; c.pernas[1].position.y = c.base + Math.max(0, Math.sin(c.fase + Math.PI)) * 0.5; c.bracos.forEach((b, k) => b.rotation.x = Math.sin(c.fase + k * Math.PI) * 0.2); const br = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + c.fase)); c.olhos.forEach(o => o.material.color.setRGB(br * 0.4, br, br * 0.45)); }
    if (tint) tint.style.opacity = ligado ? 0.6 : 0;
  }
  tick();
})();
