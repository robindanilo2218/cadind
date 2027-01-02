# las hojas calculadas (materiales, borneras, mantenimiento y fallas) salen en inglés en los modos con inglés
from common import *
with sync_playwright() as p:
    e=Ed(p,mobile=False,w=1280,h=900,full=True,croquis=False,granja=True).open(2000); pg=e.pg
    nom=lambda: [v['n'] for v in pg.evaluate("window.__plano.hv()")]
    def textos(parte):
        out=''
        for i,n in enumerate(nom()):
            if parte in n:
                pg.evaluate("window.__plano.goHoja(%d)"%i); pg.wait_for_timeout(500)
                out+=pg.evaluate("[].map.call(document.querySelectorAll('svg text'),t=>t.textContent).join('|')")+'|'
        return out
    def pon(l):
        pg.evaluate("(l)=>window.__plano.lgPon(l)",l); pg.wait_for_timeout(500)
    for l,si in (('en',True),('es',False)):
        pon(l)
        for hoja,en,es in (('Materiales','Qty','Cant.'),('Borneras','Terminal','Borne'),('Mantenimiento','Task','Qué se hace'),('Causas','Possible failures','De qué puede fallar')):
            t=textos(hoja).split('|')
            assert (en in t)==si and (es in t)!=si, (l,hoja,t[:60])
            if l=='en':
                mal=[x for x in t if x in ('Campo','Placa','Puerta','Señal','Cada','Nombres','Aparato','Cable suelto','Bornes flojos')]
                assert not mal, (hoja,mal)
        print('PASS hojas calculadas en',l)
    assert not e.errs, e.errs
