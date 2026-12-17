window.RS_PAD = { jogando: () => { const E = window.__jogo && __jogo.EST; return !!E && E.controle && !E.pausado; },
  mover: (x, y) => { const E = window.__jogo && __jogo.ENT; if (!E) return; E.x = x; E.z = -y; E.pad = Math.hypot(x, y) > 0.1; },
  olhar: (dx, dy) => __jogo.girar(dx, dy), olharVel: 300,
  botoes: { A: ' ', X: 'e', B: 'e', RT: 'Shift', LS: 'Shift', LT: 'Shift', START: 'Escape' } };
