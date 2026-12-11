#!/bin/bash
# Ryan OS: abre sozinho quando o Puppy Linux liga.
# Como usar: copie este arquivo para /root/Startup/ e deixe executável:
#   chmod +x /root/Startup/iniciar-ryanos.sh

sleep 6   # espera a área de trabalho do Puppy terminar de abrir

ACHOU=""
for tentativa in 1 2 3 4 5 6 7 8; do
  for d in /mnt/*/ /mnt/*/RyanOS/; do
    if [ -f "${d}RyanOS.html" ]; then ACHOU="${d}RyanOS.html"; break 2; fi
  done
  # monta as partições dos pendrives que ainda não estão montadas
  for p in /dev/sd?1 /dev/sd?2; do
    [ -b "$p" ] || continue
    n=$(basename "$p")
    grep -q " /mnt/$n " /proc/mounts && continue
    mkdir -p "/mnt/$n" && mount "$p" "/mnt/$n" 2>/dev/null
  done
  sleep 2
done

if [ -z "$ACHOU" ]; then
  MSG="Ryan OS: não achei o arquivo RyanOS.html no pendrive."
  (gxmessage "$MSG" || xmessage "$MSG") >/dev/null 2>&1 &
  exit 0
fi

URL="file://$ACHOU"
OPCOES="--kiosk --start-fullscreen --no-first-run --autoplay-policy=no-user-gesture-required"

for b in chromium chromium-browser google-chrome google-chrome-stable; do
  if command -v "$b" >/dev/null 2>&1; then
    "$b" $OPCOES "$URL" >/dev/null 2>&1 &
    sleep 6
    # se rodando como root o navegador não abriu, tenta de novo do jeito do root
    if ! pgrep -f "$b" >/dev/null 2>&1 && [ "$(id -u)" = "0" ]; then
      "$b" $OPCOES --no-sandbox --test-type "$URL" >/dev/null 2>&1 &
    fi
    exit 0
  fi
done

# sem Chromium: usa o navegador padrão do Puppy
defaultbrowser "$URL" >/dev/null 2>&1 &
