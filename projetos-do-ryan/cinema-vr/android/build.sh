#!/bin/sh
# Monta o APK do CINEMA VR. Uso: ./build.sh chave.keystore senha
set -e
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
KS=$1; PW=${2:-ryanvr123}
rm -rf assets build && mkdir -p assets build/gen build/obj build/dex
cp ../index.html ../three.min.js ../maos-vr.js ../manifest.json ../icone-192.png ../icone-512.png assets/
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -A assets -I "$JAR" -F build/app.unsigned.apk
javac --release 8 -nowarn -classpath "$JAR" -d build/obj src/br/ryan/cinemavr/*.java build/gen/br/ryan/cinemavr/R.java
dalvik-exchange --dex --output=build/dex/classes.dex build/obj
(cd build/dex && aapt add ../app.unsigned.apk classes.dex)
zipalign -p -f 4 build/app.unsigned.apk build/app.aligned.apk
apksigner sign --ks "$KS" --ks-pass pass:"$PW" --ks-key-alias ryanvr --out build/CinemaVR.apk build/app.aligned.apk
apksigner verify build/CinemaVR.apk && echo "APK pronto"
