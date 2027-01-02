/* ================= NAVES Y MUROS DE PLANTA =================
   Una pared puede ser, además de block o tabla yeso:
   · "bajo" muro bajo de block con lámina arriba (w.hb = alto del block en metros; sin él, 1.5)
   · "lam"  lámina de piso a techo
   · "abi"  abierto: no hay pared, solo el límite (así el área se mide y se puede nombrar)
   «Nave» pone de una vez el rectángulo con esos lados, las columnas y la escala que hace falta. */
var MUR_T=[["block","Block"],["bajo","Block bajo y lámina"],["lam","Lámina"],["abi","Abierto"],["yeso","Tabla yeso"],["madera","Madera"],["no","No contar"]];
var MUR_HB=1.5;
function murTipo(w){return w&&/^(bajo|lam|abi|yeso|madera|no)$/.test(w.mat)?w.mat:"block"}
function murHb(w){return w.hb>0?w.hb:MUR_HB}
function murLimpia(w){
  if(!/^(bajo|lam|abi|yeso|madera|no)$/.test(w.mat))delete w.mat;
  if(w.mat!=="bajo"||!(typeof w.hb==="number"&&w.hb>=.2&&w.hb<=6))delete w.hb;
  if(w.mx!==0&&w.mx!==1&&w.mx!==2)delete w.mx;               // pared de madera: exterior, de carga o liviana
}
function murCopia(o,c){if(o.mat)c.mat=o.mat;if(o.mx!=null)c.mx=o.mx;if(o.hb)c.hb=o.hb;return c}
function murPon(w,t){if(t==="block")delete w.mat;else w.mat=t;if(t!=="bajo")delete w.hb}
/* los m² de una pared (o de un tramo de a hasta b metros) repartidos: {block, lam, yeso, no}; se descuentan puertas y ventanas */
function murPartes(w,ht,a,b){
  var g=wallGeom(w),t=murTipo(w),o={block:0,lam:0,yeso:0,madera:0,no:0},ppm=S.ppm,hb=t==="bajo"?Math.min(murHb(w),ht):0;if(!g||t==="abi")return o;
  if(a==null){a=0;b=g.L/ppm}
  function area(z0,z1){
    var m=(b-a)*(z1-z0);
    S.wins.forEach(function(v){
      if(v.w!==w.id)return;var s=winSpan(v);if(!s)return;
      var k=winKind(v),zb=k==="v"||k==="f"?winAn(v):0;
      m-=Math.max(0,Math.min(b,(s.off+s.len)/ppm)-Math.max(a,s.off/ppm))*Math.max(0,Math.min(z1,zb+winAl(v))-Math.max(z0,zb))*winLleno(v);
    });
    return Math.max(0,m);
  }
  if(t==="bajo"){o.block=area(0,hb);o.lam=area(hb,ht)}else o[t]=area(0,ht);
  return o;
}
/* en el plano: la lámina es una línea delgada con rayitas, lo abierto una raya cortada y el muro bajo lleva una raya al centro */
function murDibuja(g,L,corte){
  L.forEach(function(w){
    var t=murTipo(w),q=wallGeom(w);if(!q||t==="block"||t==="yeso"||t==="madera"||t==="no")return;
    var a={x1:q.A.x,y1:q.A.y,x2:q.B.x,y2:q.B.y,stroke:INK,fill:"none"};
    if(t==="abi"){a["stroke-width"]=1.6;a["stroke-dasharray"]="14 7 2 7";a.opacity=.75;el(g,"line",a);return}
    var s=el(g,"g",{mask:"url(#"+corte+")","data-muro":t});
    if(t==="bajo"){a["stroke-width"]=1.3;a["stroke-dasharray"]="6 4";el(s,"line",a);return}
    a["stroke-width"]=2;el(s,"line",a);
    var d="",i,n=Math.floor(q.L/12);
    for(i=1;i<n;i++){var x=q.A.x+q.ux*i*12,y=q.A.y+q.uy*i*12;d+="M"+f1(x-q.nx*3.5)+" "+f1(y-q.ny*3.5)+"L"+f1(x+q.nx*3.5)+" "+f1(y+q.ny*3.5)}
    if(d)el(s,"path",{d:d,stroke:INK,"stroke-width":1.1,fill:"none"});
  });
}
/* en la tarjeta de la pared: «Material» ya dice block, tabla yeso o madera; aquí van los tipos de nave */
function murInsp(box,o){
  var mt=murTipo(o),nor=mt==="yeso"||mt==="madera"?mt:"block";
  indSel(box,"Tipo",[[nor,"Normal"]].concat(MUR_T.filter(function(q){return!/^(block|yeso|madera)$/.test(q[0])})),mt,function(v){var c=selObj();if(!c)return;murPon(c,v);commit();render();renderInsp()});
  var f=box.lastChild;f.style.cssText="flex:1 1 130px;min-width:0";f.querySelector("select").style.cssText="flex:1 1 0;min-width:0;width:100%";   // cabe al lado de «Calibrar»: la tarjeta no crece en el celular
  if(murTipo(o)==="bajo")box.appendChild(h("label",{class:"f"},["Alto del block ("+unAb()+")",mkNum(lenNumM(murHb(o)),function(n){var c=selObj();if(!c)return;c.hb=Math.round(clamp(n,.2,6)*1000)/1000;commit();render();renderInsp()},"Alto del muro de block en "+unName(),"len")]));
}

/* ---------- «Nave» ---------- */
var NAVE={n:"Nave",w:30,l:60,h:8,sep:6,int:0,lados:["bajo","bajo","bajo","bajo"],hb:1.5,techo:"2",pega:""};
var NAVE_P=.2;                                           // pendiente del techo de dos aguas
/* cada módulo lleva su propio techo a dos aguas, con la cumbrera a lo largo */
function naveTecha(r,w,l,h){if(!r)return;r.ht=h;r.tk=2;r.hb=Math.round((h+NAVE_P*Math.min(w,l)/2)*100)/100;if(l>w)r.td=1;else delete r.td}
/* la nave que ya está en esta hoja y su pared del lado donde se va a pegar otro módulo: "d" derecha, "a" abajo */
function naveLado(lado){
  var bb={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};if(!S.walls.length)return null;
  S.walls.forEach(function(w){[S.nodes[w.a],S.nodes[w.b]].forEach(function(p){bb.x0=Math.min(bb.x0,p.x);bb.y0=Math.min(bb.y0,p.y);bb.x1=Math.max(bb.x1,p.x);bb.y1=Math.max(bb.y1,p.y)})});
  var d=lado==="d",ig=function(a,b){return Math.abs(a-b)<1};
  var q=S.walls.filter(function(w){var a=S.nodes[w.a],b=S.nodes[w.b];
    return d?ig(a.x,bb.x1)&&ig(b.x,bb.x1):ig(a.y,bb.y1)&&ig(b.y,bb.y1)});
  var suma=0;q.forEach(function(w){var a=S.nodes[w.a],b=S.nodes[w.b];suma+=d?Math.abs(a.y-b.y):Math.abs(a.x-b.x)});   // puede ser de varios módulos seguidos
  return q.length&&ig(suma,d?bb.y1-bb.y0:bb.x1-bb.x0)?{bb:bb,ws:q}:null;
}
/* otro módulo pegado: comparte la pared (queda abierta) y sus columnas */
function navePega(o){
  var L=naveLado(o.pega);if(!L)return{ok:false,msg:"En esta hoja no hay una nave con ese lado entero. Abre la hoja de la nave."};
  var d=o.pega==="d",ppm=S.ppm,e=cotaHalf(),bb=L.bb,largo=((d?bb.y1-bb.y0:bb.x1-bb.x0)-2*e)/ppm,w=d?o.w:largo,l=d?largo:o.l;
  var x0=d?bb.x1-0:bb.x0,y0=d?bb.y0:bb.y1,nx1=x0+w*ppm+2*e,ny1=y0+l*ppm+2*e,pw=Math.ceil(Math.max(PW,nx1+90)),ph=Math.ceil(Math.max(PH,ny1+90+LEG_H));
  if(pw>3700||ph>3700)return{ok:false,msg:"Ya no cabe en el papel. Usa una escala más chica y vuelve a probar."};
  if(pw>PW||ph>PH)sheetApply(pw,ph);
  showTab("plan");dropSel();
  var antes={};Object.keys(S.nodes).forEach(function(k){antes[k]=1});
  var B=mcRoomBuild(r1(x0),r1(y0),w,l,e,[],{name:o.n,ht:o.h},false),out=B.out,nuevas=out.filter(function(q){return q.kind==="wall"}).map(function(q){return wallOf(q.id)});
  nuevas.forEach(function(q,i){murPon(q,o.lados[i]);if(o.lados[i]==="bajo"&&o.hb!==MUR_HB)q.hb=o.hb});
  /* las esquinas que caen sobre las que ya había son las mismas, y la pared común queda una sola y abierta */
  var igual={};
  Object.keys(S.nodes).forEach(function(k){if(antes[k])return;var p=S.nodes[k];Object.keys(antes).some(function(j){var q=S.nodes[j];if(Math.abs(p.x-q.x)<1.5&&Math.abs(p.y-q.y)<1.5){igual[k]=j;return true}return false})});
  nuevas.forEach(function(q){if(igual[q.a])q.a=igual[q.a];if(igual[q.b])q.b=igual[q.b]});
  Object.keys(igual).forEach(function(k){delete S.nodes[k]});
  var com=nuevas[d?3:0];                                  // su pared izquierda o de arriba: ya está la de la nave
  S.walls.splice(S.walls.indexOf(com),1);out=out.filter(function(q){return q.id!==com.id});L.ws.forEach(function(w){murPon(w,"abi")});
  if(o.techo==="2")naveTecha(B.rm,w,l,o.h);
  naveColumnas(o,x0,y0,w,l,e,out);
  commit();render();fitBox(planBox(),40);
  mcShowPlaced(out,"Módulo de "+lenNumM(w)+" × "+lenNumM(l)+unSuf()+" pegado a la nave: comparten columnas.");
  return{ok:true,col:out.filter(function(q){return q.kind==="obj"}).length};
}
/* columnas en la orilla y, si se piden, en filas por dentro; donde ya hay una no se pone otra */
function naveColumnas(o,x0,y0,w,l,e,out){
  if(!(o.sep>0))return;
  var ppm=S.ppm,nx=Math.max(1,Math.round(w/o.sep)),ny=Math.max(1,Math.round(l/o.sep)),largo=l>=w,P=[],g=newId("g"),i,j,f=o.int||0;
  if(largo){for(j=0;j<=ny;j++){P.push([0,j/ny],[1,j/ny]);for(i=1;i<=f;i++)P.push([i/(f+1),j/ny])}}
  else for(i=0;i<=nx;i++){P.push([i/nx,0],[i/nx,1]);for(j=1;j<=f;j++)P.push([i/nx,j/(f+1)])}
  if(!S.objs)S.objs=[];
  var lado=r1(Math.max(5,.35*ppm)),ya=S.objs.filter(function(q){return q.t==="m:columna"});
  P.forEach(function(p){
    var c={id:newId("o"),t:"m:columna",x:r1(x0+e+p[0]*w*ppm),y:r1(y0+e+p[1]*l*ppm),w:lado,h:lado,ht:clamp(o.h,.5,12),g:g};
    if(ya.some(function(q){return Math.hypot(q.x-c.x,q.y-c.y)<Math.max(lado,3*e)}))return;
    S.objs.push(c);out.push({kind:"obj",id:c.id});
  });
}
/* la escala redonda y el papel para que quepa; primero el papel de ahora */
function naveCabe(w,l,pw,ph){
  var E=[50,75,100,125,200,250,300,400,500,750,1000],i;
  for(i=0;i<E.length;i++){var p=ESC_PX/E[i];if(w*p<=pw-170&&l*p<=ph-150-LEG_H)return E[i]}
  return 0;
}
function navePon(o){
  if(o.pega)return navePega(o);
  var vacia=Object.keys(S.nodes).length===0&&!S.syms.length&&!(S.objs||[]).length&&!(S.esq||[]).length,ppm=S.ppm,N=0;
  if(vacia||o.w*ppm>PW-170||o.l*ppm>PH-190){
    var pw=Math.max(PW,PH),ph=Math.min(PW,PH);if(o.l>o.w){var t=pw;pw=ph;ph=t}
    if(Math.min(pw,ph)<1100){pw=o.l>o.w?1100:1700;ph=o.l>o.w?1700:1100}
    N=naveCabe(o.w,o.l,pw,ph);
    if(!N)return{ok:false,msg:"Es demasiado grande para una hoja: hasta 1:1000."};
    if(!vacia){
      makeMulti();
      var c=blankContent(),hj={id:newId("h"),n:(o.n||"Nave").slice(0,40)};
      HKEYS.forEach(function(k){hj[k]=c[k]});hj.ppm=ESC_PX/N;putSize(hj,pw,ph);
      S.hojas.push(hj);swapTo(S,S.hojas.length-1);
    }else{sheetApply(pw,ph);S.ppm=ESC_PX/N}
    syncSheet();dropSel();ppm=S.ppm;
  }
  showTab("plan");
  var e=cotaHalf(),TW=o.w*ppm+2*e,TH=o.l*ppm+2*e,x0=N?(PW-TW)/2:clamp(view.cx-TW/2,60,PW-60-TW),y0=N?Math.max(140,(PH-LEG_H+100-TH)/2):clamp(view.cy-TH/2,60,PH-60-TH);
  if(!N){var fr=mcFreeRect(TW+40,TH+40,x0-30,y0-30,12);if(fr){x0=fr[0]+30;y0=fr[1]+30}}
  x0=r1(x0);y0=r1(y0);
  var B=mcRoomBuild(x0,y0,o.w,o.l,e,[],{name:o.n,ht:o.h},false),out=B.out;
  B.out.filter(function(q){return q.kind==="wall"}).forEach(function(q,i){var w=wallOf(q.id);murPon(w,o.lados[i]);if(o.lados[i]==="bajo"&&o.hb!==MUR_HB)w.hb=o.hb});
  if(o.techo==="2")naveTecha(B.rm,o.w,o.l,o.h);
  naveColumnas(o,x0,y0,o.w,o.l,e,out);
  commit();if(N){render();fitBox(planBox(),40)}
  mcShowPlaced(out,"«"+(o.n||"Nave")+"» de "+lenNumM(o.w)+" × "+lenNumM(o.l)+unSuf()+(N?" a escala 1:"+N:"")+". Toca un lado para cambiarlo.");
  return{ok:true,N:N,col:out.filter(function(q){return q.kind==="obj"}).length};
}
function naveOpen(){
  var d=$("dlg"),C=NAVE,IM=unTecladoTexto()?"text":"decimal",msg=h("p",{class:"msg bad"});d.textContent="";
  function campo(t,k){var i=h("input",{type:"text",inputmode:IM,"aria-label":t,style:"width:92px;min-width:0"});i.value=lenNumM(C[k]);i.addEventListener("change",function(){var n=parseLen(i.value);if(n>=0)C[k]=n;else i.value=lenNumM(C[k])});return h("label",{class:"f"},[t+" ("+unAb()+")",i])}
  var nom=h("input",{type:"text","aria-label":"Nombre",maxlength:"30",style:"width:190px;min-width:0"});nom.value=C.n;nom.addEventListener("change",function(){C.n=nom.value.trim()});
  var lad=h("div",{class:"acts l"});
  ["Arriba","Derecha","Abajo","Izquierda"].forEach(function(t,i){indSel(lad,t,MUR_T.slice(0,4),C.lados[i],function(v){C.lados[i]=v})});
  Array.prototype.forEach.call(lad.querySelectorAll("select"),function(s){s.style.minWidth="200px"});
  var fil=h("div",{class:"acts l"});indSel(fil,"Filas de columnas por dentro",[["0","Ninguna"],["1","1"],["2","2"],["3","3"],["4","4"]],String(C.int),function(v){C.int=+v});
  var peg=h("div",{class:"acts l"});
  if(!S.walls.length)C.pega="";
  else indSel(peg,"Pegar a la nave de esta hoja",[["","No, aparte"],["d","A la derecha"],["a","Abajo"]],C.pega,function(v){C.pega=v});
  var tch=h("div",{class:"acts l"});indSel(tch,"Techo",[["2","Dos aguas"],["","Losa"]],C.techo,function(v){C.techo=v});
  d.appendChild(h("div",{class:"box"},[h("h3",{text:"Nave industrial"}),peg,tch,
    h("div",{class:"acts l"},[h("label",{class:"f"},["Nombre",nom])]),
    h("div",{class:"acts l"},[campo("Ancho","w"),campo("Largo","l"),campo("Alto","h")]),
    h("div",{class:"sec",text:"De qué es cada lado"}),lad,
    h("div",{class:"acts l"},[campo("Alto del block bajo","hb")]),
    h("div",{class:"sec",text:"Columnas"}),h("div",{class:"acts l"},[campo("Una cada","sep")]),fil,
    h("p",{class:"fine",text:"«Abierto» es un lado sin pared: queda solo el límite. Con 0 no se ponen columnas."}),msg,
    h("div",{class:"acts"},[mkBtn("Cancelar","",function(){d.hidden=true}),mkBtn("Poner en el plano","on",function(){
      if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
      if(!(C.w>=3&&C.l>=3&&C.w<=400&&C.l<=400)){msg.textContent="El ancho y el largo van de "+lenTextM(3)+" a "+lenTextM(400)+".";return}
      if(C.sep>0&&C.sep<1.5){msg.textContent="Las columnas van al menos cada "+lenTextM(1.5)+".";return}
      if(!(C.hb>=.2&&C.hb<=6)){msg.textContent="El block bajo va de "+lenTextM(.2)+" a "+lenTextM(6)+".";return}
      var r=navePon(C);if(r.ok)d.hidden=true;else msg.textContent=r.msg;
    })])]));
  d.hidden=false;
}
