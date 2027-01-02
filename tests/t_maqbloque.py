"""Máquinas como bloques en el plano de la planta (src/maqbloque.js): se ponen con su medida real y abren su diagrama, gabinete y mantenimiento."""
from common import *
import json, sys
bad = 0
def ok(n, c, x=''):
    global bad
    bad += not c
    print(('PASS ' if c else 'FAIL ') + n + ('' if c else ' ' + str(x)[:600]))
with sync_playwright() as p:
    for mobile, w, h in ((False, 1280, 820), (True, 390, 844)):
        e = Ed(p, mobile=mobile, w=w, h=h, full=False, croquis=False).open(800); pg = e.pg; pg.set_default_timeout(5000)
        err = []; pg.on('pageerror', lambda x: err.append(str(x)))
        api = lambda s, a=None: pg.evaluate(s, a)
        pre = 'teléfono: ' if mobile else ''
        api("o=>window.__plano.nave.pon(o)", dict(n='Planta', w=40, l=60, h=8, sep=6, int=0, lados=['bajo'] * 4, hb=1.5))
        planta = e.S()['cur'] if 'cur' in e.S() else None
        r = api("o=>window.__plano.maq.pon(o)", dict(n='Corrugadora 1', l=50, w=5)); pg.wait_for_timeout(250)
        S = e.S(); b = [o for o in S['objs'] if o['t'] == 'm:maquina']
        ok(pre + 'el bloque entra con su largo y ancho reales', r['ok'] and len(b) == 1 and abs(b[0]['w'] / b[0]['h'] - 10) < .1, (r, b))
        ok(pre + 'si no cabe acostada en la nave, queda de pie', b[0].get('rot') == 90, b)
        bt = lambda t: pg.locator('#insp button', has_text=t)
        ok(pre + 'su tarjeta trae Diagrama, Gabinete, Mantenimiento y Documentos', all(bt(t).count() == 1 for t in ('Diagrama', 'Gabinete', 'Mantenimiento', 'Documentos')))
        e.shot('maq_tarjeta' + ('_tel' if mobile else ''))
        bt('Gabinete').click(); pg.wait_for_timeout(150); ok(pre + 'sin diagrama avisa y no hace hojas', len(e.S()['hojas']) == len(S['hojas']))
        bt('Diagrama').click(); pg.wait_for_timeout(500)
        H = [q['n'] for q in e.S()['hojas']]
        ok(pre + '«Diagrama» hace la hoja de esa máquina y ofrece circuitos', 'Corrugadora 1 · Diagrama' in H and pg.locator('.sdcard[data-c="directo"]').count() == 1, H)
        pg.locator('.sdcard[data-c="directo"]').click(); pg.wait_for_timeout(200)
        ok(pre + 'el circuito nuevo queda en ese ambiente', pg.input_value('#dlg input[aria-label="Ambiente"]') == 'Corrugadora 1')
        pg.locator('#dlg button', has_text='Poner').click(); pg.wait_for_timeout(300)
        api("window.__plano.mant.docs('Corrugadora 1')"); pg.wait_for_timeout(200)
        pg.locator('#dlg button', has_text='Ver en la planta').click(); pg.wait_for_timeout(300)
        ok(pre + '«Ver en la planta» vuelve a su bloque elegido', bt('Diagrama').count() == 1 and any(o['t'] == 'm:maquina' for o in e.S().get('objs') or []))
        n = len(e.S()['hojas']); bt('Mantenimiento').click(); pg.wait_for_timeout(500)
        H = [q['n'] for q in e.S()['hojas']]; ok(pre + '«Mantenimiento» abre la hoja de esa máquina', len(H) > n and any(q.startswith('Corrugadora 1 · Mantenimiento') for q in H), H)
        if not mobile:
            api("window.__plano.mant.docs('Corrugadora 1')"); pg.locator('#dlg button', has_text='Ver en la planta').click(); pg.wait_for_timeout(300)
            pg.locator('#insp button', has_text='Pieza').click()
            i = pg.locator('#insp input[aria-label="Nombre de la pieza"]'); i.fill('Corrugadora A'); i.press('Enter'); pg.wait_for_timeout(300)
            S = e.S(); H = [q['n'] for q in S['hojas']]; am = set()
            for q in [S] + S['hojas']:
                am |= {x.get('am') for x in q.get('esq') or [] if x.get('t') == 'marco' and x.get('am')}
            ok('al cambiarle el nombre se van con ella sus hojas', am == {'Corrugadora A'} and 'Corrugadora A · Diagrama' in H, (am, H))
            r = api("o=>window.__plano.maq.pon(o)", dict(n='', l=8, w=3)); ok('sin nombre toma «Máquina 1»', r['n'] == 'Máquina 1', r)
            ok('la que no cabe avisa', not api("o=>window.__plano.maq.pon(o)", dict(n='X', l=900, w=900))['ok'])
            S = e.S(); api("t=>window.__plano.load(t)", json.dumps(S))
            ok('se guarda con el plano', [q['n'] for q in api("window.__plano.maq.bloques()")] == ['Corrugadora A', 'Máquina 1'])
            api("window.__plano.maq.abre()"); e.shot('maq_ventana'); pg.locator('#dlg button', has_text='Poner').click(); pg.wait_for_timeout(200); ok('la ventana «Máquina» la pone', api("document.getElementById('dlg').hidden"))
            e.shot('maq_planta')
        ok(pre + 'sin errores de JavaScript', not err, err)
        e.close()
print('== t_maqbloque  FAIL=%d' % bad)
sys.exit(1 if bad else 0)
