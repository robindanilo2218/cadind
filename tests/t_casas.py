# varias casas en un mismo sitio: cada hoja dice de qué casa es y «⌂ Casa» las ve por separado
import sys
from common import *
with sync_playwright() as p:
    e=Ed(p,mobile=False,w=1280,h=900,full=True,croquis=True).open(1500); pg=e.pg
    V=lambda: pg.evaluate("window.__plano.hv().map(function(v){return [v.n,v.cs||'',(v.walls||[]).length]})")
    pg.evaluate("window.__plano.room(4,5,{name:'Sala'})")
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(400)
    pg.evaluate("window.__plano.openHojas()"); pg.fill('#dlg input[aria-label="Casa de esta hoja"]','Casa 2'); pg.press('#dlg input[aria-label="Casa de esta hoja"]','Enter'); pg.wait_for_timeout(400)
    pg.click('#dlg >> text=Listo')
    pg.evaluate("window.__plano.room(6,3,{name:'Cuarto dos'})")
    a=e.S(); cs=[a.get('cs')]+[h.get('cs') for h in a['hojas']]
    assert a.get('cs')=='Casa 2' and len(a['hojas'])==2, cs
    def titulo():
        return pg.inner_text('#sdg .sdh, #sdg header, #sdg h2, #sdg h3').strip() if False else pg.inner_text('#sdg')[:400]
    pg.click('#hojas button.casa'); pg.wait_for_timeout(1200); t=titulo()
    assert 'Casa 2' in t and 'Cuarto dos' in t and 'Sala' not in t, t
    pg.click('#sdg button[aria-label="Ver Casa 1"]'); pg.wait_for_timeout(1200); t=pg.inner_text('#sdg')
    assert 'Sala' in t and 'Cuarto dos' not in t, t[:300]
    pg.screenshot(path='/tmp/w/casas.png')
    e.reload() if hasattr(e,'reload') else (pg.reload(), pg.wait_for_timeout(2500))
    a=e.S(); assert a.get('cs')=='Casa 2', a.get('cs')
    r=pg.evaluate("""async()=>{const P=window.__plano.partes;const buf=P.zip().buffer;return await new Promise(ok=>P.lee(buf,(e,x)=>ok(e?e:[x.planta.length,x.planta.map(h=>h.cs||'')])))}""")
    assert r[0]==2 and sorted(r[1])==['','Casa 2'], r
    assert not e.errs, e.errs
    print('PASS varias casas en un mismo sitio')
