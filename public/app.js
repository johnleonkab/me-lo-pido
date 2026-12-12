// Me lo pido — cliente (sin framework)
import { SITE, HERO, STEPS, FAQ } from '/content.js';

// ---------- estado y utilidades ----------
const state = { user: null };
const $app = document.getElementById('app');
const $nav = document.getElementById('nav');

/** Crea elementos sin innerHTML (todo el texto va como textContent → sin XSS). */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

// Iconos dibujados a mano: un solo trazo, mismo grosor
const ICONS = {
  out: 'M9 5h10v10M19 5 6 18',
  share: 'M12 15V4M7 9l5-5 5 5M5 13v7h14v-7',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5 10 17 19 7',
  arrow: 'M4 12h15M13 6l6 6-6 6',
  chat: 'M4 5h16v11H9l-5 4zM8 10h8',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICONS[name]);
  svg.append(p);
  return svg;
}

/** Titular en dos tintas: la rosa va desregistrada por detrás. */
const overprint = (text, cls = '') => h('span', { class: `overprint ${cls}`, 'data-ink': text }, text);

/** Formas recortadas de la tirada. */
const shape = (kind, style = '') => h('i', { class: `shape ${kind}`, style, 'aria-hidden': 'true' });

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Algo ha fallado. Prueba otra vez.'), { status: res.status });
  return data;
}

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

const safeUrl = (u) => { try { return /^https?:$/.test(new URL(u).protocol) ? u : null; } catch { return null; } };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const myListPath = () => `/u/${encodeURIComponent(state.user.username)}`;

const VISIBILITY = {
  private: { label: 'Privada', help: 'Solo la ves tú.' },
  link: { label: 'Con enlace', help: 'La ve quien tenga el enlace. No sale en la portada.' },
  public: { label: 'Pública', help: 'Sale en la portada y la puede ver cualquiera.' },
};

// ---------- navegación ----------
function navigate(path) {
  history.pushState({}, '', path);
  render();
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]');
  if (a && !e.metaKey && !e.ctrlKey && a.origin === location.origin) {
    e.preventDefault(); navigate(a.pathname);
  }
});
window.addEventListener('popstate', render);

// Clic hacia una tienda desde una lámina (también con la rueda del ratón)
for (const type of ['click', 'auxclick']) {
  document.addEventListener(type, (e) => {
    const a = e.target.closest('.sheet a[target="_blank"]');
    const sheetEl = a?.closest('[data-item]');
    const m = location.pathname.match(/^\/u\/([^/]+)/);
    if (!sheetEl || !m) return;
    let list = m[1];
    try { list = decodeURIComponent(list); } catch { /* */ }
    track('shop_click', { list, item: Number(sheetEl.dataset.item) });
  });
}

function renderNav() {
  $nav.replaceChildren();
  if (state.user) {
    $nav.append(
      h('a', { class: 'who', href: myListPath(), 'data-link': '' },
        safeUrl(state.user.avatar) && h('img', { class: 'avatar', src: state.user.avatar, alt: '', referrerPolicy: 'no-referrer' }),
        h('span', { class: 'name' }, 'Mi lista')),
      h('button', { class: 'text-btn', onclick: logout }, 'Salir'),
    );
  } else {
    $nav.append(h('button', { class: 'btn line small', onclick: () => openAuth() }, 'Entrar'));
  }
}

// ---------- estadísticas (sin cookies: solo el tipo de evento) ----------
// Origen de la visita: ?ref= / ?utm_source= o la web de la que viene (nunca la propia)
const SOURCE = (() => {
  const q = new URLSearchParams(location.search);
  const tagged = q.get('ref') || q.get('utm_source');
  if (tagged) return tagged.slice(0, 40);
  try {
    const host = document.referrer && new URL(document.referrer).hostname.replace(/^www\./, '');
    return host && host !== location.hostname ? host : null;
  } catch { return null; }
})();
function track(type, data = {}) {
  const body = JSON.stringify({ type, source: SOURCE, ...data });
  try {
    if (navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' }))) return;
  } catch { /* sin beacon */ }
  fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}

// Páginas que pinta solo el servidor (texto fijo): la app no las toca
const SERVER_ONLY = new Set(['/privacidad', '/stats']);
let firstRender = true;

async function render() {
  renderNav();
  if (SERVER_ONLY.has(location.pathname)) return;
  const m = location.pathname.match(/^\/u\/([^/]+)\/?$/);
  if (!firstRender) window.scrollTo({ top: 0 });
  firstRender = false;
  if (m) {
    let username;
    try { username = decodeURIComponent(m[1]); } catch { username = m[1]; }
    return renderWishlist(username);
  }
  return renderHome();
}

// ---------- portada ----------
async function renderHome() {
  document.title = `${SITE.name} · Lista de deseos para compartir y regalar sin repetir`;
  track('view_home');
  const cta = state.user
    ? h('a', { class: 'btn pink', href: myListPath(), 'data-link': '' }, 'Ir a mi lista', icon('arrow'))
    : h('button', { class: 'btn pink', onclick: () => openAuth() }, 'Crear mi lista', icon('arrow'));

  const boards = h('div', { class: 'boards' });
  const publicSection = h('section', { class: 'section', 'aria-labelledby': 'tableros' },
    h('div', { class: 'section-head' },
      h('h2', { class: 'ink-title', id: 'tableros' }, overprint('Tableros públicos')),
      h('p', {}, 'Listas que sus dueños han decidido publicar. Las demás solo se ven con su enlace.')),
    boards);

  $app.replaceChildren(
    h('section', { class: 'hero' },
      h('div', {},
        h('h1', { class: 'ink-title' },
          h('span', { class: 'line' }, overprint('Pide')),
          h('span', { class: 'line pink-ink' }, 'sin pistas.'),
          h('span', { class: 'line' }, overprint('Regala')),
          h('span', { class: 'line pink-ink' }, 'sin repetir.')),
        h('p', { class: 'lead' }, HERO.lead),
        h('div', { class: 'actions' }, cta,
          h('a', { class: 'text-btn', href: '#tableros' }, 'Ver tableros públicos'))),
      specimen()),
    h('section', { class: 'band inked', 'aria-label': 'Cómo funciona' },
      h('div', { class: 'band-inner' },
        STEPS.map((st) => h('div', { class: 'step' }, h('b', {}, st.title), h('p', {}, st.text))))),
    publicSection,
    h('section', { class: 'section faq', 'aria-labelledby': 'preguntas' },
      h('h2', { class: 'ink-title', id: 'preguntas' }, overprint('Preguntas frecuentes')),
      FAQ.map(({ q, a }) => h('details', {}, h('summary', {}, q), h('p', {}, a)))),
  );

  try {
    const { wishlists } = await api('/api/wishlists');
    if (!wishlists.length) {
      boards.replaceWith(h('div', { class: 'empty' }, shape('sun'),
        h('h2', { class: 'ink-title' }, overprint('Aún no hay tableros')),
        h('p', {}, 'Cuando alguien publique su lista, aparecerá aquí. La tuya también puede: elige «Pública» en tu lista.')));
      return;
    }
    for (const w of wishlists) {
      boards.append(h('a', { class: 'board', href: `/u/${encodeURIComponent(w.username)}`, 'data-link': '' },
        h('div', { class: 'cover' }, cover(w.cover)),
        h('h3', {}, `Wishlist de ${w.display_name}`),
        h('div', { class: 'meta' }, `${plural(w.items, 'deseo', 'deseos')} · ${plural(w.interests, 'apuntado', 'apuntados')}`)));
    }
  } catch (err) { boards.replaceChildren(h('p', { class: 'error' }, err.message)); }
}

/** Ejemplo ilustrativo del mecanismo (datos de muestra). */
function specimen() {
  const tally = h('div', { class: 'tally has' }, h('span', { class: 'n' }, '3'), 'personas quieren regalarlo');
  return h('div', { class: 'specimen', 'aria-hidden': 'true' },
    shape('sun'), shape('wedge'),
    h('article', { class: 'sheet' },
      h('div', { class: 'pic' }, giftArt()),
      h('div', { class: 'sheet-body' },
        h('div', { class: 'sheet-top' }, h('span', { class: 'store' }, 'Cualquier tienda')),
        h('h3', {}, 'Lo que te haga ilusión'),
        tally)),
    h('span', { class: 'specimen-tag' }, 'Ejemplo'));
}

/** Ilustración del ejemplo: un regalo impreso en tres tintas que se solapan. */
function giftArt() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('class', 'gift');
  svg.setAttribute('aria-hidden', 'true');
  const parts = [
    ['rect', { x: 16, y: 50, width: 88, height: 60, fill: '#ffd22a' }],
    ['rect', { x: 10, y: 36, width: 100, height: 20, fill: '#ff3ea5' }],
    ['rect', { x: 52, y: 36, width: 18, height: 74, fill: '#1e4fff' }],
    ['path', { d: 'M61 36c-6-14-26-22-30-12-3 8 14 12 30 12zm0 0c6-14 26-22 30-12 3 8-14 12-30 12z', fill: 'none', stroke: '#1e4fff', 'stroke-width': 7, 'stroke-linejoin': 'round' }],
  ];
  for (const [tag, attrs] of parts) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.setAttribute('class', 'ink');
    svg.append(el);
  }
  return svg;
}

const formatPrice = (p) => (/^\d+([.,]\d+)?$/.test(String(p).trim()) ? `${String(p).trim()} €` : String(p).replace(/\s*€/, ' €'));

function placeholder() {
  return h('div', { class: 'placeholder', 'aria-hidden': 'true' }, shape('sun'), shape('peak'));
}

function cover(src) {
  if (!safeUrl(src)) return placeholder();
  const img = h('img', { src, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' });
  img.addEventListener('error', () => img.replaceWith(placeholder()));
  return img;
}

// ---------- tablero de una lista ----------
async function renderWishlist(username) {
  // En la primera carga el servidor ya pintó la lista: se deja hasta tener los datos
  if (!$app.querySelector('.plate')) $app.replaceChildren(h('p', { class: 'loading' }, 'Imprimiendo…'));
  let data;
  try { data = await api(`/api/wishlists/${encodeURIComponent(username)}`); }
  catch (err) {
    document.title = 'Lista no encontrada · Me lo pido';
    $app.replaceChildren(h('div', { class: 'empty' }, shape('sun'),
      h('h2', { class: 'ink-title' }, overprint('No está')),
      h('p', {}, `${err.message} Si te han pasado el enlace, pide que la cambien a «Con enlace».`),
      h('p', {}, h('a', { href: '/', 'data-link': '' }, 'Volver a la portada'))));
    return;
  }
  const { owner, isOwner, items } = data;
  if (!isOwner) {
    track('view_list', { list: owner.username });
    // Si se da de alta después, sabremos qué lista le trajo
    try { sessionStorage.setItem('from', owner.username); } catch { /* */ }
  }
  let visibility = data.visibility;
  document.title = `Wishlist de ${owner.display_name} · Me lo pido`;

  const interested = items.reduce((n, i) => n + (i.interest_count > 0 ? 1 : 0), 0);
  const plate = h('section', { class: 'plate inked' },
    shape('sun'), shape('peak'),
    h('div', { class: 'plate-inner' },
      h('h1', { class: `ink-title${owner.display_name.length > 14 ? ' xlong' : owner.display_name.length > 8 ? ' long' : ''}` },
        h('span', { class: 'kick' }, 'Wishlist de'),
        overprint(owner.display_name)),
      h('div', { class: 'plate-meta' },
        h('span', { class: 'count' }, `${plural(items.length, 'deseo', 'deseos')} · ${interested} con gente apuntada`),
        h('button', { class: 'btn small pink', onclick: (e) => share(owner, () => visibility, isOwner, 'whatsapp', e.currentTarget) }, icon('chat'), 'WhatsApp'),
        h('button', { class: 'btn small line', onclick: (e) => share(owner, () => visibility, isOwner, 'native', e.currentTarget) }, icon('share'), 'Compartir'))));

  const children = [plate];
  if (isOwner) {
    // Cómo le va a tu lista (últimos 30 días)
    const statsLine = h('p', { class: 'owner-stats' });
    plate.querySelector('.plate-meta').after(statsLine);
    api('/api/me/stats').then((st) => {
      statsLine.textContent = `Últimos 30 días: ${plural(st.views, 'visita', 'visitas')} · compartida ${plural(st.shares, 'vez', 'veces')} · ${plural(st.clicks, 'clic', 'clics')} a tiendas`;
    }).catch(() => statsLine.remove());
    children.push(h('section', { class: 'tools', 'aria-label': 'Tu lista' },
      visibilityTool(visibility, (v) => { visibility = v; }),
      addTool(() => renderWishlist(username))));
  }

  if (!items.length) {
    children.push(h('div', { class: 'empty' }, shape('sun'),
      h('h2', { class: 'ink-title' }, overprint(isOwner ? 'Tu lista está en blanco' : 'Todavía nada')),
      h('p', {}, isOwner
        ? 'Pega arriba el enlace de algo que te haga ilusión. Funciona con casi cualquier tienda.'
        : `${owner.display_name} todavía no ha añadido ningún deseo.`)));
  } else {
    children.push(h('section', { class: 'sheets', 'aria-label': 'Deseos' },
      items.map((it) => sheet(it, isOwner, () => renderWishlist(username)))));
  }
  if (!isOwner) children.push(ownListCta(owner));
  // Para poder sincronizar el selector cuando se comparte una lista privada
  plate.syncVisibility = (v) => {
    visibility = v;
    const input = document.querySelector(`.vis input[value="${v}"]`);
    if (input) input.checked = true;
  };
  $app.replaceChildren(...children);
}

function visibilityTool(current, onChange) {
  const help = h('p', {}, VISIBILITY[current]?.help || '');
  const group = h('div', { class: 'vis', role: 'radiogroup', 'aria-label': 'Quién puede ver tu lista' });
  for (const [value, { label, help: text }] of Object.entries(VISIBILITY)) {
    const input = h('input', { type: 'radio', name: 'visibility', value, checked: value === current });
    input.addEventListener('change', async () => {
      const prev = current;
      help.textContent = text;
      try {
        await api('/api/me/visibility', { method: 'POST', body: { visibility: value } });
        current = value; onChange(value);
        toast(value === 'private' ? 'Ahora tu lista es privada.' : value === 'link' ? 'Ahora la ve quien tenga el enlace.' : 'Tu lista sale en la portada.');
      } catch (err) {
        toast(err.message);
        group.querySelector(`input[value="${prev}"]`).checked = true;
        help.textContent = VISIBILITY[prev].help;
      }
    });
    group.append(h('label', {}, input, h('span', {}, h('b', {}, label), h('small', {}, text))));
  }
  return h('div', { class: 'tool' }, h('h2', {}, 'Quién la ve'), help, group);
}

function sheet(it, isOwner, refresh) {
  const link = safeUrl(it.url);
  const tally = h('div', { class: 'tally' });
  const paintTally = (n, bump) => {
    tally.classList.toggle('has', n > 0);
    tally.classList.toggle('bump', Boolean(bump));
    tally.replaceChildren(h('span', { class: 'n' }, String(n)),
      n === 0 ? 'Nadie se ha apuntado' : n === 1 ? 'persona quiere regalarlo' : 'personas quieren regalarlo');
  };
  paintTally(it.interest_count);

  // Los enlaces de Amazon llevan nuestra etiqueta de afiliado: se marcan como patrocinados
  const rel = /[?&]tag=/.test(link || '') ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
  const shop = link && h('a', { class: 'shop', href: link, target: '_blank', rel },
    'Ver en la tienda', icon('out'));
  const actions = h('div', { class: 'sheet-actions' });

  if (isOwner) {
    const askRemove = () => {
      const no = h('button', { class: 'text-btn', type: 'button' }, 'No');
      const yes = h('button', { class: 'btn small pink', type: 'button' }, 'Sí, quitar');
      const box = h('div', { class: 'confirm', role: 'group', 'aria-label': 'Confirmar' }, '¿Quitar este deseo?', yes, no);
      no.addEventListener('click', () => { box.replaceWith(row); row.querySelector('.text-btn').focus(); });
      yes.addEventListener('click', async () => {
        yes.disabled = true;
        try { await api(`/api/items/${it.id}`, { method: 'DELETE' }); toast('Deseo quitado.'); refresh(); }
        catch (err) { toast(err.message); yes.disabled = false; }
      });
      row.replaceWith(box); yes.focus();
    };
    const row = h('div', { class: 'owner-row' }, shop || '', h('button', { class: 'text-btn', type: 'button', onclick: askRemove }, 'Quitar'));
    actions.append(row);
  } else {
    const btn = h('button', { class: 'btn small' });
    const paint = (mine) => {
      btn.className = mine ? 'btn small line' : 'btn small';
      btn.replaceChildren(...(mine ? [icon('check'), 'Te apuntaste'] : ['Me apunto']));
      btn.setAttribute('aria-pressed', String(Boolean(mine)));
      btn.title = mine ? 'Pulsa para desapuntarte' : 'Di que quieres regalarlo';
    };
    paint(it.mine);
    btn.addEventListener('click', async () => {
      if (!state.user) {
        // Tras entrar, se le apunta directamente (si no lo estaba ya) y se recarga el tablero
        return openAuth('Entra con Google para apuntarte. Nadie verá quién eres, solo cuántos sois.', async () => {
          try {
            const m = location.pathname.match(/^\/u\/([^/]+)/);
            const { items } = await api(`/api/wishlists/${m[1]}`);
            const fresh = items.find((x) => x.id === it.id);
            if (fresh && !fresh.mine) {
              await api(`/api/items/${it.id}/interest`, { method: 'POST' });
            }
          } catch (err) { toast(err.message); }
          await render();
          nudgeOwnList();
        });
      }
      btn.disabled = true;
      try {
        const r = await api(`/api/items/${it.id}/interest`, { method: 'POST' });
        it.mine = r.mine; paint(r.mine); paintTally(r.interest_count, true);
        if (r.mine) nudgeOwnList(); else toast('Te has desapuntado.');
      } catch (err) { toast(err.message); }
      finally { btn.disabled = false; }
    });
    actions.append(btn, shop || '');
  }

  const pic = h('div', { class: 'pic' }, cover(it.image));
  return h('article', { class: 'sheet', 'data-item': it.id },
    link ? h('a', { href: link, target: '_blank', rel, tabIndex: -1, 'aria-hidden': 'true' }, pic) : pic,
    h('div', { class: 'sheet-body' },
      h('div', { class: 'sheet-top' },
        h('span', { class: 'store' }, it.store || 'Tienda'),
        it.price && h('span', { class: 'price' }, formatPrice(it.price))),
      h('h3', {}, link ? h('a', { href: link, target: '_blank', rel }, it.title) : it.title),
      it.note && h('p', { class: 'note' }, it.note),
      tally,
      actions));
}

function addTool(onSaved) {
  const urlInput = h('input', { type: 'url', placeholder: 'https://www.amazon.es/…', required: true, name: 'url', 'aria-label': 'Enlace del producto' });
  const btn = h('button', { class: 'btn', type: 'submit' }, icon('plus'), 'Añadir');
  const err = h('p', { class: 'error', role: 'alert' });
  const draftBox = h('div');

  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      err.textContent = ''; btn.disabled = true; btn.lastChild.textContent = 'Leyendo…';
      try {
        const { preview } = await api('/api/preview', { method: 'POST', body: { url: urlInput.value.trim() } });
        showDraft(preview);
      } catch (ex) { err.textContent = ex.message; }
      finally { btn.disabled = false; btn.lastChild.textContent = 'Añadir'; }
    },
  }, h('div', { class: 'field' }, urlInput, btn), err);

  function showDraft(p) {
    const title = h('input', { type: 'text', value: p.title || '', placeholder: 'Nombre del regalo', required: true, maxLength: 300 });
    const price = h('input', { type: 'text', value: p.price || '', placeholder: '29,99 €', maxLength: 40 });
    const store = h('input', { type: 'text', value: p.store || '', placeholder: 'Tienda', maxLength: 60 });
    const note = h('input', { type: 'text', placeholder: 'Talla M, color azul… (opcional)', maxLength: 300 });
    const image = h('input', { type: 'url', value: p.image || '', placeholder: 'https://… (opcional)', maxLength: 2000 });
    const pic = h('div', { class: 'pic' }, cover(p.image));
    image.addEventListener('change', () => pic.replaceChildren(cover(image.value.trim())));
    const save = h('button', { class: 'btn pink', type: 'submit' }, 'Guardar en mi lista');
    const perr = h('p', { class: 'error', role: 'alert' });
    const dform = h('form', {
      class: 'draft',
      onsubmit: async (e) => {
        e.preventDefault(); save.disabled = true; perr.textContent = '';
        try {
          await api('/api/items', { method: 'POST', body: {
            url: p.url, title: title.value, price: price.value, store: store.value, note: note.value, image: image.value.trim() || null,
          } });
          toast('Añadido a tu lista.');
          onSaved();
        } catch (ex) { perr.textContent = ex.message; save.disabled = false; }
      },
    },
      pic,
      h('div', {},
        (p.blocked || !p.title) && h('p', { class: 'hint' }, p.title
          ? 'La tienda no nos deja leer la página. Hemos sacado el nombre del enlace: revísalo y, si quieres foto, pega el enlace de la imagen (clic derecho en la foto, «Copiar dirección de imagen»).'
          : 'La tienda no nos deja leer la página: escribe tú el nombre y, si quieres, pega el enlace de la imagen.'),
        h('label', { class: 'lab' }, 'Nombre', title),
        h('div', { class: 'two' }, h('label', { class: 'lab' }, 'Precio', price), h('label', { class: 'lab' }, 'Tienda', store)),
        h('label', { class: 'lab' }, 'Nota para quien te lo regale', note),
        !p.image && h('label', { class: 'lab' }, 'Enlace de la imagen', image),
        perr,
        h('div', { class: 'row' },
          h('button', { class: 'text-btn', type: 'button', onclick: () => draftBox.replaceChildren() }, 'Cancelar'),
          save)));
    draftBox.replaceChildren(dform);
    title.focus();
  }

  return h('div', { class: 'tool' },
    h('h2', {}, 'Añade un deseo'),
    h('p', {}, 'Pega el enlace de cualquier tienda online.'),
    form, draftBox);
}

// ---------- compartir ----------
function shareText(owner, isOwner, url) {
  return isOwner
    ? `Así no me regaláis nada repetido 😅 Esta es mi lista de deseos: ${url}`
    : `Esta es la lista de deseos de ${owner.display_name}. Si le vas a regalar algo, apúntate y así no repetimos: ${url}`;
}

/**
 * Comparte la lista por WhatsApp o con el menú del sistema. Si es tu lista y es privada,
 * primero pregunta si la hacemos «Con enlace» (si no, nadie podría abrirla).
 */
async function share(owner, getVisibility, isOwner, method, button) {
  const base = `${location.origin}/u/${encodeURIComponent(owner.username)}`;
  const url = method === 'whatsapp' ? `${base}?ref=whatsapp` : base;
  const go = async () => {
    track('share', { list: owner.username, source: `${method}${isOwner ? '' : '-visita'}` });
    if (method === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText(owner, isOwner, url))}`, '_blank', 'noopener');
      return;
    }
    if (navigator.share) {
      try { await navigator.share({ title: `Wishlist de ${owner.display_name}`, text: shareText(owner, isOwner, '').trim(), url }); return; }
      catch (err) { if (err?.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); toast('Enlace copiado.'); }
    catch { toast(`Copia este enlace: ${url}`); }
  };

  if (!isOwner || getVisibility() !== 'private') return go();

  // Lista privada: confirmación en línea, sin diálogos del navegador
  const meta = button.closest('.plate-meta');
  if (meta.querySelector('.confirm')) return;
  const yes = h('button', { class: 'btn small yes', type: 'button' }, 'Sí, compartir');
  const no = h('button', { class: 'text-btn', type: 'button' }, 'Ahora no');
  const box = h('div', { class: 'confirm share-confirm', role: 'group', 'aria-label': 'Hacer la lista visible con enlace' },
    'Tu lista es privada. ¿La hacemos «Con enlace» para que puedan abrirla?', yes, no);
  meta.append(box); yes.focus();
  no.addEventListener('click', () => box.remove());
  yes.addEventListener('click', () => {
    box.remove();
    go(); // primero, mientras dura el gesto del clic (si no, el navegador bloquea la ventana)
    api('/api/me/visibility', { method: 'POST', body: { visibility: 'link' } })
      .then(() => { meta.closest('.plate').syncVisibility?.('link'); toast('Tu lista ahora se ve con el enlace.'); })
      .catch((err) => toast(err.message));
  });
}

// ---------- crecer: cada lista invita a hacer la tuya ----------
function startOwnList(where) {
  track('cta_click', { source: where });
  if (state.user) return navigate(myListPath());
  openAuth('Entra con Google y tendrás tu lista en un momento. Es gratis.');
}

function ownListCta(owner) {
  const mine = state.user;
  const empty = mine && !Number(mine.item_count);
  return h('section', { class: 'own-cta inked', 'aria-labelledby': 'tu-lista' },
    shape('sun'),
    h('div', { class: 'own-cta-inner' },
      h('h2', { class: 'ink-title', id: 'tu-lista' }, overprint(mine && !empty ? 'Tu lista te espera' : '¿Y tú qué quieres?')),
      h('p', {}, mine && !empty
        ? `Pásasela a ${owner.display_name} y a quien te vaya a regalar algo.`
        : 'Haz tu lista en un minuto con enlaces de cualquier tienda y pásasela a quien te vaya a regalar. Es gratis.'),
      h('button', { class: 'btn pink', type: 'button', onclick: () => startOwnList('fin-lista') },
        mine && !empty ? 'Ir a mi lista' : 'Hacer mi lista', icon('arrow'))));
}

/** Tras apuntarse a regalar: si aún no tienes lista con deseos, te la sugerimos. */
function nudgeOwnList() {
  if (state.user && Number(state.user.item_count) > 0) return;
  if (document.querySelector('.nudge')) return;
  const close = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Cerrar' });
  close.append(icon('plus'));
  const bar = h('aside', { class: 'nudge', role: 'complementary', 'aria-label': 'Haz tu lista' },
    h('p', {}, h('b', {}, 'Apuntado. '), '¿Y a ti qué te gustaría que te regalaran?'),
    h('button', { class: 'btn small pink', type: 'button', onclick: () => { bar.remove(); startOwnList('tras-apuntarse'); } }, 'Hacer mi lista'),
    close);
  close.addEventListener('click', () => bar.remove());
  document.body.append(bar);
  requestAnimationFrame(() => bar.classList.add('show'));
}

// ---------- acceso (Sign in with Google, SDK en el cliente) ----------
const dialog = document.getElementById('auth-dialog');
const DEFAULT_REASON = document.getElementById('auth-reason').textContent;
let afterAuth = null;
let googleReady = null; // promesa: SDK cargado e inicializado con nuestro client ID

function loadGoogle() {
  googleReady ??= (async () => {
    const { googleClientId } = await api('/api/config');
    if (!googleClientId) throw new Error('El acceso con Google aún no está configurado.');
    // El script de Google carga en async: esperamos a que exista window.google
    for (let i = 0; !window.google?.accounts?.id; i++) {
      if (i > 100) throw new Error('No se pudo cargar Google. ¿Hay algún bloqueador activo?');
      await new Promise((r) => setTimeout(r, 100));
    }
    google.accounts.id.initialize({
      client_id: googleClientId,
      callback: onGoogleCredential,
      ux_mode: 'popup',
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    return google.accounts.id;
  })();
  googleReady.catch(() => { googleReady = null; });
  return googleReady;
}

async function onGoogleCredential({ credential }) {
  const err = document.getElementById('auth-error');
  err.textContent = '';
  try {
    let from = null;
    try { from = sessionStorage.getItem('from'); } catch { /* */ }
    const { user, isNew } = await api('/api/auth/google', { method: 'POST', body: { credential, from } });
    state.user = user;
    const fn = afterAuth; // se guarda antes de cerrar: al cerrar el diálogo se limpia
    afterAuth = null;
    dialog.close();
    toast(isNew ? `Hola, ${user.display_name}. Tu lista está creada y es privada.` : `Hola de nuevo, ${user.display_name}.`);
    if (fn) fn();
    else if (isNew) navigate(myListPath());
    else render();
  } catch (ex) {
    err.textContent = ex.message;
  }
}

async function openAuth(reason = '', then = null) {
  afterAuth = then;
  document.getElementById('auth-reason').textContent = reason || DEFAULT_REASON;
  const err = document.getElementById('auth-error');
  const slot = document.getElementById('google-btn');
  err.textContent = '';
  slot.replaceChildren(h('span', {}, 'Cargando Google…'));
  dialog.showModal();
  try {
    const gid = await loadGoogle();
    slot.replaceChildren();
    gid.renderButton(slot, {
      type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular',
      text: 'continue_with', logo_alignment: 'left', locale: 'es', width: 300,
    });
  } catch (ex) {
    slot.replaceChildren();
    err.textContent = ex.message;
  }
}

dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { afterAuth = null; });

async function logout() {
  await api('/api/logout', { method: 'POST' }).catch(() => {});
  window.google?.accounts?.id?.disableAutoSelect();
  state.user = null;
  toast('Sesión cerrada.');
  render();
}

// ---------- arranque ----------
(async () => {
  try { state.user = (await api('/api/me')).user; } catch { /* sin sesión */ }
  render();
})();
