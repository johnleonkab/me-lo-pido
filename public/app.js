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

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Algo ha fallado'), { status: res.status });
  return data;
}

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

const safeUrl = (u) => { try { return /^https?:$/.test(new URL(u).protocol) ? u : null; } catch { return null; } };

function daysToChristmas() {
  const now = new Date();
  let xmas = new Date(now.getFullYear(), 11, 25);
  if (now > new Date(now.getFullYear(), 11, 25, 23, 59)) xmas = new Date(now.getFullYear() + 1, 11, 25);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((xmas - today) / 864e5);
}
function countdownText() {
  const d = daysToChristmas();
  return d === 0 ? '¡Feliz Navidad! 🎅' : d === 1 ? 'Falta 1 día para Navidad' : `Faltan ${d} días para Navidad`;
}

function interestText(n) {
  if (!n) return 'Nadie se ha apuntado todavía';
  return n === 1 ? '1 persona quiere regalarlo' : `${n} personas quieren regalarlo`;
}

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

function renderNav() {
  $nav.replaceChildren();
  if (state.user) {
    $nav.append(
      safeUrl(state.user.avatar) && h('img', { class: 'avatar', src: state.user.avatar, alt: '', referrerPolicy: 'no-referrer' }),
      h('span', { class: 'hello' }, `Hola, ${state.user.display_name} 👋`),
      h('a', { class: 'btn btn-gold btn-sm', href: `/u/${encodeURIComponent(state.user.username)}`, 'data-link': '' }, '🎁 Mi wishlist'),
      h('button', { class: 'btn btn-ghost btn-sm', onclick: logout }, 'Salir'),
    );
  } else {
    $nav.append(
      h('button', { class: 'btn btn-primary btn-sm', onclick: () => openAuth() }, 'Entrar con Google'),
    );
  }
}

async function render() {
  renderNav();
  document.getElementById('countdown-footer').textContent = countdownText();
  const m = location.pathname.match(/^\/u\/([^/]+)\/?$/);
  window.scrollTo({ top: 0 });
  if (m) return renderWishlist(decodeURIComponent(m[1]));
  return renderHome();
}

// ---------- portada ----------
async function renderHome() {
  document.title = 'Me lo pido 🎁 Tu lista de regalos de Navidad';
  const cta = state.user
    ? h('a', { class: 'btn btn-primary', href: `/u/${encodeURIComponent(state.user.username)}`, 'data-link': '' }, '🎁 Ir a mi wishlist')
    : h('button', { class: 'btn btn-primary', onclick: () => openAuth() }, '🎁 Crear mi wishlist');

  const boards = h('div', { class: 'boards' }, h('p', { class: 'loading' }, 'Cargando…'));
  $app.replaceChildren(
    h('section', { class: 'hero' },
      h('div', { class: 'countdown' }, '⏳ ', countdownText()),
      h('h1', {}, 'Pide tus regalos ', h('span', {}, 'sin pistas'), ' y sin repetidos'),
      h('p', {}, 'Pega enlaces de Amazon, Decathlon, El Corte Inglés o cualquier tienda. Comparte tu wishlist y deja que tu familia y amigos se apunten a lo que quieren regalarte.'),
      h('div', { class: 'actions' }, cta,
        h('a', { class: 'btn btn-ghost', href: '#wishlists' }, 'Ver wishlists')),
    ),
    h('section', { class: 'steps' },
      h('div', { class: 'step' }, h('b', {}, '🔗'), h('p', {}, 'Pega el enlace del producto: sacamos foto, nombre y precio solos.')),
      h('div', { class: 'step' }, h('b', {}, '📜'), h('p', {}, 'Tu tablero queda publicado como «Wishlist de tu nombre».')),
      h('div', { class: 'step' }, h('b', {}, '🙋'), h('p', {}, 'Quien quiera regalarte algo se apunta, y todos ven cuánta gente hay interesada.')),
    ),
    h('h2', { class: 'section-title', id: 'wishlists' }, '🎄 Wishlists publicadas'),
    boards,
  );

  try {
    const { wishlists } = await api('/api/wishlists');
    boards.replaceChildren();
    if (!wishlists.length) {
      boards.replaceWith(h('div', { class: 'empty' }, h('b', {}, '⛄'), 'Aún no hay ninguna wishlist. ¡Sé el primero en crear la tuya!'));
      return;
    }
    for (const w of wishlists) {
      boards.append(h('a', { class: 'board', href: `/u/${encodeURIComponent(w.username)}`, 'data-link': '' },
        h('h3', {}, `Wishlist de ${w.display_name}`),
        h('div', { class: 'meta' },
          h('span', {}, `🎁 ${w.items} ${w.items === 1 ? 'deseo' : 'deseos'}`),
          h('span', {}, `🙋 ${w.interests} ${w.interests === 1 ? 'apuntado' : 'apuntados'}`)),
      ));
    }
  } catch (err) { boards.replaceChildren(h('p', { class: 'error' }, err.message)); }
}

// ---------- wishlist ----------
async function renderWishlist(username) {
  $app.replaceChildren(h('p', { class: 'loading' }, 'Abriendo el saco de Papá Noel… 🎅'));
  let data;
  try { data = await api(`/api/wishlists/${encodeURIComponent(username)}`); }
  catch (err) {
    $app.replaceChildren(h('div', { class: 'empty', style: 'margin-top:40px' }, h('b', {}, '🦌'), err.message,
      h('p', {}, h('a', { href: '/', 'data-link': '' }, 'Volver a la portada'))));
    return;
  }
  const { owner, isOwner, items } = data;
  document.title = `Wishlist de ${owner.display_name} · Me lo pido 🎁`;

  const head = h('div', { class: 'wl-head' },
    h('div', {},
      h('h1', {}, 'Wishlist de ', h('span', {}, owner.display_name)),
      h('p', {}, isOwner
        ? 'Este es tu tablero público. Comparte el enlace con quien quieras.'
        : '¿Quieres regalar algo? Apúntate y los demás verán que hay alguien interesado.')),
    h('button', { class: 'btn btn-gold', onclick: () => share(owner) }, '🔗 Compartir'),
  );

  const grid = h('div', { class: 'items' });
  const children = [head];
  if (isOwner) children.push(addPanel(() => renderWishlist(username)));
  if (!items.length) {
    children.push(h('div', { class: 'empty' }, h('b', {}, '🎁'),
      isOwner ? 'Tu wishlist está vacía. Pega arriba el enlace de algo que te haga ilusión.'
        : `${owner.display_name} todavía no ha añadido ningún deseo.`));
  } else {
    for (const it of items) grid.append(itemCard(it, isOwner, () => renderWishlist(username)));
    children.push(grid);
  }
  $app.replaceChildren(...children);
}

function thumb(src) {
  const box = h('div', { class: 'thumb' });
  const ph = () => box.replaceChildren(h('span', { class: 'ph' }, '🎁'));
  if (safeUrl(src)) {
    box.append(h('img', { src, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', onerror: ph }));
  } else ph();
  return box;
}

function itemCard(it, isOwner, refresh) {
  const link = safeUrl(it.url);
  const interest = h('div', { class: 'interest' });
  const setInterest = (n) => {
    interest.classList.toggle('has', n > 0);
    interest.replaceChildren(h('span', { class: 'count' }, n > 0 ? '🙋' : '🕯️'), interestText(n));
  };
  setInterest(it.interest_count);

  const actions = h('div', { class: 'item-actions' });
  if (isOwner) {
    actions.append(
      link && h('a', { class: 'btn btn-outline btn-sm', href: link, target: '_blank', rel: 'noopener noreferrer' }, 'Ver en tienda ↗'),
      h('button', {
        class: 'link-btn', onclick: async () => {
          if (!confirm(`¿Quitar «${it.title}» de tu wishlist?`)) return;
          try { await api(`/api/items/${it.id}`, { method: 'DELETE' }); toast('Deseo eliminado'); refresh(); }
          catch (err) { toast(err.message); }
        },
      }, 'Eliminar'),
    );
  } else {
    const btn = h('button', { class: 'btn btn-sm' });
    const paint = (mine) => {
      btn.className = `btn btn-sm ${mine ? 'btn-done' : 'btn-primary'}`;
      btn.textContent = mine ? '✓ Te has apuntado' : '🎁 Quiero regalarlo';
      btn.title = mine ? 'Pulsa para desapuntarte' : '';
    };
    paint(it.mine);
    btn.addEventListener('click', async () => {
      const toggle = async () => {
        btn.disabled = true;
        try {
          const r = await api(`/api/items/${it.id}/interest`, { method: 'POST' });
          it.mine = r.mine; paint(r.mine); setInterest(r.interest_count);
          toast(r.mine ? '¡Apuntado! 🎄 Los demás verán que hay alguien interesado' : 'Te has desapuntado');
        } catch (err) { toast(err.message); }
        finally { btn.disabled = false; }
      };
      if (!state.user) {
        // Tras iniciar sesión, le apuntamos directamente (si no lo estaba ya) y recargamos el tablero
        return openAuth('Entra con Google para apuntarte a regalar esto. Nadie verá quién eres, solo cuántos sois.', async () => {
          try {
            const m = location.pathname.match(/^\/u\/([^/]+)/);
            const { items } = await api(`/api/wishlists/${m[1]}`);
            const fresh = items.find((x) => x.id === it.id);
            if (fresh && !fresh.mine) {
              await api(`/api/items/${it.id}/interest`, { method: 'POST' });
              toast('¡Apuntado! 🎄 Los demás verán que hay alguien interesado');
            }
          } catch (err) { toast(err.message); }
          render();
        });
      }
      toggle();
    });
    actions.append(btn,
      link && h('a', { class: 'btn btn-outline btn-sm', href: link, target: '_blank', rel: 'noopener noreferrer', style: 'flex:0' }, '↗'));
  }

  return h('article', { class: 'item' },
    thumb(it.image),
    h('div', { class: 'item-body' },
      h('div', { class: 'item-top' },
        h('span', { class: 'store' }, it.store || 'Tienda'),
        it.price && h('span', { class: 'price' }, it.price)),
      h('h3', {}, link ? h('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, it.title) : it.title),
      it.note && h('p', { class: 'note' }, `“${it.note}”`),
      interest,
      actions,
    ),
  );
}

function addPanel(onSaved) {
  const urlInput = h('input', { type: 'url', placeholder: 'https://www.amazon.es/…', required: true, name: 'url' });
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, '✨ Añadir');
  const err = h('p', { class: 'error' });
  const previewBox = h('div');

  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      err.textContent = ''; btn.disabled = true; btn.textContent = 'Buscando…';
      try {
        const { preview } = await api('/api/preview', { method: 'POST', body: { url: urlInput.value.trim() } });
        showPreview(preview);
      } catch (ex) { err.textContent = ex.message; }
      finally { btn.disabled = false; btn.textContent = '✨ Añadir'; }
    },
  }, h('div', { class: 'add-row' }, urlInput, btn), err);

  function showPreview(p) {
    const title = h('input', { value: p.title || '', placeholder: 'Nombre del regalo', required: true, maxLength: 300 });
    const price = h('input', { value: p.price || '', placeholder: 'p. ej. 29,99 €', maxLength: 40 });
    const store = h('input', { value: p.store || '', placeholder: 'Tienda', maxLength: 60 });
    const note = h('input', { placeholder: 'Talla M, color azul… (opcional)', maxLength: 300 });
    const save = h('button', { class: 'btn btn-primary', type: 'submit' }, '🎄 Guardar en mi wishlist');
    const perr = h('p', { class: 'error' });
    const pform = h('form', {
      class: 'preview',
      onsubmit: async (e) => {
        e.preventDefault(); save.disabled = true; perr.textContent = '';
        try {
          await api('/api/items', { method: 'POST', body: {
            url: p.url, title: title.value, price: price.value, store: store.value, note: note.value, image: p.image,
          } });
          toast('¡Añadido a tu wishlist! 🎁');
          onSaved();
        } catch (ex) { perr.textContent = ex.message; save.disabled = false; }
      },
    },
      thumb(p.image),
      h('div', {},
        !p.title && h('p', { class: 'muted', style: 'margin-top:0' }, 'No hemos podido leer la página de la tienda: escribe tú el nombre.'),
        h('label', {}, 'Nombre', title),
        h('div', { class: 'two' }, h('label', {}, 'Precio', price), h('label', {}, 'Tienda', store)),
        h('label', {}, 'Nota para quien te lo regale', note),
        perr,
        h('div', { class: 'actions' },
          h('button', { class: 'btn btn-ghost', type: 'button', style: 'color:var(--muted)', onclick: () => previewBox.replaceChildren() }, 'Cancelar'),
          save)),
    );
    previewBox.replaceChildren(pform);
    title.focus();
  }

  return h('section', { class: 'panel' },
    h('h2', {}, 'Añade un deseo'),
    h('p', { class: 'muted' }, 'Pega el enlace de cualquier tienda online.'),
    form,
    h('div', { class: 'stores' }, 'Funciona con Amazon, Decathlon, El Corte Inglés, Zara, IKEA, Fnac, MediaMarkt… y casi cualquier web.'),
    previewBox,
  );
}

async function share(owner) {
  const url = `${location.origin}/u/${encodeURIComponent(owner.username)}`;
  const text = `🎄 Wishlist de ${owner.display_name}`;
  if (navigator.share) { try { await navigator.share({ title: text, url }); return; } catch { /* cancelado */ } }
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado 📋'); }
  catch { prompt('Copia este enlace:', url); }
}

// ---------- acceso (Sign in with Google, SDK en el cliente) ----------
const dialog = document.getElementById('auth-dialog');
const DEFAULT_REASON = document.getElementById('auth-reason').textContent;
let afterAuth = null;
let googleReady = null; // promesa: SDK cargado e inicializado con nuestro client ID

function loadGoogle() {
  googleReady ??= (async () => {
    const { googleClientId } = await api('/api/config');
    if (!googleClientId) throw new Error('El login con Google aún no está configurado (falta GOOGLE_CLIENT_ID en .env).');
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
    const { user, isNew } = await api('/api/auth/google', { method: 'POST', body: { credential } });
    state.user = user;
    const fn = afterAuth; // se guarda antes de cerrar: al cerrar el diálogo se limpia
    afterAuth = null;
    dialog.close();
    toast(isNew ? `¡Bienvenido, ${user.display_name}! 🎄` : `Hola de nuevo, ${user.display_name} 👋`);
    if (fn) fn();
    else if (isNew) navigate(`/u/${encodeURIComponent(user.username)}`);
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
  slot.replaceChildren(h('span', { class: 'muted' }, 'Cargando Google…'));
  dialog.showModal();
  try {
    const gid = await loadGoogle();
    slot.replaceChildren();
    gid.renderButton(slot, {
      type: 'standard', theme: 'filled_blue', size: 'large', shape: 'pill',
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
  toast('Sesión cerrada. ¡Felices fiestas! ❄️');
  render();
}

// ---------- nieve ----------
(function snow() {
  const c = document.getElementById('snow');
  const ctx = c.getContext('2d');
  let flakes = [];
  const resize = () => {
    c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio;
    const n = Math.min(140, Math.floor(innerWidth / 10));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height,
      r: (Math.random() * 2.2 + .6) * devicePixelRatio, s: Math.random() * .6 + .3, d: Math.random() * Math.PI * 2,
    }));
  };
  resize(); addEventListener('resize', resize);
  (function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (const f of flakes) {
      f.y += f.s * devicePixelRatio; f.d += .01; f.x += Math.sin(f.d) * .4 * devicePixelRatio;
      if (f.y > c.height) { f.y = -5; f.x = Math.random() * c.width; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(tick);
  })();
})();

// ---------- arranque ----------
(async () => {
  try { state.user = (await api('/api/me')).user; } catch { /* sin sesión */ }
  render();
})();
