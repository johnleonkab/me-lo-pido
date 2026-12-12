// Páginas servidas desde el servidor: HTML con metadatos y contenido reales para buscadores,
// motores de IA y vistas previas al compartir. Después, public/app.js toma el control.
import { readFile } from 'node:fs/promises';
import { all, get } from './db.js';
import { affiliateUrl } from './affiliate.js';
import { SITE, HERO, STEPS, FAQ, SANTA } from '../public/content.js';

const TEMPLATE = readFile(new URL('./template.html', import.meta.url), 'utf8');

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const isHttpUrl = (u) => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };

/** Origen público: SITE_URL si está definido; si no, el host de la petición. */
export function siteOrigin(req) {
  const env = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (env) return env;
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

function head({ title, description, canonical, image, robots = 'index,follow', type = 'website', extra = '' }) {
  return [
    `  <title>${esc(title)}</title>`,
    `  <meta name="description" content="${esc(description)}">`,
    `  <meta name="robots" content="${robots}">`,
    canonical && `  <link rel="canonical" href="${esc(canonical)}">`,
    `  <meta property="og:site_name" content="${esc(SITE.name)}">`,
    `  <meta property="og:locale" content="es_ES">`,
    `  <meta property="og:type" content="${type}">`,
    `  <meta property="og:title" content="${esc(title)}">`,
    `  <meta property="og:description" content="${esc(description)}">`,
    canonical && `  <meta property="og:url" content="${esc(canonical)}">`,
    image && `  <meta property="og:image" content="${esc(image)}">`,
    `  <meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
    `  <meta name="twitter:title" content="${esc(title)}">`,
    `  <meta name="twitter:description" content="${esc(description)}">`,
    image && `  <meta name="twitter:image" content="${esc(image)}">`,
    extra,
  ].filter(Boolean).join('\n');
}

async function page(res, status, headHtml, appHtml, cache) {
  const html = (await TEMPLATE).replace('<!--HEAD-->', headHtml).replace('<!--APP-->', appHtml);
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.end(html);
}

function text(res, body, type) {
  res.statusCode = 200;
  res.setHeader('Content-Type', `${type}; charset=utf-8`);
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
  res.end(body);
}

const faqHtml = () => `
  <section class="section faq" aria-labelledby="preguntas">
    <h2 class="ink-title" id="preguntas">Preguntas frecuentes</h2>
    ${FAQ.map(({ q, a }) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>`;

// ---------- portada ----------
async function home(req, res) {
  const origin = siteOrigin(req);
  const boards = await publicBoards();
  const app = `
  <section class="hero"><div>
    <h1 class="ink-title">Pide sin pistas. Regala sin repetir.</h1>
    <p class="lead">${esc(HERO.lead)}</p>
  </div></section>
  <section class="band" aria-label="Cómo funciona"><div class="band-inner">
    ${STEPS.map((s) => `<div class="step"><b>${esc(s.title)}</b><p>${esc(s.text)}</p></div>`).join('')}
  </div></section>
  <section class="section" aria-labelledby="tableros">
    <h2 class="ink-title" id="tableros">Tableros públicos</h2>
    <ul>${boards.map((b) => `<li><a href="/u/${encodeURIComponent(b.username)}">Wishlist de ${esc(b.display_name)}</a></li>`).join('')}</ul>
  </section>
  <section class="santa-promo" aria-labelledby="amigo-invisible">
    <h2 class="ink-title" id="amigo-invisible">Amigo invisible online</h2>
    <p>Organiza el sorteo por WhatsApp y que cada uno vea la lista de deseos de quien le toca. <a href="/amigo-invisible">Organizar un amigo invisible</a></p>
  </section>${faqHtml()}`;
  const ld = jsonLd([
    { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: `${origin}/`, inLanguage: 'es-ES', description: SITE.description },
    { '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url: `${origin}/`, logo: `${origin}/apple-touch-icon.png` },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ]);
  return page(res, 200, head({
    title: `${SITE.name} · Lista de deseos para compartir y regalar sin repetir`,
    description: SITE.description,
    canonical: `${origin}/`,
    image: `${origin}/og.png`,
    extra: `  ${ld}`,
  }), app, 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
}

function publicBoards() {
  return all(`
    SELECT u.username, u.display_name, MAX(i.created_at) AS updated
    FROM users u JOIN items i ON i.user_id = u.id
    WHERE u.visibility = 'public'
    GROUP BY u.id ORDER BY updated DESC LIMIT 500`);
}

// ---------- lista ----------
async function wishlist(req, res, username, user) {
  const origin = siteOrigin(req);
  const owner = await get('SELECT id, username, display_name, visibility FROM users WHERE username = ?', [username]);
  const isOwner = Boolean(owner && user?.id === owner.id);
  if (!owner || (owner.visibility === 'private' && !isOwner)) {
    // 404 de verdad (no la portada con un 200): la app pinta «No está»
    return page(res, 404, head({
      title: `Lista no encontrada · ${SITE.name}`,
      description: 'Esta lista no existe o es privada.',
      robots: 'noindex,follow',
    }), '');
  }
  const items = await all(`
    SELECT i.url, i.title, i.image, i.price, i.store,
      (SELECT COUNT(*) FROM interests x WHERE x.item_id = i.id) AS interest_count
    FROM items i WHERE i.user_id = ? ORDER BY i.created_at DESC, i.id DESC`, [owner.id]);
  const name = owner.display_name;
  const canonical = `${origin}/u/${encodeURIComponent(owner.username)}`;
  const short = (t) => {
    const first = t.split(/\s[–|-]\s|,|\(/)[0].trim();
    return first.length <= 38 ? first : `${first.slice(0, 38).replace(/\s+\S*$/, '')}…`;
  };
  const titles = items.slice(0, 3).map((i) => short(i.title)).filter(Boolean);
  const description = items.length
    ? `${items.length} ${items.length === 1 ? 'deseo' : 'deseos'} de ${name}: ${titles.join(', ').replace(/…$/, '')}${items.length > 3 || /…$/.test(titles.at(-1) || '') ? '…' : '.'} Apúntate a regalar algo sin repetir y sin que lo sepa.`
    : `La lista de deseos de ${name} en ${SITE.name}. Todavía está vacía.`;
  const image = items.find((i) => isHttpUrl(i.image))?.image || `${origin}/og.png`;

  const app = `
  <section class="plate"><div class="plate-inner">
    <h1 class="ink-title"><span class="kick">Wishlist de</span> ${esc(name)}</h1>
    <p class="plate-meta">${items.length} ${items.length === 1 ? 'deseo' : 'deseos'}</p>
  </div></section>
  <section class="sheets" aria-label="Deseos">
    ${items.map((i) => {
      const link = affiliateUrl(i.url);
      const rel = /[?&]tag=/.test(link) ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
      return `<article class="sheet">
      ${isHttpUrl(i.image) ? `<img src="${esc(i.image)}" alt="${esc(i.title)}" loading="lazy" referrerpolicy="no-referrer" width="300" height="300">` : ''}
      <h3><a href="${esc(link)}" rel="${rel}" target="_blank">${esc(i.title)}</a></h3>
      <p>${esc(i.store || '')}${i.price ? ` · ${esc(i.price)}` : ''} · ${i.interest_count} ${i.interest_count === 1 ? 'persona quiere' : 'personas quieren'} regalarlo</p>
    </article>`;
    }).join('\n    ')}
  </section>`;

  const ld = owner.visibility === 'public' && items.length ? `  ${jsonLd({
    '@context': 'https://schema.org', '@type': 'ItemList', name: `Wishlist de ${name}`, url: canonical,
    numberOfItems: items.length,
    itemListElement: items.slice(0, 50).map((i, n) => ({ '@type': 'ListItem', position: n + 1, name: i.title, url: affiliateUrl(i.url), ...(isHttpUrl(i.image) ? { image: i.image } : {}) })),
  })}` : '';

  return page(res, 200, head({
    title: `Wishlist de ${name} · ${SITE.name}`,
    description,
    canonical,
    image,
    // Solo las listas públicas se indexan; las «con enlace» se comparten pero no salen en Google
    robots: owner.visibility === 'public' ? 'index,follow,max-image-preview:large' : 'noindex,nofollow',
    extra: ld,
  }), app, owner.visibility === 'public' && !user ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' : 'private, no-store');
}

// ---------- amigo invisible ----------
async function santaLanding(req, res) {
  const origin = siteOrigin(req);
  const canonical = `${origin}/amigo-invisible`;
  const app = `
  <section class="hero santa-hero"><div>
    <h1 class="ink-title">${esc(SANTA.title)}</h1>
    <p class="lead">${esc(SANTA.lead)}</p>
  </div></section>
  <section class="band" aria-label="Cómo funciona"><div class="band-inner four">
    ${SANTA.steps.map((st) => `<div class="step"><b>${esc(st.title)}</b><p>${esc(st.text)}</p></div>`).join('')}
  </div></section>
  <section class="section faq" aria-labelledby="preguntas">
    <h2 class="ink-title" id="preguntas">Preguntas frecuentes</h2>
    ${SANTA.faq.map(({ q, a }) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>`;
  const ld = jsonLd([
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: `${SANTA.title} · ${SITE.name}`, url: canonical,
      applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', inLanguage: 'es-ES',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, description: SANTA.lead },
    { '@context': 'https://schema.org', '@type': 'HowTo', name: 'Cómo hacer un amigo invisible online',
      step: SANTA.steps.map((st, i) => ({ '@type': 'HowToStep', position: i + 1, name: st.title, text: st.text })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: SANTA.faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ]);
  return page(res, 200, head({
    title: `Amigo invisible online gratis · Sorteo por WhatsApp con lista de deseos · ${SITE.name}`,
    description: 'Haz el sorteo del amigo invisible online y gratis: crea el grupo, comparte el enlace por WhatsApp y cada uno ve a quién le regala y su lista de deseos.',
    canonical,
    image: `${origin}/og.png`,
    extra: `  ${ld}`,
  }), app, 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
}

async function santaGroup(req, res, slug) {
  const origin = siteOrigin(req);
  const g = await get('SELECT name, drawn_at FROM groups WHERE slug = ?', [String(slug).slice(0, 20)]);
  if (!g) {
    return page(res, 404, head({ title: `Grupo no encontrado · ${SITE.name}`, description: 'Este amigo invisible no existe.', robots: 'noindex,follow' }), '');
  }
  // La invitación se ve bonita al compartirla, pero los grupos no se indexan
  return page(res, 200, head({
    title: `Amigo invisible «${g.name}» · ${SITE.name}`,
    description: g.drawn_at ? 'El sorteo ya está hecho: entra para ver a quién te ha tocado.' : 'Te han invitado a un amigo invisible. Únete, haz tu lista de deseos y espera al sorteo.',
    canonical: `${origin}/g/${encodeURIComponent(slug)}`,
    image: `${origin}/og.png`,
    robots: 'noindex,nofollow',
  }), `<section class="plate"><div class="plate-inner"><h1 class="ink-title"><span class="kick">Amigo invisible</span> ${esc(g.name)}</h1></div></section>`);
}

// ---------- privacidad ----------
async function privacy(req, res) {
  const origin = siteOrigin(req);
  const contact = (process.env.CONTACT_EMAIL || '').trim();
  const app = `
  <article class="section prose">
    <h1 class="ink-title">Privacidad</h1>
    <p>${esc(SITE.name)} es un proyecto personal sin ánimo de vigilarte. Esto es todo lo que guardamos y por qué.</p>
    <h2>Qué datos guardamos</h2>
    <ul>
      <li><b>Tu cuenta de Google:</b> nombre, email y foto de perfil, para identificarte. Tu email no se muestra a nadie.</li>
      <li><b>Tu lista:</b> los enlaces, nombres, precios, notas y su visibilidad (privada, con enlace o pública).</li>
      <li><b>A qué te has apuntado:</b> qué deseos quieres regalar. El dueño de la lista solo ve cuántas personas se han apuntado, nunca quién.</li>
      <li><b>Estadísticas de uso:</b> contamos visitas, veces que se comparte una lista y clics a las tiendas, sin cookies de seguimiento, sin guardar tu IP y sin identificarte.</li>
    </ul>
    <h2>Cookies</h2>
    <p>Solo usamos una cookie técnica (<code>sid</code>) para mantener tu sesión iniciada. No hay cookies de publicidad ni de analítica.</p>
    <h2>Enlaces de afiliado</h2>
    <p>Como Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables. Los enlaces de Amazon llevan nuestra etiqueta; al hacer clic, Amazon aplica su propia política de privacidad.</p>
    <h2>Dónde se guardan</h2>
    <p>La web se sirve desde Vercel y los datos se guardan en Turso. No vendemos ni cedemos tus datos a nadie.</p>
    <h2>Tus derechos</h2>
    <p>Puedes pedir una copia de tus datos o que borremos tu cuenta y tu lista${contact ? ` escribiendo a <a href="mailto:${esc(contact)}">${esc(contact)}</a>` : ''}.</p>
  </article>`;
  return page(res, 200, head({
    title: `Privacidad · ${SITE.name}`,
    description: `Qué datos guarda ${SITE.name}, para qué y cómo pedir que los borremos.`,
    canonical: `${origin}/privacidad`,
  }), app, 'public, max-age=0, s-maxage=3600');
}

// ---------- estadísticas (solo administradores: ADMIN_EMAILS) ----------
async function isAdmin(user) {
  const admins = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!user || !admins.length) return false;
  const row = await get('SELECT email FROM users WHERE id = ?', [user.id]);
  return Boolean(row?.email && admins.includes(row.email.toLowerCase()));
}

const LABELS = {
  view_home: 'Visitas a la portada', view_list: 'Visitas a listas', share: 'Compartidos',
  shop_click: 'Clics a tiendas', interest: 'Apuntados a regalar', item_added: 'Deseos añadidos',
  signup: 'Cuentas nuevas', login: 'Inicios de sesión', cta_click: 'Clics en «Haz tu lista»',
  view_santa: 'Visitas a amigo invisible', group_created: 'Grupos creados', group_joined: 'Uniones a grupos', group_drawn: 'Sorteos hechos',
};
const TYPES = Object.keys(LABELS);

function tableHtml(headers, rows) {
  return `<table class="stats-table"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.length ? rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${headers.length}">Sin datos todavía</td></tr>`}</tbody></table>`;
}

async function stats(req, res, user) {
  if (!(await isAdmin(user))) {
    return page(res, 404, head({ title: `No encontrado · ${SITE.name}`, description: 'No encontrado.', robots: 'noindex,nofollow' }), '');
  }
  const [totals, daily, lists, items, sources, people, viral] = await Promise.all([
    all(`SELECT type,
        SUM(created_at >= datetime('now', '-1 day')) AS d1,
        SUM(created_at >= datetime('now', '-7 days')) AS d7,
        SUM(created_at >= datetime('now', '-30 days')) AS d30,
        COUNT(*) AS total
      FROM events GROUP BY type`),
    all(`SELECT date(created_at) AS day, type, COUNT(*) AS n FROM events
      WHERE created_at >= datetime('now', '-14 days') GROUP BY day, type ORDER BY day DESC`),
    all(`SELECT u.username, u.display_name, u.visibility,
        SUM(e.type = 'view_list') AS views, SUM(e.type = 'share') AS shares,
        SUM(e.type = 'shop_click') AS clicks, SUM(e.type = 'interest') AS interests,
        SUM(e.type = 'signup') AS signups
      FROM events e JOIN users u ON u.id = e.list_id
      WHERE e.created_at >= datetime('now', '-30 days')
      GROUP BY u.id ORDER BY views DESC, shares DESC LIMIT 20`),
    all(`SELECT i.title, i.store, COUNT(*) AS clicks FROM events e JOIN items i ON i.id = e.item_id
      WHERE e.type = 'shop_click' AND e.created_at >= datetime('now', '-30 days')
      GROUP BY i.id ORDER BY clicks DESC LIMIT 15`),
    all(`SELECT COALESCE(source, 'directo') AS source, COUNT(*) AS n FROM events
      WHERE type IN ('view_home', 'view_list') AND created_at >= datetime('now', '-30 days')
      GROUP BY source ORDER BY n DESC LIMIT 15`),
    get(`SELECT COUNT(*) AS users,
        SUM(visibility = 'public') AS public, SUM(visibility = 'link') AS link, SUM(visibility = 'private') AS private,
        (SELECT COUNT(*) FROM items) AS items, (SELECT COUNT(*) FROM interests) AS interests
      FROM users`),
    get(`SELECT COUNT(*) AS total, SUM(list_id IS NOT NULL) AS from_list FROM events
      WHERE type = 'signup' AND created_at >= datetime('now', '-30 days')`),
  ]);
  const t = Object.fromEntries(totals.map((r) => [r.type, r]));
  const n = (v) => Number(v || 0).toLocaleString('es-ES');
  const days = [...new Set(daily.map((r) => r.day))];
  const cell = (day, type) => n(daily.find((r) => r.day === day && r.type === type)?.n);
  const vis = { public: 'Pública', link: 'Con enlace', private: 'Privada' };

  const app = `
  <section class="section stats">
    <h1 class="ink-title">Estadísticas</h1>
    <p>${n(people?.users)} cuentas · ${n(people?.items)} deseos · ${n(people?.interests)} apuntados ·
      listas: ${n(people?.public)} públicas, ${n(people?.link)} con enlace, ${n(people?.private)} privadas.
      Clics a Amazon u otras tiendas en 30 días: <b>${n(t.shop_click?.d30)}</b>.
      Altas en 30 días que llegaron desde la lista de otra persona: <b>${n(viral?.from_list)}</b> de ${n(viral?.total)}.</p>
    <h2>Resumen</h2>
    ${tableHtml(['', '24 h', '7 días', '30 días', 'Total'], TYPES.map((k) => [LABELS[k], n(t[k]?.d1), n(t[k]?.d7), n(t[k]?.d30), n(t[k]?.total)]))}
    <h2>Últimos 14 días</h2>
    ${tableHtml(['Día', 'Portada', 'Listas', 'Compartidos', 'Clics tienda', 'Apuntados', 'Altas'],
      days.map((d) => [d, cell(d, 'view_home'), cell(d, 'view_list'), cell(d, 'share'), cell(d, 'shop_click'), cell(d, 'interest'), cell(d, 'signup')]))}
    <h2>Listas más vistas (30 días)</h2>
    ${tableHtml(['Lista', 'Visibilidad', 'Visitas', 'Compartida', 'Clics tienda', 'Apuntados', 'Altas que trae'],
      lists.map((l) => [`<a href="/u/${encodeURIComponent(l.username)}">${esc(l.display_name)}</a>`, vis[l.visibility] || '', n(l.views), n(l.shares), n(l.clicks), n(l.interests), n(l.signups)]))}
    <h2>Productos con más clics (30 días)</h2>
    ${tableHtml(['Producto', 'Tienda', 'Clics'], items.map((i) => [esc(i.title.slice(0, 90)), esc(i.store || ''), n(i.clicks)]))}
    <h2>De dónde llegan (30 días)</h2>
    ${tableHtml(['Origen', 'Visitas'], sources.map((r) => [esc(r.source), n(r.n)]))}
  </section>`;
  return page(res, 200, head({ title: `Estadísticas · ${SITE.name}`, description: 'Estadísticas internas.', robots: 'noindex,nofollow' }), app);
}

// ---------- robots, sitemap, llms ----------
function robots(req, res) {
  const origin = siteOrigin(req);
  text(res, `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /stats\n\nSitemap: ${origin}/sitemap.xml\n`, 'text/plain');
}

async function sitemap(req, res) {
  const origin = siteOrigin(req);
  const boards = await publicBoards();
  const day = (d) => String(d || '').slice(0, 10);
  const urls = [
    `<url><loc>${origin}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${origin}/amigo-invisible</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${origin}/privacidad</loc><changefreq>yearly</changefreq><priority>0.2</priority></url>`,
    ...boards.map((b) => `<url><loc>${origin}/u/${encodeURIComponent(b.username)}</loc>${day(b.updated) ? `<lastmod>${day(b.updated)}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>0.6</priority></url>`),
  ];
  text(res, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, 'application/xml');
}

function llms(req, res) {
  const origin = siteOrigin(req);
  text(res, `# ${SITE.name}

> ${SITE.description}

${SITE.name} (${origin}) es una web gratuita en español para crear listas de deseos y compartirlas. Cada persona tiene una lista («Wishlist de {nombre}», en ${origin}/u/{usuario}). Quien la ve puede apuntarse a regalar un deseo; el dueño solo ve cuántas personas se han apuntado, nunca quién, para mantener la sorpresa y no repetir regalos.

## Cómo funciona
${STEPS.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`).join('\n')}

## Preguntas frecuentes
${FAQ.map(({ q, a }) => `- ${q} ${a}`).join('\n')}

## Enlaces
- [Portada](${origin}/)
- [Amigo invisible online gratis](${origin}/amigo-invisible): ${SANTA.lead}
- [Privacidad](${origin}/privacidad)
- [Sitemap con las listas públicas](${origin}/sitemap.xml)
`, 'text/markdown');
}

/**
 * Atiende una página. Devuelve false si la ruta no es una página del servidor.
 * `user` es la sesión actual (o null).
 */
export async function renderPage(req, res, pathname, user) {
  if (pathname === '/' || pathname === '/index.html') { await home(req, res); return true; }
  const m = pathname.match(/^\/u\/([^/]+)\/?$/);
  if (m) {
    let username;
    try { username = decodeURIComponent(m[1]); } catch { username = m[1]; }
    await wishlist(req, res, username, user);
    return true;
  }
  if (pathname === '/privacidad') { await privacy(req, res); return true; }
  if (pathname === '/amigo-invisible') { await santaLanding(req, res); return true; }
  const gm = pathname.match(/^\/g\/([a-z0-9]+)\/?$/);
  if (gm) { await santaGroup(req, res, gm[1]); return true; }
  if (pathname === '/stats') { await stats(req, res, user); return true; }
  if (pathname === '/robots.txt') { robots(req, res); return true; }
  if (pathname === '/sitemap.xml') { await sitemap(req, res); return true; }
  if (pathname === '/llms.txt') { llms(req, res); return true; }
  return false;
}
