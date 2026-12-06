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
- No código, o mapa de textura precisa de `encoding = THREE.LinearEncoding`, porque o renderer usa saída linear. Use também `frustumCulled = false` e uma luz de frente para iluminar o boneco de costas.

Se o Ryan mandar um modelo próprio (Mixamo, .glb), use esse modelo no lugar.
