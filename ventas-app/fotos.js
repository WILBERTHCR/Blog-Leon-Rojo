// Generado por tools/sync_ventas_fotos.py desde pedidos-app/app.js. No editar a mano.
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
