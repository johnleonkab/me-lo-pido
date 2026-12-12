// Extrae título, imagen y precio de la página de un producto (Amazon, Decathlon, El Corte Inglés…)
import dns from 'node:dns/promises';
import net from 'node:net';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MAX_BYTES = 3_000_000;
const TIMEOUT_MS = 9000; // tiempo total para leer la página, redirecciones incluidas

const STORES = [
  [/(^|\.)amazon\.|(^|\.)amzn\.(to|eu)$|(^|\.)a\.co$/, 'Amazon'],
  [/(^|\.)decathlon\./, 'Decathlon'],
  [/(^|\.)elcorteingles\./, 'El Corte Inglés'],
  [/(^|\.)zara\./, 'Zara'],
  [/(^|\.)ikea\./, 'IKEA'],
  [/(^|\.)fnac\./, 'Fnac'],
  [/(^|\.)mediamarkt\./, 'MediaMarkt'],
  [/(^|\.)pccomponentes\./, 'PcComponentes'],
  [/(^|\.)aliexpress\./, 'AliExpress'],
  [/(^|\.)casadellibro\./, 'Casa del Libro'],
  [/(^|\.)sephora\./, 'Sephora'],
  [/(^|\.)primor\./, 'Primor'],
  [/(^|\.)lego\./, 'LEGO'],
  [/(^|\.)apple\./, 'Apple'],
  [/(^|\.)etsy\./, 'Etsy'],
];

export function storeFromUrl(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    for (const [re, name] of STORES) if (re.test(host)) return name;
    return host;
  } catch { return null; }
}

// --- protección SSRF: solo direcciones públicas ---
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7));
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
}

async function assertPublic(url) {
  const { hostname, protocol } = new URL(url);
  if (!/^https?:$/.test(protocol)) throw new Error('protocolo no permitido');
  const host = hostname.replace(/^\[|\]$/g, '');
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error('host no permitido');
}

async function fetchHtml(startUrl) {
  let url = startUrl;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let hop = 0; hop < 6; hop++) {
    await assertPublic(url);
    const res = await fetch(url, {
      redirect: 'manual',
      signal,
      headers: {
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.7',
      },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = new URL(res.headers.get('location'), url).href;
      continue;
    }
    if (!String(res.headers.get('content-type') || '').includes('html')) return { url, html: '', status: res.status };
    const reader = res.body.getReader();
    const chunks = []; let size = 0;
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); size += value.length;
    }
    reader.cancel().catch(() => {});
    return { url, html: Buffer.concat(chunks).toString('utf8'), status: res.status };
  }
  throw new Error('demasiadas redirecciones');
}

/** Sigue las redirecciones de un enlace (sin leer la página final) y devuelve la URL de destino. */
export async function resolveRedirects(startUrl) {
  let url = startUrl;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let hop = 0; hop < 6; hop++) {
    await assertPublic(url);
    let res = await fetch(url, { method: 'HEAD', redirect: 'manual', signal, headers: { 'User-Agent': UA } });
    if (res.status >= 400) { // hay servidores que no aceptan HEAD
      res = await fetch(url, { redirect: 'manual', signal, headers: { 'User-Agent': UA } });
      res.body?.cancel().catch(() => {});
    }
    const loc = res.status >= 300 && res.status < 400 && res.headers.get('location');
    if (!loc) return url;
    url = new URL(loc, url).href;
  }
  return url;
}

// --- parseo ---
const decode = (s = '') => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
    out[m[1].toLowerCase()] = m[3] ?? m[4];
  }
  return out;
}

function meta(html, keys) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const key of keys) {
    for (const t of tags) {
      const a = attrs(t);
      if ((a.property || a.name || a.itemprop || '').toLowerCase() === key && a.content) return decode(a.content);
    }
  }
  return null;
}

function jsonLdProduct(html) {
  const blocks = html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi);
  const find = (node) => {
    if (!node || typeof node !== 'object') return null;
    if (Array.isArray(node)) { for (const n of node) { const r = find(n); if (r) return r; } return null; }
    const type = [].concat(node['@type'] || []);
    if (type.some((t) => /product/i.test(t))) return node;
    return find(node['@graph']);
  };
  for (const [, raw] of blocks) {
    try { const p = find(JSON.parse(raw.trim())); if (p) return p; } catch { /* ignorar */ }
  }
  return null;
}

function formatPrice(amount, currency) {
  if (amount == null || amount === '') return null;
  const n = Number(String(amount).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  try { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: currency || 'EUR' }).format(n); }
  catch { return `${n} ${currency || '€'}`; }
}

// Cuando la tienda bloquea la lectura, sacamos un nombre aproximado del propio enlace
function titleFromUrl(url) {
  const { pathname } = new URL(url);
  const amz = pathname.match(/\/([^/]+)\/(dp|gp\/product)\//);
  let slug = amz?.[1];
  if (slug) { try { slug = decodeURIComponent(slug); } catch { /* */ } }
  if (!slug) {
    slug = pathname.split('/')
      .map((s) => { try { return decodeURIComponent(s); } catch { return s; } })
      .map((s) => s.replace(/\.(html?|aspx?|php)$/i, '').replace(/^[A-Z]?\d{5,}-/, '').replace(/-\d{5,}$/, ''))
      .filter((s) => /[a-záéíóúñ]{3}/i.test(s) && (s.match(/-/g) || []).length >= 2)
      .sort((a, b) => b.length - a.length)[0];
  }
  if (!slug) return null;
  const t = slug.replace(/[-_]+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const JUNK_TITLE = /just a moment|attention required|access denied|acceso denegado|robot|captcha|no encontrad|not found|lo sentimos|algo (ha ido|salió) mal|sorry|something went wrong|page not available|service unavailable|^\s*(404|503|error)\b|^amazon\.[a-z.]+$/i;

// Página de bloqueo o de error (p. ej. Amazon rechaza las IPs de servidores en la nube):
// no se aprovecha nada de ella y el nombre sale del propio enlace.
function isBlocked({ status, html }) {
  if (status >= 400) return true;
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
  return JUNK_TITLE.test(title) || /validateCaptcha|api-services-support@amazon/i.test(html.slice(0, 200000));
}

function cleanTitle(title, store) {
  if (!title) return title;
  return title
    .replace(/^Amazon\.[a-z.]+\s*:\s*/i, '')
    .replace(/\s*[|·–-]\s*(Amazon|Decathlon|El Corte Ingl[ée]s)[^|]*$/i, '')
    .replace(new RegExp(`\\s*[|·–-]\\s*${store?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '')
    .slice(0, 300);
}

export async function fetchPreview(inputUrl) {
  const result = { url: inputUrl, title: null, image: null, price: null, store: storeFromUrl(inputUrl) };
  let finalUrl = inputUrl;
  try {
    const page = await fetchHtml(inputUrl);
    if (isBlocked(page)) { result.blocked = true; page.html = ''; }
    const { url, html } = page;
    finalUrl = url;
    result.store = storeFromUrl(url) || result.store;
    const product = jsonLdProduct(html);
    const offer = product && [].concat(product.offers || [])[0];
    const offerInner = offer && (offer.priceSpecification || offer);

    // Amazon expone el producto en el propio HTML (cuando no devuelve un captcha)
    const amzTitle = html.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/)?.[1];
    const amzImg = html.match(/<img\b[^>]*id="landingImage"[^>]*>/)?.[0];
    const amzPrice = html.match(/class="a-price[^"]*"[^>]*>\s*<span class="a-offscreen">([^<]+)</)?.[1];

    result.title =
      decode(amzTitle || '') ||
      (product?.name && decode(String(product.name))) ||
      meta(html, ['og:title', 'twitter:title']) ||
      decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '') || null;

    const ldImage = product && [].concat(product.image || [])[0];
    result.image =
      (amzImg && (attrs(amzImg)['data-old-hires'] || attrs(amzImg).src)) ||
      meta(html, ['og:image', 'og:image:secure_url', 'twitter:image']) ||
      (typeof ldImage === 'string' ? ldImage : ldImage?.url) || null;

    result.price =
      (amzPrice && decode(amzPrice)) ||
      formatPrice(offerInner?.price ?? offer?.lowPrice, offerInner?.priceCurrency || offer?.priceCurrency) ||
      formatPrice(meta(html, ['product:price:amount', 'og:price:amount', 'price']),
        meta(html, ['product:price:currency', 'og:price:currency', 'pricecurrency'])) || null;
  } catch { /* la página no se pudo leer: usamos lo que sepamos del enlace */ }

  if (result.image) {
    try { result.image = new URL(result.image, finalUrl).href; } catch { result.image = null; }
    if (!/^https?:/.test(result.image || '')) result.image = null;
  }
  const host = (() => { try { return new URL(finalUrl).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const t = (result.title || '').trim().toLowerCase();
  if (JUNK_TITLE.test(t) || t === host || t === String(result.store).toLowerCase()) result.title = null;
  if (!result.title) {
    try { result.title = titleFromUrl(finalUrl) || titleFromUrl(inputUrl); } catch { /* */ }
  }
  result.title = cleanTitle(result.title, result.store);
  // Enlaces cortos (amzn.eu/…): guardamos el enlace completo del producto
  try { if (/^(amzn\.(eu|to)|a\.co)$/i.test(new URL(inputUrl).hostname)) result.url = finalUrl; } catch { /* */ }
  return result;
}
