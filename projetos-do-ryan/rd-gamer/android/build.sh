#!/bin/sh
# Monta o APK do RD Gamer. Uso: ./build.sh chave.keystore senha
set -e
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
KS=$1; PW=${2:-ryanvr123}
python3 ../fonte/monta.py
[ -f res/mipmap-hdpi/ic_launcher.png ] || python3 faz-icones.py
rm -rf assets build && mkdir -p assets build/gen build/obj build/dex
# página do APK: tela de computador (1280 de largura) e o apk.js antes de tudo
python3 - <<'EOF'
s = open('../RDGamer.html', encoding='utf8').read()
vp = '<meta name="viewport" content="width=device-width,initial-scale=1">'
assert vp in s
s = s.replace(vp, '<meta name="viewport" content="width=1280,user-scalable=no">\n<script>' + open('apk.js', encoding='utf8').read() + '</script>', 1)
open('assets/index.html', 'w', encoding='utf8').write(s)
EOF
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -A assets -I "$JAR" -F build/app.unsigned.apk
javac --release 8 -nowarn -classpath "$JAR" -d build/obj src/br/ryan/rdgamer/*.java build/gen/br/ryan/rdgamer/R.java
dalvik-exchange --dex --output=build/dex/classes.dex build/obj
(cd build/dex && aapt add ../app.unsigned.apk classes.dex)
zipalign -p -f 4 build/app.unsigned.apk build/app.aligned.apk
apksigner sign --ks "$KS" --ks-pass pass:"$PW" --ks-key-alias ryanvr --out build/RDGamer.apk build/app.aligned.apk
apksigner verify build/RDGamer.apk && echo "APK pronto: build/RDGamer.apk"
