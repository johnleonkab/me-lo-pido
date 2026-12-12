// Vincula una cuenta antigua (de cuando había usuario y contraseña) a un email de Google.
// La próxima vez que esa persona entre con Google usando ese email, recuperará su wishlist.
//
//   npm run link -- <usuario> <email@gmail.com>
//   npm run link            (lista las cuentas y si están vinculadas)
const { db } = await import('../db.js');

const [username, email] = process.argv.slice(2);

if (!username) {
  const rows = db.prepare(`
    SELECT u.username, u.display_name, u.email, u.google_sub IS NOT NULL AS google,
      (SELECT COUNT(*) FROM items i WHERE i.user_id = u.id) AS items
    FROM users u ORDER BY u.id`).all();
  console.table(rows.map((r) => ({ ...r, google: r.google ? 'sí' : 'no' })));
  console.log('\nUso: npm run link -- <usuario> <email@gmail.com>');
  process.exit(0);
}

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Indica un email válido: npm run link -- <usuario> <email@gmail.com>');
  process.exit(1);
}

const user = db.prepare('SELECT id, username, google_sub FROM users WHERE username = ?').get(username);
if (!user) { console.error(`No existe el usuario «${username}».`); process.exit(1); }
if (user.google_sub) { console.error(`«${username}» ya entra con Google; no hace falta vincularlo.`); process.exit(1); }

const taken = db.prepare('SELECT username FROM users WHERE email = ? AND id <> ?').get(email.toLowerCase(), user.id);
if (taken) {
  console.error(`Ese email ya pertenece a «${taken.username}». Si esa cuenta se creó por error, bórrala antes.`);
  process.exit(1);
}

db.prepare('UPDATE users SET email = ? WHERE id = ?').run(email.toLowerCase(), user.id);
console.log(`✅ «${username}» vinculado a ${email}. Cuando entre con esa cuenta de Google verá su wishlist.`);
