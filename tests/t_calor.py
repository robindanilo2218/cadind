"""Calor del gabinete y aire acondicionado (src/calor.js)."""
from common import *
import sys
bad = 0
def ok(n, c, x=''):
    global bad
    bad += not c
    print(('PASS ' if c else 'FAIL ') + n + ('' if c else ' ' + str(x)[:600]))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=820, full=False, croquis=False).open(800); pg = e.pg; pg.set_default_timeout(5000)
    err = []; pg.on('pageerror', lambda x: err.append(str(x)))
    api = lambda s, a=None: pg.evaluate(s, a)
    ok('sin diagrama no hay calor', api("window.__plano.calor('').P") == 0)
    for id, eq, esp in (('entrada', 'Entrada', ''), ('variador', 'Ventilador 1', '10 HP 460 V'), ('directo', 'Conveyor 1', '3 HP')):
        api("([i,o])=>window.__plano.gab.pon(i,o)", [id, dict(eq=eq, esp=esp)])
    C = api("window.__plano.calor('')"); print(C['P'], C['G']['W'], C['G']['H'], C['G']['D'], round(C['A'], 2), C['T'])
    v = [r for r in C['R'] if r['q'].startswith('Variador')]
    ok('el variador de 10 HP suelta el 3 %', len(v) == 1 and v[0]['w'] == 224 and not C['sup'], (v, C['sup']))
    ok('el total es la suma de la tabla', C['P'] == sum(r['w'] * r['c'] for r in C['R']) + C['cab'], C)
    W, H, D = (C['G'][k] / 1000 for k in 'WHD')
    A = 1.8 * H * (W + D) + 1.4 * W * D if C['G']['H'] > 1200 else 1.4 * W * (H + D) + 1.8 * D * H
    t = {r['tu']: r for r in C['T']}
    ok('temperatura sin enfriar = fuera + P/(k·A)', all(abs(r['sin'] - (u + C['P'] / (5.5 * A))) <= .5 for u, r in t.items()), t)
    ok('a 45 °C afuera hay que sacar el calor más lo que entra', abs(t[45]['q'] - (C['P'] + 5.5 * A * 10)) <= 1 and t[45]['equipo'] >= t[45]['q'] * 1.2 and not t[45]['vent'], t[45])
    api("window.__plano.gab.ver('calor')"); pg.wait_for_timeout(300)
    tx = ' | '.join(api("Array.from(document.querySelectorAll('#gDyn text')).map(t=>t.textContent)"))
    ok('la hoja «Calor y aire» se dibuja', 'Calor total: %d W' % C['P'] in tx and '45 °C' in tx, tx); e.shot('calor')
    api("window.__plano.mant.docs('')"); pg.locator('#dlg button', has_text='40 °C').click(); pg.wait_for_timeout(200)
    C2 = api("window.__plano.calor('')"); ok('con 40 °C por dentro pide menos aire', C2['tmax'] == 40 and C2['T'][3]['q'] < t[45]['q'], C2['T'])
    ok('sin errores de JavaScript', not err, err); e.close()
print('== t_calor  FAIL=%d' % bad)
sys.exit(1 if bad else 0)
