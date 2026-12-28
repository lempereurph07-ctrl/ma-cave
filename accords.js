// Conseil simple, sans intelligence artificielle : quelques familles de plats et des préférences de vins.
const n = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const F = [
  { m: /huitre|coquillage|moule|crevette|homard|langoust|crabe|fruits de mer|saint-jacques|sushi/, c: { Blanc: 5, Champagne: 4, Bulles: 3 }, r: /loire|alsace|bourgogne|champagne/, t: 'les fruits de mer' },
  { m: /sole|poisson|saumon|cabillaud|bar\b|truite|thon|dorade|lotte|turbot/, c: { Blanc: 5, Champagne: 3, Rosé: 2, Bulles: 2 }, r: /bourgogne|loire|alsace/, t: 'le poisson' },
  { m: /choucroute|quiche|tarte flambee|flammekueche/, c: { Blanc: 5, Bulles: 3 }, r: /alsace/, t: 'ce plat' },
  { m: /chevre/, c: { Blanc: 5, Rosé: 2 }, r: /loire/, t: 'le fromage de chèvre' },
  { m: /raclette|fondue|tartiflette|comte|fromage/, c: { Blanc: 5, Rouge: 2 }, r: /savoie|jura|bourgogne|alsace/, t: 'le fromage' },
  { m: /agneau|gigot|mouton|couscous|tajine/, c: { Rouge: 5, Rosé: 1 }, r: /bordeaux|provence|rhone|languedoc/, t: 'l’agneau' },
  { m: /boeuf|steak|entrecote|cote de|bourguignon|gibier|chevreuil|sanglier|canard|magret|cassoulet|daube|pot-au-feu/, c: { Rouge: 5 }, r: /bordeaux|bourgogne|rhone|sud-ouest/, t: 'une viande de caractère' },
  { m: /poulet|volaille|dinde|chapon|pintade|veau|porc|lapin|blanquette/, c: { Rouge: 4, Blanc: 4, Champagne: 2 }, r: /bourgogne|loire|beaujolais/, t: 'une viande délicate' },
  { m: /pizza|pates|lasagne|barbecue|grillade|merguez|saucisse|charcuterie/, c: { Rouge: 4, Rosé: 4 }, r: /provence|rhone|languedoc|italie|loire/, t: 'ce plat' },
  { m: /salade|ratatouille|legume|tomate|tapas/, c: { Rosé: 5, Blanc: 3 }, r: /provence|loire/, t: 'ce plat' },
  { m: /aperitif|apero|dessert|gateau|tarte|fruit/, c: { Champagne: 5, Bulles: 5, Blanc: 2 }, r: /champagne|alsace|loire/, t: 'ce moment' },
];
export function conseilSimple(plat, vins) {
  const f = F.find((x) => x.m.test(n(plat)));
  if (!f) return [];
  const an = new Date().getFullYear();
  const note = (v) => (f.c[v.col] || -9) * 2 + (f.r.test(n([v.reg, v.pays].join(' '))) ? 3 : 0)
    + (!v.ideal ? 0 : v.de && an < v.de ? -4 : v.a && an > v.a ? -2 : 2 - Math.min(2, Math.abs(v.ideal - an) / 2));
  return vins.map((v) => ({ v, s: note(v) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3)
    .map(({ v }) => ({ id: v.id, raison: `Un ${v.col === 'Bulles' ? 'vin effervescent' : v.col === 'Champagne' ? 'champagne' : 'vin ' + v.col.toLowerCase()} va bien avec ${f.t}.` + (v.ideal && v.ideal === an ? ' C’est son année idéale.' : '') }));
}
