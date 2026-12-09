// Vercel Function: POST /api/foster → Foster's reply (see server/foster-handler.js)
import { handleFoster } from '../server/foster-handler.js';

export function POST(request) {
  return handleFoster(request);
}
