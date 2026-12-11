#!/bin/bash
# Abre o programa Ryan OS (versão Linux) que está nesta pasta do pendrive.
AQUI="$(cd "$(dirname "$0")" && pwd)"
PROG="$AQUI/ryanos"
[ -x "$PROG" ] || chmod +x "$PROG" "$AQUI/chrome_crashpad_handler" 2>/dev/null

# Se faltar alguma biblioteca no computador, usa a cópia da pasta libs.
# Só entram as que faltarem; as outras continuam sendo as do computador.
if [ -d "$AQUI/libs" ] && command -v ldd >/dev/null 2>&1; then
  EXTRA="/tmp/ryanos-libs-$$"
  mkdir -p "$EXTRA"
  for volta in 1 2 3 4 5 6; do
    FALTA=$(LD_LIBRARY_PATH="$EXTRA" ldd "$PROG" 2>/dev/null | awk '/not found/ {print $1}' | sort -u)
    [ -z "$FALTA" ] && break
    NOVA=0
    for f in $FALTA; do
      if [ -e "$AQUI/libs/$f" ] && [ ! -e "$EXTRA/$f" ]; then ln -s "$AQUI/libs/$f" "$EXTRA/$f" && NOVA=1; fi
    done
    [ "$NOVA" = 0 ] && break
  done
  export LD_LIBRARY_PATH="$EXTRA${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi

# --no-sandbox: o pendrive (FAT32) não guarda a permissão especial da "caixa de areia",
# e o Puppy roda como root.
exec "$PROG" --no-sandbox "$@"
