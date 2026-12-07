#!/bin/sh
# Lo ejecuta el Cron Job de cPanel cada hora: trae los artículos nuevos y los publica.
cd "$HOME/blog-leon-rojo" || exit 1
git pull -q origin main || exit 1
mkdir -p "$HOME/public_html/blog" "$HOME/public_html/redes"
cp -rf blog/. "$HOME/public_html/blog/"
cp -rf redes/. "$HOME/public_html/redes/"
[ -d productos ] && mkdir -p "$HOME/public_html/productos" && cp -rf productos/. "$HOME/public_html/productos/"
# Avisar a Bing (IndexNow) cuando cambia el sitemap
CHG=0; cmp -s sitemap.xml "$HOME/public_html/sitemap.xml" || CHG=1
cp -f sitemap.xml "$HOME/public_html/sitemap.xml"
cp -f site/indexnow/*.txt "$HOME/public_html/" 2>/dev/null
if [ "$CHG" = 1 ]; then
  K=$(basename site/indexnow/*.txt .txt)
  L=$(grep -o '<loc>[^<]*</loc>' sitemap.xml | sed 's#<loc>\(.*\)</loc>#"\1"#' | paste -sd, -)
  curl -s -m 20 -H "Content-Type: application/json; charset=utf-8" -d "{\"host\":\"quimicasarji.com\",\"key\":\"$K\",\"keyLocation\":\"https://quimicasarji.com/$K.txt\",\"urlList\":[$L]}" https://api.indexnow.org/indexnow >/dev/null 2>&1
fi
[ -f site/index.html ] && cp -f site/index.html "$HOME/public_html/index.html"
[ -d site/fichas-tecnicas ] && mkdir -p "$HOME/public_html/fichas-tecnicas" && cp -rf site/fichas-tecnicas/. "$HOME/public_html/fichas-tecnicas/"
[ -d site/audio ] && mkdir -p "$HOME/public_html/audio" && cp -rf site/audio/. "$HOME/public_html/audio/"
if [ -f site/.htaccess ]; then
  H="$HOME/public_html/.htaccess"
  # conserva el bloque que agrega cPanel (PHP) si existe
  { cat site/.htaccess; [ -f "$H" ] && sed -n '/BEGIN cPanel-generated/,/END cPanel-generated/p' "$H"; } > "$H.new" && mv -f "$H.new" "$H"
fi
# favicon en la raíz (Google y navegadores lo piden en /favicon.ico)
cp -f redes/icons/favicon.ico "$HOME/public_html/favicon.ico" 2>/dev/null
[ -f site/robots.txt ] && cp -f site/robots.txt "$HOME/public_html/robots.txt"
[ -f site/data.js ] && cp -f site/data.js "$HOME/public_html/data.js"
# Catálogo LEON ROJO para las tablets de los agentes (catalogo.quimicasarji.com)
for D in "$HOME/catalogo.quimicasarji.com" "$HOME/public_html/catalogo.quimicasarji.com"; do
  [ -d "$D" ] && [ -f catalogo-app/index.html ] && cp -rf catalogo-app/. "$D/"
done
# App de alisto de pedidos para las tablets de la mesa de alistado (pedidos.quimicasarji.com)
# config.php (clave de Odoo y PIN) NUNCA está en el repositorio y NUNCA se toca aquí.
for D in "$HOME/pedidos.quimicasarji.com" "$HOME/public_html/pedidos.quimicasarji.com"; do
  if [ -d "$D" ] && [ -f "$D/config.php" ] && [ -f pedidos-app/index.html ]; then
    for F in index.html app.js api.php logo.webp .htaccess; do
      [ -f "pedidos-app/$F" ] && cp -f "pedidos-app/$F" "$D/$F"
    done
    [ -d pedidos-app/img ] && mkdir -p "$D/img" && cp -rf pedidos-app/img/. "$D/img/"
  fi
done
# App de ventas para las tablets de los agentes (ventas.quimicasarji.com)
# config.php (clave de Odoo, PIN de cada agente y secreto) NUNCA está en el repositorio y NUNCA se toca aquí.
for D in "$HOME/ventas.quimicasarji.com" "$HOME/public_html/ventas.quimicasarji.com"; do
  if [ -d "$D" ] && [ -f "$D/config.php" ] && [ -f ventas-app/index.html ]; then
    for F in index.html app.js fotos.js api.php lib.php datos.php ec.php foto.php fac.php cot.php logo.webp .htaccess; do
      [ -f "ventas-app/$F" ] && cp -f "ventas-app/$F" "$D/$F"
    done
    [ -d pedidos-app/img ] && mkdir -p "$D/img" && cp -rf pedidos-app/img/. "$D/img/"
  fi
done
