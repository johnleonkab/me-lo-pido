// Enlaces de afiliado de Amazon (Amazon Afiliados España).
// La etiqueta no es secreta: viaja en cada enlace. Se puede cambiar con AMAZON_ASSOCIATE_TAG.
const TAG = (process.env.AMAZON_ASSOCIATE_TAG ?? 'melopido00-21').trim();

// Enlaces cortos de Amazon: hay que seguir la redirección para saber el producto
export const SHORT_HOSTS = /^(amzn\.(eu|to)|a\.co)$/i;

/** ASIN del producto en un enlace de amazon.es, o null. */
function asinOf(url) {
  return url.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d|d)\/([A-Z0-9]{10})(?:[/?]|$)/i)?.[1]?.toUpperCase() ?? null;
}

/**
 * Enlace de amazon.es con nuestra etiqueta. Se reconstruye como /dp/ASIN?tag=…,
 * así desaparecen los parámetros de seguimiento y cualquier etiqueta ajena.
 * Cualquier otro enlace se devuelve tal cual (la etiqueta -21 solo vale en amazon.es).
 */
export function affiliateUrl(raw) {
  if (!TAG) return raw;
  let url;
  try { url = new URL(raw); } catch { return raw; }
  if (!/(^|\.)amazon\.es$/i.test(url.hostname)) return raw;
  const asin = asinOf(url);
  if (!asin) return raw;
  return `https://www.amazon.es/dp/${asin}?tag=${encodeURIComponent(TAG)}`;
}

export const isAmazonEs = (raw) => { try { return /(^|\.)amazon\.es$/i.test(new URL(raw).hostname); } catch { return false; } };
