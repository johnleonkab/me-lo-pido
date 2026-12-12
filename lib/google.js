// Verifica el ID token (JWT) que devuelve Sign in with Google en el cliente.
// Sin dependencias: claves públicas de Google (JWKS) + node:crypto.
import crypto from 'node:crypto';

const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
let cache = { keys: new Map(), expires: 0 };

async function getKey(kid) {
  if (Date.now() > cache.expires || !cache.keys.has(kid)) {
    const res = await fetch(JWKS_URL, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('No se pudieron obtener las claves de Google');
    const { keys } = await res.json();
    const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1] || 3600);
    cache = {
      keys: new Map(keys.map((k) => [k.kid, crypto.createPublicKey({ key: k, format: 'jwk' })])),
      expires: Date.now() + maxAge * 1000,
    };
  }
  return cache.keys.get(kid);
}

const b64json = (s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

/** Devuelve el payload si el token es válido para este client ID; si no, lanza. */
export async function verifyGoogleIdToken(token, clientId) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Token mal formado');
  const [h, p, sig] = parts;
  const header = b64json(h);
  if (header.alg !== 'RS256') throw new Error('Algoritmo no soportado');
  const key = await getKey(header.kid);
  if (!key) throw new Error('Clave de firma desconocida');
  const ok = crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), key, Buffer.from(sig, 'base64url'));
  if (!ok) throw new Error('Firma no válida');

  const payload = b64json(p);
  const now = Math.floor(Date.now() / 1000);
  if (!ISSUERS.has(payload.iss)) throw new Error('Emisor no válido');
  if (payload.aud !== clientId) throw new Error('Token emitido para otra aplicación');
  if (!payload.exp || payload.exp < now - 60) throw new Error('Token caducado');
  if (payload.iat && payload.iat > now + 300) throw new Error('Token con fecha futura');
  if (!payload.sub) throw new Error('Token sin usuario');
  return payload;
}
