/* ================= MÁQUINAS EN EL PLANO DE LA PLANTA =================
   Un bloque con el largo y el ancho reales de la máquina. Su nombre es también su «ambiente»: las hojas de esquema
   con ese ambiente son las de esa máquina, y de ellas salen su gabinete, su mantenimiento y sus documentos.
   No guarda nada nuevo: es un mueble más (tipo «m:maquina») y el ambiente de cada hoja ya se guardaba. */
var MAQ_T="m:maquina",MAQB={l:12,w:3};
mbcDef(MAQ_T,"Máquina",6,2,1.8,{lab:"Máquina",sp:{},lleno:.1,sin:"maquina corrugadora imprenta troqueladora pegadora caldera compresor equipo industrial planta",
  d:function(q){var a=q.fx(.15),b=q.fy(.15);if(a<.4&&b<.4)q.r(a,b,1-a,1-b,.7)},
  m:function(M){M.B(0,1,0,1,0,.65,"c");M.B(.08,.92,.15,.85,.65,1,"s")}});
OB_G.push(["Planta industrial",[MAQ_T]]);
function maqBloques(){var o=[];hojaViews().forEach(function(v){(v.objs||[]).forEach(function(b){if(b.t===MAQ_T&&b.n)o.push({n:b.n,i:v.i,id:b.id})})});return o}
function maqNombre(base){var u={},n=1;ambiLista().forEach(function(q){u[q.toLowerCase()]=1});while(u[(base+" "+n).toLowerCase()])n++;return base+" "+n}
function maqDiagramas(am){return hojaViews().filter(function(v){var m=indMarco(v.esq);return m&&!m.v&&m.am===am})}
function maqHaySimbolos(am){return indTodos().some(function(q){return q.am===am})}
/* al cambiarle el nombre, se van con ella sus hojas (salvo que otro bloque siga con el nombre de antes: eso es una copia) */
function maqRenombra(antes,ahora){
  if(!antes||!ahora||antes===ahora||maqBloques().some(function(b){return b.n===antes}))return;
  hojaViews().forEach(function(v){
    var m=indMarco(v.esq);if(!m||m.am!==antes)return;
    m.am=ahora;
    var q=S.hojas&&S.hojas[v.i];if(q&&q.n.indexOf(antes+" · ")===0)q.n=(ahora+q.n.slice(antes.length)).slice(0,40);
  });
}
function maqDiagrama(am){
  var H=maqDiagramas(am);$("dlg").hidden=true;showTab("plan");
  if(H.length){if(!H[0].act)goHoja(H[0].i);toast("Diagrama de «"+am+"»");return}
  indHojaNueva();indMarco().am=am;S.hojas[S.cur].n=(am+" · Diagrama").slice(0,40);commit();render();
  toast("Hoja nueva para «"+am+"»: pon sus circuitos o sus símbolos");gabOpen();
}
function maqVer(v,am){
  if(!maqHaySimbolos(am)){toast("«"+am+"» todavía no tiene diagrama","Hacerlo",function(){maqDiagrama(am)});return}
  gabVer(v,am);
}
function maqEnPlanta(am){
  var b=maqBloques().filter(function(q){return q.n===am})[0];if(!b)return;
  $("dlg").hidden=true;showTab("plan");if(S.hojas&&b.i!==S.cur)goHoja(b.i);
  setTool("select");selectObj({kind:"obj",id:b.id});
}
function maqInsp(box,o){
  var am=o.n;if(!am)return;
  var n=maqBloques().filter(function(b){return b.n===am}).length;
  box.appendChild(h("div",{class:"acts l"},[
    mkBtn("Diagrama","on",function(){maqDiagrama(am)},"Abrir (o empezar) el diagrama de esta máquina"),
    mkBtn("Gabinete","",function(){maqVer("gab",am)},"El gabinete de esta máquina"),
    mkBtn("Mantenimiento","",function(){maqVer("mant",am)},"Qué se le revisa y cuándo"),
    mkBtn("Documentos","",function(){ambiDocs(am)},"Gabinete, materiales, borneras, mantenimiento y PDF de esta máquina")]));
  var armado=false,bq=mkBtn("Quitar máquina","red",function(){
    if(!armado){armado=true;bq.textContent="Toca otra vez para quitarla";return}
    ptQuitaMaquina(am);
  },"Quita el bloque y todas las hojas de «"+am+"»");
  box.appendChild(h("div",{class:"acts l"},[bq]));
  if(n>1)box.appendChild(h("p",{class:"fine",text:"Hay "+n+" bloques llamados «"+am+"» y comparten el diagrama. Si es otra máquina, cámbiale el nombre."}));
}
function maqBloquePon(o){
  var planta=null,mm=indMarco();
  if(esqAny()&&mm){/* la hoja de la planta: la que ya tiene máquinas; si no, la última de dibujo (la de la nave recién puesta) */
    var mq=maqBloques();if(mq.length)planta=mq[mq.length-1].i;else hojaViews().forEach(function(v){if(!indMarco(v.esq))planta=v.i});if(planta==null)return{ok:false,msg:"Primero pon la nave o el plano de la planta."};goHoja(planta)}
  var W=o.l*S.ppm,H=o.w*S.ppm,rot=0;
  if(!(o.l>=.3&&o.w>=.3))return{ok:false,msg:"El largo y el ancho van desde "+lenTextM(.3)+"."};
  if(W>S.pw-40||H>S.ph-40){if(H<=S.pw-40&&W<=S.ph-40)rot=90;else return{ok:false,msg:"No cabe en esta hoja a su escala. Pon primero la nave, que elige la escala."}}
  if(W>4000||H>4000)return{ok:false,msg:"Es demasiado larga para esta escala."};
  /* a lo largo de la nave: si acostada se sale de las paredes y de pie no, va de pie */
  var xs=[],ys=[];(S.walls||[]).forEach(function(q){[S.nodes[q.a],S.nodes[q.b]].forEach(function(n){if(n){xs.push(n.x);ys.push(n.y)}})});
  var caja=xs.length?{x0:Math.min.apply(0,xs),x1:Math.max.apply(0,xs),y0:Math.min.apply(0,ys),y1:Math.max.apply(0,ys)}:null;
  if(!rot&&caja&&W>caja.x1-caja.x0&&W<=caja.y1-caja.y0&&H<=caja.x1-caja.x0&&W<=S.ph-40)rot=90;
  showTab("plan");setTool("select");
  var bw=rot?H:W,bh=rot?W:H,x=clamp(view.cx,bw/2+20,S.pw-bw/2-20),y=clamp(view.cy,bh/2+20,S.ph-bh/2-20);
  var otros=(S.objs||[]).filter(function(b){return b.t===MAQ_T}),i;
  for(i=0;i<20&&otros.some(function(b){return Math.abs(b.x-x)<Math.max(bw,b.w)/2&&Math.abs(b.y-y)<(bh+(b.rot?b.w:b.h))/2});i++)y=y+bh+15>S.ph-bh/2-20?bh/2+20:y+bh+15;
  var c={id:newId("o"),t:MAQ_T,x:r1(x),y:r1(y),w:r1(Math.max(2,W)),h:r1(Math.max(2,H)),n:String(o.n||"").trim().slice(0,24)||maqNombre("Máquina")};if(rot)c.rot=rot;
  if(!S.objs)S.objs=[];S.objs.push(c);commit();
  selectObj({kind:"obj",id:c.id});render();
  toast("«"+c.n+"» en el plano: arrástrala a su lugar y tócala para ver lo suyo","Deshacer",undo);
  return{ok:true,id:c.id,n:c.n};
}
function maqBloqueOpen(){
  var d=$("dlg"),IM=unTecladoTexto()?"text":"decimal",msg=h("p",{class:"msg bad"});d.textContent="";
  var dl=$("maqDL");if(!dl){dl=h("datalist",{id:"maqDL"});document.body.appendChild(dl)}
  dl.textContent="";["Corrugadora","Imprenta","Troqueladora","Pegadora","Caldera","Compresor","Enfardadora"].forEach(function(k){dl.appendChild(h("option",{value:maqNombre(k)}))});
  var nom=h("input",{type:"text",class:"wide","aria-label":"Nombre de la máquina",maxlength:"24",list:"maqDL",style:"width:180px;min-width:0"});nom.value=maqNombre("Máquina");
  function campo(t,k){var i=h("input",{type:"text",inputmode:IM,"aria-label":t,style:"width:92px;min-width:0"});i.value=lenNumM(MAQB[k]);i.addEventListener("change",function(){var n=parseLen(i.value);if(n>0)MAQB[k]=n;else i.value=lenNumM(MAQB[k])});return h("label",{class:"f"},[t+" ("+unAb()+")",i])}
  function pon(){var r=maqBloquePon({n:nom.value,l:MAQB.l,w:MAQB.w});if(r.ok)d.hidden=true;else msg.textContent=r.msg}
  d.appendChild(h("div",{class:"box"},[h("h3",{text:"Máquina en la planta"}),
    h("div",{class:"acts l"},[h("label",{class:"f"},["Nombre",nom]),campo("Largo","l"),campo("Ancho","w")]),
    h("p",{class:"fine",text:"Cada máquina tiene su diagrama, su gabinete y su mantenimiento."}),msg,
    h("div",{class:"acts"},[mkBtn("Cancelar","",function(){d.hidden=true}),mkBtn("Poner en el plano","on",pon)])]));
  d.hidden=false;
}
