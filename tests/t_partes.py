"""Proyecto por partes (.zip): la planta y cada máquina en su carpeta (src/partes.js)."""
import common
from common import *
import json, sys, io, zipfile, base64
bad = 0
def ok(n, c, x=''):
    global bad
    bad += not c
    print(('PASS ' if c else 'FAIL ') + n + ('' if c else ' ' + str(x)[:600]))
def marcos(S):
    return sorted(x.get('am', '') for q in [S] + (S.get('hojas') or []) for x in q.get('esq') or [] if x.get('t') == 'marco')
def bloques(S):
    return sorted(o['n'] for q in [S] + (S.get('hojas') or []) for o in q.get('objs') or [] if o['t'] == 'm:maquina')
servir()
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=820, full=False, croquis=False).open(800); pg = e.pg; pg.set_default_timeout(5000)
    err = []; pg.on('pageerror', lambda x: err.append(str(x)))
    api = lambda s, a=None: pg.evaluate(s, a)
    api("o=>window.__plano.nave.pon(o)", dict(n='Planta', w=40, l=60, h=8, sep=6, int=0, lados=['bajo'] * 4, hb=1.5))
    for n in ('Corrugadora', 'Imprenta ñ'):
        r = api("o=>window.__plano.maq.pon(o)", dict(n=n, l=20, w=3)); ok('entra ' + n, r['ok'], r)
        api("([i,o])=>window.__plano.gab.pon(i,o)", ['directo', dict(eq=n + ' motor', esp='3 HP', am=n)])
    A = e.S()
    raw = base64.b64decode(api("()=>{var u=window.__plano.partes.zip(),s='';for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}"))
    z = zipfile.ZipFile(io.BytesIO(raw)); N = z.namelist()
    ok('el zip trae la planta y cada máquina en su carpeta', z.testzip() is None and {'proyecto.json', 'planta/planta.json', 'maquinas/corrugadora/plano.json', 'maquinas/corrugadora/electrico.json', 'maquinas/imprenta-n/electrico.json'} <= set(N), N)
    pl = json.loads(z.read('planta/planta.json'))
    ok('la planta va sin los bloques de máquina', not any(o['t'] == 'm:maquina' for q in pl['hojas'] for o in q.get('objs') or []))
    def abre(data, quitar=()):
        pg.locator('[aria-label^="Guardar y abrir"]:visible').first.click(); pg.click('#dlg [data-t="a"]')
        pg.set_input_files('#dlg input[type=file]', files=[dict(name='p.zip', mimeType='application/zip', buffer=data)]); pg.wait_for_timeout(500)
        for t in quitar: pg.locator('#dlg button', has_text=t).click()
        recarga(pg, lambda: pg.locator('#dlg button', has_text='Abrir').last.click()); pg.wait_for_timeout(600)
    abre(raw)
    B = e.S()
    ok('abierto entero: las mismas hojas, máquinas y diagramas', [q['n'] for q in B['hojas']] == [q['n'] for q in A['hojas']] and marcos(B) == marcos(A) and bloques(B) == bloques(A), ([q['n'] for q in B['hojas']], marcos(B), bloques(B)))
    abre(raw, quitar=('Imprenta ñ',))
    C = e.S()
    ok('sin marcar una máquina, no vienen ni su bloque ni sus hojas', bloques(C) == ['Corrugadora'] and set(marcos(C)) == {'Corrugadora'}, (bloques(C), marcos(C)))
    # un zip vuelto a comprimir y sin la carpeta de una máquina
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as w:
        for n in N:
            if not n.startswith('maquinas/corrugadora/'): w.writestr(n, z.read(n))
    abre(out.getvalue())
    D = e.S()
    ok('borrando su carpeta del zip (comprimido) también se abre', bloques(D) == ['Imprenta ñ'] and set(marcos(D)) == {'Imprenta ñ'}, (bloques(D), marcos(D)))
    abre(raw)
    api("window.__plano.partes.quita('Corrugadora')"); pg.wait_for_timeout(300); E = e.S()
    ok('«Quitar máquina» saca su bloque y sus hojas', bloques(E) == ['Imprenta ñ'] and set(marcos(E)) == {'Imprenta ñ'}, (bloques(E), marcos(E)))
    ok('sin errores de JavaScript', not err, err); e.close()
print('== t_partes  FAIL=%d' % bad)
sys.exit(1 if bad else 0)
