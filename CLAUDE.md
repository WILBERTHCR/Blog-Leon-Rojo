# Blog León Rojo — instrucciones para publicar artículos

Este repositorio publica el blog de https://quimicasarji.com/blog/ (Químicas Arji WGAC S.A., marca León Rojo, Costa Rica).
El servidor (cPanel) hace `git pull` cada hora y copia `blog/`, `redes/`, `productos/`, `site/index.html` y `sitemap.xml` a `public_html`. Todo lo que se sube a `main` queda publicado en máximo una hora.

## Estructura
- `posts.json` — lista de artículos (slug, title, desc, img, date AAAA-MM-DD, cta [img, nombre, texto], kw).
- `posts/<slug>.html` — cuerpo del artículo (HTML simple: `<p class="lead">`, `<h2>`, `<h3>`, `<ul>`, `<ol>`, `<p>`, y avisos `<div class="warn"><b>⚠ Seguridad:</b> …</div>`).
- `tools/build.py` — genera `blog/` y `sitemap.xml`. **Siempre correrlo antes de hacer commit.**
- `productos.md` — productos, imágenes disponibles y presentaciones reales. Usar SOLO estos datos.
- `blog/` y `sitemap.xml` — salida generada (no editar a mano). `blog/latest.json` alimenta la sección "Guías prácticas" de la página principal.
- `site/data.js` — catálogo y reseñas de la página principal (window.GOOGLE = calificación; window.REVIEWS = reseñas reales copiadas de Google, sin inventar).
- `site/index.html` — página principal de quimicasarji.com (el servidor la copia a public_html). Editar solo si se pide un cambio en la web.
- `productos/` — páginas de producto (quimicasarji.com/productos/<slug>/), generadas con `python3 tools/build_products.py` desde `catalogo.json` + `fichas/<id>.json` (fuente: `tools/fichas_src.py`). Fotos limpias en `productos_img/` (`tools/clean_imgs.py`). Correr build_products antes de build.py para que el sitemap las incluya. No editar `productos/` a mano.
- `redes/` — imágenes de las publicaciones de Facebook/Instagram, publicadas en quimicasarji.com/redes/.

## Cómo publicar un artículo nuevo
1. Elegir un tema que la gente busque en Google en Costa Rica y que se resuelva con un producto de `productos.md`. No repetir temas ya publicados en `posts.json`.
2. Escribir `posts/<slug>.html` (600–900 palabras) y agregar su entrada en `posts.json` con la fecha de hoy. El campo `desc` debe tener entre 140 y 160 caracteres (Bing marca las descripciones cortas).
3. `python3 tools/build.py`
4. `git add -A && git commit -m "Artículo: <título>" && git push`

## Reglas de contenido (obligatorias)
- Español de Costa Rica con voseo ("podés", "escribinos"), tono práctico y cercano.
- Productos químicos: incluir siempre un aviso de seguridad. Nunca mezclar ácidos, cloro, vinagre ni desatoradores entre sí. Recomendar guantes, lentes y ventilación.
- **No inventar dosis, tiempos ni concentraciones** que no estén en `productos.md`: remitir siempre a "lo que indica la etiqueta".
- No inventar propiedades, certificaciones, precios ni reseñas. Presentaciones: solo las de `productos.md`. En publicidad se dice "litro" y "galón" (no ml).
- Productos marcados como uso profesional (Formalina, Bicromato) no se promocionan en el blog.
- Contacto: WhatsApp 8994-4763, tel. 2250-2064.

## Catálogo para las tablets (catalogo.quimicasarji.com)
- `catalogo-app/` — app del Catálogo LEON ROJO 2026 que usan los agentes de ventas en sus tablets (funciona sin señal). `deploy.sh` la copia cada hora a la carpeta del subdominio `catalogo.quimicasarji.com`.
- Archivos: `index.html` (productos en `const PRODUCTOS`, subcategorías en `const SUBS`, enlaces a la web en `const WEB` y QR en `const QRS`), `img/` (fotos), `sw.js` (guarda todo en la tablet), `manifest.json` e íconos.
- **Cada vez que cambie algo, subir la versión en `sw.js` (`const VERSION`)**; si no, las tablets siguen mostrando la versión guardada. Si se agrega una foto en `img/`, agregarla también a la lista `BASE` de `sw.js`.
- Sin precios ni costos en el catálogo. No inventar presentaciones ni usos: usar solo lo que el usuario confirmó.

## App de alisto de pedidos (pedidos.quimicasarji.com)
- `pedidos-app/` — app de las 3 tablets de la mesa de alistado, conectada a Odoo. `deploy.sh` copia cada hora `index.html`, `app.js`, `api.php`, `logo.webp`, `.htaccess` y la carpeta `img/` a la carpeta del subdominio, solo si ahí ya existe `config.php`.
- `config.php` (clave del usuario "App alisto" de Odoo y PIN de las tablets) vive SOLO en el servidor. Nunca crearlo, subirlo ni modificarlo desde este repositorio (está en `.gitignore`).
- `api.php` es el puente: únicas acciones inicio, lista, tomar, pedido, soltar, marcar, esperando, validar. Validar usa `picking_ids_not_to_backorder` para que no quede pedido pendiente.
- Cada vez que cambie `app.js`, subir el número en `app.js?v=N` de `index.html` para que las tablets carguen la versión nueva.
- Fotos (orden): 1) foto de la presentación exacta (`const PRES` en `app.js`: prefijo del nombre en Odoo + tamaño normalizado → `img/p/<foto>.jpg`, recortadas de `productos_img/` y revisadas leyendo la etiqueta); 2) foto de Odoo; 3) foto general de la familia (`const FOTOS`, `img/*.webp`) con la marca "Foto general". Nunca asignar una foto de presentación sin leer el tamaño en la etiqueta. Confirmado por el usuario (4 dic 2026): Thiner Corriente NC usa las fotos de "Thinner Industrial NC"; Thiner Fino NC va SIN foto; Llantilux-800 = Llantilux-80; Llantil Transparente = Llantilux 1000; Varsol = Espíritu Mineral; Removedor: la lata más ancha 1/4, la del medio 1/8, la más delgada 1/16.
- Orden de las líneas (pedido del usuario, 7 dic 2026): galón → litro (incluye 920 ml y litro con válvula) → 1/2 litro → resto (1/2 galón, pichinga, estañón, cubeta, fracciones, etc.). Dentro de cada grupo, en el orden del pedido. Lo hace `ordenarLineas()` en `app.js`. Filas compactas para que quepan unos 5 productos en pantalla.
- Bonificaciones: línea de venta con descuento ≥ 99.9 %. La app la muestra debajo de su producto con la etiqueta "🎁 BONIFICACIÓN" y en la nota de faltantes dice "(BONIFICACIÓN)". Si falta producto, el alistador decide qué rebajar (el usuario no quiere aviso automático).

## App de ventas de los agentes (ventas.quimicasarji.com)
- `ventas-app/` — app de las tablets Lenovo de los agentes (Randall, José, Allan), conectada a Odoo. `deploy.sh` copia cada hora `index.html`, `app.js`, `fotos.js`, `api.php`, `lib.php`, `datos.php`, `ec.php`, `logo.webp`, `.htaccess` y las fotos de `pedidos-app/img/`, solo si en la carpeta del subdominio ya existe `config.php`.
- `config.php` (usuario "App ventas" de Odoo, PIN de cada agente → su usuario de Odoo, y `secreto` para firmar enlaces) vive SOLO en el servidor. Nunca crearlo, subirlo ni modificarlo desde este repositorio (está en `.gitignore`).
- Cada agente solo ve su cartera (campo Vendedor del cliente). Lo único que la app escribe en Odoo: cotizaciones en borrador a nombre del agente (precios calculados con `price_get` de la lista del cliente, IVA del producto) y la nota del agente en el historial. La oficina las confirma.
- `datos.php`: metas (sin IVA, facturado), bono de ₡60.000 (al 100 % de la meta o más, decidido 7 dic 2026, y que el vencido >30 días de su cartera no suba frente a la foto del inicio de mes), cupón del sorteo (con IVA, por compra sola, no acumulativo), productos héroe y kits (Piscinas, Vinagre surtido, Auto, Taller; costos de la hoja "Precios 2027 sugeridos"). Kits de Solventes, Limpieza institucional y Pintura: el usuario los descartó (7 dic 2026).
- `ec.php`: estado de cuenta para el cliente por enlace firmado (30 días), se guarda como PDF desde el navegador. `cot.php`: cotización o pedido en PDF de Odoo (reporte `sale.report_saleorder`; desde el 7 dic 2026 su documento es la vista `arji_custom.report_cotizacion_leonrojo_document`, mismo diseño que la Factura LEON ROJO) por enlace firmado (30 días); si Odoo no responde, muestra una página de respaldo. `fac.php`: Factura LEON ROJO en PDF (reporte `account.report_invoice_with_payments`, el mismo que Odoo usa al imprimir y mandar por correo) por enlace firmado (60 días). `foto.php`: foto del producto en Odoo (2.ª opción de foto, después de la de la presentación exacta).
- Catálogo: se esconden los ids de `ocultar` en `datos.php` (pedido del usuario; siguen activos en Odoo) y productos con precio de lista ≤ ₡1 (servicios, notas, productos creados por error como "604" y "875"). Para enviar (8 dic 2026, los agentes lo prefieren así): «📤 Mandar a facturación» y «Enviar al cliente por WhatsApp» abren WhatsApp directo (`whatsapp://`, respaldo wa.me) con el mensaje y el enlace que abre el PDF (cot.php/fac.php sirven el PDF directo). «Compartir archivo PDF» queda como segunda opción (menú de compartir de Android). Precios siempre por unidad: no usar las reglas por cantidad de las listas (pedido del usuario, 7 dic 2026). Bonificación libre (9 dic 2026): desde «₡ %» el agente puede bonificar cualquier producto (línea `bonif`+`libre`, descuento 100 %), con motivo obligatorio; sale en el historial y en «Descuentos y precios». Las de kit siguen limitadas a un regalo por kit completo. Descuento a todas las líneas (14 dic 2026): botón «% Descuento a todas las líneas» (sin tope, no toca bonificaciones); se quita a una línea con «₡ %» → 0. Descuentos y precios (decisión del usuario, 7 dic 2026): el agente puede dar descuento libre por línea (sin tope desde 14 dic 2026; antes 10 %) y cambiar el precio libremente, siempre con motivo obligatorio; queda anotado en el historial de la cotización en Odoo y en `.cache/ajustes.jsonl`. El dueño entra con un PIN de `$C['supervisores']` (en config.php, solo servidor) y solo ve la lista «Descuentos y precios». En un pedido ya facturado solo se muestra la factura, no el presupuesto. Historial (9 dic 2026): en Clientes, «📋 Pedidos anteriores» muestra los pedidos del último año de ese cliente (de cualquier vendedor; `pedidos` con `cliente`) y `pedido` deja ver cualquier pedido de un cliente de la cartera; «Mis pedidos» tiene buscador por cliente o número. Corregir (8 dic 2026; 10 dic: también las que el mismo agente hizo en Odoo, si no tienen secciones ni notas): solo cotizaciones en borrador/enviadas del agente, creadas por «App ventas» o por él mismo; `crear` con `editar` reemplaza las líneas de la MISMA cotización (comandos 2 + 0), revisa el estado justo antes de escribir y anota en el historial qué cambió. Si ya está confirmada no se toca (la corrige facturación). Estado de cuenta (`ec.php`): diseño de la Factura LEON ROJO con las cuentas de `datos.php` → `cuentas` y SINPE. Grupos de filtro por palabras del nombre (`GRUPOS` en app.js), porque en Odoo casi todo está en la categoría "All".
- Fotos: `fotos.js` se genera con `python3 tools/sync_ventas_fotos.py` desde `pedidos-app/app.js`; correrlo si cambian las fotos de alisto.
- Cada vez que cambie `app.js`, subir el número en `app.js?v=N` de `index.html`.
