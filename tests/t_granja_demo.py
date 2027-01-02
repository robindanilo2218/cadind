import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# El plano de ejemplo de CADx: la casa de cad y, después, la granja con sus máquinas.
with sync_playwright() as p:
    c = Ed(p, mobile=False, w=900, h=1100, croquis=False, muestra=True).open(1000)
    casa = [v['n'] for v in c.pg.evaluate("window.__plano.hv()")]; c.close()
    e = Ed(p, mobile=False, w=900, h=1100, croquis=False, granja=True).open(1000)
    pg = e.pg
    n = [v['n'] for v in pg.evaluate("window.__plano.hv()")]
    ok('primero las hojas de la casa y luego la granja', n[:len(casa) + 1] == casa + ['Granja'] and len(n) > len(casa) + 8, n)
    maq = [b['n'] for b in pg.evaluate("window.__plano.maq.bloques()")]
    ok('la granja trae sus tres máquinas', maq == ['Alimento', 'Pegadora de cajas', 'Bomba de agua'], maq)
    ok('la grande trae gabinete y «Calor y aire»', {'Alimento · Gabinete', 'Alimento · Calor y aire'} <= set(n))
    ok('sin errores de página', not [x for x in e.errs if 'accounts.google' not in x[1]], e.errs)
    e.close()
