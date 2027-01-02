#!/usr/bin/env python3
"""Arma CADx: junta lo común (repo cad) con lo propio de CADx y hace la página.

  python3 build.py             ->  index.html y sw.js
  python3 build.py --artifact  ->  armado/out/artifact.html, para pegarla como artefacto dentro de Claude

Las pruebas se corren sobre lo armado:  bash armado/tests/run_all.sh
Cómo está repartido el código: tools/comun.py
"""
import pathlib, shutil, subprocess, sys

raiz = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(raiz / 'tools'))
import comun

arm = comun.arma()
if subprocess.run([sys.executable, str(arm / 'build.py'), *sys.argv[1:]]).returncode:
    raise SystemExit(1)
if '--artifact' not in sys.argv:
    for n in comun.SALIDAS:
        shutil.copyfile(arm / n, raiz / n)
