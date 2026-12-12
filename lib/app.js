// API de «Me lo pido». La usan el servidor local (server.js) y la función de Vercel (api/index.js).
import crypto from 'node:crypto';
import { all, get, run, batch } from './db.js';
import { fetchPreview, storeFromUrl, resolveRedirects } from './preview.js';
import { affiliateUrl, SHORT_HOSTS } from './affiliate.js';
import { verifyGoogleIdToken } from './google.js';
import { renderPage } from './pages.js';
import { registerGroupRoutes } from './groups.js';

const SESSION_DAYS = 30;
const VISIBILITY = ['private', 'link', 'public'];
const googleClientId = () => (process.env.GOOGLE_CLIENT_ID || '').trim();

// ---------- utilidades ----------
function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) {
      try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* cookie rota */ }
    }
  }
  return out;
}

// En producción va por HTTPS (Vercel pone x-forwarded-proto): la cookie lleva Secure
const isHttps = (req) => String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
const cookie = (req, value, maxAge) =>
  `sid=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;

async function currentUser(req) {
  const token = parseCookies(req.headers.cookie).sid;
  if (!token) return null;
  return get(`
    SELECT u.id, u.username, u.display_name, u.avatar, u.visibility,
      (SELECT COUNT(*) FROM items i WHERE i.user_id = u.id) AS item_count FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?`, [token, Date.now()]);
}

async function createSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await batch([
    { sql: 'DELETE FROM sessions WHERE expires_at < ?', args: [Date.now()] }, // limpieza de paso
    { sql: 'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', args: [token, userId, Date.now() + SESSION_DAYS * 864e5] },
  ]);
  res.setHeader('Set-Cookie', cookie(req, token, SESSION_DAYS * 86400));
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

const httpError = (status, message) => Object.assign(new Error(message), { status });

async function readJson(req) {
  // Solo JSON: junto con SameSite=Lax evita CSRF desde formularios de otras webs
  if (!String(req.headers['content-type'] || '').includes('application/json')) throw httpError(415, 'Se esperaba JSON');
  // En Vercel el cuerpo ya viene leído en req.body (y lanza si el JSON está mal)
  if ('body' in req) {
    let body;
    try { body = req.body; } catch { throw httpError(400, 'JSON inválido'); }
    if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { throw httpError(400, 'JSON inválido'); } }
    return body && typeof body === 'object' ? body : {};
  }
  let size = 0; const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > 64 * 1024) throw httpError(413, 'Petición demasiado grande');
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); }
  catch { throw httpError(400, 'JSON inválido'); }
}

const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const isHttpUrl = (u) => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };

// "Lucía.Pérez" -> "lucia.perez" (y "lucia.perez2" si ya existe)
async function uniqueUsername(base) {
  let u = String(base).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '').replace(/^[._-]+|[._-]+$/g, '').slice(0, 24);
  if (u.length < 3) u = `elfo${u}`;
  for (let i = 1, cand = u; ; cand = `${u}${++i}`) {
    if (!(await get('SELECT 1 FROM users WHERE username = ?', [cand]))) return cand;
  }
}

// ---------- rutas ----------
const routes = [];
const route = (method, pattern, handler) => routes.push({ method, pattern, handler });

route('GET', /^\/api\/me$/, (req, res, { user }) => send(res, 200, { user }));

route('GET', /^\/api\/config$/, (req, res) => send(res, 200, { googleClientId: googleClientId() || null }));

// Login con Google: el cliente manda el ID token que le da el SDK y aquí se verifica
route('POST', /^\/api\/auth\/google$/, async (req, res) => {
  const clientId = googleClientId();
  if (!clientId) return send(res, 503, { error: 'El login con Google no está configurado (falta GOOGLE_CLIENT_ID).' });
  const { credential, from } = await readJson(req);
  let g;
  try { g = await verifyGoogleIdToken(credential, clientId); }
  catch (err) { return send(res, 401, { error: `No se pudo verificar tu cuenta de Google: ${err.message}` }); }

  const email = g.email_verified ? String(g.email || '').toLowerCase() : null;
  const avatar = isHttpUrl(g.picture) ? g.picture : null;
  let user = await get('SELECT id, username, display_name, visibility FROM users WHERE google_sub = ?', [g.sub]);
  let isNew = false;

  // Cuenta antigua vinculada por email (ver scripts/link-google.js) que aún no ha entrado con Google
  if (!user && email) {
    user = await get('SELECT id, username, display_name, visibility FROM users WHERE email = ? AND google_sub IS NULL', [email]);
    if (user) await run('UPDATE users SET google_sub = ? WHERE id = ?', [g.sub, user.id]);
  }
  if (!user) {
    const displayName = clean(g.given_name || g.name || (email || '').split('@')[0] || 'Elfo', 40);
    const username = await uniqueUsername((email || '').split('@')[0] || g.name || 'elfo');
    const { lastInsertRowid } = await run(
      "INSERT INTO users (username, display_name, google_sub, email, avatar, visibility) VALUES (?, ?, ?, ?, ?, 'private')",
      [username, displayName, g.sub, email, avatar]);
    user = { id: lastInsertRowid, username, display_name: displayName, visibility: 'private' };
    isNew = true;
  } else {
    await run('UPDATE users SET avatar = ?, email = COALESCE(email, ?) WHERE id = ?', [avatar, email, user.id]);
  }
  await createSession(req, res, user.id);
  if (isNew) {
    // ¿Llegó desde la lista de otra persona? Así se mide cuánta gente nueva trae cada lista
    const f = clean(from, 60);
    if (f.startsWith('g:')) track('signup', { source: 'amigo-invisible' });
    else {
      const origin = f ? await get('SELECT id FROM users WHERE username = ?', [f]) : null;
      track('signup', { listId: origin?.id ?? null, source: origin ? 'lista' : null });
    }
  } else track('login');
  const { n: itemCount } = await get('SELECT COUNT(*) AS n FROM items WHERE user_id = ?', [user.id]);
  send(res, 200, { user: { ...user, avatar, item_count: Number(itemCount) }, isNew });
});

route('POST', /^\/api\/logout$/, async (req, res) => {
  const token = parseCookies(req.headers.cookie).sid;
  if (token) await run('DELETE FROM sessions WHERE token = ?', [token]);
  res.setHeader('Set-Cookie', cookie(req, '', 0));
  send(res, 200, { ok: true });
});

// Cambiar la visibilidad de la propia lista: private | link | public
route('POST', /^\/api\/me\/visibility$/, async (req, res, { user }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión.' });
  const { visibility } = await readJson(req);
  if (!VISIBILITY.includes(visibility)) return send(res, 400, { error: 'Visibilidad no válida.' });
  await run('UPDATE users SET visibility = ? WHERE id = ?', [visibility, user.id]);
  send(res, 200, { visibility });
});

// Portada: solo las listas que su dueño ha hecho públicas (y que tienen algo)
route('GET', /^\/api\/wishlists$/, async (req, res) => {
  const rows = await all(`
    SELECT u.username, u.display_name,
      COUNT(DISTINCT i.id) AS items,
      (SELECT COUNT(*) FROM interests x JOIN items y ON y.id = x.item_id WHERE y.user_id = u.id) AS interests,
      (SELECT image FROM items z WHERE z.user_id = u.id AND z.image IS NOT NULL ORDER BY z.created_at DESC, z.id DESC LIMIT 1) AS cover
    FROM users u JOIN items i ON i.user_id = u.id
    WHERE u.visibility = 'public'
    GROUP BY u.id ORDER BY MAX(i.created_at) DESC LIMIT 60`);
  send(res, 200, { wishlists: rows });
});

route('GET', /^\/api\/wishlists\/([^/]+)$/, async (req, res, { user, params }) => {
  let username;
  try { username = decodeURIComponent(params[0]); } catch { return send(res, 404, { error: 'Esta wishlist no existe.' }); }
  const owner = await get('SELECT id, username, display_name, visibility FROM users WHERE username = ?', [username]);
  const isOwner = Boolean(owner && user?.id === owner.id);
  // Una lista privada solo la ve su dueño; para el resto, como si no existiera
  if (!owner || (owner.visibility === 'private' && !isOwner)) {
    return send(res, 404, { error: 'Esta lista no existe o es privada.' });
  }
  const items = (await all(`
    SELECT i.id, i.url, i.title, i.image, i.price, i.store, i.note, i.created_at,
      (SELECT COUNT(*) FROM interests x WHERE x.item_id = i.id) AS interest_count,
      EXISTS(SELECT 1 FROM interests x WHERE x.item_id = i.id AND x.user_id = ?) AS mine
    FROM items i WHERE i.user_id = ? ORDER BY i.created_at DESC, i.id DESC`, [user?.id ?? -1, owner.id]))
    .map((r) => ({ ...r, url: affiliateUrl(r.url), mine: Boolean(r.mine) }));
  send(res, 200, {
    owner: { username: owner.username, display_name: owner.display_name },
    isOwner,
    visibility: isOwner ? owner.visibility : undefined,
    items,
  });
});

// Vista previa de un enlace (para el formulario de añadir)
route('POST', /^\/api\/preview$/, async (req, res, { user }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión.' });
  const { url } = await readJson(req);
  if (!isHttpUrl(url)) return send(res, 400, { error: 'Pega un enlace válido (http/https).' });
  send(res, 200, { preview: await fetchPreview(url) });
});

route('POST', /^\/api\/items$/, async (req, res, { user }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión.' });
  const body = await readJson(req);
  let url = clean(body.url, 2000);
  if (!isHttpUrl(url)) return send(res, 400, { error: 'Pega un enlace válido (http/https).' });
  // amzn.eu/… → enlace completo del producto (para poder etiquetarlo al mostrarlo)
  if (SHORT_HOSTS.test(new URL(url).hostname)) url = clean(await resolveRedirects(url).catch(() => url), 2000);
  let { title, image, price, store } = body;
  if (!clean(title, 300)) {
    const p = await fetchPreview(url);
    ({ title, image, price, store } = { ...p, ...Object.fromEntries(
      Object.entries({ image, price, store }).filter(([, v]) => v)) });
  }
  image = image && isHttpUrl(image) ? clean(image, 2000) : null;
  const { lastInsertRowid } = await run(
    'INSERT INTO items (user_id, url, title, image, price, store, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [user.id, url, clean(title, 300) || url, image, clean(price, 40) || null,
      clean(store, 60) || storeFromUrl(url), clean(body.note, 300) || null]);
  track('item_added', { listId: user.id, itemId: lastInsertRowid });
  send(res, 201, { id: lastInsertRowid });
});

route('DELETE', /^\/api\/items\/(\d+)$/, async (req, res, { user, params }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión.' });
  const id = Number(params[0]);
  // Borrado explícito de intereses: no dependemos de ON DELETE CASCADE (Turso no garantiza foreign_keys)
  const [, del] = await batch([
    { sql: 'DELETE FROM interests WHERE item_id IN (SELECT id FROM items WHERE id = ? AND user_id = ?)', args: [id, user.id] },
    { sql: 'DELETE FROM items WHERE id = ? AND user_id = ?', args: [id, user.id] },
  ]);
  if (!del.rowsAffected) return send(res, 404, { error: 'No encontrado.' });
  send(res, 200, { ok: true });
});

// Marcar / desmarcar "quiero regalarlo"
route('POST', /^\/api\/items\/(\d+)\/interest$/, async (req, res, { user, params }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión para decir que quieres regalarlo.' });
  const item = await get(`SELECT i.id, i.user_id, u.visibility FROM items i JOIN users u ON u.id = i.user_id
    WHERE i.id = ?`, [Number(params[0])]);
  if (!item || (item.visibility === 'private' && item.user_id !== user.id)) return send(res, 404, { error: 'No encontrado.' });
  if (item.user_id === user.id) return send(res, 400, { error: 'No puedes apuntarte a tus propios deseos.' });
  const { changes } = await run('DELETE FROM interests WHERE item_id = ? AND user_id = ?', [item.id, user.id]);
  if (!changes) {
    await run('INSERT OR IGNORE INTO interests (item_id, user_id) VALUES (?, ?)', [item.id, user.id]);
    track('interest', { listId: item.user_id, itemId: item.id });
  }
  const { n } = await get('SELECT COUNT(*) AS n FROM interests WHERE item_id = ?', [item.id]);
  send(res, 200, { mine: !changes, interest_count: n });
});

// ---------- estadísticas (propias, sin cookies ni IP) ----------
const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|headless|lighthouse|curl|wget|python|node-fetch/i;
// Eventos que puede mandar el navegador; el resto los anota el servidor
const CLIENT_EVENTS = new Set(['view_home', 'view_list', 'view_santa', 'share', 'shop_click', 'cta_click']);

/** Anota un evento sin bloquear la respuesta ni fallar si la base de datos tarda. */
function track(type, { listId = null, itemId = null, source = null } = {}) {
  run('INSERT INTO events (type, list_id, item_id, source) VALUES (?, ?, ?, ?)',
    [type, listId, itemId, source ? clean(source, 60) : null]).catch((err) => console.error('track', err.message));
}

route('POST', /^\/api\/track$/, async (req, res, { user }) => {
  const body = await readJson(req);
  const type = clean(body.type, 20);
  if (!CLIENT_EVENTS.has(type) || BOT_UA.test(req.headers['user-agent'] || '')) return send(res, 204, {});
  let listId = null;
  if (body.list) {
    const owner = await get('SELECT id FROM users WHERE username = ?', [clean(body.list, 60)]);
    if (!owner) return send(res, 204, {});
    if (user?.id === owner.id && type !== 'share') return send(res, 204, {}); // tus propias visitas no cuentan
    listId = owner.id;
  }
  const itemId = Number.isInteger(body.item) ? body.item : null;
  await run('INSERT INTO events (type, list_id, item_id, source) VALUES (?, ?, ?, ?)',
    [type, listId, itemId, body.source ? clean(body.source, 60) : null]);
  send(res, 204, {});
});

// Resumen de la propia lista (últimos 30 días)
route('GET', /^\/api\/me\/stats$/, async (req, res, { user }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión.' });
  const rows = await all(`SELECT type, COUNT(*) AS n FROM events
    WHERE list_id = ? AND created_at >= datetime('now', '-30 days') GROUP BY type`, [user.id]);
  const by = Object.fromEntries(rows.map((r) => [r.type, Number(r.n)]));
  send(res, 200, { views: by.view_list || 0, shares: by.share || 0, clicks: by.shop_click || 0, interests: by.interest || 0 });
});

registerGroupRoutes({ route, send, readJson, clean, track });

// ---------- entrada ----------
/** Atiende cualquier petición a /api/*. */
export async function handleApi(req, res) {
  const url = new URL(req.url, 'http://localhost');
  // En Vercel, vercel.json reescribe /api/<ruta> → /api?__route=<ruta>; aquí se recupera
  let pathname = url.pathname;
  const isFn = pathname === '/api' || pathname === '/api/index' || pathname === '/api/index.js';
  if (isFn && url.searchParams.has('__route')) pathname = `/api/${url.searchParams.get('__route')}`;
  // Páginas (/, /u/:usuario, /privacidad, robots.txt, sitemap.xml…): vercel.json las manda con __page
  const pagePath = isFn && url.searchParams.has('__page') ? url.searchParams.get('__page') : (!pathname.startsWith('/api/') ? pathname : null);
  try {
    const user = await currentUser(req);
    if (pagePath != null) {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; return res.end(); }
      if (await renderPage(req, res, pagePath, user)) return;
      res.statusCode = 404; return res.end('No encontrado');
    }
    for (const r of routes) {
      const m = r.method === req.method && pathname.match(r.pattern);
      if (m) return await r.handler(req, res, { user, params: m.slice(1) });
    }
    send(res, 404, { error: 'Ruta no encontrada' });
  } catch (err) {
    if (!err.status) console.error(err);
    if (!res.headersSent) send(res, err.status || 500, { error: err.status ? err.message : 'Error interno' });
  }
}
