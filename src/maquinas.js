/* ================= MÁQUINAS Y GABINETES: hojas de esquema eléctrico enlazadas al visor de máquinas =================
   Cada hoja puede llevar un esquema (S.esq): cables, símbolos IEC, textos, recuadros y módulos de E/S con sus bornes.
   Es el mismo formato que los planos «esquema» del visor de máquinas (planos[].dibujo.elementos), así que se abre
   el JSON de una máquina, se dibuja o corrige aquí y se devuelve al visor.
   S.maq guarda de qué máquina vienen las hojas: {id, nombre, sen:{señal:[tipo, nombre]}, pl:{hoja:{id, titulo, modulos}}, sim:{...}}.
   Cada elemento lleva un id propio (para elegirlo y moverlo); al guardar para el visor se le quita. */
var ESQ_MAX=4000,ESQ_HOJAS_MAX=40;
/* símbolos IEC dibujados de pie: el cable entra por arriba (y = -20) y sale por abajo (y = +20).
   Trazos: ["l",x1,y1,x2,y2] recta · ["d",…] recta discontinua · ["c",cx,cy,r] círculo · ["p",[[x,y]…],cerrado] · ["t",x,y,texto,tam] */
var ESQ_SIM={
  contacto_na:{n:"Contacto abierto (NA)",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,-10,-9]]},
  contacto_nc:{n:"Contacto cerrado (NC)",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,7,-10],["l",0,-8,8,-8]]},
  pulsador_na:{n:"Pulsador de marcha (NA)",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,-10,-9],["d",-5,0,-22,0],["l",-22,-6,-22,6]]},
  pulsador_nc:{n:"Pulsador de paro (NC)",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,7,-10],["l",0,-8,8,-8],["d",4,0,-22,0],["l",-22,-6,-22,6]]},
  bobina:{n:"Bobina de relé o contactor",f:[["l",0,-20,0,-8],["p",[[-11,-8],[11,-8],[11,8],[-11,8]],1],["l",0,8,0,20]]},
  lampara:{n:"Lámpara o piloto",f:[["l",0,-20,0,-10],["c",0,0,10],["l",-7,-7,7,7],["l",7,-7,-7,7],["l",0,10,0,20]]},
  motor:{n:"Motor",f:[["l",0,-24,0,-14],["c",0,0,14],["t",0,6,"M",16],["l",0,14,0,24]]},
  fusible:{n:"Fusible",f:[["l",0,-20,0,-12],["p",[[-5,-12],[5,-12],[5,12],[-5,12]],1],["l",0,-12,0,12],["l",0,12,0,20]]},
  guardamotor:{n:"Guardamotor o disyuntor",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,-10,-9],["l",-3,-8,3,-8],["p",[[6,-4],[12,-4],[12,4],[6,4]],0]]},
  borne:{n:"Borne",f:[["c",0,0,4]]},
  tierra:{n:"Tierra",f:[["l",0,-20,0,0],["l",-12,0,12,0],["l",-8,5,8,5],["l",-4,10,4,10]]},
  sensor:{n:"Sensor (inductivo, fotocelda…)",f:[["l",0,-20,0,-10],["p",[[0,-10],[10,0],[0,10],[-10,0]],1],["l",0,10,0,20]]},
  referencia:{n:"Viene de otra hoja (flecha)",f:[["l",0,-20,0,14],["p",[[-5,6],[0,16],[5,6]],1]]},
  variador:{n:"Variador de frecuencia",f:[["l",0,-24,0,-14],["p",[[-16,-14],[16,-14],[16,14],[-16,14]],1],["l",-16,14,16,-14],["t",-7,-2,"~",13],["t",7,10,"~",13],["l",0,14,0,24]]}
};
var ESQ_TIPO_N={linea:"Cable",simbolo:"Símbolo",texto:"Texto",rect:"Recuadro",modulo:"Módulo de E/S",pieza:"Pieza",marco:"Cuadrícula"};

/* ---------- limpieza (al abrir, al cargar y al deshacer) ---------- */
function esqN(v,lim){return typeof v==="number"&&isFinite(v)&&Math.abs(v)<=(lim||20000)}
function esqS(v,n){return typeof v==="string"?v.trim().slice(0,n):""}
function esqPt(q){return Array.isArray(q)&&q.length>=2&&esqN(q[0])&&esqN(q[1])?[r1(q[0]),r1(q[1])]:null}
function esqRot(v){if(!esqN(v,3600))return 0;var r=((Math.round(v)%360)+360)%360;return r}
function esqOpt(e,k,v){if(v)e[k]=v;else delete e[k]}
function esqCleanEl(e,st){
  if(!e||typeof e!=="object"||Array.isArray(e)||!ESQ_TIPO_N[e.t])return null;
  if(e.mk)return null;                                           // lo que se dibujó solo para el visor (referencias, cajetín)
  var o={t:e.t,id:okId(e.id)?e.id:"q"+(st.seq++)};
  if(e.t==="marco"||(e.t==="rect"&&e.marco)){o.t="marco";esqOpt(o,"am",esqS(e.am,30));if(e.drv)o.drv=1;if(/^(port|gab|lista|bornes|mant|fallas|calor)$/.test(e.v)){o.v=e.v;if(e.pg>1&&e.pg<40)o.pg=Math.round(e.pg)}if(e.v==="port"&&e.d){var pd={};["ds","cl","vo","sn"].forEach(function(k){var t=esqS(e.d[k],60);if(t)pd[k]=t});if(Object.keys(pd).length)o.d=pd}return o}     // la hoja con cuadrícula (industrial.js)
  if(e.t==="pieza"&&ESQ_SIM[e.s]&&ESQ_SIM[e.s].nuevo){e=Object.assign({},e,{t:"simbolo"});o.t="simbolo"}
  if(okId(e.g))o.g=e.g;
  if(typeof e.ly==="string"&&e.ly)o.ly=e.ly;
  esqOpt(o,"senal",esqS(e.senal,80));
  if(e.t==="linea"){
    var p=(Array.isArray(e.p)?e.p:[]).slice(0,200).map(esqPt).filter(Boolean);
    if(p.length<2)return null;
    o.p=p;
    if(esqN(e.grosor)&&e.grosor>=.5&&e.grosor<=8&&e.grosor!==1.8)o.grosor=r1(e.grosor);
    if(e.trazo==="discontinuo")o.trazo="discontinuo";
    esqOpt(o,"cable",esqS(e.cable,30));
    if(IND_COL[e.col])o.col=e.col;
    esqOpt(o,"cal",esqS(e.cal,12));
    return o;
  }
  if(!esqN(e.x)||!esqN(e.y))return null;
  o.x=r1(e.x);o.y=r1(e.y);
  if(e.t==="texto"){
    o.s=esqS(e.s,120);if(!o.s)return null;
    if(esqN(e.tam)&&e.tam>=6&&e.tam<=80&&e.tam!==16)o.tam=r1(e.tam);
    esqOpt(o,"rot",esqRot(e.rot));
    if(e.ancla==="middle"||e.ancla==="end")o.ancla=e.ancla;
    if(e.color==="rojo")o.color="rojo";
    if(e.letra==="mano")o.letra="mano";
    return o;
  }
  if(e.t==="rect"||e.t==="modulo"){
    if(!esqN(e.w)||!esqN(e.h)||e.w<2||e.h<2||e.w>4000||e.h>4000)return null;
    o.w=r1(e.w);o.h=r1(e.h);
    if(e.t==="rect"){if(e.color==="rojo")o.color="rojo";if(e.trazo==="discontinuo")o.trazo="discontinuo";return o}
    esqOpt(o,"titulo",esqS(e.titulo,40));esqOpt(o,"subtitulo",esqS(e.subtitulo,120));
    if(e.lado==="abajo")o.lado="abajo";
    o.canales=(Array.isArray(e.canales)?e.canales:[]).slice(0,64).filter(function(c){return c&&esqN(c.x)}).map(function(c){
      var q={x:r1(c.x)};esqOpt(q,"borne",esqS(c.borne,10));esqOpt(q,"texto",esqS(c.texto,30));esqOpt(q,"senal",esqS(c.senal,80));return q;
    });
    return o;
  }
  /* simbolo y pieza */
  o.s=esqS(e.s,40);
  if(e.t==="simbolo"&&!ESQ_SIM[o.s])return null;
  if(e.t==="pieza"){if(!o.s)return null;o.w=esqN(e.w)&&e.w>=4&&e.w<=600?r1(e.w):40;o.h=esqN(e.h)&&e.h>=4&&e.h<=600?r1(e.h):40}
  esqOpt(o,"rot",esqRot(e.rot));
  esqOpt(o,"etiqueta",esqS(e.etiqueta,40));
  esqOpt(o,"ref",esqS(e.ref,30));
  if(Array.isArray(e.bornes)){var b=[esqS(e.bornes[0],10),esqS(e.bornes[1],10)];if(b[0]||b[1])o.bornes=b}
  if(e.au)o.au=1;
  if(okId(e.de))o.de=e.de;
  esqOpt(o,"que",esqS(e.que,30));esqOpt(o,"amp",esqS(e.amp,16));esqOpt(o,"eq",esqS(e.eq,40));esqOpt(o,"esp",esqS(e.esp,40));           // equipo, dato, lugar y ancho (gabinete.js)
  if(e.va==="r"||e.va==="p"||e.va==="k"||e.va==="c")o.va=e.va;esqOpt(o,"cons",esqS(e.cons,30));
  if(e.seg)o.seg=1;
  if(e.hi){var hh=mantHist(e.hi);if(hh.length)o.hi=hh}
  if(esqN(e.mm)&&e.mm>=1&&e.mm<=120)o.mm=Math.round(e.mm);
  if(esqN(e.vu)&&e.vu>=1&&e.vu<=50)o.vu=Math.round(e.vu);
  if(esqN(e.an)&&e.an>=5&&e.an<=800)o.an=Math.round(e.an);
  return o;
}
function esqClean(arr,st){
  var seen={},out=[];
  (Array.isArray(arr)?arr:[]).slice(0,ESQ_MAX).forEach(function(e){
    var o=esqCleanEl(e,st);if(!o)return;
    if(o.t==="marco"){if(seen._marco)return;seen._marco=1}
    if(seen[o.id])o.id="q"+(st.seq++);
    seen[o.id]=1;out.push(o);
  });
  return out.length?out:null;
}
/* de qué máquina vienen las hojas: nombre, señales (tipo y nombre) y a qué plano del visor corresponde cada hoja */
function maqClean(m){
  if(!m||typeof m!=="object"||Array.isArray(m))return null;
  var o={id:esqS(m.id,60),nombre:esqS(m.nombre,80),sen:{},pl:{}},n=0;
  if(m.sen&&typeof m.sen==="object")Object.keys(m.sen).forEach(function(k){
    var v=m.sen[k];if(n>=6000||!k||k.length>80||!Array.isArray(v))return;
    o.sen[k]=[esqS(v[0],12),esqS(v[1],80)];n++;
  });
  if(m.pl&&typeof m.pl==="object")Object.keys(m.pl).forEach(function(k){
    var v=m.pl[k];if(!okId(k)||!v||typeof v!=="object")return;
    var q={id:esqS(v.id,80),titulo:esqS(v.titulo,120)};
    if(Array.isArray(v.modulos))q.modulos=v.modulos.slice(0,20).map(function(x){return esqS(x,60)}).filter(Boolean);
    if(q.id)o.pl[k]=q;
  });
  if(m.sim&&typeof m.sim==="object"&&!Array.isArray(m.sim)){
    var sim={},c=0;
    Object.keys(m.sim).forEach(function(k){var d=m.sim[k];if(c<80&&d&&Array.isArray(d.formas)){sim[k.slice(0,40)]={formas:d.formas.slice(0,80)};c++}});
    if(c)o.sim=sim;
  }
  return o.id||o.nombre||Object.keys(o.pl).length?o:null;
}

/* ---------- trazos de cada elemento, en coordenadas de la hoja ---------- */
function esqTrazos(e){
  var out=[],rot=(e.rot||0)*Math.PI/180,c=Math.cos(rot),s=Math.sin(rot);
  function P(x,y){return[e.x+x*c-y*s,e.y+x*s+y*c]}
  if(e.t==="linea"){
    var cc=IND_COL[e.col],rot=[e.cable,e.cal].filter(Boolean).join(" · "),a=e.p[0],b=e.p[1];
    out.push({k:"p",pts:e.p,col:cc?cc[1]:INK,w:e.grosor||1.8,dash:e.trazo==="discontinuo",cable:1});
    if(e.col==="va")out.push({k:"p",pts:e.p,col:"#e3c000",w:e.grosor||1.8,dash:1});
    if(rot){
      if(e.cal&&!e.cable&&!(Math.abs(a[1]-b[1])<.6)){                     // solo el calibre: al centro del primer tramo vertical
        if(Math.abs(a[1]-b[1])>=60)out.push({k:"t",x:a[0]-4,y:(a[1]+b[1])/2+textW(rot,10)/2,s:rot,size:10,col:INK,an:"start",rot:-90});
      }else if(Math.abs(a[1]-b[1])<.6)out.push({k:"t",x:Math.min(a[0],b[0])+4,y:a[1]-4,s:rot,size:11,col:INK,an:"start",rot:0});
      else out.push({k:"t",x:a[0]+5,y:a[1]+28,s:rot,size:11,col:INK,an:"start",rot:-90});
    }
  }else if(e.t==="marco"){
    out=indMarcoTrazos(e);
  }else if(e.t==="rect"){
    out.push({k:"p",pts:[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]],cerrado:1,col:e.color==="rojo"?RED:INK,w:1.6,dash:e.trazo==="discontinuo"});
  }else if(e.t==="texto"){
    out.push({k:"t",x:e.x,y:e.y,s:indMarco()?trP(e.s):e.s,size:e.tam||16,col:e.color==="rojo"?RED:INK,an:e.ancla||"start",rot:e.rot||0,mano:e.letra==="mano"});
  }else if(e.t==="simbolo"||e.t==="pieza"){
    var lista=[];
    if(e.t==="simbolo")lista=ESQ_SIM[e.s].f;
    else{
      var def=S&&S.maq&&S.maq.sim?S.maq.sim[e.s]:null,w=e.w,hh=e.h;
      ((def&&def.formas)||[]).forEach(function(f){
        if(!f)return;
        if(f.t==="rect")lista.push(["p",[[f.x1*w,f.y1*hh],[f.x2*w,f.y1*hh],[f.x2*w,f.y2*hh],[f.x1*w,f.y2*hh]],1]);
        else if(f.t==="elipse")lista.push(["c",f.cx*w,f.cy*hh,(f.rx*w+f.ry*hh)/2]);
        else if(f.t==="linea")lista.push(["l",f.x1*w,f.y1*hh,f.x2*w,f.y2*hh]);
        else if(f.t==="poli"&&Array.isArray(f.p))lista.push(["p",f.p.map(function(q){return[q[0]*w,q[1]*hh]}),f.c?1:0]);
        else if(f.t==="texto")lista.push(["t",f.x*w,f.y*hh,String(f.s||""),(f.tam||.2)*hh]);
      });
      if(!lista.length)lista=[["p",[[-w/2,-hh/2],[w/2,-hh/2],[w/2,hh/2],[-w/2,hh/2]],1],["t",0,4,e.s,12]];
    }
    lista.forEach(function(q){
      if(q[0]==="l"||q[0]==="d")out.push({k:"p",pts:[P(q[1],q[2]),P(q[3],q[4])],col:RED,w:1.8,dash:q[0]==="d"});
      else if(q[0]==="c"){var cc=P(q[1],q[2]);out.push({k:"c",x:cc[0],y:cc[1],r:q[3],col:RED,w:1.8})}
      else if(q[0]==="p")out.push({k:"p",pts:q[1].map(function(z){return P(z[0],z[1])}),cerrado:q[2],col:RED,w:1.8});
      else if(q[0]==="t"){var tt=P(q[1],q[2]);out.push({k:"t",x:tt[0],y:tt[1]+q[4]*.1,s:q[3],size:q[4],col:RED,an:"middle",mano:1})}
    });
    var ancho=indMedio(e),hijo=e.t==="simbolo"&&ESQ_SIM[e.s].hijo&&!e.etiqueta&&indMarco();
    if(hijo)out.push({k:"t",x:e.x+ancho,y:e.y+2,s:ESQ_SIM[e.s].hijo+"?",size:17,col:"#9aa3b2",an:"start",mano:1});
    if(e.etiqueta)out.push({k:"t",x:e.x+ancho,y:e.y+2,s:e.etiqueta,size:17,col:INK,an:"start",mano:1});
    if(e.t==="simbolo"&&indMarco())indQueRenglones(e).forEach(function(t,i,L){out.push({k:"t",x:e.x+ancho,y:e.y-13-(L.length-1-i)*11,s:t,size:11,col:INK,an:"start"})});   // arriba del nombre: abajo van las referencias
    if(e.bornes){
      if(e.bornes[0])out.push({k:"t",x:e.x-5,y:e.y-13,s:e.bornes[0],size:10,col:INK,an:"end"});
      if(e.bornes[1])out.push({k:"t",x:e.x-5,y:e.y+19,s:e.bornes[1],size:10,col:INK,an:"end"});
    }
    if(e.ref)out.push({k:"t",x:e.x+indMedio(e),y:e.y+18,s:e.ref,size:11,col:INK,an:"start"});
  }else if(e.t==="modulo"){
    out.push({k:"p",pts:[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]],cerrado:1,col:INK,w:2.2});
    var ty=e.lado==="abajo"?e.y+42:e.y+e.h-18,ab=e.lado==="abajo",yb=ab?e.y+e.h:e.y;
    if(e.titulo)out.push({k:"t",x:e.x+e.w-20,y:ty,s:e.titulo,size:30,col:INK,an:"end",mano:1});
    if(e.subtitulo)out.push({k:"t",x:e.x+20,y:ty,s:e.subtitulo,size:14,col:INK,an:"start"});
    (e.canales||[]).forEach(function(ch){
      out.push({k:"c",x:ch.x,y:yb,r:4.5,col:INK,w:1.6});
      if(ch.borne)out.push({k:"t",x:ch.x+7,y:ab?yb+16:yb-6,s:ch.borne,size:11,col:INK,an:"start"});
      if(ch.texto)out.push({k:"t",x:ch.x,y:ab?yb-14:yb+26,s:ch.texto,size:15,col:INK,an:"middle"});
    });
  }
  return out;
}

/* ---------- dibujo (pantalla y PDF: los textos pasan por tx, así salen también al exportar) ---------- */
function esqAny(){return!!(S&&S.esq&&S.esq.length)}
/* una hoja que solo lleva el esquema de una máquina no es un piso de la casa: no cuenta en «⌂ Casa», Torre ni Entre niveles (si todas son así, se dejan) */
function esqFuera(L){
  var c=L.filter(function(v){return!(v.esq&&v.esq.length&&!(v.walls||[]).length&&!(v.rooms||[]).length)});
  /* una planta de máquinas sin cuartos tampoco es un piso, si el plano ya tiene pisos con cuartos */
  var maq=function(v){return(v.objs||[]).some(function(o){return o.t===MAQ_T})};
  if(c.some(function(v){return(v.rooms||[]).length&&!maq(v)}))c=c.filter(function(v){return!maq(v)});
  return c.length?c:L;
}
function drawEsq(g,lista){
  (lista||S.esq||[]).forEach(function(e){
    srand(hashStr(e.id));
    esqTrazos(e).forEach(function(q){
      if(q.k==="p"){
        var pts=q.pts,i,n=pts.length;
        for(i=0;i<n-1+(q.cerrado?1:0);i++){
          var a=pts[i],b=pts[(i+1)%n];
          if(q.dash)el(g,"line",{x1:f1(a[0]),y1:f1(a[1]),x2:f1(b[0]),y2:f1(b[1]),stroke:q.col,"stroke-width":q.w,"stroke-dasharray":"7 6","stroke-linecap":"round","stroke-opacity":.9});
          else ln(g,a[0],a[1],b[0],b[1],q.col,q.w,{single:!q.cable,amp:q.cable?.55:.35});
        }
      }else if(q.k==="c")circ(g,q.x,q.y,q.r,q.col,q.w);
      else if(q.k==="t"){var o={size:q.size,anchor:q.an,rot:q.rot||0,fill:q.col};if(q.mano)o.cls="hand";tx(g,q.x,q.y,q.s,o)}
    });
  });
}

/* ---------- caja, toque y marca de un elemento ---------- */
function esqTxtBox(q){
  var w=textW(q.s,q.size,!!q.mano),x0=q.an==="middle"?-w/2:(q.an==="end"?-w:0),c=[[x0,-q.size*.8],[x0+w,-q.size*.8],[x0+w,q.size*.25],[x0,q.size*.25]];
  var a=(q.rot||0)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
  return c.map(function(p){return[q.x+p[0]*cs-p[1]*sn,q.y+p[0]*sn+p[1]*cs]});
}
function esqBox(e){
  var b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
  function add(x,y){if(x<b.x0)b.x0=x;if(y<b.y0)b.y0=y;if(x>b.x1)b.x1=x;if(y>b.y1)b.y1=y}
  esqTrazos(e).forEach(function(q){
    if(q.k==="p")q.pts.forEach(function(p){add(p[0],p[1])});
    else if(q.k==="c"){add(q.x-q.r,q.y-q.r);add(q.x+q.r,q.y+q.r)}
    else esqTxtBox(q).forEach(function(p){add(p[0],p[1])});
  });
  if(b.x0>b.x1)return{x0:e.x||0,y0:e.y||0,x1:e.x||0,y1:e.y||0};
  return b;
}
function esqMid(o){var b=esqBox(o);return{x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2}}
function esqDist(e,p){
  if(e.t==="linea"){var d=1e9;for(var i=0;i<e.p.length-1;i++)d=Math.min(d,distSeg(p.x,p.y,e.p[i][0],e.p[i][1],e.p[i+1][0],e.p[i+1][1]).d);return d}
  var b=esqBox(e);
  if(e.t==="rect"){
    var pad=Math.max(4,6/view.k);
    if(p.x<b.x0-pad||p.x>b.x1+pad||p.y<b.y0-pad||p.y>b.y1+pad)return 1e9;
    return Math.min(Math.abs(p.x-b.x0),Math.abs(p.x-b.x1),Math.abs(p.y-b.y0),Math.abs(p.y-b.y1));
  }
  var dx=Math.max(b.x0-p.x,0,p.x-b.x1),dy=Math.max(b.y0-p.y,0,p.y-b.y1);
  return Math.hypot(dx,dy);
}
/* lo que se toca: primero símbolos y textos, luego cables, al final recuadros y módulos (los demás van encima) */
function esqPick(p,any){
  if(!esqAny()||!layerOn("esq",any))return null;
  var tl=Math.max(6,11/view.k),best=null,bd=tl,rank=9;
  var RK={simbolo:0,pieza:0,texto:0,linea:1,rect:2,modulo:2};
  for(var i=S.esq.length-1;i>=0;i--){
    var e=S.esq[i];if(e.t==="marco"||!grpOn(e,any))continue;
    var d=esqDist(e,p),r=RK[e.t];
    if(d<=tl&&(r<rank||(r===rank&&d<bd))){rank=r;bd=d;best={kind:"esq",id:e.id}}
  }
  return best;
}
function esqMark(o){
  var b=esqBox(o),k=view.k,pd=5/k;
  el(gOv,"rect",{x:b.x0-pd,y:b.y0-pd,width:b.x1-b.x0+pd*2,height:b.y1-b.y0+pd*2,rx:3/k,fill:SELC,"fill-opacity":.1,stroke:SELC,"stroke-width":1.8/k,"stroke-dasharray":(5/k)+" "+(4/k)});
}
function esqHandles(o){return o.t==="linea"?o.p.map(function(q,i){return{h:"p"+i,x:q[0],y:q[1]}}):[]}
/* mover: todo el elemento corre lo mismo (desde cómo estaba al empezar) */
function esqShift(o,s0,dx,dy){
  if(o.t==="linea"){o.p=s0.p.map(function(q){return[r1(q[0]+dx),r1(q[1]+dy)]});return}
  o.x=r1(s0.x+dx);o.y=r1(s0.y+dy);
  if(o.t==="modulo")o.canales=s0.canales.map(function(c){var q=JSON.parse(JSON.stringify(c));q.x=r1(c.x+dx);return q});
}
function esqMoveStart(o,p){return indMoveStart(o,p)}
function esqMoveTo(d,p){indMoveTo(d,p)}
function esqPtTo(d,p){
  if(indPuntaTo(d,p))return;
  var o=d.o,i=d.i;if(!o.p[i])return;
  var x=snapTo(p.x,5),y=snapTo(p.y,5),nb=o.p[i-1]||o.p[i+1];
  /* recto si casi lo está (los cables de un esquema van en escuadra) */
  if(nb){if(Math.abs(x-nb[0])<8/view.k)x=nb[0];if(Math.abs(y-nb[1])<8/view.k)y=nb[1]}
  o.p[i]=[x,y];
}
function esqDel(o){S.esq=S.esq.filter(function(x){return x!==o});if(!S.esq.length)delete S.esq}
function esqDup(o){
  var c=JSON.parse(JSON.stringify(o)),m=indMarco()&&o.t==="simbolo";c.id=newId("q");delete c.g;lyrCopy(o,c);
  esqShift(c,JSON.parse(JSON.stringify(c)),m?(o.x+IND_G.cw<IND_G.x+IND_G.cw*IND_G.nc?IND_G.cw:-IND_G.cw):25,m?0:25);
  S.esq.push(c);commit();selectObj({kind:"esq",id:c.id});
}
function esqTitle(o){
  if(o.t==="simbolo")return ESQ_SIM[o.s].n;
  if(o.t==="modulo")return"Módulo "+(o.titulo||"");
  return ESQ_TIPO_N[o.t]||"Esquema";
}
function esqSub(o){
  var k=o.senal,v=k&&S.maq&&S.maq.sen[k];
  return k?k+(v&&v[1]?" · "+v[1]:""):"";
}

/* ---------- la barra de un elemento elegido ---------- */
var esqDL=null;
function esqDatalist(){
  var keys=S.maq?Object.keys(S.maq.sen):[];
  if(!esqDL){esqDL=h("datalist",{id:"esqSenales"});document.body.appendChild(esqDL)}
  if(esqDL._n!==keys.length||esqDL._m!==(S.maq&&S.maq.id)){
    esqDL.textContent="";
    keys.slice(0,6000).forEach(function(k){var v=S.maq.sen[k];esqDL.appendChild(h("option",{value:k,label:(v[0]?v[0]+" · ":"")+(v[1]||"")}))});
    esqDL._n=keys.length;esqDL._m=S.maq&&S.maq.id;
  }
  return "esqSenales";
}
function esqField(box,label,key,o,list){
  var i=h("input",{type:"text",class:"wide","aria-label":label});i.value=o[key]||"";
  if(list)i.setAttribute("list",list);
  i.addEventListener("input",function(){var c=selObj();if(c){if(i.value.trim())c[key]=i.value.trim();else if(key!=="s")delete c[key];schedule()}});
  i.addEventListener("change",function(){commit()});
  box.appendChild(h("label",{class:"f"},[label,i]));
  return i;
}
function esqInsp(box,o){
  var t=o.t;
  if(t==="simbolo"){
    var sl=h("select",{"aria-label":"Tipo de símbolo"});
    Object.keys(ESQ_SIM).forEach(function(k){var op=h("option",{value:k,text:ESQ_SIM[k].n});if(k===o.s)op.selected=true;sl.appendChild(op)});
    sl.addEventListener("change",function(){var c=selObj();if(c){c.s=sl.value;commit()}});
    box.appendChild(h("label",{class:"f"},["Símbolo",sl]));
  }
  if(t==="texto")esqField(box,"Texto","s",o);
  if(t==="simbolo"){indInspSim(box,o);gabInsp(box,o)}
  if(t==="pieza")esqField(box,"Etiqueta","etiqueta",o);
  if(t==="modulo"){esqField(box,"Nombre","titulo",o);esqField(box,"Detalle","subtitulo",o)}
  if(t==="linea"){esqField(box,"Número","cable",o);indInspCable(box,o)}
  if(t!=="rect"&&t!=="modulo")esqField(box,"Señal","senal",o,esqDatalist());
  if(t==="simbolo"||t==="pieza")esqField(box,"Va a la hoja","ref",o);
  if(t==="simbolo"||t==="pieza"||t==="texto")box.appendChild(mkBtn("Girar 90°","",function(){var c=selObj();if(c){c.rot=(((c.rot||0)+90)%360)||0;if(!c.rot)delete c.rot;commit()}},"Girar el elemento un cuarto de vuelta"));
  if(t==="linea"){
    box.appendChild(mkBtn(o.trazo==="discontinuo"?"Discontinuo":"Continuo","",function(){var c=selObj();if(c){if(c.trazo)delete c.trazo;else c.trazo="discontinuo";commit()}},"Cambiar entre trazo continuo y discontinuo"));
    box.appendChild(mkBtn("+ Quiebre","",function(){var c=selObj();if(!c)return;var a=c.p[c.p.length-2],b=c.p[c.p.length-1];c.p.push([b[0]+(b[0]===a[0]?40:0),b[1]+(b[0]===a[0]?0:40)]);commit()},"Sumar un tramo al final del cable"));
  }
  mdBoton(box,o);
  if(t==="modulo")box.appendChild(mkBtn("+ Borne","",function(){var c=selObj();if(!c)return;var xs=c.canales.map(function(q){return q.x}),nx=xs.length?Math.max.apply(null,xs)+60:c.x+50;if(nx>c.x+c.w-20){toast("Ya no caben más bornes en este módulo: agrándalo o haz otro.");return}c.canales.push({x:nx,borne:String(c.canales.length+1)});commit()},"Sumar un borne al módulo"));
  box.appendChild(mkBtn("Duplicar","",dupSel,"Hacer una copia"));
  box.appendChild(mkBtn("Borrar","red",deleteSel));
}

/* ---------- poner elementos nuevos (en el centro de lo que se ve) ---------- */
function esqCentro(){var c={x:snapTo(view.cx,5),y:snapTo(view.cy,5)};c.x=clamp(c.x,40,PW-40);c.y=clamp(c.y,40,PH-40);return c}
function esqPut(e){
  if(!S.esq)S.esq=[];
  e.id=newId("q");S.esq.push(e);
  $("dlg").hidden=true;showTab("plan");setTool("select");
  commit();selectObj({kind:"esq",id:e.id});
  toast(esqTitle(e)+" agregado: arrástralo a su lugar","Deshacer",undo);
  return e;
}
function esqAdd(kind){
  var c=esqCentro();
  if(ESQ_SIM[kind])return esqPut({t:"simbolo",s:kind,x:c.x,y:c.y});
  if(kind==="cable")return esqPut({t:"linea",p:[[c.x-60,c.y],[c.x+60,c.y]]});
  if(kind==="texto")return esqPut({t:"texto",x:c.x,y:c.y,s:"Texto",letra:"mano",tam:18});
  if(kind==="rect")return esqPut({t:"rect",x:c.x-80,y:c.y-50,w:160,h:100});
  if(kind==="modulo"){
    var w=Math.min(600,PW-80),x0=clamp(c.x-w/2,40,PW-w-40),ch=[];
    for(var i=0;i<8;i++)ch.push({x:r1(x0+50+i*(w-100)/7),borne:String(i+1)});
    return esqPut({t:"modulo",x:x0,y:c.y-50,w:w,h:100,titulo:"Módulo",canales:ch});
  }
  return null;
}
function esqHojaNueva(){
  indHojaNueva();
  toast("Hoja de esquema nueva. Pon símbolos y cables desde «Industrial».");
}

/* ---------- hojas automáticas desde los datos de la máquina (una por módulo de E/S) ---------- */
var MAQ_SIN_CABLES=/epl_icn|X20SL8101|^8I\d|^8BV|X20CP|X20CM/i;
var MAQ_DIAG=/ModuleOk|SerialNumber|SupplyVolt|SupplyCurr|EthRx|EthTx|ModuleID|HardwareVariant|FirmwareVersion|PhysicalState|StatusInput|MpGen|SafeModuleOK|ChannelFault|ChannelState|OutputOK|SafeOutputOK/i;
function maqSinTilde(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase()}
function maqSimbolo(s){
  var t=maqSinTilde((s.nombre||"")+" "+(s.dispositivo||"")+" "+(s.descripcion||"")),tp=s.tipo;
  if(tp==="DI"){
    if(/PARO|STOP|EMERG|SETA|E-STOP|IES/.test(t))return"pulsador_nc";
    if(/PULSADOR|BOTON|PUSH|MARCHA|START|RESET|JOG|TOGGLE/.test(t))return"pulsador_na";
    if(/SENSOR|FOTOC|PROX|\bLS\b|LIMIT|FINAL DE CARRERA|PRESOSTATO|VACUOSTATO|\bEYE\b|DETECT/.test(t))return"sensor";
    return"contacto_na";
  }
  if(tp==="AI")return"sensor";
  if(/MOTOR|BOMBA|VENTILADOR|\bFAN\b|PUMP|BLOWER/.test(t))return"motor";
  if(/LAMPARA|\bLUZ\b|PILOTO|BALIZA|LAMP|LIGHT|BEACON|SIREN|BOCINA|HORN/.test(t))return"lampara";
  if(tp==="AO"||/VARIADOR|DRIVE|INVERTER|ACOPOS/.test(t))return"variador";
  return"bobina";
}
function maqBorne(s,i){var m=/(?:Input|Output|Channel|Canal)\s*0*(\d+)\b/i.exec(s.descripcion||"");return m?m[1]:String(i+1)}
function maqRef(M,s){
  var id=Array.isArray(s.hoja)?s.hoja[0]:s.hoja,p=id?(M.planos||[]).filter(function(q){return q&&q.id===id})[0]:null;
  if(p)return("→ "+String(p.titulo||p.id).split(" · ")[0].replace(/^Hoja\s*/,"")).slice(0,30);
  var m=/p[áa]g\.?\s*([\d.]+)/i.exec(s.descripcion||"");
  return m?"/"+m[1]:"";
}
function maqHojaModulo(M,mod,ks,parte,total){
  var sen=M.senales||{},n=ks.length,paso=Math.min(112,880/Math.max(n,1)),x0=150,els=[],chs=[];
  var info=(M.modulos||[]).filter(function(m){return m&&m.id===mod})[0]||{};
  var ent=ks.every(function(k){return/I$/.test((sen[k]||{}).tipo||"")});
  var sub=[info.etiqueta,info.modelo,info.ubicacion,info.nodo!=null?"nodo "+info.nodo+(info.slot!=null?" slot "+info.slot:""):""].filter(Boolean).join(" · ");
  var tit=mod.length>18?mod.slice(0,18)+"…":mod;
  if(ent){els.push({t:"linea",p:[[90,130],[1040,130]],grosor:2.4});els.push({t:"texto",x:92,y:118,s:"+24 V",tam:18,letra:"mano"})}
  else{els.push({t:"linea",p:[[90,660],[1040,660]],grosor:2.4});els.push({t:"texto",x:92,y:684,s:"0 V (M)",tam:18,letra:"mano"})}
  ks.forEach(function(k,i){
    var s=sen[k]||{},x=Math.round(x0+i*paso),sim=maqSimbolo(s),ref=maqRef(M,s),nom=s.nombre||k,cab=String(s.borne||"").replace(/^cable\s*/i,"");
    if(ent){
      els.push({t:"linea",p:[[x,130],[x,220]]});
      els.push({t:"simbolo",s:sim,x:x,y:240,etiqueta:s.dispositivo||"",ref:ref,senal:k});
      els.push({t:"linea",p:[[x,260],[x,590]],senal:k,cable:cab});
      els.push({t:"texto",x:x-10,y:570,s:nom.slice(0,44),tam:14,rot:-90,senal:k});
    }else{
      els.push({t:"linea",p:[[x,230],[x,500]],senal:k,cable:cab});
      els.push({t:"simbolo",s:sim,x:x,y:520+(sim==="motor"||sim==="variador"?4:0),etiqueta:s.dispositivo||"",ref:ref,senal:k});
      els.push({t:"linea",p:[[x,544],[x,660]]});
      els.push({t:"texto",x:x-10,y:490,s:nom.slice(0,40),tam:14,rot:-90,senal:k});
    }
    chs.push({x:x,borne:maqBorne(s,i),texto:k.length>12?"":k,senal:k});
  });
  els.push(ent?{t:"modulo",x:100,y:590,w:920,h:120,titulo:tit,subtitulo:sub,canales:chs}:{t:"modulo",x:100,y:110,w:920,h:120,lado:"abajo",titulo:tit,subtitulo:sub,canales:chs});
  els.push({t:"rect",x:640,y:728,w:380,h:56});
  els.push({t:"texto",x:652,y:752,s:(((M.maquina&&M.maquina.nombre)||"")+" · "+mod+(total>1?" ("+parte+"/"+total+")":"")).slice(0,120),tam:19,letra:"mano"});
  els.push({t:"texto",x:652,y:774,s:"Hecha sola desde los datos: revisar contra el plano real",tam:11});
  return{id:"auto-"+mod+(ent?"-E":"-S")+(total>1?"-"+parte:""),titulo:"Auto · "+mod+(info.etiqueta?" ("+info.etiqueta+")":"")+(ent?" · entradas":" · salidas")+(total>1?" · parte "+parte+"/"+total:""),
    tipo:"esquema",modulos:[mod],dibujo:{ancho:1100,alto:800,estilo:"mano",papel:"renglones",elementos:els}};
}
function maqAutoHojas(M){
  var sen=M.senales||{},porMod={},out=[];
  Object.keys(sen).forEach(function(k){
    var s=sen[k];if(!s||!s.modulo||["DI","DO","AI","AO"].indexOf(s.tipo)<0||s.reserva)return;
    if(MAQ_DIAG.test(s.descripcion||"")||/^Hardware\b/.test(s.nombre||""))return;
    var info=(M.modulos||[]).filter(function(m){return m&&m.id===s.modulo})[0];
    if(info&&MAQ_SIN_CABLES.test(info.modelo||""))return;
    var c=s.modulo+"|"+(/I$/.test(s.tipo)?"E":"S");(porMod[c]=porMod[c]||[]).push(k);
  });
  Object.keys(porMod).forEach(function(c){
    var mod=c.split("|")[0],ks=porMod[c];
    ks.sort(function(a,b){return(parseInt(maqBorne(sen[a],0),10)-parseInt(maqBorne(sen[b],0),10))||a.localeCompare(b,undefined,{numeric:true})});
    var total=Math.ceil(ks.length/10);
    for(var i=0;i<total;i++)out.push(maqHojaModulo(M,mod,ks.slice(i*10,(i+1)*10),i+1,total));
  });
  return out;
}

/* ---------- abrir una máquina (JSON del visor) ---------- */
function maqParse(text){
  var M;try{M=JSON.parse(text)}catch(_){return{err:"Ese archivo no es un JSON."}}
  if(!M||typeof M!=="object"||M.formato!=="visor-maquinas")return{err:"Ese JSON no es de una máquina del visor (le falta «formato»: «visor-maquinas»)."};
  return{M:M};
}
/* las hojas que se pueden abrir: los esquemas que ya trae y, si se pide, las automáticas */
function maqCandidatas(M,auto){
  var ya=(M.planos||[]).filter(function(p){return p&&p.tipo==="esquema"&&p.dibujo&&Array.isArray(p.dibujo.elementos)});
  if(!auto)return ya;
  var ids={};ya.forEach(function(p){ids[p.id]=1});
  return ya.concat(maqAutoHojas(M).filter(function(p){return!ids[p.id]}));
}
function maqEstado(M,planos){
  var st={v:1,seq:1,ppm:75,nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[],extras:[],ticks:{},par:unInherit({m:6,mar:10}),listNotes:""};
  var sen=M.senales||{},maq={id:esqS((M.maquina||{}).id,60),nombre:esqS((M.maquina||{}).nombre,80),sen:{},pl:{}},usadas={};
  var pp=(planos[0]&&planos[0].dibujo&&planos[0].dibujo.papel)||"renglones";
  if(pp==="cuadros")st.par.pp="c";else if(pp==="blanco")st.par.pp="b";
  var hojas=planos.map(function(p,i){
    var d=p.dibujo||{},hid="h"+(st.seq++),els=[];
    (d.elementos||[]).forEach(function(e){
      if(!e||typeof e!=="object")return;
      var c=JSON.parse(JSON.stringify(e));delete c.id;els.push(c);
      [c.senal].concat((c.canales||[]).map(function(q){return q&&q.senal})).forEach(function(k){if(k)usadas[k]=1});
    });
    var c={nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[],esq:els,ppm:75};
    putSize(c,Math.round(d.ancho||1100),Math.round(d.alto||800));
    maq.pl[hid]={id:esqS(p.id,80)||("esquema-"+(i+1)),titulo:esqS(p.titulo,120)};
    if(Array.isArray(p.modulos))maq.pl[hid].modulos=p.modulos.slice(0,20);
    return{hj:{id:hid,n:(p.titulo||p.id||("Esquema "+(i+1))).slice(0,40)},c:c};
  });
  /* las señales que sugiere la casilla «Señal»: todas las de E/S si no son demasiadas, y siempre las que ya están dibujadas */
  var io=Object.keys(sen).filter(function(k){var s=sen[k];return s&&["DI","DO","AI","AO"].indexOf(s.tipo)>=0});
  (io.length<=3000?io:[]).concat(Object.keys(usadas)).forEach(function(k){var s=sen[k]||{};maq.sen[k]=[esqS(s.tipo,12),esqS(s.nombre,80)]});
  if(M.simbolos&&typeof M.simbolos==="object")maq.sim=M.simbolos;
  st.maq=maq;
  /* la primera hoja queda activa (su contenido va en st); las demás en st.hojas */
  var h0=hojas[0];
  HKEYS.forEach(function(k){if(h0.c[k]!==undefined)st[k]=h0.c[k]});
  putSize(st,h0.c.pw,h0.c.ph);
  /* siempre con hojas (aunque sea una): así cada hoja guarda su id y se sabe a qué plano del visor vuelve */
  st.hojas=hojas.map(function(x,i){if(i===0)return x.hj;var o=x.hj;HKEYS.forEach(function(k){if(x.c[k]!==undefined)o[k]=x.c[k]});o.ppm=75;putSize(o,x.c.pw,x.c.ph);return o});
  st.cur=0;
  return ensureShape(st);
}
/* ¿este texto es el JSON de una máquina? (para que «Guardar y abrir» lo mande para acá). Solo mira el comienzo: puede pesar varios MB */
function maqEsTexto(t){return/"formato"\s*:\s*"visor-maquinas"/.test(String(t||"").slice(0,4000))}
/* En el teléfono no se filtra por tipo: un .json que llegó por WhatsApp o correo viene sin tipo y saldría en gris. Lo que no sirva se rechaza al leerlo */
function maqAccept(s){return window.matchMedia&&matchMedia("(pointer:coarse)").matches?"":s}
/* la burbuja de avisos queda detrás de una ventana abierta: ahí el aviso va escrito arriba, bajo el título */
function maqAviso(t,mal){
  var d=$("dlg"),h3=!d.hidden&&d.querySelector("h3"),m=$("maqMsg");
  if(!h3){toast(t);return}
  if(!m){m=h("p",{id:"maqMsg",role:"status"});h3.parentNode.insertBefore(m,h3.nextSibling)}
  m.textContent=t;m.className="msg"+(mal?" bad":"");
  h3.scrollIntoView({block:"start"});
}
/* «Cargar archivo»: el JSON de una máquina, o un plano ya guardado con esta app (el de un portón, por ejemplo): los dos son .json y no hay por qué distinguirlos */
function maqCargarTexto(t){
  if(!maqEsTexto(t)&&/"walls"\s*:/.test(t)){
    var st=parsePlanText(t);
    if(st){$("dlg").hidden=true;replacePlan(st,"Plano abierto","todo");return}
  }
  maqLeerTexto(t,maqElegir);
}
/* lee el texto de una máquina y sigue con fn(M). Avisa y espera un momento para que el aviso se vea: una máquina grande tarda en el teléfono */
function maqLeerTexto(t,fn){
  maqAviso("Leyendo la máquina…");
  setTimeout(function(){
    var r=maqParse(t);if(r.err){maqAviso(r.err,true);return}
    try{fn(r.M)}catch(err){if(window.console)console.warn(err);maqAviso("El archivo de esa máquina tiene datos que no se pudieron leer.",true)}
  },60);
}
var maqFileInput=null;
function maqPickFile(fn,conTexto){
  if(!maqFileInput){
    maqFileInput=h("input",{type:"file",accept:maqAccept(".json,application/json"),"aria-label":"JSON de la máquina"});
    maqFileInput.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(maqFileInput);
  }
  maqFileInput.value="";
  maqFileInput.onchange=function(){
    var f=maqFileInput.files&&maqFileInput.files[0];if(!f)return;
    if(f.size>80e6){maqAviso("Ese archivo es demasiado grande.",true);return}
    var rd=new FileReader();
    rd.onload=function(){if(conTexto)fn(String(rd.result));else maqLeerTexto(String(rd.result),fn)};
    rd.onerror=function(){maqAviso("No se pudo leer el archivo.",true)};
    rd.readAsText(f);
  };
  maqFileInput.click();
}
/* la ventana para elegir qué hojas abrir */
function maqElegir(M){
  var d=$("dlg");
  var ya=maqCandidatas(M,false),todas=maqCandidatas(M,true),lista=ya.length?ya:todas,marc={};
  var nom=(M.maquina&&M.maquina.nombre)||(M.maquina&&M.maquina.id)||"Máquina";
  d.textContent="";          // hasta aquí: si los datos vienen mal, la ventana de antes sigue ahí para decirlo
  var ul=h("div",{class:"maql"}),msg=h("p",{class:"msg"}),filtro=h("input",{type:"search",class:"wide",placeholder:"Buscar módulo u hoja","aria-label":"Buscar hoja"});
  var cAuto=h("input",{type:"checkbox"});cAuto.checked=!ya.length;
  lista.slice(0,ya.length?ESQ_HOJAS_MAX:12).forEach(function(p){marc[p.id]=1});
  /* sin programa en los datos, el plano son las hojas que ya trae dibujadas: ese botón va primero */
  var prog=Object.keys(M.logica||{}).length>0||!ya.length,
      bots=[mkBtn("Plano completo",prog?"on":"",function(){maqLeerCompleto(M)},"Todas las hojas en orden: partes, entradas y salidas, gabinetes, programa, fallas y materiales")];
  if(ya.length)bots[prog?"push":"unshift"](mkBtn(ya.length===1?"La hoja dibujada":"Las "+ya.length+" hojas dibujadas",prog?"":"on",function(){abrirHojas(ya)},"Solo los esquemas que ya trae la máquina"));
  function cuenta(){return Object.keys(marc).length}
  function pinta(){
    lista=cAuto.checked?todas:ya;
    ul.textContent="";
    var q=filtro.value.trim().toLowerCase(),n=0;
    lista.forEach(function(p){
      if(q&&String(p.titulo||p.id).toLowerCase().indexOf(q)<0)return;
      if(++n>400)return;
      var c=h("input",{type:"checkbox"});c.checked=!!marc[p.id];
      c.addEventListener("change",function(){if(c.checked)marc[p.id]=1;else delete marc[p.id];say()});
      ul.appendChild(h("label",{class:"maqi"},[c,h("span",{text:p.titulo||p.id})]));
    });
    if(n>400)ul.appendChild(h("p",{class:"fine",text:"Hay "+n+" hojas que coinciden; se muestran 400. Escribe en «Buscar» para encontrar la que quieres."}));
    if(!n)ul.appendChild(h("p",{class:"fine",text:lista.length?"Ninguna hoja coincide.":"Esta máquina no trae esquemas. Marca «Armar hojas solas desde los datos»."}));
    say();
  }
  function say(){var n=cuenta();msg.textContent=n?n+(n===1?" hoja marcada":" hojas marcadas")+(n>ESQ_HOJAS_MAX?": son muchas, se abren las primeras "+ESQ_HOJAS_MAX:""):"Marca las hojas que quieres abrir.";msg.className="msg"+(n>ESQ_HOJAS_MAX?" bad":"")}
  cAuto.addEventListener("change",pinta);filtro.addEventListener("input",pinta);
  function abrir(){
    var sel2=todas.filter(function(p){return marc[p.id]}).slice(0,ESQ_HOJAS_MAX);
    if(!sel2.length){say();return}
    abrirHojas(sel2);
  }
  function abrirHojas(sel2){
    sel2=sel2.slice(0,ESQ_HOJAS_MAX);
    var st=maqEstado(M,sel2);
    if(!st){toast("No se pudo armar el plano de esa máquina.");return}
    d.hidden=true;mdPon(M);
    replacePlan(st,nom+": "+sel2.length+(sel2.length===1?" hoja de esquema":" hojas de esquema"),"todo");
  }
  /* sin programa ni fallas (un plano solo dibujado) no hay qué diagnosticar */
  var diag=!Object.keys(M.logica||{}).length&&!(M.fallas||[]).length?null:h("div",{},[
    h("div",{class:"sec",text:"Diagnosticar"}),
    h("div",{class:"acts l"},[mkBtn("Diagnóstico","on",function(){mdAbrirM(M)},"Señales, programa y fallas de "+nom)]),
    h("p",{class:"fine",text:"Busca una señal, mira qué la enciende y revisa las fallas. No cambia el plano abierto."})
  ]);
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Abrir "+nom}),
    diag,
    diag&&h("div",{class:"sec",text:"Abrir sus hojas"}),
    h("p",{class:"fine",text:(ya.length?"Trae "+ya.length+(ya.length===1?" esquema dibujado. ":" esquemas dibujados. "):"No trae esquemas dibujados. ")+"Se abre en lugar del plano de ahora; el de ahora queda en «Versiones guardadas» y se puede deshacer."}),
    h("div",{class:"acts l"},bots),
    h("p",{class:"fine",text:"«Plano completo» arma todas las hojas en orden: partes, entradas y salidas, gabinetes, programa, fallas y materiales (hasta "+MP_HOJAS_MAX+")."}),
    h("div",{class:"sec",text:"O solo algunas hojas"}),
    h("label",{class:"maqi"},[cAuto,h("span",{text:"Armar hojas solas desde los datos (una por módulo de E/S)"})]),
    filtro,ul,msg,
    h("div",{class:"acts"},[mkBtn("Abrir","",abrir),mkBtn("Todas","",function(){lista.forEach(function(p){marc[p.id]=1});pinta()}),mkBtn("Ninguna","",function(){marc={};pinta()}),mkBtn("Cancelar","",function(){d.hidden=true})])
  ]));
  d.hidden=false;pinta();
}

/* ---------- guardar para el visor ---------- */
function maqPlanos(){
  var pl=(S.maq&&S.maq.pl)||{},pp=S.par.pp==="c"?"cuadros":(S.par.pp==="b"?"blanco":"renglones"),out=[];
  hojaViews().forEach(function(v,i){
    if(!v.esq||!v.esq.length)return;
    var ks=Object.keys(pl),hid=v.id||"h0",m=pl[hid]||(!v.id&&ks.length===1?pl[ks[0]]:{});
    var els=indAlVisor(v);
    var p={id:m.id||("esquema-"+hid),titulo:v.n||m.titulo||("Esquema "+(i+1)),tipo:"esquema"};
    if(m.modulos&&m.modulos.length)p.modulos=m.modulos.slice();
    p.dibujo={ancho:v.pw,alto:v.ph,estilo:"mano",papel:pp,elementos:els};
    out.push(p);
  });
  return out;
}
function maqMezclar(M,planos){
  M.planos=Array.isArray(M.planos)?M.planos:[];
  indSimbolos(M,planos);
  planos.forEach(function(p){
    var i=-1;M.planos.forEach(function(q,j){if(q&&q.id===p.id)i=j});
    if(i>=0)M.planos[i]=p;else M.planos.push(p);
    (p.modulos||[]).forEach(function(mid){
      var m=(M.modulos||[]).filter(function(x){return x&&x.id===mid})[0];
      if(m){m.planos=Array.isArray(m.planos)?m.planos:[];if(m.planos.indexOf(p.id)<0)m.planos.push(p.id)}
    });
  });
  return M;
}
function maqSoloHojas(planos){
  var m=S.maq||{},sen={};
  Object.keys(m.sen||{}).forEach(function(k){var v=m.sen[k];sen[k]={tipo:v[0]||"interna",nombre:v[1]||""}});
  return indSimbolos({formato:"visor-maquinas",version:1,maquina:{id:m.id||"maquina",nombre:m.nombre||"Máquina"},modulos:[],senales:sen,logica:[],planos:planos,fallas:[]},planos);
}
function maqGuardar(conOriginal){
  var planos=maqPlanos();
  if(!planos.length){toast("Este plano no tiene hojas de esquema para guardar.");return}
  function bajar(M){
    var txt=JSON.stringify(M,null,1),nm=fileSafe((M.maquina&&M.maquina.id)||"maquina")+".json";
    saveFile(nm,new Blob([txt],{type:"application/json"}),function(t,bad){toast(t)},"Guardado "+nm+": ábrelo en el visor de máquinas ("+planos.length+(planos.length===1?" hoja)":" hojas)"));
  }
  if(!conOriginal){bajar(maqSoloHojas(planos));return}
  maqPickFile(function(M){
    var id=(M.maquina&&M.maquina.id)||"";
    if(S.maq&&S.maq.id&&id&&id!==S.maq.id){toast("Ese JSON es de «"+id+"», pero las hojas son de «"+S.maq.id+"». Elige el de la misma máquina.");return}
    bajar(maqMezclar(M,planos));
  });
}

/* ---------- la ventana «Máquinas y gabinetes» ---------- */
function openMaquinas(){
  var d=$("dlg");d.textContent="";
  var m=S.maq,n=0;hojaViews().forEach(function(v){if(v.esq&&v.esq.length)n++});
  var put=h("div",{class:"acts l"});
  put.appendChild(mkBtn("Todos los símbolos…","on",function(){d.hidden=true;indOpen()},"Buscar y poner símbolos industriales"));
  Object.keys(ESQ_SIM).forEach(function(k){if(!ESQ_SIM[k].nuevo)put.appendChild(mkBtn(ESQ_SIM[k].n,"",function(){esqAdd(k)}))});
  [["rect","Recuadro"],["modulo","Módulo de E/S"],["texto","Texto"],["cable","Cable"]].forEach(function(q){put.insertBefore(mkBtn(q[1],"on",function(){esqAdd(q[0])}),put.firstChild)});
  /* la versión pública se arma sin máquinas de ejemplo: ahí la sección no sale */
  var ejemplos=typeof MAQ_EJEMPLOS==="undefined"?null:h("div",{},[
    h("div",{class:"sec",text:"Máquinas de ejemplo"}),
    h("div",{class:"acts l"},MAQ_EJEMPLOS.map(function(q){return mkBtn(q.n,"",function(){maqEjemplo(q.id)},"Abrir el plano completo de "+q.n)})
      .concat([mkBtn("Bines (fábrica)","",function(){d.hidden=true;replacePlan(planoEjemplo(),"Plano de ejemplo restaurado")},"El plano con el que empieza la app")])),
    h("p",{class:"fine",text:"Se abre en lugar del plano de ahora; el de ahora queda en «Versiones guardadas» y se puede deshacer."})
  ]);
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Máquinas y gabinetes"}),
    h("p",{class:"fine",text:m?"Máquina: "+(m.nombre||m.id)+" · "+n+(n===1?" hoja con esquema":" hojas con esquema"):"Dibuja esquemas eléctricos de máquinas y gabinetes, o abre el JSON de una máquina del visor para ver y corregir sus hojas."}),
    h("div",{class:"sec",text:"Cargar una máquina"}),
    h("div",{class:"acts l"},[mkBtn("Cargar archivo .json…","on",function(){maqPickFile(maqCargarTexto,true)},"Elige el .json de una máquina en este aparato")]),
    h("p",{class:"fine",text:"El archivo se lee en este aparato; no se envía a ningún lado."}),
    h("div",{class:"sec",text:"Diagnóstico"}),
    h("div",{class:"acts l"},[mkBtn("Abrir el diagnóstico","",function(){openDiag()},"Señales, programa y fallas de la máquina")]),
    h("div",{class:"sec",text:"Lista de máquinas"}),
    maqlSeccion(),
    h("div",{class:"sec",text:"Guardar la máquina"}),
    h("div",{class:"acts l"},[
      mkBtn("Guardar para el visor…","",function(){maqGuardar(true)},"Elige el JSON original de la máquina: se le ponen estas hojas y se descarga"),
      mkBtn("Guardar solo las hojas","",function(){maqGuardar(false)},"Un JSON nuevo con solo estas hojas de esquema")
    ]),
    h("p",{class:"fine",text:"«Guardar para el visor» te pide el JSON original de la máquina, le pone estas hojas (reemplaza las que tengan el mismo nombre) y descarga el JSON listo para el visor."}),
    ejemplos,
    h("div",{class:"sec",text:"Poner en esta hoja"}),
    put,
    h("div",{class:"acts"},[mkBtn("Hoja de esquema nueva","",esqHojaNueva),mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  d.hidden=false;
}
