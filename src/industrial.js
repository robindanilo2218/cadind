/* ================= INDUSTRIAL: dibujar esquemas de máquinas y gabinetes =================
   · Símbolos: los de ESQ_SIM (maquinas.js) más los de fuerza, mando, sensores y PLC de aquí. Se eligen en la categoría «Industrial» de la barra
     o en el buscador, y se ponen tocando la hoja (herramienta «i:clave»).
   · Hoja con cuadrícula: un elemento {t:"marco"} dibuja 10 columnas (0 a 9), 8 filas (A a H) y el cajetín con «Hoja n de N». Los símbolos saltan
     de cuadro en cuadro, así los contactos quedan siempre al mismo nivel.
   · Nombres: letra + hoja + "." + columna (K6.3). Si en esa columna ya hay otro con la misma letra, el de más abajo lleva su fila (K6.3C). Con «au»
     el nombre se vuelve a calcular al moverlo; escrito a mano se queda. Un contacto guarda de quién es (de = id de la bobina) y toma su nombre.
   · Referencias cruzadas: cada contacto dice dónde está su bobina (/6.3C) y cada bobina dónde están sus contactos. Se calculan al dibujar.
   · Cables: herramienta «i:cable». Una punta está conectada si cae justo en un borne o sobre otro cable: no se guarda nada aparte, así vale igual en las
     hojas que vienen de un JSON. Al mover un símbolo, las puntas que lo tocan lo siguen y el cable se acomoda en escuadra.
     Cada cable puede llevar color (col), calibre (cal) y número (cable). */
var IND_G={x:50,y:60,cw:100,ch:80,nc:10,nr:8},INDK=KEY+"-industrial",IND={q:"",auto:1,col:"",cal:"",via:0};
(function(){
  try{var r=JSON.parse(localStorage.getItem(INDK)||"null");if(r&&typeof r==="object"){IND.auto=r.auto===0?0:1;IND.col=String(r.col||"").slice(0,2);IND.cal=String(r.cal||"").slice(0,12)}}catch(_){}
})();
function indSave(){try{localStorage.setItem(INDK,JSON.stringify({auto:IND.auto,col:IND.col,cal:IND.cal}))}catch(_){}}
var IND_COL={ne:["Negro","#1d2742"],ro:["Rojo","#d3202f"],az:["Azul","#1d4ed8"],ac:["Azul claro","#38a3dc"],bl:["Blanco","#a3abba"],ve:["Verde","#15803d"],va:["Verde y amarillo","#15803d"],am:["Amarillo","#cf9f00"],na:["Naranja","#ea6a0c"],ca:["Café","#7c4a1e"],gr:["Gris","#6b7280"],vi:["Violeta","#7c3aed"]};
var IND_CAL=["22 AWG","20 AWG","18 AWG","16 AWG","14 AWG","12 AWG","10 AWG","8 AWG","6 AWG","4 AWG","2 AWG","1/0 AWG","2/0 AWG","4/0 AWG","0.75 mm²","1 mm²","1.5 mm²","2.5 mm²","4 mm²","6 mm²","10 mm²","16 mm²","25 mm²"];

/* ---------- símbolos ---------- */
/* trazos que se repiten en cada polo */
function indNA(x){return[["l",x,-20,x,-8],["l",x,8,x,20],["l",x,8,x-10,-9]]}
function indX3(fn){return fn(-20).concat(fn(0),fn(20))}
function indCruz(x){return[["l",x-3.5,-11.5,x+3.5,-4.5],["l",x+3.5,-11.5,x-3.5,-4.5]]}
function indLazo(x){return[["p",[[x,-13],[x+4,-12],[x+4,-9],[x,-8]],0]]}
function indTer(x){return[["p",[[x,-20],[x,-6],[x-5,-6],[x-5,6],[x,6],[x,20]],0]]}
function indCaja(s,w,hh,tam){return[["p",[[-w,-hh],[w,-hh],[w,hh],[-w,hh]],1],["t",0,tam*.3,s,tam]]}
var IND_P3=[[-20,-20],[0,-20],[20,-20],[-20,20],[0,20],[20,20]],IND_PF=[[-20,-20],[20,-20],[-20,20],[20,20]];
/* Letras como en los diagramas de Fosber: U variador, arrancador suave y fuente; H piloto y bocina; Q interruptores; K contactores y relés; S botones; B sensores.
   l: letra del nombre · own: es dueño de contactos · hijo: contacto de otro (letra que se ofrece) · pt: bornes · w: medio ancho · b: números de borne · s: nombre corto · k: otras palabras */
var IND_NUEVOS={
  seccionador3:{n:"Interruptor principal o seccionador, 3 polos",s:"Principal",l:"Q",w:24,pt:IND_P3,k:"desconectador main switch general",f:indX3(function(x){return indNA(x).concat([["l",x-4,-8,x+4,-8]])}).concat([["d",-25,0,15,0]])},
  breaker1:{n:"Breaker o disyuntor, 1 polo",s:"Breaker 1P",l:"Q",k:"termomagnetico flipon pastilla",f:indNA(0).concat(indCruz(0))},
  breaker3:{n:"Breaker o disyuntor, 3 polos",s:"Breaker 3P",l:"Q",w:24,pt:IND_P3,k:"termomagnetico flipon pastilla",f:indX3(function(x){return indNA(x).concat(indCruz(x))}).concat([["d",-25,0,15,0]])},
  guardamotor3:{n:"Guardamotor, 3 polos",s:"Guardamotor",l:"Q",own:1,w:24,pt:IND_P3,k:"proteccion motor msp disyuntor",f:indX3(function(x){return[["l",x,-20,x,-12],["l",x,3,x-9,-11],["l",x-3,-15,x+3,-9],["l",x+3,-15,x-3,-9],["p",[[x,3],[x,6],[x-4,6],[x-4,13],[x,13],[x,20]],0]]}).concat([["d",-25,-4,15,-4]])},
  contactor3:{n:"Contactor: contactos de fuerza, 3 polos",s:"Contactor",hijo:"K",w:24,pt:IND_P3,k:"arrancador potencia",f:indX3(function(x){return indNA(x).concat(indLazo(x))}).concat([["d",-25,0,15,0]])},
  termico3:{n:"Relé térmico, 3 polos",s:"Térmico",l:"F",own:1,w:30,pt:IND_P3,k:"sobrecarga overload bimetalico",f:indX3(indTer).concat([["p",[[-28,-11],[26,-11],[26,11],[-28,11]],1]])},
  fusible3:{n:"Fusibles, 3 polos",s:"Fusible 3P",l:"F",w:24,pt:IND_P3,k:"portafusible",f:indX3(function(x){return[["l",x,-20,x,20],["p",[[x-4,-11],[x+4,-11],[x+4,11],[x-4,11]],1]]})},
  motor3:{n:"Motor trifásico",s:"Motor 3φ",l:"M",w:24,pt:IND_P3.slice(0,3),k:"bomba ventilador conveyor banda reductor trifasico",f:[["l",-20,-20,-13,0],["l",0,-20,0,-12],["l",20,-20,13,0],["c",0,4,16],["t",0,5,"M",14],["t",0,15,"3~",9]]},
  motor1m:{n:"Motor monofásico",s:"Motor 1φ",l:"M",w:20,pt:[[-20,-20],[20,-20]],k:"bomba ventilador monofasico",f:[["l",-20,-20,-11,-7],["l",20,-20,11,-7],["c",0,4,16],["t",0,5,"M",14],["t",0,15,"1~",9]]},
  variador3:{n:"Variador de frecuencia, trifásico",s:"Variador",l:"U",own:1,w:30,pt:IND_P3,k:"drive vfd inversor powerflex frecuencia",f:indX3(function(x){return[["l",x,-20,x,-14],["l",x,14,x,20]]}).concat([["p",[[-28,-14],[28,-14],[28,14],[-28,14]],1],["l",-28,14,28,-14],["t",-14,-2,"~",14],["t",14,11,"~",14]])},
  suave3:{n:"Arrancador suave, trifásico",s:"Arr. suave",l:"U",own:1,w:30,pt:IND_P3,k:"soft starter arranque",f:indX3(function(x){return[["l",x,-20,x,-14],["l",x,14,x,20]]}).concat([["p",[[-28,-14],[28,-14],[28,14],[-28,14]],1],["p",[[-20,9],[-8,9],[10,-8],[20,-8]],0]])},
  trafo:{n:"Transformador de control",s:"Transf.",l:"T",w:24,pt:IND_PF,k:"transformador 480 120 control",f:[["p",[[-20,-20],[-20,-5],[20,-5],[20,-20]],0],["p",[[-20,20],[-20,5],[20,5],[20,20]],0],["c",-8,-5,4],["c",0,-5,4],["c",8,-5,4],["c",-8,5,4],["c",0,5,4],["c",8,5,4]]},
  fuente:{n:"Fuente de 24 VDC",s:"Fuente 24V",l:"U",w:30,pt:IND_PF,k:"power supply alimentacion dc rectificador",f:[["l",-20,-20,-20,-14],["l",20,-20,20,-14],["l",-20,14,-20,20],["l",20,14,20,20],["p",[[-28,-14],[28,-14],[28,14],[-28,14]],1],["l",-28,14,28,-14],["t",-15,-1,"~",14],["t",10,11,"24V",10],["t",-26,24,"+",11],["t",27,24,"−",11]]},
  paro:{n:"Paro de emergencia (hongo, NC)",s:"Paro",l:"S",b:["11","12"],k:"emergencia e-stop seta hongo boton",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,7,-10],["l",0,-8,8,-8],["d",4,0,-20,0],["p",[[-20,-8],[-25,-5],[-25,5],[-20,8]],1]]},
  selector:{n:"Selector de 2 posiciones (NA)",s:"Selector",l:"S",b:["13","14"],k:"manual automatico perilla llave",f:indNA(0).concat([["d",-5,0,-20,0],["p",[[-24,-6],[-20,-6],[-20,6],[-16,6]],0]])},
  final_na:{n:"Final de carrera (NA)",s:"Final NA",l:"B",b:["13","14"],k:"limit switch limite carrera",f:indNA(0).concat([["p",[[-10,-9],[-12,0],[-4,-2]],0]])},
  final_nc:{n:"Final de carrera (NC)",s:"Final NC",l:"B",b:["21","22"],k:"limit switch limite carrera puerta guarda",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,7,-10],["l",0,-8,8,-8],["p",[[6,-7],[11,1],[3,1]],0]]},
  presostato:{n:"Presostato (NA)",s:"Presostato",l:"B",b:["13","14"],k:"presion aire switch",f:indNA(0).concat([["d",-5,0,-16,0],["p",[[-26,-5],[-16,-5],[-16,5],[-26,5]],1],["t",-21,3,"P",9]])},
  flotador:{n:"Flotador o nivel (NA)",s:"Nivel",l:"B",b:["13","14"],k:"nivel agua tanque cisterna boya",f:indNA(0).concat([["d",-5,0,-16,0],["c",-21,0,5]])},
  termostato:{n:"Termostato (NA)",s:"Termostato",l:"B",b:["13","14"],k:"temperatura calor",f:indNA(0).concat([["d",-5,0,-16,0],["p",[[-26,-5],[-16,-5],[-16,5],[-26,5]],1],["t",-21,3,"θ",9]])},
  sensor3:{n:"Sensor de 3 hilos (+, señal, −)",s:"Sensor 3h",l:"B",w:22,pt:[[0,-20],[0,20],[20,20]],k:"inductivo capacitivo proximidad fotocelda pnp npn",f:[["l",0,-20,0,-11],["p",[[-14,-11],[22,-11],[22,11],[-14,11]],1],["p",[[2,-7],[9,0],[2,7],[-5,0]],1],["l",0,11,0,20],["l",20,11,20,20]]},
  fotocelda:{n:"Fotocelda (+, señal, −)",s:"Fotocelda",l:"B",w:22,pt:[[0,-20],[0,20],[20,20]],k:"fotoelectrico ojo optico barrera",f:[["l",0,-20,0,-11],["p",[[-14,-11],[22,-11],[22,11],[-14,11]],1],["p",[[-2,5],[6,5],[2,-3]],1],["l",-5,-3,9,-3],["l",10,-6,16,-1],["l",10,0,16,5],["l",0,11,0,20],["l",20,11,20,20]]},
  tempo_na:{n:"Contacto de temporizador, retardo al conectar (NA)",s:"Tempo NA",hijo:"K",b:["17","18"],k:"timer ton tiempo",f:indNA(0).concat([["l",-5,-1.5,-14,-1.5],["l",-5,1.5,-14,1.5],["p",[[-14,-6],[-18,-3],[-18,3],[-14,6]],0]])},
  tempo_nc:{n:"Contacto de temporizador, retardo al conectar (NC)",s:"Tempo NC",hijo:"K",b:["15","16"],k:"timer ton tiempo",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,7,-10],["l",0,-8,8,-8],["l",3,-1.5,-14,-1.5],["l",3,1.5,-14,1.5],["p",[[-14,-6],[-18,-3],[-18,3],[-14,6]],0]]},
  termico_nc:{n:"Contacto del relé térmico (95-96)",s:"Cont. térm.",hijo:"F",b:["95","96"],k:"sobrecarga overload auxiliar",f:[["l",0,-20,0,-8],["l",0,8,0,20],["l",0,8,7,-10],["l",0,-8,8,-8],["d",4,0,-14,0],["p",[[-20,-6],[-14,-6],[-14,0],[-20,0],[-20,6],[-14,6]],0]]},
  bobina_t:{n:"Bobina de temporizador",s:"Temporiz.",l:"K",own:1,b:["A1","A2"],k:"timer ton rele tiempo",f:[["l",0,-20,0,-8],["p",[[-11,-8],[11,-8],[11,8],[-11,8]],1],["p",[[-19,-8],[-11,-8],[-11,8],[-19,8]],1],["l",-19,-8,-11,8],["l",-19,8,-11,-8],["l",0,8,0,20]]},
  valvula:{n:"Electroválvula",s:"Electrov.",l:"Y",b:["A1","A2"],k:"solenoide valvula neumatica aire cilindro",f:[["l",0,-20,0,-8],["p",[[-11,-8],[11,-8],[11,8],[-11,8]],1],["l",-11,8,11,-8],["l",0,8,0,20]]},
  freno:{n:"Freno de motor (bobina)",s:"Freno",l:"Y",b:["1","2"],k:"brake electromagnetico",f:[["l",0,-20,0,-8],["p",[[-11,-8],[11,-8],[11,8],[-11,8]],1],["l",0,8,0,20],["d",-11,0,-17,0],["l",-17,-8,-17,8],["l",-20,-8,-20,8]]},
  bocina:{n:"Bocina o sirena",s:"Bocina",l:"H",b:["X1","X2"],k:"alarma sirena zumbador",f:[["l",0,-20,0,-8],["p",[[-8,-8],[8,-8],[8,0],[6,5],[0,8],[-6,5],[-8,0]],1],["l",0,8,0,20]]},
  plc_e:{n:"Entrada de PLC (1 punto)",s:"Entrada PLC",l:"A",w:22,pt:[[0,-20]],k:"di input digital entrada plc",f:[["l",0,-20,0,-10]].concat(indCaja("DI",20,10,13))},
  plc_s:{n:"Salida de PLC (1 punto)",s:"Salida PLC",l:"A",w:22,pt:[[0,20]],k:"do output digital salida plc",f:[["l",0,10,0,20]].concat(indCaja("DO",20,10,13))},
  ref_viene:{n:"Viene de otra hoja (flecha)",s:"Viene de",l:"",w:6,pt:[[0,20]],k:"continua referencia cruzada",f:[["p",[[-6,-12],[0,-2],[6,-12]],1],["l",0,-2,0,20]]},
  ref_va:{n:"Va a otra hoja (flecha)",s:"Va a hoja",l:"",w:6,pt:[[0,-20]],k:"continua sigue referencia cruzada",f:[["l",0,-20,0,10],["p",[[-6,4],[0,14],[6,4]],1]]}
};
Object.keys(IND_NUEVOS).forEach(function(k){var d=IND_NUEVOS[k];d.nuevo=1;ESQ_SIM[k]=d});
/* lo que les falta a los de siempre */
[["contacto_na",{s:"Contacto NA",hijo:"K",b:["13","14"],k:"abierto auxiliar rele no"}],["contacto_nc",{s:"Contacto NC",hijo:"K",b:["21","22"],k:"cerrado auxiliar rele"}],
 ["pulsador_na",{s:"Marcha",l:"S",b:["13","14"],k:"boton start arranque push"}],["pulsador_nc",{s:"Paro NC",l:"S",b:["21","22"],k:"boton stop push"}],
 ["bobina",{s:"Bobina",l:"K",own:1,b:["A1","A2"],k:"contactor rele relay coil"}],["lampara",{s:"Piloto",l:"H",b:["X1","X2"],k:"luz indicador torreta"}],
 ["motor",{s:"Motor",l:"M",pt:[[0,-24],[0,24]],k:"una linea unifilar"}],["fusible",{s:"Fusible",l:"F",k:"portafusible"}],["guardamotor",{s:"Guardam. 1P",l:"Q",k:"una linea unifilar"}],
 ["borne",{s:"Borne",l:"X",pt:[[0,0]],k:"bornera terminal regleta clema"}],["tierra",{s:"Tierra",l:"",pt:[[0,-20]],k:"pe ground"}],
 ["sensor",{s:"Sensor 2h",l:"B",k:"proximidad 2 hilos"}],["referencia",{s:"Flecha",l:"",pt:[[0,-20]],k:"referencia"}],
 ["variador",{s:"Variador 1L",l:"U",pt:[[0,-24],[0,24]],k:"drive una linea unifilar"}]].forEach(function(q){Object.assign(ESQ_SIM[q[0]],q[1])});
var IND_GRUPOS=[
  ["Fuerza",["seccionador3","breaker3","breaker1","guardamotor3","contactor3","termico3","fusible3","fusible","variador3","suave3","motor3","motor1m","trafo","fuente"]],
  ["Mando",["paro","pulsador_nc","pulsador_na","selector","contacto_na","contacto_nc","termico_nc","tempo_na","tempo_nc","bobina","bobina_t"]],
  ["Señales y salidas",["lampara","bocina","valvula","freno"]],
  ["Sensores",["sensor3","fotocelda","sensor","final_na","final_nc","presostato","flotador","termostato"]],
  ["PLC",["plc_e","plc_s"]],
  ["Conexión",["borne","tierra","ref_viene","ref_va"]],
  ["De una línea (unifilar)",["guardamotor","motor","variador"]]
];
/* líneas de alimentación de lado a lado */
var IND_RIEL={riel3:{n:"Líneas L1, L2 y L3",s:"L1 L2 L3",r:[["L1",-14],["L2",0],["L3",14]],k:"fases alimentacion trifasica barra"},riel24:{n:"Línea de +24 V",s:"+24 V",r:[["+24V",0]],k:"positivo alimentacion control"},riel0:{n:"Línea de 0 V",s:"0 V",r:[["0V",0]],k:"negativo comun neutro"}};
function indDef(e){return e&&e.t==="simbolo"?ESQ_SIM[e.s]||{}:{}}
function indKey(){return String(TOOL).indexOf("i:")===0?String(TOOL).slice(2):""}
function indOk(k){return k==="cable"||!!IND_RIEL[k]||!!ESQ_SIM[k]}
function indNombre(k,corto){if(k==="cable")return"Cable";if(k==="sim")return"Simular";var d=IND_RIEL[k]||ESQ_SIM[k];return d?(corto&&d.s?d.s:d.n):k}
Object.keys(ESQ_SIM).concat(Object.keys(IND_RIEL),["cable"]).forEach(function(k){
  TOOLLAYER["i:"+k]="esq";
  HINTS["i:"+k]=k==="cable"?"Arrastra de un borne a otro: el cable se pega solo y va en escuadra":(IND_RIEL[k]?"Toca la fila donde va: ":"Toca el cuadro donde va: ")+indNombre(k).toLowerCase();
});
/* el dibujito de cada uno, para botones y tarjetas */
function indIcono(k){
  var c="#d3202f",s="",W=ESQ_SIM[k]&&ESQ_SIM[k].w>20?34:28,f=k==="cable"?[["p",[[-20,-16],[-20,4],[16,4],[16,18]],0],["c",-20,-17,3],["c",16,18,3]]:(IND_RIEL[k]?IND_RIEL[k].r.map(function(q){return["l",-22,q[1],22,q[1]]}).concat([["t",0,IND_RIEL[k].r.length>1?-20:-8,IND_RIEL[k].s,11]]):ESQ_SIM[k].f);
  if(k==="cable")c="#1d2742";
  f.forEach(function(q){
    if(q[0]==="l"||q[0]==="d")s+='<path d="M'+q[1]+" "+q[2]+"L"+q[3]+" "+q[4]+'"'+(q[0]==="d"?' stroke-dasharray="4 3"':"")+"/>";
    else if(q[0]==="c")s+='<circle cx="'+q[1]+'" cy="'+q[2]+'" r="'+q[3]+'"/>';
    else if(q[0]==="p")s+='<path d="M'+q[1].map(function(z){return z[0]+" "+z[1]}).join("L")+(q[2]?"Z":"")+'"/>';
    else if(q[0]==="t")s+='<text x="'+q[1]+'" y="'+q[2]+'" font-size="'+q[4]+'" text-anchor="middle" fill="'+c+'" stroke="none" font-weight="700" font-family="system-ui,sans-serif">'+q[3]+"</text>";
  });
  return'<svg viewBox="'+(-W)+" "+(-W)+" "+W*2+" "+W*2+'" aria-hidden="true"><g style="fill:none;stroke:'+c+';stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round">'+s+"</g></svg>";
}

/* ---------- la hoja con cuadrícula ---------- */
function indMarco(L){if(!arguments.length)L=S&&S.esq;if(L)for(var i=0;i<L.length;i++)if(L[i].t==="marco")return L[i];return null}
function indNumHoja(){
  var n=0,tot=0;
  hojaViews().forEach(function(v){var q=indMarco(v.esq);if(!q||q.v==="port")return;tot++;if(v.i<=S.cur||!S.hojas)n++});
  return{n:n,t:tot};
}
function indCelda(x,y){return{c:clamp(Math.floor((x-IND_G.x)/IND_G.cw),0,IND_G.nc-1),f:clamp(Math.floor((y-IND_G.y)/IND_G.ch),0,IND_G.nr-1)}}
function indCentro(x,y){var q=indCelda(x,y);return{x:IND_G.x+IND_G.cw*q.c+indOx(),y:IND_G.y+IND_G.ch*(q.f+.5)}}
function indLugar(n,e){var q=indCelda(e.x,e.y);return n+"."+q.c+"ABCDEFGH".charAt(q.f)}
function indMarcoTrazos(m){
  var G=IND_G,x1=G.x+G.cw*G.nc,y1=G.y+G.ch*G.nr,o=[],i,N=indNumHoja(),hj=S.hojas&&S.hojas[S.cur],cj=S.cj||{};
  function L(a,b,c,d,w){o.push({k:"p",pts:[[a,b],[c,d]],col:INK,w:w||1.2})}
  function T(x,y,s,z,an,mano){o.push({k:"t",x:x,y:y,s:String(s),size:z,col:INK,an:an||"middle",mano:mano})}
  o.push({k:"p",pts:[[G.x-20,G.y-20],[x1,G.y-20],[x1,780],[G.x-20,780]],cerrado:1,col:INK,w:1.8});
  L(G.x-20,y1,x1,y1);
  if(m&&m.v)o=o.concat(gabTrazos(m));
  else{
  L(G.x-20,G.y,x1,G.y);L(G.x,G.y-20,G.x,y1);
  for(i=0;i<G.nc;i++){T(G.x+G.cw*(i+.5),G.y-5,i,15);if(i)L(G.x+G.cw*i,G.y-20,G.x+G.cw*i,G.y)}
  for(i=0;i<G.nr;i++){T(G.x-10,G.y+G.ch*(i+.5)+5,"ABCDEFGH".charAt(i),15);if(i)L(G.x-20,G.y+G.ch*i,G.x,G.y+G.ch*i)}
  }
  /* cajetín */
  [400,720,900].forEach(function(x){L(x,y1,x,780)});
  T(G.x-8,y1+18,trP("Proyecto"),11,"start");T(G.x-8,y1+52,mpCorta(trP(cj.ob||(S.maq&&S.maq.nombre)||"Esquema eléctrico"),24,340,1),24,"start",1);
  T(412,y1+18,trP("Contenido"),11,"start");T(412,y1+52,mpCorta(trP(hj?hj.n:"Esquema 1"),24,296,1),24,"start",1);
  T(732,y1+18,trP("Fecha · Revisión"),11,"start");T(732,y1+50,mpCorta([cj.fe,cj.rv].filter(Boolean).join(" · ")||"—",18,156,1),18,"start",1);
  T(912,y1+18,trP("Hoja"),11,"start");T(975,y1+54,m&&m.v==="port"?trP("Portada"):N.n+(lgModo()==="es"?" de ":" / ")+N.t,28,"middle",1);
  return o;
}
/* los cuadros imaginarios: solo en pantalla, muy suaves */
function indCuadros(g){
  if(indMarco().v)return;
  var G=IND_G,d="",i;
  for(i=1;i<G.nc;i++)d+="M"+(G.x+G.cw*i)+" "+G.y+"V"+(G.y+G.ch*G.nr);
  for(i=1;i<G.nr;i++)d+="M"+G.x+" "+(G.y+G.ch*i)+"H"+(G.x+G.cw*G.nc);
  el(g,"path",{d:d,fill:"none",stroke:"#5b7bd5","stroke-width":1,"stroke-opacity":.2});
}
/* hoja nueva de esquema con su cuadrícula */
function indHojaNueva(){
  /* desde una hoja de la casa va al final; desde un esquema, justo después de él */
  var am0=ambiHoja();
  makeMulti();if(!esqAny()&&S.cur<S.hojas.length-1){swapTo(S,S.hojas.length-1);syncSheet()}
  addHoja(false);
  S.txts=[];putSize(S,1100,800);
  S.esq=[{t:"marco",id:newId("q")}];if(am0)S.esq[0].am=am0;
  syncSheet();
  S.hojas[S.cur].n="Esquema "+indNumHoja().t;
  commit();resetObjHist();$("dlg").hidden=true;showTab("plan");fitBox({x0:0,y0:0,x1:PW,y1:PH},10);
}
/* antes de poner algo: que la hoja abierta sea de esquema. Si no lo es, va a la última que haya o hace una nueva */
function indHojaLista(){
  var mm=indMarco();if(esqAny()&&!(mm&&mm.v))return;
  var ult=-1;hojaViews().forEach(function(v){var q=indMarco(v.esq);if(q&&!q.v)ult=v.i});
  if(ult>=0){goHoja(ult);toast("Hoja «"+S.hojas[S.cur].n+"»: ahí van los símbolos de máquinas");return}
  indHojaNueva();toast("Hoja de esquema nueva: las demás hojas quedan igual");
}
function indArm(k){if(!indOk(k))return;showTab("plan");indHojaLista();setTool("i:"+k)}

/* ---------- bornes: dónde se conecta cada cosa ---------- */
/* d: hacia dónde sale el cable ([0,-1] arriba, [0,1] abajo; null: a cualquier lado) */
function indPts(e){
  if(e.t==="modulo"){var ab=e.lado==="abajo";return(e.canales||[]).map(function(c){return{x:c.x,y:ab?e.y+e.h:e.y,d:[0,ab?1:-1],e:e}})}
  if(e.t!=="simbolo")return[];
  var a=(e.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return(indDef(e).pt||[[0,-20],[0,20]]).map(function(q){
    var sg=q[1]<0?-1:(q[1]>0?1:0);
    return{x:r1(e.x+q[0]*c-q[1]*s),y:r1(e.y+q[0]*s+q[1]*c),d:sg?[Math.round(-sg*s),Math.round(sg*c)]:null,e:e};
  });
}
function indCables(){return(S.esq||[]).filter(function(e){return e.t==="linea"})}
/* un punto sobre un tramo recto de un cable: {h: es horizontal, a, b: de dónde a dónde va} */
function indSobre(L,x,y,tol){
  var i,a,b,t=tol||1.5;
  for(i=0;i<L.p.length-1;i++){
    a=L.p[i];b=L.p[i+1];
    if(Math.abs(a[1]-b[1])<.6&&Math.abs(y-a[1])<=t&&x>=Math.min(a[0],b[0])-t&&x<=Math.max(a[0],b[0])+t)return{h:1,i:i,v:a[1],a:Math.min(a[0],b[0]),b:Math.max(a[0],b[0])};
    if(Math.abs(a[0]-b[0])<.6&&Math.abs(x-a[0])<=t&&y>=Math.min(a[1],b[1])-t&&y<=Math.max(a[1],b[1])+t)return{h:0,i:i,v:a[0],a:Math.min(a[1],b[1]),b:Math.max(a[1],b[1])};
  }
  return null;
}
/* el imán: el borne más cercano; si no hay, otro cable; si no, la rejilla fina */
function indIman(p,menos,tolPx){
  var tol=clamp((tolPx||22)/view.k,8,26),bd=tol,best=null;
  (S.esq||[]).forEach(function(e){if(e.id===menos)return;indPts(e).forEach(function(q){var d=dist(p.x,p.y,q.x,q.y);if(d<bd){bd=d;best={x:q.x,y:q.y,d:q.d,e:e,magnet:true}}})});
  if(best)return best;
  bd=tol*.7;
  indCables().forEach(function(L){
    if(L.id===menos)return;
    for(var i=0;i<L.p.length-1;i++){
      var q=distSeg(p.x,p.y,L.p[i][0],L.p[i][1],L.p[i+1][0],L.p[i+1][1]);if(q.d>=bd)continue;
      var s=indSobre(L,q.x,q.y);if(!s)continue;
      bd=q.d;best={x:s.h?clamp(snapTo(q.x,10),s.a,s.b):s.v,y:s.h?s.v:clamp(snapTo(q.y,10),s.a,s.b),riel:s,magnet:true};
    }
  });
  return best||{x:snapTo(p.x,10),y:snapTo(p.y,10)};
}

/* ---------- cables en escuadra ---------- */
function indLimpia(p){
  var o=[];
  p.forEach(function(q){var z=o[o.length-1];if(!z||Math.abs(z[0]-q[0])>.6||Math.abs(z[1]-q[1])>.6)o.push([r1(q[0]),r1(q[1])])});
  for(var i=o.length-2;i>0;i--){
    var a=o[i-1],b=o[i],c=o[i+1];
    if((Math.abs(a[0]-b[0])<.6&&Math.abs(b[0]-c[0])<.6)||(Math.abs(a[1]-b[1])<.6&&Math.abs(b[1]-c[1])<.6))o.splice(i,1);
  }
  return o;
}
function indRuta(a,b,corre){
  var k=corre||0,va=a.d&&a.d[1],vb=b.d&&b.d[1],my,P=function(){return indLimpia([].slice.call(arguments))};
  if(Math.abs(a.x-b.x)<.6||Math.abs(a.y-b.y)<.6)return P([a.x,a.y],[b.x,b.y]);
  if(b.riel&&b.riel.h&&va&&a.x>=b.riel.a&&a.x<=b.riel.b)return P([a.x,a.y],[a.x,b.y]);      // a una línea de alimentación: derecho
  if(a.riel&&a.riel.h&&vb&&b.x>=a.riel.a&&b.x<=a.riel.b)return P([b.x,a.y],[b.x,b.y]);
  if(va&&vb){
    my=a.d[1]===b.d[1]?(a.d[1]>0?Math.max(a.y,b.y)+20+k:Math.min(a.y,b.y)-20-k):snapTo((a.y+b.y)/2,5)+k;
    return P([a.x,a.y],[a.x,my],[b.x,my],[b.x,b.y]);
  }
  if(va)return P([a.x,a.y],[a.x,b.y],[b.x,b.y]);
  if(vb)return P([a.x,a.y],[b.x,a.y],[b.x,b.y]);
  return Math.abs(a.x-b.x)>Math.abs(a.y-b.y)?P([a.x,a.y],[b.x,a.y],[b.x,b.y]):P([a.x,a.y],[a.x,b.y],[b.x,b.y]);
}
/* corre una punta (fin: la última) y deja el cable en escuadra. riel: la otra punta puede correr por ese tramo */
function indEstira(p0,fin,dx,dy,riel){
  var p=indLimpia(p0),n=p.length,i=fin?n-1:0,j=fin?n-2:1,q,v,hz,m;
  if(n<2)return p0;
  q=[p[i][0]+dx,p[i][1]+dy];v=Math.abs(p[i][0]-p[j][0])<.6;hz=Math.abs(p[i][1]-p[j][1])<.6;
  if(n===2&&(v||hz)){
    var k=v?0:1;                                          // la coordenada que comparten las dos puntas
    if(Math.abs(q[k]-p[j][k])<.6)p[i]=q;
    else if(riel&&riel.h===(v?1:0)&&q[k]>=riel.a&&q[k]<=riel.b){p[i]=q;p[j][k]=q[k]}
    else{m=snapTo((q[1-k]+p[j][1-k])/2,5);var a=v?[q[0],m]:[m,q[1]],b=v?[p[j][0],m]:[m,p[j][1]];p=fin?[p[j],b,a,q]:[q,a,b,p[j]]}
  }else{
    if(n>2){if(v)p[j][0]=q[0];else if(hz)p[j][1]=q[1]}
    p[i]=q;
  }
  p=indLimpia(p);
  if(p.length===4){                                       // el tramo de en medio de una Z se queda entre las dos puntas
    var w=Math.abs(p[0][0]-p[1][0])<.6?1:0,lo=Math.min(p[0][w],p[3][w]),hi2=Math.max(p[0][w],p[3][w]);
    if(hi2-lo>10&&(p[1][w]<=lo||p[1][w]>=hi2))p[1][w]=p[2][w]=snapTo((lo+hi2)/2,5);
  }
  return p;
}
/* las puntas de otros cables que tocan lo que se va a mover ({id:1}) */
function indPega(ids){
  var P=[],R=[],out=[];
  (S.esq||[]).forEach(function(e){if(!ids[e.id])return;if(e.t==="linea")R.push(JSON.parse(JSON.stringify(e)));else P=P.concat(indPts(e))});
  if(!P.length&&!R.length)return out;
  function toca(q){
    var i,s;
    for(i=0;i<P.length;i++)if(Math.abs(P[i].x-q[0])<1.5&&Math.abs(P[i].y-q[1])<1.5)return"xy";
    for(i=0;i<R.length;i++){s=indSobre(R[i],q[0],q[1]);if(s)return s.h?"y":"x"}
    return"";
  }
  indCables().forEach(function(L){
    if(ids[L.id])return;
    var n=L.p.length,a=toca(L.p[0]),b=toca(L.p[n-1]),rl=null;if(!a&&!b)return;
    if(!(a&&b)){var z=a?L.p[n-1]:L.p[0];indCables().some(function(M){if(M===L||ids[M.id])return false;rl=indSobre(M,z[0],z[1]);return!!rl})}
    out.push({id:L.id,p:JSON.parse(JSON.stringify(L.p)),a:a,b:b,riel:rl});
  });
  return out;
}
/* cables en Z que van juntos (los tres de un motor): el tramo de en medio de cada uno a su altura, sin encimarse ni cruzarse */
function indAbre(L){
  var Z=L.filter(function(o){var p=o.p;return p.length===4&&Math.abs(p[0][0]-p[1][0])<.6&&Math.abs(p[1][1]-p[2][1])<.6}),G=[];
  Z.forEach(function(o){
    var w=o.p[3][0]-o.p[0][0],m=o.p[1][1],g=G.filter(function(q){return Math.abs(q.w-w)<1&&Math.abs(q.m-m)<=25})[0];
    if(g)g.L.push(o);else G.push({w:w,m:m,L:[o]});
  });
  G.forEach(function(g){
    var n=g.L.length,m=0;if(n<2)return;
    g.L.sort(function(a,b){return a.p[0][0]-b.p[0][0]});
    g.L.forEach(function(o){m+=o.p[1][1]/n});m=snapTo(m,5);
    var baja=g.L[0].p[3][1]>g.L[0].p[0][1]?1:-1,s=(g.w>0?-1:1)*baja;
    g.L.forEach(function(o,i){o.p[1][1]=o.p[2][1]=m+s*(i-(n-1)/2)*10});
  });
}
function indSigue(peg,dx,dy){
  var tocados=[];
  (peg||[]).forEach(function(q){
    var o=objOf("esq",q.id);if(!o)return;
    var ax=q.a.indexOf("x")>=0?dx:0,ay=q.a.indexOf("y")>=0?dy:0,bx=q.b.indexOf("x")>=0?dx:0,by=q.b.indexOf("y")>=0?dy:0,p=JSON.parse(JSON.stringify(q.p));
    if(q.a&&q.b&&ax===bx&&ay===by)p=p.map(function(z){return[r1(z[0]+ax),r1(z[1]+ay)]});
    else{
      if(ax||ay)p=indEstira(p,false,ax,ay,q.riel);
      if(bx||by)p=indEstira(p,true,bx,by,q.riel);
    }
    if(p.length>1){o.p=p;if(!(q.a&&q.b&&ax===bx&&ay===by))tocados.push(o)}
  });
  indAbre(tocados);
}
/* ---------- mover ---------- */
function indMoveStart(o,p){
  var d={kind:"esqmove",o:o,p0:p,s:JSON.parse(JSON.stringify(o)),peg:indPega(mapDe(o.id))};
  function mapDe(id){var m={};m[id]=1;return m}
  if(o.t==="linea"){
    /* un cable conectado no se arranca de sus bornes: se corre el tramo que se toca */
    var P=[],n=o.p.length,i,bd=1e9;
    S.esq.forEach(function(e){P=P.concat(indPts(e))});
    function enBorne(q){return P.some(function(z){return Math.abs(z.x-q[0])<1.5&&Math.abs(z.y-q[1])<1.5})}
    d.ea=enBorne(o.p[0]);d.eb=enBorne(o.p[n-1]);
    if(d.ea||d.eb){
      for(i=0;i<n-1;i++){var q=distSeg(p.x,p.y,o.p[i][0],o.p[i][1],o.p[i+1][0],o.p[i+1][1]);if(q.d<bd){bd=q.d;d.seg=i}}
      var a=o.p[d.seg],b=o.p[d.seg+1];d.v=Math.abs(a[0]-b[0])<.6;
      if(!d.v&&Math.abs(a[1]-b[1])>=.6)delete d.seg;
    }
  }
  return d;
}
function indMoveTo(d,p){
  var dx=p.x-d.p0.x,dy=p.y-d.p0.y,o=d.o,i,k;
  if(o.t==="marco")return;
  if(d.seg!=null){
    var q=JSON.parse(JSON.stringify(d.s.p));i=d.seg;k=d.v?0:1;
    if(i===0&&d.ea){q.unshift(q[0].slice());i=1}
    if(i===q.length-2&&d.eb)q.push(q[q.length-1].slice());
    var m=snapTo(d.v?dx:dy,10);q[i][k]+=m;q[i+1][k]+=m;
    q=indLimpia(q);if(q.length>1)o.p=q;
    return;
  }
  if(o.t==="simbolo"&&indMarco()){var c=indCentro(d.s.x+dx,d.s.y+dy);dx=c.x-d.s.x;dy=c.y-d.s.y}
  else if(indMarco()&&o.t!=="texto"){dx=snapTo(dx,10);dy=snapTo(dy,10)}
  else{dx=snapTo(dx,5);dy=snapTo(dy,5)}
  esqShift(o,d.s,dx,dy);indSigue(d.peg,dx,dy);
}
/* la punta de un cable: se pega al borne más cercano */
function indPuntaTo(d,p){
  var o=d.o,n=o.p.length,z;
  if(!d.s0)d.s0=JSON.parse(JSON.stringify(o.p));
  n=d.s0.length;
  if(d.i!==0&&d.i!==n-1)return false;
  z=indIman(p,o.id,16);
  if(!z.magnet&&!indMarco())return false;
  var q=d.s0[d.i],r=indEstira(d.s0,d.i!==0,z.x-q[0],z.y-q[1]);
  if(r.length>1)o.p=r;
  return true;
}
/* varias a la vez: con símbolos en la cuadrícula, el paso es de un cuadro entero */
function indPaso(dx,dy){
  if(!ms||!indMarco()||!ms.items.some(function(q){return q.kind==="esq"}))return null;
  var sim=msObjs().some(function(q){return q.o.t==="simbolo"});
  return sim?[snapTo(dx,IND_G.cw),snapTo(dy,IND_G.ch)]:[snapTo(dx,10),snapTo(dy,10)];
}

/* ---------- poner ---------- */
function indCableNuevo(p){
  p=indLimpia(p);if(p.length<2)return null;
  var o={t:"linea",id:newId("q"),p:p};
  if(IND.col)o.col=IND.col;if(IND.cal)o.cal=IND.cal;
  if(!S.esq)S.esq=[];
  /* el mismo camino ya tiene cable: no se pone otro encima, se queda el que hay (con el color o calibre nuevo) */
  var k=JSON.stringify(p),r=JSON.stringify(p.slice().reverse()),y=indCables().filter(function(L){var z=JSON.stringify(L.p);return z===k||z===r})[0];
  if(y){if(IND.col)y.col=IND.col;if(IND.cal)y.cal=IND.cal;return y}
  S.esq.push(o);return o;
}
/* un símbolo puesto sobre un cable vertical lo corta y queda en medio */
function indCorta(e){
  var P=indPts(e),hecho={};
  P.forEach(function(a,i){
    if(!a.d||a.d[1]!==-1)return;
    P.forEach(function(b,j){
      if(hecho[i]||!b.d||b.d[1]!==1||Math.abs(a.x-b.x)>.6)return;
      indCables().some(function(L){
        for(var s=0;s<L.p.length-1;s++){
          var u=L.p[s],v=L.p[s+1],baja=v[1]>u[1];
          if(Math.abs(u[0]-v[0])>.6||Math.abs(u[0]-a.x)>.6||Math.min(u[1],v[1])>a.y+.6||Math.max(u[1],v[1])<b.y-.6)continue;
          var ini=L.p.slice(0,s+1).concat([[a.x,baja?a.y:b.y]]),fin=[[a.x,baja?b.y:a.y]].concat(L.p.slice(s+1)),c=JSON.parse(JSON.stringify(L));
          ini=indLimpia(ini);fin=indLimpia(fin);
          S.esq=S.esq.filter(function(x){return x!==L});
          [ini,fin].forEach(function(p){if(p.length>1){var n=JSON.parse(JSON.stringify(c));n.id=newId("q");n.p=p;S.esq.push(n)}});
          hecho[i]=hecho[j]=1;return true;
        }
        return false;
      });
    });
  });
  return hecho;
}
/* se conecta solo con lo que quedó en línea, arriba y abajo, hasta con un cuadro vacío de por medio */
function indConecta(e){
  var MAX=130,P=indPts(e),n=0,C=indCables(),otros=[];
  if(e.rot)return 0;
  function libre(q){return!C.some(function(L){return[L.p[0],L.p[L.p.length-1]].some(function(z){return Math.abs(z[0]-q.x)<1.5&&Math.abs(z[1]-q.y)<1.5})})}
  S.esq.forEach(function(x){if(x!==e)indPts(x).forEach(function(q){otros.push(q)})});
  [-1,1].forEach(function(dir){
    var mios=P.filter(function(q){return q.d?q.d[1]===dir:true});
    mios.forEach(function(q,ix){
      if(!libre(q)&&q.d)return;
      var bd=MAX,to=null,rl=[];
      otros.forEach(function(z){var d=(z.y-q.y)*dir;if(Math.abs(z.x-q.x)<1&&d>=0&&d<bd&&(!z.d||z.d[1]===-dir)){bd=d;to=z}});
      C.forEach(function(L){for(var i=0;i<L.p.length-1;i++){
        var a=L.p[i],b=L.p[i+1],d=(a[1]-q.y)*dir;
        if(Math.abs(a[1]-b[1])<.6&&Math.abs(a[0]-b[0])>=200&&d>0&&d<MAX&&q.x>=Math.min(a[0],b[0])&&q.x<=Math.max(a[0],b[0]))rl.push({x:q.x,y:a[1],s:L.cable||"",d2:d});
      }});
      rl.sort(function(a,b){return a.d2-b.d2});
      /* tres polos con L1, L2 y L3: cada polo a la suya */
      if(rl.length&&(!to||rl[0].d2<bd)){
        var suya=mios.length>=3?rl.filter(function(z){return z.s==="L"+(ix+1)})[0]:null;
        to=suya||rl[0];
      }
      if(to&&to.d&&!libre(to))return;
      if(to&&Math.abs(to.y-q.y)>.6&&indCableNuevo([[q.x,q.y],[q.x,to.y]]))n++;
    });
  });
  return n;
}
function indPoner(k,p){
  var m=indMarco(),c=m?indCentro(p.x,p.y):{x:snapTo(p.x,10),y:snapTo(p.y,10)},d=ESQ_SIM[k];
  if(!S.esq)S.esq=[];
  if(IND_RIEL[k]){
    var x0=m?IND_G.x+10:60,x1=m?IND_G.x+IND_G.cw*IND_G.nc-10:PW-60;
    if(indCables().some(function(L){return Math.abs(L.p[0][1]-c.y)<1&&Math.abs(L.p[1][1]-c.y)<1&&Math.abs(L.p[1][0]-L.p[0][0])>=200})){toast("Ya hay una línea en esa fila");return null}
    IND_RIEL[k].r.forEach(function(q){var L=indCableNuevo([[x0,c.y+q[1]],[x1,c.y+q[1]]]);L.cable=q[0];L.grosor=2.4});
    commit();toast(indNombre(k)+" en la hoja","Deshacer",undo);return true;
  }
  if(S.esq.some(function(x){return x.t==="simbolo"&&Math.abs(x.x-c.x)<1&&Math.abs(x.y-c.y)<1})){toast("Ese cuadro ya tiene un símbolo");return null}
  var e={t:"simbolo",id:newId("q"),s:k,x:c.x,y:c.y};
  if(d.b)e.bornes=d.b.slice();
  if(m&&d.l)e.au=1;
  S.esq.push(e);
  var corto=indCorta(e);
  if(IND.auto||Object.keys(corto).length)indConecta(e);
  commit();
  var dn=d.hijo?indDuenos(d.hijo):null;
  if(dn&&dn.length){setTool("select");selectObj({kind:"esq",id:e.id});toast("Elige de quién es este contacto en «Es de»","Deshacer",undo)}
  else toast((objOf("esq",e.id).etiqueta||indNombre(k,1))+" puesto","Deshacer",undo);
  return e;
}
/* con la herramienta «Cable»: de un punto a otro. Entre dos símbolos de tres polos van los tres de una vez */
function indTraza(a,b){
  var n=0;
  function lado(q){return q.e&&q.d?indPts(q.e).filter(function(z){return z.d&&z.d[1]===q.d[1]&&z.d[0]===q.d[0]}):[]}
  var A=lado(a),B=lado(b);
  if(A.length>=3&&A.length===B.length&&a.e!==b.e)A.forEach(function(q,i){if(indCableNuevo(indRuta(q,B[i],(i-(A.length-1)/2)*(A[0].x<B[0].x?-10:10))))n++});
  else if(indCableNuevo(indRuta(a,b)))n=1;
  if(n){if(commit())toast(n===1?"Cable puesto":n+" cables puestos","Deshacer",undo);else toast("Ahí ya hay un cable")}
  return n;
}
function indPreview(d){
  var k=view.k;
  aroPunta(gOv,d.a.x,d.a.y,(d.a.magnet?9:6)/k,1/k);
  if(!d.b)return;
  var p=indRuta(d.a,d.b);
  if(p.length>1)el(gOv,"path",{d:"M"+p.map(function(q){return q[0]+" "+q[1]}).join("L"),fill:"none",stroke:SELC,"stroke-width":3/k,"stroke-linejoin":"round"});
  aroPunta(gOv,d.b.x,d.b.y,(d.b.magnet?9:6)/k,1/k);
}

/* ---------- nombres y referencias cruzadas ---------- */
/* todos los símbolos de las hojas con cuadrícula: [{e, n (número de hoja), i (hoja)}] */
function indTodos(){
  var out=[],n=0;
  hojaViews().forEach(function(v){var m=indMarco(v.esq);if(!m||m.v==="port")return;n++;v.esq.forEach(function(e){if(e.t==="simbolo")out.push({e:e,n:n,i:v.i,am:m.am||""})})});
  return out;
}
function indDuenos(letra){
  var L=indTodos().filter(function(q){return indDef(q.e).own&&q.e.etiqueta}),m=L.filter(function(q){return indDef(q.e).l===letra});
  return m.concat(L.filter(function(q){return m.indexOf(q)<0}));
}
/* antes de guardar cada cambio (commit): pone los nombres que salen del lugar */
function indNombres(){
  if(!S.esq&&!S.hojas)return;
  var T=indTodos(),usado={},porId={};if(!T.length)return;
  T.forEach(function(q){porId[q.e.id]=q;if(q.e.etiqueta&&!q.e.au&&!q.e.de)usado[q.e.etiqueta]=1});
  T.filter(function(q){return q.e.au&&!indDef(q.e).hijo}).sort(function(a,b){return a.n-b.n||a.e.y-b.e.y||a.e.x-b.e.x}).forEach(function(q){
    var l=indDef(q.e).l;if(!l){delete q.e.au;return}
    var g=indLugar(q.n,q.e),nm=l+g.slice(0,-1),k=2;
    if(usado[nm])nm=l+g;
    while(usado[nm])nm=l+g+(k++);
    usado[nm]=1;q.e.etiqueta=nm;
  });
  T.forEach(function(q){if(!q.e.de)return;var o=porId[q.e.de];if(o&&o.e.etiqueta)q.e.etiqueta=o.e.etiqueta;else delete q.e.de});
}
/* {id: [renglones]} de las referencias que van junto a cada símbolo de la hoja abierta */
function indRefs(){
  var R={};if(!indMarco())return R;
  var T=indTodos(),D={},H={},V={},Z={};
  T.forEach(function(q){
    var d=indDef(q.e),t=q.e.etiqueta;if(!t)return;
    if(d.hijo)(H[t]=H[t]||[]).push(q);else if(d.own)D[t]=D[t]||q;
    if(q.e.s==="ref_va")(V[t]=V[t]||[]).push(q);if(q.e.s==="ref_viene")(Z[t]=Z[t]||[]).push(q);
  });
  S.esq.forEach(function(e){
    if(e.t!=="simbolo"||e.ref||!e.etiqueta)return;
    var d=indDef(e),t=e.etiqueta,L;
    if(d.hijo&&D[t])R[e.id]=["/"+indLugar(D[t].n,D[t].e)];
    else if(d.own&&H[t]){
      L=H[t].map(function(q){return(/_nc$/.test(q.e.s)?trP("NC"):(q.e.s==="contactor3"?"3P":(q.e.s==="contactor2"?"2P":trP("NA"))))+" /"+indLugar(q.n,q.e)});
      R[e.id]=L.length>4?L.slice(0,3).concat("+ "+(L.length-3)+" "+trP("más")):L;
    }else if(e.s==="ref_va"&&Z[t])R[e.id]=Z[t].slice(0,3).map(function(q){return"→ /"+indLugar(q.n,q.e)});
    else if(e.s==="ref_viene"&&V[t])R[e.id]=V[t].slice(0,3).map(function(q){return"← /"+indLugar(q.n,q.e)});
  });
  return R;
}
/* ---------- la etiqueta de qué es cada cosa ----------
   Lo que se escribió en «Qué es» (o.que); si no, lo usual del símbolo. «-» la quita. Los contactos se reconocen por su nombre y los motores ya traen su equipo abajo. Las bobinas tampoco: debajo de su nombre van sus contactos. */
var IND_QUE={pulsador_na:"Marcha",pulsador_nc:"Paro",paro:"Paro emergencia",lampara:"Piloto",guardamotor:"Guardamotor",fusible:"Fusible",sensor:"Sensor",sensor3:"Sensor",variador:"Variador",final_na:"Final de carrera",final_nc:"Final de carrera"};
function indQueNormal(e){
  var d=indDef(e);
  if(d.hijo||d.l==="M"||d.l===""||/^(contacto_|bobina|borne$|tierra$|referencia$|ref_|motor)/.test(e.s))return"";
  return IND_QUE[e.s]||d.s||"";
}
function indQue(e){return e.que?(e.que==="-"?"":e.que):trP(indQueNormal(e))}
/* en renglones de hasta 12 letras, para que no se meta en la columna de al lado */
function indQueRenglones(e){
  var m=indMarco(),a=ampTexto(e,m&&m.am||""),t=indQue(e),L=[];if(/^motor/.test(e.s))return L;
  t=(t+(a?" "+a.replace(" A","\u00a0A"):"")).trim();if(!t)return L;
  t.split(/ +/).forEach(function(w){var u=L.length?L[L.length-1]+" "+w:w;if(L.length&&u.length<=12)L[L.length-1]=u;else L.push(w)});
  return L.slice(0,lgModo().length>2?5:3);
}
function indMedio(e){var w=indDef(e).w||0;return Math.max(15,w+6)}
/* lo que va encima del esquema: referencias y el punto donde un cable se une a otro */
function indExtras(g,lista){
  if(!indMarco())return;
  var R=indRefs(),C=indCables(),ve={};lista.forEach(function(e){ve[e.id]=1});
  lista.forEach(function(e){if(R[e.id])R[e.id].forEach(function(s,i){tx(g,e.x+indMedio(e),e.y+14+i*10,s,{size:10,fill:INK,jit:0})});if(e.t==="simbolo")gabLetreros(e).forEach(function(q){tx(g,q[0],q[1],q[2],{size:12,fill:INK,jit:0,anchor:q[3]||"middle"})})});
  gabBorneDibuja(g,lista);
  C.forEach(function(L){
    if(!ve[L.id])return;
    [L.p[0],L.p[L.p.length-1]].forEach(function(q){
      var n=0;
      C.forEach(function(M){if(M===L)return;var s=indSobre(M,q[0],q[1]);if(!s)return;var u=M.p[0],v=M.p[M.p.length-1],punta=[u,v].some(function(z){return Math.abs(z[0]-q[0])<1.5&&Math.abs(z[1]-q[1])<1.5});n+=punta?1:2});
      if(n>=2)el(g,"circle",{cx:q[0],cy:q[1],r:3.2,fill:INK});
    });
  });
}

/* ---------- la tarjeta ---------- */
function indSel(box,rotulo,ops,val,fn){
  var s=h("select",{"aria-label":rotulo});
  ops.forEach(function(q){var o=h("option",{value:q[0],text:q[1]});if(q[0]===val)o.selected=true;s.appendChild(o)});
  s.addEventListener("change",function(){fn(s.value)});
  box.appendChild(h("label",{class:"f"},[rotulo,s]));return s;
}
function indSelColor(box,val,fn){return indSel(box,"Color",[["","Sin color"]].concat(Object.keys(IND_COL).map(function(k){return[k,IND_COL[k][0]]})),val||"",fn)}
function indSelCal(box,val,fn){var L=IND_CAL.slice();if(val&&L.indexOf(val)<0)L.unshift(val);return indSel(box,"Calibre",[["","Sin calibre"]].concat(L.map(function(k){return[k,k]})),val||"",fn)}
function indPon(o,k,v){if(v)o[k]=v;else delete o[k]}
/* un símbolo: su nombre (automático si se deja vacío) y de quién es el contacto */
function indInspSim(box,o){
  var d=indDef(o);
  if(d.hijo&&indMarco()){
    var L=indDuenos(d.hijo),vis={},ops=[["","Elegir…"]];
    L.forEach(function(q){if(!vis[q.e.id]){vis[q.e.id]=1;ops.push([q.e.id,q.e.etiqueta+" · /"+indLugar(q.n,q.e)])}});
    indSel(box,"Es de",ops,o.de||"",function(v){
      var c=selObj();if(!c)return;
      if(!v){delete c.de;delete c.etiqueta;commit();return}
      c.de=v;
      /* el número de borne sigue a los contactos que ya tiene: 13-14, 23-24… y 21-22, 31-32… */
      if(c.s==="contacto_na"||c.s==="contacto_nc"){
        var us={},i,f=c.s==="contacto_na"?["3","4"]:["1","2"];
        indTodos().forEach(function(q){if(q.e!==c&&q.e.de===v&&q.e.bornes)us[String(q.e.bornes[0]).charAt(0)]=1});
        for(i=c.s==="contacto_na"?1:2;i<9&&us[i];i++);
        c.bornes=[i+f[0],i+f[1]];
      }
      commit();
    });
  }
  var inp=h("input",{type:"text",class:"wide","aria-label":"Nombre",maxlength:"40",placeholder:d.l?"automático":""});inp.value=o.etiqueta||"";
  inp.addEventListener("change",function(){
    var c=selObj();if(!c)return;var v=inp.value.trim();
    if(v===(c.etiqueta||""))return;
    delete c.au;delete c.de;
    if(v)c.etiqueta=v;else{delete c.etiqueta;if(d.l&&indMarco())c.au=1}
    commit();
  });
  box.appendChild(h("label",{class:"f"},["Nombre",inp]));
  if(!indMarco())return;
  var q=h("input",{type:"text",class:"wide","aria-label":"Qué es",maxlength:"30",placeholder:indQueNormal(o)||"Nivel del tanque, Marcha banda…"});q.value=o.que||"";
  q.addEventListener("change",function(){
    var c=selObj();if(!c)return;var v=q.value.trim();if(v===(c.que||""))return;
    if(v)c.que=v;else delete c.que;
    commit();
  });
  box.appendChild(h("label",{class:"f"},["Qué es (etiqueta)",q]));
  if(!AMP_SIM.test(o.s))return;
  var sug=ampSugiere(o,indMarco().am||""),am=h("input",{type:"text",class:"wide","aria-label":"Amperios",maxlength:"16",placeholder:sug?"sugerido: "+sug+" A":"ej. 20"});am.value=o.amp||"";
  am.addEventListener("change",function(){
    var c=selObj();if(!c)return;var v=am.value.trim().replace(/\s*A$/i,"");if(v===(c.amp||""))return;
    if(v)c.amp=v;else delete c.amp;
    commit();
  });
  box.appendChild(h("label",{class:"f"},["Amperios",am]));
}
function indInspCable(box,o){
  indSelColor(box,o.col,function(v){var c=selObj();if(c){indPon(c,"col",v);IND.col=v;indSave();commit()}});
  indSelCal(box,o.cal,function(v){var c=selObj();if(c){indPon(c,"cal",v);IND.cal=v;indSave();commit()}});
}
/* varias elegidas: color y calibre de todos los cables a la vez */
function indInspVarios(box){
  function cab(){return msObjs().filter(function(q){return q.kind==="esq"&&q.o.t==="linea"}).map(function(q){return q.o})}
  var L=cab();if(!L.length)return;
  function igual(k){var v=L[0][k]||"";return L.every(function(c){return(c[k]||"")===v})?v:""}
  indSelColor(box,igual("col"),function(v){cab().forEach(function(c){indPon(c,"col",v)});commit()});
  indSelCal(box,igual("cal"),function(v){cab().forEach(function(c){indPon(c,"cal",v)});commit()});
}
/* mientras se pone: qué se está poniendo y cómo */
function indInspTool(box){
  var k=indKey();if(k==="sim"){simiPanel(box);return}
  box.hidden=false;box.classList.add("tool");
  box.appendChild(h("div",{class:"ti"},[h("span",{text:indNombre(k)}),h("i",{text:k==="cable"?"arrastra de un borne a otro":(IND_RIEL[k]?"toca la fila":"toca el cuadro")})]));
  indSelColor(box,IND.col,function(v){IND.col=v;indSave()});
  indSelCal(box,IND.cal,function(v){IND.cal=v;indSave()});
  if(k!=="cable"&&!IND_RIEL[k])box.appendChild(mkTog("Conectar solo",!!IND.auto,function(){IND.auto=IND.auto?0:1;indSave();renderInsp()},"Poner los cables solos con lo que quede en línea arriba y abajo"));
  box.appendChild(mkBtn("Otro símbolo","mini",indOpen,"Buscar otro símbolo"));
  box.appendChild(mkBtn("Listo","on",function(){setTool("select")},"Terminar"));
}

/* ---------- el buscador de símbolos ---------- */
function indItems(){
  var L=[];
  IND_GRUPOS.forEach(function(g){g[1].forEach(function(k){L.push({k:k,g:g[0],n:ESQ_SIM[k].n,s:ESQ_SIM[k].k||""})})});
  L.push({k:"cable",g:"Conexión",n:"Cable",s:"alambre conductor linea conectar"});
  Object.keys(IND_RIEL).forEach(function(k){L.push({k:k,g:"Conexión",n:IND_RIEL[k].n,s:IND_RIEL[k].k})});
  return L;
}
function indBusca(q){
  var t=mpToks(q),L=indItems();if(!t.length)return L;
  return L.map(function(x,i){var a=mpNorm(x.n),b=a+" "+mpNorm(x.g+" "+x.s);return{x:x,i:i,r:mpHas(a,t)?0:(mpHas(b,t)?1:-1)}}).filter(function(o){return o.r>=0}).sort(function(a,b){return a.r-b.r||a.i-b.i}).map(function(o){return o.x});
}
function indPick(root){
  var body=h("div",{class:"sdb"}),inp=h("input",{type:"text",class:"mpi",placeholder:"Buscar: contactor, motor, paro, variador…","aria-label":"Buscar un símbolo industrial",autocomplete:"off",autocapitalize:"off",spellcheck:"false",enterkeyhint:"search"}),L=[];
  function pon(k){sdExit();indArm(k)}
  function carta(x){
    var b=h("button",{type:"button",class:"sdcard","data-i":x.k,"aria-label":x.n});
    b.innerHTML=indIcono(x.k);b.firstChild.setAttribute("class","sdth");
    b.appendChild(h("span",{class:"n",text:indNombre(x.k,1)}));b.appendChild(h("small",{text:x.n}));
    b.addEventListener("click",function(){pon(x.k)});return b;
  }
  function pinta(){
    body.textContent="";L=indBusca(inp.value);
    var gs=[];L.forEach(function(x){if(gs.indexOf(x.g)<0)gs.push(x.g)});
    if(!L.length)body.appendChild(h("p",{class:"sdi",text:"No hay símbolos con «"+inp.value+"». Prueba con otra palabra: contactor, térmico, sensor…"}));
    gs.forEach(function(g){
      body.appendChild(h("div",{class:"sec",text:g}));
      var gr=h("div",{class:"sdgrid"});L.forEach(function(x){if(x.g===g)gr.appendChild(carta(x))});body.appendChild(gr);
    });
    body.scrollTop=0;
  }
  root.appendChild(sdHead("Símbolos industriales",{back:sdExit,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(h("div",{class:"mpq"},[h("div",{class:"mpf"},[inp])]));
  root.appendChild(body);
  inp.addEventListener("input",pinta);
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();if(L.length&&inp.value.trim())pon(L[0].k)}else if(ev.key==="Escape"){ev.preventDefault();ev.stopPropagation();sdExit()}});
  pinta();
  if(mpKb())try{inp.focus()}catch(_){}
}
function indOpen(){SDG.stack=[];sdGo(indPick)}

/* ---------- para el visor de máquinas: lo que ese visor no conoce va como dibujo ---------- */
/* la cuadrícula va en líneas y textos (mk:1) y los símbolos nuevos como piezas; al volver a abrir el archivo aquí se reconocen */
function indAlVisor(v){
  var antes=S,out=[];
  try{
    S=viewHoja(v.i);
    var R=indRefs();
    (v.esq||[]).forEach(function(e){
      if(e.t==="marco"){
        indMarcoTrazos(e).forEach(function(q,i){
          if(q.k==="c"){var cp=[];for(var z=0;z<=16;z++)cp.push([r1(q.x+q.r*Math.cos(z*Math.PI/8)),r1(q.y+q.r*Math.sin(z*Math.PI/8))]);out.push({t:"linea",p:cp,grosor:q.w,mk:1});return}
          if(q.k==="t"){var t={t:"texto",x:q.x,y:q.y,s:q.s,tam:q.size,mk:1};if(q.an!=="start")t.ancla=q.an;if(q.mano)t.letra="mano";if(q.rot)t.rot=q.rot;out.push(t)}
          else if(!i){var mr={t:"rect",x:q.pts[0][0],y:q.pts[0][1],w:q.pts[2][0]-q.pts[0][0],h:q.pts[2][1]-q.pts[0][1],marco:1};if(e.am)mr.am=e.am;if(e.v){mr.v=e.v;if(e.pg)mr.pg=e.pg}out.push(mr)}
          else out.push({t:"linea",p:q.cerrado?q.pts.concat([q.pts[0]]):q.pts,grosor:q.w,mk:1});
        });
        return;
      }
      var c=JSON.parse(JSON.stringify(e));delete c.id;delete c.g;delete c.ly;delete c.de;
      if(c.t==="simbolo"&&ESQ_SIM[c.s].nuevo){c.t="pieza";c.w=80;c.h=80}
      if(R[e.id])R[e.id].forEach(function(s,i){out.push({t:"texto",x:e.x+indMedio(e),y:e.y+14+i*10,s:s,tam:10,mk:1})});
      if(c.t!=="linea")gabLetreros(e).forEach(function(q){out.push({t:"texto",x:q[0],y:q[1],s:q[2],tam:12,ancla:q[3]||"middle",mk:1})});
      out.push(c);
    });
  }finally{S=antes}
  return out;
}
function indSimbolos(M,planos){
  var us={};
  planos.forEach(function(p){p.dibujo.elementos.forEach(function(e){if(e.t==="pieza"&&ESQ_SIM[e.s])us[e.s]=1})});
  Object.keys(us).forEach(function(k){
    if(!M.simbolos||typeof M.simbolos!=="object")M.simbolos={};
    M.simbolos[k]={formas:ESQ_SIM[k].f.map(function(q){
      if(q[0]==="l"||q[0]==="d")return{t:"linea",x1:q[1]/80,y1:q[2]/80,x2:q[3]/80,y2:q[4]/80};
      if(q[0]==="c")return{t:"elipse",cx:q[1]/80,cy:q[2]/80,rx:q[3]/80,ry:q[3]/80};
      if(q[0]==="p")return{t:"poli",p:q[1].map(function(z){return[z[0]/80,z[1]/80]}),c:q[2]?1:0};
      return{t:"texto",x:q[1]/80,y:q[2]/80,s:q[3],tam:q[4]/80};
    })};
  });
  return M;
}
