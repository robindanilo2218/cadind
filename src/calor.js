/* ================= CALOR DEL GABINETE Y AIRE ACONDICIONADO =================
   Cuánto calor sueltan los aparatos de adentro, a qué temperatura llega el gabinete cerrado y cuánto hay que enfriar.
   · Calor que sale por las paredes: k · A · (dentro − fuera), con k = 5.5 W/m²K (lámina de acero pintada).
   · Área que enfría (IEC 60890): mural 1.4·W·(H+D) + 1.8·D·H; de piso 1.8·H·(W+D) + 1.4·W·D.
   · Pérdidas: valores usuales por tipo de aparato; variador, 3 % de la potencia de su motor.
   Hoja calculada v:"calor", como las demás del gabinete. Solo guarda S.par.tg cuando se elige 40 °C por dentro. */
var CAL_K=5.5,CAL_TU=[30,35,40,45];
var CAL_W={seccionador3:8,breaker1:3,breaker2:6,breaker3:9,breaker4:12,guardamotor3:6,guardamotor:6,fusible:3,fusible3:9,bobina:2,bobina_t:2,termico3:6,suave3:25,fuente:20,lampara:1,plc:10};
function calTmax(){return S.par&&S.par.tg===40?40:35}
function calKW(t){
  var m=/(\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?\s*(hp|cv|kw)/i.exec(t||"");if(!m)return 0;
  var n=parseFloat(m[1].replace(",","."));if(m[2])n=n/parseFloat(m[2]);
  return/kw/i.test(m[3])?n:n*.746;
}
/* la potencia del variador: la que dice él, o la del motor de su mismo equipo */
function calVar(e,am){
  var k=calKW(e.esp);
  if(!k&&e.eq)indTodos().some(function(q){if(q.e.eq===e.eq&&(!am||q.am===am)&&/^motor/.test(q.e.s))k=calKW(q.e.esp);return k>0});
  return k>0?{kw:k,sup:false}:{kw:3.73,sup:true};
}
function calCalc(am){
  var G=gabArma(am),C=gabCosas(am),por={},R=[],P=0,sup=[];
  function mas(q,w,n){var k=q+"|"+w;if(!por[k]){por[k]={q:q,w:w,c:0,N:[]};R.push(por[k])}por[k].c++;if(n)por[k].N.push(n);P+=w}
  C.L.forEach(function(o){
    if(o.va==="c")return;
    var s=o.e?o.e.s:"plc",w=CAL_W[s],q=o.q;
    if(s==="variador3"||s==="variador"||s==="pf525"){var v=calVar(o.e,am),kw=Math.round(v.kw*100)/100;w=Math.max(25,Math.round(v.kw*30));q=o.q+" de "+fmtDec(kw,2,false)+" kW";if(v.sup)sup.push(o.n)}
    else if(s==="bobina"&&/^Contactor/.test(q))w=9;
    if(w)mas(q,w,o.n);
  });
  var cab=P>0?Math.round(P*.1):0;P+=cab;
  var out={P:P,cab:cab,R:R,sup:sup,G:G,tmax:calTmax(),T:[]};
  if(G.nada||G.grande||!P)return out;
  var W=G.W/1000,H=G.H/1000,D=G.D/1000;
  out.piso=G.H>1200;out.A=out.piso?1.8*H*(W+D)+1.4*W*D:1.4*W*(H+D)+1.8*D*H;
  out.T=CAL_TU.map(function(tu){
    var sin=tu+P/(CAL_K*out.A),q=sin>out.tmax?P+CAL_K*out.A*(tu-out.tmax):0,f=Math.ceil(q*1.2/100)*100;
    return{tu:tu,sin:Math.round(sin),q:Math.round(q),equipo:f,btu:Math.ceil(f*3.412/100)*100,vent:q>0&&out.tmax-tu>=5?Math.ceil(3.1*P/(out.tmax-tu)/10)*10:0};
  });
  return out;
}
function calTabla(T,L,m){
  var C=calCalc(m.am);
  if(!C.P){T(550,360,"Aquí sale el calor del gabinete y el aire que necesita",22,"middle",0,1);return}
  T(44,78,"Cant.",12,"start");T(110,78,"Aparato adentro",12,"start");T(520,78,"W c/u",12,"start");T(600,78,"W",12,"start");T(680,78,"Nombres",12,"start");L(40,86,1040,86,1.4);
  var y=104,paso=Math.min(20,Math.floor(300/(C.R.length+2)));
  C.R.forEach(function(r){T(44,y,String(r.c),12,"start");T(110,y,mpCorta(r.q,12,400),12,"start");T(520,y,String(r.w),12,"start");T(600,y,String(r.w*r.c),12,"start");T(680,y,mpCorta(r.N.join(", "),11,355),11,"start");y+=paso});
  T(110,y,"Cables y bornes (10 %)",12,"start");T(600,y,String(C.cab),12,"start");y+=8;L(40,y,1040,y,1);y+=24;
  T(44,y,"Calor total: "+C.P+" W",16,"start");y+=22;
  if(C.sup.length){T(44,y,"Sin potencia anotada, tomados como motor de 5 HP: "+C.sup.join(", "),12,"start");y+=20}
  if(!C.A){T(44,y,"El contenido no cabe en un solo gabinete: repártelo por ambientes.",14,"start");return}
  T(44,y,"Gabinete "+C.G.W+" × "+C.G.H+" × "+C.G.D+" mm, "+(C.piso?"de piso":"mural")+", lámina pintada: enfría "+fmtDec(C.A,2,false)+" m². Máximo por dentro: "+C.tmax+" °C.",13,"start");y+=34;
  var X=[[44,"Afuera"],[170,"Adentro sin enfriar"],[360,"Calor a sacar"],[520,"Aire acondicionado, mínimo"],[770,"O ventilador con filtro"]];
  X.forEach(function(q){T(q[0],y,q[1],12,"start")});L(40,y+8,1040,y+8,1.4);y+=28;
  C.T.forEach(function(r){
    T(44,y,r.tu+" °C",14,"start");T(170,y,r.sin+" °C",14,"start");T(360,y,r.q?r.q+" W":"nada",14,"start");
    T(520,y,r.q?r.equipo+" W ("+r.btu+" BTU/h)":"no hace falta",14,"start");T(770,y,r.q?(r.vent?r.vent+" m³/h":"no alcanza"):"no hace falta",14,"start");
    L(40,y+8,1040,y+8,.4);y+=26;
  });
  T(44,y+6,"Gabinete a la sombra. El aire incluye 20 % de reserva; el caudal del ventilador es al nivel del mar.",11,"start");
}
