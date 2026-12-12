// Movimiento de «la tirada»: cada página se imprime al pasar el rodillo y cada pieza
// entra registrando su tinta. Sin JavaScript o con movimiento reducido, todo está visible.

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const on = () => root.classList.contains('motion') && !reduce.matches;

/** Qué se anima y cómo (en orden de prioridad). */
const RULES = [
  ['feed', '.plate, .band, .own-cta, .santa-promo, .reveal'],
  ['ink', '.ink-title:not(:has(.line)), .ink-title .line'],
  ['shape', '.shape'],
  ['sheet', '.sheet, .board'],
  ['list', '.step, .faq details, .group-list li, .people li, .stats-table tr, .tool'],
  ['rise', 'p, .actions, .specimen-tag, .santa-card, .santa-tools, .santa-draw, .empty, .section-head, .plate-meta, .owner-stats, .hint-card, .colophon'],
];
const SELECTOR = RULES.map(([, s]) => s).join(', ');
const CONTAINS = new Set(['rise', 'list', 'sheet']);
const kindOf = (el) => RULES.find(([, s]) => el.matches(s))?.[0];

let mode = 'boot'; // boot | turn | quiet
let base = 0;      // retardo extra mientras el rodillo aún tapa la página
let seenItems = new Set();
let $app;

const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  const now = entries.filter((e) => e.isIntersecting).map((e) => e.target);
  now.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  now.forEach((el, i) => {
    io.unobserve(el);
    let d = base + Math.min(i * 65, 520);
    if (el.parentElement?.closest('[data-reveal="feed"]')) d += 160;
    show(el, d);
  });
  base = 0;
}, { rootMargin: '0px 0px -6% 0px' }) : null;

function show(el, delay = 0) {
  el.style.setProperty('--d', `${delay}ms`);
  el.classList.add('in');
  // Al terminar se quitan los retardos para que el hover responda al instante
  setTimeout(() => { el.classList.add('settled'); el.style.removeProperty('--d'); }, delay + 1400);
}

function settleNow(el) { el.classList.add('in', 'settled', 'quiet'); }

/** Lo que entra en modo «quieto» (re-pintados tras una acción) se anima solo si es nuevo. */
function isFresh(el) {
  if (el.closest('.reveal-body')) return true;
  const id = el.dataset?.item;
  return Boolean(id && !seenItems.has(id));
}

function tag(scope) {
  const els = [...(scope.matches?.(SELECTOR) ? [scope] : []), ...scope.querySelectorAll(SELECTOR)];
  for (const el of els) {
    if (el.dataset.reveal) continue;
    const kind = kindOf(el);
    if (!kind) continue;
    if (CONTAINS.has(kind) && el.parentElement?.closest('[data-reveal="rise"], [data-reveal="list"], [data-reveal="sheet"]')) continue;
    el.dataset.reveal = kind;
    const fresh = mode !== 'quiet' || isFresh(el) || el.closest('[data-reveal]:not(.settled)');
    if (el.dataset.item) seenItems.add(el.dataset.item);
    if (!on() || !fresh || !io) settleNow(el);
    else io.observe(el);
  }
}

export function initMotion(app) {
  $app = app;
  if (!on()) { root.classList.remove('motion', 'booting'); return; }
  new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) tag(n);
  }).observe($app, { childList: true, subtree: true });
  reduce.addEventListener('change', () => { if (reduce.matches) root.classList.remove('motion'); });
}

/** Tras el primer pintado: se enseña la página y empieza la tirada. */
export function booted() {
  tag($app);
  const foot = document.querySelector('.colophon');
  if (foot) tag(foot);
  requestAnimationFrame(() => { root.classList.remove('booting'); mode = 'quiet'; });
}

// ---------- el rodillo: transición entre páginas ----------
let press;
let busy = false;
function getPress() {
  if (press) return press;
  press = document.createElement('div');
  press.id = 'press';
  press.setAttribute('aria-hidden', 'true');
  press.innerHTML = '<i class="ink-y"></i><i class="ink-p top"></i><i class="ink-p bottom"></i><span>Imprimiendo…</span>';
  document.body.append(press);
  return press;
}

/**
 * Cambia de página con el paso del rodillo: tapa la página, pinta la nueva debajo
 * (esperando a los datos si hace falta) y la descubre recién impresa.
 */
export async function pageTurn(update) {
  if (busy || !$app.animate) { mode = 'turn'; await update(); tag($app); mode = 'quiet'; return; }
  busy = true;
  try {
    if (!on()) {
      // Movimiento reducido: un fundido breve que sigue explicando el cambio
      await $app.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).finished;
      mode = 'turn'; seenItems = new Set();
      await update();
      tag($app); mode = 'quiet';
      await $app.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }).finished;
      $app.getAnimations().forEach((a) => a.cancel());
      return;
    }
    const p = getPress();
    const sink = $app.animate(
      [{ opacity: 1, filter: 'blur(0px)', translate: '0 0' }, { opacity: 0, filter: 'blur(5px)', translate: '0 -28px' }],
      { duration: 320, easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'forwards' });
    const cover = p.animate([{ translate: '0 -135vh' }, { translate: '0 0' }],
      { duration: 400, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
    await cover.finished;

    const wait = setTimeout(() => p.classList.add('busy'), 380);
    mode = 'turn'; seenItems = new Set(); base = 140;
    try { await update(); } finally {
      tag($app);
      clearTimeout(wait);
      sink.cancel();
      mode = 'quiet';
    }
    const uncover = p.animate([{ translate: '0 0' }, { translate: '0 135vh' }],
      { duration: 640, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    cover.cancel();
    p.classList.remove('busy');
    await uncover.finished;
  } finally {
    busy = false;
  }
}
