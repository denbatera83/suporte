/* =====================================================================
   RYAN OS — ligando o sistema
   ===================================================================== */
(async function ligar() {
  // computador fraco? liga o modo batata sozinho na primeira vez
  if (CFG.batata === null) {
    const fraco = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory && navigator.deviceMemory <= 2);
    CFG.batata = !!fraco; salvarCfg();
    if (fraco) setTimeout(() => aviso('Este computador parece fraquinho: liguei o modo batata para ficar rápido. Dá para desligar na batata da barra de baixo.', 'info', 8000), 1500);
  }
  document.body.classList.toggle('batata', !!CFG.batata);
  $('#b-iniciar').innerHTML = ic('logo') + '<span>RD Gamer</span>';
  $('#b-iniciar').onclick = () => alternarMenu();
  $('#b-batata').innerHTML = ic('batata');
  $('#b-batata').onclick = () => mudarBatata(!CFG.batata);
  $('#b-cheia').onclick = alternarTelaCheia;
  $('#b-drive').onclick = () => { if (FS.raiz) abrirApp('pendrive'); else if (!FS.api) avisoNavegador(); else if (FS.salvo) continuarPendrive(); else escolherPendrive(); };
  $('#b-pad').onclick = () => abrirApp('ajuda');
  $('#relogio').onclick = () => aviso(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 'info', 3000);
  mudarBatata(CFG.batata, true);
  document.dispatchEvent(new Event('fullscreenchange'));
  montarMesa();
  relogio(); setInterval(relogio, 10000);
  atualizarDrive(); atualizarPadBandeja();
  await desenharFundo();
  const r = await lembrarPendrive();
  await espera(CFG.batata ? 150 : 700);
  const entrada = typeof telaEntrada === 'function' ? telaEntrada() : null; // logo RD, musiquinha e senha
  const boot = $('#boot'); boot.classList.add('some'); setTimeout(() => boot.remove(), 450);
  if (entrada) await entrada;
  else aviso(`Olá, ${CFG.nome || 'Ryan'}! Bem-vindo ao RD Gamer.`, 'ok', 3500);
  if (!FS.api) setTimeout(avisoNavegador, 600);
  else if (r === 'pedir') aviso(`Quer continuar com o pendrive "${FS.salvo.name}"?`, 'info', 15000, [['Continuar', () => continuarPendrive(), 'pri'], ['Agora não', () => {}]]);
  else if (r === 'nada') aviso('Dica: abra "Meu Pendrive" para ver os seus arquivos de verdade.', 'info', 6000);
  try { if (navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) ligarPad(); } catch (e) {}
  window.__ryanos = { FS, CFG, JANS, PAD, ligarPad, abrirApp, abrirArquivo, calcular, corHTML, MODELOS, idbGet, idbSet, usarRaiz, lembrarPendrive, procurar, jogoDoArquivo, ehJogo };
})();
