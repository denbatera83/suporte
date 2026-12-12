#!/bin/bash
# Monta o programa Ryan OS (Windows e Linux) e os zips para o pendrive.
# Precisa de internet na primeira vez (baixa o Electron e as bibliotecas do Debian),
# de node/npm, python3 com PIL, zip, dpkg-deb e do mingw (x86_64-w64-mingw32-gcc).
# Uso: ./monta-programa.sh [pasta de saída]   (padrão: programa/saida, fora do git)
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"
RYAN="$(dirname "$AQUI")"
SAIDA="${1:-$AQUI/saida}"
V=45.7.0                       # versão do Electron (o "navegador de dentro")
CACHE="$SAIDA/cache"
PEN="$SAIDA/pendrive"
mkdir -p "$CACHE"
rm -rf "$PEN"; mkdir -p "$PEN/RyanOS/dados" "$PEN/Jogos"

echo "== 1. página do Ryan OS"
python3 "$RYAN/fonte/monta.py"

echo "== 2. Electron $V (Windows e Linux), conferindo as somas"
for p in linux-x64 win32-x64; do
  z="$CACHE/electron-v$V-$p.zip"
  [ -f "$z" ] || curl -sSL --retry 3 -o "$z" "https://github.com/electron/electron/releases/download/v$V/electron-v$V-$p.zip"
done
[ -f "$CACHE/SHASUMS256-$V.txt" ] || curl -sSL --retry 3 -o "$CACHE/SHASUMS256-$V.txt" "https://github.com/electron/electron/releases/download/v$V/SHASUMS256.txt"
(cd "$CACHE" && grep -E " \*?electron-v$V-(linux-x64|win32-x64)\.zip$" "SHASUMS256-$V.txt" | sed 's/ \*/  /' | sha256sum -c -)

echo "== 3. ícone, resedit"
python3 "$AQUI/icone.py" "$CACHE/icone"
[ -d "$CACHE/node/node_modules/resedit" ] || npm install --silent --no-audit --no-fund --prefix "$CACHE/node" resedit@3.1.1

APP="$CACHE/app"
rm -rf "$APP"; cp -r "$AQUI/app" "$APP"
cp "$CACHE/icone/icone.png" "$RYAN/RyanOS.html" "$APP/"

so_portugues() { find "$1/locales" -name '*.pak' ! -name 'pt-BR.pak' ! -name 'en-US.pak' -delete; }

echo "== 4. versão Windows"
W="$PEN/RyanOS/windows"; mkdir -p "$W"
unzip -q "$CACHE/electron-v$V-win32-x64.zip" -d "$W"
mv "$W/electron.exe" "$W/RyanOS.exe"
rm -f "$W/resources/default_app.asar"
cp -r "$APP" "$W/resources/app"
so_portugues "$W"
NODE_PATH="$CACHE/node/node_modules" node "$AQUI/exe-icone.js" "$W/RyanOS.exe" "$CACHE/icone/icone.ico"

echo "== 5. versão Linux"
L="$PEN/RyanOS/linux"; mkdir -p "$L"
unzip -q "$CACHE/electron-v$V-linux-x64.zip" -d "$L"
mv "$L/electron" "$L/ryanos"
rm -f "$L/resources/default_app.asar" "$L/chrome-sandbox"   # no pendrive (FAT32) a caixa de areia não funciona
cp -r "$APP" "$L/resources/app"
so_portugues "$L"
cp "$AQUI/linux/abrir-ryanos.sh" "$L/"
python3 "$AQUI/libs-linux.py" "$L" "$CACHE/debs"
cp "$AQUI/linux/Ryan OS (Linux).sh" "$PEN/"
chmod +x "$L/ryanos" "$L/chrome_crashpad_handler" "$L/abrir-ryanos.sh" "$PEN/Ryan OS (Linux).sh"

echo "== 6. RyanOS.exe da frente do pendrive"
LC="$CACHE/lancador"; rm -rf "$LC"; mkdir -p "$LC"
cp "$AQUI/lancador/RyanOS.c" "$AQUI/lancador/RyanOS.rc" "$CACHE/icone/icone.ico" "$LC/"
(cd "$LC" && x86_64-w64-mingw32-windres RyanOS.rc -O coff -o recursos.o \
  && x86_64-w64-mingw32-gcc -municode -mwindows -Os -s RyanOS.c recursos.o -o "$PEN/RyanOS.exe")

echo "== 7. página, script do Puppy e LEIA-ME"
cp "$RYAN/RyanOS.html" "$PEN/RyanOS/"
cp "$RYAN/pendrive/iniciar-ryanos.sh" "$PEN/RyanOS/"
cp "$RYAN/pendrive/LEIA-ME.txt" "$PEN/"
python3 "$RYAN/pendrive/faz-ryan-ico.py" "$PEN"   # figura do pendrive no Windows (autorun.inf só com icon= e label=)

echo "== 8. zips"
rm -f "$SAIDA"/RyanOS-*.zip
(cd "$PEN" && zip -q -9 -r "$SAIDA/RyanOS-Windows.zip" RyanOS.exe RyanOS/windows RyanOS/RyanOS.html RyanOS/dados Jogos LEIA-ME.txt ryan.ico autorun.inf)
(cd "$PEN" && zip -q -9 -r -y "$SAIDA/RyanOS-Linux.zip" "Ryan OS (Linux).sh" RyanOS/linux RyanOS/RyanOS.html RyanOS/iniciar-ryanos.sh RyanOS/dados Jogos LEIA-ME.txt)
(cd "$PEN" && zip -q -9 -r -y "$SAIDA/RyanOS-Completo.zip" RyanOS.exe "Ryan OS (Linux).sh" RyanOS Jogos LEIA-ME.txt ryan.ico autorun.inf)  # Windows e Linux juntos, tudo na raiz
du -sh "$PEN/RyanOS/windows" "$PEN/RyanOS/linux" "$SAIDA"/RyanOS-*.zip
echo "Pronto: $SAIDA"
