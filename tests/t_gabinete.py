"""Circuitos preparados, gabinete que se arma solo, materiales, borneras y números de cable (src/gabinete.js)."""
from common import *
import json, sys
bad = 0
def ok(n, c, x=''):
    global bad
    bad += not c
    print(('PASS ' if c else 'FAIL ') + n + ('' if c else ' ' + str(x)[:600]))

PT3 = [(-20, -20), (0, -20), (20, -20), (-20, 20), (0, 20), (20, 20)]
PT2 = [(-20, -20), (20, -20), (-20, 20), (20, 20)]
PT = dict(motor3=PT3[:3], motor1m=PT2[:2], breaker2=PT2, contactor2=PT2, trafo=PT2, fuente=PT2, pf525=[(-20, -80), (0, -80), (20, -80), (-20, 80), (0, 80), (20, 80)], **{k: PT3 for k in ('seccionador3', 'breaker3', 'guardamotor3', 'contactor3', 'motor6', 'variador3', 'suave3')})
def puntas(e): return [(e['x'] + a, e['y'] + b) for a, b in PT.get(e['s'], [(0, -20), (0, 20)])]
def toca(c, z):
    for a, b in zip(c['p'], c['p'][1:]):
        if min(a[0], b[0]) - .7 <= z[0] <= max(a[0], b[0]) + .7 and min(a[1], b[1]) - .7 <= z[1] <= max(a[1], b[1]) + .7: return True
    return False

class Red:
    """qué puntas quedan unidas en una hoja; cerrados: símbolos que dejan pasar"""
    def __init__(s, esq):
        s.esq = esq; s.C = [e for e in esq if e['t'] == 'linea']; s.S = [e for e in esq if e['t'] == 'simbolo']
    def une(s, cerrados=()):
        N = list(range(len(s.C)))
        def r(x):
            while N[x] != x: x = N[x]
            return x
        for i, c in enumerate(s.C):
            for z in (c['p'][0], c['p'][-1]):
                for j, d in enumerate(s.C):
                    if i != j and toca(d, z): N[r(i)] = r(j)
        s.r = r
        for e in s.S:
            if e['id'] not in cerrados: continue
            P = puntas(e); m = len(P) // 2
            for a, b in zip(P[:m], P[m:]):
                A = s.en(a); B = s.en(b)
                if A is not None and B is not None: N[r(A)] = r(B)
        return s
    def en(s, z):
        for i, c in enumerate(s.C):
            if any(abs(q[0] - z[0]) < .7 and abs(q[1] - z[1]) < .7 for q in (c['p'][0], c['p'][-1])): return s.r(i)
        return None
    def linea(s, nom):
        for i, c in enumerate(s.C):
            if c.get('cable') == nom: return s.r(i)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1180, h=820, full=False, croquis=False).open(800); pg = e.pg
    err = []; pg.on('pageerror', lambda x: err.append(str(x)))
    api = lambda s, a=None: pg.evaluate(s, a)
    pon = lambda id, eq, esp='': api("([i,o])=>window.__plano.gab.pon(i,o)", [id, dict(eq=eq, esp=esp)])
    def hojas():
        S = e.S()
        L = [(h['n'], (S if i == S['cur'] else h).get('esq') or []) for i, h in enumerate(S['hojas'])]
        return [(n, q if any(x['t'] == 'marco' for x in q) else []) for n, q in L]   # solo las hojas con cuadrícula
    def hoja(n): return dict(hojas())[n]

    # ---- 1) un circuito desde el botón, con su nombre
    antes0 = [n for n, _ in hojas()]
    casa = json.dumps(e.S()['walls'])
    pg.click('#dock [data-cat=ind]'); pg.wait_for_timeout(200)
    pg.locator('#dockStrip button', has_text='Circuitos').click(); pg.wait_for_timeout(200)
    pg.click('[data-c=directo]'); pg.wait_for_timeout(200)
    ok('ofrece «Conveyor 1»', pg.input_value('#dlg input[aria-label="Nombre del equipo"]') == 'Conveyor 1')
    pg.fill('#dlg input[aria-label="Dato del motor"]', '3 HP 460 V'); pg.locator('#dlg button', has_text='Poner').click(); pg.wait_for_timeout(300)
    ok('hace una hoja de fuerza y una de mando sin tocar la casa', [n for n, _ in hojas()][-2:] == ['Fuerza 1', 'Mando 1'] and json.dumps((e.S()['hojas'][0].get('walls'))) == casa, [n for n, _ in hojas()])
    f = Red(hoja('Fuerza 1')); K = [x for x in f.S if x['s'] == 'contactor3'][0]; B = [x for x in hoja('Mando 1') if x.get('s') == 'bobina'][0]
    ok('el contactor de fuerza toma el nombre de su bobina', K['etiqueta'] == B['etiqueta'] and K['de'] == B['id'], (K, B))
    nb = [tuple(x['bornes']) for x in hoja('Mando 1') if x.get('de') == B['id'] and x['s'] == 'contacto_na']
    ok('sus contactos auxiliares no repiten borne', len(nb) == 2 and len(set(nb)) == 2, nb)
    api("window.__plano.undo()") if api("!!window.__plano.undo") else pg.keyboard.press('Control+z'); pg.wait_for_timeout(100)
    ok('un solo «Deshacer» quita el circuito entero', [n for n, _ in hojas()] == antes0, [n for n, _ in hojas()])

    # ---- 2) el paro puesto después: las hojas de mando que ya había pasan por él
    pon('directo', 'Conveyor 1', '3 HP 460 V'); pon('nivel', 'Bomba 1')
    pon('paro', 'Seguridad')
    m = Red(hoja('Mando 1')).une()
    ok('el mando queda en +24S, aparte de +24 V', m.linea('+24S') is not None and m.linea('+24S') != m.linea('+24V'))
    seg = [x for x in m.S if x.get('eq') == 'Seguridad']
    ok('solo el contacto del paro une +24 V con +24S', len(seg) == 1 and m.une([seg[0]['id']]).linea('+24S') == m.linea('+24V'), seg)
    ok('un segundo paro no se pone', pon('paro', 'Otro') is None)

    # ---- 3) cada circuito, eléctricamente
    for id, eq in (('directo', 'Conveyor 2'), ('mono', 'Extractor'), ('inversion', 'Elevador'), ('estrella', 'Mezcladora'), ('variador', 'Ventilador 1'), ('suave', 'Bomba 2')): pon(id, eq, '5 HP')
    def parte(eq, bob=None):
        for n, L in hojas():
            s = [x for x in L if x.get('eq') == eq]
            if s and any(x['s'].startswith('bobina') for x in s) == (bob is True): return Red(L), s
    def fases(eq, cerr):
        R, s = parte(eq); R.une([x['id'] for x in s if x['s'] in cerr or x.get('etiqueta') in cerr])
        M = [x for x in s if x['s'].startswith('motor')][0]
        return [next((l for l in ('L1', 'L2', 'L3') if R.linea(l) == R.en(z)), None) for z in puntas(M)]
    Q = ('guardamotor3', 'breaker3', 'breaker2')
    def variador_ok():                          # las tres fases llegan a R S T, y U V W van al motor
        R, s = parte('Ventilador 1'); R.une([x['id'] for x in s if x['s'] in Q])
        u = [x for x in s if x['s'] == 'pf525'][0]; M = [x for x in s if x['s'] == 'motor3'][0]; P = puntas(u)
        return [R.en(z) for z in P[:3]] == [R.linea(l) for l in ('L1', 'L2', 'L3')] and [R.en(z) for z in P[3:6]] == [R.en(z) for z in puntas(M)]
    ok('directo: L1 L2 L3 al motor solo con el contactor cerrado', fases('Conveyor 2', Q + ('contactor3',)) == ['L1', 'L2', 'L3'] and fases('Conveyor 2', Q) == [None] * 3)
    ok('monofásico: L1 y L3', fases('Extractor', Q + ('contactor2',)) == ['L1', 'L3'], fases('Extractor', Q + ('contactor2',)))
    ok('variador y arrancador suave: pasan las tres', variador_ok() and fases('Bomba 2', Q + ('suave3',)) == ['L1', 'L2', 'L3'])
    _, s = parte('Elevador'); ka, kb = [x['etiqueta'] for x in sorted([x for x in s if x['s'] == 'contactor3'], key=lambda x: x['x'])]
    ok('inversión: un contactor da L1 L2 L3 y el otro L3 L2 L1', (fases('Elevador', Q + (ka,)), fases('Elevador', Q + (kb,))) == (['L1', 'L2', 'L3'], ['L3', 'L2', 'L1']), (fases('Elevador', Q + (ka,)), fases('Elevador', Q + (kb,))))
    _, s = parte('Mezcladora'); kl, kt, ke = [x['etiqueta'] for x in sorted([x for x in s if x['s'] == 'contactor3'], key=lambda x: (x['y'], x['x']))]
    ok('triángulo: W2 U2 V2 con L1 L2 L3', fases('Mezcladora', Q + (kl, kt)) == ['L1', 'L2', 'L3'] * 2, fases('Mezcladora', Q + (kl, kt)))
    R, s = parte('Mezcladora'); R.une([x['id'] for x in s if x.get('etiqueta') == ke or x.get('etiqueta') == kl or x['s'] in Q]); M = [x for x in s if x['s'] == 'motor6'][0]; z = [R.en(q) for q in puntas(M)[3:]]
    ok('estrella: W2 U2 V2 unidas entre sí y sin fase', len(set(z)) == 1 and z[0] is not None and z[0] not in [R.linea(l) for l in ('L1', 'L2', 'L3')], z)
    # mando: prende con marcha, no prende sin ella, se sostiene con su contacto y el contrario lo bloquea
    def prende(eq, abiertos=(), cerrados=(), cual=0):
        R, s = parte(eq, True); nc = {'pulsador_nc', 'contacto_nc', 'tempo_nc'}
        ids = [x['id'] for x in R.S if (x['s'] in nc or x.get('eq') == 'Seguridad' or x['etiqueta'].startswith('Q')) and x['id'] not in abiertos] + list(cerrados)
        R.une(ids); b = sorted([x for x in s if x['s'] == 'bobina'], key=lambda x: x['x'])[cual]; a, c = puntas(b)
        return R.en(a) == R.linea('+24V') and R.en(c) == R.linea('0V')
    for eq in ('Conveyor 1', 'Conveyor 2', 'Extractor', 'Elevador', 'Mezcladora', 'Bomba 2'):
        R, s = parte(eq, True); mar = sorted([x for x in s if x['s'] == 'pulsador_na'], key=lambda x: x['x'])[0]['id']; par = [x for x in s if x['s'] == 'pulsador_nc'][0]['id']
        bo = sorted([x for x in s if x['s'] == 'bobina'], key=lambda x: x['x'])[0]; sos = sorted([x for x in s if x.get('de') == bo['id'] and x['s'] == 'contacto_na'], key=lambda x: x['x'])[0]['id']
        sg = [x['id'] for x in R.S if x.get('eq') == 'Seguridad']
        ok(eq + ': arranca con marcha, se sostiene, y lo paran su paro y el de emergencia', len(sg) == 1 and prende(eq, (), [mar]) and not prende(eq) and prende(eq, (), [sos]) and not prende(eq, [par], [mar, sos]) and not prende(eq, sg, [mar, sos]), (len(sg), prende(eq, (), [mar]), prende(eq), prende(eq, (), [sos])))
    vs = [(n, L) for n, L in hojas() if any(x.get('eq') == 'Ventilador 1' for x in L)]
    ok('el variador va solo en su hoja, con potencia, mando y el paro de emergencia', len(vs) == 1 and sorted(x['s'] for x in vs[0][1] if x['t'] == 'simbolo') == ['breaker3', 'contacto_na', 'lampara', 'motor3', 'pf525', 'pulsador_na', 'pulsador_nc'], [(n, [x.get('s') for x in L]) for n, L in vs])
    R, s = parte('Elevador', True); nc = sorted([x for x in s if x['s'] == 'contacto_nc'], key=lambda x: x['x'])[0]; m1 = sorted([x for x in s if x['s'] == 'pulsador_na'], key=lambda x: x['x'])[0]['id']
    ok('inversión: un sentido bloquea al otro', not prende('Elevador', [nc['id']], [m1]))
    T = [(x['s'], n, x['x'], x['y']) for n, L in hojas() for x in L if x['t'] == 'simbolo']
    ok('ningún símbolo queda encima de otro', len({t[1:] for t in T}) == len(T))
    et = [x['etiqueta'] for _, L in hojas() for x in L if x['t'] == 'simbolo' and not x.get('de')]
    ok('ningún nombre se repite', len(et) == len(set(et)), et)

    # ---- 4) el gabinete crece solo
    G = api("window.__plano.gab.arma()"); api("window.__plano.gab.ver('gab')"); pg.wait_for_timeout(200)
    ok('la hoja Gabinete muestra la medida', ('%d × %d × %d mm' % (G['W'], G['H'], G['D'])) in api("Array.from(document.querySelectorAll('#gDyn text')).map(t=>t.textContent).join('|')"))
    e.shot('gabinete')
    for i in range(6): pon('variador', 'Banda %d' % (i + 1), '10 HP')
    G2 = api("window.__plano.gab.arma()")
    ok('con seis variadores más el gabinete es más grande', G2['W'] * G2['H'] > G['W'] * G['H'], ((G['W'], G['H']), (G2['W'], G2['H'])))
    def cabe(g):
        u = g['util']; return all(f['w'] <= u * .8 + .1 and all(a['x'] + a['w'] <= b['x'] + .1 for a, b in zip(f['L'], f['L'][1:])) for f in g['filas']) and g['alto'] <= g['H']
    ok('nada se encima ni se sale del riel, y queda 20 % libre', cabe(G) and cabe(G2))
    en = [a['n'] for f in G2['filas'] for a in f['L'] if not a.get('b')] + [a['n'] for a in G2['puerta']] + [a['n'] for a in G2['campo']]
    ok('cada aparato del plano está una sola vez: placa, puerta o campo', sorted(en) == sorted(a['n'] for a in G2['L']) and len(en) == len(set(en)))
    # ---- 5) materiales y borneras
    M = api("window.__plano.gab.lista()"); ct = {(m['q'], m['esp']): m['c'] for m in M}
    nk = sum(1 for _, L in hojas() for x in L if x.get('s') == 'contactor3')
    ok('la lista cuenta los contactores de tres polos', ct.get(('Contactor de 3 polos', '')) == nk, (ct, nk))
    ok('trae gabinete, riel, canaleta y bornes', all(any(w in m['q'] for m in M) for w in ('Gabinete', 'Riel DIN', 'Canaleta', 'Borne de paso', 'Borne de tierra')))
    X = api("window.__plano.gab.bornes()"); mz = [b['p'] for b in X if b['eq'] == 'Mezcladora']
    ok('borneras: el motor de 6 puntas lleva sus 7 bornes, sin números repetidos', mz == ['U1', 'V1', 'W1', 'W2', 'U2', 'V2', 'PE'] and len({(b['x'], b['n']) for b in X}) == len(X), mz)
    ok('los bornes de la lista son los de las borneras más 4 de reserva', sum(m['c'] for m in M if m['q'].startswith('Borne')) == len(X) + 4, (len(X), ct))
    for v in ('lista', 'bornes'): api("v=>window.__plano.gab.ver(v)", v); pg.wait_for_timeout(200); e.shot('gab_' + v)
    n0 = len(hojas()); api("window.__plano.gab.ver('lista')"); ok('volver a tocar Materiales no hace otra hoja', len(hojas()) == n0)
    # ---- 6) equipo y lugar en la tarjeta
    S = e.S(); i = [n for n, _ in hojas()].index('Fuerza 1'); api("i=>window.__plano.goHoja(i)", i); pg.wait_for_timeout(200)
    mo = [x for x in e.S()['esq'] if x.get('s') == 'motor3' and x.get('eq') == 'Conveyor 1'][0]
    api("s=>window.__plano.selOne(s)", 'esq:' + mo['id']); pg.wait_for_timeout(200)
    pg.fill('#insp input[aria-label="Equipo"]', 'Banda de sacos'); pg.keyboard.press('Tab'); pg.wait_for_timeout(200)
    eqs = [x.get('eq') for _, L in hojas() for x in L]
    ok('cambiar el equipo en el motor lo cambia en todos sus símbolos', 'Conveyor 1' not in eqs and eqs.count('Banda de sacos') > 8, eqs.count('Banda de sacos'))
    # ---- 7) números de cable
    n = api("window.__plano.gab.numera()"); H = [(k, L) for k, L in hojas() if L]
    bien = True
    for k, L in H:
        R = Red(L).une(); d = {}
        for i, c in enumerate(R.C):
            if c.get('cable'): d.setdefault(R.r(i), set()).add(c['cable'])
        bien = bien and all(len(v) == 1 for v in d.values()) and len({tuple(v) for v in d.values()}) == len(d)
    ok('cada tramo unido lleva un solo número y no se repite en la hoja', n > 30 and bien, n)
    ok('numerar otra vez no cambia nada', (lambda a: (api("window.__plano.gab.numera()"), json.dumps(e.S()['esq']))[1] == a)(json.dumps(e.S()['esq'])))
    # ---- 8) guardar y volver a abrir
    antes = e.S(); api("t=>window.__plano.load(t)", json.dumps(antes)); pg.wait_for_timeout(200); des = e.S()
    q = lambda S: [[{k: v for k, v in x.items()} for x in ((S if i == S['cur'] else h).get('esq') or [])] for i, h in enumerate(S['hojas'])]
    ok('se guarda y se abre igual', q(antes) == q(des))
    M = api("window.__plano.maqSoloHojas()"); rr = api("t=>window.__plano.maqAbrir(t)", json.dumps(M)); mv = [x.get('v') for _, L in hojas() for x in L if x['t'] == 'marco']
    ok('por el archivo de máquina también vuelven gabinete, materiales y borneras', rr.get('hojas') and {'gab', 'lista', 'bornes'} <= set(mv), (rr, mv))
    # ---- 9) la granja
    g = api("window.__plano.gab.granja()")
    ok('la granja trae sus hojas', [h['n'] for h in g['hojas']] == ['Portada', 'Fuerza 1', 'Fuerza 2', 'Variador 1', 'Variador 2', 'Variador 3', 'Seguridad 1', 'Mando 1', 'Mando 2', 'Mando 3', 'Gabinete', 'Gabinete 2', 'Gabinete 3', 'Materiales', 'Materiales 2', 'Borneras', 'Mantenimiento', 'Causas de fallo', 'Calor y aire'], [h['n'] for h in g['hojas']])
    ok('sin errores de JavaScript', not err, err)
    e.close()
print('== t_gabinete  FAIL=%d' % bad)
sys.exit(1 if bad else 0)
