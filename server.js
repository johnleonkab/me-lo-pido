// Me lo pido — servidor sin dependencias (Node >= 22.5: node:sqlite)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Variables de entorno desde .env (si existe)
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* sin .env */ }

const { db } = await import('./db.js');
const { fetchPreview, storeFromUrl } = await import('./preview.js');
const { verifyGoogleIdToken } = await import('./google.js');

const PORT = Number(process.env.PORT) || 3000;
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_DAYS = 30;

if (!GOOGLE_CLIENT_ID) {
  console.warn('⚠️  Falta GOOGLE_CLIENT_ID en .env: nadie podrá iniciar sesión hasta que lo añadas.');
}

// ---------- utilidades ----------
function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie).sid;
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.avatar FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?`).get(token, Date.now());
  return row || null;
}

function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = Date.now() + SESSION_DAYS * 864e5;
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expires);
  res.setHeader('Set-Cookie',
    `sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`);
}

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

async function readJson(req) {
  // Solo JSON: junto con SameSite=Lax evita CSRF desde formularios de otras webs
  if (!String(req.headers['content-type'] || '').includes('application/json')) {
    throw Object.assign(new Error('Se esperaba JSON'), { status: 415 });
  }
  let size = 0; const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > 64 * 1024) throw Object.assign(new Error('Petición demasiado grande'), { status: 413 });
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); }
  catch { throw Object.assign(new Error('JSON inválido'), { status: 400 }); }
}

const clean = (v, max) => String(v ?? '').trim().slice(0, max);

// "Lucía.Pérez" -> "lucia.perez" (y "lucia.perez2" si ya existe)
function uniqueUsername(base) {
  let u = String(base).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '').replace(/^[._-]+|[._-]+$/g, '').slice(0, 24);
  if (u.length < 3) u = `elfo${u}`;
  const exists = db.prepare('SELECT 1 FROM users WHERE username = ?');
  for (let i = 1, cand = u; ; cand = `${u}${++i}`) if (!exists.get(cand)) return cand;
}
const isHttpUrl = (u) => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };

// ---------- API ----------
const routes = [];
const route = (method, pattern, handler) => routes.push({ method, pattern, handler });

route('GET', /^\/api\/me$/, (req, res, { user }) => send(res, 200, { user }));

route('GET', /^\/api\/config$/, (req, res) => send(res, 200, { googleClientId: GOOGLE_CLIENT_ID || null }));

// Login con Google: el cliente manda el ID token que le da el SDK y aquí se verifica
route('POST', /^\/api\/auth\/google$/, async (req, res) => {
  if (!GOOGLE_CLIENT_ID) return send(res, 503, { error: 'El login con Google no está configurado (falta GOOGLE_CLIENT_ID).' });
  const { credential } = await readJson(req);
  let g;
  try { g = await verifyGoogleIdToken(credential, GOOGLE_CLIENT_ID); }
  catch (err) { return send(res, 401, { error: `No se pudo verificar tu cuenta de Google: ${err.message}` }); }

  const email = g.email_verified ? String(g.email || '').toLowerCase() : null;
  const avatar = isHttpUrl(g.picture) ? g.picture : null;
  let user = db.prepare('SELECT id, username, display_name FROM users WHERE google_sub = ?').get(g.sub);
  let isNew = false;

  // Cuenta antigua vinculada por email (ver scripts/link-google.js) que aún no ha entrado con Google
  if (!user && email) {
    user = db.prepare('SELECT id, username, display_name FROM users WHERE email = ? AND google_sub IS NULL').get(email);
    if (user) db.prepare('UPDATE users SET google_sub = ? WHERE id = ?').run(g.sub, user.id);
  }
  if (!user) {
    const displayName = clean(g.given_name || g.name || (email || '').split('@')[0] || 'Elfo', 40);
    const username = uniqueUsername((email || '').split('@')[0] || g.name || 'elfo');
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO users (username, display_name, google_sub, email, avatar) VALUES (?, ?, ?, ?, ?)'
    ).run(username, displayName, g.sub, email, avatar);
    user = { id: Number(lastInsertRowid), username, display_name: displayName };
    isNew = true;
  } else {
    db.prepare('UPDATE users SET avatar = ?, email = COALESCE(email, ?) WHERE id = ?').run(avatar, email, user.id);
  }
  createSession(res, user.id);
  send(res, 200, { user: { ...user, avatar }, isNew });
});

route('POST', /^\/api\/logout$/, (req, res) => {
  const token = parseCookies(req.headers.cookie).sid;
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  send(res, 200, { ok: true });
});

// Todas las wishlists publicadas (usuarios con al menos un deseo)
route('GET', /^\/api\/wishlists$/, (req, res) => {
  const rows = db.prepare(`
    SELECT u.username, u.display_name,
      COUNT(DISTINCT i.id) AS items,
      (SELECT COUNT(*) FROM interests x JOIN items y ON y.id = x.item_id WHERE y.user_id = u.id) AS interests
    FROM users u JOIN items i ON i.user_id = u.id
    GROUP BY u.id ORDER BY MAX(i.created_at) DESC`).all();
  send(res, 200, { wishlists: rows });
});

route('GET', /^\/api\/wishlists\/([^/]+)$/, (req, res, { user, params }) => {
  const owner = db.prepare('SELECT id, username, display_name FROM users WHERE username = ?')
    .get(decodeURIComponent(params[0]));
  if (!owner) return send(res, 404, { error: 'Esta wishlist no existe.' });
  const items = db.prepare(`
    SELECT i.id, i.url, i.title, i.image, i.price, i.store, i.note, i.created_at,
      (SELECT COUNT(*) FROM interests x WHERE x.item_id = i.id) AS interest_count,
      EXISTS(SELECT 1 FROM interests x WHERE x.item_id = i.id AND x.user_id = ?) AS mine
    FROM items i WHERE i.user_id = ? ORDER BY i.created_at DESC, i.id DESC`)
    .all(user?.id ?? -1, owner.id)
    .map((r) => ({ ...r, mine: Boolean(r.mine) }));
  send(res, 200, {
    owner: { username: owner.username, display_name: owner.display_name },
    isOwner: user?.id === owner.id,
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
  const url = clean(body.url, 2000);
  if (!isHttpUrl(url)) return send(res, 400, { error: 'Pega un enlace válido (http/https).' });
  let { title, image, price, store } = body;
  if (!clean(title, 300)) {
    const p = await fetchPreview(url);
    ({ title, image, price, store } = { ...p, ...Object.fromEntries(
      Object.entries({ image, price, store }).filter(([, v]) => v)) });
  }
  image = image && isHttpUrl(image) ? clean(image, 2000) : null;
  const { lastInsertRowid } = db.prepare(
    'INSERT INTO items (user_id, url, title, image, price, store, note) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(user.id, url, clean(title, 300) || url, image, clean(price, 40) || null,
    clean(store, 60) || storeFromUrl(url), clean(body.note, 300) || null);
  send(res, 201, { id: Number(lastInsertRowid) });
});

route('DELETE', /^\/api\/items\/(\d+)$/, (req, res, { user, params }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión.' });
  const r = db.prepare('DELETE FROM items WHERE id = ? AND user_id = ?').run(Number(params[0]), user.id);
  if (!r.changes) return send(res, 404, { error: 'No encontrado.' });
  send(res, 200, { ok: true });
});

// Marcar / desmarcar "quiero regalarlo"
route('POST', /^\/api\/items\/(\d+)\/interest$/, (req, res, { user, params }) => {
  if (!user) return send(res, 401, { error: 'Inicia sesión para decir que quieres regalarlo.' });
  const item = db.prepare('SELECT id, user_id FROM items WHERE id = ?').get(Number(params[0]));
  if (!item) return send(res, 404, { error: 'No encontrado.' });
  if (item.user_id === user.id) return send(res, 400, { error: '¡No puedes regalarte a ti mismo! 🎅' });
  const has = db.prepare('SELECT 1 FROM interests WHERE item_id = ? AND user_id = ?').get(item.id, user.id);
  if (has) db.prepare('DELETE FROM interests WHERE item_id = ? AND user_id = ?').run(item.id, user.id);
  else db.prepare('INSERT INTO interests (item_id, user_id) VALUES (?, ?)').run(item.id, user.id);
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM interests WHERE item_id = ?').get(item.id);
  send(res, 200, { mine: !has, interest_count: n });
});

// ---------- estáticos ----------
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

async function serveStatic(req, res, pathname) {
  let file = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!file.startsWith(PUBLIC_DIR) || pathname === '/' || !existsSync(file) || !path.extname(file)) {
    file = path.join(PUBLIC_DIR, 'index.html'); // SPA: /u/:usuario
  }
  const data = await readFile(file);
  res.writeHead(200, { 'Content-Type': (MIME[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  try {
    if (pathname.startsWith('/api/')) {
      const user = currentUser(req);
      for (const r of routes) {
        const m = r.method === req.method && pathname.match(r.pattern);
        if (m) return await r.handler(req, res, { user, params: m.slice(1) });
      }
      return send(res, 404, { error: 'Ruta no encontrada' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Método no permitido' });
    await serveStatic(req, res, pathname);
  } catch (err) {
    if (!err.status) console.error(err);
    if (!res.headersSent) send(res, err.status || 500, { error: err.status ? err.message : 'Error interno' });
  }
});

// limpieza de sesiones caducadas
setInterval(() => db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now()), 36e5).unref();

server.listen(PORT, () => console.log(`🎁 Me lo pido en http://localhost:${PORT}`));
