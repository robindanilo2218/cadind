/* ================= PROYECTO POR PARTES (.zip) =================
   El mismo plano, repartido en un ZIP ordenado:
     proyecto.json                  índice, ajustes del proyecto y orden de las hojas
     planta/planta.json             las hojas de dibujo (sin los bloques de máquina)
     maquinas/<nombre>/plano.json   sus bloques en la planta
     maquinas/<nombre>/electrico.json   sus hojas de diagrama (las de su ambiente)
     electrico/electrico.json       los diagramas que no son de ninguna máquina
   Al abrirlo se elige qué partes; quitar una máquina es no traer su carpeta. */
var PT_HK=["ppm","pw","ph"];
function ptCopia(o){return JSON.parse(JSON.stringify(o))}
/* el plano partido en: lo del proyecto y todas las hojas enteras, cada una con su contenido */
function ptDesarma(st){
  var c=ptCopia(st),L=c.hojas||[{id:"h1",n:"Nivel 1"}],cur=c.hojas?c.cur:0,base={},hojas;
  hojas=L.map(function(q,i){var h2={id:q.id,n:q.n};HKEYS.concat(PT_HK).forEach(function(k){var v=(i===cur?c:q)[k];if(v!==undefined)h2[k]=v});return h2});
  Object.keys(c).forEach(function(k){if(k!=="hojas"&&k!=="cur"&&HKEYS.indexOf(k)<0&&PT_HK.indexOf(k)<0)base[k]=c[k]});
  return{base:base,hojas:hojas};
}
function ptArma(base,hojas){
  var st=ptCopia(base),a=hojas[0];
  HKEYS.concat(PT_HK).forEach(function(k){if(a[k]!==undefined)st[k]=a[k]});
  st.hojas=hojas.map(function(q,i){if(!i)return{id:q.id,n:q.n};return q});st.cur=0;
  return st;
}
function ptMarco(q){return(q.esq||[]).filter(function(e){return e.t==="marco"})[0]||null}
function ptSlug(n,usados){
  var s=String(n).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase()||"maquina",r=s,i=2;
  while(usados[r])r=s+"-"+(i++);usados[r]=1;return r;
}
/* las partes del plano: {base, orden, planta:[hojas], electrico:[hojas], maquinas:[{nombre,carpeta,bloques,hojas}]} */
function ptDivide(st){
  var D=ptDesarma(st),M=[],por={},u={},planta=[],elec=[];
  function maq(n){if(!por[n]){por[n]={nombre:n,carpeta:ptSlug(n,u),bloques:[],hojas:[]};M.push(por[n])}return por[n]}
  D.hojas.forEach(function(q){(q.objs||[]).forEach(function(b){if(b.t===MAQ_T&&b.n)maq(b.n).bloques.push({hoja:q.id,bloque:b})})});
  D.hojas.forEach(function(q){
    var m=ptMarco(q);
    if(!m){var c=ptCopia(q);if(c.objs)c.objs=c.objs.filter(function(b){return!(b.t===MAQ_T&&b.n)});planta.push(c)}
    else if(m.am)maq(m.am).hojas.push(q);
    else elec.push(q);
  });
  return{base:D.base,orden:D.hojas.map(function(q){return q.id}),planta:planta,electrico:elec,maquinas:M};
}
/* vuelve a juntar: solo las máquinas cuyo nombre esté en «quiero» (sin «quiero», todas) */
function ptJunta(P,quiero){
  var por={},M=P.maquinas.filter(function(m){return!quiero||quiero[m.nombre]});
  P.planta.concat(P.electrico).forEach(function(q){por[q.id]=ptCopia(q)});
  M.forEach(function(m){m.hojas.forEach(function(q){por[q.id]=ptCopia(q)})});
  M.forEach(function(m){m.bloques.forEach(function(b){
    var q=por[b.hoja];if(!q){q=por[b.hoja]={id:b.hoja,n:"Planta",nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[]}}
    (q.objs||(q.objs=[])).push(ptCopia(b.bloque));
  })});
  var H=P.orden.map(function(id){return por[id]}).filter(Boolean);
  if(!H.length)return null;
  return ptArma(P.base,H);
}
function ptZip(){
  var P=ptDivide(S),files=[];
  function pon(n,o){files.push({name:n,data:utf8(JSON.stringify(o,null,1))})}
  var idx={app:"cadx",tipo:"proyecto",version:1,guardado:new Date().toISOString(),nombre:(S.cj&&S.cj.ob)||"",orden:P.orden,plano:P.base,maquinas:[]};
  /* con varias casas, cada una va en su carpeta; lo demás sigue en planta/ */
  var cs=[],u={};P.planta.forEach(function(q){if(q.cs&&cs.indexOf(q.cs)<0)cs.push(q.cs)});
  var suelto=P.planta.filter(function(q){return!q.cs});
  if(cs.length){idx.casas=cs.map(function(c){var f="casas/"+ptSlug(c,u)+"/plano.json";pon(f,{hojas:P.planta.filter(function(q){return q.cs===c})});return{nombre:c,plano:f}})}
  if(suelto.length){idx.planta="planta/planta.json";pon(idx.planta,{hojas:suelto})}
  if(P.electrico.length){idx.electrico="electrico/electrico.json";pon(idx.electrico,{hojas:P.electrico})}
  P.maquinas.forEach(function(m){
    var d="maquinas/"+m.carpeta+"/",q={nombre:m.nombre,carpeta:d};
    if(m.bloques.length){q.plano=d+"plano.json";pon(q.plano,{bloques:m.bloques})}
    if(m.hojas.length){q.electrico=d+"electrico.json";pon(q.electrico,{hojas:m.hojas})}
    idx.maquinas.push(q);
  });
  files.unshift({name:"proyecto.json",data:utf8(JSON.stringify(idx,null,1))});
  return makeZip(files);
}
/* lee el ZIP: cb(error, partes) */
function ptLee(buf,cb){
  var Z=catZip(buf),T={},nombres,i=0,mal="Ese .zip no es un proyecto de CADx.";
  if(!Z||!Z["proyecto.json"])return cb(mal);
  nombres=Object.keys(Z).filter(function(n){return/\.json$/.test(n)});
  (function sigue(){
    if(i>=nombres.length)return listo();
    var n=nombres[i++];
    catZipGet(buf,Z[n],function(err,u8){
      if(err)return cb("No pude leer «"+n+"» dentro del .zip.");
      try{T[n]=JSON.parse(catDec(u8))}catch(_){return cb("«"+n+"» está dañado.")}
      sigue();
    });
  })();
  function listo(){
    var x=T["proyecto.json"];
    if(!x||x.app!=="cadx"||x.tipo!=="proyecto"||!x.plano||!Array.isArray(x.orden))return cb(mal);
    function de(n,k){var f=n&&T[n];return f&&Array.isArray(f[k])?f[k]:[]}
    cb(null,{base:x.plano,orden:x.orden,nombre:x.nombre||"",planta:(Array.isArray(x.casas)?x.casas:[]).reduce(function(a,c){return a.concat(de(c&&c.plano,"hojas"))},de(x.planta,"hojas")),electrico:de(x.electrico,"hojas"),
      maquinas:(x.maquinas||[]).map(function(m){return{nombre:String(m.nombre),bloques:de(m.plano,"bloques"),hojas:de(m.electrico,"hojas")}}).filter(function(m){return m.bloques.length||m.hojas.length})});
  }
}
/* la ventana para elegir qué partes abrir */
function ptAbre(buf,mal){
  ptLee(buf,function(err,P){
    if(err)return mal(err);
    var d=$("dlg"),q={},msg=h("p",{class:"msg bad"});P.maquinas.forEach(function(m){q[m.nombre]=1});
    function pinta(){
      d.textContent="";
      d.appendChild(h("div",{class:"box"},[h("h3",{text:"Abrir proyecto"+(P.nombre?" «"+P.nombre+"»":"")}),
        h("p",{class:"fine",text:P.maquinas.length?"La planta se abre siempre. Marca las máquinas que quieres traer.":"Este proyecto trae la planta, sin máquinas aparte."}),
        h("div",{class:"acts l"},P.maquinas.map(function(m){return mkTog(m.nombre,!!q[m.nombre],function(){q[m.nombre]=q[m.nombre]?0:1;pinta()})})),msg,
        h("div",{class:"acts"},[mkBtn("Cancelar","",function(){d.hidden=true}),mkBtn("Abrir","on",function(){
          var st=ptJunta(P,q),r=st&&parsePlanText(JSON.stringify({tipo:"plano-electrico",version:1,plano:st}));
          if(!r){msg.textContent=st?(FACIL.err||"No se pudo abrir."):"No queda ninguna hoja que abrir.";return}
          d.hidden=true;abrirAparte(r,"archivo");
        })])]));
      d.hidden=false;
    }
    pinta();
  });
}
function ptGuardaZip(say){
  var n=(fileSafe((S.cj&&S.cj.ob)||"proyecto"))+" "+stamp()+".zip";
  saveFile(n,new Blob([ptZip()],{type:"application/zip"}),say,"Proyecto por partes guardado.","Aquí no se pueden guardar archivos.").then(function(ok){if(ok)bkHecha()});
}
function ptQuitaMaquina(am){
  var P=ptDivide(S),q={};P.maquinas.forEach(function(m){q[m.nombre]=m.nombre===am?0:1});
  var st=ptJunta(P,q),r=st&&parsePlanText(JSON.stringify({tipo:"plano-electrico",version:1,plano:st}));
  if(!r){toast("Es lo único que hay en el plano: usa «Plano en blanco».");return}
  replacePlan(r,"«"+am+"» quitada con sus hojas","todo");
}
