// Vincula una cuenta antigua (de cuando había usuario y contraseña) a un email de Google.
// La próxima vez que esa persona entre con Google usando ese email, recuperará su wishlist.
//
//   npm run link -- <usuario> <email@gmail.com>
//   npm run link            (lista las cuentas y si están vinculadas)
//
// Trabaja contra la base de datos del .env: Turso si hay TURSO_DATABASE_URL, si no data/wishlist.db.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

try { process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env')); } catch { /* sin .env */ }
const { all, get, run, close } = await import('../lib/db.js');

const [username, email] = process.argv.slice(2);
const fail = (msg) => { console.error(msg); close(); process.exit(1); };

if (!username) {
  const rows = await all(`
    SELECT u.username, u.display_name, u.email, u.google_sub IS NOT NULL AS google,
      (SELECT COUNT(*) FROM items i WHERE i.user_id = u.id) AS items
    FROM users u ORDER BY u.id`);
  console.table(rows.map((r) => ({ ...r, google: r.google ? 'sí' : 'no' })));
  console.log('\nUso: npm run link -- <usuario> <email@gmail.com>');
  close();
  process.exit(0);
}

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Indica un email válido: npm run link -- <usuario> <email@gmail.com>');

const user = await get('SELECT id, username, google_sub FROM users WHERE username = ?', [username]);
if (!user) fail(`No existe el usuario «${username}».`);
if (user.google_sub) fail(`«${username}» ya entra con Google; no hace falta vincularlo.`);

const taken = await get('SELECT username FROM users WHERE email = ? AND id <> ?', [email.toLowerCase(), user.id]);
if (taken) fail(`Ese email ya pertenece a «${taken.username}». Si esa cuenta se creó por error, bórrala antes.`);

await run('UPDATE users SET email = ? WHERE id = ?', [email.toLowerCase(), user.id]);
console.log(`✅ «${username}» vinculado a ${email}. Cuando entre con esa cuenta de Google verá su wishlist.`);
close();
