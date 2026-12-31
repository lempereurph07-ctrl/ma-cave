// Achats d'un même vin faits le même jour : une seule ligne. Un lieu, un donneur ou un prix différent les garde séparés.
const n = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const vide = (x) => x == null || x === '';
const chez = (l) => n(l.offert ? l.par : l.ou);
const memeJour = (a, b) => !!a.le && a.le === b.le && !a.offert === !b.offert;
const pareils = (a, b) => memeJour(a, b) && chez(a) === chez(b) && (a.prix ?? null) === (b.prix ?? null);
// Une information absente d'un côté ne contredit pas l'autre : on garde celle qui est écrite.
const compatibles = (a, b) => memeJour(a, b) && (!chez(a) || !chez(b) || chez(a) === chez(b)) && (vide(a.prix) || vide(b.prix) || a.prix === b.prix);
const unir = (a, b) => ({ ...a, n: a.n + b.n, reste: a.reste + b.reste, ou: a.ou || b.ou, par: a.par || b.par, prix: a.prix ?? b.prix, ...((a.cree || b.cree) && { cree: [a.cree || '', b.cree || ''].sort()[1] }),
  casier: [...new Set([a.casier, b.casier].flatMap((c) => String(c ?? '').split(',')).map((c) => c.trim()).filter(Boolean))].join(', ') });
export function fusionner(v) {
  if (!(v.lots?.length > 1)) return v;
  const vers = {}; // ancien achat → achat qui le remplace, pour que les sorties restent rattachées
  let lots = [];
  const poser = (liste, l, i) => { vers[l.id] = liste[i].id; return liste.map((x, j) => (j === i ? unir(x, l) : x)); };
  for (const l of v.lots) { const i = lots.findIndex((x) => pareils(x, l)); lots = i < 0 ? [...lots, l] : poser(lots, l, i); }
  // Achats incomplets : seulement s'il n'y a aucun doute, c'est-à-dire si toutes les lignes possibles vont aussi ensemble.
  const possibles = (l) => lots.filter((x) => x.id !== l.id && compatibles(x, l));
  const sur = (l) => { const c = possibles(l); return c.every((x) => c.every((y) => x === y || compatibles(x, y))); };
  for (const { id } of [...lots]) {
    const moi = lots.find((x) => x.id === id), autre = moi && possibles(moi)[0];
    if (autre && sur(moi) && sur(autre)) { const reste = lots.filter((x) => x !== moi); lots = poser(reste, moi, reste.indexOf(autre)); }
  }
  if (lots.length === v.lots.length) return v;
  const fin = (id) => { while (vers[id]) id = vers[id]; return id; };
  return { ...v, lots, sorties: (v.sorties || []).map((s) => (vers[s.lot] ? { ...s, lot: fin(s.lot) } : s)) };
}
