#!/bin/sh
# Monta o APK do RYAN STATION (TV, TV Box, celular). Uso: ./build.sh chave.keystore senha
set -e
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
KS=$1; PW=${2:-ryanvr123}
rm -rf assets build && mkdir -p assets build/gen build/obj build/dex
cp ../index.html assets/index.html && cp -r ../jogos assets/jogos
aapt package -f -m -0 html -J build/gen -M AndroidManifest.xml -S res -A assets -I "$JAR" -F build/app.unsigned.apk
javac --release 8 -nowarn -classpath "$JAR" -d build/obj src/br/ryan/ryanstation/*.java build/gen/br/ryan/ryanstation/R.java
dalvik-exchange --dex --output=build/dex/classes.dex build/obj
(cd build/dex && aapt add ../app.unsigned.apk classes.dex)
zipalign -p -f 4 build/app.unsigned.apk build/app.aligned.apk
apksigner sign --ks "$KS" --ks-pass pass:"$PW" --ks-key-alias ryanvr --out build/RyanStation.apk build/app.aligned.apk
apksigner verify build/RyanStation.apk && echo "APK pronto"
