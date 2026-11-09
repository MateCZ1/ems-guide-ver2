// Stavební kameny lekcí kurzů BLS a ALS (stejné jako u ALS+, plus lekce s úvodem a výkladem).
export { P, ECG, TW, CAP, T, D, S, B, Q } from '../als-content/_h.js';
// lekce: { intro, vyklad, blocks, quiz } – úvod „Jednoduše“ a výklad jsou přímo v lekci
export const LX = (id, title, minutes, summary, { intro, vyklad, blocks = [], quiz = [] }) => ({ id, title, minutes, summary, intro, vyklad, blocks, quiz });
