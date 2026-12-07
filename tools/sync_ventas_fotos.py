# Copia la lógica de fotos de la app de alisto (pedidos-app/app.js) a la app de ventas (ventas-app/fotos.js).
# Correrlo cada vez que cambien FOTOS, PRES o PRES_EXCL en pedidos-app/app.js.
import re, pathlib
src = pathlib.Path("pedidos-app/app.js").read_text(encoding="utf-8").splitlines()
ini = next(i for i, l in enumerate(src) if l.startswith("const FOTOS="))
fin = next(i for i, l in enumerate(src) if l.startswith("let S="))
txt = "// Generado por tools/sync_ventas_fotos.py desde pedidos-app/app.js. No editar a mano.\n" + "\n".join(src[ini:fin]).rstrip() + "\n"
pathlib.Path("ventas-app/fotos.js").write_text(txt, encoding="utf-8")
print("fotos.js:", fin - ini, "líneas")
