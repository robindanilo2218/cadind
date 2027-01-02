#!/bin/bash
# Pasa CADx a la última versión de cad (lo común) y arma la app. Lo propio de CADx no se toca.
# Uso, desde cualquier carpeta:   bash tools/traer_cad.sh   (después: pruebas y git push)
# Si cad cambió la misma línea que ajusta CADx, no toca nada y dice en qué archivos choca.
set -e
cd "$(dirname "$0")/.."
git diff --quiet HEAD || { echo "Hay cambios sin guardar en git: haz commit antes."; exit 1; }
REPO=$(python3 -c 'import json;print(json.load(open("comun.json"))["repo"])')
git fetch -q "$REPO" main
NUEVO=$(git rev-parse FETCH_HEAD)
MSG="Armar la app"
if [ "$(python3 -c 'import json;print(json.load(open("comun.json"))["commit"])')" = "$NUEVO" ]; then
  echo "cad no trae nada nuevo"
else
  python3 tools/comun.py traer "$NUEVO"
  MSG="Traer de cad los cambios hasta ${NUEVO:0:7}"
fi
python3 build.py
node armado/tools/revisar_js.js
git add -A
git diff --cached --quiet && exit 0
# el commit también apunta al de cad: así la versión que se usa siempre viene en este repo, aunque no haya internet
if git merge-base --is-ancestor "$NUEVO" HEAD; then
  git commit -q -m "$MSG"
else
  git update-ref HEAD "$(git commit-tree "$(git write-tree)" -p HEAD -p "$NUEVO" -m "$MSG")"
fi
echo "listo: $MSG"
