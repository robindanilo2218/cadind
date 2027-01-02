/* ================= GABINETE: circuitos preparados, gabinete que se arma solo y lista de materiales =================
   · Circuitos (GAB_CIRC): una parte de fuerza y otra de mando. Cada una busca lugar en la primera hoja de su clase que tenga columnas libres seguidas
     (fuerza: la que lleva L1 L2 L3; mando: la que lleva +24 V) o hace una hoja nueva. Los nombres salen del lugar, como al poner símbolo por símbolo.
   · Gabinete y materiales: hojas {t:"marco", v:"gab"|"lista"|"bornes", pg}. No guardan el dibujo: se calcula cada vez con los símbolos de todas las hojas, así el
     gabinete crece, se ordena y cambia la lista al agregar o quitar algo.
   · En cada símbolo: eq = equipo («Conveyor 1»), esp = dato («5 HP 460 V»), va = dónde va si no es lo normal (r placa, p puerta, c campo), an = ancho en mm.
   Las medidas de GAB_MM son las usuales de cada aparato (ancho × alto en mm); el ancho se puede cambiar en la tarjeta del símbolo. */
(function(){
  function x2(fn){return fn(-20).concat(fn(20))}
  var N={
    breaker2:{n:"Breaker o disyuntor, 2 polos",s:"Breaker 2P",l:"Q",w:24,pt:IND_PF,k:"termomagnetico flipon pastilla bifasico 240",f:x2(function(x){return indNA(x).concat(indCruz(x))}).concat([["d",-25,0,15,0]])},
    breaker4:{n:"Breaker o disyuntor, 4 polos",s:"Breaker 4P",l:"Q",w:34,pt:[[-30,-20],[-10,-20],[10,-20],[30,-20],[-30,20],[-10,20],[10,20],[30,20]],k:"termomagnetico flipon pastilla tetrapolar neutro",f:[-30,-10,10,30].reduce(function(a,x){return a.concat(indNA(x),indCruz(x))},[]).concat([["d",-35,0,25,0]])},
    contactor2:{n:"Contactor: contactos de fuerza, 2 polos",s:"Contactor 2P",hijo:"K",w:24,pt:IND_PF,k:"arrancador monofasico",f:x2(function(x){return indNA(x).concat(indLazo(x))}).concat([["d",-25,0,15,0]])},
    motor6:{n:"Motor trifásico de 6 puntas",s:"Motor 6 puntas",l:"M",w:24,pt:IND_P3,k:"estrella triangulo bomba ventilador",f:[["l",-20,-20,-12,-10],["l",0,-20,0,-15],["l",20,-20,12,-10],["l",-20,20,-12,10],["l",0,20,0,15],["l",20,20,12,10],["c",0,0,15],["t",0,1,"M",13],["t",0,10,"3~",8]]},
    hmi:{n:"HMI (pantalla de operación)",s:"HMI",l:"P",w:28,pt:[[0,-20],[0,20]],k:"pantalla tactil panel operador consola touch",f:[["l",0,-20,0,-12],["p",[[-24,-12],[24,-12],[24,12],[-24,12]],1],["l",0,12,0,20],["t",0,4,"HMI",12]]},
    pf525:{n:"Variador con bornes de mando (tipo PowerFlex 525)",s:"PowerFlex 525",l:"U",own:1,w:36,k:"drive vfd powerflex bornes cableado control",
      pt:[[-20,-80],[0,-80],[20,-80],[-20,80],[0,80],[20,80],[-130,-60],[-130,-35],[-130,-10],[-130,15],[-130,40],[-130,62]],
      f:[["p",[[-130,-70],[36,-70],[36,70],[-130,70]],1]].concat([-20,0,20].reduce(function(a,x,i){return a.concat([["l",x,-80,x,-70],["l",x,70,x,80],["t",x,-56,["R","S","T"][i],9],["t",x,64,["U","V","W"][i],9]])},[]),
        [["11","+24V",-60],["01","STOP",-35],["02","START",-10],["R1","RELAY",15],["R2","RELAY",40],["04","COM",62]].reduce(function(a,q){return a.concat([["c",-126,q[2],3],["t",-112,q[2]+3,q[0],9],["t",-82,q[2]+3,q[1],9]])},[]),
        [["t",-10,-8,"PF 525",14],["t",-10,10,"VFD",11]])},
    ent_var:{n:"Entrada de un equipo (variador o arrancador suave)",s:"Entrada equipo",hijo:"U",w:22,pt:[[0,-20],[0,20]],k:"di marcha run borne variador",f:[["l",0,-20,0,-10],["l",0,10,0,20]].concat(indCaja("RUN",20,10,12))}
  };
  Object.keys(N).forEach(function(k){
    N[k].nuevo=1;ESQ_SIM[k]=N[k];TOOLLAYER["i:"+k]="esq";HINTS["i:"+k]="Toca el cuadro donde va: "+N[k].n.toLowerCase();
  });
  var F=IND_GRUPOS[0][1];F.splice(F.indexOf("breaker3")+1,0,"breaker2","breaker4");F.splice(F.indexOf("contactor3")+1,0,"contactor2");F.splice(F.indexOf("motor3")+1,0,"motor6");IND_GRUPOS[1][1].push("hmi","ent_var");F.splice(F.indexOf("variador3")+1,0,"pf525");
})();

/* ---------- circuitos preparados ---------- */
/* s: [símbolo, columna, fila, clave, de quién es] · r: columnas que llegan a la línea de arriba (a) y a la de abajo (b) · l: cables que no van derecho, con la x medida desde la primera columna */
function gabSello(c,f,y1,y2,hasta){var x=c*100,z=(hasta==null?c-1:hasta)*100;return[[[x,IND_G.y+40+IND_G.ch*f-20],[x,y1],[z,y1]],[[x,IND_G.y+40+IND_G.ch*f+20],[x,y2],[z,y2]]]}
var GAB_ARR={w:3,s:[["contacto_na",0,1,"qa","Q"],["pulsador_nc",0,2,"S0"],["pulsador_na",0,3,"S1"],["bobina",0,6,"K"],["contacto_na",1,3,"k1","K"],["contacto_na",2,3,"k2","K"],["lampara",2,6,"P"]],a:[0,2],b:[0,2],l:gabSello(1,3,300,380)};
var GAB_RUN={w:3,s:[["pulsador_nc",0,2,"S0"],["pulsador_na",0,3,"S1"],["bobina",0,6,"K"],["contacto_na",1,3,"k1","K"],["contacto_na",2,3,"k2","K"],["ent_var",2,6,"e1","T"]],a:[0,2],b:[0,2],l:gabSello(1,3,300,380)};
var GAB_CIRC=[
  {id:"entrada",n:"Entrada principal",d:"Interruptor principal del gabinete",pre:"Entrada",ic:"seccionador3",k:"acometida alimentacion seccionador general",uno:1,
   F:{w:1,s:[["seccionador3",0,1,"Q"]],a:[0],t:[[0,216,"De la acometida"]]}},
  {id:"control",n:"Fuente de control 24 V",d:"Breaker, transformador y fuente de 24 VDC",pre:"Control 24 V",ic:"fuente",k:"alimentacion transformador fuente dc",uno:1,
   F:{w:1,s:[["breaker2",0,1,"Q"],["trafo",0,2,"T1"],["fuente",0,3,"T2"]],a:[0],l:[[[-20,360],[-20,390]],[[20,360],[20,390]]],t:[[-24,404,"+24V"],[24,404,"0V"]]}},
  {id:"paro",n:"Paro de emergencia con rearme",d:"Corta el mando de todos los motores",pre:"Seguridad",ic:"paro",k:"seguridad guarda puerta reset e-stop",uno:1,
   M:{seg:1,w:3,s:[["paro",0,1,"S0"],["final_nc",0,2,"B"],["pulsador_na",0,3,"S1"],["bobina",0,6,"K"],["contacto_na",1,3,"k1","K"],["contacto_nc",2,3,"k2","K"],["lampara",2,6,"P"]],a:[0,2],b:[0,2],l:gabSello(1,3,300,380)}},
  {id:"directo",n:"Arranque directo",d:"Conveyor, bomba, ventilador o banda con un solo giro",pre:"Conveyor",ic:"contactor3",k:"motor banda transportador ventilador bomba mezclador molino sinfin",mot:1,
   F:{w:1,s:[["guardamotor3",0,1,"Q"],["contactor3",0,2,"kf","K"],["motor3",0,4,"M"]],a:[0]},M:GAB_ARR},
  {id:"mono",n:"Motor monofásico",d:"Ventilador o bomba pequeña de dos líneas",pre:"Ventilador",ic:"motor1m",k:"extractor bomba casa 120 240",mot:1,
   F:{w:1,s:[["breaker2",0,1,"Q"],["contactor2",0,2,"kf","K"],["motor1m",0,4,"M"]],a:[0]},
   M:{w:3,s:GAB_ARR.s.filter(function(q){return q[3]!=="qa"}),a:[0,2],b:[0,2],l:GAB_ARR.l}},
  {id:"inversion",n:"Inversión de giro",d:"Adelante y atrás, o subir y bajar",pre:"Elevador",ic:"motor3",k:"reversa porton conveyor subir bajar doble sentido",mot:1,
   F:{w:2,s:[["guardamotor3",0,1,"Q"],["contactor3",0,2,"kf","K"],["contactor3",1,2,"kg","K2"],["motor3",0,4,"M"]],a:[0],
      l:[[[-20,210],[80,210],[80,240]],[[0,220],[100,220],[100,240]],[[20,230],[120,230],[120,240]],[[80,280],[80,310],[20,310]],[[100,280],[100,300],[0,300]],[[120,280],[120,290],[-20,290]]]},
   M:{w:4,s:[["contacto_na",0,1,"qa","Q"],["pulsador_nc",0,2,"S0"],["pulsador_na",0,3,"S1"],["contacto_nc",0,4,"c2","K2"],["bobina",0,6,"K"],["contacto_na",1,3,"k1","K"],["pulsador_na",2,3,"S2"],["contacto_nc",2,4,"c1","K"],["bobina",2,6,"K2"],["contacto_na",3,3,"k2","K2"]],
      a:[0],b:[0,2],l:gabSello(1,3,300,380).concat(gabSello(3,3,300,380),[[[200,320],[200,300],[100,300]]])}},
  {id:"estrella",n:"Estrella-triángulo",d:"Motor grande de 6 puntas: mezcladora, molino, compresor",pre:"Mezcladora",ic:"motor6",k:"mezclador compresor molino arranque reducido",mot:1,
   F:{w:3,s:[["guardamotor3",0,1,"Q"],["contactor3",0,2,"kf","K"],["contactor3",1,2,"kd","K3"],["contactor3",2,2,"ks","K2"],["motor6",0,4,"M"]],a:[0],
      /* las puntas de abajo del motor son W2 U2 V2; la de estrella va al lado de las otras dos, con su puente arriba */
      l:[[[-20,210],[80,210],[80,240]],[[0,220],[100,220],[100,240]],[[20,230],[120,230],[120,240]],
        [[-20,440],[-20,490],[180,490],[180,280]],[[0,440],[0,480],[200,480],[200,280]],[[20,440],[20,470],[220,470],[220,280]],
        [[80,280],[80,490]],[[100,280],[100,480]],[[120,280],[120,470]],
        [[180,240],[180,225],[220,225],[220,240]],[[200,240],[200,225]]]},
   M:{w:5,s:[["contacto_na",0,1,"qa","Q"],["pulsador_nc",0,2,"S0"],["pulsador_na",0,3,"S1"],["bobina",0,6,"K"],["contacto_na",1,3,"k1","K"],["bobina_t",2,6,"KT"],["tempo_nc",3,4,"t1","KT"],["contacto_nc",3,5,"c3","K3"],["bobina",3,6,"K2"],["tempo_na",4,4,"t2","KT"],["contacto_nc",4,5,"c2","K2"],["bobina",4,6,"K3"]],
      a:[0],b:[0,2,3,4],l:gabSello(1,3,300,380).concat([[[200,560],[200,380],[100,380]],[[300,400],[300,380],[200,380]],[[400,400],[400,380],[300,380]]])}},
  {id:"variador",n:"Motor con variador",d:"Una hoja por variador, con sus bornes y cables: ventilador, mezclador, pegadora, conveyor",pre:"Ventilador",ic:"pf525",k:"drive vfd powerflex pegadora cajas velocidad frecuencia",mot:1,
   F:{w:9,drv:1,s:[["breaker3",4,1,"Q"],["pf525",4,3,"U"],["motor3",4,6,"M"],["pulsador_nc",0,4,"S0"],["pulsador_na",1,4,"S1"],["lampara",2,5,"P"]],a:[4],
      /* 11 = +24 V del variador: paro y marcha lo devuelven a 01 y 02; el relé R1-R2 enciende el piloto, que cierra en 04 */
      l:[[[270,280],[0,280],[0,400]],[[100,280],[100,400]],
        [[0,440],[0,470],[250,470],[250,305],[270,305]],[[100,440],[100,460],[220,460],[220,330],[270,330]],
        [[270,355],[230,355],[230,280]],[[270,380],[200,380],[200,480]],[[200,520],[200,540],[260,540],[260,402],[270,402]]]}},
  {id:"suave",n:"Motor con arrancador suave",d:"Arranque sin golpe: bomba o compresor",pre:"Bomba",ic:"suave3",k:"soft starter compresor",mot:1,
   F:{w:1,s:[["breaker3",0,1,"Q"],["suave3",0,3,"T"],["motor3",0,4,"M"]],a:[0]},M:GAB_RUN},
  {id:"nivel",n:"Bomba con flotador",d:"Arranca y para sola según el nivel del tanque",pre:"Bomba de agua",ic:"flotador",k:"cisterna tanque nivel agua pozo",mot:1,
   F:{w:1,s:[["guardamotor3",0,1,"Q"],["contactor3",0,2,"kf","K"],["motor3",0,4,"M"]],a:[0]},
   M:{w:2,s:[["contacto_na",0,1,"qa","Q"],["selector",0,2,"S"],["flotador",0,3,"B"],["bobina",0,6,"K"],["contacto_na",1,3,"k2","K"],["lampara",1,6,"P"]],a:[0,1],b:[0,1]}}
];
function gabCirc(id){return GAB_CIRC.filter(function(c){return c.id===id})[0]}
function gabRiel(esq,nom){return(esq||[]).some(function(e){return e.t==="linea"&&e.cable===nom&&Math.abs(e.p[0][1]-e.p[1][1])<.6&&Math.abs(e.p[0][0]-e.p[1][0])>=870})}
/* hoja nueva sin guardar el cambio todavía: queda abierta */
function gabHoja(nombre,v,pg,am){
  var vir=slotVirgen(S);      // un plano en blanco sin tocar: su hoja se aprovecha
  makeMulti();
  if(!vir){
    /* como addHoja, pero sin guardar el cambio: un solo «Deshacer» quita todo lo que se puso */
    var c=blankContent(),hj={id:newId("h"),n:nombre};
    HKEYS.forEach(function(k){hj[k]=c[k]});hj.ppm=S.ppm;putSize(hj,1100,800);
    S.hojas.push(hj);swapTo(S,S.hojas.length-1);
  }
  S.txts=[];putSize(S,1100,800);
  var m={t:"marco",id:newId("q")};if(v)m.v=v;if(pg>1)m.pg=pg;if(am)m.am=am;
  S.esq=[m];syncSheet();S.hojas[S.cur].n=nombre;
}
function gabNombreHoja(base){var n=1,u={};(S.hojas||[]).forEach(function(q){u[q.n]=1});while(u[base+" "+n])n++;return base+" "+n}
/* lugar para w columnas seguidas en una hoja de fuerza o de mando: {i, c} */
/* ---- el paro de emergencia ----
   Su circuito va en una hoja propia con +24 V. Las demás hojas de mando se alimentan de +24S: la misma línea después de un contacto del relé de seguridad, en la
   columna 0. Así, al tocar el paro se cae todo lo de esas hojas. */
function gabRele(am){var q=indTodos().filter(function(q){return q.e.seg&&q.e.s==="bobina"&&q.am===(am||"")})[0];return q?q.e.id:""}
/* el borne que sigue en un contacto auxiliar: el primer dígito es el lugar del contacto en el aparato (13-14, 21-22, 33-34…) */
function gabBorne(de,s){
  var u={},i=1;indTodos().forEach(function(q){if(q.e.de===de&&/^contacto_n/.test(q.e.s)&&q.e.bornes)u[String(q.e.bornes[0]).slice(0,-1)]=1});
  while(u[i])i++;
  return s==="contacto_nc"?[i+"1",i+"2"]:[i+"3",i+"4"];
}
function gabPaso24(esq,de){
  var X=IND_G.x+indOx(),r=esq.filter(function(e){return e.t==="linea"&&e.cable==="+24V"})[0],der=IND_G.x+IND_G.cw*IND_G.nc-10;
  r.p=[[IND_G.x+10,100],[X,100]];
  esq.push({t:"linea",id:newId("q"),p:[[165,100],[der,100]],cable:"+24S",grosor:2.4});
  [[[X,100],[X,160]],[[X,200],[X,215],[165,215],[165,100]]].forEach(function(p){esq.push({t:"linea",id:newId("q"),p:p,col:"az"})});
  esq.push({t:"simbolo",id:newId("q"),s:"contacto_na",x:X,y:180,bornes:gabBorne(de,"contacto_na"),de:de,eq:"Seguridad"});
}
/* el paro llegó después que los motores: las hojas de mando que ya había se corren una columna y pasan por él. Devuelve las que no tienen lugar */
function gabProtege(de,am){
  var no=[];
  hojaViews().forEach(function(v){
    var m=indMarco(v.esq);if(m&&m.drv&&(m.am||"")===(am||"")&&!v.esq.some(function(e){return e.t==="simbolo"&&e.de===de}))gabVarSeg(v.esq,de);
    if(!m||m.v||(m.am||"")!==(am||"")||!gabRiel(v.esq,"+24V")||v.esq.some(function(e){return e.seg}))return;
    var mv=v.esq.filter(function(e){return e!==m&&!(e.t==="linea"&&e.grosor)}),lim=IND_G.x+IND_G.cw*(IND_G.nc-1);
    if(mv.some(function(e){return e.p?e.p.some(function(z){return z[0]>=lim}):e.x>=lim})){no.push(v.n);return}
    mv.forEach(function(e){if(e.p)e.p.forEach(function(z){z[0]+=IND_G.cw});else e.x+=IND_G.cw;if(e.canales)e.canales.forEach(function(c){c.x+=IND_G.cw})});
    gabPaso24(v.esq,de);
  });
  return no;
}
function gabLugar(w,fza,seg,am){
  var out=null,rele=fza||seg?"":gabRele(am),linea=fza?"L1":(rele?"+24S":"+24V");
  if(!seg)hojaViews().forEach(function(v){
    if(out||!indMarco(v.esq)||indMarco(v.esq).v||indMarco(v.esq).drv||(indMarco(v.esq).am||"")!==(am||"")||!gabRiel(v.esq,linea))return;
    var oc={},c,k,x0=IND_G.x;
    v.esq.forEach(function(e){if(e.t==="simbolo"||e.t==="modulo")oc[indCelda(e.x,e.y).c]=1;else if(e.t==="linea"&&Math.abs(e.p[0][0]-e.p[e.p.length-1][0])<870){
      var xs=e.p.map(function(q){return q[0]}),a=indCelda(Math.min.apply(null,xs),0).c,b=indCelda(Math.max.apply(null,xs),0).c;for(;a<=b;a++)oc[a]=1}});       // un cable que cruza también ocupa sus columnas
    for(c=0;c+w<=IND_G.nc-1&&!out;c++){for(k=0;k<w&&!oc[c+k];k++);if(k===w)out={i:v.i,c:c}}
  });
  if(out){if(S.hojas&&out.i!==S.cur){swapTo(S,out.i);syncSheet()}return out.c}
  gabHoja(gabNombreHoja((am?am+" · ":"")+(fza?"Fuerza":(seg?"Seguridad":"Mando"))),"",1,am);
  var G=IND_G,a=G.x+10,b=G.x+G.cw*G.nc-10;
  (fza?[["L1",86],["L2",100],["L3",114]]:[["+24V",100],["0V",660]]).forEach(function(q){S.esq.push({t:"linea",id:newId("q"),p:[[a,q[1]],[b,q[1]]],cable:q[0],grosor:2.4})});
  if(rele){gabPaso24(S.esq,rele);return 1}
  return 0;
}
/* el variador va solo en su hoja: arriba las tres fases */
function gabHojaDrv(o){
  gabHoja(gabNombreHoja((o.am?o.am+" · ":"")+"Variador"),"",1,o.am);
  indMarco().drv=1;
  var G=IND_G,a=G.x+10,b=G.x+G.cw*G.nc-10;
  [["L1",86],["L2",100],["L3",114]].forEach(function(q){S.esq.push({t:"linea",id:newId("q"),p:[[a,q[1]],[b,q[1]]],cable:q[0],grosor:2.4})});
  return 0;
}
/* el paro de emergencia en el variador: un contacto del relé de seguridad antes del botón de paro */
function gabVarSeg(esq,de){
  var X=IND_G.x+indOx(),L=esq.filter(function(e){var z=e.p&&e.p[e.p.length-1];return e.t==="linea"&&z&&Math.abs(z[0]-X)<1&&Math.abs(z[1]-400)<1&&e.p.length===3})[0];
  if(!L||!de)return false;
  L.p[2]=[X,320];
  esq.push({t:"linea",id:newId("q"),p:[[X,360],[X,400]],col:"az"});
  esq.push({t:"simbolo",id:newId("q"),s:"contacto_na",x:X,y:340,bornes:gabBorne(de,"contacto_na"),de:de,eq:"Seguridad"});
  return true;
}
function gabParte(P,fza,o,ids){
  var c0=P.drv?gabHojaDrv(o):gabLugar(P.w,fza,P.seg,o.am),X=IND_G.x+indOx()+IND_G.cw*c0,nuevos=[],col=fza?"ne":"az";
  var ctl=P.drv?"az":col;
  function cab(p){p=indLimpia(p);if(p.length>1)S.esq.push({t:"linea",id:newId("q"),p:p,col:col})}
  P.s.forEach(function(q){
    var d=ESQ_SIM[q[0]],e={t:"simbolo",id:newId("q"),s:q[0],x:X+IND_G.cw*q[1],y:IND_G.y+IND_G.ch*(q[2]+.5)};
    if(d.b)e.bornes=d.b.slice();
    if(q[4])e.de_=q[4];else if(d.l){e.au=1;ids[q[3]]=e.id}
    if(o.eq)e.eq=o.eq;
    if(P.seg&&q[0]==="bobina")e.seg=1;
    if(o.esp&&d.l==="M")e.esp=o.esp;
    S.esq.push(e);nuevos.push({e:e,c:q[1]});
  });
  /* en cada columna: de un símbolo al siguiente, y a las líneas de arriba y de abajo */
  for(var c=0;c<P.w;c++){
    var L=nuevos.filter(function(q){return q.c===c}).map(function(q){return q.e}).sort(function(a,b){return a.y-b.y});if(!L.length)continue;
    var lado=function(e,d){return indPts(e).filter(function(z){return z.d&&z.d[1]===d})};
    for(var i=0;i<L.length-1;i++)lado(L[i],1).forEach(function(z){
      lado(L[i+1],-1).forEach(function(w){if(Math.abs(w.x-z.x)<1)cab([[z.x,z.y],[w.x,w.y]])});
    });
    if((P.a||[]).indexOf(c)>=0)lado(L[0],-1).forEach(function(z){cab([[z.x,z.y],[z.x,fza?100+(z.x<L[0].x-1?-14:(z.x>L[0].x+1?14:0)):100]])});
    if((P.b||[]).indexOf(c)>=0)lado(L[L.length-1],1).forEach(function(z){cab([[z.x,z.y],[z.x,660]])});
  }
  (P.l||[]).forEach(function(p){var c0=col;col=ctl;cab(p.map(function(z){return[X+z[0],z[1]]}));col=c0});
  if(P.drv)gabVarSeg(S.esq,gabRele(o.am));
  (P.t||[]).forEach(function(q){S.esq.push({t:"texto",id:newId("q"),x:X+q[0],y:q[1],s:q[2],tam:11,ancla:"middle"})});
  return{h:S.hojas[S.cur].id,n:S.hojas[S.cur].n,L:nuevos};
}
/* pone el circuito sin guardar: {f, m} con la hoja de cada parte */
function gabMete(id,o){
  var C=gabCirc(id),ids={},r={};if(!C)return null;
  if(C.F)r.f=gabParte(C.F,true,o,ids);
  if(C.M)r.m=gabParte(C.M,false,o,ids);
  if(r.f&&S.hojas[S.cur].id!==r.f.h)S.hojas.some(function(q,i){if(q.id!==r.f.h)return false;swapTo(S,i);syncSheet();return true});
  [r.m,r.f].forEach(function(p){if(p)p.L.forEach(function(q){if(q.e.de_){var c=/^contacto_n/.test(q.e.s);if(c)q.e.bornes=gabBorne(ids[q.e.de_],q.e.s);q.e.de=ids[q.e.de_];delete q.e.de_}})});
  if(C.M&&C.M.seg)r.no=gabProtege(ids.K,o.am);
  return r;
}
function gabPon(id,o){
  var C=gabCirc(id);if(!C)return null;
  if(C.M&&C.M.seg&&gabRele(o.am)){toast(o.am?"Ese ambiente ya tiene su paro de emergencia":"El plano ya tiene su paro de emergencia");return null}
  if(C.uno&&indTodos().some(function(q){return q.e.eq===o.eq&&q.am===(o.am||"")})){toast("«"+o.eq+"» ya está en el plano. Ponle otro nombre.");return null}
  setTool("select");dropSel();
  var r=gabMete(id,o),yo=S.hojas?S.hojas[S.cur].id:"";
  if(gabFaltan("port",o.am))S.hojas.some(function(q,i){if(q.id!==yo)return false;swapTo(S,i);syncSheet();return true});
  commit();resetObjHist();$("dlg").hidden=true;showTab("plan");fitBox({x0:0,y0:0,x1:PW,y1:PH},10);
  toast((o.eq||C.n)+" puesto: "+[r.f&&"«"+r.f.n+"»",r.m&&"«"+r.m.n+"»"].filter(Boolean).join(" y ")+(r.no&&r.no.length?". Sin lugar para pasar por el paro: «"+r.no.join("», «")+"»":""),"Deshacer",undo);
  return{f:r.f&&r.f.n,m:r.m&&r.m.n};
}
/* el nombre que se ofrece: Conveyor 1, Conveyor 2… */
function gabOfrece(C){
  if(C.uno)return C.pre;
  var u={},n=1;indTodos().forEach(function(q){if(q.e.eq)u[q.e.eq.toLowerCase()]=1});
  while(u[(C.pre+" "+n).toLowerCase()])n++;
  return C.pre+" "+n;
}
function gabPide(C){
  var d=$("dlg");d.textContent="";
  var nom=h("input",{type:"text",class:"wide","aria-label":"Nombre del equipo",maxlength:"40"}),dat=h("input",{type:"text",class:"wide","aria-label":"Dato del motor",maxlength:"40",placeholder:"5 HP 460 V"});
  nom.value=gabOfrece(C);
  var amb=ambiCampo(ambiHoja());
  function pon(){var v=nom.value.trim();gabPon(C.id,{eq:v,esp:dat.value.trim(),am:amb.value.trim().slice(0,30)})}
  var fila=[h("label",{class:"f"},["Nombre",nom])];if(C.mot)fila.push(h("label",{class:"f"},["Motor",dat]));fila.push(h("label",{class:"f"},["Ambiente",amb]));
  [nom,dat,amb].forEach(function(i){i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();pon()}})});
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:C.n}),h("p",{class:"fine",text:C.d+". Los símbolos toman su nombre y sus referencias solos."}),
    h("div",{class:"acts l"},fila),
    h("div",{class:"acts"},[mkBtn("Cancelar","",function(){d.hidden=true}),mkBtn("Poner","on",pon,"Poner el circuito en el plano")])
  ]));
  d.hidden=false;if(mpKb())try{nom.focus();nom.select()}catch(_){}
}
function gabPick(root){
  var body=h("div",{class:"sdb"}),inp=h("input",{type:"text",class:"mpi",placeholder:"Buscar: conveyor, bomba, variador…","aria-label":"Buscar un circuito preparado",autocomplete:"off",spellcheck:"false"});
  function carta(ic,n,d,fn,k){
    var b=h("button",{type:"button",class:"sdcard","data-c":k,"aria-label":n});
    b.innerHTML=indIcono(ic);b.firstChild.setAttribute("class","sdth");b.appendChild(h("span",{class:"n",style:"white-space:normal",text:n}));b.appendChild(h("small",{text:d}));
    b.addEventListener("click",function(){sdExit();fn()});return b;
  }
  function pinta(){
    body.textContent="";
    var t=mpToks(inp.value),L=GAB_CIRC.filter(function(C){return!t.length||mpHas(mpNorm(C.n+" "+C.d+" "+C.pre+" "+C.k),t)}),g=h("div",{class:"sdgrid"});
    if(!L.length)body.appendChild(h("p",{class:"sdi",text:"No hay circuitos con «"+inp.value+"»."}));
    L.forEach(function(C){g.appendChild(carta(C.ic,C.n,C.d,function(){gabPide(C)},C.id))});body.appendChild(g);
    if(!t.length){
      body.appendChild(h("div",{class:"sec",text:"Ejemplo completo"}));
      var g2=h("div",{class:"sdgrid"});g2.appendChild(carta("motor3","Granja de ejemplo","Conveyors, elevador, mezcladora, ventiladores, pegadora de cajas y bomba, con su gabinete. Se abre como plano aparte.",gabGranja,"granja"));body.appendChild(g2);
    }
  }
  root.appendChild(sdHead("Circuitos preparados",{back:sdExit,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(h("div",{class:"mpq"},[h("div",{class:"mpf"},[inp])]));root.appendChild(body);
  inp.addEventListener("input",pinta);pinta();
}
function gabOpen(){SDG.stack=[];sdGo(gabPick)}

/* ---------- qué aparato es cada símbolo ---------- */
/* [ancho, alto en mm, dónde va (r placa, p puerta, c campo), grupo de la placa, puntas que llegan a borneras] */
var GAB_MM={
  seccionador3:[90,100,"r",0],breaker1:[18,85,"r",0],breaker2:[36,85,"r",0],breaker3:[54,85,"r",0],breaker4:[72,85,"r",0],guardamotor3:[45,90,"r",0],guardamotor:[45,90,"r",0],fusible:[18,80,"r",0],fusible3:[54,80,"r",0],
  bobina:[18,80,"r",1],bobina_t:[18,80,"r",1],termico3:[45,80,"r",1],variador3:[90,180,"r",2],pf525:[72,152,"r",2],variador:[90,180,"r",2],suave3:[55,160,"r",2],
  trafo:[100,90,"r",3],fuente:[50,125,"r",3],plc:[110,90,"r",3],borne:[6,50,"r",4],
  paro:[40,40,"p"],hmi:[220,160,"p"],pulsador_na:[30,30,"p"],pulsador_nc:[30,30,"p"],selector:[30,30,"p"],lampara:[30,30,"p"],
  motor3:[0,0,"c",0,3],motor1m:[0,0,"c",0,2],motor6:[0,0,"c",0,6],motor:[0,0,"c",0,3],sensor3:[0,0,"c",0,3],fotocelda:[0,0,"c",0,3],sensor:[0,0,"c",0,2],final_na:[0,0,"c",0,2],final_nc:[0,0,"c",0,2],
  presostato:[0,0,"c",0,2],flotador:[0,0,"c",0,2],termostato:[0,0,"c",0,2],valvula:[0,0,"c",0,2],freno:[0,0,"c",0,2],bocina:[0,0,"c",0,2]
};
var GAB_VA={r:"Placa",p:"Puerta",k:"Consola",c:"Campo"};
/* los aparatos de todo el plano: [{e, n nombre, q material, w, h, va, g, pu}] */
function gabCosas(am){
  var T=indTodos().filter(function(q){return!am||q.am===am}),fz={},out=[],plc=0,bor=0;
  T.forEach(function(q){if(q.e.de&&(q.e.s==="contactor3"||q.e.s==="contactor2"))fz[q.e.de]=q.e.s});
  T.forEach(function(q){
    var e=q.e,d=indDef(e),M=GAB_MM[e.s];
    if(e.s==="plc_e"||e.s==="plc_s"){plc++;return}
    if(e.s==="borne"){bor++;return}
    if(d.hijo||!M)return;
    var o={e:e,n:e.etiqueta||"?",q:d.n,w:M[0],h:M[1],va:e.va||M[2],g:M[3]||0,pu:M[4]||0};
    if(e.s==="bobina"){if(fz[e.id]){o.q=fz[e.id]==="contactor2"?"Contactor de 2 polos":"Contactor de 3 polos";o.w=45;o.h=85}else o.q="Relé de control con base"}
    else if(e.s==="bobina_t")o.q="Relé temporizador";
    else if(e.s==="paro")o.q="Botón de paro de emergencia";
    else if(e.s==="lampara")o.q="Lámpara piloto";
    if(!o.w){o.w=40;o.h=60}
    if(e.an)o.w=e.an;
    out.push(o);
  });
  for(var i=0;i<Math.ceil(plc/16);i++)out.push({n:"A"+(i+1),q:"PLC o módulo de 16 entradas y salidas",w:GAB_MM.plc[0],h:GAB_MM.plc[1],va:"r",g:3,pu:0});
  return{L:out,bor:bor,plc:plc};
}
/* ancho, alto y fondo de los gabinetes que se consiguen, en mm */
var GAB_TAM=[[300,400,200],[400,400,200],[400,500,200],[400,600,200],[500,500,250],[500,700,250],[600,600,250],[600,800,300],[800,800,300],[600,1000,300],[800,1000,300],[800,1200,300],[1000,1000,300],[1000,1200,300],[1200,1200,300],[800,1800,400],[800,2000,400],[1000,2000,400],[1200,2000,400],[1600,2000,400],[2000,2000,400],[2400,2000,400],[3200,2000,500],[4000,2000,500],[6000,2000,600],[9000,2000,600]];
var GAB_CAN=40,GAB_AIRE=30;
/* acomoda en rieles del ancho dado (deja un 20 % libre en cada uno) */
function gabFilas(L,util){
  var R=[],grupo=-1,f=null;
  L.forEach(function(o){
    var sep=o.g===2&&f&&f.g===2?25:0;                       // entre variadores queda aire
    if(!f||o.g!==grupo||f.w+sep+o.w>util*.8){f={L:[],w:0,h:0,g:o.g};R.push(f);grupo=o.g;sep=0}
    o.x=f.w+sep;f.L.push(o);f.w+=sep+o.w;f.h=Math.max(f.h,o.h);
  });
  return R;
}
/* el gabinete entero, calculado: {W,H,D,filas,puerta,campo,riel,canal,bornes} */
function gabArma(am){
  var C=gabCosas(am),ord=function(a,b){return a.g-b.g||b.h-a.h||(a.n<b.n?-1:1)},por=function(a,b){return String(a.n).localeCompare(String(b.n),"es",{numeric:true})};
  var R=C.L.filter(function(o){return o.va==="r"}).sort(function(a,b){return a.g-b.g||por(a,b)||ord(a,b)}),P=C.L.filter(function(o){return o.va==="p"}).sort(por),K=C.L.filter(function(o){return o.va==="c"}).sort(por);
  var fz=0,se=0,pe=0;
  K.forEach(function(o){if(indDef(o.e).l==="M"){fz+=o.pu;pe++}else se+=o.pu});
  var bn=fz+se+pe+C.bor+(R.length?4:0);
  var bl=[];if(fz+pe)bl.push({n:"X1",q:"Fuerza",b:fz+pe});if(se+C.bor||R.length)bl.push({n:"X2",q:"Mando",b:se+C.bor+4});
  var cab=null,T,i,filas,alto;
  if(!R.length&&!P.length&&!K.length)return{nada:1,puerta:[],campo:[],filas:[],L:[]};
  for(i=0;i<GAB_TAM.length;i++){
    T=GAB_TAM[i];var util=T[0]-50-2*GAB_CAN,B=[];
    bl.forEach(function(b){var m=b.b,j=0,cabe=Math.max(1,Math.floor(util*.8/6.2));while(m>0){var q=Math.min(m,cabe);B.push({n:b.n,q:b.q,w:q*6.2,h:50,g:4,b:q,d:j});j+=q;m-=q}});
    if(R.some(function(o){return o.w>util*.8}))continue;
    filas=gabFilas(R.concat(B),util);
    alto=50+GAB_CAN+filas.reduce(function(s,f){return s+f.h+2*GAB_AIRE+(f.g===2?40:0)+GAB_CAN},0);
    /* en la puerta: cada aparato ocupa 75 × 80 mm */
    var pc=Math.floor((T[0]-80)/75),pr=Math.ceil(P.length/Math.max(1,pc));
    if(alto<=T[1]&&pr*80+120<=T[1]&&(!cab||T[0]*T[1]<cab.W*cab.H))cab={W:T[0],H:T[1],D:T[2],filas:filas,alto:alto,util:util,pc:pc};
  }
  if(!cab)return{grande:1,puerta:P,campo:K,filas:[],L:C.L};
  if(cab.filas.some(function(f){return f.g===2})&&cab.D<250)cab.D=250;
  cab.puerta=P;cab.campo=K;cab.L=C.L;cab.bornes=bn;cab.pe=pe;cab.fz=fz;cab.se=se;
  cab.riel=cab.filas.filter(function(f){return f.g!==2}).length*cab.util/1000;
  cab.canal=(2*(cab.H-50)+(cab.filas.length+1)*cab.util)/1000;
  return cab;
}
/* ---------- el dibujo de las hojas calculadas ---------- */
function gabTrazos(m){
  var o=[];
  function B(x,y,w,hh,col,g){o.push({k:"p",pts:[[x,y],[x+w,y],[x+w,y+hh],[x,y+hh]],cerrado:1,col:col||INK,w:g||1.3})}
  function T(x,y,s,z,an,rot,mano){o.push({k:"t",x:x,y:y,s:lgC(String(s)),size:z,col:INK,an:an||"middle",rot:rot||0,mano:mano})}
  function L(a,b,c,d,w,dash){o.push({k:"p",pts:[[a,b],[c,d]],col:INK,w:w||1,dash:dash})}
  if(m.v==="port")gabPortTrazos(T,L,m);else if(m.v==="gab"&&m.pg>1)gabRotulos(T,L,B,o,m.pg-1,m.am);else if(m.v==="lista")gabTabla(T,L,m.pg||1,m.am);else if(m.v==="bornes")gabBornes(T,L,m.pg||1,m.am);else if(m.v==="mant")mantTabla(T,L,m);else if(m.v==="fallas")mantFallas(T,L,m);else if(m.v==="calor")calTabla(T,L,m);else gabDibujo(B,T,L,o,m.am);
  return o;
}
function gabCabe(s,w,hh,max){                                // letra que cabe en la caja, acostada o parada
  var z,r;
  for(r=0;r<2;r++){z=max;while(z>6&&textW(s,z)>(r?hh:w)-3)z-=.5;if(textW(s,z)<=(r?hh:w)-2&&z<=(r?w:hh))return{z:z,r:r?-90:0}}
  return{z:6,r:hh>w?-90:0};
}
function gabDibujo(B,T,L,o,am){
  var G=gabArma(am);
  if(G.nada){T(550,360,"Pon circuitos o símbolos en las otras hojas",24,"middle",0,1);T(550,392,"y el gabinete se arma aquí solo",24,"middle",0,1);return}
  if(G.grande){T(550,360,"Un aparato es más ancho que el gabinete más grande (9 m)",20);return}
  var pu=G.puerta.length>0,k=Math.min(545/G.H,880/((pu?2:1)*G.W)),W=G.W*k,H=G.H*k,x0=50+(1000-(pu?2*W+60:W))/2,y0=98,x1=x0+W+60,y,can=GAB_CAN*k;
  /* la puerta solo se dibuja si lleva botones, pilotos o pantalla */
  T(x0+W/2,y0-16,"Interior",16);B(x0,y0,W,H,INK,2.4);
  if(pu){T(x1+W/2,y0-16,"Puerta",16);B(x1,y0,W,H,INK,2.4)}
  /* cotas */
  L(x0,y0+H+14,x0+W,y0+H+14);L(x0,y0+H+9,x0,y0+H+19);L(x0+W,y0+H+9,x0+W,y0+H+19);T(x0+W/2,y0+H+28,G.W+" mm",13);
  L(x0-14,y0,x0-14,y0+H);L(x0-19,y0,x0-9,y0);L(x0-19,y0+H,x0-9,y0+H);T(x0-19,y0+H/2,G.H+" mm",13,"middle",-90);
  /* placa y canaletas */
  var px=x0+25*k,py=y0+25*k,pw=W-50*k,ph=H-50*k;B(px,py,pw,ph,INK,.8);
  B(px,py,can,ph,INK,.8);B(px+pw-can,py,can,ph,INK,.8);
  y=py;B(px+can,y,pw-2*can,can,INK,.8);y+=can;
  var libre=(G.H-G.alto)*k/Math.max(1,G.filas.length);
  G.filas.forEach(function(f){
    var hh=(f.h+2*GAB_AIRE+(f.g===2?40:0))*k+libre,cy=y+hh/2;
    if(f.g!==2){var rx=px+can+(10+f.w)*k;L(rx,cy-7.5*k,px+pw-can,cy-7.5*k,.8);L(rx,cy+7.5*k,px+pw-can,cy+7.5*k,.8)}
    f.L.forEach(function(a){
      var ax=px+can+(10+a.x)*k,aw=a.w*k,ah=a.h*k,t=a.b?a.n+" · "+a.b:a.n,z;
      o.push({k:"p",pts:[[ax,cy-ah/2],[ax+aw,cy-ah/2],[ax+aw,cy+ah/2],[ax,cy+ah/2]],cerrado:1,col:RED,w:1.3});
      if(a.b){for(var i=1;i<a.b;i++)L(ax+i*6.2*k,cy+ah*.25,ax+i*6.2*k,cy+ah/2,.5)}
      z=gabCabe(t,aw,ah,12);
      if(z.r)T(ax+aw/2+z.z*.35,cy,t,z.z,"middle",-90);else T(ax+aw/2,cy+z.z*.35,t,z.z);
    });
    y+=hh;B(px+can,y,pw-2*can,can,INK,.8);y+=can;
  });
  /* puerta: lámparas arriba, botones en medio y paros abajo */
  var orden={lampara:0,selector:1,pulsador_na:1,pulsador_nc:1,paro:2},Pu=G.puerta.slice().sort(function(a,b){return(orden[a.e.s]==null?1:orden[a.e.s])-(orden[b.e.s]==null?1:orden[b.e.s])||String(a.n).localeCompare(String(b.n),"es",{numeric:true})});
  var paso=(G.W-80)*k/G.pc,py2=y0+70*k,fa=0,c=0;
  Pu.forEach(function(a){
    if(c>=G.pc){c=0;fa++}
    var cx=x1+40*k+paso*(c+.5),cy=py2+fa*80*k,r=(a.e.s==="paro"?20:13)*k;c++;
    o.push({k:"c",x:cx,y:cy,r:r,col:RED,w:1.4});if(a.e.s==="paro")o.push({k:"c",x:cx,y:cy,r:r*.6,col:RED,w:1.2});
    if(a.e.s==="lampara"){var q=r*.7;o.push({k:"p",pts:[[cx-q,cy-q],[cx+q,cy+q]],col:RED,w:1});o.push({k:"p",pts:[[cx+q,cy-q],[cx-q,cy+q]],col:RED,w:1})}
    var z=clamp(24*k,6,12);while(z>6&&textW(a.n,z)>paso-2)z-=.5;
    T(cx,cy+r+z+1,a.n,z);
  });
  T(550,692,G.W+" × "+G.H+" × "+G.D+" mm (ancho, alto, fondo) · "+G.filas.length+(G.filas.length===1?" fila":" filas")+" · 20 % de riel libre",13);
}
/* ---------- los rótulos de la puerta y de las consolas ---------- */
/* lo que dice cada rótulo: el equipo y lo que hace el botón, piloto o pantalla */
var GAB_HACE={pulsador_na:"Marcha",pulsador_nc:"Paro",paro:"Paro emergencia",lampara:"En marcha",selector:"Selector",hmi:"HMI"};
function gabRotulo(e,F){                                     // F: los demás del mismo tablero
  var h=GAB_HACE[e.s]||indDef(e).s||"",M=(F||[]).map(function(a){return a.e}).filter(function(q){return e.eq&&q.eq===e.eq});
  var seg=M.some(function(q){return q.s==="paro"}),na=M.filter(function(q){return q.s==="pulsador_na"}).sort(function(a,b){return a.x-b.x});
  if(seg&&e.s==="pulsador_na")h="Rearme";else if(seg&&e.s==="lampara")h="Listo";
  else if(e.s==="pulsador_na"&&na.length===2)h=na[0]===e?"Adelante":"Reversa";      // inversión de giro
  return{eq:trP(e.eq||""),que:e.que&&e.que!=="-"?e.que:trP(h)};
}
/* los tableros con mando: la puerta y cada consola, con lo suyo ordenado por equipo */
function gabTableros(am){
  var M={},L=[];
  gabCosas(am).L.forEach(function(a){
    if(a.va!=="p"&&a.va!=="k")return;
    var k=a.va==="p"?"":(a.e.cons||"Consola 1");
    if(!M[k]){M[k]={n:k||"Puerta",L:[]};L.push(M[k])}
    M[k].L.push(a);
  });
  L.sort(function(a,b){return(a.n==="Puerta"?0:1)-(b.n==="Puerta"?0:1)||a.n.localeCompare(b.n,"es",{numeric:true})});
  L.forEach(function(t){t.L.sort(function(a,b){return String(a.e.eq||"").localeCompare(String(b.e.eq||""),"es",{numeric:true})||String(a.n).localeCompare(String(b.n),"es",{numeric:true})})});
  return L;
}
/* hojas de a 6 columnas por 4 renglones; cada tablero empieza su renglón */
function gabRotPag(am){
  var P=[[]],r=0;
  gabTableros(am).forEach(function(t){
    for(var i=0;i<t.L.length;i+=6){
      if(r===4){P.push([]);r=0}
      P[P.length-1].push({n:t.n,L:t.L.slice(i,i+6),todos:t.L,sigue:i>0});r++;
    }
  });
  return P[0].length?P:[];
}
function gabRotulos(T,L,B,o,pg,am){
  var P=gabRotPag(am)[pg-1];
  if(!P){T(550,360,"Aquí salen los rótulos de la puerta y de las consolas",22,"middle",0,1);return}
  P.forEach(function(f,r){
    var y=46+r*164;
    T(52,y+10,trP(f.n)+(f.sigue?" …":""),15,"start");L(50,y+16,1040,y+16,1.4);
    f.L.forEach(function(a,c){
      var x=52+c*165,cx=x+75,cy=y+56,e=a.e,q=gabRotulo(e,f.todos);
      if(e.s==="hmi")B(x+20,y+28,110,56,RED,1.6);
      else{o.push({k:"c",x:cx,y:cy,r:e.s==="paro"?30:22,col:RED,w:1.6});if(e.s==="paro")o.push({k:"c",x:cx,y:cy,r:18,col:RED,w:1.4});
        if(e.s==="lampara"){L(cx-15,cy-15,cx+15,cy+15,1);L(cx+15,cy-15,cx-15,cy+15,1)}}
      T(cx,y+102,a.n,13,"middle",0,1);
      B(x+4,y+108,142,42,INK,1.4);
      T(cx,y+124,mpCorta(q.eq,13,136,0),13);T(cx,y+142,mpCorta(q.que,13,136,0),13);
    });
  });
}

/* ---------- lista de materiales ---------- */
function gabMateriales(am){
  var G=gabArma(am),por={},out=[];if(G.nada)return out;
  G.L.forEach(function(a){
    var esp=a.e&&(a.e.esp||ampTexto(a.e,a.am))||"",k=a.q+"|"+esp+"|"+a.va;
    if(!por[k]){por[k]={c:0,q:a.q,esp:esp,va:GAB_VA[a.va],N:[],o:"rpkc".indexOf(a.va)*10+(a.g||0),u:"pza"};out.push(por[k])}
    por[k].c++;por[k].N.push(a.n+(a.va==="c"&&a.e&&a.e.eq?" ("+a.e.eq+")":""));
  });
  out.sort(function(a,b){return a.o-b.o});
  out.forEach(function(q){q.N.sort(function(a,b){return a.localeCompare(b,"es",{numeric:true})})});
  function mas(c,u,q,esp){if(c)out.push({c:c,u:u,q:q,esp:esp||"",va:"Placa",N:[]})}
  var aux=0,du={};indTodos().filter(function(q){return!am||q.am===am}).forEach(function(q){if(/^contacto_/.test(q.e.s)&&q.e.de&&!du[q.e.de]){var z=indTodos().filter(function(w){return w.e.id===q.e.de})[0];if(z&&z.e.s==="guardamotor3"){aux++;du[q.e.de]=1}}});
  mas(aux,"pza","Contacto auxiliar para guardamotor");
  if(!G.grande){
    out.unshift({c:1,u:"pza",q:"Gabinete con placa de montaje",esp:G.W+" × "+G.H+" × "+G.D+" mm",va:"",N:[]});
    mas(Math.ceil(G.riel*10)/10,"m","Riel DIN 35 mm");mas(Math.ceil(G.canal*10)/10,"m","Canaleta ranurada","40 × 60 mm");
    mas(G.bornes-G.pe,"pza","Borne de paso para riel");mas(G.pe,"pza","Borne de tierra para riel");
  }
  return out;
}
function gabRenglones(s,z,w){var o=[],l="";String(s).split(" ").forEach(function(p){var t=l?l+" "+p:p;if(l&&textW(t,z)>w){o.push(l);l=p}else l=t});if(l)o.push(l);return o.length?o:[""]}
/* reparte en páginas: [[{r, y}]] */
function gabPaginas(L,cuantos){var P=[[]],y=0;L.forEach(function(r){var a=cuantos(r);if(y+a>596){P.push([]);y=0}P[P.length-1].push({r:r,y:y});y+=a});return P}
function gabListaPag(am){return gabPaginas(gabMateriales(am),function(r){return 8+14*gabRenglones(r.N.join(", "),12,440).length})}
function gabTabla(T,L,pg,am){
  var P=gabListaPag(am),p=P[pg-1]||[];
  T(44,78,"Cant.",12,"start");T(110,78,"Material",12,"start");T(385,78,"Dato",12,"start");T(530,78,"Va en",12,"start");T(590,78,"Nombres en el diagrama",12,"start");L(40,86,1040,86,1.4);
  p.forEach(function(q){
    var y=86+q.y+17,N=gabRenglones(q.r.N.join(", "),12,440);
    T(44,y,q.r.c+(q.r.u==="m"?" m":""),13,"start");T(110,y,mpCorta(lgC(q.r.q),13,268),13,"start");T(385,y,mpCorta(q.r.esp,13,138),13,"start");T(530,y,q.r.va,13,"start");
    N.forEach(function(s,i){T(590,y+i*14,s,12,"start")});
    L(40,y+N.length*14-7,1040,y+N.length*14-7,.4);
  });
  if(!p.length)T(550,360,"Aquí sale la lista de materiales del plano",22,"middle",0,1);
  else if(pg<P.length&&!gabHojasV("lista",am)[pg])T(1040,694,"Sigue: toca Industrial › Docs",12,"end");
}
/* ---------- borneras: qué llega de campo a cada borne ---------- */
var GAB_PU={motor3:["U","V","W","PE"],motor1m:["L1","L2","PE"],motor6:["U1","V1","W1","W2","U2","V2","PE"],motor:["U","V","W","PE"],sensor3:["+","Señal","−"],fotocelda:["+","Señal","−"]};
function gabBorneLista(am){
  var G=gabArma(am),n={X1:0,X2:0},o=[];
  (G.campo||[]).forEach(function(a){
    var x=indDef(a.e).l==="M"?"X1":"X2",b=GAB_PU[a.e.s]||a.e.bornes||["1","2"];
    b.forEach(function(p){o.push({id:a.e.id,x:x,n:++n[x],a:a.n,p:p,eq:a.e.eq||"",q:indNombre(a.e.s,1)})});
  });
  o.sort(function(a,b){return a.x<b.x?-1:(a.x>b.x?1:a.n-b.n)});
  /* los bornes puestos a mano, al final */
  indTodos().forEach(function(q){if(q.e.s==="borne"&&(!am||q.am===am))o.push({x:q.e.etiqueta||"X",n:0,a:"—",p:"",eq:q.e.eq||"",q:"Borne",id:q.e.id})});
  return o;
}
/* ---- los bornes en el diagrama ----
   Cada punta de lo que va en campo pasa por su borne: se dibuja sobre el cable, con el mismo número de la hoja Borneras. Se calcula, no se guarda. */
var GAB_BM={k:null,m:{}};
function gabBorneMapa(am){
  var k=hist[hi];if(GAB_BM.k!==k||GAB_BM.s!==S){GAB_BM={k:k,s:S,m:{}}}
  if(!GAB_BM.m[am]){var m=GAB_BM.m[am]={};gabBorneLista(am).forEach(function(q){if(q.n)(m[q.id]=m[q.id]||[]).push(q)})}
  return GAB_BM.m[am];
}
function gabBorneDibuja(g,lista){
  var F=indMarco();if(!F||F.v||(S.par&&S.par.bo===0))return;
  var M=gabBorneMapa(F.am||""),C=indCables();
  lista.forEach(function(e){
    var L=e.t==="simbolo"&&M[e.id],de={};if(!L)return;
    indPts(e).forEach(function(p,i){
      var b=L[i],d=p.d||[0,0];if(!b||!C.some(function(c){return indSobre(c,p.x,p.y)}))return;
      var x=p.x+d[0]*9,y=p.y+d[1]*9,k=d.join();
      el(g,"circle",{cx:f1(x),cy:f1(y),r:3.4,fill:"#fff",stroke:INK,"stroke-width":1.3,"data-borne":b.x+":"+b.n});
      tx(g,x+5,y+3,b.n,{size:9,fill:INK,jit:0,anchor:"start"});
      if(!de[k]){de[k]=1;tx(g,x-6,y+3,b.x,{size:9,fill:INK,jit:0,anchor:"end"})}
    });
  });
}
function gabBornes(T,L,pg,am){
  var B=gabBorneLista(am),por=70,c,i;B=B.slice((pg-1)*por,pg*por);
  if(!B.length){T(550,360,"Aquí salen los bornes de lo que va en campo",22,"middle",0,1);return}
  for(c=0;c<Math.ceil(B.length/35);c++){
    var x=44+c*510;
    T(x,78,"Borne",12,"start");T(x+75,78,"Aparato",12,"start");T(x+160,78,"Punta",12,"start");T(x+225,78,"Tipo",12,"start");T(x+330,78,"Equipo",12,"start");L(x-4,86,x+485,86,1.4);
    for(i=0;i<35;i++){var q=B[c*35+i];if(!q)break;var y=102+i*17;T(x,y,q.n?q.x+":"+q.n:q.x,12,"start");T(x+75,y,q.a,12,"start");T(x+160,y,q.p,12,"start");T(x+225,y,mpCorta(lgIng()?(LG_C[q.q]||trP(q.q)):q.q,12,100),12,"start");T(x+330,y,mpCorta(q.eq,12,150),12,"start");L(x-4,y+4,x+485,y+4,.4)}
  }
}
function gabHojasV(v,am){return hojaViews().filter(function(q){var m=indMarco(q.esq);return m&&m.v===v&&(m.am||"")===(am||"")})}
function gabCuantas(v,am){return v==="gab"?1+gabRotPag(am).length:v==="lista"?gabListaPag(am).length:(v==="mant"?mantPag(am).length:(v==="fallas"?mantFPag(am).length:(v==="bornes"?Math.max(1,Math.ceil(gabBorneLista(am).length/70)):1)))}
function gabNom(v,am){return(am?am+" · ":"")+GAB_DOCS.filter(function(q){return q[0]===v})[0][1]}
/* hace las hojas calculadas que falten, sin guardar: ¿hizo alguna? */
function gabFaltan(v,am){var n=gabHojasV(v,am).length,k=gabCuantas(v,am),i;for(i=n;i<k;i++)gabHoja(gabNom(v,am)+(i?" "+(i+1):""),v,i+1,am);if(v==="port"&&k>n)gabPortMueve(am);return k>n}
function gabTodos(am){var c=S.hojas?S.hojas[S.cur].id:"",a=false;GAB_DOCS.forEach(function(q){a=gabFaltan(q[0],am)||a});if(a){if(c)S.hojas.some(function(q,i){if(q.id!==c)return false;swapTo(S,i);syncSheet();return true});commit();resetObjHist()}return a}
/* abre la hoja calculada; si no está, la hace. La lista y las borneras hacen las páginas que falten */
function gabVer(v,am){
  if(am==null)am=ambiHoja();
  var H=gabHojasV(v,am),N=gabNom(v,am);
  showTab("plan");setTool("select");
  if(gabFaltan(v,am)){
    var a=gabHojasV(v,am)[H.length];if(a&&a.i!==S.cur){swapTo(S,a.i);syncSheet()}
    commit();resetObjHist();fitBox({x0:0,y0:0,x1:PW,y1:PH},10);
    toast(N+(v==="gab"?": crece y se ordena solo con lo que pongas en los diagramas":": se actualiza sola con los diagramas"));
  }else if(H[0]&&!H[0].act)goHoja(H[0].i);
}

/* ---------- números de cable: hoja.consecutivo, el mismo en todo lo que está unido ---------- */
function gabRedes(esq){
  var C=esq.filter(function(e){return e.t==="linea"}),p=C.map(function(_,i){return i}),i,j;
  function r(x){while(p[x]!==x)x=p[x]=p[p[x]];return x}
  for(i=0;i<C.length;i++)[C[i].p[0],C[i].p[C[i].p.length-1]].forEach(function(z){for(j=0;j<C.length;j++)if(j!==i&&indSobre(C[j],z[0],z[1]))p[r(i)]=r(j)});
  var R={};C.forEach(function(c,k){(R[r(k)]=R[r(k)]||[]).push(c)});
  return Object.keys(R).map(function(k){return R[k]});
}
function gabNumera(){
  var n=0,tot=0;
  hojaViews().forEach(function(v){
    var m=indMarco(v.esq);if(!m||m.v==="port")return;n++;if(m.v)return;
    var R=gabRedes(v.esq).map(function(L){var y=1e9,x=1e9;L.forEach(function(c){c.p.forEach(function(z){if(z[1]<y-.5||(Math.abs(z[1]-y)<.6&&z[0]<x)){y=z[1];x=z[0]}})});return{L:L,x:x,y:y,col:indCelda(x,y).c}}),k=0;
    R.sort(function(a,b){return a.col-b.col||a.y-b.y||a.x-b.x}).forEach(function(q){
      var fijo=q.L.filter(function(c){return c.cable&&!/^\d+\.\d+$/.test(c.cable)})[0];
      if(fijo){q.L.forEach(function(c){if(c!==fijo&&/^\d+\.\d+$/.test(c.cable||""))delete c.cable});return}
      k++;tot++;q.L.forEach(function(c){c.cable=n+"."+k});
    });
  });
  if(!tot){toast("No hay cables para numerar. Pon primero un circuito.");return 0}
  if(commit())toast(tot+" números de cable puestos","Deshacer",undo);else toast("Los cables ya están numerados");
  return tot;
}

/* ---------- los amperios de breakers, guardamotores, térmicos y fusibles ----------
   Lo escrito (e.amp) manda; «-» no pone nada. Si no hay nada escrito se sugiere con el motor del mismo equipo (o el que está debajo, en la misma columna),
   a partir de su dato «3 HP 460 V» y las corrientes de las tablas NEC 430.248 y 430.250:
   guardamotor y térmico, la corriente del motor; breaker, hasta 250 % (430.52); antes de un variador o arrancador suave, 125 %; fusible, 175 %.
   El seccionador principal: 115 % de la suma de todos los motores (430.110). */
var AMP_SIM=/^(seccionador3|breaker[1-4]|guardamotor3?|termico3|fusible3?)$/;
var AMP_T3={230:[[.5,2.2],[.75,3.2],[1,4.2],[1.5,6],[2,6.8],[3,9.6],[5,15.2],[7.5,22],[10,28],[15,42],[20,54],[25,68],[30,80],[40,104],[50,130],[60,154],[75,192],[100,248]],
  460:[[.5,1.1],[.75,1.6],[1,2.1],[1.5,3],[2,3.4],[3,4.8],[5,7.6],[7.5,11],[10,14],[15,21],[20,27],[25,34],[30,40],[40,52],[50,65],[60,77],[75,96],[100,124]]};
function ampMotor(m){
  var t=String(m.esp||"").replace("½"," 1/2").replace("¼"," 1/4").replace("¾"," 3/4"),h=/(?:(\d+)[ -])??(\d+\/\d+|\d+(?:\.\d+)?)\s*HP/i.exec(t),v=/(\d{3})\s*V/i.exec(t),i;
  if(!h||!v)return 0;
  var f=h[2].split("/"),hp=(+h[1]||0)+(f[1]?f[0]/f[1]:+f[0]),V=+v[1];
  V=V>=440&&V<=480?460:(V>=200&&V<=240?230:(V>=110&&V<=127?115:0));
  var T=m.s==="motor1m"?(V===115||V===230?MOT_T1.map(function(q){return[q[0],V===115?q[1]:q[2]]}):null):AMP_T3[V];
  if(!T)return 0;
  for(i=0;i<T.length;i++)if(Math.abs(T[i][0]-hp)<.02)return T[i][1];
  return 0;
}
function ampSugiere(e,am){
  if(!AMP_SIM.test(e.s))return 0;
  var T=indTodos().filter(function(q){return q.am===(am||"")}),motores=T.filter(function(q){return/^motor/.test(q.e.s)});
  if(e.s==="seccionador3"){var sum=0;motores.forEach(function(q){sum+=ampMotor(q.e)});return sum?motSw(1.15*sum):0}
  var m=e.eq?motores.filter(function(q){return q.e.eq===e.eq})[0]:null;
  if(!m&&!e.eq){var abajo=(S.esq||[]).filter(function(q){return q.t==="simbolo"&&/^motor/.test(q.s)&&Math.abs(q.x-e.x)<1&&q.y>e.y});if(abajo.length===1)m={e:abajo[0]}}
  var fla=m?ampMotor(m.e):0;if(!fla)return 0;
  if(/^(guardamotor|termico)/.test(e.s))return fla;
  var conv=e.eq&&T.some(function(q){return q.e.eq===e.eq&&/^(variador3|suave3|pf525)$/.test(q.e.s)});
  return motStd((conv?1.25:(/^fusible/.test(e.s)?1.75:2.5))*fla);
}
function ampTexto(e,am){
  if(!AMP_SIM.test(e.s)||e.amp==="-")return"";
  var v=e.amp||ampSugiere(e,am);if(!v)return"";
  return/[a-z]/i.test(String(v))?String(v):v+" A";
}

/* ---------- el equipo de cada símbolo ---------- */
/* en la hoja: bajo el motor y al pie de cada bobina */
function gabLetreros(e){
  var o=[],d=indDef(e);
  var eq=e.eq?trP(e.eq):"";
  if(e.s==="motor6"){if(e.eq)o.push([e.x+36,e.y+14,eq,"start"]);if(e.esp)o.push([e.x+36,e.y+27,e.esp,"start"])}
  else if(d.l==="M"){if(e.eq)o.push([e.x,e.y+34,eq]);if(e.esp)o.push([e.x,e.y+(e.eq?47:34),e.esp])}
  else if((e.s==="bobina"||e.s==="bobina_t")&&e.eq)o.push([e.x,690,eq]);
  if(d.l==="M"&&e.que&&e.que!=="-"){var m6=e.s==="motor6";o.push(m6?[e.x+36,e.y+40,e.que,"start"]:[e.x,e.y+34+(e.eq?13:0)+(e.esp?13:0),e.que])}
  return o;
}
function gabInsp(box,o){
  if(!indMarco())return;
  var d=indDef(o),M=GAB_MM[o.s],eq=h("input",{type:"text",class:"wide","aria-label":"Equipo",maxlength:"40",placeholder:"Conveyor 1"});eq.value=o.eq||"";
  eq.addEventListener("change",function(){
    var c=selObj(),v=eq.value.trim(),a=c&&c.eq;if(!c||v===(a||""))return;
    if(a)indTodos().forEach(function(q){if(q.e.eq===a)indPon(q.e,"eq",v)});else indPon(c,"eq",v);       // el nombre del equipo cambia en todos sus símbolos
    commit();
  });
  box.appendChild(h("label",{class:"f"},["Equipo",eq]));
  if(d.hijo||!M)return;
  esqField(box,"Dato","esp",o);
  if(MANT_DE[o.s])box.appendChild(mkBtn("Mantenimiento","",function(){mantAbre(o.id)},"Revisiones, causas de fallo, historial y próximo cambio"));
  indSel(box,"Va en",[["",GAB_VA[M[2]]+" (normal)"]].concat(Object.keys(GAB_VA).filter(function(k){return k!==M[2]}).map(function(k){return[k,GAB_VA[k]]})),o.va||"",function(v){var c=selObj();if(c){indPon(c,"va",v);commit()}});
  if((o.va||M[2])==="k"){
    var co=h("input",{type:"text",class:"wide","aria-label":"Consola",maxlength:"30",placeholder:"Consola 1"});co.value=o.cons||"";
    co.addEventListener("change",function(){var c=selObj();if(c){indPon(c,"cons",co.value.trim());commit()}});
    box.appendChild(h("label",{class:"f"},["Consola",co]));
  }
  if((o.va||M[2])==="r"){
    var an=h("input",{type:"number",min:"5",max:"800",class:"wide","aria-label":"Ancho en mm",placeholder:"normal"});an.value=o.an||"";
    an.addEventListener("change",function(){var c=selObj(),v=+an.value;if(c){indPon(c,"an",v>=5&&v<=800?Math.round(v):0);commit()}});
    box.appendChild(h("label",{class:"f"},["Ancho mm",an]));
  }
}

/* ---------- la granja de ejemplo ---------- */
function gabGranjaPlano(){
  var antes=S,st=blankState();
  try{
    S=st;syncSheet();
    [["entrada","Entrada",""],["control","Control 24 V",""],["paro","Seguridad",""],["directo","Conveyor 1","3 HP 460 V"],["directo","Conveyor 2","3 HP 460 V"],["inversion","Elevador de grano","5 HP 460 V"],["estrella","Mezcladora","25 HP 460 V"],
     ["variador","Ventilador 1","5 HP 460 V"],["variador","Ventilador 2","5 HP 460 V"],["variador","Pegadora de cajas","3 HP 460 V"],["nivel","Bomba de agua","2 HP 460 V"]].forEach(function(q){gabMete(q[0],{eq:q[1],esp:q[2]})});
    GAB_DOCS.forEach(function(q){gabFaltan(q[0],"")});
    /* en orden: fuerza, seguridad, mando y las calculadas */
    var o=function(q){return/^(Gab|Mat|Bor|Mant|Cau|Cal)/.test(q.n)?8:["F","V","S","M"].indexOf(q.n.charAt(0))};
    swapTo(S,0);S.hojas=S.hojas.slice(0,1).concat(S.hojas.slice(1).map(function(q,i){return{q:q,i:i}}).sort(function(x,y){return o(x.q)-o(y.q)||x.i-y.i}).map(function(x){return x.q}));
    gabPortMueve("");indNombres();S.cj=Object.assign({},S.cj,{ob:"Granja de ejemplo"});st=S;
  }finally{S=antes;syncSheet()}
  return st;
}
function gabGranja(){abrirAparte(gabGranjaPlano(),"machote")}
/* ---------- la granja junto a la casa, en el plano de ejemplo ----------
   Una hoja de planta con sus máquinas y, por cada máquina, sus diagramas; las hojas calculadas, solo de la grande (las otras salen al tocar «Gabinete»). Si algo falla queda la casa sola. */
var EJ_GRANJA=[
  {am:"Alimento",docs:1,x:6,y:3,l:9,w:3,c:[["entrada","Entrada",""],["control","Control 24 V",""],["paro","Seguridad",""],["directo","Conveyor 1","3 HP 460 V"],["directo","Conveyor 2","3 HP 460 V"],["inversion","Elevador de grano","5 HP 460 V"],["estrella","Mezcladora","25 HP 460 V"],["variador","Ventilador 1","5 HP 460 V"],["variador","Ventilador 2","5 HP 460 V"]]},
  {am:"Pegadora de cajas",x:4.5,y:7,l:5,w:2,c:[["entrada","Entrada",""],["control","Control 24 V",""],["paro","Seguridad",""],["variador","Pegadora","3 HP 460 V"]]},
  {am:"Bomba de agua",x:12,y:7,l:1.5,w:1,c:[["entrada","Entrada",""],["control","Control 24 V",""],["paro","Seguridad",""],["nivel","Bomba","2 HP 460 V"]]}
];
function ejGranja(casa){
  var antes=S,st=JSON.parse(JSON.stringify(casa));
  try{
    S=st;syncSheet();makeMulti();
    /* la planta: nave de 16 × 10 m a escala 1:100, paredes de lámina */
    var c=blankContent(),hj={id:newId("h"),n:"Granja"},ppm=ESC_PX/100,x0=260,y0=160;
    HKEYS.forEach(function(k){hj[k]=c[k]});hj.ppm=ppm;putSize(hj,1100,800);
    S.hojas.push(hj);swapTo(S,S.hojas.length-1);syncSheet();
    var P=[[0,0],[16,0],[16,10],[0,10]].map(function(q){var id=newId("n");S.nodes[id]={x:r1(x0+q[0]*ppm),y:r1(y0+q[1]*ppm)};return id});
    P.forEach(function(a,i){var q={id:newId("w"),a:a,b:P[(i+1)%4]};S.walls.push(q);murPon(q,"lam")});
    var nr={id:newId("r"),n:"Granja",x:r1(x0+8*ppm),y:r1(y0+5*ppm)};naveTecha(nr,16,10,4);S.rooms=[nr];
    S.txts=[{id:newId("t"),x:x0,y:90,s:"Granja",sz:40,an:"start",col:"ink",hand:1,rot:0,ch:1,ul:1,jit:.4},
      {id:newId("t"),x:x0,y:126,s:"Toca una máquina para ver su diagrama, su gabinete y su mantenimiento",sz:15,an:"start",col:"ink",hand:0,rot:0,ch:1,ul:0,jit:.5}];
    S.objs=EJ_GRANJA.map(function(m){return{id:newId("o"),t:MAQ_T,x:r1(x0+m.x*ppm),y:r1(y0+m.y*ppm),w:r1(m.l*ppm),h:r1(m.w*ppm),n:m.am}});
    EJ_GRANJA.forEach(function(m){
      swapTo(S,S.hojas.length-1);syncSheet();
      m.c.forEach(function(q){gabMete(q[0],{eq:q[1],esp:q[2],am:m.am})});
      if(m.docs)GAB_DOCS.forEach(function(q){gabFaltan(q[0],m.am)});else gabFaltan("port",m.am);
    });
    swapTo(S,0);syncSheet();indNombres();
    return st;
  }catch(e){if(window.console)console.error(e);return casa}
  finally{S=antes||st;syncSheet();if(!antes)S=antes}
}

