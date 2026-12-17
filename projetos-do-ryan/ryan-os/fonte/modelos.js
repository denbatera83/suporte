/* =====================================================================
   RYAN OS — modelos prontos do Criador de HTML
   ===================================================================== */
const MODELOS = {
  branco: { nome: 'Página em branco', ic: 'novoArq', arquivo: 'Minha página.html', codigo: () => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Minha página</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      padding: 20px;
    }
  </style>
</head>
<body>
  <h1>Olá!</h1>
  <p>Escreva aqui.</p>
</body>
</html>
` },

  site: { nome: 'Meu site', ic: 'casa', arquivo: 'Meu site.html', codigo: () => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>O site do ${CFG.nome || 'Ryan'}</title>
  <style>
    /* Aqui ficam as cores e as letras. Troque as cores e veja o que muda! */
    body {
      margin: 0;
      font-family: Arial, sans-serif;
      background: #0b1433;
      color: white;
    }
    header {
      padding: 40px 20px;
      text-align: center;
      background: linear-gradient(135deg, #2f6fe0, #8a4dff);
    }
    h1 {
      font-size: 42px;
      margin: 0;
    }
    .lua {
      width: 110px;
      height: 110px;
      margin: 20px auto 0;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, white, #b9c0cf);
      box-shadow: 0 0 40px #8fb3ff;
    }
    .cartao {
      max-width: 600px;
      margin: 20px auto;
      padding: 20px;
      border-radius: 16px;
      background: #18224a;
    }
    li {
      margin: 8px 0;
      font-size: 18px;
    }
    button {
      font-size: 20px;
      padding: 12px 24px;
      border: none;
      border-radius: 12px;
      background: #ffc83d;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <header>
    <h1>Olá! Eu sou o ${CFG.nome || 'Ryan'}</h1>
    <p>Bem-vindo ao meu site!</p>
    <div class="lua"></div>
  </header>

  <div class="cartao">
    <h2>Coisas que eu gosto</h2>
    <!-- Escreva aqui as coisas que você gosta -->
    <ul>
      <li>Jogar videogame</li>
      <li>Criar jogos</li>
      <li>Explorar o espaço</li>
    </ul>
  </div>

  <div class="cartao">
    <h2>Aperte o botão</h2>
    <button onclick="surpresa()">Clique aqui!</button>
    <p id="mensagem"></p>
  </div>

  <script>
    // Troque as frases desta lista!
    const frases = [
      'Você é demais!',
      'Vamos para a Lua!',
      'Hoje é dia de criar!',
      'Programar é um superpoder!'
    ];

    function surpresa() {
      const n = Math.floor(Math.random() * frases.length);
      document.getElementById('mensagem').textContent = frases[n];
      const cor = Math.floor(Math.random() * 360);
      document.body.style.background = 'hsl(' + cor + ', 50%, 20%)';
    }
  </script>
</body>
</html>
` },

  jogo: { nome: 'Meu jogo', ic: 'controle', arquivo: 'Meu jogo.html', codigo: () => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Pega-Estrelas</title>
  <style>
    body {
      margin: 0;
      background: #050816;
      overflow: hidden;
      font-family: Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
    }
    canvas {
      max-width: 100%;
      max-height: 100%;
      background: linear-gradient(#0b1433, #22305e);
    }
    #placar {
      position: fixed;
      top: 10px;
      left: 14px;
      color: white;
      font-size: 22px;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div id="placar"></div>
  <canvas id="tela" width="800" height="500"></canvas>

  <script>
    // ===== PEGA-ESTRELAS =====
    // Ande com as setas (ou A e D), com o mouse ou com o controle.
    // Pegue as estrelas amarelas e fuja das pedras!

    const tela = document.getElementById('tela');
    const pincel = tela.getContext('2d');

    // Mude estes números para deixar o jogo do seu jeito
    let velocidade = 7;          // velocidade do robô
    let chanceDePedra = 0.3;     // 0 = sem pedras, 1 = só pedras
    let vidasNoComeco = 3;

    let pontos = 0;
    let vidas = vidasNoComeco;
    let fim = false;
    let coisas = [];
    const robo = { x: 400, y: 440 };
    const teclas = {};

    addEventListener('keydown', function (e) {
      teclas[e.key] = true;
      if (fim && (e.key === ' ' || e.key === 'Enter')) recomecar();
    });
    addEventListener('keyup', function (e) { teclas[e.key] = false; });
    tela.addEventListener('mousemove', function (e) {
      const r = tela.getBoundingClientRect();
      robo.x = (e.clientX - r.left) * tela.width / r.width;
    });
    tela.addEventListener('click', function () { if (fim) recomecar(); });

    function recomecar() {
      pontos = 0;
      vidas = vidasNoComeco;
      coisas = [];
      fim = false;
    }

    function criarCoisa() {
      coisas.push({
        x: 20 + Math.random() * (tela.width - 40),
        y: -20,
        vel: 2 + Math.random() * 3 + pontos / 15,
        pedra: Math.random() < chanceDePedra
      });
    }

    function desenharEstrela(x, y, r) {
      pincel.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = i * Math.PI / 5 - Math.PI / 2;
        const raio = i % 2 === 0 ? r : r / 2.2;
        pincel.lineTo(x + Math.cos(ang) * raio, y + Math.sin(ang) * raio);
      }
      pincel.closePath();
      pincel.fillStyle = '#ffd84a';
      pincel.fill();
    }

    function desenharRobo() {
      const x = robo.x, y = robo.y;
      pincel.fillStyle = '#8fb3ff';                     // corpo
      pincel.fillRect(x - 30, y - 20, 60, 30);
      pincel.fillStyle = 'white';                       // olhos
      pincel.fillRect(x - 18, y - 13, 10, 10);
      pincel.fillRect(x + 8, y - 13, 10, 10);
      pincel.fillStyle = '#333';                        // rodas
      pincel.beginPath();
      pincel.arc(x - 18, y + 14, 8, 0, 7);
      pincel.arc(x + 18, y + 14, 8, 0, 7);
      pincel.fill();
      pincel.strokeStyle = '#ffc83d';                   // antena
      pincel.lineWidth = 3;
      pincel.beginPath();
      pincel.moveTo(x, y - 20);
      pincel.lineTo(x, y - 34);
      pincel.stroke();
    }

    function lerControle() {
      const controles = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const c of controles) {
        if (!c) continue;
        if (Math.abs(c.axes[0]) > 0.2) robo.x += c.axes[0] * velocidade * 1.5;
        if (c.buttons[14] && c.buttons[14].pressed) robo.x -= velocidade;
        if (c.buttons[15] && c.buttons[15].pressed) robo.x += velocidade;
        if (fim && c.buttons[0] && c.buttons[0].pressed) recomecar();
      }
    }

    function passo() {
      if (teclas['ArrowLeft'] || teclas['a']) robo.x -= velocidade;
      if (teclas['ArrowRight'] || teclas['d']) robo.x += velocidade;
      lerControle();
      robo.x = Math.max(30, Math.min(tela.width - 30, robo.x));

      if (!fim) {
        if (Math.random() < 0.035) criarCoisa();
        for (const c of coisas) {
          c.y += c.vel;
          const pegou = Math.abs(c.x - robo.x) < 40 && Math.abs(c.y - robo.y) < 30;
          if (pegou) {
            c.y = 9999;
            if (c.pedra) {
              vidas = vidas - 1;
              if (vidas <= 0) fim = true;
            } else {
              pontos = pontos + 1;
            }
          }
        }
        coisas = coisas.filter(function (c) { return c.y < tela.height + 30; });
      }

      pincel.clearRect(0, 0, tela.width, tela.height);
      pincel.fillStyle = '#9aa0ab';                      // chão da Lua
      pincel.fillRect(0, 462, tela.width, 38);
      for (const c of coisas) {
        if (c.pedra) {
          pincel.fillStyle = '#7a5a46';
          pincel.beginPath();
          pincel.arc(c.x, c.y, 16, 0, 7);
          pincel.fill();
        } else {
          desenharEstrela(c.x, c.y, 16);
        }
      }
      desenharRobo();

      document.getElementById('placar').textContent = 'Estrelas: ' + pontos + '    Vidas: ' + vidas;

      if (fim) {
        pincel.fillStyle = 'rgba(0, 0, 0, 0.6)';
        pincel.fillRect(0, 0, tela.width, tela.height);
        pincel.fillStyle = 'white';
        pincel.textAlign = 'center';
        pincel.font = 'bold 40px Arial';
        pincel.fillText('Fim de jogo! ' + pontos + ' estrelas', tela.width / 2, 230);
        pincel.font = '22px Arial';
        pincel.fillText('Aperte Espaço ou clique para jogar de novo', tela.width / 2, 280);
      }
      requestAnimationFrame(passo);
    }
    passo();
  </script>
</body>
</html>
` },

  desenho: { nome: 'Meu desenho animado', ic: 'play', arquivo: 'Meu desenho animado.html', codigo: () => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>O robô Bip vai para a Lua</title>
  <style>
    body {
      margin: 0;
      background: black;
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
    }
    canvas {
      max-width: 100%;
      max-height: 100%;
    }
  </style>
</head>
<body>
  <canvas id="tela" width="800" height="450"></canvas>

  <script>
    // ===== O ROBÔ BIP VAI PARA A LUA =====
    // Cada cena tem um tempo final (em segundos) e uma fala.
    // Troque as falas, as cores e os tempos para fazer a SUA história!

    const cenas = [
      { ate: 4,  fala: 'Oi! Eu sou o Bip!' },
      { ate: 8,  fala: 'Hoje eu vou para a Lua!' },
      { ate: 11, fala: '3... 2... 1...' },
      { ate: 16, fala: 'Lá vou eeeeeu!' },
      { ate: 22, fala: 'Cheguei! Olha a Terra lá longe!' }
    ];
    const corDoBip = '#8fb3ff';
    const corDoCeu = '#5ec8ff';
    const corDoFoguete = '#ff5a5a';

    const tela = document.getElementById('tela');
    const p = tela.getContext('2d');
    let inicio = performance.now();

    function bip(x, y, pulo, tchau) {
      y = y - pulo;
      p.fillStyle = corDoBip;
      p.fillRect(x - 25, y - 50, 50, 45);              // corpo
      p.fillRect(x - 20, y - 85, 40, 32);              // cabeça
      p.fillStyle = 'white';
      p.fillRect(x - 13, y - 77, 10, 10);              // olhos
      p.fillRect(x + 3, y - 77, 10, 10);
      p.fillStyle = '#222';
      p.fillRect(x - 10, y - 74, 5, 5);
      p.fillRect(x + 6, y - 74, 5, 5);
      p.strokeStyle = '#ffc83d';                        // antena
      p.lineWidth = 3;
      p.beginPath(); p.moveTo(x, y - 85); p.lineTo(x, y - 100); p.stroke();
      p.fillStyle = '#ffc83d';
      p.beginPath(); p.arc(x, y - 102, 5, 0, 7); p.fill();
      p.strokeStyle = corDoBip;                         // braços
      p.lineWidth = 7;
      p.beginPath(); p.moveTo(x - 25, y - 40); p.lineTo(x - 40, y - 20); p.stroke();
      p.beginPath(); p.moveTo(x + 25, y - 40);
      if (tchau) p.lineTo(x + 42, y - 70 + Math.sin(performance.now() / 120) * 8);
      else p.lineTo(x + 40, y - 20);
      p.stroke();
      p.fillStyle = '#555';                             // pés
      p.fillRect(x - 22, y - 5, 16, 8);
      p.fillRect(x + 6, y - 5, 16, 8);
    }

    function foguete(x, y, fogo) {
      if (fogo) {
        p.fillStyle = '#ffb000';
        p.beginPath(); p.moveTo(x - 18, y + 60); p.lineTo(x, y + 100 + Math.random() * 30); p.lineTo(x + 18, y + 60); p.fill();
      }
      p.fillStyle = 'white';
      p.fillRect(x - 25, y - 40, 50, 100);
      p.fillStyle = corDoFoguete;
      p.beginPath(); p.moveTo(x - 25, y - 40); p.lineTo(x, y - 90); p.lineTo(x + 25, y - 40); p.fill();
      p.beginPath(); p.moveTo(x - 25, y + 30); p.lineTo(x - 45, y + 62); p.lineTo(x - 25, y + 60); p.fill();
      p.beginPath(); p.moveTo(x + 25, y + 30); p.lineTo(x + 45, y + 62); p.lineTo(x + 25, y + 60); p.fill();
      p.fillStyle = '#5ec8ff';
      p.beginPath(); p.arc(x, y, 12, 0, 7); p.fill();
    }

    function balao(texto, x, y) {
      p.font = 'bold 22px Arial';
      const largura = p.measureText(texto).width + 30;
      p.fillStyle = 'white';
      p.beginPath();
      p.roundRect(x - largura / 2, y - 30, largura, 44, 14);
      p.fill();
      p.beginPath(); p.moveTo(x - 10, y + 13); p.lineTo(x, y + 30); p.lineTo(x + 10, y + 13); p.fill();
      p.fillStyle = '#222';
      p.textAlign = 'center';
      p.fillText(texto, x, y);
    }

    function estrelas(brilho) {
      p.fillStyle = 'rgba(255, 255, 255, ' + brilho + ')';
      for (let i = 0; i < 80; i++) p.fillRect((i * 97) % 800, (i * 53) % 300, 2, 2);
    }

    function quadro(agora) {
      let t = (agora - inicio) / 1000;
      const total = cenas[cenas.length - 1].ate;
      if (t > total + 1) { inicio = agora; t = 0; }     // o filme recomeça
      const cena = cenas.find(function (c) { return t < c.ate; }) || cenas[cenas.length - 1];
      const subida = Math.max(0, Math.min(1, (t - 11) / 5));

      if (t < 16) {
        // céu do dia que vira espaço quando o foguete sobe
        p.fillStyle = corDoCeu;
        p.fillRect(0, 0, 800, 450);
        p.fillStyle = 'rgba(5, 8, 22, ' + subida + ')';
        p.fillRect(0, 0, 800, 450);
        estrelas(subida);
        p.fillStyle = '#ffe066';                         // sol
        p.beginPath(); p.arc(680, 80 + subida * 300, 40, 0, 7); p.fill();
        p.fillStyle = '#4caf50';                         // grama
        p.fillRect(0, 380 + subida * 200, 800, 100);
        if (t < 11) {
          const x = Math.min(330, 60 + t * 55);
          bip(x, 380, Math.abs(Math.sin(t * 8)) * 6, t > 9);
          foguete(520, 300, false);
          balao(cena.fala, x, 240);
        } else {
          foguete(520, 300 - subida * 220, t > 11.5);
          balao(cena.fala, 520, 130);
        }
      } else {
        // na Lua!
        p.fillStyle = '#050816';
        p.fillRect(0, 0, 800, 450);
        estrelas(1);
        p.fillStyle = '#2f7de1';                         // a Terra lá longe
        p.beginPath(); p.arc(650, 90, 45, 0, 7); p.fill();
        p.fillStyle = '#3fb950';
        p.beginPath(); p.arc(635, 80, 15, 0, 7); p.arc(665, 105, 12, 0, 7); p.fill();
        p.fillStyle = '#b8bcc6';                         // chão da Lua
        p.fillRect(0, 360, 800, 90);
        p.fillStyle = '#9095a0';
        p.beginPath(); p.ellipse(200, 400, 60, 14, 0, 0, 7); p.ellipse(560, 420, 80, 16, 0, 0, 7); p.fill();
        foguete(150, 290, false);
        const pouso = Math.min(1, (t - 16) / 1.5);
        bip(330, 360 - (1 - pouso) * 60, Math.abs(Math.sin(t * 3)) * 18, true);
        balao(cena.fala, 330, 210);
      }
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  </script>
</body>
</html>
` }
};
