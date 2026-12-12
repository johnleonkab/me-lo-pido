# Me lo pidoadfsad

Cada persona entra con su cuenta de Google, pega enlaces de Amazon, Decathlon, El Corte Inglés (o cualquier tienda) y obtiene su lista: **«Wishlist de {nombre}»** en `/u/{usuario}`. Sirve para cualquier ocasión, todo el año.

- **Visibilidad**, la elige el dueño desde su lista:
  - **Privada** (por defecto en cuentas nuevas): solo la ve su dueño.
  - **Con enlace**: la ve quien tenga el enlace; no sale en la portada. Las listas creadas antes de existir esta opción quedaron así.
  - **Pública**: además sale en «Tableros públicos» de la portada.
- Quien puede ver una lista (con o sin sesión) ve cuánta gente se ha apuntado a regalar cada cosa.
- **Para apuntarse** («Me apunto») hay que entrar con Google. No se muestra quién se ha apuntado, solo cuántos.
- El dueño no puede apuntarse a sus propios deseos.

## Afiliados de Amazon

Los enlaces de amazon.es se muestran como `https://www.amazon.es/dp/{ASIN}?tag=melopido00-21` (sin parámetros de seguimiento ni etiquetas ajenas). En la base de datos se guarda el enlace original y la etiqueta se pone al mostrarlo, así que vale también para los deseos ya guardados. Los enlaces cortos (`amzn.eu/…`) se convierten al enlace completo al guardarlos. Para cambiar la etiqueta, usa la variable `AMAZON_ASSOCIATE_TAG` (vacía = sin etiquetar). El pie de la web lleva el aviso obligatorio de afiliado.

## SEO y estadísticas

- La portada, cada lista (`/u/{usuario}`), `/privacidad`, `/robots.txt`, `/sitemap.xml` y `/llms.txt` se sirven desde el servidor (`lib/pages.js` sobre `lib/template.html`) con título, descripción, canónica, Open Graph, datos estructurados y el contenido en el HTML. Luego `public/app.js` toma el control.
- Solo las listas **públicas** se indexan y salen en el sitemap; las «con enlace» llevan `noindex`; las privadas o inexistentes devuelven 404.
- Los textos de la portada y las preguntas frecuentes viven en `public/content.js` (los usan servidor y cliente).
- Estadísticas propias en la tabla `events`, sin cookies ni IP: visitas a portada y listas, compartidos, clics a tiendas, apuntados, deseos añadidos y altas. Cada dueño ve las de su lista; el panel completo está en `/stats`, solo para los emails de `ADMIN_EMAILS`.
- Para saber de dónde vienen las visitas, añade `?ref=algo` a un enlace (por ejemplo `?ref=instagram`).

## Estructura

| Ruta             | Qué es                                                           |
| ---------------- | ---------------------------------------------------------------- |
| `public/`        | La web (HTML, CSS, JS). Vercel la sirve tal cual.                |
| `api/index.js`   | Función de Vercel: atiende toda la API (`/api/*`).               |
| `lib/app.js`     | Rutas de la API (login, wishlists, deseos, intereses).           |
| `lib/db.js`      | Base de datos: Turso en producción, `data/wishlist.db` en local. |
| `lib/google.js`  | Verificación del ID token de Google.                             |
| `lib/preview.js` | Lee nombre, foto y precio de un enlace de tienda.                |
| `server.js`      | Servidor para desarrollo local.                                  |
| `vercel.json`    | Reescrituras: `/api/*` → función, `/u/*` → `index.html`.         |

## Desarrollo local

Necesita Node 22 o superior.

```bash
npm install
cp .env.example .env   # y rellena GOOGLE_CLIENT_ID
npm start
```

Abre http://localhost:3000. Sin variables de Turso, los datos se guardan en `data/wishlist.db`.

## Desplegar en Vercel (gratis) con Turso

### 1. Base de datos en Turso

1. Crea una cuenta en [turso.tech](https://turso.tech) (plan gratuito).
2. Crea una base de datos (desde la web o con `turso db create me-lo-pido`).
3. Copia su **URL** (`libsql://me-lo-pido-<usuario>.turso.io`) y crea un **token** (`turso db tokens create me-lo-pido`).
4. Las tablas se crean solas en la primera petición.

**Para llevarte las wishlists que ya tienes en local**, pon `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` en tu `.env` y ejecuta una vez:

```bash
npm run db:copy
```

Se niega si Turso ya tiene usuarios, para no mezclar datos. Después de esto, `npm start` en local también usará Turso; quita las dos variables del `.env` si quieres volver a la base de datos local.

### 2. Proyecto en Vercel

1. En [vercel.com](https://vercel.com), entra con GitHub → **Add New… → Project** → importa `me-lo-pido`.
2. Framework Preset: **Other**. No toques Build ni Output (lo marca `vercel.json`).
3. En **Environment Variables** añade:
   - `GOOGLE_CLIENT_ID`
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
4. **Deploy**. Cada `git push` a `main` vuelve a desplegar.

### 3. Google

En Google Cloud Console → Credenciales → tu ID de cliente de OAuth → **Orígenes de JavaScript autorizados**, añade la URL de Vercel (`https://me-lo-pido.vercel.app` o tu dominio). Sin esto, el botón de Google falla en producción.

Solo hace falta el **client ID**, no el client secret: el login se hace en el navegador con el SDK de Google y el servidor solo verifica la firma del ID token.

## Cuentas de antes (usuario y contraseña)

El login con contraseña se quitó. Las cuentas antiguas y sus wishlists se conservan. Para que su dueño las recupere, vincúlalas a su email de Google **antes** de que entre por primera vez:

```bash
npm run link                                   # lista las cuentas
npm run link -- johnleon tu.email@gmail.com    # vincula una
```

Trabaja contra la base de datos del `.env` (Turso si está configurado).

## Cómo se leen los enlaces

`lib/preview.js` descarga la página del producto y saca nombre, foto y precio (JSON-LD, etiquetas Open Graph y el HTML de Amazon). Algunas tiendas (Decathlon, El Corte Inglés) bloquean a los robots: en ese caso se propone un nombre a partir del propio enlace y el usuario puede editar nombre, precio y nota antes de guardar.

Solo se descargan direcciones públicas (se bloquean IPs privadas y `localhost`).
