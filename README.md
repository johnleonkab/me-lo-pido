# 🎁 Me lo pido

Cada persona entra con su cuenta de Google, pega enlaces de Amazon, Decathlon, El Corte Inglés (o cualquier tienda) y obtiene un tablero público: **«Wishlist de {nombre}»** en `/u/{usuario}`.

- **Cualquiera** (con o sin sesión) ve los tableros y cuánta gente se ha apuntado a regalar cada cosa.
- **Para apuntarse** («Quiero regalarlo») hay que entrar con Google. No se muestra quién se ha apuntado, solo cuántos.
- El dueño no puede apuntarse a sus propios deseos.

## Configurar Google

1. Google Cloud Console → APIs y servicios → Credenciales → **Crear ID de cliente de OAuth** → tipo **Aplicación web**.
2. En **Orígenes de JavaScript autorizados** añade `http://localhost` y `http://localhost:3000` (y el dominio real cuando se publique).
3. Copia `.env.example` a `.env` y pon el client ID:

```
GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
```

Solo hace falta el **client ID**, no el client secret. El login se hace en el navegador con el SDK de Google (Google Identity Services); el servidor solo verifica la firma del ID token que manda el cliente (`google.js`).

## Arrancar

Necesita Node 22.5 o superior. No hay dependencias que instalar.

```bash
npm start
```

Abre http://localhost:3000. Los datos se guardan en `data/wishlist.db` (SQLite).

## Cuentas de antes (usuario y contraseña)

El login con contraseña se ha quitado. Las cuentas antiguas y sus wishlists se conservan. Para que su dueño las recupere, vincúlalas a su email de Google **antes** de que entre por primera vez:

```bash
npm run link                                   # lista las cuentas
npm run link -- johnleon tu.email@gmail.com    # vincula una
```

Al entrar con Google usando ese email, la persona verá su wishlist de siempre.

## Cómo se leen los enlaces

`preview.js` descarga la página del producto y saca nombre, foto y precio (JSON-LD, etiquetas Open Graph y el HTML de Amazon). Algunas tiendas (Decathlon, El Corte Inglés) bloquean a los robots: en ese caso se propone un nombre a partir del propio enlace y el usuario puede editar nombre, precio y nota antes de guardar.

Solo se descargan direcciones públicas (se bloquean IPs privadas y `localhost`).
