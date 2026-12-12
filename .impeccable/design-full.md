---
name: Me lo pido
description: Listas de deseos para compartir, impresas como una tirada risográfica en tres tintas sobre papel.
world: "risograph-web-system"
colors:
  paper: "#f6f0e4"
  fluoro-pink: "#ff3ea5"
  federal-blue: "#1e4fff"
  sunflower: "#ffd22a"
  ink: "#18235c"
  pink-ink: "#c8106f"
  pink-text: "#e0157f"
  photo-well: "#ffffff"
typography:
  display-plate:
    fontFamily: "Archivo, Archivo Narrow, sans-serif"
    fontSize: "clamp(4.75rem, 24vw, 9rem)"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 62"
  display-hero:
    fontFamily: "Archivo, Archivo Narrow, sans-serif"
    fontSize: "clamp(3.4rem, 10.5vw, 7.2rem)"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 62"
  headline:
    fontFamily: "Archivo, Archivo Narrow, sans-serif"
    fontSize: "clamp(2.4rem, 6vw, 4rem)"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 62"
  title:
    fontFamily: "Archivo, Archivo Narrow, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 900
    lineHeight: 0.95
    fontVariation: "'wdth' 70"
  price:
    fontFamily: "Archivo, Archivo Narrow, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 900
    lineHeight: 1
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 70"
  button:
    fontFamily: "Archivo, Archivo Narrow, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 800
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 75"
  label:
    fontFamily: "Archivo, Archivo Narrow, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 800
    letterSpacing: "0.08em"
    fontVariation: "'wdth' 75"
  lead:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 1.6vw, 1.25rem)"
    fontWeight: 500
    lineHeight: 1.5
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
    fontFeature: "'tnum'"
  item-title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.02rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  none: "0px"
  full: "50%"
spacing:
  gutter: "clamp(16px, 3vw, 28px)"
  page-max: "1180px"
  stroke: "2.5px"
  plate-offset: "4px"
  section-y: "clamp(48px, 7vw, 88px)"
  sheet-gap: "clamp(26px, 3vw, 36px)"
components:
  button-primary:
    backgroundColor: "{colors.federal-blue}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "46px"
  button-pink:
    backgroundColor: "{colors.fluoro-pink}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "46px"
  button-line:
    backgroundColor: "transparent"
    textColor: "{colors.federal-blue}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "38px"
  button-small:
    backgroundColor: "{colors.federal-blue}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "38px"
  input:
    backgroundColor: "{colors.photo-well}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "10px 14px"
    height: "46px"
  tally-stamp:
    backgroundColor: "{colors.fluoro-pink}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    size: "38px"
  plate:
    backgroundColor: "{colors.sunflower}"
    textColor: "{colors.ink}"
    typography: "{typography.display-plate}"
  toast:
    backgroundColor: "{colors.federal-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "12px 18px"
---

# Design System: Me lo pido

## Overview

**Creative North Star: "La tirada risográfica"**

Cada lista es una tirada: una lámina por deseo, impresa en tres tintas planas (fluoro pink, federal blue y sunflower) sobre papel con grano. Las tintas se multiplican donde se cruzan (rosa sobre azul da violeta, amarillo sobre azul da verde oscuro) y la segunda plancha sale siempre algo desregistrada. Nada se eleva con sombras: las cosas se enmarcan con un trazo de tinta y se duplican con una plancha desplazada.

El sistema es un taller de imprenta, no una app de tarjetas. La cabecera de una lista es un campo de color entero con el nombre en condensada gigante a dos tintas; la portada se lee como un cartel. La tinta deja ver el papel: los titulares, precios, sellos, formas y botones llevan una máscara de huecos que imita la carga irregular del tambor. Todo es rectángulo o círculo recortado; no hay esquinas redondeadas salvo en el sol, el punto de la marca y el avatar.

Se rechaza explícitamente la lista de tarjetas blancas con botón azul redondeado, la estética navideña de temporada (nieve, rojo y verde, píldoras rojas con emoji) y cualquier botón con sombra difusa de color.

**Key Characteristics:**
- Papel crema con grano multiplicado sobre toda la página.
- Tres tintas planas en multiply, desregistradas unos píxeles.
- Archivo variable: anchura 62–75 % en mayúsculas para mostrar, 100 % para leer.
- Marcos de tinta de 2,5 px en lugar de sombras y bordes grises.
- Formas recortadas (sol, cuña, pico) como único lenguaje ilustrativo.

## Colors

Tres tintas de risografía puras más un azul cargado para texto largo, todas sobre papel; ningún gris.

### Primary
- **Federal blue** (#1e4fff): la tinta principal. Cara de los botones primarios, palabras de titular en sobreimpresión, marcos de láminas e inputs, nombre de marca, estado elegido del selector de visibilidad, toast.

### Secondary
- **Fluoro pink** (#ff3ea5): la segunda plancha. Plancha desplazada de botones, láminas y portadas; filetes divisorios de 2,5 px (cabecera, colofón, rejilla, bandas); sello de interesados cuando hay alguien; anillo de foco. Nunca como color de texto.
- **Rosa para titulares** (#e0157f): la versión de la tinta rosa que se puede leer. Solo líneas de titular de la portada y precios (texto grande y grueso; 4:1 sobre papel).
- **Rosa tinta** (#c8106f): rosa para texto pequeño: «Wishlist de», «Nota:», errores, avisos, confirmación de borrado (4,9:1 sobre papel).

### Tertiary
- **Sunflower** (#ffd22a): campos de color enteros. Plancha de título de la lista, banda de «Cómo funciona», sol de la portada y de los estados vacíos, selección de texto, `b` del estado elegido en el selector.

### Neutral
- **Papel** (#f6f0e4): el suelo de toda la web y la etiqueta de los botones azules. Es el papel de la tirada, no un crema decorativo.
- **Tinta azul cargada** (#18235c): todo el texto corrido y las etiquetas sobre caras rosas o amarillas.
- **Pozo de foto** (#ffffff): fondo de las ventanas de producto e inputs, para que las fotos de tienda (casi siempre sobre blanco) se fundan con `multiply`.

### Named Rules
**The Three Inks Rule.** Solo existen papel, rosa, azul, amarillo y sus mezclas por multiply. Un color nuevo tiene que poder imprimirse con esas tres tintas; el violeta y el verde aparecen solos donde se solapan, nunca como hex propio.

**The Pink Is Not Text Rule.** La tinta #ff3ea5 nunca se usa como texto: los titulares y precios usan #e0157f y el texto pequeño #c8106f. Sobre una cara rosa la etiqueta es #18235c, nunca papel.

**The Paper Floor Rule.** El fondo es siempre papel con grano (`body::after`, multiply, opacidad 0,5); el aviso de paleta crema del detector se acepta porque el papel es el material del mundo.

## Typography

**Display Font:** Archivo variable autoalojado (fallback Archivo Narrow, sans-serif), eje de anchura 62 % en titulares, 70 % en títulos y precios, 75 % en botones y etiquetas; siempre en mayúsculas, peso 800–900.
**Body Font:** la misma Archivo a anchura normal (fallback system-ui), peso 500 para leer y 600–700 para datos; cifras tabulares en toda la página.

Una sola familia hace de condensada de cartel y de grotesca de lectura: el eje de anchura separa los dos papeles.

### Hierarchy
- **Display plate** (900, clamp(4.75rem, 24vw, 9rem), interlínea 0,86, anchura 62 %): el nombre de la lista en la plancha. Baja a clamp(3.4rem, 16vw, 7rem) con más de 8 caracteres (`.long`) y a clamp(2.6rem, 11vw, 5rem) con más de 14 (`.xlong`).
- **Display hero** (900, clamp(3.4rem, 10.5vw, 7.2rem), 0,86, 62 %): las cuatro líneas de la portada, alternando sobreimpresión azul y rosa para titulares.
- **Headline** (900, clamp(2.4rem, 6vw, 4rem), 0,86, 62 %): títulos de sección; los estados vacíos usan clamp(2rem, 5vw, 3.2rem) y el diálogo de acceso 3.2rem. Los pasos de la banda usan clamp(1.9rem, 3.6vw, 2.8rem) a 0,9.
- **Title** (900, 1.5–1.6rem, 0,95–1, anchura 70 %): nombre del tablero en la portada, títulos de las herramientas del dueño.
- **Price** (900, 1.7rem, 1, anchura 70 %; 1.35rem en móvil): siempre «número + espacio + €».
- **Button** (800, 1.05rem, tracking 0.04em, anchura 75 %, mayúsculas): etiqueta de botón; 0.95rem en `.small`.
- **Label** (800, 0.8rem, tracking 0.08em, anchura 75 %, mayúsculas): nombre de tienda en la lámina y etiqueta «Ejemplo».
- **Lead** (500, clamp(1.05rem, 1.6vw, 1.25rem), medida 34ch): entradilla de la portada.
- **Body** (500, 1rem, 1,5): texto corrido, medidas de 30–44ch.
- **Item title** (700, 1.02rem, 1,3, máximo tres líneas): nombre del producto en la lámina.

### Named Rules
**The Two-Ink Headline Rule.** Los titulares de mostrar se imprimen en azul con una copia rosa por detrás en multiply, desplazada (0.045em, 0.03em); al cargar entra desde (0.16em, 0.1em). La copia se pinta desde `data-ink`, nunca duplicando el texto en el DOM.

**The Title Is Wishlist de Rule.** El título de un tablero es «Wishlist de {nombre}»: «Wishlist de» va en la misma `h1`, a 0.42em y en rosa tinta, sobre el nombre en sobreimpresión. Es la mitad del título, no un antetítulo que se pueda reutilizar sobre otros encabezados.

## Layout

Página centrada de min(1180px, 100 % − 2 × gutter), con gutter clamp(16px, 3vw, 28px). Las bandas de color (plancha de lista, banda amarilla) van a sangre; su contenido vuelve al ancho de página. Las secciones respiran con clamp(48px, 7vw, 88px) arriba y algo más abajo.

- **Portada:** rejilla 1.25fr / .9fr (titular + ejemplo de lámina girada −3°), luego banda amarilla de tres pasos separados por filetes rosas, luego tableros públicos en `auto-fill, minmax(240px, 1fr)`.
- **Tablero:** plancha de título a sangre; herramientas del dueño en 1.1fr / 1fr; láminas en `auto-fill, minmax(250px, 1fr)` con huecos clamp(26px, 3vw, 36px) × clamp(18px, 2.4vw, 28px).
- **Cortes:** 860px (portada y herramientas a una columna), 640px (láminas a dos columnas con hueco 26px × 14px, pasos apilados, acciones de lámina en columna), 360px (una lámina por fila).
- Los separadores son filetes rosas de 2,5 px (cabecera, colofón, arriba de la rejilla, bajo las herramientas); el borrador de un deseo usa filete azul discontinuo.

## Elevation & Depth

No hay sombras de elevación. La profundidad es de imprenta: planchas superpuestas en multiply, marcos de tinta como `inset` y una segunda plancha rosa desplazada.

**Shadow Vocabulary:**
- **Marco de tinta** (`box-shadow: inset 0 0 0 2.5px #1e4fff`): láminas, portadas de tablero, inputs, sello vacío, estado vacío.
- **Plancha desplazada** (pseudo-elemento rosa en multiply, `translate(4px, 4px)`; 6–8px al pasar, 1px al pulsar): botones, ventana de foto de la lámina, portada de tablero.
- **Plancha plana** (`4px 4px 0 0 #ff3ea5` en el foco del input, `5px 5px 0 0` en el toast, `8px 8px 0 0` en el diálogo): la misma segunda plancha donde no hay pseudo-elemento libre.

### Named Rules
**The Misregistration Rule.** Toda plancha desplazada es rosa sobre azul (o azul bajo una cara rosa), sólida, sin desenfoque, entre 4 y 8px hacia abajo a la derecha. Una sombra gris, difusa o de otro color no es una plancha y no entra.

**The Paper Shows Through Rule.** Titulares, sellos de interesados, precios, la marca, las formas, el regalo de ejemplo y las planchas de los botones llevan la máscara `--holes` (160px) para que el papel asome en la tinta; los campos de color grandes (plancha y banda) llevan motas de papel (`.inked::after`, screen, 0,32).

## Shapes

Esquinas a 0 en todo: botones, inputs, láminas, diálogo, toast, selector. Los únicos círculos son el sol, el punto de la marca y el avatar. El vocabulario ilustrativo son tres formas recortadas en multiply: **sol** (círculo amarillo, o rosa en la plancha), **cuña** (cuadrilátero rosa torcido) y **pico** (sierra azul de montañas). La marca es un punto rosa y un triángulo azul solapados. Los iconos son trazos únicos de 2,4px con remate cuadrado, dibujados a mano en SVG.

## Components

### Botones
Rectángulo de tinta con una segunda plancha detrás. Cara azul y etiqueta papel por defecto; `.pink` cara rosa, plancha azul, etiqueta tinta (acción principal de la portada y de guardar); `.line` solo marcos (azul y rosa) con etiqueta azul, para el estado «Te apuntaste» y «Entrar». Alto 46px (38px en `.small`), padding 0 20px (0 14px), etiqueta en mayúsculas condensadas. Al pasar la plancha se separa a 6px; al pulsar se pega a 1px; deshabilitado baja a 0,65 de opacidad con cursor de progreso. Iconos a 18px a la izquierda o derecha de la etiqueta.

### Botón de texto
Texto 700 a 0.9rem con subrayado rosa de 2px: acciones secundarias («Ver tableros públicos», «Quitar», «Cancelar», «No»). Al pasar se vuelve azul.

### Lámina (signature)
Ventana de foto cuadrada blanca con marco azul y plancha rosa desplazada; la foto se funde en multiply con 18px de aire (10px en móvil). Debajo: tienda en etiqueta azul y precio en rosa para titulares en la misma línea, nombre del producto en tres líneas como máximo, nota opcional con «Nota:» en rosa tinta, sello de interesados y acciones. Sin foto, un sol amarillo y un pico azul. Al pasar o al enfocar dentro, la plancha se separa a 8×6px.

### Sello de interesados
Cuadro de 38px con el número en condensada 1.35rem: vacío lleva marco azul y número azul; con gente apuntada se vuelve cara rosa con número en tinta. Al cambiar entra como un sello (escala 1.6 y −8° a su sitio en 0,55s). Solo cuenta; nunca nombres.

### Plancha de lista
Campo amarillo a sangre con motas de papel, un sol rosa que sale por arriba a la derecha y un pico azul abajo; el título «Wishlist de {nombre}» y una línea de recuento + botón «Compartir».

### Selector de visibilidad
Tres planchas en fila dentro de un marco azul, separadas por filetes azules; nombre en condensada azul y explicación en 0.8rem. La elegida se invierte: cara azul, texto papel, nombre amarillo. Foco con contorno rosa interior.

### Inputs
Pozo blanco con marco azul de 2,5px, 46px de alto, texto 500 en tinta, placeholder #5b6596. Al enfocar suma la plancha rosa plana de 4px. Etiquetas encima en 700 a 0.85rem.

### Confirmación en línea
Quitar un deseo no abre un diálogo del navegador: la fila se sustituye por «¿Quitar este deseo?» en rosa tinta, un botón pequeño rosa «Sí, quitar» y un botón de texto «No» que devuelve el foco.

### Diálogo de acceso y toast
Diálogo de papel de 440px con marco azul y plancha rosa de 8px, fondo de tinta azul al 55 %; botón de Google en su tema `outline`, rectangular. Toast azul con texto papel y plancha rosa de 5px, sube desde abajo en 0,5s.

## Motion

**La tirada.** El movimiento cuenta cómo se imprime una hoja; vive en `public/motion.js` y en el bloque «movimiento» de `styles.css`.

- **Entre páginas, el rodillo:** una banda amarilla con bordes rosas (multiply) tapa la página en 400 ms, se pinta la nueva debajo (esperando a los datos, con «Imprimiendo…» si tarda) y se descubre en 640 ms con `cubic-bezier(.16,1,.3,1)`.
- **Revelado por tipo (`data-reveal`):**
  - `feed` (bloques de color): barrido de izquierda a derecha con `clip-path`.
  - `ink` (titulares): el azul se imprime de un barrido y el rosa llega desregistrado y encaja.
  - `shape` (formas): crecen.
  - `sheet` (láminas): salen de la máquina, su imagen se enfoca y después encaja la plancha rosa.
  - `list` (listas): suben en cascada.
  - `rise` (texto): pasa de borroso a nítido.
  - Escalonado de 65 ms, con un máximo de 520 ms.
- **Re-pintados tras una acción:** no se vuelve a animar la página, solo lo nuevo (una lámina recién añadida o «Te ha tocado»).
- **Seguridad:** sin JS todo está visible; el estado oculto solo existe con `html.motion`. Los estados ocultos dejan una franja mínima visible para que el detector de visibilidad del navegador los detecte.
- **Movimiento reducido:** nada se desplaza; el cambio de página es un fundido breve.

## Do's and Don'ts

### Do:
- **Do** imprimir cada titular de mostrar en federal blue (#1e4fff) con la copia rosa desregistrada por detrás.
- **Do** usar #e0157f solo para titulares y precios y #c8106f para cualquier rosa pequeño.
- **Do** enmarcar con `inset 0 0 0 2.5px` en azul y separar con filetes rosas de 2,5px.
- **Do** poner etiqueta #18235c sobre cualquier cara rosa o amarilla.
- **Do** escalar el nombre de la plancha por longitud (`.long` > 8 caracteres, `.xlong` > 14) para que quepa a lo grande en móvil.
- **Do** escribir los precios como «39,99 €», con espacio antes del euro.
- **Do** aplicar la máscara `--holes` a toda tinta nueva de mostrar (titulares, sellos, formas, planchas de botón).
- **Do** confirmar acciones destructivas en línea, dentro de la propia lámina.

### Don't:
- **Don't** redondear esquinas de botones, láminas, inputs ni diálogos; el radio es 0.
- **Don't** usar sombras difusas, grises o de color fuera de la plancha rosa sólida de 4–8px.
- **Don't** usar #ff3ea5 como color de texto ni papel como etiqueta sobre rosa.
- **Don't** introducir colores que no salgan de las tres tintas y sus mezclas por multiply.
- **Don't** usar emoji como iconos, ni nieve, rojo y verde navideños, ni píldoras rojas con emoji.
- **Don't** poner antetítulos sueltos sobre los encabezados: «Wishlist de» es parte del título del tablero y no se reutiliza.
- **Don't** mostrar quién se ha apuntado; el sello solo enseña el número.
- **Don't** usar `confirm()` ni `alert()` del navegador.
