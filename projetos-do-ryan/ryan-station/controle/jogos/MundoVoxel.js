let rsBloco = 0; const rsTroca = n => d => { if (d) { rsBloco = (rsBloco + n + 5) % 5; rsPad.toque(String(rsBloco + 1)); } };
window.RS_PAD = { jogando: () => true, travar: true, olhar: 600,
  botoes: { A: ' ', B: 'Shift', RT: 'mouse0', X: 'mouse0', LT: 'mouse2', Y: 'mouse2', LB: rsTroca(-1), RB: rsTroca(1) } };
