// Stavební kameny lekcí kurzu ALS (krátké názvy, ať je obsah čitelný).
export const P = (md) => ({ t: 'p', md });
export const ECG = (k, cap, hr) => ({ t: 'ecg', k, cap, hr });
export const TW = (k, cap) => ({ t: 'twelve', k, cap });
export const CAP = (k, cap) => ({ t: 'capno', k, cap });
export const T = (head, rows, title) => ({ t: 'table', head, rows, title });
export const D = (rows, title) => ({ t: 'drugs', rows, title });
export const S = (title, items) => ({ t: 'steps', title, items });
export const B = (tone, title, md) => ({ t: 'box', tone, title, md });
// options are shuffled by the question text (always the same order), so the right answer isn't always in one place
const seeded = (text) => { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const Q = (q, options, answer, explain, extra = {}) => {
  const r = seeded(q);
  const order = options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { q, options: order.map((i) => options[i]), answer: order.indexOf(answer), explain, ...extra };
};
export const L = (id, title, minutes, summary, blocks, quiz) => ({ id, title, minutes, summary, blocks, quiz });
