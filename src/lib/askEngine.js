// The matcher behind the "Ask me" chat. Loaded only when the chat is about
// to open, so it costs the page nothing until then.
//
// Model2Vec static embeddings (potion-base-8M packed at 2 bits, ~2 MB,
// bundled with the site): a question becomes a 256-d vector by averaging
// token vectors from a lookup table, no neural network at run time.
import { StaticModel, similarity } from 'mini-semantic-search';
import modelUrl from 'mini-semantic-search/models/potion-base-8M.bin?url';
import { topics, fallback } from '../data/assistant';

const SURE = 0.45; // answer directly
const MAYBE = 0.3; // offer "did you mean"

const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9+\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// typos: a word the bank has never seen is replaced by the closest word it
// has, if one is close enough (one edit for short words, two for long ones;
// a swap of two neighbouring letters counts as one edit)
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let best = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      best = Math.min(best, d[i][j]);
    }
    if (best > max) return max + 1;
  }
  return d[a.length][b.length];
}

// "take me to the about section": the page's own sections, by the words people use
const SECTIONS = [
  ['about', /\babout\b/],
  ['contact', /\bcontact\b/],
  ['work', /\b(work|projects?|portfolio)\b/],
  ['index', /\b(index|list)\b/],
  ['lab', /\b(lab|research)\b/],
  ['path', /\b(path|timeline|experience|education|journey)\b/],
  ['method', /\b(method|process)\b/],
  ['toolkit', /\b(toolkit|skills|stack)\b/],
  ['top', /\b(top|home|start|beginning)\b/],
];
const GO = /^(please )?(take me|bring me|go|jump|scroll|navigate|move|show me|open)\b.*\b(to|section|page|part)\b|\b(section|page)$/;

export async function createEngine() {
  const model = await StaticModel.load(modelUrl);
  const bank = topics.map((t) => ({ t, vecs: t.q.map((q) => model.embed(norm(q))) }));
  const byId = Object.fromEntries(topics.map((t) => [t.id, t]));
  const nameList = topics.map((t) => ({ t, names: (t.names || []).map(norm).filter(Boolean) }));
  const navFor = Object.fromEntries(topics.filter((t) => t.nav).map((t) => [t.nav, t]));

  // every word the bank knows, with how often it appears (ties go to the common word)
  const vocab = new Map();
  for (const t of topics) {
    for (const text of [...t.q, ...(t.names || []), t.label || '']) {
      for (const w of norm(text).split(' ')) if (w.length > 1) vocab.set(w, (vocab.get(w) || 0) + 1);
    }
  }
  const vocabList = [...vocab.entries()];
  const fix = (w) => {
    if (w.length < 3 || vocab.has(w) || /\d/.test(w)) return w;
    const max = w.length >= 7 ? 2 : 1;
    let best = w;
    let bestD = max + 1;
    let bestF = 0;
    for (const [c, f] of vocabList) {
      if (Math.abs(c.length - w.length) > max) continue;
      const d = editDistance(w, c, max);
      if (d < bestD || (d === bestD && f > bestF)) {
        best = c;
        bestD = d;
        bestF = f;
      }
    }
    return bestD <= max ? best : w;
  };

  return {
    byId,
    ask(text) {
      const raw = norm(text);
      if (!raw) return { kind: 'none', ...fallback };
      const q = raw.split(' ').map(fix).join(' ');

      // an explicit trip to a section of the page
      if (GO.test(q)) {
        const hit = SECTIONS.find(([id, re]) => navFor[id] && re.test(q));
        if (hit) return { kind: 'answer', topic: navFor[hit[0]], score: 1 };
      }

      // a project, company or tool named outright settles it; the longest
      // name wins ("language detection" over "detection")
      // (short names only count when typed as such, so a corrected typo
      // like "hold" -> "old" cannot trigger one)
      const typed = ` ${raw} `;
      const words = ` ${q} `;
      const has = (w, n) => w.includes(` ${n} `) || w.includes(` ${n}s `);
      let named = null;
      let len = 0;
      for (const { t, names } of nameList) {
        for (const n of names) {
          if (n.length > len && (has(typed, n) || (n.length >= 5 && has(words, n)))) {
            named = t;
            len = n.length;
          }
        }
      }
      if (named) return { kind: 'answer', topic: named, score: 1 };

      const v = model.embed(q);
      const ranked = bank
        .map(({ t, vecs }) => ({ t, s: Math.max(...vecs.map((e) => similarity(e, v))) }))
        .sort((a, b) => b.s - a.s);
      const [top] = ranked;
      if (top.s >= SURE) return { kind: 'answer', topic: top.t, score: top.s };
      if (top.s >= MAYBE) {
        const skip = new Set(['hello', 'thanks', 'cv', 'bot', 'site', 'salary', 'offtopic', 'personal']);
        const options = ranked.filter((r) => !skip.has(r.t.id) && !r.t.nav && r.s >= MAYBE - 0.08).slice(0, 3).map((r) => r.t);
        return { kind: 'maybe', options: options.length ? options : [byId.about, byId.projects, byId.contact] };
      }
      return { kind: 'none', ...fallback };
    },
  };
}
