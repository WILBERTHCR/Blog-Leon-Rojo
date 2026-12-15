// App de ventas LEON ROJO para las tablets de los agentes — conectada a Odoo por api.php
let S={pin:"",pinTmp:"",agente:"",vista:"clientes",clientes:[],filtro:"",selId:null,sel:null,productos:null,cat:"Todos",buscarP:"",
  carrito:[],precios:{},nota:"",motivo:"",pedidos:null,filtroPed:"Todos",meta:null,estado:null,cargando:false};
try{S.pin=localStorage.getItem("ventas_pin")||""}catch(e){}

const $=id=>document.getElementById(id);
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function col(n){return "₡ "+Math.round(Number(n)||0).toLocaleString("es-CR")}
function millones(n){return "₡"+(Math.round((Number(n)||0)/1e5)/10).toLocaleString("es-CR")+" M"}
function fecha(f){if(!f)return"";const d=new Date(String(f).slice(0,10)+"T12:00:00");return d.toLocaleDateString("es-CR",{day:"2-digit",month:"short"})}
function hace(f){if(!f)return"sin compras";const d=Math.round((Date.now()-new Date(String(f).slice(0,10)+"T12:00:00"))/864e5);return d<=0?"hoy":d===1?"ayer":"hace "+d+" días"}
function sinT(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
function toast(t,ms){const d=document.createElement("div");d.className="toast";d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),ms||2800)}
function cerrarModal(){$("modal").innerHTML=""}
function modal(h){$("modal").innerHTML=`<div class="mbg"><div class="modal">${h}</div></div>`}
function aviso(t,m){modal(`<h2>${esc(t)}</h2><p>${m}</p><div class="acc"><button class="btn b-gris" onclick="cerrarModal()">Entendido</button></div>`)}

async function api(accion,datos){
  let r;
  try{r=await fetch("api.php",{method:"POST",headers:{"Content-Type":"application/json","X-Pin":S.pin},body:JSON.stringify(Object.assign({accion},datos||{}))})}
  catch(e){throw new Error("Sin conexión. Revise la señal e intente de nuevo.")}
  let j;try{j=await r.json()}catch(e){throw new Error("El servidor respondió algo raro ("+r.status+").")}
  if(r.status===401){S.pin="";try{localStorage.removeItem("ventas_pin")}catch(e){};render();throw new Error(j.error||"PIN incorrecto")}
  if(!j.ok)throw new Error(j.error||"Error");
  return j;
}
function ocupado(on){S.cargando=on;let o=$("ocup");if(on&&!o){o=document.createElement("div");o.id="ocup";o.className="mbg";o.style.background="rgba(255,255,255,.5)";o.innerHTML='<div class="spin"></div>';document.body.appendChild(o)}if(!on&&o)o.remove()}
async function hacer(fn){if(S.cargando)return;ocupado(true);try{await fn()}catch(e){aviso("No se pudo",esc(e.message))}finally{ocupado(false)}}

// ---------- fotos (misma lógica que la app de alisto) ----------
// Orden (igual que alisto): 1) foto de la presentación exacta, 2) foto del producto en Odoo, 3) foto general de la familia
function foto(nombre,id){
  const p=fotoPres(nombre),w=fotoWeb(nombre)||"";
  if(p)return `<img src="${p}" alt="" loading="lazy" data-g="${w}" data-o="${id||""}" onerror="fotoFallo(this)">`;
  if(id)return `<img src="foto.php?id=${id}" alt="" loading="lazy" data-g="${w}" data-o="" onerror="fotoFallo(this)">`;
  return w?`<img src="${w}" alt="" loading="lazy" data-g="" data-o="" onerror="fotoFallo(this)"><span class="fgen">Foto general</span>`:`<span class="sinf">Sin foto</span>`;
}
function fotoFallo(img){
  if(img.dataset.o){const o=img.dataset.o;img.dataset.o="";img.src="foto.php?id="+o;return}
  if(img.dataset.g){const g=img.dataset.g;img.dataset.g="";img.src=g;const t=document.createElement("span");t.className="fgen";t.textContent="Foto general";img.after(t);return}
  const t=document.createElement("span");t.className="sinf";t.textContent="Sin foto";img.replaceWith(t);
}
// Grupos para filtrar (en Odoo casi todo está en la categoría "All")
const GRUPOS=[["Ácidos y desatoradores",["acido","muriatico","desatorador","potasa","soda caustica"]],["Cloro y piscinas",["cloro","alguicida","sulfato","hipoclorito"]],
 ["Solventes",["thiner","thinner","aguarras","varsol","canfin","alquitran"]],
 ["Automotriz",["shampoo","llantil","polish","cera liquida para auto","cera pasta","cera en pasta","coolant","grasa","crema mec","desengrasante industrial","liquido de frenos","restaurador","aromatizante","parabrisas"]],
 ["Construcción y madera",["cemento","cola blanca","masilla","tapagoteras","acril","arjibond","ebonol","pentacell","kontrol","arjibor","arjicromo","removedor","ocre","formalina","bicromato"]],
 ["Limpieza",["vinagre","desinfectante","jabon","detergente","limpiador","abrillantador","creolina","cera","suavizante","desoxidante","controlador","desengrasante","quitagrasa","cristales","lavaplatos"]],
 ["Envases",["envase","valvula","pichinga","vidrio"]]];
function grupo(p){const c=sinT(p.cat||"");if(c.endsWith("equipo"))return "Seguridad";if(c.endsWith("tuberia"))return "Tubería";
  const n=sinT(p.nombre);for(const [g,ks] of GRUPOS)if(ks.some(k=>n.includes(k)))return g;return "Otros"}

// ---------- arranque ----------
async function iniciar(){
  await hacer(async()=>{
    const j=await api("inicio");S.agente=j.agente;S.sup=!!j.supervisor;
    if(S.sup){const a=await api("ajustes");S.ajustes=a.ajustes;render();return}
    const [c,m]=await Promise.all([api("clientes"),api("meta")]);S.clientes=c.clientes;S.meta=m;
    render();
  });
  if(S.agente&&!S.sup&&S.vista!=="pedido")revisarBorrador();
}

// ---------- barra de arriba ----------
function barra(){
  if(!S.pin||!S.agente)return `<img src="logo.webp" alt="LEON ROJO"><b>Ventas</b>`;
  if(S.sup)return `<img src="logo.webp" alt="LEON ROJO"><b>Descuentos y precios</b><div class="sp"></div><button class="tab" onclick="iniciar()">Actualizar</button><span class="chip">${esc(S.agente)}</span><button class="tab" onclick="salir()">Salir</button>`;
  const m=S.meta,pct=m&&m.meta?Math.round(m.facturado/m.meta*100):null;
  return `<img src="logo.webp" alt="LEON ROJO">
  <button class="tab ${S.vista==="clientes"||S.vista==="pedido"||S.vista==="estado"||S.vista==="historial"||(S.vista==="detalle"&&S.volver==="historial")?"on":""}" onclick="ir('clientes')">Nuevo pedido</button>
  <button class="tab ${S.vista==="mis"||(S.vista==="detalle"&&S.volver!=="historial")?"on":""}" onclick="ir('mis')">Mis pedidos y meta</button>
  <div class="sp"></div>
  ${pct!=null?`<span class="chip meta" role="button" style="cursor:pointer" onclick="ir('mis')">Meta ${millones(S.meta.meta)} · ${pct} %<span class="mini"><i style="width:${Math.min(100,pct/1.1)}%"></i></span></span>`:""}
  <span class="chip">${esc(S.agente)}</span>
  <button class="tab" onclick="salir()">Salir</button>`;
}
function salir(){modal(`<h2>¿Salir?</h2><p>Para volver a entrar va a necesitar su PIN.</p><div class="acc"><button class="btn b-gris" onclick="cerrarModal()">Cancelar</button><button class="btn b-rojo" onclick="cerrarModal();S.pin='';S.agente='';try{localStorage.removeItem('ventas_pin')}catch(e){};render()">Salir</button></div>`)}
function ir(v){
  if(v==="clientes"&&S.vista==="pedido"&&S.carrito.length){modal(`<h2>${S.editar?"No ha guardado la corrección":"Tiene un pedido sin enviar"}</h2><p>${S.editar?`Si sale, la cotización ${esc(S.editar.num)} queda como estaba.`:`Si sale, el pedido de <b>${esc(S.sel?.cliente?.nombre||"")}</b> se borra.`}</p><div class="acc"><button class="btn b-gris" onclick="cerrarModal()">Seguir con el pedido</button><button class="btn b-rojo" onclick="cerrarModal();S.carrito=[];S.nota='';S.motivo='';S.editar=null;borrarBorrador();ir('clientes')">Borrar y salir</button></div>`);return}
  if(v==="mis"&&S.vista==="pedido"&&S.carrito.length){toast("Envíe o borre el pedido antes de salir.");return}
  S.vista=v;render();window.scrollTo(0,0);
  if(v==="mis")hacer(async()=>{const [p,m]=await Promise.all([api("pedidos"),api("meta")]);S.pedidos=p.pedidos;S.meta=m;render()});
}

// ---------- PIN ----------
function vistaPin(){
  const d=[0,1,2,3,4,5].map(i=>`<span class="${i<S.pinTmp.length?"on":""}"></span>`).join("");
  const k=["1","2","3","4","5","6","7","8","9","⌫","0","✓"].map(x=>`<button onclick="tecla('${x}')">${x}</button>`).join("");
  return `<div class="pinw"><div class="pinb"><h2 style="margin:0">App de ventas</h2><p style="color:var(--gris);margin:6px 0 0">Escriba su PIN de agente</p><div class="dots">${d}</div><div class="keys">${k}</div></div></div>`;
}
function tecla(x){
  if(x==="⌫")S.pinTmp=S.pinTmp.slice(0,-1);
  else if(x==="✓"){if(S.pinTmp.length>=4){S.pin=S.pinTmp;S.pinTmp="";try{localStorage.setItem("ventas_pin",S.pin)}catch(e){};iniciar()}return}
  else if(S.pinTmp.length<6)S.pinTmp+=x;
  render();
  if(S.pinTmp.length===6){S.pin=S.pinTmp;S.pinTmp="";try{localStorage.setItem("ventas_pin",S.pin)}catch(e){};iniciar()}
}

// ---------- 1. escoger cliente ----------
function vistaClientes(){
  return `<div class="cols"><div class="colmain">
    <h1 style="margin:0;font-size:24px">¿Para qué cliente es el pedido?</h1>
    <label class="search"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
      <input id="bc" placeholder="Buscar por nombre, cédula o zona" value="${esc(S.filtro)}" oninput="S.filtro=this.value;$('lista').innerHTML=listaClientes()"></label>
    <span class="lbl">Mis clientes (${S.clientes.length})</span>
    <div id="lista" style="display:flex;flex-direction:column;gap:8px">${listaClientes()}</div>
  </div><div class="aside card">${panelCliente()}</div></div>`;
}
function listaClientes(){
  const f=sinT(S.filtro).trim();
  const cs=S.clientes.filter(c=>!f||sinT(c.nombre+" "+c.ced+" "+c.zona).includes(f));
  if(!cs.length)return `<div class="vacio">No hay clientes con esa búsqueda.</div>`;
  return cs.slice(0,80).map(c=>`<button class="cli ${c.id===S.selId?"sel":""}" onclick="escoger(${c.id})">
    <span style="flex:1;min-width:0"><b>${esc(c.nombre)}</b><small>${esc(c.zona||"")}${c.zona?" · ":""}Lista ${esc(c.lista)} · Última compra ${hace(c.ultima)}</small></span>
    ${c.vencido>0?`<span class="pill p-ven">Vencido ${col(c.vencido)}</span>`:`<span class="pill p-ok">Al día</span>`}</button>`).join("")+(cs.length>80?`<div class="vacio">Escriba para buscar entre ${cs.length} clientes.</div>`:"");
}
function escoger(id){S.selId=id;S.sel=null;$("lista").innerHTML=listaClientes();
  hacer(async()=>{const j=await api("cliente",{id});S.sel=j;render()})}
function panelCliente(){
  if(!S.sel)return `<span class="lbl">Cliente</span><p style="color:var(--gris)">Toque un cliente de la lista para ver su información.</p>`;
  const c=S.sel.cliente,t=S.sel.cuenta;
  return `<span class="lbl">Cliente seleccionado</span><h2 style="margin:0;font-size:22px">${esc(c.nombre)}</h2>
   <span style="font-size:15px;color:#3f3f46;margin-bottom:8px">${esc(c.dir||"Sin dirección en Odoo")}</span>
   <div class="fila"><span>Estado</span>${t.vencido>0?`<b style="color:var(--rojo2)">Con saldo vencido</b>`:`<b style="color:var(--verde)">Al día</b>`}</div>
   <div class="fila"><span>Lista de precios</span><b>${esc(c.lista)}</b></div>
   <div class="fila"><span>Plazo</span><b>${esc(c.plazo)}</b></div>
   <div class="fila"><span>Saldo pendiente</span><b>${col(t.saldo)}</b></div>
   <div class="fila"><span>Saldo vencido</span><b style="color:${t.vencido>0?"var(--rojo2)":"inherit"}">${col(t.vencido)}</b></div>
   <div style="flex:1;min-height:12px"></div>
   <button class="btn b-gris" style="margin-bottom:8px" onclick="verHistorial(${c.id})">📋 Pedidos anteriores de este cliente</button>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn b-gris" onclick="verEstado(${c.id})">Estado de cuenta</button>
   <button class="btn b-gris" ${S.sel.ultimo.length?"":"disabled"} onclick="empezar(true)">Repetir último pedido</button></div>
   <button class="btn b-rojo" style="height:58px;font-size:18px;margin-top:8px" onclick="empezar(false)">Empezar pedido →</button>`;
}
function empezar(repetir){
  S.editar=null;S.contado=false;S.carrito=[];S.nota="";S.motivo="";S.clave=Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  if(repetir)S.sel.ultimo.forEach(l=>agregar(l.id,l.cant,false,null,true));
  S.vista="pedido";render();window.scrollTo(0,0);
  hacer(async()=>{
    if(!S.productos){const j=await api("productos");S.productos=j.productos}
    S.carrito.forEach(l=>l.nombre=prodNombre(l.id));
    S.precios={};await traerPrecios(S.carrito.map(l=>l.id));render();
  });
}

// ---------- 2. armar el pedido ----------
function prodNombre(id){const p=(S.productos||[]).find(x=>x.id===id);if(p)return p.nombre;
  for(const k of S.sel?.kits||[]){for(const i of k.items)if(i.id===id)return i.nombre.replace(/^\[[^\]]*\]\s*/,"");if(k.regalo.id===id)return k.regalo.nombre.replace(/^\[[^\]]*\]\s*/,"")}
  for(const s of S.sel?.siempre||[])if(s.id===id)return s.nombre.replace(/^\[[^\]]*\]\s*/,"");return "Producto "+id}
async function traerPrecios(ids){const f=[...new Set(ids)].filter(i=>!S.precios[i]);if(!f.length)return;
  // De 8 en 8, para que un pedido grande no haga esperar al servidor más de la cuenta
  for(let i=0;i<f.length;i+=8){const j=await api("precios",{cliente:S.sel.cliente.id,ids:f.slice(i,i+8)});Object.assign(S.precios,j.precios)}
  f.forEach(i=>{if(!S.precios[i])S.precios[i]={precio:null,iva:0}})}
function agregar(id,cant,bonif,kit,sinRender,libre){
  const l=S.carrito.find(x=>x.id===id&&!!x.bonif===!!bonif&&!!x.libre===!!libre);
  if(l)l.cant=Math.round((l.cant+cant)*1000)/1000;else S.carrito.push({id,cant,bonif:!!bonif,libre:!!libre,kit:kit||null,nombre:prodNombre(id)});
  if(sinRender)return;
  pintarPedido();pedirPrecios();
}
// Pide en fila los precios que falten (así no se pierde ninguno si el agente agrega varios productos rápido)
let preciosOcupado=false,preciosOtraVez=false;
async function pedirPrecios(){
  if(preciosOcupado){preciosOtraVez=true;return}
  preciosOcupado=true;
  try{do{preciosOtraVez=false;const f=S.carrito.map(l=>l.id).filter(i=>!S.precios[i]);if(f.length){await traerPrecios(f);pintarPedido()}}while(preciosOtraVez)}
  catch(e){toast("No se pudo traer un precio: "+e.message,4000)}
  finally{preciosOcupado=false}
}
function agregarKit(kid){const k=S.sel.kits.find(x=>x.id===kid);if(!k)return;
  k.items.forEach(i=>agregar(i.id,1,false,kid,true));agregar(k.regalo.id,1,true,kid,true);
  pintarPedido();pedirPrecios();toast(k.nombre+" agregado")}
function cambiar(i,d){const l=S.carrito[i];if(!l)return;
  if(l.bonif&&l.kit&&!l.libre){toast("El regalo del kit cambia solo con los productos del kit.");return}
  l.cant=Math.max(0,Math.round((l.cant+d)*1000)/1000);if(l.cant===0)S.carrito.splice(i,1);ajustarRegalos();pintarPedido()}
function quitar(i){const l=S.carrito[i];if(!l)return;S.carrito.splice(i,1);ajustarRegalos();pintarPedido();toast((l.bonif?"Regalo quitado: ":"Quitado: ")+l.nombre)}
function fijar(i,v){const l=S.carrito[i];if(!l)return;const n=Math.max(0,Number(String(v).replace(",","."))||0);l.cant=Math.round(n*1000)/1000;if(l.cant===0)S.carrito.splice(i,1);ajustarRegalos();pintarPedido()}
// El regalo de cada kit nunca puede ser más que la cantidad de kits completos del pedido
function ajustarRegalos(){
  for(const k of S.sel?.kits||[]){
    const r=S.carrito.find(x=>x.id===k.regalo.id&&x.bonif&&!x.libre);if(!r)continue;
    const completos=Math.floor(Math.min(...k.items.map(i=>{const l=S.carrito.find(x=>x.id===i.id&&!x.bonif);return l?l.cant:0})));
    if(completos<=0)S.carrito.splice(S.carrito.indexOf(r),1);else r.cant=Math.min(r.cant,completos);
  }
}
// Precio unitario sin IVA de una línea, con el precio cambiado y el descuento del agente
function precioLinea(l){const p=S.precios[l.id];if(!p||p.precio==null)return 0;const u=l.precio!=null?l.precio:p.precio;return u*(1-(l.desc||0)/100)}
function hayAjustes(){return S.carrito.some(l=>(l.bonif&&l.libre)||(!l.bonif&&(l.precio!=null||l.desc>0)))}
function ajustar(i){const l=S.carrito[i],p=S.precios[l?.id];if(!l||!p||p.precio==null)return;
  modal(`<h2>Precio, descuento o bonificación</h2><p><b>${esc(l.nombre)}</b><br><span style="color:var(--gris)">Precio de lista: ${col(p.precio)} sin IVA</span></p>
  <label style="display:flex;flex-direction:column;gap:4px;margin:10px 0"><span class="lbl">Precio unitario sin IVA</span><input id="ajP" inputmode="decimal" value="${l.precio!=null?l.precio:p.precio}" onfocus="this.select()" style="height:52px;font-size:20px;padding:0 12px;border:1px solid #ccc;border-radius:10px"></label>
  <label style="display:flex;flex-direction:column;gap:4px;margin:10px 0"><span class="lbl">Descuento %</span><input id="ajD" inputmode="decimal" value="${l.desc||0}" onfocus="this.select()" style="height:52px;font-size:20px;padding:0 12px;border:1px solid #ccc;border-radius:10px"></label>
  <div class="acc"><button class="btn b-gris" onclick="S.carrito[${i}].precio=null;S.carrito[${i}].desc=0;cerrarModal();pintarPedido()">Volver al de lista</button><button class="btn b-rojo" onclick="guardarAjuste(${i})">Guardar</button></div>
  <div style="border-top:1px solid #ddd;margin-top:14px;padding-top:10px"><span class="lbl" style="color:#1d4ed8">🎁 Bonificación (va en ₡0, con motivo)</span>
   <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap"><input id="ajB" inputmode="decimal" value="1" onfocus="this.select()" style="width:90px;height:48px;font-size:20px;padding:0 10px;border:1px solid #ccc;border-radius:10px">
   <button class="btn" style="background:#1d4ed8;color:#fff" onclick="bonificar(${i},false)">Agregar de bonificación</button>
   <button class="btn b-blanco" style="border:1.5px solid #1d4ed8;color:#1d4ed8" onclick="bonificar(${i},true)">Toda la línea es bonificación</button></div></div>`)}
// Bonificación libre (decisión del usuario, 9 dic 2026): cualquier producto en ₡0, con motivo obligatorio
function bonificar(i,toda){const l=S.carrito[i];if(!l)return;
  if(toda){l.bonif=true;l.libre=true;l.precio=null;l.desc=0;
    const o=S.carrito.find(x=>x!==l&&x.id===l.id&&x.bonif&&x.libre);if(o){o.cant=Math.round((o.cant+l.cant)*1000)/1000;S.carrito.splice(S.carrito.indexOf(l),1)}}
  else{const q=Number(String($("ajB").value).replace(",","."));if(!(q>0)){toast("Escriba la cantidad a bonificar.");return}agregar(l.id,q,true,null,true,true)}
  cerrarModal();pintarPedido();toast("Bonificación agregada. Escriba el motivo abajo.",4000)}
// Descuento a todas las líneas de una vez (14 dic 2026); luego se puede quitar a una con «₡ %» → Descuento 0
function descTodo(){const n=S.carrito.filter(l=>!l.bonif).length;if(!n)return;
  const ya=S.carrito.find(l=>!l.bonif&&l.desc>0)?.desc||0;
  modal(`<h2>Descuento a todo el pedido</h2><p>Se aplica a las <b>${n} líneas</b> (no a las bonificaciones). Después puede quitárselo a una línea con <b>₡ %</b> → Descuento 0.</p>
  <label style="display:flex;flex-direction:column;gap:4px;margin:10px 0"><span class="lbl">Descuento %</span><input id="dT" inputmode="decimal" value="${ya||""}" placeholder="Ej.: 5" onfocus="this.select()" style="height:52px;font-size:20px;padding:0 12px;border:1px solid #ccc;border-radius:10px"></label>
  <div class="acc"><button class="btn b-gris" onclick="aplicarDescTodo(0)">Quitar a todas</button><button class="btn b-rojo" onclick="aplicarDescTodo(Number(String($('dT').value).replace(',','.')))">Aplicar a todas</button></div>`);
  setTimeout(()=>$("dT")?.focus(),50)}
function aplicarDescTodo(d){if(!(d>=0&&d<100)){toast("El descuento debe ser menor a 100 %. Para regalar use Bonificación.");return}
  d=Math.round(d*100)/100;S.carrito.forEach(l=>{if(!l.bonif)l.desc=d});cerrarModal();pintarPedido();
  toast(d?`Descuento de ${d} % aplicado a todas las líneas. Escriba el motivo abajo.`:"Se quitó el descuento a todas las líneas.",4000)}
function guardarAjuste(i){const l=S.carrito[i],p=S.precios[l.id];
  const np=Number(String($("ajP").value).replace(",",".")),d=Number(String($("ajD").value).replace(",",".")||0);
  if(!(np>0)){toast("Escriba un precio válido.");return}
  if(!(d>=0&&d<100)){toast("El descuento debe ser menor a 100 %. Para regalar use Bonificación.");return}
  l.precio=Math.abs(np-p.precio)<0.005?null:Math.round(np*100)/100;l.desc=Math.round(d*100)/100;cerrarModal();pintarPedido()}
function totales(){let sub=0,iva=0,falta=false;
  for(const l of S.carrito){const p=S.precios[l.id];if(!p||p.precio==null){falta=true;continue}if(l.bonif)continue;const s=precioLinea(l)*l.cant;sub+=s;iva+=s*(p.iva||0)/100}
  return {sub,iva,total:sub+iva,falta}}
function vistaPedido(){
  return `<div class="cols"><div class="colmain" id="izq"></div><div class="carrito card" id="der"></div></div>`;
}
function pintarPedido(){
  if(S.vista!=="pedido")return;
  guardarBorrador();
  if(!$("izq")){render();return}
  const y=window.scrollY;
  $("izq").innerHTML=panelAvisos()+`<label class="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
     <input id="bp" placeholder="Buscar producto o código" value="${esc(S.buscarP)}" oninput="S.buscarP=this.value;$('grid').innerHTML=gridProductos()"></label>
     <div class="chips">${cats().map(c=>`<button class="${c===S.cat?"on":""}" onclick="S.cat=this.dataset.c;pintarPedido()" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>
     <div class="grid" id="grid">${gridProductos()}</div>${panelKits()}`;
  // Si el agente está escribiendo una cantidad o una nota, no se le borra lo que escribe: se repinta al salir del campo
  const a=document.activeElement;
  if(a&&$("der").contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName))S.derPend=true;else{S.derPend=false;$("der").innerHTML=panelCarrito()}
  if(Math.abs(window.scrollY-y)>2)window.scrollTo(0,y);
}
document.addEventListener("focusout",()=>setTimeout(()=>{if(S.derPend&&S.vista==="pedido"&&!$("der")?.contains(document.activeElement)){S.derPend=false;$("der").innerHTML=panelCarrito()}},0));

// ---------- borrador: el pedido se guarda en la tablet por si la página se recarga o se cae la señal ----------
function guardarBorrador(){try{
  if(S.vista==="pedido"&&S.carrito.length&&S.sel)localStorage.setItem("ventas_borrador",JSON.stringify({ag:S.agente,t:Date.now(),sel:S.sel,carrito:S.carrito,nota:S.nota,motivo:S.motivo,clave:S.clave,editar:S.editar||null,contado:!!S.contado}));
  else if(!S.carrito.length)localStorage.removeItem("ventas_borrador")}catch(e){}}
// Si la página se va a recargar o cerrar con un pedido a medias, el navegador pregunta antes («¿Salir del sitio?»)
window.addEventListener("beforeunload",e=>{if(S.vista==="pedido"&&S.carrito.length&&!S.saliendo){guardarBorrador();e.preventDefault();e.returnValue=""}});
function borrarBorrador(){try{localStorage.removeItem("ventas_borrador")}catch(e){}}
function revisarBorrador(){let b=null;try{b=JSON.parse(localStorage.getItem("ventas_borrador")||"null")}catch(e){}
  if(!b||!b.carrito?.length||b.ag!==S.agente||Date.now()-b.t>2*86400000)return;
  modal(`<h2>${b.editar?"Tiene una corrección sin guardar":"Tiene un pedido sin enviar"}</h2><p><b>${esc(b.sel.cliente.nombre)}</b>${b.editar?" · "+esc(b.editar.num):""} · ${b.carrito.length} líneas</p><p style="font-size:14px;color:var(--gris)">Quedó guardado en esta tablet.</p>
  <div class="acc"><button class="btn b-gris" onclick="cerrarModal();borrarBorrador()">Borrarlo</button><button class="btn b-rojo" onclick="cerrarModal();seguirBorrador()">Seguir con el pedido</button></div>`)}
function seguirBorrador(){let b=null;try{b=JSON.parse(localStorage.getItem("ventas_borrador")||"null")}catch(e){};if(!b)return;
  S.sel=b.sel;S.editar=b.editar||null;S.contado=!!b.contado;S.carrito=b.carrito;S.nota=b.nota||"";S.motivo=b.motivo||"";S.clave=b.clave||Date.now().toString(36);S.precios={};S.vista="pedido";render();window.scrollTo(0,0);
  hacer(async()=>{if(!S.productos){const j=await api("productos");S.productos=j.productos}
    await traerPrecios(S.carrito.map(l=>l.id));render()})}
function cats(){const s=new Set((S.productos||[]).map(grupo));return ["Todos",...[...GRUPOS.map(g=>g[0]),"Seguridad","Tubería","Otros"].filter(g=>s.has(g))]}
function gridProductos(){
  if(!S.productos)return `<div class="vacio">Cargando productos…</div>`;
  const f=sinT(S.buscarP).trim();
  const ps=S.productos.filter(p=>(S.cat==="Todos"||grupo(p)===S.cat)&&(!f||sinT(p.nombre+" "+p.cod).includes(f)));
  if(!ps.length)return `<div class="vacio">No hay productos con esa búsqueda.</div>`;
  return ps.map(p=>{const en=S.carrito.find(l=>l.id===p.id&&!l.bonif);
    return `<div class="prod"><div class="foto">${foto(p.nombre,p.id)}</div><b>${esc(p.nombre)}</b><small>Cód. ${esc(p.cod||"—")}</small>
    <button class="add ${en?"ya":""}" onclick="agregar(${p.id},1)">${en?"✓ "+en.cant+" en el pedido · sumar 1":"+ Agregar"}</button></div>`}).join("");
}
// Avisos en franjas delgadas arriba de los productos (los kits van abajo de los productos, pedido del usuario 7 dic 2026)
function panelAvisos(){
  const s=S.sel,h=[];if(!s)return "";
  if(s.cuenta.vencido>0)h.push(`<div class="franja" style="--c:var(--rojo2)"><b>⚠ Saldo vencido ${col(s.cuenta.vencido)}</b><span>Recuérdeselo antes de cerrar el pedido</span></div>`);
  for(const x of s.siempre){if(S.carrito.some(l=>l.id===x.id&&!l.bonif))continue;
    h.push(`<div class="franja" style="--c:var(--rojo)"><b>Siempre lo lleva:</b><span>${esc(x.nombre.replace(/^\[[^\]]*\]\s*/,""))} · ${x.veces} de ${x.de} pedidos</span><button onclick="agregar(${x.id},${x.cant})">+ Agregar ${x.cant}</button></div>`)}
  const nk=s.kits.filter(k=>!S.carrito.some(l=>l.kit===k.id)).length;
  if(nk)h.push(`<div class="franja" style="--c:#1d4ed8"><b>🎁 ${nk} ${nk===1?"kit recomendado":"kits recomendados"}</b><span>con regalo, abajo de los productos</span><button style="background:#1d4ed8" onclick="document.getElementById('kits')?.scrollIntoView({behavior:'smooth'})">Ver kits ↓</button></div>`);
  if(s.nunca.length)h.push(`<div class="franja" style="--c:var(--oro)"><b>Nunca le ha comprado:</b><span>${esc(s.nunca.join(" · "))} — ofrézcaselos</span></div>`);
  return h.length?`<div class="franjas">${h.join("")}</div>`:"";
}
function panelKits(){const s=S.sel;if(!s)return "";
  const ks=s.kits.filter(k=>!S.carrito.some(l=>l.kit===k.id));if(!ks.length)return "";
  return `<div id="kits" style="margin-top:18px"><span class="lbl">Kits recomendados · 1 regalo por cada kit completo</span><div class="avisos" style="margin-top:8px">${ks.map(k=>`<div class="aviso" style="--c:#1d4ed8"><span class="x">${esc(k.nombre)}</span><small>${esc(k.items.map(i=>i.nombre.replace(/^\[[^\]]*\]\s*/,"")).join(" + "))}</small><small><b>Regalo:</b> 1 ${esc(k.regalo.nombre.replace(/^\[[^\]]*\]\s*/,""))}</small><button onclick="agregarKit('${k.id}')">+ Agregar kit</button></div>`).join("")}</div></div>`}
// Cupón del sorteo: solo aparece cuando el pedido ya tiene monto; 1 cupón por cada monto con IVA de ESTA compra (no se acumula)
function barraCupon(t){const cu=S.sel?.cupon;if(!cu||!(t.total>0))return "";
  const m=cu.monto,n=Math.floor(t.total/m),falta=m*(n+1)-t.total,pct=Math.round((t.total%m)/m*100);
  return `<div style="margin:6px 0 4px;padding:8px 10px;border-radius:10px;background:#fbf4e4">
   <div style="display:flex;justify-content:space-between;gap:8px;font-size:15px"><b style="color:#8a6100">🎟 ${n?`${n} ${n===1?"cupón":"cupones"} del sorteo`:"Sin cupón todavía"}</b><span>faltan <b>${col(falta)}</b> para ${n+1===1?"el 1.º":"el "+(n+1)+".º"}</span></div>
   <div style="height:8px;background:#efe0bd;border-radius:6px;margin-top:6px;overflow:hidden"><i style="display:block;height:100%;width:${pct}%;background:#c18a00;transition:width .4s"></i></div></div>`}
function panelCarrito(){
  const t=totales(),c=S.sel?.cliente;
  const bloqueado=!S.carrito.length||t.falta||S.carrito.some(l=>S.precios[l.id]&&S.precios[l.id].precio==null)||(hayAjustes()&&S.motivo.trim().length<4);
  const ls=S.carrito.map((l,i)=>{const p=S.precios[l.id];
    return `<div class="lin"><div class="n"><b>${esc(l.nombre)}</b><small>${p&&p.precio!=null?(l.bonif?"₡ 0 ":col(precioLinea(l)*l.cant)+" "):"Calculando precio… "}${l.bonif?`<span class="bon">${l.libre?"🎁 Bonificación":"Bonificación"}</span>`:""}${!l.bonif&&l.precio!=null?` <span class="bon" style="background:#fff3cd;color:#7a5a00">Precio ${col(l.precio)} (lista ${col(p.precio)})</span>`:""}${!l.bonif&&l.desc>0?` <span class="bon" style="background:#fff3cd;color:#7a5a00">−${l.desc} %</span>`:""}</small></div>
    <div class="qty"><button aria-label="Quitar uno" onclick="cambiar(${i},-1)">−</button><input inputmode="decimal" value="${l.cant}" onfocus="this.select()" onclick="this.select()" onchange="fijar(${i},this.value)" onkeydown="if(event.key==='Enter')this.blur()" ${l.bonif&&!l.libre?"readonly":""}><button aria-label="Agregar uno" onclick="cambiar(${i},1)">+</button>${!l.bonif&&p&&p.precio!=null?`<button aria-label="Precio y descuento" title="Precio y descuento" onclick="ajustar(${i})" style="font-size:14px;width:auto;padding:0 8px">₡ %</button>`:""}<button aria-label="Quitar la línea" title="Quitar" onclick="quitar(${i})" style="background:#fdecee;color:var(--rojo2)">✕</button></div></div>`}).join("");
  return `${S.editar?`<div style="background:#fff3cd;color:#7a5a00;border-radius:8px;padding:6px 10px;margin-bottom:8px;font-weight:700">✏ Corrigiendo la cotización ${esc(S.editar.num)}</div>`:""}<span class="lbl">Pedido para</span><div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><b style="font-size:19px">${esc(c?.nombre||"")}</b></div>
   ${c?.credito?`<div style="display:flex;align-items:center;gap:6px;margin:2px 0 8px;flex-wrap:wrap"><span class="lbl" style="margin:0">Condición</span>
     <button class="chipb ${!S.contado?"on":""}" onclick="S.contado=false;pintarPedido()">Crédito (${esc(c.plazo)})</button><button class="chipb ${S.contado?"on":""}" onclick="S.contado=true;pintarPedido()">💵 Contado</button></div>`:""}
   ${S.carrito.length>=4?`<div class="atajo"><b>${S.carrito.length} líneas · ${col(t.total)}</b><button id="btnAt" ${bloqueado?"disabled":""} onclick="confirmar()">${S.editar?"Guardar corrección":"Enviar a oficina"} →</button></div>`:""}
   <div class="lineas">${ls||`<div class="vacio">Agregue productos del catálogo.</div>`}</div>
   <label style="display:flex;flex-direction:column;gap:4px;margin-top:8px"><span class="lbl">Notas para alistado</span><textarea rows="2" placeholder="Ej.: entregar en la bodega de atrás" oninput="S.nota=this.value">${esc(S.nota)}</textarea></label>
   ${hayAjustes()?`<label style="display:flex;flex-direction:column;gap:4px;margin-top:8px"><span class="lbl" style="color:var(--rojo2)">Motivo del descuento, precio o bonificación (obligatorio)</span><textarea rows="2" placeholder="Ej.: igualamos precio de la competencia" oninput="S.motivo=this.value;const d=this.value.trim().length<4;$('btnEnv').disabled=d;if($('btnAt'))$('btnAt').disabled=d">${esc(S.motivo)}</textarea></label>`:""}
   ${S.carrito.filter(l=>!l.bonif).length>=2?`<button class="btn b-blanco" style="margin-top:6px;border:1.5px solid #7a5a00;color:#7a5a00;min-height:42px;flex:none" onclick="descTodo()">% Descuento a todas las líneas</button>`:""}
   <div class="pie-ped"><div class="tot" style="border-top:0;margin-top:0"><span style="font-weight:700">Total con IVA</span><b>${col(t.total)}</b></div>
   ${barraCupon(t)}
   <small style="color:var(--gris);margin:2px 0 10px">Precios de la lista ${esc(c?.lista||"")}, calculados por Odoo</small>
   <button id="btnEnv" class="btn b-rojo" style="height:56px;font-size:18px;width:100%" ${bloqueado?"disabled":""} onclick="confirmar()">${S.editar?"Guardar corrección":"Enviar cotización a oficina"}</button></div>`;
}
function confirmar(){const t=totales();
  if(S.editar)return modal(`<h2>¿Guardar la corrección de ${esc(S.editar.num)}?</h2><p>Cliente: <b>${esc(S.sel.cliente.nombre)}</b><br>${S.carrito.length} líneas · Total con IVA <b>${col(t.total)}</b></p><p style="font-size:14px;color:var(--gris)">La misma cotización se actualiza en Odoo y queda anotado qué cambió. Si la oficina ya la confirmó, no se cambia nada.</p>
  <div class="acc"><button class="btn b-gris" onclick="cerrarModal()">Revisar otra vez</button><button class="btn b-rojo" onclick="enviar()">Sí, guardar</button></div>`);
  modal(`<h2>¿Enviar la cotización?</h2><p>Cliente: <b>${esc(S.sel.cliente.nombre)}</b><br>${S.carrito.length} líneas · Total con IVA <b>${col(t.total)}</b>${S.sel.cliente.credito?`<br>Condición: <b>${S.contado?"💵 CONTADO":"Crédito ("+esc(S.sel.cliente.plazo)+")"}</b>`:""}</p><p style="font-size:14px;color:var(--gris)">Queda en Odoo como cotización a su nombre. La oficina la revisa y la confirma para que pase a alisto.</p>
  <div class="acc"><button class="btn b-gris" onclick="cerrarModal()">Revisar otra vez</button><button class="btn b-rojo" onclick="enviar()">Sí, enviar</button></div>`)}
function enviar(){cerrarModal();hacer(async()=>{
  const j=await api("crear",{cliente:S.sel.cliente.id,clave:S.clave,editar:S.editar?.num||"",contado:!!(S.contado&&S.sel?.cliente?.credito),nota:S.nota,motivo:hayAjustes()?S.motivo:"",lineas:S.carrito.map(l=>({id:l.id,cant:l.cant,bonif:l.bonif,libre:!!(l.bonif&&l.libre),precio:l.bonif?null:(l.precio??null),desc:l.bonif?0:(l.desc||0)}))});
  S.carrito=[];S.nota="";S.motivo="";S.editar=null;S.contado=false;S.vista="clientes";borrarBorrador();render();
  modal(`<h2>${j.corregida?"Cotización corregida":"Cotización enviada"}</h2><p>${j.corregida?"Se actualizó":"Quedó en Odoo como"} <b>${esc(j.pedido)}</b> por ${col(j.total)}. La oficina la confirma para que pase a alisto.</p>
   <p style="font-size:15px">Mándele el PDF a facturación para que la confirme y, si quiere, también al cliente.</p>
   <div class="acc" style="justify-content:flex-start"><a class="btn b-blanco" style="display:flex;align-items:center;text-decoration:none" href="${esc(j.cotLink)}" target="_blank" rel="noopener">Ver PDF</a>${botonFact(j.cotLink,j.pedido,j.cliente,j.total,j.corregida)}${botonCli(j.cotLink,"cotización "+j.pedido,j.total)}${botonArchivo(j.cotLink,"Cotizacion "+j.pedido+" - "+j.cliente,"Cotización "+j.pedido+" de Químicas ARJI")}<button class="btn b-gris" onclick="cerrarModal()">Listo</button></div>`);
})}

// ---------- 3. mis pedidos y meta ----------
function filasMis(){if(S.pedidos==null)return `<div class="vacio">Cargando…</div>`;
  const q=sinT(S.buscaPed||"").trim();
  const pp=S.pedidos.filter(p=>!q||sinT(p.cliente+" "+p.num).includes(q)).filter(p=>S.filtroPed==="Todos"||(S.filtroPed==="En proceso"?["Confirmado","Alistando","Alistado","Esperando producto"].includes(p.estado):p.estado===S.filtroPed));
  return pp.length?pp.map(p=>filaPed(p,false)).join(""):`<div class="vacio">${q?"No hay pedidos de ese cliente en los últimos 45 días. Para ver todos sus pedidos, búsquelo en Clientes y toque «📋 Pedidos anteriores».":"No hay pedidos."}</div>`}
function vistaMis(){
  const m=S.meta;let h="";
  if(m&&m.meta){const pct=m.facturado/m.meta*100,esc110=125,falta=Math.max(0,m.bono-m.facturado),dia=m.diasHabiles?falta/m.diasHabiles:falta,subio=m.v30>m.v30Inicio;
    h+=`<div class="metas"><div class="card" style="padding:16px 20px"><span class="lbl">Su meta de este mes (facturado sin IVA)</span>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px;text-align:center">
       <div style="background:#f4f4f5;border-radius:10px;padding:8px"><div style="font-size:13px;color:var(--gris)">Meta</div><b style="font-size:22px">${col(m.meta)}</b></div>
       <div style="background:#f4f4f5;border-radius:10px;padding:8px"><div style="font-size:13px;color:var(--gris)">Lleva (${Math.round(pct)} %)</div><b style="font-size:22px;color:${m.facturado>=m.meta?"var(--verde)":"inherit"}">${col(m.facturado)}</b></div>
       <div style="background:#f4f4f5;border-radius:10px;padding:8px"><div style="font-size:13px;color:var(--gris)">Le falta</div><b style="font-size:22px;color:${falta>0?"var(--rojo2)":"var(--verde)"}">${col(Math.max(0,m.meta-m.facturado))}</b></div></div>
      <div class="mbar" style="margin-top:34px"><i style="width:${Math.min(100,pct/esc110*100)}%;background:${m.facturado>=m.bono?"#16a34a":"var(--rojo)"}"></i>
        ${m.bono>m.meta?`<div class="mk" style="left:${100/esc110*100}%"><span style="left:auto;right:4px;transform:none">Meta ${millones(m.meta)}</span></div><div class="mk" style="left:${m.bono/m.meta*100/esc110*100}%"><span style="top:-24px;left:4px;transform:none">Bono ${millones(m.bono)}</span></div>`:`<div class="mk" style="left:${100/esc110*100}%"><span style="top:-24px;left:auto;right:4px;transform:none">Meta ${millones(m.meta)} · bono ${col(m.bonoMonto)}</span></div>`}</div>
      <div style="font-size:15px">${falta>0?`Le faltan <b>${col(falta)}</b> para el bono: unos <b>${col(dia)}</b> por día hábil (${m.diasHabiles} días hábiles).`:`<b style="color:var(--verde)">¡Ya llegó a la meta! Bono de ${col(m.bonoMonto)} si su vencido de más de 30 días no sube.</b>`}</div></div>
      <div class="card" style="padding:16px 20px"><span class="lbl">Cartera: vencido de más de 30 días</span>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px"><b style="font-size:26px;color:${subio?"var(--rojo2)":"var(--verde)"}">${col(m.v30)}</b><span style="color:var(--gris)">al ${fecha(m.fotoFecha)}: ${col(m.v30Inicio)}</span></div>
      <p style="margin:10px 0 0;font-size:15px">${subio?`<b style="color:var(--rojo2)">Subió ${col(m.v30-m.v30Inicio)}.</b> Si termina el mes así, no hay bono aunque llegue a la meta.`:`<b style="color:var(--verde)">No ha subido.</b> Siga así para que el bono cuente.`}</p></div></div>`}
  const est=["Todos","Cotización enviada","En proceso","Facturado"];
  
  const cls={"Cotización enviada":"p-cot","Confirmado":"p-conf","Alistando":"p-ven","Alistado":"p-alis","Facturado":"p-ok","Esperando producto":"p-mal","Cancelado":"p-can"};
  h+=`<div style="display:flex;align-items:center;gap:10px;margin:16px 0 10px"><h1 style="margin:0;font-size:24px;flex:1">Mis pedidos (45 días)</h1><div class="chips">${est.map(e=>`<button class="${e===S.filtroPed?"on":""}" onclick="S.filtroPed='${e}';render()">${e}</button>`).join("")}</div></div>
   <label class="search" style="margin-bottom:10px"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
     <input id="bped" placeholder="Buscar por cliente o número de pedido" value="${esc(S.buscaPed||"")}" oninput="S.buscaPed=this.value;$('tpeds').innerHTML=filasMis()"></label>
   <div class="tabla"><div class="tr th"><span>Pedido</span><span>Cliente</span><span>Fecha</span><span class="num">Total</span><span>Estado</span></div>
   <div id="tpeds">${filasMis()}</div></div>`;
  return h;
}

// ---------- detalle de un pedido y su factura ----------
// Corregir una cotización hecha desde la app que todavía no confirman (8 dic 2026)
function corregir(){const d=S.det,p=d.pedido;if(!p.editable)return;hacer(async()=>{
  const c=await api("cliente",{id:p.clienteId});S.sel=c;S.selId=p.clienteId;
  if(!S.productos){const j=await api("productos");S.productos=j.productos}
  S.carrito=d.lineas.map(l=>({id:l.pid,cant:l.cant,bonif:!!l.bonif,libre:!!l.bonif,kit:null,nombre:l.nombre,_pu:l.precio,desc:l.bonif?0:(l.desc||0),precio:null}));
  S.editar={num:p.num};S.contado=!!p.contado;S.nota="";S.motivo="";S.clave=Date.now().toString(36)+Math.random().toString(36).slice(2,10);S.precios={};
  await traerPrecios(S.carrito.map(l=>l.id));
  S.carrito.forEach(l=>{const pr=S.precios[l.id];if(!l.bonif&&pr&&pr.precio!=null&&Math.abs(l._pu-pr.precio)>=0.01)l.precio=l._pu;delete l._pu});
  if(hayAjustes())S.motivo="Mismo motivo de la cotización original";
  S.vista="pedido";render();window.scrollTo(0,0);toast("Corrija y toque «Guardar corrección»",4000)})}
function verPedido(num,desde){hacer(async()=>{S.det=await api("pedido",{num});S.volver=desde||(S.vista==="historial"?"historial":"mis");S.vista="detalle";render();window.scrollTo(0,0)})}
// Pedidos anteriores de un cliente de la cartera (último año, de cualquier vendedor) — 9 dic 2026
function verHistorial(id){const c=S.sel?.cliente;hacer(async()=>{const j=await api("pedidos",{cliente:id});S.hist={id,nombre:c?.nombre||"",pedidos:j.pedidos};S.vista="historial";render();window.scrollTo(0,0)})}
const CLS_PED={"Cotización enviada":"p-cot","Confirmado":"p-conf","Alistando":"p-ven","Alistado":"p-alis","Facturado":"p-ok","Esperando producto":"p-mal","Cancelado":"p-can"};
function filaPed(p,conVend){return `<div class="tr" role="button" tabindex="0" style="cursor:pointer${conVend?";grid-template-columns:110px minmax(0,1fr) 110px 130px 160px":""}" onclick="verPedido('${esc(p.num)}')"><b>${esc(p.num)}</b><span>${conVend?esc(p.vendedor||""):esc(p.cliente)}</span><span style="color:var(--gris)">${fecha(p.fecha)}</span><b class="num">${col(p.total)}</b><span><span class="pill ${CLS_PED[p.estado]||""}">${esc(p.estado)}</span></span></div>`}
function vistaHistorial(){const h=S.hist;
  return `<a href="#" onclick="S.vista='clientes';render();return false" style="font-weight:700;text-decoration:none;color:var(--rojo)">‹ Volver a clientes</a>
   <h1 style="margin:4px 0 4px;font-size:24px">Pedidos de ${esc(h.nombre)}</h1><p style="margin:0 0 12px;color:var(--gris)">Último año, de cualquier vendedor. Toque un pedido para ver qué llevaba.</p>
   <div class="tabla"><div class="tr th" style="grid-template-columns:110px minmax(0,1fr) 110px 130px 160px"><span>Pedido</span><span>Vendedor</span><span>Fecha</span><span class="num">Total</span><span>Estado</span></div>
   ${h.pedidos.length?h.pedidos.map(p=>filaPed(p,true)).join(""):`<div class="vacio">Este cliente no tiene pedidos en el último año.</div>`}</div>`}
// Comparte el PDF como archivo (WhatsApp, correo…) con el menú de compartir de la tablet
function nombreArchivo(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9 ._-]/g,"").replace(/\s+/g," ").trim().slice(0,90)}
async function compartirPdf(url,archivo,texto){
  await hacer(async()=>{
    const r=await fetch(url);const tipo=r.headers.get("content-type")||"";
    if(!r.ok||!tipo.includes("pdf"))throw new Error("No se pudo generar el PDF en este momento. Intente de nuevo en un minuto.");
    const f=new File([await r.blob()],nombreArchivo(archivo)+".pdf",{type:"application/pdf"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:f.name,text:texto})}catch(e){if(e.name!=="AbortError")throw e}}
    else{const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();toast("PDF descargado: "+f.name+". Adjúntelo en WhatsApp o correo.",5000)}
  });
}
// Abre WhatsApp directo (sin el menú «Abrir con»); si no abrió en 1,5 s, usa wa.me
function abrirWa(txt){S.saliendo=true;setTimeout(()=>S.saliendo=false,3000);let fue=false;const v=()=>{if(document.hidden)fue=true};document.addEventListener("visibilitychange",v);
  location.href="whatsapp://send?text="+encodeURIComponent(txt);
  setTimeout(()=>{document.removeEventListener("visibilitychange",v);if(!fue&&!document.hidden)window.open("https://wa.me/?text="+encodeURIComponent(txt),"_blank","noopener")},1500)}
function botonPdf(link,archivo,texto,etiqueta,clase){return `<button class="btn ${clase||"b-rojo"}" onclick="compartirPdf('${esc(link)}','${esc(nombreArchivo(archivo))}','${esc(texto.replace(/'/g,""))}')">${etiqueta||"Enviar PDF"}</button>`}
// Botón para mandarle el PDF a la encargada de facturación (la oficina confirma con eso)
// Igual que el estado de cuenta: abre WhatsApp con el mensaje y el enlace al PDF (más fácil para los agentes, 8 dic 2026)
function botonWa(texto,etiqueta,clase){return `<button class="btn ${clase||"b-rojo"}" onclick="abrirWa(this.dataset.t)" data-t="${esc(texto)}">${etiqueta}</button>`}
function botonFact(link,num,cliente,total,corr){return botonWa(`${corr?"CORREGIDA - ":""}Favor confirmar ${num} - ${cliente} por ${col(total)}. ${S.agente}\nPDF: ${link}`,"📤 Mandar a facturación","b-negro")}
function botonCli(link,doc,total){return botonWa(`Buenas, le compartimos su ${doc} de Químicas ARJI por ${col(total)}. Puede verla en PDF aquí:\n${link}\nCualquier consulta, con gusto le ayudamos.`,"Enviar al cliente por WhatsApp")}
function botonArchivo(link,archivo,texto){return botonPdf(link,archivo,texto,"Compartir archivo PDF","b-blanco")}
function botonesEnviar(link,tel,correo,texto,asunto,verTxt){const txt=texto+"\n"+link;
  return `<a class="btn b-blanco" style="display:flex;align-items:center;text-decoration:none" href="${esc(link)}" target="_blank" rel="noopener">${verTxt}</a>
  ${correo?`<a class="btn b-blanco" style="display:flex;align-items:center;text-decoration:none" href="mailto:${esc(correo)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(txt)}">Enviar por correo</a>`:""}
  <button class="btn b-rojo" onclick="abrirWa(this.dataset.t)" data-t="${esc(txt)}">Enviar por WhatsApp</button>`}
function telWa(t){const d=String(t||"").replace(/\D/g,"");return d?(d.length===8?"506"+d:d):""}
function vistaDetalle(){
  const d=S.det,p=d.pedido,wa=telWa(p.tel);
  const est={draft:"Cotización",sent:"Cotización enviada",sale:"Pedido confirmado",done:"Pedido cerrado",cancel:"Cancelado"}[p.estado]||p.estado;
  const facs=d.facturas.map(f=>{const txt=`Buenas, le compartimos su ${f.nota?"nota de crédito":"factura"} N.º ${f.num} de Químicas ARJI por ${col(f.total)}. Cualquier consulta, con gusto le ayudamos.\n${f.link}`;
    return `<div class="card" style="padding:14px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div style="flex:1;min-width:220px"><span class="lbl">${f.nota?"Nota de crédito":"Factura"}</span><div style="font-weight:800">${esc(f.num)}</div>
      <small style="color:var(--gris)">${fecha(f.fecha)} · ${col(f.total)} · ${f.pagada?'<b style="color:var(--verde)">Pagada</b>':"Saldo "+col(f.saldo)}</small></div>
      <a class="btn b-blanco" style="display:flex;align-items:center;text-decoration:none" href="${esc(f.link)}" target="_blank" rel="noopener">Ver factura (PDF)</a>
      ${botonCli(f.link,(f.nota?"nota de crédito ":"factura ")+f.num,f.total)}${botonArchivo(f.link,(f.nota?"Nota de credito ":"Factura ")+f.num+" - "+p.cliente,(f.nota?"Nota de crédito ":"Factura ")+f.num+" de Químicas ARJI")}</div>`}).join("");
  return `<a href="#" onclick="S.vista='${S.volver==="historial"?"historial":"mis"}';render();return false" style="font-weight:700;text-decoration:none;color:var(--rojo)">‹ ${S.volver==="historial"?"Volver a los pedidos de "+esc(S.hist?.nombre||"el cliente"):"Volver a mis pedidos"}</a>
   <div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:4px 0 14px"><h1 style="margin:0;font-size:24px">${esc(p.num)} · ${esc(p.cliente)}</h1><span class="pill p-conf">${esc(est)}</span><span style="color:var(--gris)">${fecha(p.fecha)}</span></div>
   ${p.cotLink&&!d.facturas.length?`<div class="card" style="padding:14px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><div style="flex:1;min-width:220px"><span class="lbl">${p.estado==="draft"||p.estado==="sent"?"Cotización":"Pedido"}</span><div style="font-weight:800">${esc(p.num)} · ${col(p.total)}</div><small style="color:var(--gris)">El cliente la ve con el diseño LEON ROJO y la puede guardar como PDF</small></div>
     <a class="btn b-blanco" style="display:flex;align-items:center;text-decoration:none" href="${esc(p.cotLink)}" target="_blank" rel="noopener">Ver PDF</a>
     ${p.editable?`<button class="btn b-blanco" style="border:2px solid #7a5a00;color:#7a5a00" onclick="corregir()">✏ Corregir</button>`:""}
     ${p.estado==="draft"||p.estado==="sent"?botonFact(p.cotLink,p.num,p.cliente,p.total):""}
     ${botonCli(p.cotLink,(p.estado==="draft"||p.estado==="sent"?"cotización ":"pedido ")+p.num,p.total)}${botonArchivo(p.cotLink,(p.estado==="draft"||p.estado==="sent"?"Cotizacion ":"Pedido ")+p.num+" - "+p.cliente,(p.estado==="draft"||p.estado==="sent"?"Cotización ":"Pedido ")+p.num+" de Químicas ARJI")}</div>`:""}
   ${facs?`<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px">${facs}</div>`:`<div class="card" style="padding:12px 16px;margin-bottom:14px;color:var(--gris)">Todavía no tiene factura. Cuando la oficina facture este pedido, aquí aparece para verla y enviarla al cliente.</div>`}
   <div class="tabla"><div class="tr th" style="grid-template-columns:minmax(0,1fr) 110px 110px 140px 150px"><span>Producto</span><span class="num">Pedido</span><span class="num">Entregado</span><span class="num">Precio</span><span class="num">Total con IVA</span></div>
   ${d.lineas.map(l=>`<div class="tr" style="grid-template-columns:minmax(0,1fr) 110px 110px 140px 150px"><span><b>${esc(l.nombre)}</b> ${l.bonif?'<span class="bon">Bonificación</span>':""}</span><span class="num">${l.cant}</span><span class="num" style="color:${l.entregado<l.cant&&p.estado==="sale"?"var(--naranja)":"inherit"}">${l.entregado}</span><span class="num">${l.bonif?"₡ 0":col(l.precio)}</span><b class="num">${col(l.total)}</b></div>`).join("")}
   <div class="tr" style="grid-template-columns:minmax(0,1fr) 150px"><span class="num" style="color:var(--gris)">Subtotal ${col(p.sub)} · IVA ${col(p.iva)}</span><b class="num" style="font-size:20px">${col(p.total)}</b></div></div>`;
}

// ---------- 4. estado de cuenta ----------
function verEstado(id){hacer(async()=>{S.estado=await api("estado",{id});S.vista="estado";render();window.scrollTo(0,0)})}
function vistaEstado(){
  const e=S.estado,t=e.totales,c=e.cliente;
  const tel=String(c.tel||"").replace(/\D/g,""),wa=tel?(tel.length===8?"506"+tel:tel):"";
  const txt=e.mensaje+"\n"+e.link;
  const cls={"Vencida":"p-mal","Por vencer":"p-ven","Al día":"p-ok"};
  return `<div style="display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:14px"><div style="flex:1;min-width:280px"><a href="#" onclick="S.vista='clientes';render();return false" style="font-weight:700;text-decoration:none;color:var(--rojo)">‹ Volver al cliente</a>
     <h1 style="margin:2px 0 0;font-size:24px">Estado de cuenta · ${esc(c.nombre)}</h1><span style="color:var(--gris)">Plazo: ${esc(c.plazo)}</span></div>
     <a class="btn b-blanco" style="display:flex;align-items:center;text-decoration:none" href="${esc(e.link)}" target="_blank" rel="noopener">Ver o descargar PDF</a>
     ${c.correo?`<a class="btn b-blanco" style="display:flex;align-items:center;text-decoration:none" href="mailto:${esc(c.correo)}?subject=${encodeURIComponent("Estado de cuenta Químicas ARJI")}&body=${encodeURIComponent(txt)}">Enviar por correo</a>`:`<button class="btn b-blanco" disabled title="El cliente no tiene correo en Odoo">Sin correo</button>`}
     <button class="btn b-rojo" onclick="abrirWa(this.dataset.t)" data-t="${esc(txt)}">Enviar por WhatsApp</button></div>
   <div class="kpis"><div class="kpi neg"><small>Saldo total</small><b>${col(t.saldo)}</b></div><div class="kpi"><small>Vencido</small><b style="color:var(--rojo2)">${col(t.vencido)}</b></div>
   <div class="kpi"><small>Por vencer</small><b>${col(t.porVencer)}</b></div><div class="kpi"><small>Facturas abiertas</small><b>${e.facturas.length}</b></div></div>
   <div class="tabla" style="margin-top:14px"><div class="tr th" style="grid-template-columns:170px 120px 120px minmax(0,1fr) minmax(0,1fr) 160px"><span>Factura</span><span>Fecha</span><span>Vence</span><span class="num">Monto</span><span class="num">Saldo</span><span>Estado</span></div>
   ${e.facturas.length?e.facturas.map(f=>`<div class="tr" style="grid-template-columns:170px 120px 120px minmax(0,1fr) minmax(0,1fr) 160px"><b style="font-size:13px">${esc(f.num)}</b><span>${fecha(f.fecha)}</span><span>${fecha(f.vence)}</span><span class="num">${col(f.monto)}</span><b class="num">${col(f.saldo)}</b><span><span class="pill ${cls[f.estado]}">${esc(f.estado)}${f.dias>0?" · "+f.dias+" d":""}</span></span></div>`).join(""):`<div class="vacio">No tiene facturas pendientes.</div>`}</div>
   <div class="card" style="padding:12px 16px;margin-top:14px;font-size:15px"><b>Mensaje que se envía:</b> «${esc(e.mensaje)}» con el enlace a su estado de cuenta (se puede guardar como PDF, vale 30 días).</div>`;
}

// ---------- supervisor: descuentos y precios cambiados ----------
function vistaAjustes(){const a=S.ajustes||[];
  if(!a.length)return `<div class="vacio">No hay descuentos ni precios cambiados en los últimos 90 días.</div>`;
  return `<h2 style="margin:6px 0 12px">Descuentos y precios cambiados (últimos 90 días)</h2>`+a.map(r=>`<div class="card" style="padding:12px 16px;margin-bottom:10px">
   <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b style="font-size:17px">${esc(r.pedido)} · ${esc(r.cliente)}</b><span>${esc(r.agente)} · ${fecha(r.fecha)}</span></div>
   ${r.lineas.map(x=>`<div style="font-size:15px;margin-top:4px">${esc(x.producto)} <span style="color:var(--gris)">(cant. ${x.cant})</span>: ${x.bonif?`<b style="color:#1d4ed8">🎁 Bonificación</b> · lista ${col(x.lista)} c/u`:`lista ${col(x.lista)}`}${!x.bonif&&x.precio!=x.lista?` → <b>${col(x.precio)}</b>`:""}${!x.bonif&&x.desc>0?` · <b>−${x.desc} %</b>`:""}</div>`).join("")}
   <div style="margin-top:6px;font-size:15px"><b>Motivo:</b> ${esc(r.motivo)}</div><div style="margin-top:2px;font-size:14px;color:var(--gris)">Total de la cotización ${col(r.total)} con IVA</div></div>`).join("")}

// ---------- pintar ----------
function render(){
  $("top").innerHTML=barra();
  if(!S.pin||!S.agente){$("main").innerHTML=S.pin?`<div class="vacio">No se pudo entrar todavía.<br><br><button class="btn b-rojo" onclick="iniciar()">Intentar de nuevo</button> <button class="btn b-gris" onclick="S.pin='';try{localStorage.removeItem('ventas_pin')}catch(e){};render()">Cambiar PIN</button></div>`:vistaPin();return}
  if(S.sup){$("main").innerHTML=vistaAjustes();return}
  if(S.vista==="pedido"){$("main").innerHTML=vistaPedido();pintarPedido();return}
  $("main").innerHTML=S.vista==="detalle"&&S.det?vistaDetalle():S.vista==="historial"&&S.hist?vistaHistorial():S.vista==="mis"?vistaMis():S.vista==="estado"&&S.estado?vistaEstado():vistaClientes();
}
render();
if(S.pin)iniciar();
