// Copia los datos locales (data/wishlist.db) a la base de datos de Turso del .env.
// Úsalo una vez, antes de abrir la web en Vercel, para no perder las wishlists que ya existen.
//
//   npm run db:copy            (se niega si Turso ya tiene usuarios)
//   npm run db:copy -- --force (añade igualmente; puede fallar por duplicados)
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createClient } from '@libsql/client';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* sin .env */ }

const LOCAL = path.join(ROOT, 'data', 'wishlist.db');
if (!process.env.TURSO_DATABASE_URL) { console.error('Falta TURSO_DATABASE_URL (y TURSO_AUTH_TOKEN) en .env.'); process.exit(1); }
if (!existsSync(LOCAL)) { console.error(`No hay base de datos local en ${LOCAL}.`); process.exit(1); }

const src = createClient({ url: `file:${LOCAL}` });
// lib/db.js crea las tablas en Turso al primer uso
const { all, batch, close } = await import('../lib/db.js');

const [{ n }] = await all('SELECT COUNT(*) AS n FROM users');
if (n > 0 && !process.argv.includes('--force')) {
  console.error(`Turso ya tiene ${n} usuario(s). No copio nada para no mezclar datos (usa --force si estás seguro).`);
  src.close(); close(); process.exit(1);
}

const TABLES = {
  users: ['id', 'username', 'display_name', 'google_sub', 'email', 'avatar', 'visibility', 'created_at'],
  items: ['id', 'user_id', 'url', 'title', 'image', 'price', 'store', 'note', 'created_at'],
  interests: ['item_id', 'user_id', 'created_at'],
  sessions: ['token', 'user_id', 'expires_at'],
};

const stmts = [];
for (const [table, wanted] of Object.entries(TABLES)) {
  // Solo las columnas que existan en la base local (puede ser de una versión anterior)
  const have = new Set((await src.execute(`PRAGMA table_info(${table})`)).rows.map((r) => r.name));
  const cols = wanted.filter((c) => have.has(c));
  const rows = (await src.execute(`SELECT ${cols.join(', ')} FROM ${table}`)).rows.map((r) => ({ ...r }));
  // Listas de antes de existir la visibilidad: se compartían por enlace, así que quedan «con enlace»
  if (table === 'users' && !have.has('visibility')) {
    cols.push('visibility');
    rows.forEach((r) => { r.visibility = 'link'; });
  }
  for (const r of rows) {
    stmts.push({
      sql: `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      args: cols.map((c) => r[c] ?? null),
    });
  }
  console.log(`${table}: ${rows.length}`);
}
if (stmts.length) await batch(stmts); // todo o nada
console.log('✅ Datos copiados a Turso.');
src.close(); close();
