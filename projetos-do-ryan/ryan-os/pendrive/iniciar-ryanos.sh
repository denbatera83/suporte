#!/bin/bash
# Ryan OS: abre sozinho quando o Puppy Linux liga.
# Procura o Ryan OS SÓ nos pendrives (discos USB), nunca no HD do computador,
# e abre o programa Ryan OS (RyanOS/linux). Se o programa não abrir,
# abre o RyanOS.html num navegador (plano B).
#
# Como usar: copie este arquivo para /root/Startup/ e deixe executável:
#   chmod +x /root/Startup/iniciar-ryanos.sh

sleep 5   # espera a área de trabalho do Puppy terminar de abrir

# partições dos discos USB (pendrives)
particoes_usb() {
  for d in /sys/block/sd*; do
    [ -e "$d" ] || continue
    case "$(readlink -f "$d")" in *usb*) ;; *) continue ;; esac
    disco=$(basename "$d")
    achou=0
    for p in "$d/$disco"*; do
      [ -e "$p/partition" ] && { basename "$p"; achou=1; }
    done
    [ "$achou" = 0 ] && echo "$disco"   # pendrive sem partições
  done
}
ponto_de() { awk -v dev="/dev/$1" '$1 == dev { gsub(/\\040/, " ", $2); print $2; exit }' /proc/mounts; }
mensagem() { (gxmessage -center "$1" || xmessage -center "$1") >/dev/null 2>&1 & }

PEN=""
for tentativa in 1 2 3 4 5 6 7 8 9 10; do
  for p in $(particoes_usb); do
    m=$(ponto_de "$p")
    if [ -z "$m" ]; then mkdir -p "/mnt/$p" && mount "/dev/$p" "/mnt/$p" 2>/dev/null && m="/mnt/$p"; fi
    [ -n "$m" ] || continue
    if [ -f "$m/RyanOS/linux/abrir-ryanos.sh" ] || [ -f "$m/RyanOS/RyanOS.html" ] || [ -f "$m/RyanOS.html" ]; then PEN="$m"; break 2; fi
  done
  sleep 2
done

if [ -z "$PEN" ]; then
  mensagem "Ryan OS: não achei a pasta RyanOS no pendrive."
  exit 0
fi

# 1) o programa Ryan OS (não precisa de navegador)
if [ -f "$PEN/RyanOS/linux/abrir-ryanos.sh" ]; then
  LOG="$PEN/RyanOS/dados/ultimo-inicio.txt"
  mkdir -p "$PEN/RyanOS/dados" 2>/dev/null
  bash "$PEN/RyanOS/linux/abrir-ryanos.sh" >"$LOG" 2>&1 &
  PID=$!
  sleep 10
  kill -0 "$PID" 2>/dev/null && exit 0   # abriu e está rodando
fi

# 2) plano B: abre o RyanOS.html num navegador
HTML="$PEN/RyanOS/RyanOS.html"; [ -f "$HTML" ] || HTML="$PEN/RyanOS.html"
[ -f "$HTML" ] || { mensagem "Ryan OS: o programa não abriu e não achei o RyanOS.html."; exit 0; }
URL="file://$HTML"
OPCOES="--kiosk --start-fullscreen --no-first-run --autoplay-policy=no-user-gesture-required"
for b in chromium chromium-browser google-chrome google-chrome-stable; do
  if command -v "$b" >/dev/null 2>&1; then
    "$b" $OPCOES "$URL" >/dev/null 2>&1 &
    sleep 6
    if ! pgrep -f "$b" >/dev/null 2>&1 && [ "$(id -u)" = "0" ]; then
      "$b" $OPCOES --no-sandbox --test-type "$URL" >/dev/null 2>&1 &
    fi
    exit 0
  fi
done
defaultbrowser "$URL" >/dev/null 2>&1 &
