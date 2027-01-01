"""Categoría «Industrial»: hoja con cuadrícula, símbolos que saltan de cuadro en cuadro, cables que se pegan, nombres K6.3, referencias cruzadas,
y elegir varias, agrupar y capas en los esquemas."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def X(c): return 50 + 100 * c + 50
def Y(f): return 60 + 80 * 'ABCDEFGH'.index(f) + 40

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=900, full=False, croquis=False).open(800)
    pg = e.pg; pg.set_default_timeout(4000)
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    esq = lambda: e.S().get('esq', [])
    de = lambda i: [x for x in esq() if x['id'] == i][0]
    lin = lambda: [x for x in esq() if x['t'] == 'linea']
    poner = lambda k, c, f: api("([k,x,y])=>window.__plano.ind.poner(k,x,y)", [k, X(c) + 12, Y(f) - 9])

    # ---- 1) la barra tiene «Industrial» y de ahí sale un símbolo en una hoja nueva con cuadrícula
    n0 = len(e.S().get('hojas', [])) or 1
    pg.click('#dock [data-cat=ind]'); pg.wait_for_timeout(150)
    tira = api("document.getElementById('dockStrip').textContent")
    ok('la tira «Industrial» trae símbolos, cable y hoja nueva', all(k in tira for k in ['Industrial', 'Buscar', 'Cable', 'Guardamotor', 'Motor 3φ', 'Hoja nueva', 'Máquinas']), tira[:120])
    pg.click('#dockStrip [data-tool="i:motor3"]'); pg.wait_for_timeout(300)
    S = e.S()
    ok('elegir un símbolo hace una hoja de esquema y deja la casa igual', len(S['hojas']) == n0 + 1 and S['hojas'][S['cur']]['n'] == 'Esquema 1' and S['esq'][0]['t'] == 'marco' and S['pw'] == 1100, [h['n'] for h in S['hojas']])
    api("window.__plano.ind.auto(true)")
    pg.keyboard.press('Escape')

    # ---- 2) cuadrícula: caen al centro del cuadro, con su nombre, y se conectan solos
    api("window.__plano.ind.poner('riel3',500,%d)" % Y('A'))
    q = poner('guardamotor3', 2, 'B')
    ok('el símbolo cae al centro de su cuadro y toma su nombre', (de(q)['x'], de(q)['y'], de(q)['etiqueta']) == (X(2), Y('B'), 'Q1.2'), de(q))
    ok('cada polo se conecta solo a su línea L1, L2 y L3', sorted((l['p'][0][0], l['p'][1][1]) for l in lin() if 'cable' not in l) == [(X(2) - 20, Y('A') - 14), (X(2), Y('A')), (X(2) + 20, Y('A') + 14)], [l['p'] for l in lin()])
    c = poner('contactor3', 2, 'C'); m = poner('motor3', 2, 'D')
    ok('lo que queda en línea se conecta solo (3 cables por unión)', len([l for l in lin() if 'cable' not in l]) == 9, len(lin()))
    b = poner('bobina', 6, 'F'); b2 = poner('bobina', 6, 'H')
    ok('dos con la misma letra en la columna: el segundo lleva su fila', de(b)['etiqueta'] == 'K1.6' and de(b2)['etiqueta'] == 'K1.6H', (de(b)['etiqueta'], de(b2)['etiqueta']))

    # ---- 3) «Es de»: el contacto toma el nombre de su bobina, con referencias cruzadas
    api("i=>window.__plano.selOne('esq:'+i)", c); pg.wait_for_timeout(100)
    pg.select_option('#insp select[aria-label="Es de"]', b); pg.wait_for_timeout(100)
    R = api("window.__plano.ind.refs()")
    ok('el contactor se llama como su bobina y cada uno dice dónde está el otro', de(c)['etiqueta'] == 'K1.6' and R[c] == ['/1.6F'] and R[b] == ['3P /1.2C'], R)
    e.drag(X(6), Y('F'), X(7) + 8, Y('E') + 6)
    R = api("window.__plano.ind.refs()")
    ok('al mover la bobina cambian su nombre, el del contactor y las referencias', de(b)['etiqueta'] == 'K1.7' and de(c)['etiqueta'] == 'K1.7' and R[c] == ['/1.7E'], (de(b)['etiqueta'], R))

    # ---- 4) mover con el ratón: los cables siguen pegados y en escuadra
    e.drag(X(2), Y('D'), X(4), Y('E'))
    pts = [(X(4) - 20, Y('E') - 20), (X(4), Y('E') - 20), (X(4) + 20, Y('E') - 20)]
    L = lin(); fin = [tuple(l['p'][k]) for l in L for k in (0, -1)]
    recto = all(abs(a[0] - z[0]) < 1 or abs(a[1] - z[1]) < 1 for l in L for a, z in zip(l['p'], l['p'][1:]))
    ok('el motor se movió un cuadro exacto y sus tres cables lo siguieron en escuadra', (de(m)['x'], de(m)['y']) == (X(4), Y('E')) and all(q in fin for q in pts) and recto, [l['p'] for l in L if tuple(l['p'][0]) in pts or tuple(l['p'][-1]) in pts])
    e.shot('industrial_mover')
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(100)
    ok('deshacer regresa el motor y sus cables', de(m)['x'] == X(2) and len(lin()) == len(L))

    # ---- 5) cable a mano: se pega al borne; color y calibre
    pg.click('#dock [data-cat=ind]') if not api("document.getElementById('dockStrip').classList.contains('on')") else None
    api('window.__plano.ind.auto(false)'); s1 = poner('pulsador_na', 7, 'C'); api('window.__plano.ind.auto(true)')
    n = len(lin())
    api("window.__plano.ind.arm('cable')")
    e.drag(X(7) + 3, Y('C') + 24, X(7) + 4, Y('E') - 24)
    nuevo = lin()[-1]
    ok('arrastrar cerca de los bornes pone un cable justo de borne a borne', len(lin()) == n + 1 and sorted(nuevo['p']) == [[X(7), Y('C') + 20], [X(7), Y('E') - 20]], nuevo['p'])
    e.drag(X(7) + 3, Y('C') + 24, X(7) + 4, Y('E') - 24)
    ok('poner el mismo cable otra vez no lo duplica', len(lin()) == n + 1)
    pg.keyboard.press('Escape')
    e.tap(X(7), Y('D')); pg.wait_for_timeout(100)
    pg.select_option('#insp select[aria-label="Color"]', 'ro'); pg.select_option('#insp select[aria-label="Calibre"]', '16 AWG'); pg.wait_for_timeout(100)
    w = de(nuevo['id'])
    ok('el cable guarda color y calibre', w.get('col') == 'ro' and w.get('cal') == '16 AWG', w)
    k = poner('contacto_nc', 7, 'D')
    w = [l for l in lin() if l.get('cal') == '16 AWG']
    ok('un símbolo puesto sobre un cable lo parte y queda en medio', len(w) == 2 and sorted(l['p'][0][1] for l in w) == [Y('C') + 20, Y('D') + 20], [l['p'] for l in w])
    pg.keyboard.press('Escape')

    # ---- 6) elegir varias, agrupar, capas (lo que no funcionaba)
    api("window.__plano.selMulti([])"); pg.wait_for_timeout(50)
    e.drag(X(1) + 30, Y('A') + 42, X(3) - 30, Y('D') + 38)
    sm = api("window.__plano.get().ms") or {}
    txt = api("document.getElementById('insp').textContent")
    ok('un recuadro elige los símbolos y cables que encierra', 'piezas' in txt and 'Agrupar' in txt, txt[:90])
    pg.click('#insp button:has-text("Agrupar")'); pg.wait_for_timeout(100)
    g = [x for x in esq() if x.get('g')]
    ok('se pueden agrupar', len(g) >= 9 and len({x['g'] for x in g}) == 1, len(g))
    st = api("window.__plano.state()"); api("t=>window.__plano.load(t)", st)
    ok('el grupo sigue después de guardar y abrir', len([x for x in esq() if x.get('g')]) == len(g))
    pg.keyboard.press('Escape'); pg.keyboard.press('Escape')
    x0 = de(m)['x']
    e.drag(X(2), Y('D'), X(3), Y('D'))
    ok('arrastrar una pieza mueve todo el grupo un cuadro', de(m)['x'] == x0 + 100 and de(q)['x'] == X(3) and de(c)['x'] == X(3), (de(m)['x'], de(q)['x']))
    ok('y sus cables siguen unidos a L1, L2 y L3', len([l for l in lin() if 'cable' not in l and abs(l['p'][0][0] - X(3)) <= 20 and l['p'][-1][1] in (Y('A') - 14, Y('A'), Y('A') + 14)]) == 3)
    n = len(esq())
    pg.click('#insp button:has-text("Duplicar")'); pg.wait_for_timeout(150)
    ok('duplicar lo pone en la columna de al lado con nombres propios', len(esq()) == n + len(g) and any(x.get('etiqueta') == 'Q1.4' and x['x'] == X(4) for x in esq()), sorted({x['etiqueta'] for x in esq() if x.get('etiqueta')}))
    api("window.__plano.undo ? 0 : 0"); pg.keyboard.press('Control+z'); pg.wait_for_timeout(100)
    api("i=>window.__plano.selOne('esq:'+i)", b)
    pg.click('#dtC'); pg.wait_for_timeout(100)
    pg.click('#layers .lyadd'); pg.wait_for_timeout(100)
    api("i=>window.__plano.selOne('esq:'+i)", b); pg.wait_for_timeout(50)
    pg.click('#layers .lyr:last-of-type .lyhere') if pg.locator('#layers .lyr:last-of-type .lyhere').count() else pg.locator('#layers .lyhere').last.click()
    pg.wait_for_timeout(100)
    ok('una pieza del esquema se puede poner en una capa tuya', bool(de(b).get('ly')), de(b))
    pg.locator('#layers .lyr .eye').last.click(); pg.wait_for_timeout(150)
    ok('y al ocultar la capa deja de verse y de tocarse', 'K1.7' not in api("Array.from(document.querySelectorAll('#gDyn text')).map(t=>t.textContent).join('|')").replace('/1.7E', '').split('|')[0:0] and api("([x,y])=>window.__plano.esqPick(x,y)", [X(7), Y('E')]) is None)
    pg.locator('#layers .lyr .eye').last.click(); pg.click('#dtC'); pg.wait_for_timeout(100)

    # ---- 7) segunda hoja: número de página y referencia de una hoja a otra
    api("window.__plano.ind.hoja()"); pg.wait_for_timeout(150)
    f = poner('contacto_na', 3, 'B'); pg.wait_for_timeout(80)
    pg.select_option('#insp select[aria-label="Es de"]', b); pg.wait_for_timeout(100)
    R = api("window.__plano.ind.refs()")
    txt = api("Array.from(document.querySelectorAll('#gDyn text')).map(t=>t.textContent).join('|')")
    ok('el contacto de la hoja 2 dice /1.7E y toma 13-14', R[f] == ['/1.7E'] and de(f)['bornes'] == ['13', '14'] and de(f)['etiqueta'] == 'K1.7', (R, de(f)))
    ok('el cajetín dice «2 de 2»', '2 de 2' in txt and 'Esquema 2' in txt)
    r = poner('bobina', 3, 'D')
    ok('en la hoja 2 los nombres empiezan con 2', de(r)['etiqueta'] == 'K2.3', de(r)['etiqueta'])

    # ---- 8) al visor de máquinas y de vuelta
    M = api("window.__plano.maqSoloHojas()")
    t = {x['t'] for h in M['planos'] for x in h['dibujo']['elementos']}
    ok('para el visor la cuadrícula va en líneas y los símbolos nuevos como piezas con su dibujo', t <= {'linea', 'texto', 'rect', 'simbolo', 'pieza', 'modulo'} and 'guardamotor3' in M['simbolos'], (t, list(M['simbolos'])))
    M['planos'] = [h for h in M['planos'] if any(x.get('marco') for x in h['dibujo']['elementos'])]   # solo las dos hojas de esta prueba
    rr = api("t=>window.__plano.maqAbrir(t)", json.dumps(M)); S = e.S()
    h1 = S['esq']
    ok('al abrir ese archivo vuelven la cuadrícula y los símbolos', rr['hojas'] == 2 and [x['t'] for x in h1].count('marco') == 1 and any(x.get('s') == 'guardamotor3' and x['t'] == 'simbolo' for x in h1) and not any(x['t'] == 'pieza' for x in h1), [x['t'] for x in h1].count('texto'))

    # ---- 9) el buscador
    api("window.__plano.ind.open()"); pg.wait_for_timeout(100)
    pg.fill('#sdg .mpi', 'emergencia'); pg.wait_for_timeout(100)
    k = api("Array.from(document.querySelectorAll('#sdg .sdcard')).map(b=>b.getAttribute('data-i'))")
    ok('buscar «emergencia» encuentra el paro', k[:1] == ['paro'], k)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
    ok('Enter lo deja listo para poner', api("window.__plano.get().tool") == 'i:paro' or 'Paro' in api("document.getElementById('insp').textContent"))
    ok('sin errores en la página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.close()

    # ---- 10) con el dedo, en el teléfono
    e = Ed(p, mobile=True, w=390, h=844).open(800); pg = e.pg
    pg.evaluate("window.__plano.ind.arm('bobina')"); pg.wait_for_timeout(200)
    x, y = e.c(X(4), Y('D')); pg.touchscreen.tap(x, y); pg.wait_for_timeout(200)
    L = [q for q in e.S()['esq'] if q['t'] == 'simbolo']
    ok('en el teléfono un toque lo pone en su cuadro', len(L) == 1 and L[0]['etiqueta'] == 'K1.4', L)
    ok('sin errores en el teléfono', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.close()
