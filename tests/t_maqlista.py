"""La lista de máquinas: tools/indice_maquinas.py, la carpeta «maquinas» del sitio y «Elegir carpeta…» (también con file://)."""
import sys, json, os, shutil, socket, subprocess, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


def maq(i, n):
    return {'formato': 'visor-maquinas', 'version': 1, 'maquina': {'id': i, 'nombre': n, 'plc': 'S7'},
            'modulos': [{'id': 'EB0', 'tipo': 'DI', 'modelo': '8DI'}],
            'senales': {'I0.0': {'tipo': 'DI', 'nombre': 'Paro', 'modulo': 'EB0'}}, 'logica': {}, 'fallas': [], 'planos': []}


site = tempfile.mkdtemp(); mq = os.path.join(site, 'maquinas')
shutil.copy(os.path.join(ROOT, 'index.html'), site)
for ruta, d in {'uno/uno.json': maq('uno', 'Zeta uno'), 'línea 2/dos ñ.json': maq('dos', 'Alfa dos'), 'otro.json': {'a': 1}, 'plantilla_maquina.json': maq('p', 'Plantilla')}.items():
    f = os.path.join(mq, ruta); os.makedirs(os.path.dirname(f), exist_ok=True)
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False)
open(os.path.join(mq, 'roto.json'), 'w').write('{')
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'indice_maquinas.py'), mq], capture_output=True, text=True)
ix = json.load(open(os.path.join(mq, 'index.json'), encoding='utf-8'))['maquinas']
ok('el script lista solo las máquinas, por nombre, y salta la plantilla, el roto y el que no es', r.returncode == 0 and [m['nombre'] for m in ix] == ['Alfa dos', 'Zeta uno'], [m['archivo'] for m in ix])

BOT = "[...document.querySelectorAll('#dlg .maqlista button')].map(b=>b.textContent)"


def abre(pg, n):
    pg.evaluate("window.__plano.openMaquinas()"); pg.wait_for_timeout(500)
    pg.locator('#dlg .maqlista button', has_text=n).click(); pg.wait_for_timeout(500)
    return pg.inner_text('#dlg h3')


s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-I', '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', site], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(.6)
try:
    with sync_playwright() as p:
        e = Ed(p, mobile=False, w=1200, h=900); pg = e.pg
        pg.goto('http://127.0.0.1:%d/index.html' % port); pg.wait_for_timeout(1200)
        pg.evaluate("window.__plano.openMaquinas()"); pg.wait_for_timeout(500)
        ok('en el sitio salen las dos máquinas y el botón de carpeta', pg.evaluate(BOT) == ['Alfa dos', 'Zeta uno', 'Elegir carpeta…'], pg.evaluate(BOT))
        ok('se abre una con espacios y ñ en la ruta', abre(pg, 'Alfa dos') == 'Abrir Alfa dos')
        ok('el índice no puede salir de la carpeta', pg.evaluate("[ 'a/b.json','../x.json','a/../x.json','/x.json','https://x.y/a.json','a//b.json','a.txt','a%2e.json' ].map(window.__plano.maqlRuta)") == [True] + [False] * 7)
        ix.append({'nombre': 'Nueva', 'archivo': 'uno/uno.json'}); json.dump({'maquinas': ix}, open(os.path.join(mq, 'index.json'), 'w', encoding='utf-8'))
        pg.evaluate("window.__plano.openMaquinas()"); pg.wait_for_timeout(500)
        ok('una máquina nueva sale sin recargar la página', 'Nueva' in pg.evaluate(BOT))
        ok('sin errores de la página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs); e.b.close()

        for movil in (False, True):
            q = 'celular' if movil else 'ordenador'
            e = Ed(p, mobile=movil, w=390 if movil else 1200, h=844).open(900); pg = e.pg
            pg.evaluate("window.__plano.openMaquinas()"); pg.wait_for_timeout(300)
            ok(q + ': con doble clic (file://) solo sale el botón de carpeta', pg.evaluate(BOT) == ['Elegir carpeta…'], pg.evaluate(BOT))
            with pg.expect_file_chooser() as fc: pg.locator('#dlg .maqlista button').click()
            
            if movil:      # como en un teléfono que no deja elegir carpetas: se marcan los archivos sueltos
                pg.evaluate("document.querySelector('input[aria-label=\"Carpeta de máquinas\"]').webkitdirectory=false")
                fc.value.set_files([os.path.join(a, f) for a, _, fs in os.walk(mq) for f in fs])
            else: fc.value.set_files(mq)
            pg.wait_for_timeout(900)
            ok(q + ': la carpeta elegida muestra sus máquinas', pg.evaluate(BOT) == ['Alfa dos', 'Zeta uno', 'Elegir otra vez la carpeta…'], pg.evaluate(BOT))
            ok(q + ': dice cuántos .json no son de máquinas', 'sin contar 2 .json' in pg.inner_text('#dlg .maqlista'))
            ok(q + ': nada se sale de la ventana', pg.evaluate("(()=>{const b=document.querySelector('#dlg .box');return b.scrollWidth<=b.clientWidth+1})()"))
            pg.screenshot(path=os.path.join(ROOT, 'shots', 'maqlista_%s.png' % q))
            ok(q + ': y se abre la elegida', abre(pg, 'Zeta uno') == 'Abrir Zeta uno')
            pg.locator('#dlg button', has_text='Abrir').first.click(); pg.wait_for_timeout(700)
            ok(q + ': sus hojas quedan en el plano', e.S().get('maq', {}).get('id') == 'uno')
            ok(q + ': sin errores de la página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs); e.b.close()
finally:
    srv.terminate(); shutil.rmtree(site, ignore_errors=True)
