#!/bin/bash
# Trae lo nuevo de cad a esta versión Pro, sin perder los cambios hechos aquí.
# Uso, desde cualquier carpeta:   bash tools/traer_cad.sh
# Si cad y Pro cambiaron la misma línea, no toca nada y dice en qué archivos chocan.
set -e
cd "$(dirname "$0")/.."
git fetch -q https://github.com/robindanilo2218/cad main
if git merge-base --is-ancestor FETCH_HEAD HEAD; then echo "cad no trae nada nuevo"; exit 0; fi
NUEVO=$(git rev-parse FETCH_HEAD)
git merge --no-commit --no-ff FETCH_HEAD || true
# estos dos los arma build.py, y el dominio de cad no es de aquí
git checkout HEAD -- index.html sw.js
git rm -q -f --ignore-unmatch CNAME
CHOCAN=$(git diff --name-only --diff-filter=U)
if [ -n "$CHOCAN" ]; then
  git merge --abort || git reset -q --hard HEAD
  echo "::error::cad y Pro cambiaron lo mismo en: $(echo $CHOCAN)"
  exit 1
fi
python3 build.py
git add -A
git commit -q -m "Traer de cad los cambios hasta ${NUEVO:0:7}"
echo "listo: cad hasta ${NUEVO:0:7}"
