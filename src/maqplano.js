/* ================= EL PLANO COMPLETO DE UNA MÁQUINA: todas las hojas, armadas desde su JSON =================
   maqPlanoCompleto(M) devuelve los planos «esquema» en el orden de un plano industrial:
     partes y gabinetes · ficha de la máquina · entradas y salidas · tarjetas por gabinete · unifilar (por completar)
     · programa en escalera · HMI y botones (por completar) · fallas · seguimiento · lista de materiales.
   Solo usa lo que dicen los datos: lo que el JSON no trae (medidas, calibres, HMI) queda escrito como PENDIENTE. */
var MP_HOJAS_MAX=80,MP_PISO=690;        // MP_PISO: hasta dónde se dibuja sin tocar el cajetín

/* ---------- una hoja que se va llenando ---------- */
function mpHoja(M,id,titulo,sub){
  var H={id:id,titulo:titulo,w:1100,h:800,els:[],sub:sub||"Hecha sola desde los datos: revisar contra la máquina"};
  H.l=function(pts,o){H.els.push(Object.assign({t:"linea",p:pts},o||{}))};
  H.t=function(x,y,s,tam,o){H.els.push(Object.assign({t:"texto",x:x,y:y,s:String(s),tam:tam||14},o||{}))};
  H.r=function(x,y,w,h,o){H.els.push(Object.assign({t:"rect",x:x,y:y,w:w,h:h},o||{}))};
  H.cab=function(s,s2){H.t(70,64,s,30,{letra:"mano"});if(s2)H.t(70,88,s2,13)};
  H.fin=function(){
    var nom=(M.maquina&&(M.maquina.nombre||M.maquina.id))||"Máquina";
    H.r(H.w-460,H.h-72,380,56);
    H.t(H.w-448,H.h-48,mpCorta(nom+" · "+titulo,19,356,1),19,{letra:"mano"});
    H.t(H.w-448,H.h-26,H.sub,11);
    return{id:H.id,titulo:H.titulo,tipo:"esquema",modulos:[],dibujo:{ancho:H.w,alto:H.h,estilo:"mano",papel:"renglones",elementos:H.els}};
  };
  return H;
}
/* texto en renglones que quepan en un ancho; y texto cortado con «…» */
function mpRenglones(s,tam,ancho){
  var out=[];
  String(s==null?"":s).split("\n").forEach(function(par){
    var r="";
    par.split(/\s+/).forEach(function(w){
      while(textW(w,tam)>ancho&&w.length>4){var n=w.length;while(n>4&&textW(w.slice(0,n),tam)>ancho)n--;if(r){out.push(r);r=""}out.push(w.slice(0,n));w=w.slice(n)}
      var q=r?r+" "+w:w;
      if(r&&textW(q,tam)>ancho){out.push(r);r=w}else r=q;
    });
    out.push(r);
  });
  return out;
}
function mpCorta(s,tam,ancho,mano){
  s=String(s==null?"":s);if(textW(s,tam,!!mano)<=ancho)return s;
  while(s.length>1&&textW(s+"…",tam,!!mano)>ancho)s=s.slice(0,-1);
  return s.trim()+"…";
}
/* una tabla que sigue en otra hoja cuando no cabe; cols: [[título, ancho]…]. Devuelve las hojas ya terminadas */
function mpTabla(M,id,titulo,sub,cols,filas,o){
  o=o||{};
  var tam=o.tam||13,hojas=[],W=0,H,y,y0;cols.forEach(function(c){W+=c[1]});
  function cierra(){var x=70;H.l([[x,y0],[x,y]]);cols.forEach(function(c){x+=c[1];H.l([[x,y0],[x,y]])});hojas.push(H)}
  function abre(){
    H=mpHoja(M,id,titulo,o.pie);H.cab(titulo,sub);y=y0=108;
    H.l([[70,y],[70+W,y]],{grosor:2.2});
    var x=70;cols.forEach(function(c){H.t(x+6,y+20,c[0],15,{letra:"mano"});x+=c[1]});
    y+=28;H.l([[70,y],[70+W,y]],{grosor:2.2});
  }
  abre();
  filas.forEach(function(f){
    var cel=f.map(function(c,i){var r=mpRenglones(c,tam,cols[i][1]-12);if(r.length>5){r=r.slice(0,5);r[4]=mpCorta(r[4]+" …",tam,cols[i][1]-12)}return r});
    var n=1;cel.forEach(function(r){n=Math.max(n,r.length)});
    var alto=Math.max(o.alto||26,10+n*(tam+4));
    if(y+alto>MP_PISO){if(o.max&&hojas.length+1>=o.max){o.corto=1;return}cierra();abre()}
    if(o.corto)return;
    var x=70;cel.forEach(function(r,i){r.forEach(function(s,j){if(s)H.t(x+6,y+tam+4+j*(tam+4),s,tam)});x+=cols[i][1]});
    y+=alto;H.l([[70,y],[70+W,y]]);
    if(!o.corto)o.puestas=(o.puestas||0)+1;
  });
  cierra();
  if(o.nota)H.t(70,MP_PISO+30,o.nota(o.puestas||0),13);
  var n=hojas.length;
  return hojas.map(function(q,i){if(n>1){q.id=id+"-"+(i+1);q.titulo=titulo+" "+(i+1)+"/"+n}return q.fin()});
}

/* ---------- datos que salen del JSON ---------- */
function mpNombre(M,k){var s=(M.senales||{})[k];return(s&&s.nombre)||""}
function mpTipo(M,k){var s=(M.senales||{})[k];return(s&&s.tipo)||""}
/* las señales de una condición, sin repetir */
function mpSenales(e,out){
  out=out||[];
  if(!Array.isArray(e))return out;
  if(e[0]==="sen"){if(out.indexOf(e[1])<0)out.push(e[1])}
  else if(e[0]==="cmp")e.slice(2).forEach(function(q){if(Array.isArray(q))mpSenales(q,out);else if(!/^-?[\d.]+$/.test(q)&&out.indexOf(q)<0)out.push(String(q))});
  else e.slice(1).forEach(function(q){if(Array.isArray(q)&&(e[0]==="y"||e[0]==="o"))q.forEach(function(z){mpSenales(z,out)});else mpSenales(q,out)});
  return out;
}
/* gabinetes: módulos juntos por ubicación, en el orden del nodo de red */
function mpGabinetes(M){
  var g={},ord=[];
  (M.modulos||[]).forEach(function(m){
    if(!m)return;var u=m.ubicacion||"Ubicación sin anotar";
    if(!g[u]){g[u]={n:u,mods:[],nodo:1e9};ord.push(g[u])}
    g[u].mods.push(m);if(m.nodo!=null)g[u].nodo=Math.min(g[u].nodo,m.nodo);
  });
  return ord.map(function(q,i){q.i=i;return q}).sort(function(a,b){return a.nodo-b.nodo||a.i-b.i});
}
function mpCuenta(M,tipo){var n=0,s=M.senales||{};Object.keys(s).forEach(function(k){if(s[k]&&s[k].tipo===tipo&&!s[k].reserva)n++});return n}

/* ---------- programa en escalera ---------- */
var MP_NO={"=":"<>","==":"<>","<>":"=","!=":"=","≠":"=","<":">=",">":"<=","<=":">",">=":"<"};
/* pasa los NO hasta los contactos: NO(A Y B) = NO A O NO B */
function mpEscalera(e,neg){
  if(!Array.isArray(e))return{k:"caja",s:String(e),neg:neg};
  var op=e[0];
  if(op==="sen")return{k:"c",sen:e[1],neg:!!neg};
  if(op==="no")return mpEscalera(e[1],!neg);
  if(op==="V"||op==="F")return(op==="V")!==!!neg?{k:"y",h:[]}:{k:"caja",s:"nunca"};
  if((op==="y"||op==="o")&&Array.isArray(e[1])){
    var t=(op==="y")!==!!neg?"y":"o",hh=[];
    e[1].forEach(function(q){var n=mpEscalera(q,neg);if(n.k===t)hh=hh.concat(n.h);else hh.push(n)});
    return hh.length===1?hh[0]:{k:t,h:hh};
  }
  if(op==="cmp"){var o2=neg?MP_NO[e[1]]:e[1];if(o2)return{k:"caja",s:mpVal(e[2])+" "+o2+" "+mpVal(e[3])}}
  if((op==="sube"||op==="baja")&&Array.isArray(e[1])&&e[1][0]==="sen")return{k:"caja",s:(neg?"NO ":"")+(op==="sube"?"↑ ":"↓ ")+e[1][1],sen:e[1][1]};
  return{k:"caja",s:(neg?"NO ":"")+mpVal(e)};
}
function mpVal(v){
  if(!Array.isArray(v))return String(v);
  if(v[0]==="sen"||v[0]==="ref"||v[0]==="nota")return String(v[1]);
  if(v[0]==="op")return mpVal(v[2])+" "+v[1]+" "+mpVal(v[3]);
  if(v[0]==="y"||v[0]==="o")return"("+(v[1]||[]).map(mpVal).join(v[0]==="y"?" Y ":" O ")+")";
  if(v[0]==="no")return"NO "+mpVal(v[1]);
  if(v[0]==="sube"||v[0]==="baja")return(v[0]==="sube"?"↑ ":"↓ ")+mpVal(v[1]);
  return(v[0]==="fn"?v[1]:v[0])+"("+v.slice(v[0]==="fn"?2:1).map(mpVal).join(", ")+")";
}
var MP_CW=112,MP_CH=76;
function mpMide(n){
  if(n.k==="y"){n.w=0;n.a=MP_CH;n.h.forEach(function(q){mpMide(q);n.w+=q.w;n.a=Math.max(n.a,q.a)})}
  else if(n.k==="o"){n.w=0;n.a=0;n.h.forEach(function(q){mpMide(q);n.w=Math.max(n.w,q.w);n.a+=q.a});n.w+=16}
  else{n.w=MP_CW;n.a=MP_CH}
  return n;
}
function mpPon(H,M,n,x,y){
  if(n.k==="y"){n.h.forEach(function(q){mpPon(H,M,q,x,y);x+=q.w});return}
  if(n.k==="o"){
    var yy=y,ult=y;
    n.h.forEach(function(q){
      H.l([[x,yy],[x+8,yy]]);mpPon(H,M,q,x+8,yy);H.l([[x+8+q.w,yy],[x+n.w,yy]]);
      ult=yy;yy+=q.a;
    });
    if(ult>y){H.l([[x,y],[x,ult]]);H.l([[x+n.w,y],[x+n.w,ult]])}
    return;
  }
  var cx=x+MP_CW/2;
  if(n.k==="caja"){
    H.l([[x,y],[x+6,y]]);H.r(x+6,y-14,MP_CW-12,28);H.l([[x+MP_CW-6,y],[x+MP_CW,y]]);
    H.t(cx,y+4,mpCorta(n.s,11,MP_CW-18),11,{ancla:"middle",senal:n.sen||""});return;
  }
  H.l([[x,y],[cx-20,y]]);H.els.push({t:"simbolo",s:n.neg?"contacto_nc":"contacto_na",x:cx,y:y,rot:270,senal:n.sen});H.l([[cx+20,y],[x+MP_CW,y]]);
  H.t(cx,y-19,mpCorta(n.sen,12,MP_CW-6),12,{ancla:"middle",senal:n.sen});
  mpRenglones(mpNombre(M,n.sen),9.5,MP_CW-10).slice(0,2).forEach(function(s,i,a){H.t(cx,y+25+i*11,i===1?mpCorta(s,9.5,MP_CW-10):s,9.5,{ancla:"middle"})});
}
var MP_LETRA={bobina:"",set:"S",reset:"R"};
/* un renglón por cada línea del programa que escribe una salida física */
function mpPrograma(M,max){
  var L=M.logica||{},sen=M.senales||{},mods={},sals,hojas=[],H=null,y=0,puestas=0,fuera=0,rengl=[];
  (M.modulos||[]).forEach(function(m){if(m)mods[m.id]=m});
  sals=Object.keys(sen).filter(function(k){var s=sen[k];return s&&s.tipo==="DO"&&Array.isArray(L[k])&&!(mods[s.modulo]&&MAQ_SIN_CABLES.test(mods[s.modulo].modelo||""))});
  sals.forEach(function(k){
    var rs=L[k].filter(function(r){return r&&r.expr&&MP_LETRA[r.tipo]!==undefined}).map(function(r){
      return{k:k,r:r,n:mpMide(mpEscalera(r.si?["y",[r.si,r.expr]]:r.expr,false))};
    });
    if(!rs.length)return;
    if(rs.some(function(q){return q.n.w>3000||q.n.a>2800})){fuera++;return}
    rengl.push(rs);
  });
  function nueva(){H=mpHoja(M,"programa","Programa (escalera)","Sale de la lógica del JSON: confirmar en el programa del PLC");H.cab("Programa en escalera");H.y1=0;y=150;hojas.push(H);H.rs=[]}
  /* primero se reparten los renglones en hojas; el ancho de cada hoja es el del renglón más largo */
  for(var i=0;i<rengl.length;i++){
    var a=0;rengl[i].forEach(function(q){a+=q.n.a+34});
    if(!H||(H.rs.length&&y+a>MP_PISO)){if(hojas.length>=max)break;nueva()}
    rengl[i].forEach(function(q){q.y=y;H.rs.push(q);y+=q.n.a+34;H.w=Math.max(H.w,Math.ceil(q.n.w)+330)});
    H.h=Math.max(H.h,y+90);puestas++;
  }
  hojas.forEach(function(H){
    var der=H.w-60,abajo=H.h-110;
    H.l([[60,110],[60,abajo]],{grosor:2.4});H.l([[der,110],[der,abajo]],{grosor:2.4});
    H.rs.forEach(function(q){
      H.t(70,q.y-34,mpCorta(q.k+"  "+mpNombre(M,q.k),15,500,1),15,{letra:"mano",senal:q.k});
      H.t(der-8,q.y-34,mpCorta(q.r.donde||"",11,300),11,{ancla:"end"});
      H.l([[60,q.y],[70,q.y]]);mpPon(H,M,q.n,70,q.y);H.l([[70+q.n.w,q.y],[der-90,q.y]]);
      H.els.push({t:"simbolo",s:"bobina",x:der-70,y:q.y,rot:270,senal:q.k});H.l([[der-50,q.y],[der,q.y]]);
      if(MP_LETRA[q.r.tipo])H.t(der-70,q.y+5,MP_LETRA[q.r.tipo],14,{ancla:"middle",color:"rojo"});
      H.t(der-70,q.y+27,mpCorta(q.k,11,130),11,{ancla:"middle",senal:q.k});
    });
  });
  var tot=rengl.length+fuera;
  if(hojas.length)hojas[hojas.length-1].t(70,hojas[hojas.length-1].h-48,puestas<tot?"Aquí van "+puestas+" de "+tot+" salidas con programa. Las demás están en el visor.":"Van las "+tot+" salidas con programa.",13);
  return hojas.map(function(q,i){if(hojas.length>1){q.id="programa-"+(i+1);q.titulo="Programa "+(i+1)+"/"+hojas.length}return q.fin()});
}

/* ---------- las demás hojas ---------- */
function mpPartes(M){
  var H=mpHoja(M,"partes","Partes y gabinetes","Sin escala: cada recuadro es un gabinete o una tarjeta del PLC"),g=mpGabinetes(M),n=g.length;
  H.cab("Partes y gabinetes",n+(n===1?" ubicación":" ubicaciones")+" con módulos de entradas y salidas, según los datos de la máquina");
  var col=n<=6?3:4,an=(960-(col-1)*20)/col,filas=Math.ceil(n/col),al=Math.min(150,(520-(filas-1)*18)/Math.max(filas,1));
  g.slice(0,24).forEach(function(q,i){
    var x=70+(i%col)*(an+20),y=112+Math.floor(i/col)*(al+18),r=mpRenglones(q.n,16,an-20).slice(0,2),c={},nm=0,sen=M.senales||{},ids={};
    q.mods.forEach(function(m){ids[m.id]=1});
    Object.keys(sen).forEach(function(k){var s=sen[k];if(s&&ids[s.modulo]&&!s.reserva&&/^[DA][IO]$/.test(s.tipo||"")){c[s.tipo]=(c[s.tipo]||0)+1;nm++}});
    H.r(x,y,an,al);r.forEach(function(s,j){H.t(x+10,y+22+j*18,s,16,{letra:"mano"})});
    var yy=y+22+r.length*18,l=[(q.nodo<1e9?"Nodo "+q.nodo+" · ":"")+q.mods.length+(q.mods.length===1?" módulo":" módulos"),Object.keys(c).sort().map(function(t){return c[t]+" "+t}).join(" · ")]
      .concat(mpRenglones(q.mods.map(function(m){return m.etiqueta||m.id}).join(", "),11,an-20));
    l.forEach(function(s,j){if(s&&yy+j*15<y+al-4)H.t(x+10,yy+j*15,s,j<2?12:11)});
  });
  H.t(70,MP_PISO+14,"PENDIENTE: la planta con medidas. Mide la máquina y sus gabinetes en sitio y dibújalos en una hoja nueva.",14,{color:"rojo"});
  return[H.fin()];
}
function mpFicha(M){
  var m=M.maquina||{},H=mpHoja(M,"maquina","Máquina","Datos del archivo de la máquina"),y=100;
  H.cab(m.nombre||m.id||"Máquina");
  function par(s,tam,x,an){mpRenglones(s,tam,an).forEach(function(r){if(y<MP_PISO){H.t(x,y,r,tam);y+=tam+6}})}
  if(m.descripcion)par(m.descripcion,15,70,960);
  y+=12;
  [["PLC",m.plc],["Programa",m.fuente_programa],["Planos",m.fuente_planos],["Entradas digitales",mpCuenta(M,"DI")],["Salidas digitales",mpCuenta(M,"DO")],
   ["Analógicas",mpCuenta(M,"AI")+mpCuenta(M,"AO")],["Módulos",(M.modulos||[]).length],["Señales con programa",Object.keys(M.logica||{}).length],["Fallas anotadas",(M.fallas||[]).length]].forEach(function(q){
    if(q[1]==null||q[1]==="")return;H.t(70,y,q[0],15,{letra:"mano"});par(String(q[1]),14,270,760);y+=4;
  });
  if(Array.isArray(m.notas)&&m.notas.length){y+=14;H.t(70,y,"Notas",20,{letra:"mano"});y+=22;m.notas.forEach(function(s){if(y<MP_PISO-14){H.t(70,y,"•",14);par(s,13,86,950);y+=3}})}
  return[H.fin()];
}
function mpTarjetas(M){
  var f=[];
  mpGabinetes(M).forEach(function(g){g.mods.forEach(function(m){f.push([g.n,m.nodo!=null?m.nodo+(m.slot!=null?" / "+m.slot:""):"",m.etiqueta||"",m.id,m.modelo||"por confirmar",m.tipo||""])})});
  return mpTabla(M,"gabinetes","Gabinetes y tarjetas","Qué tarjeta va en cada gabinete. PENDIENTE: medidas de la placa, contactores, guardamotores, fuente y transformador de control.",
    [["Gabinete o ubicación",270],["Nodo / ranura",110],["Etiqueta",110],["Módulo",240],["Modelo",170],["Tipo",60]],f,{tam:12,alto:21,max:3,nota:function(n){return n<f.length?"Van "+n+" de "+f.length+" módulos.":""}});
}
var MP_FUERZA=/MOTOR|BOMBA|PUMP|\bFAN\b|VENTILADOR|BLOWER|CONTACTOR|VARIADOR|DRIVE|TRANSPORTADOR|CONVEYOR|BRAKE|FRENO|SERVO/;
function mpUnifilar(M){
  var sen=M.senales||{},f=[],pl=(M.planos||[]).filter(function(p){return p&&/POTENCIA|UNIFILAR|FUENTE|POWER DIST|DRIVE/.test(maqSinTilde(p.titulo))}).map(function(p){return String(p.titulo).split(" · ")[0].replace(/^Hoja\s*/,"")});
  Object.keys(sen).forEach(function(k){var s=sen[k];if(s&&s.tipo==="DO"&&!s.reserva&&MP_FUERZA.test(maqSinTilde((s.nombre||"")+" "+(s.descripcion||""))))f.push([k,s.nombre||"",s.dispositivo||"",s.modulo||"","",""])});
  return mpTabla(M,"unifilar","Unifilar (pendiente)",pl.length?"PENDIENTE de dibujar. La fuerza está en el plano original, hojas "+pl.slice(0,12).join(", ")+".":"PENDIENTE: los datos no traen el circuito de fuerza. Anota la placa de cada motor y su protección.",
    [["Salida",190],["Qué mueve",310],["Dispositivo",130],["Módulo",130],["Protección (A)",110],["Motor (hp)",90]],f.length?f:[["","","","","",""]],{tam:12,alto:24,max:2,pie:"Salidas de motores y frenos según sus nombres"});
}
function mpHmi(M){
  var sen=M.senales||{},f=[];
  Object.keys(sen).forEach(function(k){
    var s=sen[k];if(!s||s.reserva||(s.tipo!=="DI"&&s.tipo!=="DO"))return;
    var t=maqSinTilde((s.nombre||"")+" "+(s.descripcion||""));
    if(s.tipo==="DI"?/PULSADOR|BOTON|PUSH ?BUTTON|SELECTOR|SWITCH|PARO DE EMERG|E-?STOP|\bPB\b/.test(t)&&!/LIMIT|PROX|FINAL DE|PRESS/.test(t):/LAMP|LUZ|LIGHT|PILOTO|BOCINA|BELL|SIREN/.test(t))
      f.push([k,s.tipo==="DI"?"Botón o selector":"Luz o alarma",s.nombre||"",s.dispositivo||"",s.modulo||""]);
  });
  return mpTabla(M,"hmi","HMI y botones (pendiente)","PENDIENTE: la pantalla del HMI se dibuja cuando termine su proyecto. Estos son los botones y luces que dicen los datos.",
    [["Señal",220],["Qué es",140],["Nombre",350],["Dispositivo",130],["Módulo",120]],f.length?f:[["","","Los datos no nombran botones ni luces","",""]],{tam:12,alto:22,max:2});
}
function mpFallas(M){
  var fs=(M.fallas||[]).filter(Boolean);
  if(!fs.length)return[];
  return mpTabla(M,"fallas","Fallas y qué hacer","Primero mira las señales de la segunda columna y después sigue los pasos.",
    [["Falla",290],["Señales a revisar",230],["Qué hacer",440]],fs.map(function(f){
      var ss=mpSenales(f.causa).filter(function(k){return k!==f.senal}).slice(0,5);
      var p=(f.pasos||[]).filter(function(s){return!/^Mire la entrada|^La alarma espera/.test(s)}).join(" ")||f.descripcion||(f.unidad?"Revisar en: "+f.unidad+".":"")+(f.donde?" Programa: "+f.donde+".":"");
      return[f.nombre||f.id,ss.join(", "),p.trim()];
    }),{tam:12,max:3,nota:function(n){return n<fs.length?"Van "+n+" de "+fs.length+" fallas. La lista completa está en el visor, pestaña Fallas.":"Van las "+fs.length+" fallas."}});
}
function mpSeguimiento(M){
  var v=[];for(var i=0;i<15;i++)v.push(["","","",""]);
  return mpTabla(M,"seguimiento","Seguimiento de fallas","Anota cada falla para ver cuáles se repiten.",[["Fecha",110],["Falla",260],["Qué se encontró y qué se hizo",430],["Quién",160]],v,{alto:36,pie:"Para llenar a mano"});
}
function mpMateriales(M){
  var c={},ord=[],f=[],sen=M.senales||{},d={},mods={};
  (M.modulos||[]).forEach(function(m){if(!m)return;mods[m.id]=m;var k=m.modelo||"Tarjeta "+(m.tipo||"")+" (modelo por confirmar)";if(!c[k]){c[k]={n:0,u:{}};ord.push(k)}c[k].n++;c[k].u[m.ubicacion||"sin anotar"]=1});
  ord.sort(function(a,b){return c[b].n-c[a].n||a.localeCompare(b)}).forEach(function(k){f.push([String(c[k].n),"Módulo "+k.replace(/^Tarjeta/,"tarjeta"),Object.keys(c[k].u).join(", ")])});
  Object.keys(sen).forEach(function(k){var s=sen[k];if(s&&s.dispositivo&&/^D[IO]$/.test(s.tipo||"")&&!s.reserva){var t=s.tipo==="DI"?"Dispositivo de entrada (sensor, botón, contacto)":"Dispositivo de salida (válvula, relé, lámpara)";(d[t]=d[t]||{})[String(s.dispositivo).split(/\s+/)[0]]=1}});
  Object.keys(d).forEach(function(t){f.push([String(Object.keys(d[t]).length),t,"etiquetas distintas en los datos"])});
  return mpTabla(M,"materiales","Lista de materiales","Contada desde los datos. PENDIENTE: motores, protecciones, fuentes, cable y bornes.",
    [["Cant.",70],["Descripción",400],["Dónde va",490]],f,{tam:12,max:2});
}
function maqPlanoCompleto(M){
  var a=mpPartes(M).concat(mpFicha(M)),es=maqAutoHojas(M),d=mpTarjetas(M).concat(mpUnifilar(M)),z=mpHmi(M).concat(mpFallas(M),mpSeguimiento(M),mpMateriales(M));
  /* los esquemas que la máquina ya trae dibujados van en lugar de la hoja automática del mismo módulo */
  var ya=maqCandidatas(M,false).filter(function(p){return!/^(partes|maquina|gabinetes|unifilar|programa|hmi|fallas|seguimiento|materiales)(-\d+)?$/.test(p.id)}),tiene={};
  ya.forEach(function(p){(p.modulos||[]).forEach(function(m){tiene[m]=1})});
  es=ya.concat(es.filter(function(p){return!tiene[p.modulos[0]]}));
  /* en el orden en que la máquina lista sus módulos */
  var pos={};(M.modulos||[]).forEach(function(m,i){if(m)pos[m.id]=i});
  es=es.map(function(p,i){return{p:p,i:i,o:pos[(p.modulos||[])[0]]}}).sort(function(a,b){return(a.o==null?1e9:a.o)-(b.o==null?1e9:b.o)||a.i-b.i}).map(function(q){return q.p});
  var queda=MP_HOJAS_MAX-a.length-d.length-z.length;
  es=es.slice(0,Math.max(1,queda-4));
  return a.concat(es,d,mpPrograma(M,Math.max(1,queda-es.length)),z);
}
function maqAbrirCompleto(M){
  var pl=maqPlanoCompleto(M),st=maqEstado(M,pl);
  if(!st){toast("No se pudo armar el plano de esa máquina.");return 0}
  $("dlg").hidden=true;mdPon(M);
  replacePlan(st,((M.maquina&&(M.maquina.nombre||M.maquina.id))||"Máquina")+": plano completo, "+pl.length+" hojas","todo");
  return pl.length;
}

/* lo mismo desde un botón: el aviso se ve antes de ponerse a armar, y si los datos vienen mal no se pierde el plano de ahora */
function maqLeerCompleto(M){
  maqAviso("Armando el plano completo…");
  setTimeout(function(){
    try{maqAbrirCompleto(M)}catch(err){if(window.console)console.warn(err);maqAviso("No se pudo armar el plano completo con esos datos. Marca abajo las hojas que quieres y toca «Abrir».",true)}
  },60);
}

/* ---------- máquinas de ejemplo que vienen con la app (MAQ_EJEMPLOS: src/ejemplos.js) ---------- */
function maqEjemplo(id){
  var q=MAQ_EJEMPLOS.filter(function(x){return x.id===id})[0];if(!q)return 0;
  var r=maqParse(q.json);if(r.err){toast(r.err);return 0}
  return maqAbrirCompleto(r.M);
}
