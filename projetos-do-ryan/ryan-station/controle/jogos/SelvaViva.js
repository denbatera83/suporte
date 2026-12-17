let rsArma = 0;
window.RS_PAD = { jogando: () => !!document.pointerLockElement && rsJogando(),
  botoes: { A: ' ', B: 'e', X: 'mouse0', RT: 'mouse0', Y: d => { if (d) { rsArma ^= 1; rsPad.toque(rsArma ? '2' : '1'); } }, LB: 'r', RB: 'r', LS: 'Shift', LT: 'Shift', START: 'pausa' } };
