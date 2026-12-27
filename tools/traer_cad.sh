#!/bin/bash
# Trae lo nuevo de cad a esta versión CADx, sin perder los cambios hechos aquí, y arma la app.
# Uso, desde cualquier carpeta:   bash tools/traer_cad.sh   (después: pruebas y git push)
# Si cad y CADx cambiaron la misma línea, no toca nada y dice en qué archivos chocan.
set -e
cd "$(dirname "$0")/.."
git fetch -q https://github.com/robindanilo2218/cad main
MSG="Armar la app"
if git merge-base --is-ancestor FETCH_HEAD HEAD; then
  echo "cad no trae nada nuevo"
else
  NUEVO=$(git rev-parse --short=7 FETCH_HEAD)
  git merge --no-commit --no-ff FETCH_HEAD || true
  # index.html y sw.js los arma build.py, y CNAME es el dominio de esta página, no el de cad
  git checkout HEAD -- index.html sw.js CNAME
  # aquí no se usan tareas de GitHub Actions
  git rm -r -q -f --ignore-unmatch .github/workflows
  CHOCAN=$(git diff --name-only --diff-filter=U)
  if [ -n "$CHOCAN" ]; then
    git merge --abort || git reset -q --hard HEAD
    echo "cad y CADx cambiaron lo mismo en: $(echo $CHOCAN)"
    exit 1
  fi
  MSG="Traer de cad los cambios hasta $NUEVO"
fi
python3 build.py
node tools/revisar_js.js
git add -A
if [ -f .git/MERGE_HEAD ] || ! git diff --cached --quiet; then git commit -q -m "$MSG"; echo "listo: $MSG"; fi
