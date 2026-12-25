"""Cargar el JSON de una máquina desde un archivo: «Máquinas y gabinetes» y «Guardar y abrir», en el teléfono y en el ordenador."""
import sys, json, os, tempfile, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


tmp = tempfile.mkdtemp()


def archivo(n, d):
    f = os.path.join(tmp, n)
    open(f, 'w', encoding='utf-8').write(d if isinstance(d, str) else json.dumps(d, ensure_ascii=False))
    return f


# una máquina inventada, con módulos, programa y fallas
senales, logica = {}, {}
for m in range(30):
    for b in range(8):
        senales['I%d.%d' % (m, b)] = {'tipo': 'DI', 'nombre': 'Sensor %d.%d' % (m, b), 'modulo': 'EB%d' % m}
        senales['Q%d.%d' % (m, b)] = {'tipo': 'DO', 'nombre': 'Motor %d.%d' % (m, b), 'modulo': 'AB%d' % m}
        logica['Q%d.%d' % (m, b)] = [{'tipo': 'bobina', 'donde': 'FC1', 'expr': ['y', [['sen', 'I%d.%d' % (m, b)], ['no', ['sen', 'I0.0']]]]}]
prensa = archivo('prensa.json', {'formato': 'visor-maquinas', 'version': 1, 'maquina': {'id': 'prensa', 'nombre': 'Prensa de prueba'},
      'modulos': [{'id': e + str(m), 'tipo': t, 'modelo': '8x24V', 'ubicacion': 'Gabinete %d' % (m // 5)} for m in range(30) for e, t in (('EB', 'DI'), ('AB', 'DO'))],
      'senales': senales, 'logica': logica, 'fallas': [{'id': 'f1', 'nombre': 'No arranca', 'causa': ['sen', 'I0.0'], 'pasos': ['Mira el paro']}], 'planos': []})
# una máquina de más de 8 MB: el límite de los planos no es el de las máquinas
grande = json.load(open(prensa, encoding='utf-8'))
grande['maquina']['nombre'] = 'Grande'
grande['relleno'] = 'x' * 9000000
grande = archivo('grande.json', grande)
rara = archivo('rara.json', {'formato': 'visor-maquinas', 'version': 1, 'maquina': {'nombre': 'Rara'}, 'planos': 5})
minima = archivo('minima.json', {'formato': 'visor-maquinas', 'version': 1, 'maquina': {'nombre': 'Mínima'}})
# como el portón: tres hojas ya dibujadas y nada de programa; y el mismo plano guardado con esta app
hoja = lambda i: {'id': 'h%d' % i, 'titulo': 'Rev 2 · %d' % i, 'tipo': 'esquema', 'dibujo': {'ancho': 1100, 'alto': 800, 'elementos': [{'t': 'texto', 'x': 90, 'y': 90, 's': 'Hoja %d' % i, 'tam': 20}]}}
porton = archivo('porton.json', {'formato': 'visor-maquinas', 'version': 1, 'maquina': {'id': 'porton', 'nombre': 'Portón'}, 'modulos': [], 'senales': {}, 'logica': {}, 'planos': [hoja(1), hoja(2), hoja(3)]})
otro = archivo('otro.json', {'a': 1})
roto = archivo('roto.json', '{')
gordo = archivo('gordo.json', '{"a":"' + 'x' * 9000000 + '"}')
H3 = "!document.getElementById('dlg').hidden&&document.querySelector('#dlg h3')&&document.querySelector('#dlg h3').textContent"


def espera(pg, js, ms=20000):
    try: pg.wait_for_function(js, timeout=ms); return True
    except Exception: return False


def elige(pg, boton, f):
    with pg.expect_file_chooser() as fc: boton.click()
    fc.value.set_files(f)


def maquinas(pg, f):
    pg.evaluate("window.__plano.openMaquinas()")
    elige(pg, pg.locator('#dlg button', has_text='Cargar archivo .json'), f)


def nhojas(e): return len(e.S().get('hojas') or [])


try:
    with sync_playwright() as p:
        for movil in (True, False):
            q = 'celular' if movil else 'ordenador'
            e = Ed(p, mobile=movil, w=390 if movil else 1200, h=844, stub=False).open(900); pg = e.pg
            maquinas(pg, prensa)
            ok(q + ': al cargar el archivo sale la máquina', espera(pg, H3 + "==='Abrir Prensa de prueba'"), pg.evaluate(H3))
            ok(q + ': nada se sale de la ventana', pg.evaluate("(()=>{const b=document.querySelector('#dlg .box');return b.scrollWidth<=b.clientWidth+1})()"))
            pg.screenshot(path=os.path.join(ROOT, 'shots', 'maqcargar_%s.png' % q))
            ok(q + ': en el teléfono no se filtra por tipo de archivo', pg.evaluate("document.querySelector('input[aria-label=\"JSON de la máquina\"]').accept") == ('' if movil else '.json,application/json'))
            pg.locator('#dlg button', has_text='Plano completo').click()
            ok(q + ': «Plano completo» arma sus hojas', espera(pg, "document.getElementById('dlg').hidden") and e.S().get('maq', {}).get('nombre') == 'Prensa de prueba' and nhojas(e) > 50, nhojas(e))
            pg.wait_for_timeout(600); n = nhojas(e); txt = pg.evaluate("window.__plano.state()")
            pg.screenshot(path=os.path.join(ROOT, 'shots', 'maqcargar_plano_%s.png' % q))
            ok(q + ': el plano entero queda guardado en el aparato', pg.evaluate("localStorage.getItem('plano-editor-v1')") == txt)
            # con el equipo muy cargado, el Chrome de las pruebas a veces pierde TODO lo guardado al recargar, aun sin la app: «testigo» lo detecta y se repite
            for _ in range(4):
                pg.evaluate("t=>{localStorage.setItem('testigo','1');localStorage.setItem('plano-editor-v1',t)}", txt)
                pg.reload(); pg.wait_for_timeout(900)
                if pg.evaluate("localStorage.getItem('testigo')"): break
            ok(q + ': y siguen ahí al volver a abrir la app', nhojas(e) == n, nhojas(e))

            # los que no sirven avisan y no tocan el plano
            for f, dice in ((otro, 'no es de una máquina'), (roto, 'no es un JSON'), (rara, 'no se pudieron leer')):
                maquinas(pg, f)
                ok(q + ': ' + os.path.basename(f) + ' avisa dentro de la ventana', espera(pg, "(document.getElementById('maqMsg')||{textContent:''}).textContent.includes('%s')" % dice, 4000))
                ok(q + ': ' + os.path.basename(f) + ' no toca el plano', nhojas(e) == n)
            maquinas(pg, minima); espera(pg, H3 + "==='Abrir Mínima'")
            pg.locator('#dlg button', has_text='Plano completo').click()
            ok(q + ': una máquina casi vacía también abre', espera(pg, "document.getElementById('dlg').hidden", 5000) and e.S().get('maq', {}).get('nombre') == 'Mínima')

            # el portón: por los dos lados, y también su plano guardado con la app
            def en_archivo(f):
                pg.evaluate("window.__plano.openArchivo('a')"); elige(pg, pg.locator('#dlg label.filebtn'), f)
            HOJAS = ['Rev 2 · 1', 'Rev 2 · 2', 'Rev 2 · 3']
            for via, abre in (('Máquinas', lambda f: maquinas(pg, f)), ('Guardar y abrir', en_archivo)):
                abre(porton); espera(pg, H3 + "==='Abrir Portón'")
                b = pg.locator('#dlg button.on').first
                ok(q + ': ' + via + ': ofrece primero sus 3 hojas dibujadas', b.inner_text() == 'Las 3 hojas dibujadas')
                b.click(); pg.wait_for_timeout(300)
                ok(q + ': ' + via + ': y las abre', [x['n'] for x in e.S()['hojas']] == HOJAS)
                copia = archivo('copia.json', pg.evaluate("window.__plano.state()"))
                pg.evaluate("t=>window.__plano.maqCompleto(t)", open(minima, encoding='utf-8').read())
                abre(copia); pg.wait_for_timeout(500)
                ok(q + ': ' + via + ': el plano guardado con la app también abre', [x['n'] for x in e.S()['hojas']] == HOJAS and pg.evaluate("document.getElementById('dlg').hidden"))

            # «Guardar y abrir» › Abrir reconoce que es una máquina
            pg.evaluate("window.__plano.openArchivo('a')")
            elige(pg, pg.locator('#dlg label.filebtn'), grande)
            ok(q + ': «Guardar y abrir» abre una máquina de más de 8 MB', espera(pg, H3 + "==='Abrir Grande'"), pg.evaluate(H3))
            pg.evaluate("window.__plano.openArchivo('a')")
            elige(pg, pg.locator('#dlg label.filebtn'), gordo)
            ok(q + ': y un plano de más de 8 MB se sigue rechazando', espera(pg, "document.getElementById('arMsg').textContent.includes('muy grande')", 5000))
            ok(q + ': sin errores de la página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs)
            e.b.close()
finally:
    shutil.rmtree(tmp, ignore_errors=True)
