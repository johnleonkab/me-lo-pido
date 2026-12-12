// Base de datos SQLite (node:sqlite) + migraciones
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, 'data');

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
export const db = new DatabaseSync(path.join(DATA_DIR, 'wishlist.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    google_sub TEXT UNIQUE,
    email TEXT UNIQUE COLLATE NOCASE,
    avatar TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    title TEXT NOT NULL,
    image TEXT,
    price TEXT,
    store TEXT,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS interests (
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (item_id, user_id)
  );
`);

// Migración: la versión anterior tenía login con contraseña (password_hash/salt).
// Se rehace la tabla users sin esas columnas y con las de Google, conservando
// ids, nombres, deseos e intereses. Antes se guarda una copia en data/.
const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (cols.includes('password_hash')) {
  const backup = path.join(DATA_DIR, `backup-antes-de-google-${Date.now()}.db`);
  db.exec(`VACUUM INTO '${backup.replace(/'/g, "''")}'`);
  db.exec('PRAGMA foreign_keys = OFF'); // si no, DROP TABLE borraría en cascada los deseos
  try {
    db.exec(`
      BEGIN;
      CREATE TABLE users_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        display_name TEXT NOT NULL,
        google_sub TEXT UNIQUE,
        email TEXT UNIQUE COLLATE NOCASE,
        avatar TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO users_new (id, username, display_name, created_at)
        SELECT id, username, display_name, created_at FROM users;
      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;
      COMMIT;
    `);
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
  console.log(`🔁 Base de datos migrada a login con Google (copia previa en ${backup})`);
}
