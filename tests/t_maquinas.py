import sys, json, os, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# una máquina chica en el formato del visor de máquinas («visor-maquinas»)
MAQ = {
  "formato": "visor-maquinas", "version": 1,
  "maquina": {"id": "prueba", "nombre": "Máquina de prueba"},
  "modulos": [{"id": "EB0", "tipo": "DI", "etiqueta": "-46A1", "modelo": "8DI", "planos": []},
              {"id": "AB0", "tipo": "DO", "etiqueta": "-50A1", "modelo": "8DO", "planos": []}],
  "senales": {
    "I0.0": {"tipo": "DI", "nombre": "Paro de emergencia", "modulo": "EB0"},
    "I0.1": {"tipo": "DI", "nombre": "Sensor puerta", "modulo": "EB0", "dispositivo": "-B1"},
    "Q0.0": {"tipo": "DO", "nombre": "Motor banda", "modulo": "AB0", "dispositivo": "-M1"},
    "Q0.1": {"tipo": "DO", "nombre": "Luz piloto", "modulo": "AB0"},
    "M1.0": {"tipo": "interna", "nombre": "Marca"}
  },
  "logica": [], "fallas": [],
  "planos": [
    {"id": "foto-1", "titulo": "Foto", "tipo": "imagen", "archivo": "planos/x.jpg"},
    {"id": "esquema-EB0", "titulo": "EB0 entradas (dibujo)", "tipo": "esquema", "modulos": ["EB0"],
     "dibujo": {"ancho": 1100, "alto": 800, "estilo": "mano", "papel": "renglones", "elementos": [
        {"t": "linea", "p": [[90, 130], [1040, 130]], "grosor": 2.4},
        {"t": "texto", "x": 92, "y": 118, "s": "+24 V", "tam": 18, "letra": "mano"},
        {"t": "simbolo", "s": "pulsador_nc", "x": 200, "y": 240, "etiqueta": "-S1", "senal": "I0.0", "ref": "/3.2"},
        {"t": "linea", "p": [[200, 260], [200, 590]], "senal": "I0.0", "cable": "101"},
        {"t": "modulo", "x": 100, "y": 590, "w": 920, "h": 120, "titulo": "EB0", "canales": [{"x": 200, "borne": "1", "senal": "I0.0"}]},
        {"t": "rect", "x": 640, "y": 728, "w": 380, "h": 56},
        {"t": "simbolo", "s": "no_existe", "x": 5, "y": 5},
        {"t": "linea", "p": [[1, 1]]}
     ]}}
  ]
}

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1000, h=900).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)

    # ---- 1) abrir el esquema que trae la máquina
    r = api("t=>window.__plano.maqAbrir(t)", json.dumps(MAQ))
    S = e.S()
    ok('abre la hoja de esquema que trae la máquina', r['ok'] == 1 and r['hojas'] == 1 and len(S.get('hojas', [])) == 1 and S['hojas'][0]['n'] == 'EB0 entradas (dibujo)', r)
    ok('los elementos malos se quitan y los buenos quedan con id', len(S.get('esq', [])) == 6 and all(x.get('id') for x in S['esq']), len(S.get('esq', [])))
    ok('el papel toma el tamaño del dibujo (1100 × 800)', S.get('pw') == 1100 and S.get('ph') == 800, (S.get('pw'), S.get('ph')))
    ok('guarda de qué máquina viene y sus señales de E/S', S['maq']['id'] == 'prueba' and 'I0.0' in S['maq']['sen'] and 'Q0.1' in S['maq']['sen'] and 'M1.0' not in S['maq']['sen'], list(S['maq']['sen'].keys()))
    ok('la hoja no trae el título de croquis de casa', len(S['txts']) == 0, len(S['txts']))
    pg.wait_for_timeout(200)
    txt = api("Array.from(document.querySelectorAll('#gDyn text')).map(t=>t.textContent).join('|')")
    ok('se dibujan los textos del esquema (etiqueta, referencia, cable, módulo)', all(k in txt for k in ['-S1', '/3.2', '101', 'EB0', '+24 V']), txt[:200])

    # ---- 2) elegir y mover un símbolo con el mouse
    sym = [x for x in S['esq'] if x['t'] == 'simbolo'][0]
    hit = api("([x,y])=>window.__plano.esqPick(x,y)", [200, 240])
    ok('tocar el símbolo lo encuentra', hit and hit['id'] == sym['id'], hit)
    e.tap(200, 240)
    insp = api("document.getElementById('insp').textContent")
    ok('la barra dice qué es y su señal', 'Esquema' in insp and 'Pulsador de paro' in insp and 'I0.0' in insp, insp[:120])
    e.drag(200, 240, 300, 240)
    S = e.S(); s2 = [x for x in S['esq'] if x['id'] == sym['id']][0]
    ok('arrastrarlo lo mueve 100 a la derecha', s2['x'] == 300 and s2['y'] == 240, (s2['x'], s2['y']))
    api("window.__plano.undo ? window.__plano.undo() : null")
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(100)
    S = e.S(); s3 = [x for x in S['esq'] if x['id'] == sym['id']][0]
    ok('deshacer lo regresa', s3['x'] == 200, s3['x'])

    # ---- 3) mover la punta de un cable
    cab = [x for x in S['esq'] if x['t'] == 'linea' and x.get('cable') == '101'][0]
    e.tap(200, 400)
    S = e.S()
    e.drag(200, 590, 260, 590)
    S = e.S(); c2 = [x for x in S['esq'] if x['id'] == cab['id']][0]
    ok('la punta del cable se arrastra y la otra no se mueve', c2['p'][1] == [260, 590] and c2['p'][0] == [200, 260], c2['p'])

    # ---- 4) poner elementos nuevos y borrarlos
    n0 = len(S['esq'])
    nid = api("window.__plano.esqAdd('motor')")
    S = e.S()
    ok('poner un motor lo agrega elegido', len(S['esq']) == n0 + 1 and any(x['id'] == nid and x['s'] == 'motor' for x in S['esq']), nid)
    pg.click('#insp button.red'); pg.wait_for_timeout(100)
    S = e.S()
    ok('Borrar lo quita', len(S['esq']) == n0 and not any(x['id'] == nid for x in S['esq']), len(S['esq']))
    for k in ['cable', 'texto', 'modulo', 'rect']:
        api("k=>window.__plano.esqAdd(k)", k)
    S = e.S()
    ok('cable, texto, módulo y recuadro se agregan', len(S['esq']) == n0 + 4, len(S['esq']))

    # ---- 5) guardar para el visor
    pl = api("window.__plano.maqPlanos()")
    ok('sale un plano esquema con el mismo id, sin los id de los elementos', len(pl) == 1 and pl[0]['id'] == 'esquema-EB0' and pl[0]['tipo'] == 'esquema' and pl[0]['dibujo']['ancho'] == 1100 and all('id' not in x for x in pl[0]['dibujo']['elementos']), pl[0]['id'] if pl else None)
    M2 = api("t=>window.__plano.maqMezclar(t)", json.dumps(MAQ))
    ids = [q['id'] for q in M2['planos']]
    eb = [q for q in M2['planos'] if q['id'] == 'esquema-EB0'][0]
    ok('al mezclar con el original se reemplaza ese plano y lo demás queda', ids == ['foto-1', 'esquema-EB0'] and len(eb['dibujo']['elementos']) == len(S['esq']) and M2['senales'] == MAQ['senales'], ids)
    ok('el módulo queda enlazado a su hoja', 'esquema-EB0' in [m for m in M2['modulos'] if m['id'] == 'EB0'][0]['planos'])
    solo = api("window.__plano.maqSoloHojas()")
    ok('«solo las hojas» es un JSON del visor válido', solo['formato'] == 'visor-maquinas' and solo['maquina']['id'] == 'prueba' and solo['senales']['I0.0']['tipo'] == 'DI' and len(solo['planos']) == 1)

    # ---- 6) hojas automáticas desde los datos (varias hojas)
    M3 = json.loads(json.dumps(MAQ)); M3['planos'] = [q for q in M3['planos'] if q['tipo'] != 'esquema']
    r = api("t=>window.__plano.maqAbrir(t,null,true)", json.dumps(M3))
    S = e.S()
    ok('sin esquemas arma una hoja por módulo y lado', r['ok'] == 1 and r['candidatas'] == 2 and len(S.get('hojas', [])) == 2, r)
    ok('la hoja de entradas trae el paro como pulsador NC y el sensor como sensor', any(x.get('s') == 'pulsador_nc' and x.get('senal') == 'I0.0' for x in S['esq']) and any(x.get('s') == 'sensor' and x.get('senal') == 'I0.1' for x in S['esq']))
    api("window.__plano.goHoja ? window.__plano.goHoja(1) : null")
    st2 = api("window.__plano.state()")
    api("t=>window.__plano.load(t)", st2)
    S = e.S()
    allesq = [x for h in S['hojas'] if h.get('esq') for x in h['esq']] + S.get('esq', [])
    ok('al guardar y volver a cargar las dos hojas conservan su esquema', len(allesq) > 20 and any(x.get('s') == 'motor' for x in allesq), len(allesq))
    pl = api("window.__plano.maqPlanos()")
    ok('guardar para el visor saca las dos hojas', len(pl) == 2 and sorted(q['id'] for q in pl) == ['auto-AB0-S', 'auto-EB0-E'], [q['id'] for q in pl])

    # ---- 7) la ventana y el menú
    api("window.__plano.openMaquinas()")
    d = api("document.getElementById('dlg').textContent")
    ok('la ventana «Máquinas y gabinetes» abre y ofrece abrir y guardar', 'Máquinas y gabinetes' in d and 'Cargar archivo' in d and 'Guardar para el visor' in d and 'Contacto abierto' in d)
    err = api("t=>window.__plano.maqElegir(t)", json.dumps(MAQ))
    d = api("document.getElementById('dlg').textContent")
    ok('elegir hojas muestra la lista', err == '' and 'EB0 entradas (dibujo)' in d, d[:100])
    bad = api("t=>window.__plano.maqAbrir(t)", '{"hola":1}')
    ok('un JSON que no es de máquina se rechaza con un mensaje', bad['ok'] == 0 and 'visor-maquinas' in bad['err'])

    ok('sin errores en la página', not errs and not [x for x in e.errs if x[0] == 'pageerror'], (errs, e.errs[:3]))
    e.close()
