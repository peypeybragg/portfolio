// Server side of Foster: receives a visitor's message, asks Claude how Foster
// reacts, and returns { vocal, mood, gesture, action, place }.
// Runs as a serverless function (see netlify/functions and api/) so the
// ANTHROPIC_API_KEY never reaches the browser.
import Anthropic from '@anthropic-ai/sdk';
import { FOSTER_TOOL, buildSystemPrompt, sanitizeReply, offlineReply } from '../foster-brain.js';

const client = new Anthropic();
const MODEL = process.env.FOSTER_MODEL || 'claude-opus-5-5';
const SYSTEM = buildSystemPrompt({ artist: process.env.FOSTER_ARTIST || 'Peyton Bragg' });

// Best-effort rate limit per visitor (per server instance): 20 messages a minute
const recent = new Map();
function limited(ip) {
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < 60_000);
  times.push(now);
  recent.set(ip, times);
  return times.length > 20;
}

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

// Visitor history comes from the browser: keep it short and strictly alternating
function buildMessages(history, message) {
  const turns = [];
  for (const h of Array.isArray(history) ? history.slice(-8) : []) {
    const role = h?.role === 'assistant' ? 'assistant' : 'user';
    const text = String(h?.text || '').slice(0, 300).trim();
    if (!text) continue;
    if (turns.length && turns[turns.length - 1].role === role) turns[turns.length - 1].content += `\n${text}`;
    else turns.push({ role, content: text });
  }
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (turns.length && turns[turns.length - 1].role === 'user') turns.pop();
  turns.push({ role: 'user', content: message });
  return turns;
}

export async function handleFoster(request) {
  if (request.method !== 'POST') return json({ error: 'Use POST' }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON' }, 400); }
  const message = String(body?.message || '').slice(0, 300).trim();
  if (!message) return json({ error: 'Empty message' }, 400);
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 'anon';
  if (limited(ip)) return json({ ...offlineReply('nap'), source: 'rate-limited' }, 429);

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: SYSTEM,
      tools: [FOSTER_TOOL],
      tool_choice: { type: 'auto', disable_parallel_tool_use: true },
      messages: buildMessages(body.history, message),
    });
    if (response.stop_reason === 'refusal') {
      return json({ ...sanitizeReply({ vocal: 'Whine? Arf?', mood: 'curious', gesture: 'head_tilt', action: 'none' }), source: 'claude' });
    }
    const call = response.content.find((b) => b.type === 'tool_use' && b.name === 'foster_act');
    // If Claude answered without the tool, the filter below still keeps him on dog sounds
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join(' ');
    return json({ ...sanitizeReply(call ? call.input : { vocal: text, mood: 'curious' }), source: 'claude' });
  } catch (error) {
    let reason = 'error';
    if (error instanceof Anthropic.AuthenticationError) reason = 'missing or invalid ANTHROPIC_API_KEY';
    else if (error instanceof Anthropic.RateLimitError) reason = 'rate limited';
    else if (error instanceof Anthropic.APIError) reason = `API error ${error.status}`;
    console.error('Foster:', reason, error?.message);
    // Foster still answers (with his offline brain) so the visitor never sees a crash
    return json({ ...offlineReply(message), source: 'offline', reason }, 200);
  }
}
