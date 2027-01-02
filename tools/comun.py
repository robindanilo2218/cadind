#!/usr/bin/env python3
"""Lo común vive en un solo lugar: el repo cad (la app Plano). Aquí solo se guarda lo que es de CADx.

  src/, tests/, tools/, maquinas/   archivos que solo tiene CADx
  ajustes/                          lo que CADx cambia en archivos de cad (un .diff por archivo)
  comun.json                        qué versión de cad se usa
  armado/                           las dos cosas juntas; se hace solo y no se sube a GitHub

build.py llama a estas funciones. Si editas un archivo dentro de armado/, build.py guarda tu cambio en su lugar.

  python3 tools/comun.py traer <versión>            pasa a otra versión de cad; si algo choca no cambia nada
  python3 tools/comun.py traer <versión> --marcas   igual, pero deja los choques marcados en armado/ para resolverlos
"""
import difflib, hashlib, io, json, pathlib, re, subprocess, sys, tarfile, tempfile

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ARM, AJU, FIJO = RAIZ / 'armado', RAIZ / 'ajustes', RAIZ / 'comun.json'
NOTAS = ARM / '.hecho.json'                       # cómo quedó cada archivo al armar: así se sabe qué se editó después
CARPETAS = ('src', 'tests', 'tools', 'maquinas')  # donde van los archivos propios
SUELTOS = ('LICENSE', 'README.md', 'CNAME', 'modulos.json')     # propios de la carpeta principal: ganan a los de cad
SALIDAS = ('index.html', 'sw.js')                 # los hace build.py
PUBLICA = ('catalogos/', 'icons/', 'manifest.webmanifest')      # la página los pide sueltos: se copian de armado/ a la carpeta principal
SOLO_AQUI = ('tools/comun.py', 'tools/traer_cad.sh')            # herramientas de este repo: no van en armado/
NO_MIRAR = ('out/', 'shots/')


def para(msg):
    raise SystemExit(msg)


def git(*a, **k):
    return subprocess.run(['git', *a], cwd=RAIZ, capture_output=True, **k)


def comun(commit=None):
    """Los archivos de cad en la versión fija: {ruta: contenido}"""
    fijo = json.loads(FIJO.read_text(encoding='utf-8'))
    commit = commit or fijo['commit']
    if git('cat-file', '-e', commit + '^{commit}').returncode:
        r = git('fetch', '-q', fijo['repo'], commit)
        if r.returncode:
            para('No pude traer cad ' + commit[:7] + ': ' + r.stderr.decode())
    r = git('archive', commit)
    if r.returncode:
        para(r.stderr.decode())
    with tarfile.open(fileobj=io.BytesIO(r.stdout)) as t:
        todo = {m.name: t.extractfile(m).read() for m in t if m.isfile()}
    return {n: b for n, b in todo.items() if n not in SALIDAS and n not in SUELTOS and not n.startswith('.git')}


def propios():
    L = [RAIZ / n for n in SUELTOS if (RAIZ / n).is_file()]
    for c in CARPETAS:
        L += [p for p in (RAIZ / c).rglob('*') if p.is_file() and '__pycache__' not in p.parts]
    return {n: p.read_bytes() for p in L for n in [p.relative_to(RAIZ).as_posix()] if n not in SOLO_AQUI}


# ---------- los ajustes: diferencias línea por línea, en el formato de siempre ----------
def lineas(b):
    return re.findall(r'[^\n]*\n|[^\n]+', b.decode('utf-8'))      # solo corta en \n: splitlines corta en más signos


def hace_diff(nombre, a, b):
    out = []
    for x in difflib.unified_diff(lineas(a), lineas(b), 'a/' + nombre, 'b/' + nombre, n=2):
        out.append(x if x.endswith('\n') else x + '\n\\ No newline at end of file\n')
    return ''.join(out).encode('utf-8')


def pon_diff(nombre, a, d):
    """Pone el ajuste sobre el archivo de cad. Es estricto: si una línea no es la esperada, para."""
    A, D, out, i, k = lineas(a), re.findall(r'[^\n]*\n', d.decode('utf-8')), [], 0, 0
    while k < len(D):
        m = re.match(r'@@ -(\d+)(?:,(\d+))? \+', D[k])
        k += 1
        if not m:
            continue
        ini, n = int(m[1]), int(m[2] or 1)
        ini = ini if n == 0 else ini - 1
        out += A[i:ini]
        i = ini
        while k < len(D) and not D[k].startswith('@@'):
            t, x = D[k][0], D[k][1:]
            k += 1
            if k < len(D) and D[k].startswith('\\'):
                x, k = x[:-1], k + 1
            if t in ' -':
                if i >= len(A) or A[i] != x:
                    para('El ajuste de %s no calza con cad en la línea %d' % (nombre, i + 1))
                i += 1
            if t in ' +':
                out.append(x)
    return ''.join(out + A[i:]).encode('utf-8')


def ajustes():
    return {p.relative_to(AJU).as_posix()[:-5]: p.read_bytes() for p in sorted(AJU.rglob('*.diff'))}


def junta(base):
    """cad + ajustes + lo propio = los archivos completos de CADx"""
    todo, pro = dict(base), propios()
    for n in pro:
        if n in base:
            para(n + ' está en cad y también aquí. Si es un cambio de CADx a ese archivo, hazlo en armado/' + n + ' y corre build.py')
    for n, d in ajustes().items():
        if n not in base:
            para('cad ya no tiene ' + n + ', y CADx lo ajusta en ajustes/' + n + '.diff')
        todo[n] = pon_diff(n, base[n], d)
    todo.update(pro)
    return todo


def marca(b):
    return hashlib.sha256(b).hexdigest()[:16]


def escribe(p, b):
    if p.is_file() and p.read_bytes() == b:
        return
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b)


def guarda(n, b, base):
    """Un archivo completo de armado/ vuelve a su lugar: ajuste si es de cad, o archivo propio"""
    if n in base:
        p = AJU / (n + '.diff')
        if b != base[n]:
            d = hace_diff(n, base[n], b)
            assert pon_diff(n, base[n], d) == b, n
            escribe(p, d)
        elif p.exists():
            p.unlink()
    elif n in SUELTOS or n.split('/')[0] in CARPETAS:
        escribe(RAIZ / n, b)
    else:
        para('No sé dónde guardar armado/' + n)


def publicados():
    return {n: p.read_bytes() for p in RAIZ.rglob('*') for n in [p.relative_to(RAIZ).as_posix()] if n.startswith(PUBLICA) and p.is_file()}


def recoge(base):
    """Lo que se haya editado dentro de armado/ se guarda en su lugar antes de volver a armar"""
    bien = junta(base)
    mal = [n for n, b in publicados().items() if bien.get(n) != b]
    if mal:
        para('Estos archivos son copia de armado/ y alguien los cambió aquí: ' + ', '.join(mal) + '\nPasa el cambio a cad (sirve para las dos apps) o a armado/ (solo CADx), deja la copia como estaba y vuelve a correr.')
    if not NOTAS.exists():
        return
    fijo = json.loads(FIJO.read_text(encoding='utf-8'))['commit']
    nota = json.loads(NOTAS.read_text(encoding='utf-8'))
    hecho, editados = nota['archivos'], {}
    for p in sorted(ARM.rglob('*')):
        n = p.relative_to(ARM).as_posix()
        if not p.is_file() or n in SALIDAS or n == NOTAS.name or n.startswith(NO_MIRAR) or '__pycache__' in n:
            continue
        b = p.read_bytes()
        if hecho.get(n) != marca(b):
            editados[n] = b
    if not editados:
        return
    if nota['commit'] != fijo:
        para('armado/ es de otra versión de cad y tiene cambios sin guardar: ' + ', '.join(editados) + '. Muévelos o borra armado/')
    con = [n for n, b in editados.items() if re.search(rb'^(<{7} |>{7} )', b, re.M)]
    if con:
        para('Faltan choques por resolver en armado/: ' + ', '.join(con))
    for n, b in editados.items():
        if n in bien and bien[n] != b and hecho.get(n) not in (marca(bien[n]), 'choque'):
            para(n + ' cambió en armado/ y también en su lugar de siempre. Deja uno de los dos y vuelve a correr.')
    for n, b in editados.items():
        guarda(n, b, base)
        print('guardado:', 'ajustes/' + n + '.diff' if n in base else n)


def pon_armado(todo, commit, choques=()):
    """Deja armado/ igual a «todo» y anota cómo quedó"""
    for p in sorted(ARM.rglob('*'), reverse=True) if ARM.exists() else []:
        n = p.relative_to(ARM).as_posix()
        if p.is_file() and n not in todo and n != NOTAS.name and not n.startswith(NO_MIRAR) and n not in SALIDAS:
            p.unlink()
    for n, b in todo.items():
        escribe(ARM / n, b)
    for n in publicados():
        if n not in todo:
            (RAIZ / n).unlink()
    for n, b in todo.items():
        if n.startswith(PUBLICA):
            escribe(RAIZ / n, b)
    NOTAS.write_text(json.dumps({'commit': commit, 'archivos': {n: 'choque' if n in choques else marca(b) for n, b in todo.items()}}), encoding='utf-8')


def arma():
    base = comun()
    recoge(base)
    todo = junta(base)
    pon_armado(todo, json.loads(FIJO.read_text(encoding='utf-8'))['commit'])
    return ARM


def traer(version, marcas=False):
    r = git('rev-parse', '--verify', version + '^{commit}')
    if r.returncode:
        para('No encuentro la versión ' + version + ' de cad')
    nuevo = r.stdout.decode().strip()
    fijo = json.loads(FIJO.read_text(encoding='utf-8'))
    vieja = comun()
    recoge(vieja)
    nueva, mio, listos, choques = comun(nuevo), junta(vieja), {}, []
    doble = [n for n in propios() if n in nueva]
    if doble:
        para('cad ahora trae archivos que aquí eran propios: ' + ', '.join(doble))
    for n in ajustes():
        if n not in nueva:
            para('cad quitó o movió ' + n + ', y CADx lo ajusta. Hay que pasar ajustes/' + n + '.diff a mano')
        with tempfile.TemporaryDirectory() as t:
            f = [pathlib.Path(t) / x for x in ('cadx', 'antes', 'cad')]
            for p, b in zip(f, (mio[n], vieja[n], nueva[n])):
                p.write_bytes(b)
            r = subprocess.run(['git', 'merge-file', '-p', '-L', 'CADx', '-L', 'antes', '-L', 'cad', *map(str, f)], capture_output=True)
        if r.returncode < 0 or r.returncode > 127:
            para(n + ': ' + r.stderr.decode())
        listos[n] = r.stdout
        if r.returncode:
            choques.append(n)
    if choques and not marcas:
        para('cad y CADx cambiaron lo mismo en: ' + ' '.join(choques) + '\nNo cambié nada. Para resolverlo: python3 tools/comun.py traer ' + version + ' --marcas')
    for n, b in listos.items():
        if n not in choques:
            guarda(n, b, nueva)
        elif (AJU / (n + '.diff')).exists():
            (AJU / (n + '.diff')).unlink()           # se vuelve a hacer al resolver el choque
    fijo['commit'] = nuevo
    FIJO.write_text(json.dumps(fijo, indent=2) + '\n', encoding='utf-8')
    todo = junta(nueva)
    todo.update({n: listos[n] for n in choques})
    pon_armado(todo, nuevo, choques)
    if choques:
        print('Resuelve los choques en armado/: ' + ' '.join(choques) + '\ny después corre python3 build.py')
    return choques


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2 or a[0] != 'traer':
        para(__doc__)
    sys.exit(2 if traer(a[1], '--marcas' in a) else 0)
