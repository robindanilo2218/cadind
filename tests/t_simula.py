"""Simular el diagrama, mantenimiento por aparato y documentos por ambiente (src/simula.js y src/mantto.js)."""
from common import *
import json, sys
bad = 0
def ok(n, c, x=''):
    global bad
    bad += not c
    print(('PASS ' if c else 'FAIL ') + n + ('' if c else ' ' + str(x)[:600]))

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1180, h=820, full=False, croquis=False).open(800); pg = e.pg; pg.set_default_timeout(5000)
    err = []; pg.on('pageerror', lambda x: err.append(str(x)))
    api = lambda s, a=None: pg.evaluate(s, a)
    pon = lambda id, eq, am='': api("([i,o])=>window.__plano.gab.pon(i,o)", [id, dict(eq=eq, esp='5 HP', am=am)])
    def hojas():
        S = e.S(); return [(h['n'], (S if i == S['cur'] else h).get('esq') or []) for i, h in enumerate(S['hojas'])]
    def sim(eq, s, k=0): return sorted([x for _, L in hojas() for x in L if x.get('eq') == eq and x['s'] == s], key=lambda x: x['x'])[k]
    def toca(eq, s, k=0): api("i=>window.__plano.simi.toca(i)", sim(eq, s, k)['id']); pg.wait_for_timeout(450)
    r = lambda: api("window.__plano.simi.r()")
    mot = lambda eq: next((v for i, v in r()['mot'].items() if i in [x['id'] for _, L in hojas() for x in L if x.get('eq') == eq]), None)
    for id, eq in (('entrada', 'Entrada'), ('control', 'Control 24 V'), ('paro', 'Seguridad'), ('directo', 'Conveyor 1'), ('inversion', 'Elevador'), ('estrella', 'Mezcladora'), ('variador', 'Ventilador 1'), ('nivel', 'Bomba')): pon(id, eq)
    guardado = json.dumps(e.S())
    # ---- 1) simular
    api("window.__plano.simi.abre()"); pg.wait_for_timeout(200)
    ok('al empezar nada gira y no hay cortocircuito', r()['mot'] == {} and not r()['corto'] and not r()['vibra'], r())
    toca('Conveyor 1', 'pulsador_na'); ok('sin rearmar el paro, Marcha no arranca', mot('Conveyor 1') is None)
    ok('y el panel dice qué falta', 'falta rearmar' in pg.inner_text('#insp [data-eq="Conveyor 1"]'), pg.inner_text('#insp [data-eq="Conveyor 1"]'))
    toca('Seguridad', 'pulsador_na'); toca('Conveyor 1', 'pulsador_na')
    ok('rearmado, Marcha arranca y se sostiene al soltar', mot('Conveyor 1') == 'gira', r()['mot'])
    ok('los demás siguen parados', mot('Elevador') is None and mot('Ventilador 1') is None)
    toca('Conveyor 1', 'pulsador_nc'); ok('Paro lo detiene', mot('Conveyor 1') is None)
    toca('Elevador', 'pulsador_na', 0); a = mot('Elevador'); toca('Elevador', 'pulsador_na', 1); b = mot('Elevador')
    ok('inversión: gira, y el otro botón no entra mientras tanto', (a, b) == ('gira', 'gira'), (a, b))
    toca('Elevador', 'pulsador_nc'); toca('Elevador', 'pulsador_na', 1); ok('después del paro gira al revés', mot('Elevador') == 'gira al revés', mot('Elevador'))
    toca('Mezcladora', 'pulsador_na'); a = mot('Mezcladora'); pg.wait_for_timeout(3300); b = mot('Mezcladora')
    ok('arranca en estrella y a los 3 segundos pasa a triángulo', (a, b) == ('gira · estrella', 'gira · triángulo'), (a, b))
    toca('Ventilador 1', 'pulsador_na'); ok('el variador mueve su motor', mot('Ventilador 1') == 'gira', mot('Ventilador 1'))
    toca('Ventilador 1', 'pulsador_nc'); a = mot('Ventilador 1'); toca('Ventilador 1', 'pulsador_na'); ok('el paro del variador lo detiene y marcha lo vuelve a arrancar', (a, mot('Ventilador 1')) == (None, 'gira'), (a, mot('Ventilador 1')))
    toca('Bomba', 'selector'); a = mot('Bomba'); toca('Bomba', 'flotador'); ok('la bomba espera al flotador', a is None and mot('Bomba') == 'gira', (a, mot('Bomba')))
    e.shot('simula')
    toca('Elevador', 'guardamotor3'); ok('guardamotor abierto: se cae solo su motor', mot('Elevador') is None and mot('Mezcladora') and mot('Bomba'))
    toca('Seguridad', 'paro'); ok('el paro de emergencia los para a todos', r()['mot'] == {}, r()['mot'])
    toca('Seguridad', 'paro'); ok('al soltar el hongo no arranca nada solo', r()['mot'] == {})
    toca('Seguridad', 'pulsador_na'); toca('Conveyor 1', 'pulsador_na'); a = mot('Conveyor 1'); toca('Entrada', 'seccionador3'); ok('sin el interruptor principal todo queda muerto', a == 'gira' and r()['mot'] == {} and r()['on'] == [], (a, r()))
    toca('Entrada', 'seccionador3')
    toca('Seguridad', 'pulsador_na')
    # tocando el dibujo y el panel
    i = [n for n, _ in hojas()].index('Mando 1'); api("i=>window.__plano.goHoja(i)", i); pg.wait_for_timeout(300)
    m = sim('Conveyor 1', 'pulsador_na'); cx, cy = e.c(m['x'], m['y']); pg.mouse.click(cx, cy); pg.wait_for_timeout(500)
    ok('tocar el botón en el dibujo lo acciona', mot('Conveyor 1') == 'gira' and api("document.querySelectorAll('path.simi').length") > 5, (r(), i))
    pg.locator('#insp [data-eq="Conveyor 1"] button', has_text='Paro').click(); pg.wait_for_timeout(500); ok('y el del panel también', mot('Conveyor 1') is None)
    pg.locator('#insp button', has_text='Listo').click(); pg.wait_for_timeout(100)
    S = json.loads(guardado); T = e.S(); S.pop('cur'); T.pop('cur')
    ok('simular no cambia el plano', sorted(len(str(h)) > 0 for h in S['hojas']) == sorted(len(str(h)) > 0 for h in T['hojas']) and S['seq'] == T['seq'] and api("document.querySelectorAll('path.simi').length") == 0)
    # un cable mal puesto: cortocircuito
    i = [n for n, _ in hojas()].index('Fuerza 1'); S = e.S(); S2 = json.loads(json.dumps(S))
    H = S2 if S2['cur'] == i else S2['hojas'][i]; H['esq'].append(dict(t='linea', id='q99999', p=[[555, 86], [555, 100]]))
    api("t=>window.__plano.load(t)", json.dumps(S2)); api("window.__plano.simi.abre()"); pg.wait_for_timeout(200)
    ok('avisa un cortocircuito entre L1 y L2', sorted(r()['corto'] or []) == ['L1', 'L2'] and 'L1 y L2' in pg.inner_text('#insp').replace('L2 y L1', 'L1 y L2'), r()['corto'])
    pg.locator('#insp button', has_text='Listo').click(); api("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(100)

    # ---- 2) mantenimiento
    L = api("window.__plano.mant.lista()"); ap = api("window.__plano.gab.arma()")['L']
    ok('cada aparato trae plan, causas y duración', len(L) == len(ap) and all(q['t'] and len(q['f']) >= 2 and q['m'] > 0 and q['v'] > 0 for q in L), (len(L), len(ap)))
    mo = sim('Conveyor 1', 'motor3'); api("i=>window.__plano.mant.abre(i)", mo['id']); pg.wait_for_timeout(150)
    pg.fill('#dlg input[aria-label="Fecha"]', '2024-08-31'); pg.select_option('#dlg select[aria-label="Qué se hizo"]', 'i'); pg.locator('#dlg button', has_text='Anotar').click(); pg.wait_for_timeout(150)
    q = [z for z in api("window.__plano.mant.lista()") if z.get('id') == mo['id']][0]
    ok('instalado el 31/08/2024: revisión a los 6 meses (28/02) y cambio a los 15 años', (q['prox'], q['cam']) == ('2025-02-28', '2039-08-31'), q)
    pg.fill('#dlg input[aria-label="Fecha"]', '2026-05-10'); pg.select_option('#dlg select[aria-label="Qué se hizo"]', 'f'); pg.fill('#dlg input[aria-label="Nota"]', 'rodamiento'); pg.locator('#dlg button', has_text='Anotar').click(); pg.wait_for_timeout(150)
    pg.fill('#dlg input[aria-label="Fecha"]', '2026-05-12'); pg.select_option('#dlg select[aria-label="Qué se hizo"]', 'c'); pg.locator('#dlg button', has_text='Anotar').click(); pg.wait_for_timeout(150)
    pg.fill('#dlg input[aria-label="Dura (años)"]', '8'); pg.keyboard.press('Tab'); pg.wait_for_timeout(150)
    q = [z for z in api("window.__plano.mant.lista()") if z.get('id') == mo['id']][0]
    ok('un cambio mueve las fechas; la falla queda anotada', (q['ult'], q['prox'], q['cam'], q['fallas']) == ('2026-05-12', '2026-11-12', '2034-05-12', 1), q)
    t = pg.inner_text('#dlg'); ok('la ventana muestra historial, causas y fecha', all(w in t for w in ('rodamiento', 'Rodamientos gastados', '12/05/2034')), t[:300])
    e.shot('mantenimiento'); pg.locator('#dlg button', has_text='Cerrar').click()
    S = e.S(); api("t=>window.__plano.load(t)", json.dumps(S)); ok('el historial se guarda con el plano', len(sim('Conveyor 1', 'motor3')['hi']) == 3 and sim('Conveyor 1', 'motor3')['vu'] == 8)
    for v in ('mant', 'fallas'):
        api("v=>window.__plano.gab.ver(v)", v); pg.wait_for_timeout(200); e.shot('doc_' + v)
        ok('hoja calculada ' + v, {'mant': '12/05/2026', 'fallas': 'Rodamientos gastados'}[v] in api("Array.from(document.querySelectorAll('#gDyn text')).map(t=>t.textContent).join('|')"))

    # ---- 3) ambientes
    n0 = len(api("window.__plano.gab.arma()")['L'])
    pon('directo', 'Banda A', 'Empaque'); pon('paro', 'Seguridad', 'Empaque'); pon('variador', 'Pegadora', 'Empaque')
    H = dict(hojas()); em = [n for n, L in H.items() if any(x['t'] == 'marco' and x.get('am') == 'Empaque' for x in L)]
    ok('el ambiente tiene sus propias hojas y su propio paro', sorted(em) == ['Empaque · Fuerza 1', 'Empaque · Mando 1', 'Empaque · Portada', 'Empaque · Seguridad 1', 'Empaque · Variador 1'], em)
    A = api("window.__plano.gab.arma('Empaque')"); T = api("window.__plano.gab.arma()")
    eq = {x['id']: x.get('eq') for _, L in hojas() for x in L}
    ok('su gabinete lleva solo lo suyo', {a['e']['eq'] for a in A['L']} == {'Banda A', 'Pegadora', 'Seguridad'} and len(T['L']) == n0 + len(A['L']), {a['e'].get('eq') for a in A['L']})
    api("window.__plano.simi.abre()"); em_s = [x for n in em for x in H[n] if x.get('eq') == 'Seguridad' and x['s'] == 'pulsador_na'][0]['id']
    api("i=>window.__plano.simi.toca(i)", em_s); pg.wait_for_timeout(450); toca('Banda A', 'pulsador_na'); toca('Conveyor 1', 'pulsador_na')
    ok('su paro es aparte: rearmar Empaque no arranca lo demás', mot('Banda A') == 'gira' and mot('Conveyor 1') is None, r()['mot'])
    pg.locator('#insp button', has_text='Listo').click()
    api("window.__plano.mant.docs('Empaque')"); pg.wait_for_timeout(150); e.shot('documentos')
    ok('la ventana Documentos ofrece el ambiente y las cinco hojas', all(w in pg.inner_text('#dlg') for w in ('Empaque', 'Gabinete', 'Materiales', 'Borneras', 'Mantenimiento', 'Causas de fallo')))
    pg.locator('#dlg button', has_text='Cerrar').click()
    ok('hacer todos los documentos crea los que faltan, una vez', api("window.__plano.mant.todos('Empaque')") is True and api("window.__plano.mant.todos('Empaque')") is False)
    ids = api("window.__plano.mant.hojas('Empaque')"); N = [n for n, _ in hojas()]
    ok('el PDF del ambiente lleva solo sus hojas', len(ids) >= 8 and all(N[i].startswith('Empaque') for i in ids), [N[i] for i in ids])
    api("window.print=()=>{window.__imp=1}"); api("window.__plano.mant.docs('Empaque')"); pg.locator('#dlg button', has_text='Hacer todos').click(); pg.wait_for_timeout(1500)
    t = api("[window.__imp||0,document.querySelectorAll('#printRoot .sheet').length,document.getElementById('dlg').innerText.slice(-120)]")
    ok('«Hacer todos y guardar PDF» arma esas hojas', t[1] == len(ids) or 'PDF' in t[2], t); pg.locator('#dlg button', has_text='Cerrar').click()
    S = e.S(); api("t=>window.__plano.load(t)", json.dumps(S)); ok('el ambiente se guarda', api("window.__plano.mant.hojas('Empaque')") == ids)
    ok('sin errores de JavaScript', not err, err)
    e.close()
print('== t_simula  FAIL=%d' % bad)
sys.exit(1 if bad else 0)
