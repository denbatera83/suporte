import { world, system, ItemStack, EntityDamageCause } from "@minecraft/server";
/** @typedef {import("@minecraft/server").Player} Player */
// ABISMO AZUL para Minecraft — equipamentos de mergulho, submarino ORCA, sonar e os perigos do fundo do mar.
const ORCA = "ryan:orca", TORPEDO = "ryan:torpedo", MEDUSA = "ryan:medusa_lume", SERPENTE = "ryan:serpente_lanterna";
const NOMES = {
  "ryan:peixe_pipoca": "Peixe-pipoca", "ryan:peixe_lanterninha": "Peixe-lanterninha", "ryan:mordisco": "§cMordisco",
  "ryan:raia_vela": "Raia-vela", "ryan:medusa_lume": "§dMedusa-lume", "ryan:baleia_gentil": "§bBaleia-gentil",
  "ryan:serpente_lanterna": "§4§lSERPENTE-LANTERNA", "ryan:orca": "§fORCA",
};
const motor = new Map();       // jogador -> motor da ORCA ligado?
const nadadeira = new Map();   // jogador -> nadadeiras ligadas?
const espera = new Map();      // "jogador:item" -> tick em que pode usar de novo
const avisoSerpente = new Map();
const seguro = (nome, f) => { try { f(); } catch (e) { console.warn("[Abismo Azul] " + nome + ": " + e); } };
const barra = (j, txt) => { try { j.onScreenDisplay.setActionBar(txt); } catch (e) {} };
const efeito = (e, tipo, ticks, nivel = 0) => { try { e.addEffect(tipo, ticks, { amplifier: nivel, showParticles: false }); } catch (err) {} };
const som = (e, id, vol = 1, tom = 1) => { try { e.dimension.playSound(id, e.location, { volume: vol, pitch: tom }); } catch (err) {} };
const naAgua = e => { try { if (e.isInWater) return true; const b = e.dimension.getBlock(e.location); return !!b && b.typeId === "minecraft:water"; } catch (err) { return false; } };
function pode(j, item, ticks) {
  const k = j.id + ":" + item, agora = system.currentTick;
  if ((espera.get(k) || 0) > agora) return false;
  espera.set(k, agora + ticks); return true;
}
/** @param {Player} j */
function mao(j) { return j.selectedSlotIndex !== undefined ? j.selectedSlotIndex : /** @type {any} */ (j).selectedSlot; }
/** @param {Player} j */
function gastar(j) { // tira 1 item da mão
  const inv = /** @type {import("@minecraft/server").EntityInventoryComponent} */ (j.getComponent("minecraft:inventory")); if (!inv) return;
  const c = inv.container, slot = mao(j);
  const it = c.getItem(slot); if (!it) return;
  if (it.amount > 1) { it.amount -= 1; c.setItem(slot, it); } else c.setItem(slot);
}
function orcaDe(j) {
  const r = j.getComponent("minecraft:riding"); const e = r && r.entityRidingOn;
  return e && e.typeId === ORCA ? e : undefined;
}

// ---------------- usar os itens ----------------
world.afterEvents.itemUse.subscribe(({ source: j, itemStack }) => {
  if (!itemStack || j.typeId !== "minecraft:player") return;
  const id = itemStack.typeId; if (!id.startsWith("ryan:")) return;
  system.run(() => seguro("usar " + id, () => usar(j, id)));
});
function usar(j, id) {
  switch (id) {
    case "ryan:tanque_ar":
      if (!pode(j, id, 40)) return;
      efeito(j, "water_breathing", 20 * 180); som(j, "bucket.fill_water"); barra(j, "§bTanque de Ar: 3 minutos de oxigênio!"); break;
    case "ryan:lanterna_mar":
      if (!pode(j, id, 40)) return;
      efeito(j, "night_vision", 20 * 120); som(j, "random.click"); barra(j, "§eLanterna ligada: agora dá pra ver no escuro do fundo do mar!"); break;
    case "ryan:nadadeiras": {
      if (!pode(j, id, 10)) return;
      const on = !nadadeira.get(j.id); nadadeira.set(j.id, on); som(j, "random.click");
      barra(j, on ? "§aNadadeiras LIGADAS: nade (corra na água) para ir rápido!" : "§cNadadeiras desligadas"); break;
    }
    case "ryan:barra_nutritiva": gastar(j); efeito(j, "saturation", 2, 5); som(j, "random.burp"); barra(j, "§aNham! Barra Nutritiva."); break;
    case "ryan:peixe_pipoca_assado": gastar(j); efeito(j, "saturation", 2, 3); som(j, "random.burp"); barra(j, "§aNham! Peixe-pipoca assado."); break;
    case "ryan:kit_socorro": gastar(j); efeito(j, "instant_health", 1, 1); efeito(j, "regeneration", 20 * 8, 1); som(j, "random.levelup", 0.6, 1.6); barra(j, "§aCurado!"); break;
    case "ryan:kit_orca": {
      if (!naAgua(j)) { barra(j, "§eEntre na ÁGUA para montar a ORCA!"); return; }
      const d = j.getViewDirection(), p = j.location;
      j.dimension.spawnEntity(ORCA, { x: p.x + d.x * 3, y: p.y, z: p.z + d.z * 3 });
      gastar(j); som(j, "random.anvil_use", 0.6, 1.4); barra(j, "§bORCA montada! Toque nela (ou clique com o botão direito) para entrar."); break;
    }
    case "ryan:sonar": if (pode(j, id, 30)) sonar(j); break;
    case "ryan:manche": {
      const o = orcaDe(j); if (!o) { barra(j, "§eEntre na ORCA para usar o Manche!"); return; }
      if (!pode(j, id, 6)) return;
      const on = !motor.get(j.id); motor.set(j.id, on); som(o, "random.click", 1, on ? 1.4 : 0.8); break;
    }
    case "ryan:lancador": {
      const o = orcaDe(j); if (!o) { barra(j, "§eEntre na ORCA para lançar torpedos!"); return; }
      if (!pode(j, id, 14)) return;
      lancarTorpedo(j, o); break;
    }
    case "ryan:faca_mergulho": break;
    default: break;
  }
}
function sonar(j) {
  som(j, "note.pling", 1, 0.6);
  const perto = j.dimension.getEntities({ location: j.location, maxDistance: 64 }).filter(e => NOMES[e.typeId] && e.typeId !== ORCA);
  if (!perto.length) { j.sendMessage("§a[SONAR] §fNenhuma criatura num raio de 64 blocos."); barra(j, "§a[SONAR] tudo calmo..."); return; }
  const grupos = {};
  for (const e of perto) {
    const dx = e.location.x - j.location.x, dy = e.location.y - j.location.y, dz = e.location.z - j.location.z, dist = Math.round(Math.hypot(dx, dy, dz));
    const g = grupos[e.typeId] || (grupos[e.typeId] = { n: 0, dist: 999, dx: 0, dz: 0 });
    g.n++; if (dist < g.dist) { g.dist = dist; g.dx = dx; g.dz = dz; }
  }
  j.sendMessage("§a===== SONAR =====");
  for (const [tipo, g] of Object.entries(grupos).sort((a, b) => a[1].dist - b[1].dist)) j.sendMessage(`§f${NOMES[tipo]} §7x${g.n} §f- ${g.dist} blocos ${direcao(j, g.dx, g.dz)}`);
  if (grupos[SERPENTE]) { j.sendMessage("§c⚠ PERIGO! Tem uma SERPENTE-LANTERNA por perto. Fuja ou entre na ORCA!"); som(j, "note.bass", 1, 0.5); }
}
function direcao(j, dx, dz) { // seta em relação para onde o jogador olha
  const v = j.getViewDirection(), a = Math.atan2(dz, dx) - Math.atan2(v.z, v.x);
  const ang = ((a * 180 / Math.PI) % 360 + 540) % 360 - 180;
  if (Math.abs(ang) < 30) return "§a(na frente)"; if (Math.abs(ang) > 150) return "§e(atrás)"; return ang > 0 ? "§b(à direita)" : "§b(à esquerda)";
}

// ---------------- faca: dano extra ----------------
world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity: alvo }) => {
  if (!damagingEntity || damagingEntity.typeId !== "minecraft:player" || !alvo) return;
  const j = /** @type {Player} */ (damagingEntity);
  seguro("faca", () => {
    const inv = /** @type {import("@minecraft/server").EntityInventoryComponent} */ (j.getComponent("minecraft:inventory"));
    const it = inv && inv.container.getItem(mao(j));
    if (it && it.typeId === "ryan:faca_mergulho" && alvo.isValid()) alvo.applyDamage(5, { cause: EntityDamageCause.entityAttack, damagingEntity: j });
  });
});

// ---------------- ORCA: o submarino ----------------
// Dentro da ORCA: use o MANCHE para ligar/desligar o motor. Com o motor ligado ela vai para onde você OLHA. Agachar = sair.
system.runInterval(() => seguro("orca", tickOrca), 1);
function tickOrca() {
  for (const j of world.getAllPlayers()) {
    const o = orcaDe(j); if (!o) { motor.delete(j.id); continue; }
    const dentro = naAgua(o), on = !!motor.get(j.id);
    try { o.clearVelocity(); } catch (e) {}
    if (dentro && on) { const d = j.getViewDirection(), V = 0.42; o.applyImpulse({ x: d.x * V, y: d.y * V, z: d.z * V }); }
    else if (!dentro) o.applyImpulse({ x: 0, y: -0.3, z: 0 });
    try { o.setRotation({ x: 0, y: j.getRotation().y }); } catch (e) {}
    if (system.currentTick % 20 === 0) { efeito(j, "water_breathing", 60); efeito(j, "night_vision", 300); darManche(j); }
    if (system.currentTick % 5 === 0) {
      const prof = Math.max(0, Math.round(62 - o.location.y)), vida = o.getComponent("minecraft:health");
      barra(j, `§bORCA §f| motor ${on ? "§aLIGADO" : "§cDESLIGADO §7(use o Manche)"} §f| profundidade §e${prof}m §f| casco §a${vida ? Math.round(vida.currentValue) : "?"}`);
      if (on && dentro) try { o.dimension.spawnParticle("minecraft:basic_bubble_particle", { x: o.location.x, y: o.location.y + 0.6, z: o.location.z }); } catch (e) {}
    }
  }
}
/** @param {Player} j */
function darManche(j) { // quem entra na ORCA ganha o Manche e o Lança-torpedos
  const c = /** @type {import("@minecraft/server").EntityInventoryComponent} */ (j.getComponent("minecraft:inventory")).container;
  for (const [id, msg] of [["ryan:manche", "§aVocê ganhou o MANCHE da ORCA! Use ele para ligar o motor."], ["ryan:lancador", "§cVocê ganhou o LANÇA-TORPEDOS! Use para atirar mísseis."]]) {
    let tem = false;
    for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === id) { tem = true; break; } }
    if (!tem) { c.addItem(new ItemStack(id, 1)); barra(j, msg); }
  }
}

// ---------------- TORPEDOS (mísseis teleguiados) ----------------
const torpedos = new Map(); // id -> { e, idade, dir, orca, dono }
function lancarTorpedo(j, o) {
  const d = j.getViewDirection(), p = o.location;
  const saida = { x: p.x + d.x * 2.6, y: p.y + 0.4 + d.y * 2.6, z: p.z + d.z * 2.6 };
  const t = o.dimension.spawnEntity(TORPEDO, saida);
  try { t.setRotation({ x: 0, y: j.getRotation().y }); } catch (e) {}
  torpedos.set(t.id, { e: t, idade: 0, dir: { x: d.x, y: d.y, z: d.z }, orca: o.id, dono: j.id });
  som(o, "firework.launch", 1.5, 0.7); som(o, "mob.blaze.shoot", 0.8, 1.4);
  barra(j, "§c>>> TORPEDO LANÇADO! >>>");
}
system.runInterval(() => seguro("torpedos", tickTorpedos), 1);
function tickTorpedos() {
  for (const [id, tp] of torpedos) {
    const t = tp.e; tp.idade++;
    if (!t.isValid()) { torpedos.delete(id); continue; }
    const l = t.location, dim = t.dimension, agua = naAgua(t), vel = agua ? 0.9 : 0.6;
    // procura o monstro mais perto na frente e vira devagar para ele (teleguiado)
    if (tp.idade > 4) {
      let melhor, md = 22;
      for (const e of dim.getEntities({ location: l, maxDistance: 22, families: ["monster"] })) {
        const dx = e.location.x - l.x, dy = e.location.y + 0.5 - l.y, dz = e.location.z - l.z, dist = Math.hypot(dx, dy, dz) || 1;
        const frente = (dx * tp.dir.x + dy * tp.dir.y + dz * tp.dir.z) / dist;
        if (frente > 0.2 && dist < md) { md = dist; melhor = { x: dx / dist, y: dy / dist, z: dz / dist }; }
      }
      if (melhor) { const k = 0.18; tp.dir = norm({ x: tp.dir.x * (1 - k) + melhor.x * k, y: tp.dir.y * (1 - k) + melhor.y * k, z: tp.dir.z * (1 - k) + melhor.z * k }); }
    }
    if (!agua) tp.dir = norm({ x: tp.dir.x, y: tp.dir.y - 0.03, z: tp.dir.z }); // fora d'água ele cai um pouco
    try { t.clearVelocity(); t.applyImpulse({ x: tp.dir.x * vel, y: tp.dir.y * vel, z: tp.dir.z * vel }); } catch (e) {}
    if (tp.idade % 2 === 0) try { dim.spawnParticle(agua ? "minecraft:basic_bubble_particle" : "minecraft:basic_smoke_particle", l); } catch (e) {}
    // bateu?
    const prox = { x: l.x + tp.dir.x * 0.9, y: l.y + 0.2 + tp.dir.y * 0.9, z: l.z + tp.dir.z * 0.9 };
    let bloco = false;
    try { const b = dim.getBlock(prox); bloco = !!b && !b.isAir && !b.isLiquid && b.typeId !== "minecraft:water"; } catch (e) {}
    const alvo = tp.idade > 3 && dim.getEntities({ location: l, maxDistance: 1.8 })
      .some(o => o.id !== t.id && o.id !== tp.orca && o.id !== tp.dono && o.typeId !== TORPEDO && o.typeId !== "minecraft:item");
    if (bloco || alvo || tp.idade > 120) {
      t.remove(); torpedos.delete(id);
      dim.createExplosion(l, 2.6, { breaksBlocks: false, causesFire: false, allowUnderwater: true });
      for (const e of dim.getEntities({ location: l, maxDistance: 4, families: ["monster"] })) try { e.applyDamage(14); } catch (err) {}
      try { dim.spawnParticle("minecraft:huge_explosion_emitter", l); } catch (e) {}
    }
  }
}
const norm = v => { const n = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / n, y: v.y / n, z: v.z / n }; };
// ORCA sem ninguém fora d'água afunda devagar (não fica voando)
system.runInterval(() => seguro("orca parada", () => {
  for (const nome of ["overworld", "nether", "the_end"]) {
    let dim; try { dim = world.getDimension(nome); } catch (e) { continue; }
    for (const o of dim.getEntities({ type: ORCA })) {
      const r = /** @type {import("@minecraft/server").EntityRideableComponent} */ (o.getComponent("minecraft:rideable")); if (r && r.getRiders().length) continue;
      try { o.clearVelocity(); if (!naAgua(o)) o.applyImpulse({ x: 0, y: -0.4, z: 0 }); } catch (e) {}
    }
  }
}), 5);

// ---------------- nadadeiras: impulso ao nadar ----------------
system.runInterval(() => seguro("nadadeiras", () => {
  for (const j of world.getAllPlayers()) {
    if (!nadadeira.get(j.id) || orcaDe(j) || !naAgua(j)) continue;
    if (!(j.isSwimming || j.isSprinting)) continue;
    const d = j.getViewDirection(); j.applyKnockback(d.x, d.z, 0.55, d.y * 0.45);
  }
}), 4);

// ---------------- medusa queima ----------------
system.runInterval(() => seguro("medusa", () => {
  for (const j of world.getAllPlayers()) {
    if (orcaDe(j)) continue;
    const m = j.dimension.getEntities({ type: MEDUSA, location: j.location, maxDistance: 1.8 });
    if (m.length) { efeito(j, "poison", 60); j.applyDamage(1); barra(j, "§dAi! A Medusa-lume queimou você!"); }
  }
}), 10);

// ---------------- a serpente ruge e avisa ----------------
system.runInterval(() => seguro("serpente", () => {
  for (const j of world.getAllPlayers()) {
    const s = j.dimension.getEntities({ type: SERPENTE, location: j.location, maxDistance: 48, closest: 1 })[0];
    if (!s) continue;
    const dist = Math.round(Math.hypot(s.location.x - j.location.x, s.location.y - j.location.y, s.location.z - j.location.z));
    if ((avisoSerpente.get(j.id) || 0) > system.currentTick) continue;
    avisoSerpente.set(j.id, system.currentTick + (dist < 20 ? 100 : 200));
    som(s, "mob.ravager.roar", 4, 0.45); som(s, "mob.elderguardian.curse", 1, 0.5);
    barra(j, dist < 20 ? `§4§l⚠ A SERPENTE-LANTERNA ESTÁ VINDO! (${dist} blocos)` : `§c⚠ Algo ENORME está por perto... (${dist} blocos)`);
    if (dist < 20) j.runCommandAsync("camerashake add @s 0.4 1.2 positional").catch(() => {});
  }
}), 20);

// ---------------- boas-vindas ----------------
world.afterEvents.playerSpawn.subscribe(({ player: j, initialSpawn }) => {
  if (!initialSpawn) return;
  system.runTimeout(() => seguro("ola", () => {
    j.sendMessage("§b~~~ ABISMO AZUL ativado! ~~~");
    j.sendMessage("§fCriaturas novas nos oceanos. Digite §e/function abismo §fpara ganhar o kit de mergulho (precisa de comandos ativados).");
    j.sendMessage("§fNa ORCA: use o §eMANCHE §fpara ligar o motor, o §cLANÇA-TORPEDOS §fpara atirar mísseis, §eOLHE §fpara onde quer ir, §eAGACHE §fpara sair.");
  }), 60);
});
