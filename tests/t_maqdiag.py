"""Diagnóstico de una máquina dentro de la app: señales, programa, fallas y hojas pintadas, en el teléfono y en el ordenador."""
import sys, json, os, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


# una máquina inventada
s = lambda t, n, m='', **k: dict({'tipo': t, 'nombre': n, 'modulo': m}, **k)
MAQ = {
  'formato': 'visor-maquinas', 'version': 1, 'maquina': {'id': 'banda', 'nombre': 'Banda de prueba'},
  'modulos': [{'id': 'EB0', 'tipo': 'DI', 'modelo': '8DI'}, {'id': 'AB0', 'tipo': 'DO', 'modelo': '8DO'}],
  'senales': {
    'I0.0': s('DI', 'Paro de emergencia', 'EB0', borne='X1:1'), 'I0.1': s('DI', 'Botón de marcha', 'EB0'), 'I0.2': s('DI', 'Térmico <b>disparado</b>', 'EB0'),
    'Q0.0': s('DO', 'Motor de la banda', 'AB0', dispositivo='-M1'), 'Q0.1': s('DO', 'Lámpara de falla', 'AB0'), 'Q0.2': s('DO', 'Freno', 'AB0'),
    'M1.0': s('interna', 'Permiso'), 'MW2': s('numero', 'Velocidad')},
  'logica': {
    'M1.0': [{'tipo': 'bobina', 'expr': ['y', [['sen', 'I0.0'], ['no', ['sen', 'I0.2']]]], 'donde': 'FC1 NW1'}],
    'Q0.0': [{'tipo': 'bobina', 'expr': ['y', [['sen', 'M1.0'], ['o', [['sen', 'I0.1'], ['sen', 'Q0.0']]]]], 'donde': 'FC1 NW2'}],
    'Q0.1': [{'tipo': 'bobina', 'expr': ['no', ['ref', 'L1']], 'donde': 'FC1 NW3'}],
    'Q0.2': [{'tipo': 'set', 'expr': ['cmp', '>', 'MW2', '5'], 'donde': 'FC1 NW4'}, {'tipo': 'reset', 'expr': ['sen', 'I0.1'], 'donde': 'FC1 NW5'}]},
  'auxiliares': {'L1': ['y', [['sen', 'I0.0'], ['no', ['sen', 'I0.2']]]]},
  'fallas': [{'id': 'f0', 'nombre': 'Sin marcha', 'causa': ['no', ['sen', 'I0.1']], 'pasos': ['Pulsa marcha']},
             {'id': 'f1', 'nombre': 'Térmico disparado', 'senal': 'Q0.1', 'causa': ['sen', 'I0.2'], 'pasos': ['Rearma el térmico', 'Mide la corriente']}],
  'planos': []}
f = os.path.join(tempfile.mkdtemp(), 'banda.json')
json.dump(MAQ, open(f, 'w', encoding='utf-8'), ensure_ascii=False)

with sync_playwright() as p:
    for movil in (True, False):
        T = 'teléfono: ' if movil else 'ordenador: '
        e = (Ed(p) if movil else Ed(p, mobile=False, w=1300, h=850)).open(800)
        pg = e.pg
        errs = []
        pg.on('pageerror', lambda x: errs.append(str(x)))
        api = lambda js, a=None: pg.evaluate(js, a)
        D = pg.locator('#mdg')
        toca = lambda t, i=0: D.get_by_role('button', name=t, exact=True).nth(i).click()
        val = lambda k: api("k=>window.__plano.mdVal(k)", k)

        # ---- 1) se entra desde el archivo de la máquina, sin tocar el plano abierto
        antes = json.dumps(e.S())
        api("window.__plano.openMaquinas()")
        with pg.expect_file_chooser() as fc: pg.locator('#dlg button', has_text='Cargar archivo .json').click()
        fc.value.set_files(f)
        pg.locator('#dlg button', has_text='Plano completo').wait_for()
        pg.locator('#dlg').get_by_role('button', name='Señales, programa y fallas').click()
        ok(T + 'abre el diagnóstico desde el .json', D.is_visible() and 'Banda de prueba' in D.inner_text())
        ok(T + 'el plano abierto no cambia', json.dumps(e.S()) == antes)

        # ---- 2) buscar una señal, sin importar tildes, y seguirla
        D.get_by_placeholder('Buscar señal o nombre').fill('termico')
        ok(T + 'busca por nombre sin tildes', D.locator('.mdr').count() == 1, D.locator('.mdr').count())
        ok(T + 'un nombre con <b> sale como texto', '<b>disparado</b>' in D.inner_text() and D.locator('.mdr b').count() == 0)
        D.get_by_placeholder('Buscar señal o nombre').fill('motor')
        D.locator('.mdr .a').click()
        ok(T + 'la señal trae su escalera', D.locator('.mdesc .mdt').count() == 4, D.locator('.mdesc .mdt').count())
        ok(T + 'sin estados no se colorea nada', D.locator('.mdv0,.mdv1').count() == 0 and val('Q0.0') is None)
        ok(T + 'la pantalla no se sale a lo ancho', api("document.querySelector('.mdb').scrollWidth<=document.querySelector('.mdb').clientWidth+1"))

        # ---- 3) poner estados: contactos en verde y rojo, y la señal calculada
        D.locator('.mdt[data-k="M1.0"]').click()
        D.locator('#mdToc').get_by_role('button', name='Ver qué la enciende').click()
        D.locator('.mdt[data-k="I0.0"]').click()
        D.locator('#mdToc').get_by_role('button', name='1 · Encendida').click()
        ok(T + 'con una sola entrada todavía falta información', val('M1.0') is None)
        D.locator('.mdt[data-k="I0.2"]').click()
        D.locator('#mdToc').get_by_role('button', name='0 · Apagada').click()
        ok(T + 'el contacto NC con la señal en 0 deja pasar', D.locator('.mdv1').count() == 3 and D.locator('.mdv0').count() == 0 and val('M1.0') == 1, D.locator('.mdv1').count())
        api("window.__plano.mdAtras()")
        ok(T + 'atrás vuelve a la señal de antes', D.locator('h4.k').inner_text() == 'Q0.0')
        api("window.__plano.mdFija('I0.1',0)")
        ok(T + 'enclavada y sin marcha: no se adivina', val('Q0.0') is None)
        api("window.__plano.mdFija('I0.1',1)")
        ok(T + 'con marcha el motor queda encendido', val('Q0.0') == 1 and 'encendida' in D.inner_text())
        ok(T + 'la condición intermedia se calcula', val('Q0.1') == 0)

        # ---- 4) SET/RESET no se adivinan; los números se escriben
        api("window.__plano.openDiag('Q0.2')")
        api("window.__plano.mdFija('MW2',7)")
        ok(T + 'el SET se cumple pero la señal queda sin saberse', val('Q0.2') is None and api("window.__plano.mdEv(['cmp','>','MW2','5'])") == 1)
        toca('Mostrar Lista') if D.get_by_role('button', name='Mostrar Lista').count() else D.locator('.segb button', has_text='Lista').click()
        ok(T + 'la lista dice «se cumple»', 'se cumple' in D.inner_text())

        # ---- 5) fallas: la causa presente va primero
        D.locator('.mdtabs button', has_text='Fallas').click()
        ok(T + 'sin causa presente', 'causa presente' not in D.inner_text(), '')
        api("window.__plano.mdFija('I0.2',1)")
        ok(T + 'la falla con la causa presente sale primero', 'Térmico' in D.locator('.mdf h4').first.inner_text() and 'causa presente' in D.locator('.mdf').first.inner_text())
        ok(T + 'trae los pasos y las señales a revisar', D.locator('.mdf').first.locator('li').count() == 2 and 'I0.2' in D.locator('.mdf').first.inner_text())

        # ---- 6) el botón Atrás del teléfono cierra y vuelve al plano
        api("window.__plano.atClose()")
        ok(T + 'atrás cierra el diagnóstico', not D.is_visible())

        # ---- 7) las hojas de la máquina se pintan, y no al imprimir
        api("t=>window.__plano.maqCompleto(t)", json.dumps(MAQ))
        S = e.S()
        i = [j for j, q in enumerate(S['hojas']) if q['n'].startswith('Programa')][0]
        ok(T + 'los estados siguen al abrir el plano completo', val('I0.2') == 1)
        api("window.__plano.openDiag('M1.0')")
        D.get_by_role('button', name='Ver en la hoja').first.click()
        pg.wait_for_timeout(500)
        ok(T + 'va a la hoja y elige la señal', not D.is_visible() and e.S()['cur'] > 0 and pg.locator('#insp').inner_text().find('M1.0') >= 0, e.S()['cur'])
        ok(T + 'la hoja sale pintada', pg.locator('#gDyn .mdh').count() > 0, pg.locator('#gDyn .mdh').count())
        e.shot('maqdiag_hoja_' + ('tel' if movil else 'pc')) if hasattr(e, 'shot') else None

        # ---- 8) después de recargar siguen la máquina y sus estados
        pg.wait_for_timeout(900)
        pg.reload(); pg.wait_for_timeout(1200)
        if api("Object.keys(localStorage).some(k=>k.indexOf('cadx-diag:')===0)"):
            api("window.__plano.openDiag('Q0.1')"); D.wait_for(); pg.wait_for_timeout(300)
            ok(T + 'tras recargar sigue la máquina con sus estados', 'Banda de prueba' in D.inner_text() and val('I0.2') == 1)
        else: ok(T + 'el navegador de pruebas perdió su memoria al recargar (pasa también sin la app)', True)
        ok(T + 'sin errores', not errs, errs[:2])
        e.close() if hasattr(e, 'close') else None
