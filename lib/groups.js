// Amigo invisible: grupos con enlace de invitación, sorteo y «a quién te ha tocado».
// Cada participante solo ve a quién le regala él; quien organiza tampoco ve el resto.
import crypto from 'node:crypto';
import { all, get, run, batch } from './db.js';
import { affiliateUrl } from './affiliate.js';

const MAX_MEMBERS = 100;
const MIN_TO_DRAW = 3;
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

const newSlug = () => Array.from(crypto.randomBytes(10), (b) => ALPHABET[b % ALPHABET.length]).join('');

/** Baraja con azar criptográfico y forma un único ciclo: nadie se regala a sí mismo. */
export function drawCycle(ids) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.map((giver, i) => [giver, a[(i + 1) % a.length]]);
}

export function registerGroupRoutes({ route, send, readJson, clean, track }) {
  const groupBySlug = (slug) => get('SELECT * FROM groups WHERE slug = ?', [clean(slug, 20)]);

  // Mis grupos
  route('GET', /^\/api\/groups$/, async (req, res, { user }) => {
    if (!user) return send(res, 401, { error: 'Inicia sesión.' });
    const groups = await all(`
      SELECT g.slug, g.name, g.budget, g.event_date, g.drawn_at, g.organizer_id = ? AS organizer,
        (SELECT COUNT(*) FROM group_members x WHERE x.group_id = g.id) AS members
      FROM groups g JOIN group_members m ON m.group_id = g.id AND m.user_id = ?
      ORDER BY g.created_at DESC`, [user.id, user.id]);
    send(res, 200, { groups: groups.map((g) => ({ ...g, organizer: Boolean(g.organizer), drawn: Boolean(g.drawn_at) })) });
  });

  // Crear un grupo (quien lo crea entra como participante)
  route('POST', /^\/api\/groups$/, async (req, res, { user }) => {
    if (!user) return send(res, 401, { error: 'Inicia sesión para organizar un amigo invisible.' });
    const body = await readJson(req);
    const name = clean(body.name, 60);
    if (!name) return send(res, 400, { error: 'Ponle un nombre al grupo.' });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || '')) ? body.date : null;
    const slug = newSlug();
    const { lastInsertRowid } = await run(
      'INSERT INTO groups (slug, name, organizer_id, budget, event_date) VALUES (?, ?, ?, ?, ?)',
      [slug, name, user.id, clean(body.budget, 20) || null, date]);
    await run('INSERT INTO group_members (group_id, user_id) VALUES (?, ?)', [lastInsertRowid, user.id]);
    track('group_created', { listId: user.id });
    send(res, 201, { slug });
  });

  // Ver un grupo
  route('GET', /^\/api\/groups\/([a-z0-9]+)$/, async (req, res, { user, params }) => {
    const g = await groupBySlug(params[0]);
    if (!g) return send(res, 404, { error: 'Este amigo invisible no existe.' });
    const organizer = await get('SELECT display_name FROM users WHERE id = ?', [g.organizer_id]);
    const me = user && await get('SELECT giftee_id FROM group_members WHERE group_id = ? AND user_id = ?', [g.id, user.id]);
    const { n } = await get('SELECT COUNT(*) AS n FROM group_members WHERE group_id = ?', [g.id]);
    const out = {
      group: { slug: g.slug, name: g.name, budget: g.budget, date: g.event_date, drawn: Boolean(g.drawn_at), members: Number(n), organizer: organizer?.display_name || '' },
      isMember: Boolean(me), isOrganizer: user?.id === g.organizer_id, minToDraw: MIN_TO_DRAW,
    };
    if (me) {
      out.members = (await all(`
        SELECT u.username, u.display_name, (SELECT COUNT(*) FROM items i WHERE i.user_id = u.id) AS items
        FROM group_members m JOIN users u ON u.id = m.user_id
        WHERE m.group_id = ? ORDER BY m.joined_at, u.id`, [g.id])).map((m) => ({ ...m, items: Number(m.items) }));
      if (me.giftee_id) {
        const giftee = await get('SELECT id, username, display_name FROM users WHERE id = ?', [me.giftee_id]);
        // Al unirse se acepta que tu amigo invisible vea tu lista, sea cual sea su visibilidad
        const items = await all(`SELECT id, url, title, image, price, store, note FROM items
          WHERE user_id = ? ORDER BY created_at DESC, id DESC`, [giftee.id]);
        out.giftee = { username: giftee.username, display_name: giftee.display_name,
          items: items.map((i) => ({ ...i, url: affiliateUrl(i.url) })) };
      }
    }
    send(res, 200, out);
  });

  // Unirse
  route('POST', /^\/api\/groups\/([a-z0-9]+)\/join$/, async (req, res, { user, params }) => {
    if (!user) return send(res, 401, { error: 'Entra con Google para unirte.' });
    const g = await groupBySlug(params[0]);
    if (!g) return send(res, 404, { error: 'Este amigo invisible no existe.' });
    if (g.drawn_at) return send(res, 409, { error: 'El sorteo ya está hecho: pide a quien organiza que cree otro grupo.' });
    const { n } = await get('SELECT COUNT(*) AS n FROM group_members WHERE group_id = ?', [g.id]);
    if (Number(n) >= MAX_MEMBERS) return send(res, 409, { error: `Este grupo ya tiene ${MAX_MEMBERS} personas.` });
    const { changes } = await run('INSERT OR IGNORE INTO group_members (group_id, user_id) VALUES (?, ?)', [g.id, user.id]);
    if (changes) track('group_joined', { listId: g.organizer_id });
    send(res, 200, { joined: true });
  });

  // Salir (antes del sorteo; quien organiza no puede salir de su propio grupo)
  route('POST', /^\/api\/groups\/([a-z0-9]+)\/leave$/, async (req, res, { user, params }) => {
    if (!user) return send(res, 401, { error: 'Inicia sesión.' });
    const g = await groupBySlug(params[0]);
    if (!g) return send(res, 404, { error: 'Este amigo invisible no existe.' });
    if (g.drawn_at) return send(res, 409, { error: 'El sorteo ya está hecho.' });
    if (g.organizer_id === user.id) return send(res, 400, { error: 'Organizas este grupo: no puedes salir.' });
    await run('DELETE FROM group_members WHERE group_id = ? AND user_id = ?', [g.id, user.id]);
    send(res, 200, { left: true });
  });

  // Sortear (solo quien organiza, una vez)
  route('POST', /^\/api\/groups\/([a-z0-9]+)\/draw$/, async (req, res, { user, params }) => {
    if (!user) return send(res, 401, { error: 'Inicia sesión.' });
    const g = await groupBySlug(params[0]);
    if (!g) return send(res, 404, { error: 'Este amigo invisible no existe.' });
    if (g.organizer_id !== user.id) return send(res, 403, { error: 'Solo quien organiza puede hacer el sorteo.' });
    const ids = (await all('SELECT user_id FROM group_members WHERE group_id = ?', [g.id])).map((r) => r.user_id);
    if (ids.length < MIN_TO_DRAW) return send(res, 400, { error: `Hacen falta al menos ${MIN_TO_DRAW} personas para sortear.` });
    // Se marca primero: si dos peticiones llegan a la vez, solo una sortea
    const { changes } = await run("UPDATE groups SET drawn_at = datetime('now') WHERE id = ? AND drawn_at IS NULL", [g.id]);
    if (!changes) return send(res, 409, { error: 'El sorteo ya está hecho.' });
    try {
      await batch(drawCycle(ids).map(([giver, giftee]) => ({
        sql: 'UPDATE group_members SET giftee_id = ? WHERE group_id = ? AND user_id = ?', args: [giftee, g.id, giver] })));
    } catch (err) {
      await run('UPDATE groups SET drawn_at = NULL WHERE id = ?', [g.id]);
      throw err;
    }
    track('group_drawn', { listId: g.organizer_id });
    send(res, 200, { drawn: true });
  });
}
