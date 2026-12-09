// Netlify Function: POST /api/foster → Foster's reply (see server/foster-handler.js)
import { handleFoster } from '../../server/foster-handler.js';

export default (request) => handleFoster(request);

export const config = { path: '/api/foster' };
