/* ================= SIMULAR el diagrama industrial =================
   Herramienta «i:sim». Con ella un toque acciona lo que se toca (marcha, paro, selector, flotador, breaker…) y se ve qué queda con tensión, qué bobinas jalan y qué motores giran.
   · Se leen todas las hojas con cuadrícula: cada tramo unido es un nodo. Las líneas L1 L2 L3, +24V y 0V (o N) son las fuentes.
   · En cada paso se juntan los nodos que unen los contactos cerrados; una carga trabaja si sus dos puntas quedan en fuentes distintas. Se repite hasta que nada cambia.
   · No guarda nada en el plano. Temporizadores: 3 segundos. */
var SIMI={pres:{},tog:{},act:{},desde:{},listo:{},r:null,red:null,tm:0,clave:null};
var SIMI_T=3000,SIMI_MANDO={pulsador_na:"Marcha",pulsador_nc:"Paro",paro:"Paro de emergencia",selector:"Selector",final_na:"Final",final_nc:"Guarda",presostato:"Presión",flotador:"Nivel",termostato:"Temperatura",sensor:"Sensor",sensor3:"Sensor",fotocelda:"Fotocelda",plc_s:"Salida PLC"};
TOOLLAYER["i:sim"]="esq";HINTS["i:sim"]="Toca un botón del diagrama para accionarlo";
function simiOn(){return TOOL==="i:sim"}
function simiFuente(s){
  s=String(s||"").toUpperCase().replace(/\s/g,"");
  if(/^L[123]$/.test(s))return s;
  if(/^[RST]$/.test(s))return"L"+("RST".indexOf(s)+1);
  if(/^\+?24V(DC)?$|^\+$/.test(s))return"+";
  if(/^0V$|^N$|^-$|^−$/.test(s))return"0";
  return"";
}
/* nodos de todas las hojas: {n: cuántos, src: [[nodo, fuente]], el: [{e, hoja, am, p: [nodos]}], cab: {id del cable: nodo}} */
function simiRed(){
  var R={n:0,src:[],el:[],cab:{}},lazos={};
  hojaViews().forEach(function(v){
    var m=indMarco(v.esq);if(!m||m.v)return;
    gabRedes(v.esq).forEach(function(L){
      var n=R.n++;L.forEach(function(c){R.cab[c.id]=n;var f=simiFuente(c.cable);if(f)R.src.push([n,f,m.am||""])});
    });
    var C=v.esq.filter(function(e){return e.t==="linea"});
    v.esq.forEach(function(e){
      if(e.t!=="simbolo")return;
      var q={e:e,i:v.i,hoja:v.n,am:m.am||"",p:indPts(e).map(function(z){for(var j=0;j<C.length;j++)if(indSobre(C[j],z.x,z.y))return R.cab[C[j].id];return R.n++})};
      R.el.push(q);
      if((e.s==="ref_va"||e.s==="ref_viene")&&e.etiqueta)(lazos[e.etiqueta]=lazos[e.etiqueta]||[]).push(q.p[0]);
    });
  });
  R.lazo=Object.keys(lazos).map(function(k){return lazos[k]});
  R.id={};R.el.forEach(function(q){R.id[q.e.id]=q});
  return R;
}
/* ¿deja pasar este símbolo? null: no es un contacto */
function simiPasa(q,act){
  var e=q.e,s=e.s,o=e.de&&SIMI.red.id[e.de],os=o&&o.e.s,on;
  if(s==="pulsador_na")return!!SIMI.pres[e.id];
  if(s==="pulsador_nc")return!SIMI.pres[e.id];
  if(s==="paro"||s==="final_nc")return!SIMI.tog[e.id];
  if(/^(selector|final_na|presostato|flotador|termostato|sensor|sensor3|fotocelda)$/.test(s))return!!SIMI.tog[e.id];
  if(/^(seccionador3|breaker[1-4]|guardamotor3?|fusible3?|termico3)$/.test(s))return!SIMI.tog[e.id];
  if(s==="termico_nc")return!(o&&SIMI.tog[o.e.id]);
  if(/^(contacto_na|contacto_nc|contactor[23]|tempo_na|tempo_nc)$/.test(s)){
    if(!o)on=false;
    else if(/^tempo/.test(s))on=!!(act[o.e.id]&&SIMI.listo[o.e.id]);
    else if(/^bobina/.test(os))on=!!act[o.e.id];
    else if(/^(variador3|suave3|pf525)$/.test(os))on=!!act[o.e.id];
    else on=!SIMI.tog[o.e.id];
    return/_nc$/.test(s)?!on:on;
  }
  return null;
}
function simiPaso(act){
  var R=SIMI.red,p=[],i,F={},S2=[],hay={},sec={},nue={},res={mot:{},on:{},F:F};
  for(i=0;i<R.n;i++)p.push(i);
  function r(x){while(p[x]!==x)x=p[x]=p[p[x]];return x}
  function une(a,b){if(a!=null&&b!=null)p[r(a)]=r(b)}
  function pon(n,f){S2.push([n,f])}
  R.lazo.forEach(function(L){L.forEach(function(n){une(n,L[0])})});
  R.el.forEach(function(q){
    var n=q.p.length,m=n/2;
    if(q.e.s==="fuente")(hay[q.am]=hay[q.am]||[]).push(q);
    if(q.e.s==="seccionador3")(sec[q.am]=sec[q.am]||[]).push(q);
    if(simiPasa(q,act)!==true||q.e.s==="seccionador3")return;
    if(q.e.s==="sensor3"||q.e.s==="fotocelda"){une(q.p[0],q.p[1]);return}
    for(i=0;i<m;i++)une(q.p[i],q.p[i+m]);
  });
  /* fuentes: las fases si el interruptor principal está cerrado; +24 V si alguna fuente está alimentada (o si no hay fuente dibujada) */
  R.src.forEach(function(s){
    if(/^L/.test(s[1])&&(sec[s[2]]||[]).length&&!sec[s[2]].some(function(q){return!SIMI.tog[q.e.id]}))return;
    if(s[1]==="+"&&(hay[s[2]]||[]).length&&!hay[s[2]].some(function(q){return act[q.e.id]}))return;
    pon(s[0],s[1]);
  });
  R.el.forEach(function(q){
    var s=q.e.s,a=act[q.e.id];
    if(s==="trafo"&&a){pon(q.p[2],"X1"+q.e.id);pon(q.p[3],"X2"+q.e.id)}
    if(s==="fuente"&&a){pon(q.p[2],"+");pon(q.p[3],"0")}
    if(s==="pf525"){pon(q.p[6],"24"+q.e.id);pon(q.p[11],"0"+q.e.id);if(a)une(q.p[9],q.p[10])}      // sus 24 V propios y el relé de «en marcha»
    if((s==="variador3"||s==="suave3"||s==="pf525")&&a)for(i=0;i<3;i++)pon(q.p[i+3],a[i]?a[i]+"·"+q.e.id:"");
    if(s==="plc_s"&&SIMI.tog[q.e.id])pon(q.p[0],"+");
  });
  S2.forEach(function(s){if(!s[1])return;var k=r(s[0]);if(!F[k])F[k]=[];if(F[k].indexOf(s[1])<0)F[k].push(s[1])});
  function f(n){var x=F[r(n)];return x?x[0]:""}
  res.f=f;res.corto=Object.keys(F).filter(function(k){return F[k].length>1}).map(function(k){return F[k]})[0]||null;
  res.nodo=function(n){return F[r(n)]||null};res.r=r;
  function fases(a){return a[0]&&a[1]&&a[2]&&a[0]!==a[1]&&a[1]!==a[2]&&a[0]!==a[2]}
  function num(x){return+(/L([123])/.exec(x)||[0,0])[1]}
  R.el.forEach(function(q){
    var s=q.e.s,id=q.e.id,P=q.p.map(f),v=0;
    if(/^(bobina|bobina_t|lampara|bocina|valvula|freno|ent_var)$/.test(s))v=P[0]&&P[1]&&P[0]!==P[1]?1:0;
    else if(s==="trafo"||s==="fuente")v=P[0]&&P[1]&&P[0]!==P[1]?1:0;
    else if(s==="plc_e")v=P[0]==="+"?1:0;
    else if(s==="variador3"||s==="suave3"){
      var E=R.el.filter(function(z){return z.e.s==="ent_var"&&z.e.de===id});
      v=fases(P)&&(!E.length||E.some(function(z){var w=z.p.map(f);return w[0]&&w[1]&&w[0]!==w[1]}))?P.slice(0,3):0;
    }else if(s==="pf525"){
      /* arranque de tres hilos: 02 la arranca y se queda; 01 abierto la para */
      var para=r(q.p[6])===r(q.p[7]),marcha=r(q.p[6])===r(q.p[8]);
      v=fases(P)&&para&&(marcha||act[id])?P.slice(0,3):0;
    }else if(s==="motor1m"){v=P[0]&&P[1]&&P[0]!==P[1]?1:0;if(v)res.mot[id]="gira"}
    else if(s==="motor3"||s==="motor6"){
      if(fases(P)){
        var a=num(P[0]),b=num(P[1]),g=(b-a+3)%3===2?"gira al revés":"gira";v=1;
        if(s==="motor6"){
          if(r(q.p[3])===r(q.p[4])&&r(q.p[4])===r(q.p[5])&&!P[3])res.mot[id]=g+" · estrella";
          else if(fases(P.slice(3))&&P[3]===P[0]&&P[4]===P[1]&&P[5]===P[2])res.mot[id]=g+" · triángulo";
          else v=0;
        }else res.mot[id]=g;
      }
    }else if(s==="motor"){v=P[0]?1:0;if(v)res.mot[id]="gira"}
    if(v){nue[id]=v;res.on[id]=1}
  });
  res.act=nue;return res;
}
function simiCalc(){
  var k=hist[hi];
  if(SIMI.clave!==k||!SIMI.red){SIMI.red=simiRed();SIMI.clave=k}
  var n=0,r,a,antes=null,ahora=Date.now(),falta=false;
  do{
    r=simiPaso(SIMI.act);a=JSON.stringify(r.act);
    SIMI.act=r.act;
    SIMI.red.el.forEach(function(q){if(q.e.s!=="bobina_t")return;var id=q.e.id;if(!SIMI.act[id]){delete SIMI.desde[id];delete SIMI.listo[id]}else if(!SIMI.desde[id])SIMI.desde[id]=ahora;else if(!SIMI.listo[id]&&ahora-SIMI.desde[id]>=SIMI_T){SIMI.listo[id]=1;antes=null;a=""}});
    if(a&&a===antes)break;antes=a;
  }while(++n<40);
  r.vibra=n>=40;SIMI.r=r;
  Object.keys(SIMI.desde).forEach(function(id){if(!SIMI.listo[id])falta=true});
  clearTimeout(SIMI.tm);if(falta&&simiOn())SIMI.tm=setTimeout(function(){if(simiOn()){simiCalc();simiPinta()}},200);
  return r;
}
function simiPinta(){if(!simiOn())return;renderOverlay();renderInsp()}
function simiReset(){SIMI.pres={};SIMI.tog={};SIMI.act={};SIMI.desde={};SIMI.listo={};SIMI.red=SIMI.r=null}
/* si el plano cambió (Atrás, Adelante) se vuelve a leer */
function simiVivo(){if(!SIMI.r||!SIMI.red||SIMI.clave!==hist[hi])simiCalc()}
function simiAbre(){
  if(!indTodos().length){toast("Pon primero un circuito: Industrial › Circuitos");return}
  indHojaLista();simiReset();showTab("plan");setTool("i:sim");simiCalc();simiPinta();
}
/* acciona un símbolo: los pulsadores se sueltan solos */
function simiToca(id){
  simiVivo();var q=SIMI.red.id[id],s=q&&q.e.s;if(!q)return false;
  if(s==="pulsador_na"||s==="pulsador_nc"){
    SIMI.pres[id]=1;simiCalc();simiPinta();
    setTimeout(function(){delete SIMI.pres[id];if(simiOn()){simiCalc();simiPinta()}},350);
    return true;
  }
  if(!SIMI_MANDO[s]&&!/^(seccionador3|breaker[1-4]|guardamotor3?|fusible3?|termico3)$/.test(s))return false;
  if(SIMI.tog[id])delete SIMI.tog[id];else SIMI.tog[id]=1;
  simiCalc();simiPinta();return true;
}
function simiTap(p){
  var b=null,bd=42;
  simiVivo();
  (S.esq||[]).forEach(function(e){if(e.t!=="simbolo")return;var d=dist(p.x,p.y,e.x,e.y);if(d<bd){bd=d;b=e}});
  if(b&&!simiToca(b.id))toast(b.de?(b.etiqueta||"Este contacto")+" se mueve solo con su aparato":"Toca un botón, un selector, un sensor o un breaker");
}
function simiColor(F){var f=F&&F[0];if(!f)return"";if(F.length>1)return"#e11d48";return/^L|^X/.test(f)?"#f97316":(f==="+"?"#16a34a":"#64a5e8")}
/* encima del dibujo: cables con tensión, lo que trabaja y lo que está accionado */
function simiCapa(g){
  if(!simiOn()||!indMarco())return;
  simiVivo();
  var r=SIMI.r,R=SIMI.red,k=view.k;
  (S.esq||[]).forEach(function(e){
    if(e.t==="linea"&&R.cab[e.id]!=null){var c=simiColor(r.nodo(R.cab[e.id]));if(c)el(g,"path",{d:"M"+e.p.map(function(q){return q[0]+" "+q[1]}).join("L"),fill:"none",stroke:c,"stroke-width":6,"stroke-opacity":.5,"stroke-linejoin":"round","stroke-linecap":"round","class":"simi"})}
    if(e.t!=="simbolo")return;
    var q=R.id[e.id];if(!q)return;
    if(r.on[e.id]&&(!/^motor/.test(e.s)||r.mot[e.id]))el(g,"circle",{cx:e.x,cy:e.y,r:24,fill:"#22c55e","fill-opacity":.3,stroke:"#16a34a","stroke-width":2});
    if(SIMI.pres[e.id]||SIMI.tog[e.id])el(g,"circle",{cx:e.x,cy:e.y,r:24,fill:"#f59e0b","fill-opacity":.25,stroke:"#d97706","stroke-width":2});
    else if(SIMI_MANDO[e.s])el(g,"circle",{cx:e.x,cy:e.y,r:24,fill:"none",stroke:"#2747d8","stroke-width":1.2,"stroke-dasharray":"4 4","stroke-opacity":.6});
    if(r.mot[e.id])pill(g,e.x,e.y-34-6/k,r.mot[e.id]);
  });
}
/* por qué está parado: lo disparado o accionado que lo detiene */
function simiFalta(eq,am){
  var o=[];SIMI.red.el.forEach(function(q){
    if(q.am!==am)return;
    var e=q.e;
    if(SIMI.tog[e.id]&&/^(seccionador3|breaker[1-4]|guardamotor3?|fusible3?|termico3|paro|final_nc)$/.test(e.s)&&(e.eq===eq||e.s==="seccionador3"||e.s==="paro"||e.s==="final_nc"||SIMI.red.el.some(function(z){return z.e.s==="fuente"&&z.e.eq===e.eq&&z.am===am})))o.push(e.etiqueta+(/^(paro|final_nc)$/.test(e.s)?" accionado":" abierto"));
    if(e.seg&&!SIMI.act[e.id]&&e.eq!==eq)o.push("falta rearmar "+e.etiqueta);
  });
  return o;
}
function simiPanel(box){
  simiVivo();
  var r=SIMI.r,G=[],por={};
  box.hidden=false;box.classList.add("tool");
  box.appendChild(h("div",{class:"ti"},[h("span",{text:"Simular"}),h("i",{text:r.corto?"¡cortocircuito!":(r.vibra?"un relé no se estabiliza":"toca los botones")})]));
  if(r.corto)box.appendChild(h("p",{class:"msg bad",text:"Se unen dos líneas distintas: "+r.corto.map(function(x){return x==="+"?"+24 V":(x==="0"?"0 V":x.split("·")[0])}).join(" y ")+"."}));
  SIMI.red.el.forEach(function(q){
    var n=q.e.eq||"",k=q.am+"|"+n;if(!n&&!SIMI_MANDO[q.e.s]&&!/^motor/.test(q.e.s))return;
    if(!por[k]){por[k]={n:n||"Sin equipo",eq:n,am:q.am,M:[],B:[]};G.push(por[k])}
    if(/^motor/.test(q.e.s))por[k].M.push(q);if(SIMI_MANDO[q.e.s])por[k].B.push(q);
  });
  var L=h("div",{class:"simil",style:"flex:1 1 100%;max-height:min(30vh,230px);overflow:auto"});
  G.filter(function(g){return g.M.length||g.B.length}).forEach(function(g){
    var gira=g.M.map(function(q){return r.mot[q.e.id]}).filter(Boolean)[0],f=g.M.length&&!gira?simiFalta(g.eq,g.am):[],seg=SIMI.red.el.filter(function(q){return q.e.seg&&q.e.eq===g.eq&&q.am===g.am})[0];
    var est=g.M.length?(gira||"parado"+(f.length?": "+f.join(", "):"")):(seg?(SIMI.act[seg.e.id]?"rearmado":"toca Marcha para rearmar"):"");
    var fila=h("div",{"data-eq":g.n,style:"display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:4px 0;border-top:1px solid var(--line)"},[h("b",{text:g.n,style:"flex:1 1 110px"}),h("small",{class:"est",text:est,style:"flex:1 1 90px;color:"+(gira?"#15803d":"inherit")})]);
    g.B.forEach(function(q){fila.appendChild(mkBtn(SIMI_MANDO[q.e.s]+(g.B.filter(function(z){return z.e.s===q.e.s}).length>1||!g.eq?" "+(q.e.etiqueta||""):""),"mini"+(SIMI.tog[q.e.id]||SIMI.pres[q.e.id]?" on":""),function(){simiToca(q.e.id)},SIMI_MANDO[q.e.s]+" "+(q.e.etiqueta||"")+" de "+g.n))});
    L.appendChild(fila);
  });
  var sc=SIMI.sc||0;box.appendChild(L);L.scrollTop=sc;L.addEventListener("scroll",function(){SIMI.sc=L.scrollTop});
  box.appendChild(mkBtn("Reiniciar","mini",function(){simiReset();simiCalc();simiPinta()},"Volver a empezar: todo apagado"));
  box.appendChild(mkBtn("Listo","on",function(){setTool("select")},"Terminar la simulación"));
}
