/* =====================================================================
   RYAN OS — ao ligar: musiquinha "tan tan tan tan tum", logo RD e a tela
   de entrar com e-mail e senha (na 1ª vez: criar a conta).
   A conta fica só no pendrive (a senha é guardada embaralhada).
   É uma senha de brincadeira: ela não tranca os arquivos do pendrive.
   ===================================================================== */
async function senhaHash(senha, sal) {
  const dados = new TextEncoder().encode(sal + '|' + senha);
  try { if (crypto.subtle) return [...new Uint8Array(await crypto.subtle.digest('SHA-256', dados))].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) {}
  let a = 0x811c9dc5; for (const x of dados) { a ^= x; a = Math.imul(a, 16777619) >>> 0; } return 'f' + a.toString(16);
}
const ABERTURA = { tocou: false };
// tan tan tan tan tum
function tocarAbertura() {
  if (ABERTURA.tocou || CFG.sons === false) return Promise.resolve(false);
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const toca = () => {
      if (ABERTURA.tocou) return; ABERTURA.tocou = true;
      const t0 = ac.currentTime + 0.05, saida = ac.createGain(); saida.gain.value = 0.5; saida.connect(ac.destination);
      const nota = (f, t, dur, vol, tipo) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = tipo; o.frequency.value = f; o.connect(g); g.connect(saida);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.start(t); o.stop(t + dur + 0.05);
      };
      // vuuum: serra subindo com filtro abrindo
      const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t0); o.frequency.exponentialRampToValueAtTime(1100, t0 + 0.75);
      fl.type = 'lowpass'; fl.Q.value = 8; fl.frequency.setValueAtTime(250, t0); fl.frequency.exponentialRampToValueAtTime(4200, t0 + 0.75);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
      o.connect(fl); fl.connect(g); g.connect(saida); o.start(t0); o.stop(t0 + 0.9);
      const pum = t0 + 0.78, b = ac.createOscillator(), bg = ac.createGain(); // batida grave
      b.frequency.setValueAtTime(120, pum); b.frequency.exponentialRampToValueAtTime(42, pum + 0.35);
      bg.gain.setValueAtTime(0.6, pum); bg.gain.exponentialRampToValueAtTime(0.0001, pum + 0.45); b.connect(bg); bg.connect(saida); b.start(pum); b.stop(pum + 0.5);
      [110, 164.8, 220, 329.6].forEach((f, i) => nota(f, pum, 1.6, i < 2 ? 0.16 : 0.1, 'square')); // acorde forte
      [1318.5, 1760, 2637].forEach((f, i) => nota(f, pum + 0.06 + i * 0.09, 0.35, 0.07, 'triangle')); // brilhinhos
      setTimeout(() => ac.close().catch(() => {}), 3000);
    };
    if (ac.state === 'running') { toca(); return Promise.resolve(true); }
    return Promise.race([ac.resume().then(() => { if (ac.state === 'running') { toca(); return true; } return false; }), espera(300).then(() => false)]);
  } catch (e) { return Promise.resolve(false); }
}

function telaEntrada() {
  if (window.__testeSemEntrada) return null;
  return new Promise(resolve => {
    const fundo = h('div', { id: 'entrada' });
    const logo = h('div', { class: 'ent-logo', html: '<div class="rgb-cx"><div class="rgb-logo"><b>RD</b></div></div><small>RD Gamer</small>' });
    const cartao = h('div', { class: 'ent-cartao', hidden: true });
    const hora = h('div', { class: 'ent-hora' });
    const bDesl = bt('desligar', 'Desligar', () => desligar(), 'ent-desl');
    fundo.append(logo, cartao, hora, bDesl);
    document.body.append(fundo);
    const atrasdo = ['#mesa', '#barra', '#janelas'].map(s => $(s)).filter(Boolean);
    atrasdo.forEach(e => e.inert = true);
    const relog = () => { const d = new Date(); hora.innerHTML = `<b>${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b><span>${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>`; };
    relog(); const tRel = setInterval(relog, 10000);
    tocarAbertura();
    const campo = (id, rot, tipo, extra = {}) => {
      const i = h('input', Object.assign({ id, class: 'campo', type: tipo, autocomplete: 'off', spellcheck: 'false' }, extra));
      return [i, h('label', { class: 'ent-campo', for: id }, h('span', { text: rot }), i)];
    };
    const erro = h('div', { class: 'ent-erro', role: 'alert' });
    const olho = inp => { const b = h('button', { class: 'ent-olho', type: 'button', title: 'Mostrar a senha', 'aria-label': 'Mostrar a senha', html: si('olho') }); b.onclick = () => { inp.type = inp.type === 'password' ? 'text' : 'password'; b.classList.toggle('on', inp.type === 'text'); inp.focus(); }; return b; };
    function pronto() {
      clearInterval(tRel);
      tocarAbertura(); // se o navegador não deixou tocar antes, toca agora
      fundo.classList.add('saindo');
      atrasdo.forEach(e => e.inert = false);
      setTimeout(() => fundo.remove(), CFG.batata ? 50 : 450);
      resolve(true);
    }
    function criar() {
      cartao.innerHTML = ''; erro.textContent = '';
      const [iNome, lNome] = campo('ent-nome', 'Seu nome', 'text', { maxlength: 30 });
      const [iEmail, lEmail] = campo('ent-email', 'E-mail', 'email', { placeholder: 'ex.: ryan@email.com', maxlength: 80 });
      const [iSenha, lSenha] = campo('ent-senha', 'Senha (pelo menos 4 letras ou números)', 'password', { maxlength: 60 });
      const [iSenha2, lSenha2] = campo('ent-senha2', 'Repita a senha', 'password', { maxlength: 60 });
      const [iDica, lDica] = campo('ent-dica', 'Dica para lembrar a senha (opcional)', 'text', { maxlength: 60 });
      lSenha.append(olho(iSenha));
      iNome.value = CFG.nome || 'Ryan';
      const bCriar = bt('check', 'Criar conta', null, 'pri');
      cartao.append(h('h2', { text: 'Criar sua conta' }), h('p', { class: 'ent-sub', text: 'Igual a um computador de verdade: depois você entra com o seu e-mail e a sua senha.' }),
        lNome, lEmail, lSenha, lSenha2, lDica, erro, bCriar);
      const vai = async () => {
        const nome = iNome.value.trim(), email = iEmail.value.trim().toLowerCase(), s = iSenha.value;
        if (!nome) return falha('Escreva o seu nome.', iNome);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return falha('Esse e-mail não parece certo. Ele precisa ter @ e ponto, assim: ryan@email.com', iEmail);
        if (s.length < 4) return falha('A senha precisa ter pelo menos 4 letras ou números.', iSenha);
        if (s !== iSenha2.value) return falha('As duas senhas não são iguais. Escreva de novo.', iSenha2);
        if (iDica.value && iDica.value.toLowerCase().includes(s.toLowerCase())) return falha('A dica não pode ter a própria senha dentro!', iDica);
        const sal = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
        CFG.conta = { nome, email, sal, hash: await senhaHash(s, sal), dica: iDica.value.trim(), criada: Date.now() };
        CFG.nome = nome; salvarCfg();
        aviso(`Conta criada! Da próxima vez, entre com ${email} e a sua senha.`, 'ok', 6000);
        pronto();
      };
      bCriar.onclick = vai;
      cartao.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); const l = [iNome, iEmail, iSenha, iSenha2, iDica], i = l.indexOf(e.target); if (i < l.length - 1 && !l[i + 1].value) l[i + 1].focus(); else vai(); } });
      mostrarCartao(iEmail);
    }
    function entrar() {
      const c = CFG.conta; cartao.innerHTML = ''; erro.textContent = '';
      let erros = 0;
      const [iSenha, lSenha] = campo('ent-senha', 'Senha', 'password', { maxlength: 60, placeholder: 'Digite a sua senha' });
      lSenha.append(olho(iSenha));
      const bEntrar = bt('prox', 'Entrar', null, 'pri');
      const esqueci = h('button', { class: 'ent-link', type: 'button', text: 'Esqueci a senha' });
      cartao.append(h('div', { class: 'ent-avatar', text: (c.nome || 'R').trim()[0].toUpperCase() }), h('h2', { text: c.nome }), h('div', { class: 'ent-email', text: c.email }), lSenha, erro, bEntrar, esqueci);
      const vai = async () => {
        if (!iSenha.value) return falha('Digite a sua senha.', iSenha);
        if (await senhaHash(iSenha.value, c.sal) === c.hash) { pronto(); aviso(`Olá, ${c.nome}! Bem-vindo de volta.`, 'ok', 3500); return; }
        erros++; iSenha.value = '';
        falha('Senha errada. Tente de novo.' + (erros >= 2 && c.dica ? ` Dica: ${c.dica}` : ''), iSenha);
      };
      bEntrar.onclick = vai;
      iSenha.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); vai(); } });
      esqueci.onclick = async () => {
        const v = await dialogo({ titulo: 'Esqueceu a senha?', icone: 'info', texto: (c.dica ? `A sua dica é: "${c.dica}". ` : 'Você não escreveu uma dica. ') + 'Se não lembrar mesmo, dá para criar uma conta nova. Os seus arquivos do pendrive continuam lá, nada é apagado.', botoes: [{ t: 'Criar conta nova', v: 'nova' }, { t: 'Vou tentar de novo', v: false, pri: true }] });
        if (v === 'nova' && await confirmar('Criar conta nova?', 'O e-mail e a senha antigos vão ser trocados pelos novos. Os arquivos do pendrive não mudam.', 'Criar conta nova')) { CFG.conta = null; salvarCfg(); criar(); }
        else iSenha.focus();
      };
      mostrarCartao(iSenha);
    }
    function falha(t, foco) {
      erro.textContent = t;
      cartao.classList.remove('treme'); void cartao.offsetWidth; cartao.classList.add('treme');
      if (foco) foco.focus();
    }
    function mostrarCartao(foco) {
      fundo.classList.add('com-cartao'); cartao.hidden = false;
      setTimeout(() => foco && foco.focus(), CFG.batata ? 0 : 350);
    }
    setTimeout(() => { if (CFG.conta && CFG.conta.hash) entrar(); else criar(); }, CFG.batata ? 900 : 2300);
  });
}
