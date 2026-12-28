/* ================= DIAGNÓSTICO DE UNA MÁQUINA: el programa vivo, dentro de la app =================
   Trabaja con el .json completo de la máquina (el mismo del visor), no con las hojas dibujadas:
     · Señales: buscar una y poner lo que se ve en la máquina (1 = encendida, 0 = apagada, vacío = no se sabe).
     · Una señal: qué la enciende (escalera o lista), dónde se usa, sus fallas y en qué hoja está dibujada.
     · Fallas: las que tienen la causa presente salen primero, con las señales a revisar y los pasos.
   Con esos estados se calcula lo demás. Verde = deja pasar, rojo = no deja pasar; también se pintan las hojas del plano.
   Lo que depende de la historia (SET/RESET, flancos, temporizadores) no se adivina: queda sin color hasta que se pone a mano.
   La máquina se guarda en este aparato (IndexedDB) y los estados en localStorage; nada sale de aquí ni va en el plano. */
var MD={M:null,id:"",est:{},memo:{},pila:{},lect:null,claves:null,tab:"sen",k:"",hist:[],q:"",tipo:"",qf:"",gf:"",n:60,modo:"esc",mas:false,zoom:1,toc:"",el:null,pidio:""};
var MD_LS="cadx-diag:",MD_ULT="cadx-diag-ultima";
var MD_TT={bobina:"Bobina (=)",set:"SET (enclava)",reset:"RESET (suelta)",temporizador:"Temporizador",valor:"Asigna valor",bloque:"Bloque",pista:"Pista"};
var MD_TS={DI:"Entrada",DO:"Salida",AI:"Entrada analógica",AO:"Salida analógica",interna:"Interna",temporizador:"Temporizador",numero:"Número"};

/* ---------- cargar, guardar y volver a traer la máquina ---------- */
function mdHas(o,k){return!!o&&Object.prototype.hasOwnProperty.call(o,k)}
function mdArr(v){return Array.isArray(v)?v:[]}
function mdIdDe(m){m=m||{};return esqS(m.id,60)||esqS(m.nombre,60)}
function mdLS(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(_){}return null}
function mdPon(M,sinGuardar){
  var id=mdIdDe(M.maquina)||"maquina";
  MD.M=M;MD.id=id;MD.est={};MD.memo={};MD.pila={};MD.lect=null;MD.claves=null;MD.k="";MD.toc="";MD.hist=[];MD.q="";MD.qf="";MD.gf="";MD.tipo="";MD.tab="sen";MD.n=60;
  try{var e=JSON.parse(mdLS(MD_LS+id)||"{}");Object.keys(e).forEach(function(k){if(typeof e[k]==="number"&&isFinite(e[k]))MD.est[k]=e[k]})}catch(_){}
  if(!sinGuardar){mdLS(MD_ULT,id);mdDB("readwrite",function(st){st.put(M,id)})}
}
function mdDB(modo,fn,fin){
  function mal(){if(fin){var f=fin;fin=null;f(null)}}
  try{
    var rq=indexedDB.open("cadx-maquinas",1);
    rq.onupgradeneeded=function(){rq.result.createObjectStore("m")};
    rq.onerror=mal;rq.onblocked=mal;
    rq.onsuccess=function(){
      var db=rq.result;
      try{
        var tx0=db.transaction("m",modo),r=fn(tx0.objectStore("m"));
        tx0.oncomplete=function(){db.close();if(fin)fin(r&&r.result||null)};
        tx0.onerror=tx0.onabort=function(){db.close();mal()};
      }catch(_){db.close();mal()}
    };
  }catch(_){mal()}
}
function mdTrae(id,fn){mdDB("readonly",function(st){return st.get(id)},function(M){fn(M&&M.formato==="visor-maquinas"?M:null)})}
/* ¿las hojas abiertas son de la máquina que se está diagnosticando? */
function mdPlanoId(){return S&&S.maq?mdIdDe(S.maq):""}
function mdMismo(){return!!MD.M&&mdPlanoId()===MD.id}

/* ---------- señales ---------- */
function mdSen(k){return mdHas(MD.M.senales,k)?MD.M.senales[k]||{}:{}}
function mdLog(k){return mdHas(MD.M.logica,k)?mdArr(MD.M.logica[k]).filter(Boolean):[]}
function mdAux(k){return mdHas(MD.M.auxiliares,k)?MD.M.auxiliares[k]:null}
function mdNom(k){var n=String(mdSen(k).nombre||"");return n===k?"":n}
function mdTipo(k){var s=mdSen(k),w;if(s.tipo)return s.tipo;w=mdLog(k)[0];return w&&w.tipo==="valor"?"numero":"interna"}
function mdNum(k){var t=mdTipo(k);return t==="numero"||t==="AI"||t==="AO"}
function mdClaves(){
  if(MD.claves)return MD.claves;
  var o={},c=window.Intl&&Intl.Collator?new Intl.Collator("es",{numeric:true}).compare:undefined;
  [MD.M.senales,MD.M.logica].forEach(function(q){if(q&&!Array.isArray(q))Object.keys(q).forEach(function(k){o[k]=1})});
  /* primero lo que se puede ver en la máquina: entradas, salidas y analógicas; después lo interno */
  var L=Object.keys(o).sort(c),G=[[],[],[],[]];
  L.forEach(function(k){G[{DI:0,DO:1,AI:2,AO:2}[mdTipo(k)]===undefined?3:{DI:0,DO:1,AI:2,AO:2}[mdTipo(k)]].push(k)});
  return MD.claves=G[0].concat(G[1],G[2],G[3]);
}
/* las señales que nombra una condición; entra también en las condiciones intermedias (ref) */
function mdAtomos(e,acc,vis){
  if(!Array.isArray(e)){if(typeof e==="string"&&!/^-?[\d.]+$/.test(e)&&!/^[A-Z]?\d*#/.test(e))acc[e]=1;return}
  var t=e[0];
  if(t==="sen")acc[e[1]]=1;
  else if(t==="no"||t==="sube"||t==="baja")mdAtomos(e[1],acc,vis);
  else if(t==="y"||t==="o")mdArr(e[1]).forEach(function(x){mdAtomos(x,acc,vis)});
  else if(t==="cmp"||t==="op"){mdAtomos(e[2],acc,vis);mdAtomos(e[3],acc,vis)}
  else if(t==="fn")e.slice(2).forEach(function(x){mdAtomos(x,acc,vis)});
  else if(t==="caso")mdArr(e[1]).forEach(function(p){mdAtomos(p[0],acc,vis);mdAtomos(p[1],acc,vis)});
  else if(t==="ref"&&!vis[e[1]]&&mdAux(e[1])){vis[e[1]]=1;mdAtomos(mdAux(e[1]),acc,vis)}
}
function mdUsa(w,acc){
  function u(q){[q.expr,q.si,q.valor].forEach(function(x){if(x!=null)mdAtomos(x,acc,{})})}
  u(w);if(w.pines)Object.keys(w.pines).forEach(function(p){if(w.pines[p])u(w.pines[p])});
}
/* quién lee cada señal */
function mdLectores(k){
  if(!MD.lect){
    MD.lect=Object.create(null);
    Object.keys(MD.M.logica||{}).forEach(function(d){
      var acc={};mdLog(d).forEach(function(w){mdUsa(w,acc)});
      Object.keys(acc).forEach(function(a){if(a!==d)(MD.lect[a]=MD.lect[a]||[]).push(d)});
    });
  }
  return MD.lect[k]||[];
}

/* ---------- cálculo: 1 = se cumple, 0 = no se cumple, null = falta información ---------- */
function mdVal(k){
  if(mdHas(MD.est,k))return MD.est[k];
  if(mdHas(MD.memo,k))return MD.memo[k];
  if(MD.pila[k])return null;
  var ws=mdLog(k),r=null;
  /* solo bobinas sin condición extra y bloques simples: SET y RESET dependen de lo que pasó antes */
  if(ws.length&&ws.every(function(w){return(w.tipo==="bobina"&&!w.si)||w.tipo==="bloque"})){
    MD.pila[k]=1;
    var v=ws.map(function(w){return w.tipo==="bloque"?mdEvBloque(w,k):mdEv(w.expr)});
    delete MD.pila[k];
    r=v.every(function(x){return x===v[0]})?v[0]:null;
  }
  return MD.memo[k]=r;
}
/* temporizadores a la conexión o desconexión y filtros, suponiendo que el tiempo ya pasó */
function mdEvBloque(w,k){
  var ty=String(w.bloque||""),p=w.pines||{},v=p.IN&&p.IN.expr?mdEv(p.IN.expr):null;
  if(/^(TON|TOF)(_|$)/.test(ty))return k.slice(k.lastIndexOf(".")+1)==="Q"?v:null;
  return ty==="TimeFilter"?v:null;
}
function mdEv(e){
  if(!Array.isArray(e))return null;
  var t=e[0],i,a,b,x,L;
  if(t==="V")return 1;
  if(t==="F")return 0;
  if(t==="sen"){x=mdVal(e[1]);return x==null?null:(x?1:0)}
  if(t==="no"){x=mdEv(e[1]);return x==null?null:1-x}
  if(t==="y"||t==="o"){
    var corta=t==="y"?0:1,falta=false;L=mdArr(e[1]);
    for(i=0;i<L.length;i++){x=mdEv(L[i]);if(x===corta)return corta;if(x==null)falta=true}
    return falta?null:1-corta;
  }
  if(t==="ref"){
    var rk="#ref:"+e[1];
    if(mdHas(MD.memo,rk))return MD.memo[rk];
    if(MD.pila[rk]||!mdAux(e[1]))return null;
    MD.pila[rk]=1;x=mdEv(mdAux(e[1]));delete MD.pila[rk];return MD.memo[rk]=x;
  }
  if(t==="cmp"){
    a=mdN(e[2]);b=mdN(e[3]);if(a==null||b==null)return null;
    switch(e[1]){
      case"=":case"==":return a===b?1:0;
      case"≠":case"<>":case"!=":return a!==b?1:0;
      case">":return a>b?1:0;case"<":return a<b?1:0;
      case">=":case"≥":return a>=b?1:0;case"<=":case"≤":return a<=b?1:0;
    }
  }
  return null;       // flancos y funciones: no se saben sin el PLC
}
function mdN(v){
  if(typeof v==="number")return v;
  if(typeof v==="string"){if(/^-?\d+(\.\d+)?$/.test(v))return parseFloat(v);return mdHas(MD.est,v)?MD.est[v]:null}
  if(Array.isArray(v)&&v[0]==="op"){
    var a=mdN(v[2]),b=mdN(v[3]);if(a==null||b==null)return null;
    switch(v[1]){case"+":return a+b;case"-":return a-b;case"*":return a*b;case"/":return b?a/b:null}
  }
  return null;
}
function mdFija(k,v){
  if(v==null)delete MD.est[k];else MD.est[k]=v;
  MD.memo={};MD.pila={};
  mdLS(MD_LS+MD.id,JSON.stringify(MD.est));
  mdPinta(true);if(mdMismo())render();
}

/* ---------- las hojas del plano, en verde y rojo (solo en pantalla: al imprimir no salen) ---------- */
function mdHalo(g,e){
  if(!mdMismo()||!(e.senal||e.t==="modulo"))return;
  var prog=S.hojas&&/^programa(-\d+)?$/.test(((S.maq.pl||{})[S.hojas[S.cur].id]||{}).id||"");
  function una(k,tr,neg){
    var v=k?mdVal(k):null;if(v==null||mdNum(k))return;
    var c=(v?1:0)!==(neg?1:0)?GRN:RED;
    tr.forEach(function(q){
      var a={fill:"none",stroke:c,"stroke-width":10,"stroke-linecap":"round","stroke-linejoin":"round","stroke-opacity":.32,class:"mdh"};
      if(q.k==="p"){a.points=q.pts.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" ");el(g,q.cerrado?"polygon":"polyline",a)}
      else if(q.k==="c"){a.cx=q.x;a.cy=q.y;a.r=q.r;el(g,"circle",a)}
    });
  }
  /* en la escalera del programa un contacto cerrado (NC) deja pasar cuando su señal está en 0 */
  una(e.senal,e.t==="modulo"?[]:esqTrazos(e),prog&&e.t==="simbolo"&&e.s==="contacto_nc");
  if(e.t==="modulo")(e.canales||[]).forEach(function(c){una(c.senal,[{k:"c",x:c.x,y:e.lado==="abajo"?e.y+e.h:e.y,r:4.5}])});
}
/* al abrir la app con el plano de una máquina que quedó a medio diagnosticar, se vuelve a traer para pintar sus hojas */
function mdHalos(g){
  var id=mdPlanoId();if(!id)return;
  if(!MD.M&&MD.pidio!==id){
    MD.pidio=id;
    if((mdLS(MD_LS+id)||"{}")!=="{}")mdTrae(id,function(M){if(M&&!MD.M){mdPon(M,true);render()}});
  }
  if(mdMismo())(S.esq||[]).forEach(function(e){mdHalo(g,e)});
}
/* las hojas donde está dibujada una señal */
function mdHojas(k){
  if(!mdMismo())return[];
  return hojaViews().map(function(v){
    var e=mdArr(v.esq).filter(function(q){return q.senal===k&&q.t!=="texto"||(q.canales||[]).some(function(c){return c.senal===k})})[0];
    return e?{i:v.i,n:v.n,id:e.id}:null;
  }).filter(Boolean);
}
function mdIrHoja(q){
  mdCierra();showTab("plan");if(S.hojas&&q.i!==S.cur)goHoja(q.i);
  var o=objOf("esq",q.id);if(!o)return;
  var m=esqMid(o);selectObj({kind:"esq",id:q.id});fitBox({x0:m.x-260,y0:m.y-260,x1:m.x+260,y1:m.y+260},10);
}

/* ---------- la escalera de una señal (IEC 61131-3) ----------
   s = serie, p = paralelo, c = contacto, f = flanco, b = caja, w = cable, q = salida.
   El NO de un grupo se reparte hacia los contactos (De Morgan) */
var MD_NEG={"=":"≠","==":"≠","≠":"=","<>":"=","!=":"=",">":"≤","<":"≥",">=":"<","≥":"<","<=":">","≤":">"};
function mdTxt(v){
  if(v==null)return"—";
  if(!Array.isArray(v))return String(v);
  var t=v[0];
  if(t==="sen"||t==="nota")return String(v[1]);
  if(t==="no")return"NO "+mdTxt(v[1]);
  if(t==="y"||t==="o")return"("+mdArr(v[1]).map(mdTxt).join(t==="y"?" Y ":" O ")+")";
  if(t==="sube"||t==="baja")return(t==="sube"?"↑ ":"↓ ")+mdTxt(v[1]);
  if(t==="cmp")return mdTxt(v[2])+" "+v[1]+" "+mdTxt(v[3]);
  if(t==="op")return"("+mdTxt(v[2])+" "+v[1]+" "+mdTxt(v[3])+")";
  if(t==="ref")return"cond. "+v[1];
  if(t==="V")return"siempre";
  if(t==="F")return"nunca";
  if(t==="fn")return v[1]+"("+v.slice(2).map(mdTxt).join(", ")+")";
  if(t==="caso")return"según condición ("+mdArr(v[1]).length+" casos)";
  return JSON.stringify(v);
}
function mdHojasExpr(e){
  if(!Array.isArray(e))return 1;
  if(e[0]==="y"||e[0]==="o")return mdArr(e[1]).reduce(function(a,x){return a+mdHojasExpr(x)},0);
  return e[0]==="no"||e[0]==="sube"||e[0]==="baja"?mdHojasExpr(e[1]):1;
}
function mdNorm(e,neg,prof){
  if(!Array.isArray(e))return{t:"b",s:String(e)};
  var t=e[0],ex=neg?["no",e]:e;
  if(t==="V"||t==="F")return(t==="V")!==neg?{t:"w"}:{t:"b",s:"nunca",e:["F"]};
  if(t==="sen")return{t:"c",k:String(e[1]),neg:neg,e:ex};
  if(t==="no")return mdNorm(e[1],!neg,prof);
  if(t==="y"||t==="o"){
    var ser=(t==="y")!==neg,L=[];
    mdArr(e[1]).forEach(function(x){var n=mdNorm(x,neg,prof);if(n.t===(ser?"s":"p"))L=L.concat(n.h);else L.push(n)});
    if(ser)L=L.filter(function(n){return n.t!=="w"});
    if(!L.length)return ser?{t:"w"}:{t:"b",s:"nunca",e:["F"]};
    if(!ser&&L.some(function(n){return n.t==="w"}))return{t:"w"};
    return L.length===1?L[0]:{t:ser?"s":"p",h:L};
  }
  if(t==="ref"){
    var a=mdAux(e[1]);
    if(a&&prof<4&&mdHojasExpr(a)<=14)return mdNorm(a,neg,prof+1);
    return{t:"b",s:(neg?"NO ":"")+"cond. "+e[1],e:ex};
  }
  if((t==="sube"||t==="baja")&&!neg&&Array.isArray(e[1])&&e[1][0]==="sen")return{t:"f",k:String(e[1][1]),up:t==="sube",e:e};
  if(t==="cmp"){
    var k=typeof e[2]==="string"&&mdHas(MD.M.senales,e[2])?e[2]:"";
    return neg&&!MD_NEG[e[1]]?{t:"b",s:"NO "+mdTxt(e),e:ex,k:k}:{t:"b",s:mdTxt(e[2])+" "+(neg?MD_NEG[e[1]]:e[1])+" "+mdTxt(e[3]),e:ex,k:k};
  }
  return{t:"b",s:(neg?"NO ":"")+mdTxt(e),e:ex};
}
function mdMide(n){
  var F={c:[136,84,42],f:[136,84,42],b:[210,84,42],q:[146,84,42],w:[30,30,15]}[n.t];
  if(F){n.w=n.t==="q"&&n.caja?200:F[0];n.a=F[1];n.y=F[2];return n}
  n.h.forEach(mdMide);
  var mx=function(f){return Math.max.apply(null,n.h.map(f))};
  if(n.t==="s"){n.w=n.h.reduce(function(a,q){return a+q.w},0);n.y=mx(function(q){return q.y});n.a=mx(function(q){return q.a+n.y-q.y})}
  else{n.w=mx(function(q){return q.w})+36;n.a=n.h.reduce(function(a,q){return a+q.a},0);n.y=n.h[0].y}
  return n;
}
/* un renglón por cada cosa que escribe la señal (un bloque da uno por entrada) */
function mdRenglones(k){
  var out=[];
  function cond(si,ex){var L=[];if(si)L.push(si);if(ex)L.push(ex);return L.length?(L.length>1?["y",L]:L[0]):null}
  function pon(t,e,q){out.push({t:t,e:e,n:{t:"s",fijo:1,h:[e?mdNorm(e,false,0):{t:"w"},Object.assign({t:"q",k:k},q)]}})}
  mdLog(k).forEach(function(w){
    var t=[MD_TT[w.tipo]||w.tipo,w.bloque,w.instancia,w.donde].filter(Boolean).join(" · ");
    if(w.tipo==="pista")out.push({t:t,nota:String(w.texto||"")});
    else if(w.tipo==="bobina"||w.tipo==="set"||w.tipo==="reset")pon(t,cond(w.si,w.expr),{letra:w.tipo==="set"?"S":w.tipo==="reset"?"R":""});
    else if(w.tipo==="temporizador")pon(t,cond(w.si,w.expr),{caja:"Temporizador",l2:String(w.param||k)});
    else if(w.tipo==="valor")pon(t,cond(w.si),{caja:k+" :=",l2:mdTxt(w.valor)});
    else if(w.tipo==="bloque")Object.keys(w.pines||{}).forEach(function(p){
      var q=w.pines[p]||{},kp=w.instancia&&mdHas(MD.M.senales,w.instancia+"."+p)?w.instancia+"."+p:k;
      pon(t+" · entrada "+p,cond(q.si||w.si,q.expr),{k:kp,caja:(w.bloque||"Bloque")+" "+(w.instancia||""),l2:p+(!q.expr&&q.valor!=null?" := "+mdTxt(q.valor):"")});
    });
  });
  return out;
}
/* dibuja los renglones. Devuelve {svg, w, corto}; al tocar un contacto llama a fn(señal) */
function mdEscalera(k,mas,fn){
  var ks=[k],TOPE=60,corto=false,rs=[],W=330,X=16,y=6;
  if(mas){
    var acc={};mdLog(k).forEach(function(w){mdUsa(w,acc)});
    Object.keys(acc).forEach(function(a){if(a!==k&&ks.length<12&&mdLog(a).length&&!/^[DA]I$/.test(mdTipo(a)))ks.push(a)});
  }
  ks.forEach(function(q,i){
    if(i)rs.push({sec:q});
    mdRenglones(q).forEach(function(r){if(rs.length>=TOPE){corto=true;return}if(r.n){mdMide(r.n);W=Math.max(W,r.n.w)}rs.push(r)});
  });
  var svg=el(null,"svg",{class:"mdesc",role:"img","aria-label":"Escalera de "+k}),gh=el(svg,"g",{}),g=el(svg,"g",{}),gt=el(svg,"g",{});
  function cab(x1,x2,yy){if(x2-x1>.5)el(g,"line",{x1:f1(x1),y1:f1(yy),x2:f1(x2),y2:f1(yy),stroke:INK,"stroke-width":1.8})}
  function ver(x,y1,y2,w){el(g,"line",{x1:f1(x),y1:f1(y1),x2:f1(x),y2:f1(y2),stroke:INK,"stroke-width":w||1.8})}
  function txt(x,yy,s,z,an,c,b){return el(g,"text",{x:f1(x),y:f1(yy),"font-size":z,"text-anchor":an||"middle",fill:c||INK,"font-weight":b?700:400},s)}
  function tramo(d,c){el(g,"path",{d:d,fill:"none",stroke:c||RED,"stroke-width":2.2,"stroke-linecap":"round"})}
  function halo(v,x,yy,w,a){if(v!=null)el(gh,"rect",{x:f1(x-w/2),y:f1(yy-a/2),width:w,height:a,rx:7,fill:v?GRN:RED,"fill-opacity":.3,class:v?"mdv1":"mdv0"})}
  function toca(q,x,yy,w){
    if(!q)return;
    if(q===MD.toc)el(gh,"rect",{x:f1(x-w/2),y:f1(yy-34),width:w,height:74,rx:8,fill:"none",stroke:SELC,"stroke-width":2.5});
    var r=el(gt,"rect",{x:f1(x-w/2),y:f1(yy-36),width:w,height:78,fill:"transparent",class:"mdt","data-k":q});
    r.style.cursor="pointer";el(r,"title",{},q+(mdNom(q)?" · "+mdNom(q):""));r.addEventListener("click",function(){fn(q)});
  }
  function nombres(q,cx,yy,w){txt(cx,yy-20,mpCorta(q,13,w-6),13,"middle",INK,1);if(mdNom(q))txt(cx,yy+31,mpCorta(mdNom(q),11,w-6),11)}
  function pon(n,x,y0,an){
    var yy=y0+n.y,cx=x+n.w/2;
    if(n.t==="w"){cab(x,x+an,yy);return}
    if(n.t==="s"){
      var px=x;n.h.forEach(function(q,i){var w=q.w+(i===(n.fijo?0:n.h.length-1)?an-n.w:0);pon(q,px,y0+n.y-q.y,w);px+=w});return;
    }
    if(n.t==="p"){
      var ya=y0,f0=0,fz=0;
      n.h.forEach(function(q,i){pon(q,x+18,ya,an-36);fz=ya+q.y;if(!i)f0=fz;cab(x+8,x+18,fz);cab(x+an-18,x+an-8,fz);ya+=q.a});
      ver(x+8,f0,fz);ver(x+an-8,f0,fz);cab(x,x+8,yy);cab(x+an-8,x+an,yy);return;
    }
    if(n.t==="c"||n.t==="f"){
      halo(mdEv(n.e),cx,yy,36,32);cab(x,cx-7,yy);cab(cx+7,x+an,yy);
      tramo("M"+f1(cx-7)+" "+f1(yy-12)+"v24M"+f1(cx+7)+" "+f1(yy-12)+"v24"+(n.neg?"M"+f1(cx-11)+" "+f1(yy+12)+"l22 -24":""));
      if(n.t==="f")txt(cx,yy+5,n.up?"P":"N",12,"middle",RED,1);
      nombres(n.k,cx,yy,n.w);toca(n.k,cx,yy,n.w-8);return;
    }
    if(n.t==="b"||n.caja){
      var bw=n.w-16;if(n.t==="b")halo(n.e?mdEv(n.e):null,cx,yy,bw,48);
      cab(x,x+8,yy);cab(x+n.w-8,x+an,yy);el(g,"rect",{x:f1(x+8),y:f1(yy-24),width:bw,height:48,fill:"none",stroke:RED,"stroke-width":1.8});
      if(n.t==="b")txt(cx,yy+4,mpCorta(n.s,12,bw-10),12);else{txt(cx,yy-5,mpCorta(n.caja,12,bw-10),12,"middle",INK,1);txt(cx,yy+13,mpCorta(n.l2,12,bw-10),12)}
      toca(n.k,cx,yy,bw);return;
    }
    halo(mdVal(n.k),cx,yy,36,32);cab(x,cx-12,yy);cab(cx+12,x+an,yy);
    el(g,"circle",{cx:f1(cx),cy:f1(yy),r:12,fill:"none",stroke:RED,"stroke-width":2.2});if(n.letra)txt(cx,yy+5,n.letra,14,"middle",RED,1);
    nombres(n.k,cx,yy,n.w);toca(n.k,cx,yy,n.w-8);
  }
  var ini=0,fin=0,num=0;
  rs.forEach(function(r){
    if(r.sec){y+=10;txt(X,y+16,mpCorta("Alimenta: "+r.sec+(mdNom(r.sec)?" · "+mdNom(r.sec):""),14,W,1),14,"start",INK,1);y+=30;return}
    if(r.nota!==undefined){mpRenglones("Nota: "+r.nota,12,W-10).forEach(function(s){txt(X+6,y+14,s,12,"start");y+=16});y+=8;return}
    var v=r.e?mdEv(r.e):null;num++;
    txt(X+6,y+13,mpCorta(num+". "+r.t,12,W-(v==null?10:100)),12,"start","#5d667c");
    if(v!=null)txt(X+W-6,y+13,v?"se cumple":"no se cumple",12,"end",v?DGRN:RED,1);
    y+=20;pon(r.n,X,y,W);if(!ini)ini=y+r.n.y;fin=y+r.n.y;y+=r.n.a+8;
  });
  if(ini){ver(X,ini-26,fin+26,3);ver(X+W,ini-26,fin+26,3)}
  if(corto){txt(X+6,y+14,"Hay más renglones; se muestran los primeros.",12,"start");y+=22}
  var w=W+2*X,a=Math.max(60,y+4);
  svg.setAttribute("viewBox","0 0 "+f1(w)+" "+f1(a));svg.setAttribute("width",f1(w*MD.zoom));svg.setAttribute("height",f1(a*MD.zoom));
  return svg;
}

/* ---------- la pantalla ---------- */
var MD_CSS="#mdg{position:fixed;top:0;right:0;bottom:0;left:0;z-index:8;display:flex;flex-direction:column;background:var(--bar);color:var(--text);font-family:var(--ui);font-size:15px;line-height:1.4}#mdg[hidden]{display:none}"+
"#mdg .mdh1{flex:none;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;background:#fff;border-bottom:1px solid var(--line)}#mdg .mdh1 b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px}"+
"#mdg .mdtabs{flex:none;display:flex;background:#fff;border-bottom:1px solid var(--line)}#mdg .mdtabs button{flex:1;min-height:44px;border:0;border-bottom:3px solid transparent;background:none;font:600 15px var(--ui);color:var(--mut);cursor:pointer}#mdg .mdtabs button[aria-pressed=true]{color:var(--acc);border-color:var(--acc)}"+
"#mdg .mdb{flex:1;min-height:0;overflow:auto;padding:10px 10px calc(24px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}"+
"#mdg input,#mdg select{height:44px;min-width:0;padding:0 10px;border:1px solid var(--line);border-radius:9px;font-size:16px;color:var(--text);background:#fff}#mdg .mdfil{display:flex;gap:8px;margin-bottom:8px}#mdg .mdfil input{flex:1}#mdg .mdfil select{max-width:46%}"+
"#mdg .mdc{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px}#mdg h4{margin:0 0 6px;font-size:15px}#mdg p{margin:0 0 6px}#mdg .mut{color:var(--mut);font-size:13px}#mdg .k{font-weight:700;overflow-wrap:anywhere}"+
"#mdg .mdr{display:flex;align-items:center;gap:6px;background:#fff;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;padding-right:8px}#mdg .mdr .a{flex:1;min-width:0;min-height:48px;padding:6px 0;border:0;background:none;text-align:left;font:inherit;color:inherit;cursor:pointer}#mdg .mdr .a span{display:block;font-size:13px;color:var(--mut)}#mdg .mdr .tp{flex:none;font-size:12px;color:var(--mut)}"+
"#mdg .mdp{flex:none;width:46px;height:46px;padding:0;border:0;background:none;display:grid;place-items:center;cursor:pointer}#mdg .mdp i{width:28px;height:28px;border-radius:50%;border:2px solid #8a94a3;display:grid;place-items:center;font:700 14px var(--ui);color:#5d667c;box-sizing:border-box}#mdg .mdp.v1 i{background:#1b7a33;border-color:#1b7a33;color:#fff}#mdg .mdp.v0 i{background:#c5202c;border-color:#c5202c;color:#fff}#mdg .mdp.calc i{border-style:dashed;border-color:#fff;outline:2px dashed currentColor;outline-offset:0}#mdg .mdp.v1.calc i{outline-color:#1b7a33}#mdg .mdp.v0.calc i{outline-color:#c5202c}"+
"#mdg .mdst{display:flex;gap:6px;margin:8px 0}#mdg .mdst button{flex:1;min-height:44px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:600 14px var(--ui);color:var(--text);cursor:pointer}#mdg .mdst button.on{background:#5d667c;border-color:#5d667c;color:#fff}#mdg .mdst button.on.v1{background:#1b7a33;border-color:#1b7a33}#mdg .mdst button.on.v0{background:#c5202c;border-color:#c5202c}#mdg .mdst input{flex:1}"+
"#mdg .mdch{display:flex;flex-wrap:wrap;gap:6px}#mdg .chp{display:inline-flex;align-items:center;max-width:100%;border:1px solid var(--line);border-radius:10px;background:#fff}#mdg .chp.v1{background:#e6f5ea;border-color:#1b7a33}#mdg .chp.v0{background:#fdeaea;border-color:#c5202c}#mdg .chp .a{min-width:0;min-height:44px;border:0;background:none;padding:4px 10px 4px 0;text-align:left;font:600 14px/1.25 var(--ui);color:var(--acc);overflow-wrap:anywhere;cursor:pointer}#mdg .chp .a.solo{padding-left:10px}#mdg .chp .a span{display:block;font-weight:400;font-size:12.5px;color:var(--mut)}"+
"#mdg .mdg0{border-left:3px solid var(--line);padding:4px 0 4px 9px;margin:6px 0}#mdg .mdg0.v1{border-color:#1b7a33}#mdg .mdg0.v0{border-color:#c5202c}#mdg .gl{font-size:12.5px;font-weight:700;color:var(--mut);margin-bottom:4px}#mdg .cmp{display:inline-block;padding:8px 10px;border-radius:9px;background:#eef1f7;overflow-wrap:anywhere}#mdg .cmp.v1{background:#e6f5ea}#mdg .cmp.v0{background:#fdeaea}#mdg summary{min-height:40px;display:flex;align-items:center;cursor:pointer;color:var(--acc);font-weight:600}"+
"#mdg .res{font-weight:700;font-size:13px;color:var(--mut)}#mdg .res.v1{color:#1b7a33}#mdg .res.v0{color:#c5202c}#mdg .mdw{border-top:1px solid var(--line);padding:8px 0}#mdg .mdw:first-of-type{border-top:0}"+
"#mdg .mdes{overflow:auto;max-height:58vh;border:1px solid var(--line);border-radius:9px;background:#fffefb;margin:8px 0}#mdg .mdesc{display:block}#mdg .mdesc text{font-family:'Patrick Hand','Segoe Print',cursive}#mdg .mdla{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#mdg label.mdla{min-height:44px;font-size:14px}#mdg label.mdla input{width:20px;height:20px}"+
"#mdg .mdf.v1{border-left:5px solid #c5202c}#mdg .mdf.v0{border-left:5px solid #1b7a33}#mdg ol{margin:8px 0;padding-left:20px}#mdg li{margin-bottom:4px}"+
"@media (min-width:1000px){#mdg{left:auto;width:540px;border-left:1px solid var(--line);box-shadow:-8px 0 24px rgba(15,20,40,.16)}}";
function mdCaja(){
  if(!MD.el){
    document.head.appendChild(h("style",{text:MD_CSS}));
    MD.el=h("div",{id:"mdg",role:"region","aria-label":"Diagnóstico de la máquina"});MD.el.hidden=true;
    $("app").insertBefore(MD.el,$("dlg"));
  }
  return MD.el;
}
function mdAbierto(){return!!MD.el&&!MD.el.hidden}
function mdCierra(){if(mdAbierto())MD.el.hidden=true}
/* un paso atrás: a la señal de antes y, si no hay, al plano. Lo usa también el botón Atrás del teléfono */
function mdAtras(){
  if(!mdAbierto())return false;
  if(MD.hist.length){var q=MD.hist.pop();MD.tab=q.tab;MD.k=q.k;MD.toc="";mdPinta();MD.el.querySelector(".mdb").scrollTop=q.y;return true}
  mdCierra();return true;
}
function mdVe(tab,k){
  var b=MD.el&&MD.el.querySelector(".mdb");
  if(mdAbierto()&&b)MD.hist.push({tab:MD.tab,k:MD.k,y:b.scrollTop});
  if(MD.hist.length>60)MD.hist.shift();
  MD.tab=tab;MD.k=k||"";MD.toc="";mdPinta();
}
function mdSenal(k){mdVe("sen",k)}

/* abrir el diagnóstico: con la máquina del plano abierto, la que ya está cargada o la última que se usó en este aparato */
function openDiag(k){
  $("dlg").hidden=true;closeMenu();
  function ya(){mdCaja().hidden=false;MD.hist=[];if(k){MD.k=k;MD.tab="sen"}mdPinta()}
  var id=mdPlanoId();
  if(MD.M&&(!id||id===MD.id)){ya();return}
  id=id||mdLS(MD_ULT)||"";
  if(!id){MD.M=null;ya();return}
  mdTrae(id,function(M){if(M)mdPon(M);else MD.M=null;ya()});
}
function mdAbrirM(M){$("dlg").hidden=true;mdPon(M);mdCaja().hidden=false;mdPinta()}
function mdVacio(b){
  var n=S.maq&&(S.maq.nombre||S.maq.id);
  b.appendChild(h("div",{class:"mdc"},[
    h("h4",{text:n?"Falta el archivo de "+n:"Carga una máquina"}),
    h("p",{text:n?"El plano abierto solo trae los dibujos. Para diagnosticar hace falta el .json de esta máquina, que lleva el programa y las fallas.":"El diagnóstico usa el .json de la máquina, que lleva las señales, el programa y las fallas."}),
    h("p",{class:"mut",text:"El archivo se lee en este aparato; no se envía a ningún lado."}),
    h("div",{class:"mdla"},[mkBtn("Cargar archivo .json…","on",function(){
      maqPickFile(function(t){var r=maqParse(t);if(r.err){toastMd(r.err);return}mdAbrirM(r.M)},true);
    })].concat(typeof MAQ_EJEMPLOS==="undefined"?[]:MAQ_EJEMPLOS.map(function(q){return mkBtn(q.n,"",function(){mdAbrirM(JSON.parse(q.json))},"Diagnosticar "+q.n)}))),
    h("p",{id:"mdMsg",class:"mut",role:"status"})
  ]));
}
function toastMd(t){var m=$("mdMsg");if(m)m.textContent=t;else toast(t)}

/* ---------- piezas de la pantalla ---------- */
function mdCls(v){return v==null?"":(v?" v1":" v0")}
/* el círculo de una señal: cada toque pasa de «no sé» a 1, a 0 y otra vez a «no sé» */
function mdPunto(k){
  if(mdNum(k)){
    var i=h("input",{type:"text",inputmode:"decimal",placeholder:"?","aria-label":"Valor de "+k});i.style.cssText="width:72px;flex:none;margin:1px 6px 1px 1px";
    if(mdHas(MD.est,k))i.value=MD.est[k];
    i.addEventListener("change",function(){mdPonNum(k,i)});return i;
  }
  var v=mdVal(k),mano=mdHas(MD.est,k),b=h("button",{type:"button",class:"mdp"+mdCls(v)+(v!=null&&!mano?" calc":""),"aria-label":k+": "+(v==null?"no se sabe":v?"encendida":"apagada")+(v!=null&&!mano?" (calculada)":"")+". Toca para cambiar"},[h("i",{text:v==null?"?":String(v?1:0)})]);
  b.addEventListener("click",function(){mdFija(k,!mano?1:(MD.est[k]?0:null))});
  return b;
}
function mdPonNum(k,i){var s=i.value.trim().replace(",","."),n=Number(s);if(!s)mdFija(k,null);else if(isFinite(n))mdFija(k,n);else i.value=mdHas(MD.est,k)?MD.est[k]:""}
function mdEnlace(k,solo){
  var a=h("button",{type:"button",class:"a"+(solo?" solo":"")},[k,mdNom(k)?h("span",{text:mdNom(k)}):null]);
  a.addEventListener("click",function(){mdSenal(k)});return a;
}
function mdChip(k){return h("span",{class:"chp"+mdCls(mdNum(k)?null:mdVal(k))},[mdPunto(k),mdEnlace(k)])}
function mdChips(L){return h("div",{class:"mdch"},L.map(mdChip))}
function mdRes(v,si,no,x){return h("span",{class:"res"+mdCls(v),text:v==null?(x||"falta información"):(v?si||"se cumple":no||"no se cumple")})}
/* la condición como lista: grupos «todas» y «alguna» */
function mdArbol(e,prof){
  prof=prof||0;
  if(!Array.isArray(e))return h("span",{class:"cmp",text:String(e)});
  var t=e[0],v=mdEv(e);
  if(t==="sen")return h("div",{class:"mdch"},[mdChip(String(e[1]))]);
  if(t==="y"||t==="o"||t==="no"||t==="sube"||t==="baja"){
    var L=t==="y"||t==="o"?mdArr(e[1]):[e[1]],s=[],o=[],g=h("div",{class:"mdg0"+mdCls(v)},[h("div",{class:"gl",text:{y:"Se necesitan todas",o:"Basta con una",no:"Debe estar apagada (NO)",sube:"Justo cuando pasa a 1",baja:"Justo cuando pasa a 0"}[t]})]);
    /* lo más común en un programa, «NO señal», va en la misma línea que las demás */
    L.forEach(function(x){if(Array.isArray(x)&&x[0]==="sen")s.push(String(x[1]));else o.push(x)});
    if(s.length)g.appendChild(mdChips(s));
    o.forEach(function(x){g.appendChild(mdArbol(x,prof+1))});
    return g;
  }
  if(t==="ref"){
    var d=h("details",{},[h("summary",{},["Condición intermedia "+e[1]+" · ",mdRes(v)])]);
    d.addEventListener("toggle",function(){if(d.open&&d.childNodes.length===1)d.appendChild(prof>25||!mdAux(e[1])?h("p",{class:"mut",text:"No está en el archivo."}):mdArbol(mdAux(e[1]),prof+1))});
    return d;
  }
  var acc={},q=h("div",{class:"mdg0"+mdCls(v)},[h("span",{class:"cmp"+mdCls(v),text:mdTxt(e)})]);
  mdAtomos(e,acc,{});
  var ks=Object.keys(acc).filter(function(k){return mdHas(MD.M.senales,k)||mdLog(k).length});
  if(ks.length){var c=mdChips(ks.slice(0,20));c.style.marginTop="6px";q.appendChild(c)}
  return q;
}
/* los tres botones grandes: no sé, encendida, apagada (o la casilla del número) */
function mdBotones(k){
  var w=h("div",{class:"mdst",role:"group","aria-label":"Estado de "+k}),mano=mdHas(MD.est,k);
  if(mdNum(k)){
    var i=h("input",{type:"text",inputmode:"decimal",placeholder:"Valor que ves en la máquina","aria-label":"Valor de "+k});if(mano)i.value=MD.est[k];
    i.addEventListener("change",function(){mdPonNum(k,i)});w.appendChild(i);return w;
  }
  [["No sé",null,""],["1 · Encendida",1,"v1"],["0 · Apagada",0,"v0"]].forEach(function(q){
    var on=q[1]==null?!mano:mano&&(MD.est[k]?1:0)===q[1],b=h("button",{type:"button",class:q[2]+(on?" on":""),"aria-pressed":on?"true":"false",text:q[0]});
    b.addEventListener("click",function(){mdFija(k,q[1])});w.appendChild(b);
  });
  return w;
}

/* ---------- las tres vistas ---------- */
function mdFiltro(b,ph,val,opts,cur,fn){
  var i=h("input",{type:"search",placeholder:ph,"aria-label":ph}),s=null;i.value=val;
  if(opts){s=h("select",{"aria-label":"Mostrar"});opts.forEach(function(o){var q=h("option",{value:o[0],text:o[1]});if(o[0]===cur)q.selected=true;s.appendChild(q)});s.addEventListener("change",function(){fn(i.value,s.value)})}
  i.addEventListener("input",function(){fn(i.value,s?s.value:"")});
  b.appendChild(h("div",{class:"mdfil"},[i,s]));
}
function mdBusca(s){return maqSinTilde(s).split(/\s+/).filter(Boolean)}
function mdCabe(t,p){t=maqSinTilde(t);return p.every(function(x){return t.indexOf(x)>=0})}
function mdMas(L,n,fn){if(n>MD.n)L.appendChild(h("p",{class:"mut"},["Se muestran "+MD.n+" de "+n+". ",mkBtn("Ver más","",function(){MD.n+=100;fn()})]))}
function mdVSenales(b){
  mdFiltro(b,"Buscar señal o nombre",MD.q,[["","Todas"],["io","Entradas y salidas"],["DI","Entradas"],["DO","Salidas"],["est","Con estado puesto"]],MD.tipo,function(q,t){MD.q=q;MD.tipo=t;MD.n=60;lista()});
  var L=h("div",{});b.appendChild(L);
  function lista(){
    L.textContent="";
    var p=mdBusca(MD.q),n=0,puestos=Object.keys(MD.est).length;
    if(puestos)L.appendChild(h("div",{class:"mdla",style:"margin-bottom:8px"},[h("span",{class:"mut",text:puestos+(puestos===1?" estado puesto a mano.":" estados puestos a mano.")}),mkBtn("Borrar estados","",function(){MD.est={};mdFija("",null)})]));
    mdClaves().forEach(function(k){
      var s=mdSen(k),t=mdTipo(k);
      if(MD.tipo==="io"?!/^[DA][IO]$/.test(t):MD.tipo==="est"?!mdHas(MD.est,k):MD.tipo&&t!==MD.tipo)return;
      if(p.length?!mdCabe(k+" "+(s.nombre||"")+" "+(s.descripcion||"")+" "+(s.dispositivo||"")+" "+(s.modulo||"")+" "+(s.borne||""),p):s.reserva)return;
      if(++n>MD.n)return;
      L.appendChild(h("div",{class:"mdr"},[mdPunto(k),mdEnlace(k),h("span",{class:"tp",text:MD_TS[t]||t})]));
    });
    mdMas(L,n,lista);
    if(!n)L.appendChild(h("p",{class:"mut",text:"Ninguna señal coincide."}));
  }
  lista();
}
function mdVUna(b){
  var k=MD.k,s=mdSen(k),t=mdTipo(k),ws=mdLog(k),v=mdVal(k),mano=mdHas(MD.est,k),c=h("div",{class:"mdc"}),dt=[];
  c.appendChild(h("h4",{class:"k",text:k}));
  if(s.nombre)c.appendChild(h("p",{text:s.nombre}));
  if(s.descripcion&&s.descripcion!==s.nombre)c.appendChild(h("p",{class:"mut",text:s.descripcion}));
  dt=[MD_TS[t]||t,s.modulo&&"Módulo "+s.modulo,s.borne&&"Borne "+s.borne,s.dispositivo&&"Dispositivo "+s.dispositivo].filter(Boolean);
  c.appendChild(h("p",{class:"mut",text:dt.join(" · ")}));
  mdArr(s.notas).forEach(function(n){c.appendChild(h("p",{class:"mut",text:"Nota: "+n}))});
  c.appendChild(mdBotones(k));
  if(!mano&&v!=null&&!mdNum(k))c.appendChild(h("p",{},["Calculada: ",mdRes(v,"encendida","apagada")]));
  mdHojas(k).slice(0,6).forEach(function(q){c.appendChild(mkBtn("Ver en la hoja «"+q.n+"»","",function(){mdIrHoja(q)}))});
  b.appendChild(c);

  c=h("div",{class:"mdc"},[h("h4",{text:"Qué la enciende o la cambia"})]);
  if(!ws.length)c.appendChild(h("p",{class:"mut",text:/^[DA]I$/.test(t)?"Es una entrada: la enciende el sensor, botón o contacto en la máquina, no el programa.":"El archivo no trae qué la escribe."}));
  else{
    c.appendChild(mkSeg("",[["esc","Escalera"],["lis","Lista"]],MD.modo,function(m){MD.modo=m;mdPinta(true)}));
    if(MD.modo==="esc"){
      var inc=h("input",{type:"checkbox"});inc.checked=MD.mas;inc.addEventListener("change",function(){MD.mas=inc.checked;mdPinta(true)});
      c.appendChild(h("div",{class:"mdla"},[mkBtn("−","sq",function(){MD.zoom=Math.max(.5,MD.zoom/1.25);mdPinta(true)},"Alejar la escalera"),mkBtn("+","sq",function(){MD.zoom=Math.min(3,MD.zoom*1.25);mdPinta(true)},"Acercar la escalera"),h("label",{class:"mdla"},[inc,"Con las internas que la alimentan"])]));
      c.appendChild(h("div",{class:"mdes"},[mdEscalera(k,MD.mas,function(q){MD.toc=q;mdPinta(true)})]));
      if(MD.toc){
        c.appendChild(h("div",{id:"mdToc"},[h("p",{},[h("span",{class:"k",text:MD.toc}),mdNom(MD.toc)?" · "+mdNom(MD.toc):""]),mdBotones(MD.toc),MD.toc===k?null:mkBtn("Ver qué la enciende","on",function(){mdSenal(MD.toc)})]));
      }else c.appendChild(h("p",{class:"mut",text:"Toca un contacto para poner su estado o seguirlo. Verde deja pasar, rojo no deja pasar."}));
    }else ws.forEach(function(w){
      var val=w.tipo==="valor"||w.tipo==="pista",r=val?null:w.tipo==="bloque"?mdEvBloque(w,k):mdEv(w.si?["y",[w.si,w.expr]]:w.expr),
          d=h("div",{class:"mdw"},[h("p",{},[h("b",{text:(MD_TT[w.tipo]||w.tipo)+(w.bloque?" "+w.bloque:"")+(w.param?" "+w.param:"")}),val?null:" · ",val?null:mdRes(r)]),h("p",{class:"mut",text:[w.instancia,w.donde,w.nota].filter(Boolean).join(" · ")})]);
      if(w.si){d.appendChild(h("div",{class:"gl",text:"Solo si"}));d.appendChild(mdArbol(w.si))}
      if(w.tipo==="pista")d.appendChild(h("p",{text:String(w.texto||"")}));
      else if(w.tipo==="valor"){d.appendChild(h("div",{class:"gl",text:"Valor que le pone"}));d.appendChild(mdArbol(w.valor))}
      else if(w.tipo==="bloque")Object.keys(w.pines||{}).forEach(function(p){
        var q=w.pines[p]||{};d.appendChild(h("div",{class:"gl",text:"Entrada "+p}));if(q.si)d.appendChild(mdArbol(["y",[q.si]]));d.appendChild(mdArbol(q.expr||q.valor));
      });
      else d.appendChild(mdArbol(w.expr));
      c.appendChild(d);
    });
    if(ws.some(function(w){return w.tipo==="bloque"&&/^(TON|TOF)(_|$)/.test(w.bloque||"")}))c.appendChild(h("p",{class:"mut",text:"En los temporizadores se supone que el tiempo ya pasó."}));
    if(ws.some(function(w){return w.tipo==="set"||w.tipo==="reset"}))c.appendChild(h("p",{class:"mut",text:"Con SET y RESET cuenta lo que pasó antes: si sabes cómo está, ponlo arriba a mano."}));
  }
  b.appendChild(c);

  var fs=mdArr(MD.M.fallas).filter(function(f){return f&&(f.senal===k||f.origen===k||mdArr(f.revisar).indexOf(k)>=0)});
  if(fs.length){
    c=h("div",{class:"mdc"},[h("h4",{text:"Fallas relacionadas ("+fs.length+")"})]);
    fs.slice(0,12).forEach(function(f){c.appendChild(mkBtn(String(f.nombre||f.id),"",function(){MD.gf="";MD.qf=String(f.nombre||f.id);mdVe("fal")}))});
    b.appendChild(c);
  }
  var le=mdLectores(k);
  c=h("div",{class:"mdc"},[h("h4",{text:"Dónde se usa ("+le.length+")"})]);
  if(le.length)c.appendChild(mdChips(le.slice(0,40)));else c.appendChild(h("p",{class:"mut",text:"Ningún renglón del programa la lee."}));
  if(le.length>40)c.appendChild(h("p",{class:"mut",text:"Y "+(le.length-40)+" más."}));
  b.appendChild(c);
}
function mdVFallas(b){
  var F=mdArr(MD.M.fallas).filter(Boolean),G=mdArr(MD.M.grupos_fallas).filter(Boolean);
  if(!F.length){b.appendChild(h("p",{class:"mut",text:"El archivo de esta máquina no trae fallas."}));return}
  mdFiltro(b,"Buscar falla o código",MD.qf,G.length?[["","Todos los grupos"]].concat(G.map(function(g){return[String(g.id),String(g.nombre||g.id)]})):null,MD.gf,function(q,g){MD.qf=q;MD.gf=g;MD.n=60;lista()});
  var L=h("div",{});b.appendChild(L);
  function lista(){
    L.textContent="";
    var p=mdBusca(MD.qf),R=F.filter(function(f){
      return(!MD.gf||String(f.grupo)===MD.gf)&&(!p.length||mdCabe([f.nombre,f.senal,f.origen,f.codigo,f.unidad,f.descripcion].concat(mdArr(f.pasos)).join(" "),p));
    }).map(function(f,i){return{f:f,i:i,v:f.causa?mdEv(f.causa):(f.senal?mdVal(f.senal):null)}});
    var o=function(q){return q.v==null?1:(q.v?0:2)};
    R.sort(function(a,z){return o(a)-o(z)||a.i-z.i});
    R.slice(0,MD.n).forEach(function(q){
      var f=q.f,ks=[],acc={},c=h("div",{class:"mdc mdf"+mdCls(q.v)},[
        h("h4",{text:(f.codigo!=null?"#"+f.codigo+" · ":"")+(f.nombre||f.id)}),
        h("p",{},[q.v==null?h("span",{class:"res",text:"sin datos"}):h("span",{class:"res "+(q.v?"v0":"v1"),text:q.v?"causa presente":"causa no presente"}),h("span",{class:"mut",text:[f.unidad,f.donde].filter(Boolean).map(function(s){return" · "+s}).join("")})])]);
      if(f.descripcion)c.appendChild(h("p",{text:String(f.descripcion)}));
      /* las señales a revisar: las de la causa y las que anota la falla */
      if(f.causa)mdAtomos(f.causa,acc,{});
      ks=Object.keys(acc).slice(0,8);mdArr(f.revisar).concat(f.origen||[]).forEach(function(k){if(ks.indexOf(k)<0)ks.push(k)});
      ks=ks.filter(function(k){return k!==f.senal}).slice(0,12);
      if(ks.length){c.appendChild(h("div",{class:"gl",text:"Señales a revisar"}));c.appendChild(mdChips(ks))}
      if(mdArr(f.pasos).length)c.appendChild(h("ol",{},f.pasos.map(function(s){return h("li",{text:String(s)})})));
      if(f.senal){c.appendChild(h("div",{class:"gl",text:"Señal de la falla"}));c.appendChild(mdChips([String(f.senal)]))}
      if(f.causa&&f.causa[0]!=="sen"&&!(f.causa[0]==="no"&&mdArr(f.causa[1])[0]==="sen")){
        var d=h("details",{},[h("summary",{text:"Ver la condición completa"})]);
        d.addEventListener("toggle",function(){if(d.open&&d.childNodes.length===1)d.appendChild(mdArbol(f.causa))});c.appendChild(d);
      }
      L.appendChild(c);
    });
    mdMas(L,R.length,lista);
    if(!R.length)L.appendChild(h("p",{class:"mut",text:"Ninguna falla coincide."}));
  }
  lista();
}
/* sigue = true: se vuelve a dibujar lo mismo (cambió un estado) sin perder el lugar */
function mdPinta(sigue){
  if(!mdAbierto())return;
  var d=MD.el,b0=d.querySelector(".mdb"),y=sigue&&b0?b0.scrollTop:0,e0=d.querySelector(".mdes"),ex=sigue&&e0?[e0.scrollLeft,e0.scrollTop]:null,m=MD.M&&MD.M.maquina||{},b=h("div",{class:"mdb"});
  var atr=mkBtn(MD.hist.length?"← Atrás":"← Plano","",function(){mdAtras()},MD.hist.length?"Volver a lo de antes":"Volver al plano");
  d.textContent="";
  d.appendChild(h("div",{class:"mdh1"},[atr,h("b",{text:MD.M?String(m.nombre||m.id||"Máquina"):"Diagnóstico"}),MD.hist.length?mkBtn("Plano","",mdCierra,"Cerrar el diagnóstico y ver el plano"):mkBtn("Máquinas","",function(){openMaquinas()},"Cargar otra máquina")]));
  if(MD.M)d.appendChild(h("div",{class:"mdtabs"},[["sen","Señales"],["fal","Fallas"]].map(function(q){
    var on=MD.tab===q[0]&&!MD.k,t=h("button",{type:"button","aria-pressed":on?"true":"false",text:q[1]});
    t.addEventListener("click",function(){MD.hist=[];MD.tab=q[0];MD.k="";MD.n=60;mdPinta()});return t;
  })));
  d.appendChild(b);
  try{if(!MD.M)mdVacio(b);else if(MD.tab==="fal")mdVFallas(b);else if(MD.k)mdVUna(b);else mdVSenales(b)}
  catch(err){if(window.console)console.warn(err);b.appendChild(h("p",{class:"mdc",text:"Esta parte del archivo tiene datos que no se pudieron leer."}))}
  b.scrollTop=y;
  if(ex){var e1=d.querySelector(".mdes");if(e1){e1.scrollLeft=ex[0];e1.scrollTop=ex[1]}}
}
/* desde la barra de un elemento del plano */
function mdBoton(box,o){
  var ks=(o.senal?[o.senal]:[]).concat((o.canales||[]).map(function(c){return c.senal}).filter(Boolean));if(!ks.length)return;
  box.appendChild(mkBtn("Diagnóstico","on",function(){
    if(o.senal){openDiag(o.senal);return}
    openDiag();if(MD.M){MD.k="";MD.tab="sen";MD.tipo="";MD.q=String(mdSen(ks[0]).modulo||ks[0]);mdPinta()}
  },"Ver qué enciende esta señal y poner su estado"));
}
