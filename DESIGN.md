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

<!-- impeccable:design-map -->

Name: Me lo pido
World: risograph-web-system
Colors: primary: federal-blue #1e4fff; secondary: fluoro-pink #ff3ea5; tertiary: sunflower #ffd22a; neutral: paper #f6f0e4; secondary: pink-ink #c8106f; secondary: pink-text #e0157f (+2 more in the sidecar)
Fonts: Archivo (display-plate, display-hero, headline, title, price, button, label, lead, body, item-title)
Type sizes: display-plate clamp(4.75rem, 24vw, 9rem), display-hero clamp(3.4rem, 10.5vw, 7.2rem), headline clamp(2.4rem, 6vw, 4rem), title 1.6rem, price 1.7rem, button 1.05rem, label 0.8rem (+3 more in the frontmatter)
Spacing: gutter clamp(16px, 3vw, 28px), page-max 1180px, stroke 2.5px, plate-offset 4px, section-y clamp(48px, 7vw, 88px), sheet-gap clamp(26px, 3vw, 36px)
Radius: none 0px, full 50%
North Star: "La tirada risográfica"
Rules:

- The Three Inks Rule. Solo existen papel, rosa, azul, amarillo y sus mezclas por multiply.
- The Pink Is Not Text Rule. La tinta #ff3ea5 nunca se usa como texto: los titulares y precios usan #e0157f y el texto pequeño #c8106f.
- The Paper Floor Rule. El fondo es siempre papel con grano (`body::after`, multiply, opacidad 0,5); el aviso de paleta crema del detector se acepta porque el papel es el material del mundo.
- The Two-Ink Headline Rule. Los titulares de mostrar se imprimen en azul con una copia rosa por detrás en multiply, desplazada (0.045em, 0.03em); al cargar entra desde (0.16em, 0.1em).
- The Title Is Wishlist de Rule. El título de un tablero es «Wishlist de {nombre}»: «Wishlist de» va en la misma `h1`, a 0.42em y en rosa tinta, sobre el nombre en sobreimpresión.
- (+2 more)
Elevation:
- Marco de tinta: inset 0 0 0 2.5px #1e4fff
- Plancha plana: 4px 4px 0 0 #ff3ea5
- (+1 more)
Don't:
- Don't redondear esquinas de botones, láminas, inputs ni diálogos; el radio es 0.
- Don't usar sombras difusas, grises o de color fuera de la plancha rosa sólida de 4–8px.
- Don't usar #ff3ea5 como color de texto ni papel como etiqueta sobre rosa.
- Don't introducir colores que no salgan de las tres tintas y sus mezclas por multiply.
- Don't usar emoji como iconos, ni nieve, rojo y verde navideños, ni píldoras rojas con emoji.
- Don't poner antetítulos sueltos sobre los encabezados: «Wishlist de» es parte del título del tablero y no se reutiliza.
- Don't mostrar quién se ha apuntado; el sello solo enseña el número.
- Don't usar `confirm()` ni `alert()` del navegador.  
Components (14): Botones, Botón de texto, Lámina (signature), Sello de interesados, Plancha de lista, Selector de çvisibilidad, Inputs, Confirmación en línea, Botón primario, Botón rosa, Botón de línea, Input, Lámina, Toast  
Full: .impeccable/design-full.md (read a section when you need its detail)
