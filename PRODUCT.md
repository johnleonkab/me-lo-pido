# Product

<!-- impeccable:product-schema 1 -->

## Platform hello

web

![favicon](assets/favicon-mxl297ez.png)

---

## Users

- **Quien pide:** una persona que apunta lo que le haría ilusión recibir pegando enlaces de tiendas, y comparte su lista.
- **Quien regala:** amigos y familia que reciben el enlace (normalmente por mensaje) y lo abren, casi siempre en el móvil, para decidir qué regalar sin repetir con otros.
- **Visitante del tablero público:** gente que llega a una lista publicada abiertamente, como un tablero, sin conocer necesariamente a su dueño.

## Product Purpose

«Me lo pido» convierte enlaces de cualquier tienda (Amazon, Decathlon, El Corte Inglés…) en una lista de deseos compartible, y deja que quienes quieren regalar algo se apunten para que todos vean cuánta gente hay interesada en cada cosa, sin revelar quién. Éxito: la persona que pide recibe lo que quería y nadie compra lo mismo dos veces.

Sirve para cualquier ocasión del año (cumpleaños, bodas, Navidad…). La Navidad de 2026 es su estreno, no su identidad.

## Positioning

Funciona con cualquier tienda pegando un enlace (no depende de un catálogo propio) y el contador de interesados es anónimo: coordina a quienes regalan sin estropear la sorpresa.

## Operating Context

- Las listas se comparten sobre todo por enlace en mensajería (WhatsApp y similares) y se abren en el móvil.
- Algunas personas publican su lista abiertamente, como un tablero que cualquiera puede ver.
- Para apuntarse a regalar hay que entrar con Google; para ver una lista accesible no hace falta cuenta.

## Capabilities and Constraints

- Una lista por persona: «Wishlist de {nombre}», en `/u/{usuario}`.
- Visibilidad configurable por el dueño:
  - **Privada:** solo la ve su dueño.
  - **Con enlace:** la ve quien tenga el enlace; no aparece en la portada.
  - **Pública:** además aparece en la portada.
- Añadir deseos pegando un enlace: se extraen nombre, foto y precio cuando la tienda lo permite; algunas tiendas bloquean la lectura y el usuario completa los datos a mano. Cada deseo admite una nota (talla, color…).
- «Quiero regalarlo»: requiere sesión; cualquiera que pueda ver la lista ve el número de interesados, nunca sus nombres. El dueño no puede apuntarse a lo suyo.
- Login solo con Google.
- Producción en Vercel (funciones + estáticos) con Turso como base de datos; sin framework ni paso de build: HTML, CSS y JS planos en `public/`.
- 

## Brand Commitments

- Nombre: «Me lo pido». Idioma: español de España, tono cercano.
- El título de cada tablero es «Wishlist de {nombre}» (pedido expreso del usuario).
- El usuario rechazó el aspecto anterior: botones «que huelen a IA» (píldoras rojas con emoji y sombra de color).

## Evidence on Hand

- Datos reales: algunas listas de prueba del propio usuario (teclado, cafetera, taza de camping…).
- No hay testimonios, cifras de uso, logos de tiendas con permiso ni fotografía propia. No inventarlos.

## Product Principles

1. Compartir primero: la lista se entiende de un vistazo en el móvil de quien la recibe.
2. La sorpresa es sagrada: nunca se revela quién se ha apuntado.
3. Cualquier tienda vale: el enlace es la unidad, no un catálogo.
4. Privado por defecto: nada se publica sin que su dueño lo decida.

## FAQ

**¿Qué es «Me lo pido»?**
Una forma de convertir enlaces de cualquier tienda en una lista de deseos que se comparte con un enlace. Quien quiere regalar se apunta y todos ven cuánta gente hay interesada en cada cosa.

**¿Con qué tiendas funciona?**
Con cualquiera: basta con pegar el enlace. No depende de un catálogo propio.

**¿Qué pasa si la tienda bloquea la lectura del enlace?**
Algunas tiendas no dejan extraer nombre, foto y precio. En ese caso, quien añade el deseo completa los datos a mano.

**¿Puedo indicar talla, color u otros detalles?**
Sí, cada deseo admite una nota.

**¿Quién puede ver mi lista?**
Tú decides:
- **Privada:** solo tú.
- **Con enlace:** quien tenga el enlace; no aparece en la portada.
- **Pública:** además aparece en la portada.

**¿Necesito cuenta para ver una lista?**
No, para ver una lista accesible no hace falta cuenta.

**¿Cómo me apunto a regalar algo?**
Con «Quiero regalarlo». Hay que entrar con Google, que es el único método de acceso.

**¿Se ve quién se ha apuntado?**
No. Cualquiera que pueda ver la lista ve cuánta gente está interesada, nunca sus nombres. Así se coordina el regalo sin estropear la sorpresa.

**¿Puedo apuntarme a mis propios deseos?**
No, el dueño de la lista no puede apuntarse a lo suyo.

**¿Sirve solo para Navidad?**
No. Sirve para cualquier ocasión (cumpleaños, bodas, Navidad…). La Navidad de 2026 es solo su estreno.
