# 🍿 Cinema VR

Uma sala de cinema de verdade para o **Cardboard**: poltronas de veludo, telão GIGANTE que é a parede da frente inteira (23 m, reto e parado), letreiro **CINE RYAN**, teto de estrelinhas, luz do projetor e pipoca com refrigerante na sua poltrona.

- **🎬 Vídeos** e **🖼️ Fotos**: escolha da galeria do celular (pode ser vários) e eles passam no telão. As fotos viram uma sessão de slides com música. Nada sai do celular.
- **📏 Fileira**: troque de lugar (meio, frente com telão gigante, fundo).
- **▶️ YouTube**: aperte **🔎 Procurar vídeo no YouTube** (no app abre o YouTube dentro do Cinema VR: escolha o vídeo e aperte **🍿 Ver no Cinema VR**), ou copie o link no YouTube e aperte **📋 Colar** (o app já percebe o link copiado quando você volta), ou no app do YouTube aperte **Compartilhar → Cinema VR**. O vídeo passa no telão nas duas telas do óculos (um player do YouTube para cada olho, colado no telão 3D e sincronizado). Precisa de internet e gasta o dobro de dados no óculos. Vídeos que o dono não deixa passar fora do YouTube não abrem.
- **🌈 Reação de luzes e som**: as cortinas, as paredes e as fitas de LED pegam a cor de cada lado do filme; uma onda de luz corre pelas paredes no ritmo do som; as 6 caixas de som pulsam no grave; as estrelas piscam; a sala dá um clarão nas explosões. Botão 🌈 Reação no colo (liga/desliga). Com o YouTube as luzes fazem só um show de cores, porque o YouTube não deixa o app ouvir nem ver o vídeo.
- **📌 YouTube travado na parede**: o vídeo do YouTube é uma janela por cima do cinema e o celular a desenha um tiquinho atrasada (parecia flutuar). Agora, olhando para o telão e parado, a vista trava e o vídeo fica grudado na parede. Virou a cabeça de verdade? Ele some até você voltar a olhar para o telão (o som continua). Botão 📌 Travar no colo liga/desliga.
- **👥 Assistir junto**: dois celulares, cada um no seu óculos. Um aperta **🏠 Criar sala** no menu e fala o número; o outro digita o número e aperta **🚪 Entrar** (precisa de internet nos dois). Vocês sentam lado a lado: vire para o lado e o seu amigo está na poltrona vizinha, virando a cabeça de verdade. A conexão tenta dois caminhos ao mesmo tempo: 🔗 ligação direta (rápida) e 📡 pelo servidor (passa por quase qualquer internet, até 4G com bloqueio); o menu mostra qual funcionou. No YouTube e no ✨ Foguetinho cada celular passa o seu, sincronizado (funciona nos dois caminhos). Vídeos e fotos da galeria vão pela ligação direta (imagem e som); se a internet bloquear, o telão do amigo avisa. Play, Pausar, Próximo e a barra funcionam dos dois lados. Trocar de fileira troca os dois juntos.
- **👋 Dar oi**: a mão sobe e dá tchau, e o amigo vê a sua mão dando tchau.
- **🚶 Andar de verdade**: ligue no menu ou no botão 🚶 do colo e ande num lugar livre. O celular sente cada passo e você anda no cinema para onde está olhando (sobe os degraus das fileiras). O amigo vê você em pé, andando. Usa o sensor de movimento e não o GPS, porque o GPS erra vários metros e não funciona dentro de casa. Para sentar de novo: 🚶 outra vez ou 📏 Fileira.
- **✋ Mãos (câmera)**: liga a câmera de trás e ela vê as suas mãos na frente do óculos. Você vê as suas mãos no cinema, aponta o dedo para um botão do colo (aparece uma bolinha amarela) e faz pinça (ou segura parado) para apertar. O amigo vê as suas mãos de verdade se mexendo, e você vê as dele. Sem câmera, as mãos do boneco ficam no braço da poltrona.
- **📳 Poltrona 4D**: o celular vibra nas batidas fortes do grave (dá para desligar no menu).
- **✨ Exemplo**: o curta *O Foguetinho* (desenhado ao vivo).
- Antes do filme tem a contagem 3, 2, 1 e as luzes da sala se apagam; a sala fica com a cor do filme.
- **Olhe para baixo**: os botões ficam no seu colo (Play/Pausar, Voltar, Próximo, Luzes, Som, Centro, Sair). Olhe para um botão até o anel encher ou aperte o botão do óculos.
- **🍿 Pipoca**: olhe para o balde e aperte para comer.
- Toque comprido = olhar para o telão de novo. Botão VOLTAR do celular = volta ao menu (no menu, fecha).

Montar o APK: `android/build.sh chave.keystore senha` (gera `android/build/CinemaVR.apk`).

## 🍎 App de iPhone (CinemaVR.ipa)

O "APK do iPhone" se chama **IPA**. Ele é montado num Mac do GitHub (GitHub Actions, receita em `.github/workflows/cinema-vr-iphone.yml`, projeto em `ios/`) a cada mudança no cinema, e aparece aqui como `CinemaVR.ipa`.

A Apple não deixa instalar IPA direto no iPhone como o Android deixa com APK. O jeito grátis é o **Sideloadly** (Windows ou Mac):

1. No computador, instale o **iTunes do site da Apple** (não o da Microsoft Store) e o **Sideloadly** (sideloadly.io).
2. Ligue o iPhone no cabo, abra o Sideloadly, arraste o `CinemaVR.ipa` e coloque o seu **Apple ID**. Aperte Start.
3. No iPhone: **Ajustes → Geral → VPN e Gerenciamento de Dispositivo** → toque no seu e-mail → **Confiar**.
4. iOS 16 ou mais novo: **Ajustes → Privacidade e Segurança → Modo de Desenvolvedor** → ligar (o iPhone reinicia).

Com Apple ID grátis o app funciona por **7 dias**; depois é só instalar de novo pelo Sideloadly (as coisas salvas continuam). Para não vencer, só com a conta paga de desenvolvedor da Apple (TestFlight).
Não use sites que "assinam IPA de graça" com certificado dos outros: não são seguros.

O app do iPhone tem tudo do Android: cabeça no óculos, passos, mãos (câmera), assistir junto, 🔎 YouTube dentro do app com 🍿 Ver no Cinema VR e 📋 Colar.

## 📱 iPhone

O iPhone não instala APK (a Apple só deixa instalar apps pela App Store, que precisa de um Mac e de conta de desenvolvedor paga). No iPhone o Cinema VR roda pelo **Safari**, como site, e fica igual a um app na Tela de Início:

1. No iPhone, abra a câmera e aponte para o QR code `iphone-qr.png` (ou abra o link abaixo no Safari).
2. Aperte **Compartilhar** (quadrado com setinha ⬆️) → **Adicionar à Tela de Início**.
3. Abra pelo ícone 🍿 (tela cheia). Ao entrar no cinema, aperte **Permitir** para o movimento.
4. Tire o iPhone do modo silencioso para ouvir o som.

Link (Safari): https://raw.githack.com/denbatera83/suporte/ccr-ac78b9fc-ev2jcd/docs/cinema-vr/index.html

O que muda no iPhone: não vibra (a Apple não deixa site vibrar); YouTube: aperte 🔎, copie o link do vídeo e volte para apertar 📋 Colar. Assistir junto funciona entre iPhone e Android.

Site do GitHub (quando o GitHub Pages for ligado em Settings → Pages, pasta /docs): https://denbatera83.github.io/suporte/cinema-vr/

**Netflix:** não dá para passar no telão. A Netflix protege os filmes (DRM) e nenhum app consegue copiar a imagem para as duas telas: fica preto.
