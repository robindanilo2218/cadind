/* ================= PLANO ELÉCTRICO: idioma, portada y lugar en la columna =================
   Lo que la app escribe sola en el diagrama se guarda en español y se traduce al dibujar (S.par.lg: en, es, fr, es-en, en-fr; sin nada, inglés).
   Lo que escribe la persona en «Qué es» sale tal cual. */
var LG_LISTA=[["en","English"],["es","Español"],["fr","Français"],["es-en","Español + English"],["en-fr","English + Français"]];
var LG_D={"Marcha":["Start","Marche"],"Paro":["Stop","Arrêt"],"Paro NC":["Stop NC","Arrêt NF"],"Paro emergencia":["E-stop","Arrêt d'urgence"],"Piloto":["Pilot light","Voyant"],
"Guardamotor":["MPCB","Disj. moteur"],"Guardam. 1P":["MPCB 1P","Disj. mot. 1P"],"Fusible":["Fuse","Fusible"],"Fusible 3P":["Fuse 3P","Fusible 3P"],"Sensor":["Sensor","Capteur"],"Sensor 2h":["Sensor","Capteur"],"Sensor 3h":["Sensor","Capteur"],
"Variador":["VFD","Variateur"],"Variador 1L":["VFD","Variateur"],"Arr. suave":["Soft starter","Démarreur"],"Final de carrera":["Limit switch","Fin de course"],"Final NA":["LS NO","Fin crs. NO"],"Final NC":["LS NC","Fin crs. NF"],
"Principal":["Main","Général"],"Breaker 1P":["Breaker 1P","Disj. 1P"],"Breaker 2P":["Breaker 2P","Disj. 2P"],"Breaker 3P":["Breaker 3P","Disj. 3P"],"Breaker 4P":["Breaker 4P","Disj. 4P"],
"Térmico":["Overload","Relais therm."],"Transf.":["Transformer","Transfo"],"Fuente 24V":["PSU 24V","Alim. 24V"],"Selector":["Selector","Sélecteur"],"Presostato":["Pressure sw.","Pressostat"],"Nivel":["Float switch","Flotteur"],
"Termostato":["Thermostat","Thermostat"],"Fotocelda":["Photocell","Cellule"],"Temporiz.":["Timer","Tempo"],"Electrov.":["Solenoid","Électrovanne"],"Freno":["Brake","Frein"],"Bocina":["Horn","Klaxon"],
"Entrada PLC":["PLC input","Entrée API"],"Salida PLC":["PLC output","Sortie API"],"Entrada equipo":["Drive input","Entrée"],
"Conveyor":["Conveyor","Convoyeur"],"Elevador":["Lift","Élévateur"],"Elevador de grano":["Grain elevator","Élévateur à grain"],"Mezcladora":["Mixer","Mélangeur"],"Ventilador":["Fan","Ventilateur"],
"Pegadora":["Gluer","Colleuse"],"Pegadora de cajas":["Box gluer","Colleuse"],"Bomba":["Pump","Pompe"],"Bomba de agua":["Water pump","Pompe à eau"],"Alimento":["Feed","Aliment"],"Granja":["Farm","Ferme"],"Granja de ejemplo":["Sample farm","Ferme exemple"],
"Seguridad":["Safety","Sécurité"],"Entrada":["Incoming","Arrivée"],"Control 24 V":["24 V control","Commande 24 V"],"De la acometida":["From utility","Du réseau"],
"Fuerza":["Power","Puissance"],"Mando":["Control","Commande"],"Gabinete":["Cabinet","Armoire"],"Materiales":["Parts list","Nomenclature"],"Borneras":["Terminals","Borniers"],"Mantenimiento":["Maintenance","Entretien"],"Causas de fallo":["Failure causes","Causes de panne"],"Calor y aire":["Heat & A/C","Chaleur et clim"],"Portada":["Cover","Garde"],
"Proyecto":["Project","Projet"],"Contenido":["Title","Contenu"],"Fecha · Revisión":["Date · Revision","Date · Révision"],"Hoja":["Sheet","Folio"],"Esquema eléctrico":["Electrical diagram","Schéma électrique"],
"Diagramas eléctricos":["Electrical diagrams","Schémas électriques"],"Equipo o máquina":["Machine","Machine"],"Cliente":["Customer","Client"],"Ubicación":["Location","Lieu"],"Alimentación":["Power supply","Alimentation"],"Número de serie":["Serial No.","No de série"],"Dibujó":["Drawn by","Dessiné par"],"Fecha":["Date","Date"],"Revisión":["Revision","Révision"],"Descripción":["Description","Description"],"Índice de hojas":["Sheet index","Liste des folios"],
"En marcha":["Running","En marche"],"Rearme":["Reset","Réarmement"],"Listo":["Ready","Prêt"],"Adelante":["Forward","Avant"],"Reversa":["Reverse","Arrière"],"PowerFlex 525":["PowerFlex 525","PowerFlex 525"],"Puerta":["Door","Porte"],"Consola":["Console","Pupitre"],"Consola 1":["Console 1","Pupitre 1"],"HMI":["HMI","IHM"],
"NA":["NO","NO"],"NC":["NC","NF"],"más":["more","de plus"]};
function lgModo(){return(S&&S.par&&S.par.lg)||window.__langDefault||"en"}
function lgUna(x,k){
  if(LG_D[x])return LG_D[x][k];
  var m=/^(.*?)( \d+)$/.exec(x);return m&&LG_D[m[1]]?LG_D[m[1]][k]+m[2]:x;
}
function lgPasa(s,k){if(LG_D[s])return LG_D[s][k];return s.split(" · ").map(function(x){return lgUna(x,k)}).join(" · ")}
function trP(s){
  var l=lgModo();s=String(s==null?"":s);if(l==="es"||!s)return s;
  if(l==="en")return lgPasa(s,0);if(l==="fr")return lgPasa(s,1);
  var a=l==="es-en"?s:lgPasa(s,0),b=lgPasa(s,l==="es-en"?0:1);return a===b?a:a+" / "+b;
}
/* ---------- las hojas calculadas (materiales, borneras, mantenimiento y fallas) en inglés ----------
   Sale en inglés en los modos con inglés; en «Español» y «Français» quedan en español. Lo que no está aquí sale igual. */
var LG_C={
"Cant.":"Qty","Material":"Item","Dato":"Data","Va en":"Location","Nombres en el diagrama":"Tags in the diagram","Borne":"Terminal","Aparato":"Device","Punta":"Lead","Tipo":"Type","Equipo":"Equipment",
"Nombres":"Tags","Qué se hace":"Task","Cada":"Every","Última":"Last","Próxima":"Next","Próximo cambio":"Replace by","De qué puede fallar":"Possible failures",
"Aquí sale la lista de materiales del plano":"The parts list of the drawing shows here","Aquí salen los bornes de lo que va en campo":"Field terminals show here",
"Aquí sale el plan de mantenimiento del diagrama":"The maintenance plan shows here","Aquí salen las causas de fallo de cada aparato":"Failure causes of each device show here","Sigue: toca Industrial › Docs":"More: tap Industrial › Docs",
"Placa":"Plate","Puerta":"Door","Consola":"Console","Campo":"Field","Señal":"Signal",
"Gabinete con placa de montaje":"Enclosure with mounting plate","Riel DIN 35 mm":"DIN rail 35 mm","Canaleta ranurada":"Slotted wire duct","Borne de paso para riel":"Feed-through terminal","Borne de tierra para riel":"Ground terminal","Contacto auxiliar para guardamotor":"Auxiliary contact for MPCB",
"Contactor de 2 polos":"2-pole contactor","Contactor de 3 polos":"3-pole contactor","Relé de control con base":"Control relay with socket","Relé temporizador":"Timer relay","Botón de paro de emergencia":"E-stop push button","Lámpara piloto":"Pilot light","PLC o módulo de 16 entradas y salidas":"PLC or 16 I/O module",
"Interruptor principal o seccionador, 3 polos":"Main disconnect, 3-pole","Breaker o disyuntor, 1 polo":"Circuit breaker, 1-pole","Breaker o disyuntor, 2 polos":"Circuit breaker, 2-pole","Breaker o disyuntor, 3 polos":"Circuit breaker, 3-pole","Breaker o disyuntor, 4 polos":"Circuit breaker, 4-pole",
"Guardamotor, 3 polos":"Motor protection breaker, 3-pole","Relé térmico, 3 polos":"Overload relay, 3-pole","Fusibles, 3 polos":"Fuses, 3-pole","Fusible":"Fuse","Guardamotor":"Motor protection breaker",
"Motor trifásico":"Three-phase motor","Motor monofásico":"Single-phase motor","Motor trifásico de 6 puntas":"Three-phase motor, 6-lead","Motor":"Motor","Variador de frecuencia, trifásico":"Variable frequency drive, 3-phase","Variador con bornes de mando (tipo PowerFlex 525)":"VFD with control terminals (PowerFlex 525 type)",
"Arrancador suave, trifásico":"Soft starter, 3-phase","Transformador de control":"Control transformer","Fuente de 24 VDC":"24 VDC power supply","Paro de emergencia (hongo, NC)":"E-stop (mushroom, NC)","Selector de 2 posiciones (NA)":"2-position selector (NO)",
"Pulsador NA (marcha)":"Push button NO (start)","Pulsador de marcha (NA)":"Start push button (NO)","Pulsador de paro (NC)":"Stop push button (NC)","Pulsador NC (paro)":"Push button NC (stop)","Final de carrera (NA)":"Limit switch (NO)","Final de carrera (NC)":"Limit switch (NC)","Presostato (NA)":"Pressure switch (NO)","Flotador o nivel (NA)":"Float switch (NO)","Termostato (NA)":"Thermostat (NO)",
"Sensor de 3 hilos (+, señal, −)":"3-wire sensor (+, signal, −)","Fotocelda (+, señal, −)":"Photocell (+, signal, −)","Bobina de temporizador":"Timer coil","Electroválvula":"Solenoid valve","Freno de motor (bobina)":"Motor brake (coil)","Bocina o sirena":"Horn or siren","HMI (pantalla de operación)":"HMI (operator screen)",
"Limpiar, apretar bornes y ver los contactos":"Clean, tighten terminals and check contacts","Ver que entre y suelte, y que asiente en su base":"Check it pulls in, drops out and sits in its socket","Medir el tiempo y apretar bornes":"Measure the time and tighten terminals",
"Comparar el ajuste con la placa del motor y apretar bornes":"Compare setting with motor nameplate and tighten terminals","Apretar bornes, ver si calienta y accionarlo":"Tighten terminals, check for heat and operate it","Ver el portafusible y que sea del valor correcto":"Check holder and correct rating",
"Comparar el ajuste con la placa del motor":"Compare setting with motor nameplate","Limpiar filtros y ventilador, apretar bornes y anotar fallas":"Clean filters and fan, tighten terminals, log faults","Limpiar ventilación y apretar bornes":"Clean ventilation and tighten terminals","Medir la salida y apretar bornes":"Measure output and tighten terminals",
"Medir los 24 V con carga y limpiar":"Measure the 24 V under load and clean","Limpiar, guardar copia del programa y ver la batería":"Clean, back up the program and check battery","Accionarlo y ver que todo pare":"Operate it and check everything stops","Accionarlo y apretar sus bornes":"Operate it and tighten its terminals","Ver que encienda":"Check it lights",
"Medir corriente, aislamiento y vibración; engrasar y limpiar":"Measure current, insulation and vibration; grease and clean","Limpiar la cara, ver distancia y cable":"Clean the face, check distance and cable","Ver la palanca, el ajuste y el cable":"Check lever, setting and cable","Limpiar y moverlo a mano para ver que cambie":"Clean and move by hand to see it switch",
"Ver fugas, limpiar y oír que cambie":"Check leaks, clean and hear it switch","Medir la separación y el gasto del disco":"Measure air gap and disc wear","Ver que suene":"Check it sounds",
"Bobina quemada o sin tensión":"Coil burnt or no voltage","Contactos gastados o pegados":"Contacts worn or welded","Tornillos flojos que calientan":"Loose screws heating up","Polvo que no deja cerrar":"Dust keeps it from closing","Bobina abierta":"Open coil","Contactos sucios":"Dirty contacts","Flojo en la base":"Loose in socket",
"Tiempo mal ajustado":"Wrong time setting","Sin alimentación":"No power","Salida dañada":"Damaged output","Motor trabado o sobrecargado":"Motor jammed or overloaded","Ajuste más bajo que la corriente del motor":"Setting below motor current","Falta una fase":"Phase missing","Corto en el cable o en el motor":"Short in cable or motor",
"Corto o sobrecarga":"Short or overload","Bornes flojos":"Loose terminals","Mecanismo gastado":"Worn mechanism","Contactos gastados":"Worn contacts","Manija desajustada":"Handle out of adjustment","Fusible de otro valor":"Wrong fuse rating","Contacto flojo":"Loose contact","Motor sobrecargado":"Motor overloaded","Ajuste bajo":"Setting too low",
"Calor o ventilador tapado":"Heat or blocked fan","Sobrecorriente o motor trabado":"Overcurrent or jammed motor","Tensión de entrada baja o alta":"Input voltage low or high","Capacitores gastados por los años":"Capacitors aged","Cable del motor a tierra":"Motor cable to ground","Calor":"Heat","Arranques muy seguidos":"Too many starts","Tiristor dañado":"Damaged thyristor",
"Sobrecarga en el mando":"Control circuit overload","Fusible abierto":"Blown fuse","Aislamiento dañado por calor":"Insulation damaged by heat","Corto en un sensor o cable":"Short in a sensor or cable","Sobrecarga":"Overload","Sin 24 V":"No 24 V","Batería gastada":"Flat battery","Entrada o salida dañada":"Damaged input or output","Ruido o tierra mala":"Noise or bad ground",
"Cable suelto":"Loose wire","Bloque de contacto flojo":"Loose contact block","Hongo trabado":"Mushroom head stuck","Bloque de contacto flojo o sucio":"Contact block loose or dirty","Botón trabado":"Button stuck","LED o foco quemado":"Burnt LED or lamp",
"Rodamientos gastados":"Worn bearings","Sobrecarga o máquina trabada":"Overload or jammed machine","Aislamiento bajo por humedad":"Low insulation from moisture","Ventilación tapada":"Blocked ventilation","Sucio o desalineado":"Dirty or misaligned","Cable roto por movimiento":"Cable broken by movement","Golpeado":"Hit or damaged",
"Palanca floja o doblada":"Lever loose or bent","Contacto gastado":"Worn contact","Entró agua o polvo":"Water or dust got in","Trabado o sucio":"Stuck or dirty","Cable roto":"Broken cable","Contacto pegado":"Welded contact","Bobina quemada":"Burnt coil","Aire sucio que la traba":"Dirty air jams it","Sellos gastados":"Worn seals","Baja presión":"Low pressure","Disco gastado":"Worn disc","Separación mal ajustada":"Air gap out of adjustment"};
function lgIng(){var l=lgModo();return l!=="es"&&l!=="fr"}
function lgC(s){return lgIng()?(Object.prototype.hasOwnProperty.call(LG_C,s)?LG_C[s]:s):s}
function lgPon(v){if(!S.par)S.par={};S.par.lg=v;commit();render()}

/* ---------- el lugar de los símbolos en la columna: a la izquierda (normal) o al centro ---------- */
function indOx(){return(S&&S.par&&S.par.ctr)||window.__centroDefault?50:30}
/* mueve lo que ya está puesto en todas las hojas con cuadrícula */
function indAlinea(ctr){
  if(!S.par)S.par={};if(ctr)S.par.ctr=1;else delete S.par.ctr;
  var G=IND_G,n=indOx();
  hojaViews().forEach(function(v){
    var m=indMarco(v.esq);if(!m||m.v)return;
    var s=v.esq.filter(function(e){return e.t==="simbolo"})[0];if(!s)return;
    var d=n-((((s.x-G.x)%G.cw)+G.cw)%G.cw);if(!d)return;
    v.esq.forEach(function(e){
      if(e===m)return;
      if(e.p){if(!(e.t==="linea"&&Math.abs(e.p[0][0]-e.p[e.p.length-1][0])>=870))e.p.forEach(function(z){z[0]+=d})}
      else if(typeof e.x==="number")e.x+=d;
      if(e.canales)e.canales.forEach(function(c){c.x+=d});
    });
  });
  commit();render();
}

/* ---------- la portada de cada máquina ---------- */
/* queda antes de la primera hoja de diagramas de su ambiente */
function gabPortMueve(am){
  var V=hojaViews(),de=-1,a=-1;if(!S.hojas)return;
  V.forEach(function(v){var m=indMarco(v.esq);if(!m||(m.am||"")!==(am||""))return;if(m.v==="port")de=v.i;else if(!m.v&&a<0)a=v.i});
  if(de<0||a<0||de<a)return;
  var id=S.hojas[S.cur].id,h=S.hojas.splice(de,1)[0];S.hojas.splice(a,0,h);
  S.hojas.some(function(q,i){if(q.id!==id)return false;S.cur=i;return true});
}
function gabPortTrazos(T,L,m){
  var cj=S.cj||{},d=m.d||{},am=m.am||"",y;
  T(550,120,trP(am||cj.ob||"Esquema eléctrico"),46,"middle",0,1);
  T(550,158,trP("Diagramas eléctricos"),22,"middle",0,1);
  L(80,180,1020,180,1.8);
  [["Proyecto",trP(cj.ob||"")],["Equipo o máquina",trP(am)],["Descripción",d.ds],["Cliente",d.cl],["Ubicación",cj.ub],["Alimentación",d.vo],["Número de serie",d.sn],["Dibujó",cj.dr],["Fecha",cj.fe],["Revisión",cj.rv]].forEach(function(q,i){
    y=214+i*38;T(90,y,trP(q[0]),13,"start");T(250,y,mpCorta(q[1]||"—",17,300,0),17,"start");L(86,y+10,560,y+10,.5);
  });
  T(600,214,trP("Índice de hojas"),13,"start");L(596,222,1020,222,1.2);
  var n=0,k=0;
  hojaViews().forEach(function(v){
    var q=indMarco(v.esq);if(!q||q.v==="port")return;n++;if((q.am||"")!==am||k>24)return;
    y=242+k*18;k++;
    if(k===25)T(600,y,"…",12,"start");else{T(600,y,n,12,"start");T(640,y,mpCorta(trP(v.n),12,370,0),12,"start")}
  });
}
function portDatos(am){
  var H=gabHojasV("port",am);if(!H.length){gabVer("port",am);H=gabHojasV("port",am)}
  var m=H.length&&indMarco(H[0].esq);if(!m)return;
  var d=$("dlg"),I={},cj=S.cj||{},md=m.d||{};d.textContent="";
  var F=[["ob","Proyecto",cj],["ds","Descripción",md],["cl","Cliente",md],["ub","Ubicación",cj],["vo","Alimentación",md,"480 V 3Ph 60 Hz"],["sn","Número de serie",md],["dr","Dibujó",cj],["fe","Fecha",cj],["rv","Revisión",cj]];
  var campos=F.map(function(q){var i=h("input",{type:"text",class:"wide","aria-label":q[1],maxlength:"60",placeholder:q[3]||""});i.value=q[2][q[0]]||"";I[q[0]]=i;return h("label",{class:"f"},[q[1],i])});
  function guarda(){
    if(!S.cj)S.cj={};var n={};
    F.forEach(function(q){var v=I[q[0]].value.trim(),o=q[2]===cj?S.cj:n;if(v)o[q[0]]=v;else delete o[q[0]]});
    var x=indMarco(gabHojasV("port",am)[0].esq);if(Object.keys(n).length)x.d=n;else delete x.d;
    commit();d.hidden=true;gabVer("port",am);render();
  }
  d.appendChild(h("div",{class:"box"},[h("h3",{text:"Datos de la portada"+(am?" · "+am:"")}),h("div",{class:"acts l"},campos),
    h("div",{class:"acts"},[mkBtn("Cancelar","",function(){d.hidden=true}),mkBtn("Guardar","on",guarda)])]));
  d.hidden=false;
}
