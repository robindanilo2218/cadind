import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
# orden de las hojas: pegado a la izquierda, estrella-triángulo al mismo nivel, última columna libre, portada, idioma y flechas
def ok(n, c, x=''): print(('PASS ' if c else 'FAIL ') + n + ('' if x == '' else ' ' + str(x)))
def textos(pg): return pg.evaluate("[].map.call(document.querySelectorAll('svg text'),function(t){return t.textContent})")

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False, granja=True)
    e.ctx.add_init_script('window.__langDefault="en"; window.__centroDefault=0'); e.open(2000); pg = e.pg
    n = [v['n'] for v in pg.evaluate("window.__plano.hv()")]
    ok('cada máquina tiene su portada antes de sus diagramas', all(n.index(m + ' · Portada') < n.index(m + ' · Fuerza 1') for m in ['Alimento', 'Pegadora de cajas', 'Bomba de agua']), n)
    def hojas():
        D = e.S(); return [{'n': h['n'], 's': [q for q in ((D if i == D['cur'] else h).get('esq') or []) if q['t'] == 'simbolo']} for i, h in enumerate(D['hojas'])]
    V = hojas()
    S = [q for v in V for q in v['s']]
    ok('los símbolos van a la izquierda de su columna', S and all((q['x'] - 50) % 100 == 30 for q in S))
    ok('la última columna queda libre', all(q['x'] < 950 for q in S))
    f1 = [v for v in V if v['n'] == 'Alimento · Fuerza 1'][0]['s']
    m = [q for q in f1 if q['s'] == 'motor6'][0]
    k = [q for q in f1 if q['s'] == 'contactor3' and m['x'] <= q['x'] <= m['x'] + 200]
    ok('los tres contactores de estrella-triángulo al mismo nivel', len(k) == 3 and len(set(q['y'] for q in k)) == 1, k)
    ok('bobinas y pilotos abajo, junto al común', all(q['y'] == 580 for q in S if q['s'] in ('bobina', 'lampara')))
    def ir(h): pg.evaluate("window.__plano.goHoja(%d)" % n.index(h)); pg.wait_for_timeout(500)
    ir('Alimento · Fuerza 1'); t = textos(pg)
    ok('en inglés de entrada', all(x in t for x in ['Project', 'Feed · Power 1', 'Mixer', 'From utility']), t[-40:])
    pg.evaluate("window.__plano.goHoja(%d)" % n.index('Alimento · Portada')); pg.wait_for_timeout(500); t = textos(pg)
    ok('la portada trae el índice', all(x in t for x in ['Electrical diagrams', 'Sheet index', 'Feed · Power 1', 'Cover']), t[:40])
    ir('Alimento · Fuerza 1')
    pg.click('#dtSig'); pg.wait_for_timeout(500)
    ok('la flecha pasa a la siguiente', pg.evaluate("window.__plano.hv().filter(function(v){return v.act})[0].n") == n[n.index('Alimento · Fuerza 1') + 1])
    pg.click('#dtAnt'); pg.wait_for_timeout(500)
    ok('y la otra regresa', pg.evaluate("window.__plano.hv().filter(function(v){return v.act})[0].n") == 'Alimento · Fuerza 1')
    def docs():
        pg.click('#dtB'); pg.wait_for_timeout(300); pg.keyboard.type('documentos por ambiente'); pg.wait_for_timeout(300); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    docs()
    sel = pg.locator('select[aria-label="Idioma del plano"]')
    ok('hay botón de idioma', sel.count() == 1)
    if sel.count():
        sel.select_option('es-en'); pg.wait_for_timeout(500)
        ok('mezclado', 'Proyecto / Project' in textos(pg))
        sel.select_option('fr'); pg.wait_for_timeout(500)
        ok('en francés', 'Mélangeur' in textos(pg))
        pg.click('text=Símbolos al centro de la columna'); pg.wait_for_timeout(600)
        x = [q['x'] for v in hojas() for q in v['s']]
        ok('al centro mueve lo puesto', x and all((a - 50) % 100 == 50 for a in x))
        D = e.S(); pg.evaluate("t=>window.__plano.load(t)", __import__('json').dumps(D)); pg.wait_for_timeout(400)
        ok('la portada se guarda y se abre igual', sum(1 for i, h in enumerate(e.S()['hojas']) for q in ((e.S() if i == e.S()['cur'] else h).get('esq') or []) if q['t'] == 'marco' and q.get('v') == 'port') == 3)
    ok('sin errores', not e.errs, e.errs[:3])
