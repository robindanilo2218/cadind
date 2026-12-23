/* ================= LA LISTA DE MÁQUINAS: elegir cuál abrir sin buscar el archivo =================
   Sale de dos lados:
     · la carpeta «maquinas» del sitio: maquinas/index.json dice cuáles hay (lo hace tools/indice_maquinas.py)
     · una carpeta del aparato que elige la persona: sirve también con el index.html abierto con doble clic
   Los archivos de la carpeta elegida solo se leen aquí; no se envían a ningún lado. */
var MAQL_SITIO=[],MAQL_CARP=[],MAQL_NOM="",MAQL_FUERA=0,MAQL_INPUT=null,MAQL_MAX=200;

/* una ruta dentro de la carpeta «maquinas»: sin «..», sin barra al inicio y que termine en .json */
function maqlRuta(s){
  return typeof s==="string"&&s.length<=200&&/^[^\/\\:?#%][^\\:?#%]*\.json$/i.test(s)&&!s.split("/").some(function(p){return p===""||p==="."||p===".."});
}
function maqlOrden(a,b){return a.nombre.localeCompare(b.nombre,"es",{numeric:true})}

/* ---------- las del sitio ---------- */
function maqlSitio(done){
  if(typeof fetch!=="function"||!/^https?:$/.test(location.protocol)){if(done)done();return}
  fetch("maquinas/index.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(ix){
    var L=ix&&Array.isArray(ix.maquinas)?ix.maquinas:[];
    MAQL_SITIO=L.filter(function(m){return m&&maqlRuta(m.archivo)}).slice(0,MAQL_MAX).map(function(m){
      return{nombre:esqS(m.nombre,80)||m.archivo,plc:esqS(m.plc,80),ruta:m.archivo};
    }).sort(maqlOrden);
  }).catch(function(){}).then(function(){if(done)done()});
}

/* ---------- las de una carpeta del aparato ---------- */
function maqlLeer(f,fn){
  var rd=new FileReader();
  rd.onload=function(){fn(String(rd.result))};rd.onerror=function(){fn("")};
  rd.readAsText(f);
}
function maqlArchivos(files,done){
  var L=[],out=[],i=0,fuera=0;
  Array.prototype.forEach.call(files,function(f){if(/\.json$/i.test(f.name)&&f.name!=="index.json"&&!/^plantilla/i.test(f.name)&&f.size<=80e6)L.push(f)});
  if(L.length>MAQL_MAX)L=L.slice(0,MAQL_MAX);
  /* de uno en uno: una máquina grande pesa varios MB */
  (function sigue(){
    if(i>=L.length){
      MAQL_CARP=out.sort(maqlOrden);MAQL_FUERA=fuera;
      MAQL_NOM=files.length&&files[0].webkitRelativePath?files[0].webkitRelativePath.split("/")[0]:"";
      done();return;
    }
    var f=L[i++];
    maqlLeer(f,function(t){
      var r=maqParse(t),m=r.M&&r.M.maquina||{};
      if(r.err)fuera++;else out.push({nombre:esqS(m.nombre||m.id,80)||f.name,plc:esqS(m.plc,80),file:f});
      sigue();
    });
  })();
}
function maqlCarpeta(done){
  if(!MAQL_INPUT){
    MAQL_INPUT=h("input",{type:"file","aria-label":"Carpeta de máquinas"});
    /* donde no se puede elegir una carpeta (algunos teléfonos) el mismo botón deja elegir varios archivos a la vez */
    MAQL_INPUT.multiple=true;MAQL_INPUT.webkitdirectory=true;
    MAQL_INPUT.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(MAQL_INPUT);
  }
  MAQL_INPUT.value="";
  MAQL_INPUT.onchange=function(){
    if(!MAQL_INPUT.files.length)return;
    toast("Buscando máquinas…");
    maqlArchivos(MAQL_INPUT.files,function(){
      var n=MAQL_CARP.length;
      toast(n?(n===1?"1 máquina encontrada":n+" máquinas encontradas"):"No hay máquinas en esa carpeta: ningún .json es del visor.");
      done();
    });
  };
  MAQL_INPUT.click();
}

/* ---------- abrir una de la lista ---------- */
function maqlAbrir(q){
  function va(t){var r=maqParse(t);if(r.err){toast(r.err);return}maqElegir(r.M)}
  if(q.file){maqlLeer(q.file,function(t){if(t)va(t);else toast("No se pudo leer «"+q.file.name+"». Si lo cambiaste, vuelve a elegir la carpeta.")});return}
  toast("Abriendo "+q.nombre+"…");
  fetch("maquinas/"+q.ruta.split("/").map(encodeURIComponent).join("/"),{cache:"no-cache"}).then(function(r){if(!r.ok)throw 0;return r.text()})
    .then(va,function(){toast("No se pudo abrir "+q.nombre+". Revisa la conexión o rehaz la lista de máquinas.")});
}

/* la sección que va en la ventana «Máquinas y gabinetes» */
function maqlSeccion(){
  var caja=h("div",{class:"maqlista"});
  function pinta(){
    caja.textContent="";
    function grupo(t,L){
      if(!L.length)return;
      caja.appendChild(h("p",{class:"fine",text:t}));
      caja.appendChild(h("div",{class:"acts l"},L.map(function(q){return mkBtn(q.nombre,"",function(){maqlAbrir(q)},"Abrir la máquina "+q.nombre+(q.plc?" ("+q.plc+")":""))})));
    }
    grupo("En la carpeta «maquinas» de la app:",MAQL_SITIO);
    grupo("En la carpeta que elegiste"+(MAQL_NOM?" («"+MAQL_NOM+"»)":"")+(MAQL_FUERA?", sin contar "+MAQL_FUERA+" .json que no "+(MAQL_FUERA===1?"es":"son")+" de máquinas":"")+":",MAQL_CARP);
    caja.appendChild(h("div",{class:"acts l",style:"margin-top:8px"},[mkBtn(MAQL_CARP.length?"Elegir otra vez la carpeta…":"Elegir carpeta…",MAQL_SITIO.length||MAQL_CARP.length?"":"on",function(){maqlCarpeta(pinta)})]));
    caja.appendChild(h("p",{class:"fine",text:"Elige la carpeta donde guardas los .json y aquí sale cada máquina. Si agregas una, elige la carpeta otra vez. Si tu teléfono no deja elegir carpetas, marca los .json. Los archivos se leen en este aparato; no se envían."}));
  }
  pinta();maqlSitio(pinta);
  return caja;
}
