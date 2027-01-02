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
  if(murTipo(o)==="bajo")box.appendChild(h("label",{class:"f"},["Alto del block ("+unAb()+")",mkNum(lenNumM(murHb(o)),function(n){var c=selObj();if(!c)return;c.hb=Math.round(clamp(n,.2,6)*1000)/1000;commit();render();renderInsp()},"Alto del muro de block en "+unName(),"len")]));
}

/* ---------- «Nave» ---------- */
var NAVE={n:"Nave",w:30,l:60,h:8,sep:6,int:0,lados:["bajo","bajo","bajo","bajo"],hb:1.5};
/* la escala redonda y el papel para que quepa; primero el papel de ahora */
function naveCabe(w,l,pw,ph){
  var E=[50,75,100,125,150,200,250,300,400,500,750,1000],i;
  for(i=0;i<E.length;i++){var p=ESC_PX/E[i];if(w*p<=pw-170&&l*p<=ph-150-LEG_H)return E[i]}
  return 0;
}
function navePon(o){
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
  /* columnas: en la orilla y, si se piden, en filas por dentro */
  if(o.sep>0){
    var nx=Math.max(1,Math.round(o.w/o.sep)),ny=Math.max(1,Math.round(o.l/o.sep)),largo=o.l>=o.w,P=[],g=newId("g"),i,j,f=o.int||0;
    if(largo){for(j=0;j<=ny;j++){P.push([0,j/ny],[1,j/ny]);for(i=1;i<=f;i++)P.push([i/(f+1),j/ny])}}
    else for(i=0;i<=nx;i++){P.push([i/nx,0],[i/nx,1]);for(j=1;j<=f;j++)P.push([i/nx,j/(f+1)])}
    if(!S.objs)S.objs=[];
    P.forEach(function(p){var c={id:newId("o"),t:"m:columna",x:r1(x0+e+p[0]*o.w*ppm),y:r1(y0+e+p[1]*o.l*ppm),w:r1(Math.max(5,.35*ppm)),h:r1(Math.max(5,.35*ppm)),ht:clamp(o.h,.5,12),g:g};S.objs.push(c);out.push({kind:"obj",id:c.id})});
  }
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
  d.appendChild(h("div",{class:"box"},[h("h3",{text:"Nave industrial"}),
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
