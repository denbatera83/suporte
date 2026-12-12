let rsLado = 0;
window.RS_PAD = { jogando: () => !rsVis('#inicio') && !rsVis('#fim'), prefere: '#sem-camera', olhar: 0,
  mover: (x, y) => { rsPad.tecla('ArrowUp', y < -0.45); const l = x < -0.5 ? -1 : x > 0.5 ? 1 : 0; if (l && l !== rsLado) rsPad.toque(l < 0 ? 'ArrowLeft' : 'ArrowRight'); rsLado = l; },
  botoes: { A: ' ', RT: 'w', X: 'w', LT: 'w', START: 'Escape' } };
