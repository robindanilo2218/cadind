import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
# la etiqueta de qué es cada símbolo: la usual, la escrita («Qué es») y «-» para quitarla
def ok(n, c, x=''): print(('PASS ' if c else 'FAIL ') + n + ('' if x == '' else ' ' + str(x)))
def textos(pg): return pg.evaluate("[].map.call(document.querySelectorAll('svg text'),function(t){return t.textContent})")

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=900, full=False, croquis=False).open(900); pg = e.pg
    pg.click('#dock [data-cat=ind]'); pg.wait_for_timeout(150)
    pg.click('#dockStrip [data-tool="i:motor3"]'); pg.wait_for_timeout(300); pg.keyboard.press('Escape')
    q = pg.evaluate("window.__plano.ind.poner('pulsador_na',300,300)"); pg.wait_for_timeout(300)
    ok('sale «Marcha» sin escribir nada', 'Marcha' in textos(pg))
    pg.evaluate("i=>window.__plano.selOne('esq:'+i)", q); pg.wait_for_timeout(300)
    campo = pg.locator('input[aria-label="Qué es"]')
    ok('la tarjeta trae «Qué es»', campo.count() >= 1)
    campo.first.fill('Marcha de la banda'); campo.first.press('Tab'); pg.wait_for_timeout(400)
    t = textos(pg)
    ok('se ve lo escrito, en renglones cortos', 'Marcha de la' in t and 'banda' in t, [x for x in t if 'banda' in x or 'Marcha' in x])
    ok('se guarda con el plano', [q.get('que') for q in e.S()['esq'] if q['t'] == 'simbolo'] == ['Marcha de la banda'])
    campo.first.fill('-'); campo.first.press('Tab'); pg.wait_for_timeout(400)
    ok('con «-» se quita', 'Marcha' not in textos(pg))
    ok('sin errores', not e.errs, e.errs if e.errs else '')
