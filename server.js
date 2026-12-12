// Me lo pido — servidor para desarrollo local (en Vercel se usa api/index.js + public/).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Variables de entorno desde .env (si existe), antes de cargar la app
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* sin .env */ }
const { handleApi } = await import('./lib/app.js');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

if (!process.env.GOOGLE_CLIENT_ID) console.warn('⚠️  Falta GOOGLE_CLIENT_ID en .env: nadie podrá iniciar sesión.');
console.log(process.env.TURSO_DATABASE_URL ? '🗄️  Base de datos: Turso' : '🗄️  Base de datos: data/wishlist.db (local)');

async function serveStatic(req, res, pathname) {
  let file = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!file.startsWith(PUBLIC_DIR) || pathname === '/' || !existsSync(file) || !path.extname(file)) {
    file = path.join(PUBLIC_DIR, 'index.html'); // SPA: /u/:usuario
  }
  res.writeHead(200, { 'Content-Type': `${MIME[path.extname(file)] || 'application/octet-stream'}; charset=utf-8` });
  res.end(await readFile(file));
}

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname.startsWith('/api/')) return handleApi(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405); return res.end();
  }
  try { await serveStatic(req, res, pathname); }
  catch (err) { console.error(err); res.writeHead(500); res.end(); }
}).listen(PORT, () => console.log(`🎁 Me lo pido en http://localhost:${PORT}`));
