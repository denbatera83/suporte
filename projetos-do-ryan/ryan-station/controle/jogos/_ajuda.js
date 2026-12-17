const rsVis = s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; };
const rsJogando = () => document.body.classList.contains('jogando');
