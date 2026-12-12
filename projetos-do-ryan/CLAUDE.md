# Jogos do Ryan: regras fixas

- Responder em português simples, para criança (Ryan) e para o pai (Denilson).
- Jogos originais e próprios para crianças: sem sangue, sem armas de verdade e sem copiar jogos ou personagens que já existem.
- Entregar um arquivo HTML só, que funcione **sem internet**, com a biblioteca 3D e os modelos dentro do arquivo.
- Leve no celular: evitar exageros de sombras, partículas e polígonos.

## Bonecos humanos sempre realistas (pedido do Ryan)

Em todo jogo que tiver pessoas, use um **modelo 3D de verdade**, com pele, roupa, esqueleto e animação capturada de gente de verdade. Nada de boneco feito de bolinhas e caixas.

Exemplo pronto em `trilha-dourada/fonte/`:

- `personagem.glb`: personagem realista com rig Mixamo. É a "Michelle" dos exemplos do three.js, com licença Mixamo.
- `clipes.json`: animações **Run** e **Idle**, convertidas para o esqueleto dela. Elas vieram do Soldier.glb dos exemplos do three.js. A conversão foi feita em espaço de mundo, usando os clipes `TPose` como referência; o Soldier foi girado 180° porque fica de costas.
- `GLTFLoader.js` (three r128, versão sem módulo) e `three.min.js`.
- `monta.py`: junta tudo em `../index.html`, com o GLB em base64 em `window.MODELO_B64` e os clipes em `window.CLIPES`.
- No código, o mapa de textura precisa de `encoding = THREE.LinearEncoding`, porque o renderer usa saída linear. Exceção: em `bairro-pre-historico` o renderer usa saída sRGB (com cores mais bonitas), então lá a textura usa `THREE.sRGBEncoding`. Use também `frustumCulled = false` e uma luz de frente para iluminar o boneco de costas.

Se o Ryan mandar um modelo próprio (Mixamo, .glb), use esse modelo no lugar.

## Animais e dinossauros lisos (pedido do Ryan: "triangulados, não quadradinhos")

Exemplo em `bairro-pre-historico/fonte/jogo.html`: `fazPeleTubo` + `atualizaPele` criam uma pele contínua (um tubo com milhares de triângulos) que passa pelas juntas do rabo, do corpo e do pescoço e se dobra a cada quadro. Pernas, cabeça e braços são elipsoides bem redondos. Nada de caixas.

## APK profissional (modelo em `trilha-dourada/android/`)

- Tela de abertura (`res/drawable/abertura.xml` com o tema `Abertura`). O WebView fica escondido até o jogo desenhar e aparece suavemente.
- Tela cheia imersiva, tela sempre acesa, permissão de vibrar e ícone feito com PIL em todas as densidades.
- O jogo é carregado de `https://appassets.androidplatform.net/` (assim o localStorage funciona).
- Botão VOLTAR chama `__trilha.voltar()`: pausa, continua ou volta ao menu. No menu, pergunta "Sair?".
- `onPause` chama a pausa do jogo.
- Para montar: `./android/build.sh <keystore> <senha>`. O keystore NÃO vai para o git.
- `bairro-pre-historico/android/` segue o mesmo modelo (sem lembretes), deitado (paisagem), e espera `window.__pronto` antes de tirar a abertura.

## Controle de videogame (RYAN STATION)

- Jogos que só têm teclado e mouse ganham controle com `ryan-station/controle/rs-pad.js`, que transforma o controle em teclado e mouse e faz uma trava de mouse "de mentira" para olhar. Os botões de cada jogo ficam em `ryan-station/controle/jogos/<Jogo>.js`.
- Para montar: `python3 ryan-station/controle/monta-controle.py`. Ele escreve `docs/<Jogo>.html` e `ryan-station/jogos/<Jogo>.html` (com o menu do console).
- Jogo novo: inclua o jogo em `FONTES` no montador e crie o arquivo de botões dele.
