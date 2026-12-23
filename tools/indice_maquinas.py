#!/usr/bin/env python3
"""Hace la lista de máquinas: busca los .json de la carpeta «maquinas» y escribe maquinas/index.json.

Córrelo cada vez que agregues, quites o cambies el nombre de una máquina:

    python3 tools/indice_maquinas.py               (usa la carpeta «maquinas» que está junto a «tools»)
    python3 tools/indice_maquinas.py otra/carpeta  (usa la carpeta que le digas)

No cambia los archivos de las máquinas: solo los lee.
"""
import json
import sys
from pathlib import Path


def leer_maquina(archivo, carpeta):
    """Devuelve los datos para la lista, o un texto que dice por qué ese archivo no entra."""
    try:
        datos = json.loads(archivo.read_text(encoding='utf-8-sig'))
    except (ValueError, OSError) as error:
        return 'no se pudo leer (%s)' % error
    if not isinstance(datos, dict) or datos.get('formato') != 'visor-maquinas':
        return 'no es de una máquina (le falta "formato": "visor-maquinas")'
    maquina = datos.get('maquina') or {}
    return {
        'id': str(maquina.get('id') or archivo.stem),
        'nombre': str(maquina.get('nombre') or maquina.get('id') or archivo.stem),
        'plc': str(maquina.get('plc') or ''),
        'archivo': archivo.relative_to(carpeta).as_posix(),
        'kb': round(archivo.stat().st_size / 1024),
    }


def main():
    if len(sys.argv) > 1:
        carpeta = Path(sys.argv[1])
    else:
        carpeta = Path(__file__).resolve().parent.parent / 'maquinas'
    if not carpeta.is_dir():
        print('No existe la carpeta', carpeta)
        return 1

    maquinas = []
    for archivo in sorted(carpeta.rglob('*.json')):
        if archivo.name == 'index.json' or archivo.name.startswith('plantilla'):
            continue
        resultado = leer_maquina(archivo, carpeta)
        if isinstance(resultado, str):
            print('Se salta', archivo.relative_to(carpeta), '·', resultado)
        else:
            maquinas.append(resultado)
            print('Máquina:', resultado['nombre'], '·', resultado['archivo'])

    maquinas.sort(key=lambda m: m['nombre'].lower())
    indice = carpeta / 'index.json'
    indice.write_text(json.dumps({'maquinas': maquinas}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('Listo:', len(maquinas), 'en', indice)
    return 0


if __name__ == '__main__':
    sys.exit(main())
