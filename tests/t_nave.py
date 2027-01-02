"""Naves y muros de planta, puerta del gabinete y bornes en el diagrama (src/nave.js, src/gabinete.js)."""
from common import *
import json, sys
bad = 0
def ok(n, c, x=''):
    global bad
    bad += not c
    print(('PASS ' if c else 'FAIL ') + n + ('' if c else ' ' + str(x)[:600]))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=820, full=False, croquis=False).open(800); pg = e.pg; pg.set_default_timeout(5000)
    err = []; pg.on('pageerror', lambda x: err.append(str(x)))
    api = lambda s, a=None: pg.evaluate(s, a)
    txt = lambda: api("Array.from(document.querySelectorAll('#gDyn text')).map(t=>t.textContent)")
    O = dict(n='Bodega', w=24, l=60, h=8, sep=6, int=1, lados=['bajo', 'lam', 'abi', 'block'], hb=1.5)
    n0 = len(e.S().get('hojas') or [1]); r = api("o=>window.__plano.nave.pon(o)", O); pg.wait_for_timeout(300); S = e.S()
    ok('la nave se pone con su escala y sus 33 columnas', r['ok'] and r['N'] in (100, 125, 150, 200) and r['col'] == 33, r)
    ok('cada lado quedó de lo suyo', [w.get('mat') for w in S['walls']][-4:] == ['bajo', 'lam', 'abi', None], S['walls'])
    ok('todo cabe en la hoja', all(0 < n['x'] < S['pw'] and 0 < n['y'] < S['ph'] for n in S['nodes'].values()), (S['pw'], S['ph']))
    w = S['walls'][-4:]; A = api("i=>window.__plano.nave.partes(i,8)", w[0]['id'])
    ok('muro bajo: 1.5 m de block y 6.5 m de lámina', abs(A['block'] / 1.5 - A['lam'] / 6.5) < .01 and abs(A['block'] - 1.5 * 24) < 1.5, A)
    A = api("i=>window.__plano.nave.partes(i,8)", w[2]['id']); ok('lo abierto no cuenta nada', sum(A.values()) == 0, A)
    ok('el plano dibuja el muro bajo y la lámina distintos', api("[...document.querySelectorAll('#gDyn [data-muro], svg [data-muro]')].map(q=>q.dataset.muro)").count('bajo') >= 1)
    e.shot('nave')
    a = S['nodes'][w[1]['a']]; b = S['nodes'][w[1]['b']]; pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    cx, cy = e.c(a['x'], a['y'] * .6 + b['y'] * .4); pg.mouse.click(cx, cy); pg.wait_for_timeout(200)
    s = pg.locator('#insp select[aria-label="Tipo"]'); ok('la tarjeta de la pared trae «Tipo»', s.count() == 1 and s.input_value() == 'lam')
    if s.count():
        s.select_option('bajo'); pg.wait_for_timeout(100); i = pg.locator('#insp input[aria-label^="Alto del muro"]'); i.fill('6.5617' if "'" in i.input_value() else '2'); i.press('Enter'); pg.wait_for_timeout(150)
        q = [z for z in e.S()['walls'] if z['id'] == w[1]['id']][0]; ok('se cambia a muro bajo de 2 m', (q.get('mat'), q.get('hb')) == ('bajo', 2.0), q)
        pg.locator('#insp button', has_text='Ver pared').click(); pg.wait_for_timeout(300); e.shot('nave_pared'); pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        for _ in range(3):
            if api("document.querySelector('#sd,#alz')&&!document.querySelector('#sd,#alz').hidden"): pg.keyboard.press('Escape')
    S = e.S(); api("t=>window.__plano.load(t)", json.dumps(S)); S2 = e.S()
    ok('el tipo de pared se guarda con el plano', [(z.get('mat'), z.get('hb')) for z in S['walls']] == [(z.get('mat'), z.get('hb')) for z in S2['walls']])
    r = api("o=>window.__plano.nave.pon(o)", dict(O, n='Corrugadora', w=40, l=180)); ok('otra nave más grande va en su hoja', r['ok'] and len(e.S()['hojas']) == n0 + 2, r)
    ok('una nave imposible avisa', not api("o=>window.__plano.nave.pon(o)", dict(O, w=400, l=4000))['ok'])
    # por la ventana
    api("window.__plano.nave.abre()"); pg.fill('#dlg input[aria-label="Ancho"]', '20'); pg.fill('#dlg input[aria-label="Largo"]', '30'); e.shot('nave_ventana')
    pg.locator('#dlg button', has_text='Poner').click(); pg.wait_for_timeout(300); ok('la ventana «Nave» la pone', api("document.getElementById('dlg').hidden"))

    # ---- gabinete sin puerta y bornes
    for id, eq in (('entrada', 'Entrada'), ('directo', 'Conveyor 1')): api("([i,o])=>window.__plano.gab.pon(i,o)", [id, dict(eq=eq, esp='5 HP')])
    api("window.__plano.gab.ver('gab')"); pg.wait_for_timeout(200); ok('con botones, el gabinete dibuja la puerta', 'Puerta' in txt(), txt()); e.shot('gab_puerta')
    N = [h['n'] for h in e.S()['hojas']]; api("i=>window.__plano.goHoja(i)", N.index('Fuerza 1')); pg.wait_for_timeout(200)
    B = lambda: api("[...new Set([...document.querySelectorAll('#gDyn [data-borne]')].map(q=>q.dataset.borne))]")
    ok('el motor lleva sus bornes X1:1 a X1:3 en el diagrama', B() == ['X1:1', 'X1:2', 'X1:3'], B()); e.shot('bornes')
    L = [q for q in api("window.__plano.gab.bornes()") if q['x'] == 'X1']; ok('son los mismos de la hoja Borneras', [q['p'] for q in L[:4]] == ['U', 'V', 'W', 'PE'] and [q['n'] for q in L[:3]] == [1, 2, 3], L)
    api("window.__plano.mant.docs('')"); pg.locator('#dlg button', has_text='Bornes en el diagrama').click(); pg.wait_for_timeout(150); ok('se pueden apagar', B() == [] and e.S()['par'].get('bo') == 0)
    pg.locator('#dlg button', has_text='Bornes en el diagrama').click(); pg.wait_for_timeout(150); ok('y volver a prender', len(B()) == 3); pg.locator('#dlg button', has_text='Cerrar').click()
    S = e.S()
    for h in [S] + S['hojas']:
        if h.get('esq'): h['esq'] = [x for x in h['esq'] if x.get('s') not in ('pulsador_na', 'pulsador_nc', 'lampara', 'selector', 'paro')]
    api("t=>window.__plano.load(t)", json.dumps(S)); api("window.__plano.gab.ver('gab')"); pg.wait_for_timeout(200)
    ok('sin nada en la puerta solo sale el interior y su medida', 'Puerta' not in txt() and any('ancho, alto, fondo' in t for t in txt()), txt()); e.shot('gab_sin_puerta')
    ok('sin errores de JavaScript', not err, err)
    e.close()
print('== t_nave  FAIL=%d' % bad)

# módulos pegados: comparten la pared (abierta) y las columnas, cada uno con su techo a dos aguas
with sync_playwright() as p:
    e=Ed(p,mobile=False,w=1280,h=900,full=True,croquis=True).open(1500); pg=e.pg
    base="{n:'%s',w:10,l:20,h:5,sep:5,int:0,lados:['lam','lam','lam','lam'],hb:1.5,techo:'2',pega:'%s'}"
    pg.evaluate("window.__plano.nave.pon(%s)"%(base%('Uno',''))); a=e.S()
    col=lambda s:[(round(o['x']),round(o['y'])) for o in s['objs'] if o['t']=='m:columna']
    r=pg.evaluate("window.__plano.nave.pon(%s)"%(base%('Dos','d'))); b=e.S()
    r2=pg.evaluate("window.__plano.nave.pon(%s)"%(base%('Tres','a'))); c=e.S()
    assert r['ok'] and len(b['walls'])==7 and len(b['nodes'])==6, (r,len(b['walls']),len(b['nodes']))
    assert [w.get('mat') for w in b['walls']].count('abi')==1
    assert len(col(a))==10 and len(col(b))==15 and len(set(col(b)))==15, (len(col(a)),len(col(b)))
    assert [(q['n'],q.get('tk')) for q in b['rooms']]==[('Uno',2),('Dos',2)]
    assert r2['ok'] and len(c['rooms'])==3 and [w.get('mat') for w in c['walls']].count('abi')==3 and len(set(col(c)))==len(col(c)), r2
    assert not e.errs, e.errs
    print('PASS módulos de nave')

sys.exit(1 if bad else 0)
