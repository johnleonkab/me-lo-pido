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
    visibility TEXT NOT NULL DEFAULT 'private',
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
  // Amigo invisible: grupos, participantes y a quién le regala cada uno
  `CREATE TABLE IF NOT EXISTS groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    organizer_id INTEGER NOT NULL REFERENCES users(id),
    budget TEXT,
    event_date TEXT,
    drawn_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS group_members (
    group_id INTEGER NOT NULL REFERENCES groups(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    giftee_id INTEGER REFERENCES users(id),
    joined_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (group_id, user_id)
  )`,
  'CREATE INDEX IF NOT EXISTS group_members_user ON group_members(user_id)',
  // Estadísticas propias: sin cookies, sin IP y sin identificar a quien visita
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    list_id INTEGER,
    item_id INTEGER,
    source TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  'CREATE INDEX IF NOT EXISTS events_type_day ON events(type, created_at)',
  'CREATE INDEX IF NOT EXISTS events_list ON events(list_id, created_at)',
  'CREATE INDEX IF NOT EXISTS items_user ON items(user_id)',
  'CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)',
];

// Migraciones sobre bases de datos ya creadas
async function migrate(c) {
  const cols = (await c.execute('PRAGMA table_info(users)')).rows.map((r) => r.name);
  if (!cols.includes('visibility')) {
    // Las listas que ya existían se compartían por enlace: siguen accesibles con él,
    // pero dejan de salir en la portada hasta que su dueño las haga públicas.
    await c.execute("ALTER TABLE users ADD COLUMN visibility TEXT NOT NULL DEFAULT 'link'");
  }
}

// Las tablas se crean una vez por instancia (cada arranque en frío en Vercel)
let ready;
function init() {
  ready ??= (async () => {
    const c = getClient();
    await c.batch(SCHEMA, 'write');
    await migrate(c);
  })().catch((err) => { ready = null; throw err; });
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
