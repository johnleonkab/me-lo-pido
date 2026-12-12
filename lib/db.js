// Base de datos: Turso (libSQL) en producción, archivo SQLite local en desarrollo.
//   TURSO_DATABASE_URL=libsql://<db>-<org>.turso.io  +  TURSO_AUTH_TOKEN=...
//   Sin esas variables → file:data/wishlist.db (solo en local; en Vercel es obligatorio Turso).
import { createClient } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

let client;
function getClient() {
  if (client) return client;
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (url) {
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() });
  } else if (process.env.VERCEL) {
    throw Object.assign(new Error('Falta TURSO_DATABASE_URL en las variables de entorno de Vercel.'), { status: 503 });
  } else {
    mkdirSync(path.join(ROOT, 'data'), { recursive: true });
    client = createClient({ url: `file:${path.join(ROOT, 'data', 'wishlist.db')}` });
  }
  return client;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    google_sub TEXT UNIQUE,
    email TEXT UNIQUE COLLATE NOCASE,
    avatar TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    title TEXT NOT NULL,
    image TEXT,
    price TEXT,
    store TEXT,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS interests (
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (item_id, user_id)
  )`,
  'CREATE INDEX IF NOT EXISTS items_user ON items(user_id)',
  'CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)',
];

// Las tablas se crean una vez por instancia (cada arranque en frío en Vercel)
let ready;
function init() {
  ready ??= getClient().batch(SCHEMA, 'write').catch((err) => { ready = null; throw err; });
  return ready;
}

/** Todas las filas como objetos planos. */
export async function all(sql, args = []) {
  await init();
  const rs = await getClient().execute({ sql, args });
  return rs.rows.map((r) => ({ ...r }));
}

/** La primera fila o null. */
export async function get(sql, args = []) {
  return (await all(sql, args))[0] ?? null;
}

/** Escritura: { changes, lastInsertRowid }. */
export async function run(sql, args = []) {
  await init();
  const rs = await getClient().execute({ sql, args });
  return { changes: rs.rowsAffected, lastInsertRowid: rs.lastInsertRowid == null ? null : Number(rs.lastInsertRowid) };
}

/** Varias escrituras en una transacción. */
export async function batch(stmts) {
  await init();
  return getClient().batch(stmts, 'write');
}

export const close = () => { client?.close(); client = null; ready = null; };
