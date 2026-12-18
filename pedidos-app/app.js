// App de alisto LEON ROJO — conectada a Odoo por api.php
const BULTOS=[["x_cajas","Cajas"],["x_bolsas","Bolsas"],["x_pichingas","Pichingas"],["x_cunetes","Cuñetes"],["x_rollos","Rollos"],["x_estanones","Estañones"],["x_sacos","Sacos"]];
const FOTOS=[["abrillantador de cer", "ceramica"], ["abrillantador", "abrillantador"], ["acido muriático nc", "muriatico29"], ["acido muriatico nc", "muriatico29"], ["acido muriático", "muriatico36"], ["acido muriatico", "muriatico36"], ["acril", "acril"], ["aguarras", "aguarras"], ["alguicida", "alguiacid"], ["alquitrán", "alquitran"], ["alquitran", "alquitran"], ["arjibond", "arjibond"], ["arjibor", "arjibor"], ["arjicromo", "arjicromo"], ["aromatizante", "aromatizante"], ["aroma automotriz", "aromatizante"], ["bicromato", "bicromato"], ["canfin", "canfin"], ["cemento contacto", "cemento"], ["cera liquida para auto", "ceraautos"], ["cera en pasta", "cerapasta"], ["cera liquida", "cerapisos"], ["cloro liquido 12", "cloro12"], ["cloro 12", "cloro12"], ["cloro liquido 3", "cloro3"], ["cloro liquido 4", "cloro4"], ["cloro granulado", "clorogranulado"], ["cloro pastilla", "cloropastilla"], ["cola blanca", "colablanca"], ["coolant", "coolant"], ["creolina", "creolina"], ["desatorador nc", "desatoradornc"], ["desatorador", "desatorador"], ["desengrasante industrial", "desengrasante"], ["desinfectante", "desinfectante"], ["desoxidante", "desoxidante"], ["detergente liquido", "detergenteliq"], ["detergente industrial", "detergentepolvo"], ["ebonol", "ebonol"], ["envase corrugado con atomizador", "envasesatom"], ["envase 1/2 litro con valvula", "envasesatom"], ["envase", "envases"], ["formalina", "formalina"], ["grasa multiuso", "grasa"], ["jabón liquido para manos", "jabonmanos"], ["jabon liquido para manos", "jabonmanos"], ["jabón liquido para vajillas", "jabonvajillas"], ["kontrol wood", "kontrol"], ["limpiador de aluminio", "alux"], ["limpiador de azulejo", "azulejos"], ["limpiador de cristales", "cristales"], ["masilla", "masilla"], ["pentacell agua", "pentacella"], ["pentacell solvente", "pentacells"], ["polish", "polish"], ["potasa", "potasa"], ["removedor de pintura", "removedor"], ["remover de pintura", "removedor"], ["restaurador partes negras", "restaurador"], ["shampoo", "shampoo"], ["soda ash", "sodaash"], ["suavizante", "suavizante"], ["sulfato de aluminio", "sulfatoaluminio"], ["sulfato de cobre", "sulfatocobre"], ["pasta tapagoteras", "tapagoteras"], ["thiner corriente", "thinner"], ["thiner industrial", "thinner"], ["llantilux-800", "llantilux80"], ["llantil transparente", "llantilux1000"], ["varsol", "espiritu"], ["crema mecánico", "quitagrasa"], ["vinagre de limpieza limón", "vinagrelimon"], ["vinagre de limpieza manzana", "vinagremanzana"], ["vinagre de limpieza naranja", "vinagrenaranja"]];
function fotoWeb(n){n=(n||"").toLowerCase();for(const [k,f] of FOTOS){if(n.startsWith(k))return "img/"+f+".webp"}return null}
const PRES=[["thiner corriente nc","gal","b1_15"],["thiner corriente nc","l","b1_16"],["thiner corriente nc","1/2","b1_17"],["llantilux-800","gal","b5_05"],["llantilux-800","l","b5_06"],["llantil transparente","l","b8_11"],["varsol","gal","b2_14"],["varsol","l","b2_13"],["varsol","1/2","b2_12"],["removedor de pintura","1/8","b8_15"],["grasa multiuso","1/4","b1_01"],["grasa multiuso","1/8","b1_02"],["grasa multiuso","1/16","b1_03"],["grasa multiuso","1/32","b1_04"],
["ebonol","gal","b1_06"],["ebonol","1/4","b1_07"],["ebonol","1/8","b1_08"],
["jabón liquido para vajillas","gal","b1_10"],
["desengrasante industrial","vl","b1_13"],["desengrasante industrial","gal","b1_12"],["desengrasante industrial","l","b1_11"],
["aguarras","gal","b2_01"],["aguarras","1/2","b2_03"],["aguarras","l","b2_02"],
["cera liquida para auto","l","b2_04"],["shampoo para carro litro","l","b2_05"],
["limpiador de aluminio","gal","b2_08"],["limpiador de aluminio","l","b2_09"],
["coolant verde","gal","b2_11"],
["cemento contacto","1/4","b2_16"],["cemento contacto","1/8","b2_17"],["cemento contacto","1/16","b2_18"],["cemento contacto","1/48","b2_19"],
["cera en pasta","*","b3_01"],["restaurador partes negras","*","b3_02"],
["masilla acrilica","1/8","b3_03"],["masilla acrilica","1/4","b3_04"],
["cola blanca","1/4","b3_05"],["cola blanca","1/8","b3_06"],["cola blanca","1/16","b3_07"],
["desatorador nc","gal","b3_12"],["desatorador nc","1/2","b3_14"],["desatorador nc","l","b3_13"],
["desatorador león rojo","1/2","b3_10"],["desatorador león rojo","l","b3_09"],
["acido muriático nc","gal","b3_16"],["acido muriático nc","1/2","b3_18"],["acido muriático nc","l","b3_17"],
["acido muriático","gal","b4_01"],["acido muriático","1/2","b4_03"],["acido muriático","l","b4_02"],
["cloro liquido 3%","gal","b4_08"],["cloro liquido 12%","gal","b4_09"],["cloro liquido 4%","gal","b4_10"],
["cera liquida blanca","gal","b4_12"],["cera liquida roja","gal","b4_13"],
["jabón liquido para manos","gal","b4_14"],["jabón liquido para manos","l","b4_15"],
["detergente liquido para ropa","gal","b4_16"],["detergente liquido para ropa","l","b4_17"],
["polish leon rojo","1/4","b5_01"],["polish leon rojo","1/8","b5_02"],["polish leon rojo","1/16","b5_03"],
["potasa león rojo 300","*","b5_04"],
["pentacell agua","gal","b5_07"],["pentacell agua","l","b5_09"],
["cloro granulado envasado kg","*","b5_11"],
["formalina especial","gal","b5_14"],["alguicida","gal","b5_15"],["abrillantador de cerámica","gal","b5_16"],
["limpiador de azulejo","gal","b5_17"],["limpiador de azulejo","l","b5_19"],
["desinfectante violeta","gal","b6_01"],["desinfectante lavanda","gal","b6_02"],["desinfectante pino","gal","b6_03"],["desinfectante floral","gal","b6_04"],
["desinfectante limón","gal","b6_05"],["desinfectante frutos rojos","gal","b6_06"],["desinfectante bebé","gal","b6_07"],["desinfectante manzana","gal","b6_08"],
["desoxidante metales","gal","b6_12"],["desoxidante metales","l","b6_10"],
["limpiador de cristales","vl","b6_15"],["limpiador de cristales","gal","b6_16"],["limpiador de cristales","l","b6_14"],
["arjibond","gal","b6_18"],
["crema mecánico","gal","b7_01"],["crema mecánico","1/4","b7_02"],["crema mecánico","1/8","b7_03"],["crema mecánico","1/16","b7_04"],
["abrillantador de superficies","gal","b7_08"],["abrillantador de superficies","250","b7_07"],["abrillantador de superficies","1/2","b7_09"],["abrillantador de superficies","l","b7_06"],
["alquitrán","gal","b7_10"],["soda ash kg","*","b7_11"],["sulfato de aluminio kg","*","b7_12"],["sulfato de cobre kg","*","b7_13"],
["ocre rojo","*","b7_14"],["ocre azul","*","b7_15"],["ocre verde","*","b7_16"],["ocre negro","*","b7_17"],
["cloro pastilla kg","*","b7_18"],["cloro pastilla unidad","*","b7_19"],
["creolina","gal","b8_01"],["creolina","l","b8_02"],["creolina","1/2","b8_03"],["creolina","240","b8_04"],
["pasta tapagoteras","1/4","b8_09"],["pasta tapagoteras","1/16","b8_10"],
["removedor de pintura","1/4","b8_14"],["removedor de pintura","1/16","b8_17"],
["aromatizante para vehículo","*","b8_13"],
["kontrol wood","gal","b8_21"],["kontrol wood","l","b8_22"],
["pentacell solvente","gal","b8_24"],["pentacell solvente","l","b8_26"],
["arjibor","gal","b8_29"],["arjibor","l","b8_30"],["arjicromo","gal","b8_32"],["arjicromo","l","b8_31"],
["vinagre de limpieza manzana","920","b8_33"],["vinagre de limpieza manzana","gal","b8_38"],
["vinagre de limpieza naranja","920","b8_35"],["vinagre de limpieza naranja","gal","b8_34"],
["vinagre de limpieza limón","920","b8_37"],["vinagre de limpieza limón","gal","b8_36"]];
const PRES_EXCL=["cafe","café","con cera","yodado","neutro","biodegradable","cocina","rojo galón","1/2 galón","1/2 galon"];
function norm(n){return (n||"").toLowerCase().replace(/\s+/g," ").trim()}
function tam(n){
  if(/v[aá]lvula/.test(n))return n.includes("1/2")?"vl1/2":"vl";
  for(const t of ["1/48","1/32","1/16","1/8","1/4"])if(n.includes(t))return t;
  if(n.includes("1/2"))return /gal/.test(n)?"1/2gal":"1/2";
  if(n.includes("920"))return "920";
  if(/250\s*ml/.test(n))return "250";
  if(/500\s*ml/.test(n))return "1/2";
  if(/240\s*ml/.test(n))return "240";
  for(const [k,v] of [["pichinga","pich"],["estañon","est"],["cubeta","cub"],["cuñete","cun"],["saco","saco"]])if(n.includes(k))return v;
  if(/gal[oó]n/.test(n))return "gal";
  if(n.includes("litro"))return "l";
  return "?";
}
function fotoPres(nombre){
  const n=norm(nombre),t=tam(n);
  for(const [p,s,f] of PRES){
    if(!n.startsWith(p))continue;
    if(PRES_EXCL.some(w=>n.includes(w)&&!p.includes(w)))continue;
    if(s==="*"||s===t)return "img/p/"+f+".jpg";
  }
  return null;
}
let S={pin:"",pinTmp:"",alistadores:[],pedidos:[],vista:"lista",p:null,nombre:null,bultos:{},empacador:null,cargando:false,hora:null};
try{S.pin=localStorage.getItem("alisto_pin")||""}catch(e){}

const $=id=>document.getElementById(id);
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(t,ms){const d=document.createElement("div");d.className="toast";d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),ms||2800)}
function cerrarModal(){$("modal").innerHTML=""}
function num(n){n=Number(n);return Number.isInteger(n)?String(n):String(+n.toFixed(3))}
function fechaCorta(f){if(!f)return"";const d=new Date(f.replace(" ","T")+"Z");return d.toLocaleDateString("es-CR",{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("es-CR",{hour:"2-digit",minute:"2-digit",hour12:false})}

async function api(accion,datos){
  const body=Object.assign({accion,nombre:S.nombre||""},datos||{});
  let r;
  try{r=await fetch("api.php",{method:"POST",headers:{"Content-Type":"application/json","X-Pin":S.pin},body:JSON.stringify(body)})}
  catch(e){throw new Error("Sin conexión. Revise el Wi-Fi e intente de nuevo.")}
  let j;try{j=await r.json()}catch(e){throw new Error("El servidor respondió algo raro ("+r.status+").")}
  if(r.status===401){S.pin="";try{localStorage.removeItem("alisto_pin")}catch(e){};render();throw new Error(j.error||"PIN incorrecto")}
  if(!j.ok)throw new Error(j.error||"Error");
  return j;
}
function ocupado(on){S.cargando=on;let o=$("ocupado");if(on&&!o){o=document.createElement("div");o.id="ocupado";o.className="modal-bg";o.style.background="rgba(255,255,255,.55)";o.innerHTML='<div class="spin"></div>';document.body.appendChild(o)}if(!on&&o)o.remove()}
async function hacer(fn){if(S.cargando)return;ocupado(true);try{await fn()}catch(e){modalAviso("No se pudo",esc(e.message))}finally{ocupado(false)}}

function render(){
  const top=$("top");
  if(!S.pin){top.innerHTML=`<div class="logo"><img src="logo.webp" alt="LEON ROJO"><span>Alisto de pedidos</span></div>`;$("main").innerHTML=vistaPin();return}
  if(S.vista==="lista"){
    top.innerHTML=`<div class="logo"><img src="logo.webp" alt="LEON ROJO"><span>Alisto de pedidos</span></div><div class="sp"></div>${S.hora?`<span class="chip">Actualizado ${new Date().toLocaleTimeString("es-CR",{hour:"2-digit",minute:"2-digit",hour12:false})}</span>`:""}<button class="btn btn-blanco" onclick="cargarLista()">↻ Actualizar</button>`;
    $("main").innerHTML=vistaLista();return;
  }
  const p=S.p;
  top.innerHTML=`<div class="logo">${esc(p.num)}</div><span class="chip">Alistando: <b>${esc(S.nombre)}</b></span><div class="sp"></div>${S.vista!=="final"?`<button class="btn btn-blanco" onclick="soltar()">Salir del pedido</button>`:""}`;
  $("main").innerHTML=S.vista==="pedido"?vistaPedido(p):S.vista==="revision"?vistaRevision(p):S.vista==="empaque"?vistaEmpaque(p):vistaFinal(p);
}

/* ---------- PIN ---------- */
function vistaPin(){
  let dots="";for(let i=0;i<4;i++)dots+=`<span class="${i<S.pinTmp.length?'on':''}"></span>`;
  let k="";[1,2,3,4,5,6,7,8,9].forEach(n=>k+=`<button onclick="pinTecla('${n}')">${n}</button>`);
  k+=`<button onclick="pinTecla('C')" style="font-size:18px">Borrar</button><button onclick="pinTecla('0')">0</button><span></span>`;
  return `<div class="pin-wrap"><div class="pin-box"><img src="logo.webp" alt="LEON ROJO" class="pin-logo"><div class="h1">Ingrese el PIN de la tablet</div><div class="sub">Se pide una sola vez en esta tablet.</div><div class="pin-dots">${dots}</div><div class="keypad">${k}</div></div></div>`;
}
function pinTecla(t){
  if(t==="C")S.pinTmp=S.pinTmp.slice(0,-1);else if(S.pinTmp.length<4)S.pinTmp+=t;
  if(S.pinTmp.length===4){const tmp=S.pinTmp;S.pinTmp="";S.pin=tmp;
    hacer(async()=>{try{await iniciar();try{localStorage.setItem("alisto_pin",tmp)}catch(e){}}catch(e){S.pin="";throw e}});
  }
  render();
}

/* ---------- LISTA ---------- */
async function iniciar(){const j=await api("inicio");S.alistadores=j.alistadores;await cargarLista()}
async function cargarLista(silencio){
  try{const j=await api("lista");S.pedidos=j.pedidos;S.hora=j.hora;if(S.vista==="lista")render()}
  catch(e){if(!silencio)toast(e.message)}
}
function vistaLista(){
  const ps=S.pedidos,activos=ps.filter(p=>!p.espera);
  let h=`<div class="h1">Pedidos por alistar (${activos.length})</div><div class="sub">Del más viejo al más nuevo. Toquen cualquiera para empezar.</div>`;
  if(!ps.length)h+=`<div class="panel" style="text-align:center;padding:40px;font-size:20px">No hay pedidos por alistar 🎉</div>`;
  h+=`<div class="grid">`;
  ps.forEach(p=>{
    let est,cls="";
    if(p.espera){est=`<span class="estado e-espera">⏳ Esperando producto</span>`;cls="espera"}
    else if(p.lock){est=`<span class="estado e-lock">🔒 En alisto por ${esc(p.lock)}</span>`;cls="lock"}
    else if(p.marcadas>0){est=`<span class="estado e-curso">A medio alistar (${p.marcadas}/${p.lineas})</span>`}
    else est=`<span class="estado e-nuevo">Listo para alistar</span>`;
    h+=`<button class="card ${cls}" onclick="abrir(${p.id})"><div class="num">${esc(p.num)}</div><div class="cli">${esc(p.cliente)}</div>${p.zona?`<div class="meta">📍 ${esc(p.zona)}</div>`:""}<div class="meta">${fechaCorta(p.fecha)} · ${p.lineas} ${p.lineas===1?"línea":"líneas"}${p.agente?` · ${esc(p.agente)}`:""}</div>${p.notas?`<div class="meta" style="color:var(--rojo);font-weight:700">⚠ Tiene notas</div>`:""}${est}</button>`;
  });
  return h+`</div>`;
}
function abrir(id){
  const p=S.pedidos.find(x=>x.id===id);
  if(p.espera){modalAviso("Esperando producto",`El pedido <b>${esc(p.num)}</b> está detenido porque no hay producto. Cuando entre, la oficina lo libera en Odoo y vuelve a la lista normal.`);return}
  if(p.lock){modalAviso("Pedido ocupado",`Este pedido lo está alistando <b>${esc(p.lock)}</b>. Solo esa persona lo puede seguir. Si ${esc(p.lock)} sale del pedido, ustedes lo pueden tomar.`,`<button class="btn btn-gris" onclick="seguirComo(${p.id},'${esc(p.lock).replace(/'/g,"")}')">Soy ${esc(p.lock)}, seguir</button>`);return}
  $("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>¿Quién alista ${esc(p.num)}?</h2><p>${esc(p.cliente)}</p><div class="nombres">${S.alistadores.map(a=>`<button onclick="tomar(${p.id},${a.id})">${esc(a.x_name)}</button>`).join("")}</div><div class="fila"><button class="btn btn-gris" onclick="cerrarModal()">Cancelar</button></div></div></div>`;
}
function seguirComo(id,n){const a=S.alistadores.find(x=>x.x_name===n);if(a)tomar(id,a.id);else cerrarModal()}
function tomar(id,aid){
  const a=S.alistadores.find(x=>x.id===aid);cerrarModal();
  hacer(async()=>{S.nombre=a.x_name;try{const j=await api("tomar",{id});abrirPedido(j.pedido,a)}catch(e){S.nombre=null;cargarLista(true);throw e}});
}
// Orden de alisto: galón → litro (incl. 920 ml) → medio → resto; dentro de cada grupo, como vienen en el pedido. Las bonificaciones siguen debajo de su producto.
function grupoAlisto(nom){const t=tam(norm(nom));return t==="gal"?0:(t==="l"||t==="920"||t==="vl")?1:(t==="1/2"||t==="vl1/2")?2:3}
function ordenarLineas(ls){
  const bloques=[];
  ls.forEach(l=>{const prev=bloques[bloques.length-1];if(l.bonif&&prev&&!prev.huerfano&&prev.items[0].prod===l.prod)prev.items.push(l);else bloques.push({g:grupoAlisto(l.nom),items:[l],huerfano:!!l.bonif})});
  return bloques.map((b,i)=>[b,i]).sort((x,y)=>x[0].g-y[0].g||x[1]-y[1]).flatMap(x=>x[0].items);
}
function abrirPedido(p,a){p.lineas=ordenarLineas(p.lineas||[]);S.p=p;S.vista="pedido";S.empacador=a.id;S.bultos={};BULTOS.forEach(b=>S.bultos[b[0]]=0);render();window.scrollTo(0,0)}
function soltar(){
  $("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>¿Salir del pedido?</h2><p>El pedido queda libre para que otra persona lo tome. Lo que ya marcó se guarda.</p><div class="fila"><button class="btn btn-gris" onclick="cerrarModal()">Seguir alistando</button><button class="btn btn-rojo" onclick="confSoltar()">Sí, salir</button></div></div></div>`;
}
function confSoltar(){cerrarModal();hacer(async()=>{try{await api("soltar",{id:S.p.id})}catch(e){}volverLista()})}
function volverLista(){S.vista="lista";S.p=null;S.nombre=null;render();cargarLista(true)}
function modalAviso(t,txt,extra){$("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>${t}</h2><p>${txt}</p><div class="fila">${extra||""}<button class="btn btn-rojo" onclick="cerrarModal()">Entendido</button></div></div></div>`}

/* ---------- PEDIDO ---------- */
function estadoLinea(l){if(l.alist==null)return"";if(l.alist==0)return"cero";if(l.alist<l.ped)return"falta";if(l.alist>l.ped)return"mas";return"ok"}
function resTxt(l){
  const r=estadoLinea(l);
  if(r==="ok")return `<div class="res" style="color:var(--verde)">✓ Completo: ${num(l.alist)}</div>`;
  if(r==="mas")return `<div class="res" style="color:var(--verde)">✓ Se alistaron ${num(l.alist)} (pidieron ${num(l.ped)})</div>`;
  if(r==="falta")return `<div class="res" style="color:var(--naranja)">Faltante: se alistaron ${num(l.alist)} de ${num(l.ped)} (faltan ${num(l.ped-l.alist)})</div>`;
  if(r==="cero")return `<div class="res" style="color:var(--rojo)">No hay producto: 0 de ${num(l.ped)}</div>`;
  return "";
}
function foto(l){
  const p=fotoPres(l.nom),o=l.foto?"data:image/jpeg;base64,"+l.foto:null,w=fotoWeb(l.nom);
  const src=p||o||w, gen=!p&&!o&&!!w;
  const alt=`<div class=sinfoto>${esc(l.cod||"—").replace(/'/g,"")}</div>`;
  if(!src)return alt;
  return `<div style="position:relative;width:58px;height:58px;display:flex;align-items:center;justify-content:center"><img src="${src}" alt="" style="max-width:58px;max-height:58px;border-radius:8px" onerror="this.parentNode.outerHTML='${alt.replace(/"/g,"&quot;")}'">${gen?'<span class="fgen">Foto general</span>':''}</div>`;
}
function dirHtml(p){return `${p.senas?`<div class="dir">📍 ${esc(p.senas)}</div>`:""}${p.lugar?`<div class="meta" style="font-size:16px;color:#333">${p.senas?"":"📍 "}${esc(p.lugar)}</div>`:""}`}
function vistaPedido(p){
  const hechas=p.lineas.filter(l=>l.alist!=null).length,tot=p.lineas.length;
  let h=`<div class="ped-head"><div class="info"><div class="cli">${esc(p.cliente)}</div>${dirHtml(p)}<div class="meta">${esc(p.num)} · ${esc(p.exp)} · ${fechaCorta(p.fecha)}${p.agente?` · Agente: ${esc(p.agente)}`:""}</div>${p.notas.length?`<div class="notas"><b>NOTAS</b>${p.notas.map(esc).join("<br>")}</div>`:""}</div><div class="prog"><div class="big">${hechas}/${tot}</div><div class="meta">líneas listas</div><div class="bar"><i style="width:${tot?hechas/tot*100:0}%"></i></div></div></div>`;
  p.lineas.forEach((l,i)=>{
    const r=estadoLinea(l),cls=r==="ok"||r==="mas"?"ok":r==="falta"?"falta":r==="cero"?"cero":"";
    h+=`<div class="linea ${cls}${l.bonif?" es-bonif":""}"><div class="foto">${foto(l)}</div><div class="txt"><div class="cod">Cód. int. ${esc(l.cod||"—")}${l.bonif?' <span class="bonif-tag">🎁 BONIFICACIÓN</span>':""}</div><div class="nom">${esc(l.nom)}</div>${resTxt(l)}</div><div class="cant"><div class="n">${num(l.ped)}</div><div class="u">${esc(l.unidad||"pedidas")}</div></div><div class="acciones"><button class="b-ok" onclick="marcar(${i},${l.ped})">✓</button><button class="b-otra" onclick="modalCant(${i})">Otra<br>cantidad</button></div></div>`;
  });
  h+=`<div class="pie"><button class="btn btn-verde" ${hechas<tot?"disabled":""} onclick="irRevision()">Revisar pedido →</button></div>`;
  if(hechas<tot)h+=`<div class="sub" style="text-align:right">Marquen todas las líneas para poder revisar.</div>`;
  return h;
}
function marcar(i,q){
  const l=S.p.lineas[i];
  hacer(async()=>{try{await api("marcar",{id:S.p.id,move:l.move,qty:q});l.alist=q;cerrarModal();render()}catch(e){if(/no está a su nombre|ya no está por alistar/.test(e.message)){cerrarModal();modalAviso("Pedido perdido",esc(e.message));volverLista();return}throw e}});
}
let tmpQty="",enRevision=false;
function modalCant(i){tmpQty="";dibujarCant(i)}
function dibujarCant(i){
  const l=S.p.lineas[i];
  let k="";[1,2,3,4,5,6,7,8,9].forEach(n=>k+=`<button onclick="cantTecla(${i},'${n}')">${n}</button>`);
  k+=`<button onclick="cantTecla(${i},'C')" style="font-size:18px">Borrar</button><button onclick="cantTecla(${i},'0')">0</button><span></span>`;
  $("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>${esc(l.nom)}</h2><p>Pidieron <b>${num(l.ped)}</b>. ¿Cuántas alistó?</p><div class="qty-show">${tmpQty===""?"&nbsp;":tmpQty}</div><div class="keypad">${k}</div><div class="fila"><button class="btn btn-gris" onclick="cerrarModal()">Cancelar</button><button class="btn btn-verde" ${tmpQty===""?"disabled":""} onclick="confCant(${i})">Aceptar</button></div></div></div>`;
}
function cantTecla(i,t){if(t==="C")tmpQty=tmpQty.slice(0,-1);else if(tmpQty.length<5)tmpQty=(tmpQty==="0"?"":tmpQty)+t;dibujarCant(i)}
function confCant(i){
  const l=S.p.lineas[i],q=parseInt(tmpQty,10);
  if(q===Number(l.ped)){marcar(i,q);return}
  if(q>l.ped){
    $("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>¿Seguro? Va a enviar MÁS de lo pedido</h2><p>Pidieron <b>${num(l.ped)}</b> y usted puso <b>${q}</b>.</p><div class="big-choice"><button class="btn-gris" onclick="tmpQty='';dibujarCant(${i})">Me equivoqué<small>Corregir el número</small></button><button class="btn-verde" style="color:#fff" onclick="marcar(${i},${q})">Sí, van ${q}<small>Por ejemplo, por el tamaño de la caja</small></button></div></div></div>`;return;
  }
  $("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>Puso ${q} de ${num(l.ped)}</h2><p>¿Faltó producto o fue un error al digitar?</p><div class="big-choice"><button class="btn-gris" onclick="tmpQty='';dibujarCant(${i})">Fue un error<small>Volver a poner la cantidad</small></button><button class="btn-naranja" style="color:#fff" onclick="marcar(${i},${q})">Faltó producto<small>${q===0?"No hay nada de este producto":"Se despachan "+q+", la oficina decide el resto"}</small></button></div></div></div>`;
}

/* ---------- REVISIÓN ---------- */
function irRevision(){
  const p=S.p;
  if(p.lineas.every(l=>Number(l.alist)===0)){
    $("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>No hay nada para despachar</h2><p>${p.lineas.length===1?"Este pedido es de una sola línea y no hay producto.":"No hay producto de ninguna línea."} El pedido queda en la lista como <b>⏳ Esperando producto</b> y la oficina lo libera cuando entre, o lo elimina si pasan días.</p><div class="fila"><button class="btn btn-gris" onclick="cerrarModal()">Volver</button><button class="btn btn-naranja" onclick="dejarEspera()">Dejar esperando producto</button></div></div></div>`;return;
  }
  S.vista="revision";render();window.scrollTo(0,0);
}
function dejarEspera(){cerrarModal();hacer(async()=>{await api("esperando",{id:S.p.id});toast(S.p.num+" quedó esperando producto");volverLista()})}
function vistaRevision(p){
  const falt=p.lineas.filter(l=>["falta","cero"].includes(estadoLinea(l)));
  let h=`<div class="h1">Revisión antes de validar</div><div class="sub">${esc(S.nombre)}, revise que todo coincida con lo que está en la mesa. Si algo está mal, toque la línea para corregirla.</div><table class="tabla"><tr><th>Producto</th><th>Pedidas</th><th>Alistadas</th><th>Estado</th><th></th></tr>`;
  p.lineas.forEach((l,i)=>{
    const r=estadoLinea(l);
    const t=r==="falta"?`<span class="tag t-f">Faltan ${num(l.ped-l.alist)}</span>`:r==="cero"?`<span class="tag t-c">No hay</span>`:r==="mas"?`<span class="tag t-ok">+${num(l.alist-l.ped)} de más</span>`:`<span class="tag t-ok">Completo</span>`;
    h+=`<tr class="${r==="falta"?"f":r==="cero"?"c":""}" onclick="modalCant(${i})"><td>${l.bonif?'<span class="bonif-tag">🎁 BONIFICACIÓN</span><br>':""}<b>${esc(l.nom)}</b><br><span style="color:var(--gris);font-size:14px">Cód. int. ${esc(l.cod||"—")}</span></td><td style="font-size:24px;font-weight:800">${num(l.ped)}</td><td style="font-size:24px;font-weight:800">${num(l.alist)}</td><td>${t}</td><td style="color:var(--gris)">Corregir ›</td></tr>`;
  });
  h+=`</table>`;
  if(falt.length)h+=`<div class="alerta">Hay ${falt.length} ${falt.length===1?"línea con faltante":"líneas con faltantes"}. Se despacha lo que hay; la oficina decide si el resto va en otro pedido.</div>`;
  h+=`<div class="pie"><button class="btn btn-gris" onclick="S.vista='pedido';render()">← Volver a la lista</button><button class="btn btn-verde" onclick="S.vista='empaque';render();window.scrollTo(0,0)">Todo correcto →</button></div>`;
  return h;
}

/* ---------- EMPAQUE ---------- */
function totBultos(){return BULTOS.reduce((s,b)=>s+S.bultos[b[0]],0)}
function vistaEmpaque(p){
  const tot=totBultos();
  let h=`<div class="h1">Empaque</div><div class="sub">Sin «Empacado por» y sin bultos no se puede validar.</div><div class="emp"><div class="panel"><h3>Empacado por</h3><div class="nombres" style="grid-template-columns:repeat(2,1fr)">${S.alistadores.map(a=>`<button class="${S.empacador===a.id?"sel":""}" onclick="S.empacador=${a.id};render()">${esc(a.x_name)}</button>`).join("")}</div></div><div class="panel"><h3>Bultos</h3>`;
  BULTOS.forEach(b=>{h+=`<div class="bulto"><span>${b[1]}</span><button onclick="bulto('${b[0]}',-1)">−</button><div class="v">${S.bultos[b[0]]}</div><button onclick="bulto('${b[0]}',1)">+</button></div>`});
  h+=`<div class="total">Total: ${tot} ${tot===1?"bulto":"bultos"}</div>${tot===0?`<div class="alerta">Ponga al menos un bulto para poder validar.</div>`:""}</div></div>`;
  h+=`<div class="pie"><button class="btn btn-gris" onclick="S.vista='revision';render()">← Volver a revisión</button><button class="btn btn-verde" ${tot===0||!S.empacador?"disabled":""} onclick="confValidar()">Validar expedición ✓</button></div>`;
  return h;
}
function bulto(k,d){S.bultos[k]=Math.max(0,S.bultos[k]+d);render()}
function confValidar(){
  const p=S.p,tot=totBultos(),a=S.alistadores.find(x=>x.id===S.empacador);
  const det=BULTOS.filter(b=>S.bultos[b[0]]).map(b=>S.bultos[b[0]]+" "+b[1].toLowerCase()).join(", ");
  $("modal").innerHTML=`<div class="modal-bg"><div class="modal"><h2>¿Validar ${esc(p.num)}?</h2><p>Empacado por <b>${esc(a?a.x_name:"")}</b> · ${det} (${tot} en total).<br>Después de validar ya no se puede cambiar desde la tablet.</p><div class="fila"><button class="btn btn-gris" onclick="cerrarModal()">Todavía no</button><button class="btn btn-verde" onclick="validar()">Sí, validar</button></div></div></div>`;
}
function validar(){cerrarModal();hacer(async()=>{const j=await api("validar",{id:S.p.id,alistador_id:S.empacador,bultos:S.bultos});S.p.faltantes=j.faltantes||[];S.vista="final";render()})}
function vistaFinal(p){
  let h=`<div class="ok-final"><div class="circ">✓</div><div class="h1">${esc(p.num)} validado</div><div class="sub" style="font-size:16px">${esc(p.cliente)}${p.lugar?" · "+esc(p.lugar):""}</div><p class="sub" style="font-size:18px">Quedó en Ventas para que facturación lo facture con lo que de verdad se alistó.</p>`;
  if(p.faltantes&&p.faltantes.length)h+=`<div class="alerta" style="max-width:700px;margin:10px auto;text-align:left">Se dejó esta nota para la oficina en el pedido:<br>${p.faltantes.map(esc).join("<br>")}</div>`;
  return h+`<button class="btn btn-rojo" style="margin-top:18px" onclick="volverLista()">Volver a los pedidos</button></div>`;
}

/* ---------- arranque ---------- */
setInterval(()=>{if(S.pin&&S.vista==="lista"&&!S.cargando&&!$("modal").innerHTML)cargarLista(true)},20000);
render();
if(S.pin)hacer(iniciar);

// Si están alistando un pedido y la página se va a recargar (jalar la pantalla, cerrar), el navegador pregunta antes (18 dic 2026)
window.addEventListener("beforeunload",e=>{if(S.vista&&S.vista!=="lista"&&S.vista!=="final"&&S.p){e.preventDefault();e.returnValue=""}});
