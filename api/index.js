// Función de Vercel: toda la API (/api/*) pasa por aquí gracias a la reescritura de vercel.json.
import { handleApi } from '../lib/app.js';

export default function handler(req, res) {
  return handleApi(req, res);
}
