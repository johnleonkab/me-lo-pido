---
version: 1
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: ["public/app.js","public/styles.css"]
---

# Surface brief: Me lo pido (portada, tablero de lista, ajustes de la propia lista)

- Scope: toda la web (public/index.html + app.js + styles.css). Rediseño: el aspecto anterior (Navidad, nieve, píldoras rojas con emoji) es solo antirreferencia.
- Mode: experience (la lista compartida se ojea como un tablero); la portada tiene una parte persuade (crear tu lista).
- Audience/job: quien recibe el enlace en el móvil ojea los deseos como un tablero, abre la tienda y, si quiere, se apunta. Quien pide añade enlaces y decide la visibilidad (privada / con enlace / pública).
- Constraints: sin build ni framework; fuentes autoalojadas; sin emoji como iconos; nada navideño; nada frío; nada de «pinta de IA».
- Open decisions: ninguna.

## Direction contract

THESIS: Cada lista es una tirada risográfica: una lámina por deseo, impresa en tres tintas planas sobre papel. Rechaza la lista de tarjetas blancas con botón azul y la estética navideña de temporada.

OWN-WORLD: Papel de grano como suelo; tintas fluoro pink, federal blue y sunflower que se multiplican donde se cruzan y salen ligeramente desregistradas. Campos de color enteros (la cabecera de la lista es una plancha de color), tipografía condensada en mayúsculas para títulos y grotesca para texto, marcos de tinta en lugar de sombras, botones rectangulares con una segunda plancha desplazada.

STORY: El visitante ve «Wishlist de {nombre}» impreso a lo grande, recorre las láminas (foto, precio, tienda), ve en cada una cuántos se apuntan sin saber quién, abre la tienda o pulsa «Me apunto». El dueño ve su lista, pega enlaces y elige visibilidad.

FIRST VIEWPORT: En móvil, la plancha de título ocupa el primer tercio con el nombre en condensada gigante en dos tintas; justo debajo empieza la rejilla de láminas, la primera visible a medias para invitar a bajar. La acción principal está en cada lámina.

FORM: Risografía (challenger competitive elegido por el usuario: risograph-web-system), seed:0b5f8b010336b415.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
