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
    ok('bobinas y pilotos abajo, junto al común', all(q['y'] == 580 for v in V if 'Variador' not in v['n'] for q in v['s'] if q['s'] in ('bobina', 'lampara')))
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

# rótulos de la puerta y las consolas, y el HMI
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=900, full=False, croquis=False, granja=True)
    e.ctx.add_init_script('window.__langDefault="en"; window.__centroDefault=0'); e.open(1500); pg = e.pg
    def hojas():
        D = e.S(); return [(h['n'], (D if i == D['cur'] else h).get('esq') or []) for i, h in enumerate(D['hojas'])]
    n = [h for h, _ in hojas()]
    ok('la granja trae su hoja de rótulos', 'Alimento · Gabinete 2' in n, n)
    pg.evaluate("window.__plano.goHoja(%d)" % n.index('Alimento · Gabinete 2')); pg.wait_for_timeout(600); t = textos(pg)
    ok('cada botón de la puerta tiene su rótulo', all(x in t for x in ['Door', 'Conveyor 1', 'Start', 'Stop', 'E-stop', 'Running', 'Reset', 'Forward', 'Reverse']), t[:30])
    e.shot('rotulos')
    pg.evaluate("window.__plano.goHoja(%d)" % n.index('Alimento · Mando 1')); pg.wait_for_timeout(600)
    b = [q for q in dict(hojas())['Alimento · Mando 1'] if q.get('s') == 'pulsador_na'][0]['id']
    pg.evaluate("i=>window.__plano.selOne('esq:'+i)", b); pg.wait_for_timeout(300)
    pg.locator('select[aria-label="Va en"]').first.select_option('k'); pg.wait_for_timeout(400)
    ok('se puede mandar a una consola', pg.locator('input[aria-label="Consola"]').count() >= 1)
    h = pg.evaluate("window.__plano.ind.poner('hmi',800,300)"); pg.wait_for_timeout(300)
    ok('hay símbolo de HMI', any(q.get('s') == 'hmi' for _, L in hojas() for q in L))
    pg.evaluate("window.__plano.gab.ver('gab','Alimento')"); pg.wait_for_timeout(600)
    todo = []
    for h2 in [v['n'] for v in pg.evaluate("window.__plano.hv()") if v['n'].startswith('Alimento · Gabinete ')]:
        pg.evaluate("window.__plano.goHoja(%d)" % [v['n'] for v in pg.evaluate("window.__plano.hv()")].index(h2)); pg.wait_for_timeout(600); todo += textos(pg)
    t = todo
    ok('la consola sale aparte con lo suyo', 'Console 1' in t and 'HMI' in t, t[:40])
    e.shot('consola')
    ok('sin errores', not e.errs, e.errs[:3])

# la nave o granja se ve aparte, como «⌂ Casa»
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=900, full=True, croquis=False, granja=True).open(1500); pg = e.pg
    ok('hay botón «⌂ Nave» junto a «⌂ Casa»', pg.locator('#hojas button.nave').count() == 1)
    pg.click('#hojas button.nave'); pg.wait_for_timeout(1200)
    def vista(): return pg.evaluate("[].map.call(document.querySelectorAll('#sdg .casapg text'),function(t){return t.textContent})")
    t = vista()
    ok('se ve la granja sola', 'Granja' in t and 'Planta baja' not in t, t[:20])
    pg.click('#sdg [aria-label="Volver al plano"]'); pg.wait_for_timeout(700)
    pg.click('#hojas button.casa:not(.nave)'); pg.wait_for_timeout(1200); t = vista()
    ok('y «⌂ Casa» sigue con la casa', 'Granja' not in t and any('Planta baja' in x for x in t), t[:20])
    ok('sin errores', not e.errs, e.errs[:3])
