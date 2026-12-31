// Lecture gratuite d'une étiquette, dans le téléphone : reconnaissance du texte (PP-OCRv6), puis tri de ce qui a été lu.
import { APPELLATIONS } from './appellations.js';
let fil, suivant = 0;
const attentes = new Map();
function demander(photo) {
  if (!fil) {
    fil = new Worker(new URL('./vendor/lecture/lecteur.js', import.meta.url), { type: 'module' });
    const tout = (f) => { for (const a of attentes.values()) f(a); attentes.clear(); };
    fil.onmessage = ({ data: d }) => { const a = attentes.get(d.id); attentes.delete(d.id); if (a) d.erreur ? a.ko(new Error(d.erreur)) : a.ok(d.lignes); };
    fil.onerror = () => { tout((a) => a.ko(new Error('lecteur'))); fil = null; };
  }
  return new Promise((ok, ko) => { const id = ++suivant; attentes.set(id, { ok, ko }); fil.postMessage({ id, photo }); });
}
export const preparer = () => demander(null).catch(() => {});

async function pivoter(photo, degres) {
  const i = await createImageBitmap(photo), e = Math.min(1, 1280 / Math.max(i.width, i.height));
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = i.width * e; c.height = i.height * e;
  x.translate(c.width / 2, c.height / 2); x.rotate(degres * Math.PI / 180); x.drawImage(i, -c.width / 2, -c.height / 2, c.width, c.height);
  i.close();
  return (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92))).arrayBuffer();
}
const note = (l) => l.reduce((t, x) => t + (x.c - 0.6) * x.t.length, 0);

export async function lireEtiquette(photo) {
  let mieux;
  try {
    mieux = await demander(await pivoter(photo, 0));
    // Étiquette penchée ou mal lue : deux autres essais, légèrement tournés.
    if (!mieux.length || mieux.some((l) => l.c < 0.93)) for (const d of [4, -4]) { const l = await demander(await pivoter(photo, d)); if (note(l) > note(mieux)) mieux = l; }
  } catch (e) { console.error(e); throw new Error(navigator.onLine ? 'La lecture de l’étiquette n’a pas fonctionné.' : 'La première lecture demande une connexion à Internet.'); }
  return trier(mieux);
}

const n = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function ecart(a, b, max) { // distance de Levenshtein, abandonnée au-delà de max
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    if (Math.min(...q) > max) return max + 1;
    p = q;
  }
  return p[b.length];
}
// Cherche l'appellation dans une ligne, en tolérant quelques lettres mal lues pour les noms longs.
function trouver(ligne) {
  const m = n(ligne).split(' ');
  let r = null;
  for (const a of APPELLATIONS) {
    const s = n(a.nom), k = s.split(' ').length, max = s.length >= 14 ? 2 : s.length >= 7 ? 1 : 0;
    for (const t of new Set([k, k - 1, k + 1])) for (let i = 0; t > 0 && i + t <= m.length; i++) {
      const e = ecart(m.slice(i, i + t).join(' ').replace(/ /g, ''), s.replace(/ /g, ''), max);
      if (e <= max && (!r || s.length - e * 3 > r.p)) r = { a, p: s.length - e * 3 };
    }
  }
  return r;
}
const PRODUCTEUR = /^(ch[aâä]teau|domaine|clos|maison|mas|famille|vignobles?|cave|caves|bodegas?|tenuta|quinta|cantina|abbaye|prieure|chateau)\b/i;
const BRUIT = /mis en bouteille|embouteill|appellation|controlee|protegee|\bvol\b|\d+ ?cl\b|contient|sulfite|produ[ic]|product of|france$|grand vin|recolt|vieilles vignes|^aoc$|^aop$|^igp$|www|proprietaire|vigneron|depuis|since/;
const beau = (t) => { t = t.replace(/\s+/g, ' ').trim(); return t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(De|Du|Des|La|Le|Les|Et|D|L)\b(?=[\s'’-])/g, (x, _, i) => (i ? x.toLowerCase() : x)) : t; };

export function trier(lignes, anneeActuelle = new Date().getFullYear()) {
  const l = lignes.filter((x) => x.t.trim().length > 1).sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2);
  const tout = n(l.map((x) => x.t).join(' '));
  // Millésime : une année seule sur sa ligne passe avant une année citée dans une phrase (« depuis 1850 »).
  const annees = l.flatMap((x) => [...x.t.matchAll(/(?:^|\D)(19[5-9]\d|20\d\d)(?!\d)/g)].filter((m) => +m[1] <= anneeActuelle).map((m) => ({ an: +m[1], p: (x.t.trim().length <= 6 ? 100 : 0) + (/depuis|since|fond/i.test(x.t) ? -100 : 0) + x.h / 10 })));
  const an = annees.sort((a, b) => b.p - a.p).find((x) => x.p > -50)?.an ?? null;

  let app = null;
  for (const x of l) {
    if (PRODUCTEUR.test(x.t) && !/^ch[aâä]teau[- ]?(chalon|neuf)/i.test(x.t)) continue;
    const r = trouver(x.t);
    if (r && (!app || r.p + (/appellation/i.test(x.t) ? 4 : 0) > app.p)) app = { ...r, p: r.p + (/appellation/i.test(x.t) ? 4 : 0) };
  }
  const a = app?.a;
  let dom = '';
  const i = l.findIndex((x) => PRODUCTEUR.test(x.t) && !BRUIT.test(n(x.t)) && !/\b(fonde|depuis|since)/.test(n(x.t)) && !/^ch[aâä]teau[- ]?neuf/i.test(x.t) && !(a && n(a.nom) === n(x.t)));
  if (i >= 0) {
    dom = l[i].t;
    const s = l[i + 1];
    if (!/\s/.test(dom.trim()) && s && !/\d/.test(s.t) && !BRUIT.test(n(s.t))) dom += ' ' + s.t; // « CHÂTEAU » puis le nom à la ligne
  } else {
    const c = l.filter((x) => !/\d/.test(x.t) && !BRUIT.test(n(x.t)) && x.c > 0.75 && x.t.length > 3 && !trouver(x.t) && !/^(brut|rouge|blanc|rose|vin|cuvee|reserve|premier cru|grand cru|extra)\b/.test(n(x.t)));
    dom = c.sort((x, y) => y.h - x.h)[0]?.t || '';
  }
  const col = a && ['Champagne', 'Bulles'].includes(a.col) ? a.col
    : /\b(cremant|mousseux|petillant|spumante|methode traditionnelle)\b/.test(tout) ? 'Bulles'
    : /\b(rose|rosato|rosado)\b/.test(tout) ? 'Rosé' : /\b(blanc|bianco|blanco|chardonnay|sauvignon blanc|viognier|chenin)\b/.test(tout) ? 'Blanc'
    : /\b(rouge|rosso|tinto|merlot|syrah|pinot noir|cabernet)\b/.test(tout) ? 'Rouge' : a?.col || '';
  // La durée de garde vaut pour la couleur habituelle de l'appellation ; un rosé se boit jeune.
  const g = col === 'Rosé' ? [0, 1, 2] : a?.garde;
  const plus = (k) => (an && g ? an + g[k] : null);
  // Degré : « 13,5 % vol. » ou « Alc. 13.5% ». Absent (undefined) s'il n'est pas lu.
  const brut = l.map((x) => x.t).join('\n'), d = /(?:^|[^\d.,])(\d{1,2}(?:[.,]\d)?)\s*%\s*(?:vol|alc)/i.exec(brut) || /alc\w*[ .:]*(\d{1,2}(?:[.,]\d)?)\s*%/i.exec(brut), alc = d ? +d[1].replace(',', '.') : 0;
  return { ...(alc >= 5 && alc <= 25 && { alc }), lisible: !!(dom || a || an), dom: beau(dom), app: a?.nom || '', pays: a?.pays || '', reg: a?.reg || '', col, an, de: plus(0), ideal: plus(1), a: plus(2) };
}
