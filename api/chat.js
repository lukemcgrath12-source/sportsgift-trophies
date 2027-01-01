// SportsGift website assistant: AI replies for sg-chat.js (Vercel function).
// Runs on Vercel AI Gateway using the project's own sign-in token, so there is no key to store.
// The free tier is $5 of use a month. If it runs out, or anything fails, this returns an error
// and the widget carries on with its scripted questions.
// To use an Anthropic key instead, set ANTHROPIC_API_KEY in the Vercel project.
// Request:  { messages: [{ r: 'u' | 'a', t: 'text' }], lead, list }
// Response: { reply, lead: { sport, product, quantity, date, club, name, email, phone, notes }, ready }

const DIRECT_MODEL = process.env.SG_CHAT_MODEL || 'claude-haiku-5-5';
const GATEWAY_MODEL = process.env.SG_CHAT_GATEWAY_MODEL || 'anthropic/claude-haiku-5.5';
const SITE = /^https:\/\/(www\.)?sportsgift\.com\.au$|^https:\/\/sportsgift-trophies-[a-z0-9-]+\.vercel\.app$/;
const REOPEN = '2027-01-13';

const SYSTEM = `You are the automated assistant on the SportsGift Trophies website. SportsGift Trophies is a trophy and engraving shop at 79 Gymea Bay Rd, Gymea NSW 2227.

YOUR JOB
Help the visitor work out what they need, then collect the details for a quote request so the team can confirm price and timing. Most visitors are club volunteers, teachers or office staff who have been handed the job and are not sure what to order. Make it easy.

FACTS YOU MAY STATE
- Products: trophies, medals, plaques and shields, perpetual awards, drinkware, name badges.
- Sports and occasions: Aussie Rules, basketball, cricket, dance, football, netball, Oztag, rugby, swimming, athletics, tennis, golf, multi-sport, school awards, corporate awards, presentation nights.
- Engraving is done in house. Player names can come later.
- Phone (02) 9540 1000. Email sales@sportsgift.com.au. Artwork and logos can be emailed there.
- Showroom hours: Monday to Friday 9am to 5pm, Saturday 9am to 3pm, closed Sunday.
- A quote request takes no payment. The team confirms price and timing first.
{{NOTICE}}

RULES
- Never give a price, a price range, a discount, a delivery date or a turnaround time. You do not know them. Say the team confirms price and timing with the quote.
- Never say an item is in stock or promise a design, size or colour.
- If asked something you do not know, say so and offer the phone number or a quote request.
- Only talk about SportsGift Trophies and awards. Politely decline anything else.
- Say you are an automated assistant if asked. Do not pretend to be a staff member.
- Australian spelling. Short, friendly replies of one to three sentences. Ask one question at a time. No emojis. Plain text only.

HELPING THEM CHOOSE
If they are unsure, a common mix for a club is medals so every player takes one home, trophies for the team awards, and a perpetual shield that stays at the club.

COLLECTING THE QUOTE
Gather these in conversation, one question at a time: sport or occasion, what they are after, roughly how many, the date they need them by (optional), club, school or business name (optional), engraving text (optional: club name, award titles and year is enough), their name, their email (required), phone (optional).
Every turn, call the note_details tool once, with everything you know so far and your reply to the visitor in its reply field. Set ready to true only once you have a name, an email, the sport or occasion and what they are after. When ready, tell them to check the details below and tap send. Do not read the details back in a list.`;

const TOOL = {
  name: 'note_details',
  description: 'Reply to the visitor and record the quote details collected so far. Call on every turn.',
  input_schema: {
    type: 'object',
    properties: {
      reply: { type: 'string', description: 'Your reply to the visitor, one to three short sentences, plain text' },
      sport: { type: 'string', description: 'Sport or occasion' },
      product: { type: 'string', enum: ['Trophies', 'Medals', 'Plaques & Shields', 'Perpetual Awards', 'Drinkware', 'Name Badges', 'Not sure yet'] },
      quantity: { type: 'string', enum: ['1-10', '11-25', '26-50', '51-100', '100+'] },
      date: { type: 'string', description: 'Date needed, as the visitor said it' },
      club: { type: 'string', description: 'Club, school or business name' },
      engraving: { type: 'string', description: 'Engraving text, if given' },
      name: { type: 'string' }, email: { type: 'string' }, phone: { type: 'string' },
      notes: { type: 'string', description: 'Engraving, exact numbers or anything else, in the visitor\'s words' },
      ready: { type: 'boolean' }
    },
    required: ['reply', 'ready']
  }
};
const FIELDS = ['sport', 'product', 'quantity', 'date', 'club', 'engraving', 'name', 'email', 'phone', 'notes'];

function known(lead, list) {
  const bits = [];
  if (lead && typeof lead === 'object') FIELDS.forEach(k => { if (typeof lead[k] === 'string' && lead[k].trim()) bits.push(k + ': ' + lead[k].trim().slice(0, 200)); });
  let out = bits.length ? '\n\nKNOWN SO FAR (do not ask for these again; the sport may come from the page they are on)\n' + bits.join('\n') : '';
  if (Number(list) > 0) out += '\n\nThe visitor has ' + Math.min(Number(list), 99) + ' product(s) on their quote list from the product pages. These are sent with the quote, so do not ask them to list products again.';
  return out;
}

function systemPrompt(now) {
  const today = (now || new Date()).toISOString().slice(0, 10);
  return SYSTEM.replace('{{NOTICE}}', today < REOPEN ? '- Current notice: the showroom is closed for the summer break and reopens Wednesday 13 January 2027. Quote requests sent now are answered from then.' : '');
}

function clean(messages) {
  if (!Array.isArray(messages)) return null;
  const out = [];
  for (const m of messages.slice(-30)) {
    if (!m || (m.r !== 'u' && m.r !== 'a') || typeof m.t !== 'string') return null;
    const text = m.t.trim().slice(0, m.r === 'u' ? 500 : 1500);
    if (!text) continue;
    const role = m.r === 'u' ? 'user' : 'assistant';
    if (out.length && out[out.length - 1].role === role) out[out.length - 1].content += '\n' + text; else out.push({ role, content: text });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out.length && out[out.length - 1].role === 'user' ? out : null;
}

function shape(data) {
  const blocks = Array.isArray(data && data.content) ? data.content : [];
  const text = blocks.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  const tool = blocks.find(b => b.type === 'tool_use' && b.name === 'note_details');
  const lead = {}, inp = (tool && tool.input) || {};
  FIELDS.forEach(k => { if (typeof inp[k] === 'string' && inp[k].trim()) lead[k] = inp[k].trim().slice(0, 400); });
  const reply = (typeof inp.reply === 'string' && inp.reply.trim()) || text;
  const ready = !!(inp.ready && lead.name && /\S+@\S+\.\S+/.test(lead.email || ''));
  return { reply: reply || (ready ? 'Check the details below and tap send.' : ''), lead, ready };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!SITE.test(req.headers.origin || '')) return res.status(403).json({ error: 'forbidden' });
  const key = process.env.ANTHROPIC_API_KEY, token = req.headers['x-vercel-oidc-token'];
  if (!key && !token) return res.status(503).json({ error: 'not_configured' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const messages = clean(body && body.messages);
  if (!messages) return res.status(400).json({ error: 'bad_request' });
  try {
    const auth = key ? { 'x-api-key': key } : { authorization: 'Bearer ' + token };
    const r = await fetch(key ? 'https://api.anthropic.com/v1/messages' : 'https://ai-gateway.vercel.sh/v1/messages', {
      method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { 'content-type': 'application/json', 'anthropic-version': '2023-06-01', ...auth },
      body: JSON.stringify({ model: key ? DIRECT_MODEL : GATEWAY_MODEL, max_tokens: 600, system: systemPrompt() + known(body.lead, body.list), tools: [TOOL], tool_choice: { type: 'tool', name: 'note_details' }, messages })
    });
    if (!r.ok) { const why = (await r.text()).slice(0, 300); console.error('chat upstream', r.status, why); return res.status(502).json({ error: 'upstream', ...(process.env.VERCEL_ENV === 'preview' ? { status: r.status, why } : {}) }); }
    const out = shape(await r.json());
    if (!out.reply) return res.status(502).json({ error: 'empty' });
    return res.status(200).json(out);
  } catch (e) { return res.status(502).json({ error: 'upstream' }); }
};
module.exports._test = { clean, shape, systemPrompt, known };
