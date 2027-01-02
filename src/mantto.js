/* ================= MANTENIMIENTO y AMBIENTES del diagrama industrial =================
   · Cada aparato trae su plan: cada cuántos meses se revisa, qué se revisa, de qué falla y cuántos años suele durar (MANT, valores usuales; se cambian por aparato: mm meses, vu años).
   · Historial en el símbolo: hi = [[fecha AAAA-MM-DD, tipo, nota]] con tipo i instalado, c cambiado, r revisado, f falla. De ahí salen la próxima revisión y el próximo cambio.
   · Hojas calculadas v:"mant" y v:"fallas", como las de gabinete.js.
   · Ambiente: am en la cuadrícula de la hoja. Los circuitos de un ambiente van en sus hojas, con su propio paro, su gabinete y sus documentos. */
var MANT={
  contactor:{m:6,v:10,t:"Limpiar, apretar bornes y ver los contactos",f:["Bobina quemada o sin tensión","Contactos gastados o pegados","Tornillos flojos que calientan","Polvo que no deja cerrar"]},
  rele:{m:12,v:10,t:"Ver que entre y suelte, y que asiente en su base",f:["Bobina abierta","Contactos sucios","Flojo en la base"]},
  tempo:{m:12,v:10,t:"Medir el tiempo y apretar bornes",f:["Tiempo mal ajustado","Sin alimentación","Salida dañada"]},
  guardamotor:{m:6,v:15,t:"Comparar el ajuste con la placa del motor y apretar bornes",f:["Motor trabado o sobrecargado","Ajuste más bajo que la corriente del motor","Falta una fase","Corto en el cable o en el motor"]},
  breaker:{m:12,v:20,t:"Apretar bornes, ver si calienta y accionarlo",f:["Corto o sobrecarga","Bornes flojos","Mecanismo gastado"]},
  principal:{m:12,v:20,t:"Apretar bornes, ver si calienta y accionarlo",f:["Bornes flojos","Contactos gastados","Manija desajustada"]},
  fusible:{m:12,v:10,t:"Ver el portafusible y que sea del valor correcto",f:["Corto o sobrecarga","Fusible de otro valor","Contacto flojo"]},
  termico:{m:6,v:15,t:"Comparar el ajuste con la placa del motor",f:["Motor sobrecargado","Ajuste bajo","Falta una fase"]},
  variador:{m:3,v:10,t:"Limpiar filtros y ventilador, apretar bornes y anotar fallas",f:["Calor o ventilador tapado","Sobrecorriente o motor trabado","Tensión de entrada baja o alta","Capacitores gastados por los años","Cable del motor a tierra"]},
  suave:{m:6,v:12,t:"Limpiar ventilación y apretar bornes",f:["Calor","Falta una fase","Arranques muy seguidos","Tiristor dañado"]},
  trafo:{m:12,v:20,t:"Medir la salida y apretar bornes",f:["Sobrecarga en el mando","Fusible abierto","Aislamiento dañado por calor"]},
  fuente:{m:12,v:8,t:"Medir los 24 V con carga y limpiar",f:["Corto en un sensor o cable","Sobrecarga","Capacitores gastados por los años"]},
  plc:{m:12,v:15,t:"Limpiar, guardar copia del programa y ver la batería",f:["Sin 24 V","Batería gastada","Entrada o salida dañada","Ruido o tierra mala"]},
  paro:{m:1,v:10,t:"Accionarlo y ver que todo pare",f:["Cable suelto","Bloque de contacto flojo","Hongo trabado"]},
  boton:{m:6,v:10,t:"Accionarlo y apretar sus bornes",f:["Bloque de contacto flojo o sucio","Cable suelto","Botón trabado"]},
  lampara:{m:6,v:6,t:"Ver que encienda",f:["LED o foco quemado","Cable suelto"]},
  motor:{m:6,v:15,t:"Medir corriente, aislamiento y vibración; engrasar y limpiar",f:["Rodamientos gastados","Sobrecarga o máquina trabada","Falta una fase","Aislamiento bajo por humedad","Ventilación tapada"]},
  sensor:{m:3,v:7,t:"Limpiar la cara, ver distancia y cable",f:["Sucio o desalineado","Cable roto por movimiento","Golpeado","Sin 24 V"]},
  final:{m:3,v:7,t:"Ver la palanca, el ajuste y el cable",f:["Palanca floja o doblada","Contacto gastado","Entró agua o polvo"]},
  nivel:{m:6,v:6,t:"Limpiar y moverlo a mano para ver que cambie",f:["Trabado o sucio","Cable roto","Contacto pegado"]},
  valvula:{m:6,v:8,t:"Ver fugas, limpiar y oír que cambie",f:["Bobina quemada","Aire sucio que la traba","Sellos gastados","Baja presión"]},
  freno:{m:3,v:8,t:"Medir la separación y el gasto del disco",f:["Disco gastado","Bobina quemada","Separación mal ajustada"]},
  bocina:{m:12,v:8,t:"Ver que suene",f:["Cable suelto","Bobina quemada"]}
};
var MANT_DE={bobina:"rele",bobina_t:"tempo",guardamotor3:"guardamotor",guardamotor:"guardamotor",breaker1:"breaker",breaker2:"breaker",breaker3:"breaker",breaker4:"breaker",seccionador3:"principal",fusible:"fusible",fusible3:"fusible",termico3:"termico",variador3:"variador",pf525:"variador",variador:"variador",suave3:"suave",trafo:"trafo",fuente:"fuente",paro:"paro",pulsador_na:"boton",pulsador_nc:"boton",selector:"boton",lampara:"lampara",motor3:"motor",motor1m:"motor",motor6:"motor",motor:"motor",sensor:"sensor",sensor3:"sensor",fotocelda:"sensor",final_na:"final",final_nc:"final",presostato:"final",termostato:"final",flotador:"nivel",valvula:"valvula",freno:"freno",bocina:"bocina"};
var MANT_TIPO={r:"Revisado",c:"Cambiado",f:"Falló",i:"Instalado"};
function mantHist(a){
  return(Array.isArray(a)?a:[]).filter(function(q){return Array.isArray(q)&&/^\d{4}-\d\d-\d\d$/.test(q[0])&&MANT_TIPO[q[1]]}).slice(-60).map(function(q){var n=esqS(q[2],120);return n?[q[0],q[1],n]:[q[0],q[1]]}).sort(function(a,b){return a[0]<b[0]?-1:(a[0]>b[0]?1:0)});
}
function mantClase(o){return!o.e?MANT.plc:(o.e.s==="bobina"&&/^Contactor/.test(o.q)?MANT.contactor:MANT[MANT_DE[o.e.s]])}
function mantSuma(f,meses){var p=f.split("-"),d=new Date(Date.UTC(+p[0],+p[1]-1+meses,1)),u=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(+p[2],u));return d.toISOString().slice(0,10)}
function mantHoy(){var d=new Date(),p=function(n){return(n<10?"0":"")+n};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())}
function mantFecha(f){return f?f.split("-").reverse().join("/"):""}
function mantMeses(n){var e=lgIng();return n===1?(e?"1 month":"1 mes"):(n%12===0?(n===12?(e?"1 year":"1 año"):n/12+(e?" years":" años")):n+(e?" months":" meses"))}
/* el plan de un aparato de gabCosas: {m, v, t, f, ult, prox, cam} */
function mantPlan(o){
  var c=mantClase(o);if(!c)return null;
  var e=o.e||{},H=e.hi||[],m=e.mm||c.m,v=e.vu||c.v,u="",n="";
  H.forEach(function(q){if(q[1]!=="f")u=q[0];if(q[1]==="c"||q[1]==="i")n=q[0]});
  return{m:m,v:v,t:c.t,f:c.f,ult:u,prox:u?mantSuma(u,m):"",cam:n?mantSuma(n,v*12):"",fallas:H.filter(function(q){return q[1]==="f"}).length};
}
function mantLista(am){
  return gabCosas(am).L.map(function(o){return{o:o,p:mantPlan(o)}}).filter(function(q){return q.p}).sort(function(a,b){return((a.p.prox||"9")<(b.p.prox||"9")?-1:(a.p.prox||"9")>(b.p.prox||"9")?1:0)||String(a.o.n).localeCompare(String(b.o.n),"es",{numeric:true})});
}
/* iguales y sin fechas van en un solo renglón */
function mantFilas(am){
  var R=[],por={};
  mantLista(am).forEach(function(q){
    var k=[q.o.q,q.p.m,q.p.v,q.p.ult,q.p.cam].join("|");
    if(!por[k]){por[k]={q:q.o.q,p:q.p,N:[]};R.push(por[k])}
    por[k].N.push(q.o.n+(q.o.va==="c"&&q.o.e&&q.o.e.eq?" ("+q.o.e.eq+")":""));
  });
  return R;
}
function mantPag(am){return gabPaginas(mantFilas(am),function(r){return 10+13*Math.max(gabRenglones(r.N.join(", "),11,250).length,gabRenglones(lgC(r.p.t),11,225).length)})}
function mantTabla(T,L,m){
  var P=mantPag(m.am),p=P[(m.pg||1)-1]||[],X=[[44,"Aparato"],[200,"Nombres"],[460,"Qué se hace"],[695,"Cada"],[755,"Última"],[835,"Próxima"],[915,"Próximo cambio"]];
  X.forEach(function(q){T(q[0],78,q[1],12,"start")});L(40,86,1040,86,1.4);
  p.forEach(function(q){
    var y=86+q.y+15,N=gabRenglones(q.r.N.join(", "),11,250),Q=gabRenglones(lgC(q.r.p.t),11,225),n=Math.max(N.length,Q.length);
    T(44,y,mpCorta(lgC(q.r.q),12,150),12,"start");N.forEach(function(s,i){T(200,y+i*13,s,11,"start")});Q.forEach(function(s,i){T(460,y+i*13,s,11,"start")});
    T(695,y,mantMeses(q.r.p.m),11,"start");T(755,y,mantFecha(q.r.p.ult)||"—",11,"start");T(835,y,mantFecha(q.r.p.prox)||"—",11,"start");T(915,y,mantFecha(q.r.p.cam)||(lgIng()?"after "+q.r.p.v+" years":"a los "+q.r.p.v+" años"),11,"start");
    L(40,y+n*13-6,1040,y+n*13-6,.4);
  });
  if(!p.length)T(550,360,"Aquí sale el plan de mantenimiento del diagrama",22,"middle",0,1);
}
function mantTipos(am){var R=[],por={};gabCosas(am).L.forEach(function(o){var c=mantClase(o);if(!c)return;if(!por[o.q]){por[o.q]={q:o.q,f:c.f,N:[]};R.push(por[o.q])}por[o.q].N.push(o.n)});R.forEach(function(r){r.N.sort(function(a,b){return String(a).localeCompare(String(b),"es",{numeric:true})})});return R}
function mantFPag(am){return gabPaginas(mantTipos(am),function(r){return 10+13*Math.max(gabRenglones(r.N.join(", "),11,260).length,gabRenglones(r.f.map(lgC).join(" · "),12,470).length)})}
function mantFallas(T,L,m){
  var p=mantFPag(m.am)[(m.pg||1)-1]||[];
  T(44,78,"Aparato",12,"start");T(275,78,"Nombres",12,"start");T(550,78,"De qué puede fallar",12,"start");L(40,86,1040,86,1.4);
  p.forEach(function(q){
    var y=86+q.y+15,N=gabRenglones(q.r.N.join(", "),11,260),Q=gabRenglones(q.r.f.map(lgC).join(" · "),12,470),n=Math.max(N.length,Q.length);
    T(44,y,mpCorta(lgC(q.r.q),12,222),12,"start");N.forEach(function(s,i){T(275,y+i*13,s,11,"start")});Q.forEach(function(s,i){T(550,y+i*13,s,12,"start")});L(40,y+n*13-6,1040,y+n*13-6,.4);
  });
  if(!p.length)T(550,360,"Aquí salen las causas de fallo de cada aparato",22,"middle",0,1);
}
/* ---------- la ventana de un aparato ---------- */
function mantAbre(id){
  var q=indTodos().filter(function(z){return z.e.id===id})[0];if(!q)return;
  var o=gabCosas(q.am||undefined).L.filter(function(z){return z.e&&z.e.id===id})[0],p=o&&mantPlan(o);
  if(!p){toast("Este símbolo no lleva mantenimiento. Elige su aparato (la bobina, el motor, el breaker…)");return}
  var d=$("dlg"),e=q.e;d.textContent="";
  function dato(k,v,min,max){v=Math.round(+v);if(v>=min&&v<=max)e[k]=v;else delete e[k];commit();mantAbre(id)}
  function num(lb,v,k,min,max){var i=h("input",{type:"number",min:min,max:max,value:v,"aria-label":lb,style:"width:80px"});i.addEventListener("change",function(){dato(k,i.value,min,max)});return h("label",{class:"f"},[lb,i])}
  var fe=h("input",{type:"date","aria-label":"Fecha",value:mantHoy()}),ti=h("select",{"aria-label":"Qué se hizo"},Object.keys(MANT_TIPO).map(function(k){return h("option",{value:k,text:MANT_TIPO[k]})})),no=h("input",{type:"text",class:"wide","aria-label":"Nota",maxlength:"120",placeholder:"nota (si quieres)"});
  var H=h("ul",{class:"manth"});
  (e.hi||[]).map(function(x,i){return[x,i]}).reverse().forEach(function(x){H.appendChild(h("li",{},[mantFecha(x[0][0])+" · "+MANT_TIPO[x[0][1]]+(x[0][2]?": "+x[0][2]:"")+" ",mkBtn("Quitar","mini",function(){e.hi.splice(x[1],1);if(!e.hi.length)delete e.hi;commit();mantAbre(id)},"Quitar este renglón del historial")]))});
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:(e.etiqueta||"")+" · "+o.q}),
    h("p",{class:"fine",text:[e.eq,e.esp].filter(Boolean).join(" · ")}),
    h("p",{class:"mantp",text:(p.prox?"Próxima revisión: "+mantFecha(p.prox)+". ":"")+(p.cam?"Próximo cambio estimado: "+mantFecha(p.cam)+".":"Anota cuándo se instaló y sale la fecha estimada del próximo cambio.")+(p.fallas?" Fallas anotadas: "+p.fallas+".":"")}),
    h("div",{class:"sec",text:"Qué se revisa"}),h("p",{text:p.t}),
    h("div",{class:"acts l"},[num("Cada (meses)",p.m,"mm",1,120),num("Dura (años)",p.v,"vu",1,50)]),
    h("div",{class:"sec",text:"De qué puede fallar"}),h("ul",{},p.f.map(function(s){return h("li",{text:s})})),
    h("div",{class:"sec",text:"Historial"}),
    h("div",{class:"acts l"},[fe,ti,no,mkBtn("Anotar","on",function(){if(!fe.value)return;e.hi=mantHist((e.hi||[]).concat([[fe.value,ti.value,no.value.trim()]]));commit();mantAbre(id)},"Guardar en el historial de este aparato")]),
    H,h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  d.hidden=false;
}
/* ---------- ambientes ---------- */
function ambiHoja(){var m=indMarco();return m&&m.am||""}
function ambiUsados(){var o=[];hojaViews().forEach(function(v){var m=indMarco(v.esq);if(m&&m.am&&o.indexOf(m.am)<0)o.push(m.am)});return o}
function ambiLista(){var o=ambiUsados();hojaViews().forEach(function(v){(v.rooms||[]).forEach(function(r){if(r.n&&o.indexOf(r.n)<0)o.push(r.n)})});maqBloques().forEach(function(b){if(o.indexOf(b.n)<0)o.push(b.n)});return o}
function ambiCampo(val){
  var dl=$("ambiDL");if(!dl){dl=h("datalist",{id:"ambiDL"});document.body.appendChild(dl)}
  dl.textContent="";ambiLista().slice(0,200).forEach(function(n){dl.appendChild(h("option",{value:n}))});
  var i=h("input",{type:"text",class:"wide","aria-label":"Ambiente",list:"ambiDL",maxlength:"30",placeholder:"todo el plano",style:"width:160px;min-width:0"});i.value=val||"";return i;
}
/* las hojas de un ambiente ("" = todas las de esquema) para el PDF */
function ambiHojas(am){return hojaViews().filter(function(v){var m=indMarco(v.esq);return m&&(!am||m.am===am)}).map(function(v){return v.i})}
function ambiSrc(am){var I=ambiHojas(am),T=ptPlano(),P=I.map(function(i){return T[i]});return{total:P.length,size:function(i){return P[i].size()},draw:function(i,g){P[i].draw(g)},k:1.6,q:.84}}
var GAB_DOCS=[["port","Portada"],["gab","Gabinete"],["lista","Materiales"],["bornes","Borneras"],["mant","Mantenimiento"],["fallas","Causas de fallo"],["calor","Calor y aire"]];
function ambiDocs(am){
  var d=$("dlg"),U=ambiUsados(),m=indMarco();if(am==null)am=ambiHoja();d.textContent="";
  var msg=h("p",{class:"msg"});function say(t,bad){msg.textContent=t||"";msg.className="msg"+(bad?" bad":"")}
  var cont=[h("h3",{text:"Documentos"})];
  if(U.length)cont.push(h("div",{class:"acts l"},[mkTog("Todo el plano",!am,function(){ambiDocs("")})].concat(U.map(function(n){return mkTog(n,am===n,function(){ambiDocs(n)})}))));
  else cont.push(h("p",{class:"fine",text:"Si tienes varios lugares o máquinas, pon el ambiente en cada hoja: cada uno tendrá su gabinete y sus documentos."}));
  cont.push(h("div",{class:"acts l"},GAB_DOCS.map(function(q){return mkBtn(q[1],"",function(){d.hidden=true;gabVer(q[0],am)},"Abrir la hoja «"+q[1]+"»")})));
  cont.push(h("div",{class:"acts l"},[mkBtn("Hacer todos y guardar PDF","on",function(){
    if(!indTodos().some(function(q){return!am||q.am===am})){say("No hay símbolos todavía.",true);return}
    gabTodos(am);ptGuardar(ambiSrc(am),say);
  },"Diagramas, gabinete, materiales, borneras, mantenimiento y causas de fallo en un PDF")]));
  if(am&&maqBloques().some(function(b){return b.n===am}))cont.push(h("div",{class:"acts l"},[mkBtn("Ver en la planta","",function(){maqEnPlanta(am)},"Ir al bloque de «"+am+"»")]));
  cont.push(h("div",{class:"acts l"},[mkBtn("Datos de la portada","",function(){portDatos(am)},"Cliente, ubicación, voltaje, fecha y demás datos de la primera hoja")]));
  var lg=h("select",{class:"wide","aria-label":"Idioma del plano"},LG_LISTA.map(function(q){return h("option",{value:q[0],text:q[1]})}));lg.value=lgModo();
  lg.addEventListener("change",function(){lgPon(lg.value);ambiDocs(am)});
  cont.push(h("div",{class:"acts l"},[h("label",{class:"f"},["Idioma del plano",lg])]));
  cont.push(h("div",{class:"acts l"},[mkTog("Símbolos al centro de la columna",!!(S.par&&S.par.ctr),function(){indAlinea(!(S.par&&S.par.ctr));ambiDocs(am)},"Sin marcar van pegados a la izquierda de cada columna")]));
  cont.push(h("div",{class:"acts l"},[mkTog("Gabinete hasta 40 °C por dentro",calTmax()===40,function(){if(!S.par)S.par={};if(S.par.tg===40)delete S.par.tg;else S.par.tg=40;commit();render();ambiDocs(am)},"Para calcular el aire: sin marcar, 35 °C por dentro")]));
  cont.push(h("div",{class:"acts l"},[mkTog("Bornes en el diagrama",!(S.par&&S.par.bo===0),function(){if(!S.par)S.par={};if(S.par.bo===0)delete S.par.bo;else S.par.bo=0;commit();render();ambiDocs(am)},"Dibujar en cada cable de campo el borne por donde pasa")]));
  if(m&&!m.v){
    var i=ambiCampo(m.am);i.addEventListener("change",function(){var v=i.value.trim();if(v)m.am=v.slice(0,30);else delete m.am;commit();ambiDocs(m.am||"")});
    cont.push(h("div",{class:"sec",text:"Esta hoja («"+(S.hojas?S.hojas[S.cur].n:"")+"»)"}),h("div",{class:"acts l"},[h("label",{class:"f"},["Ambiente",i])]));
  }
  cont.push(msg,h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})]));
  d.appendChild(h("div",{class:"box"},cont));d.hidden=false;
}
