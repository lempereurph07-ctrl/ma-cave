// Cépages : lecture et écriture du texte, et assemblage habituel de chaque appellation en attendant mieux.
// Ces assemblages sont des repères généraux ; un domaine peut faire autrement. Sans nombre : proportions trop variables pour être annoncées.
const T = `
Pauillac,Saint-Julien,Saint-Estèphe,Margaux,Pessac-Léognan,Haut-Médoc,Médoc,Moulis-en-Médoc,Moulis,Listrac-Médoc,Graves|Rouge|Cabernet sauvignon 60,Merlot 35,Cabernet franc 5
Pomerol,Saint-Émilion,Lalande-de-Pomerol,Fronsac,Canon-Fronsac,Montagne-Saint-Émilion,Lussac-Saint-Émilion,Puisseguin-Saint-Émilion|Rouge|Merlot 75,Cabernet franc 20,Cabernet sauvignon 5
Bordeaux,Côtes de Bourg,Blaye Côtes de Bordeaux,Castillon Côtes de Bordeaux,Côtes de Bordeaux|Rouge|Merlot 65,Cabernet sauvignon 25,Cabernet franc 10
Bordeaux,Entre-Deux-Mers,Graves,Pessac-Léognan|Blanc|Sauvignon blanc 60,Sémillon 40
Sauternes,Barsac,Monbazillac|Blanc|Sémillon 80,Sauvignon blanc 20
Bourgogne Aligoté|Blanc|Aligoté 100
Bourgogne,Gevrey-Chambertin,Chambertin,Chambolle-Musigny,Vosne-Romanée,Nuits-Saint-Georges,Clos de Vougeot,Morey-Saint-Denis,Pommard,Volnay,Corton,Mercurey,Givry,Santenay,Savigny-lès-Beaune,Beaune,Aloxe-Corton,Fixin,Marsannay,Côte de Nuits-Villages,Côte de Beaune-Villages,Hautes-Côtes de Nuits,Hautes-Côtes de Beaune,Monthélie,Rully,Chassagne-Montrachet|Rouge|Pinot noir 100
Bourgogne,Meursault,Puligny-Montrachet,Chassagne-Montrachet,Montrachet,Corton-Charlemagne,Corton,Chablis,Petit Chablis,Pouilly-Fuissé,Saint-Véran,Mâcon-Villages,Mâcon,Rully,Montagny,Viré-Clessé,Mercurey,Givry,Santenay,Savigny-lès-Beaune,Beaune,Hautes-Côtes de Nuits,Hautes-Côtes de Beaune|Blanc|Chardonnay 100
Crémant de Bourgogne|Bulles|Pinot noir,Chardonnay
Morgon,Moulin-à-Vent,Fleurie,Juliénas,Chénas,Côte de Brouilly,Brouilly,Chiroubles,Régnié,Saint-Amour,Beaujolais|Rouge|Gamay 100
Beaujolais|Blanc|Chardonnay 100
Chinon,Bourgueil,Saint-Nicolas-de-Bourgueil,Saumur-Champigny,Saumur|Rouge|Cabernet franc 100
Anjou,Anjou-Villages|Rouge|Cabernet franc,Cabernet sauvignon
Sancerre,Pouilly-Fumé,Menetou-Salon,Quincy,Reuilly,Touraine|Blanc|Sauvignon blanc 100
Sancerre,Menetou-Salon,Reuilly|Rouge|Pinot noir 100
Muscadet|Blanc|Melon de Bourgogne 100
Vouvray,Montlouis-sur-Loire,Savennières,Saumur,Jasnières,Coteaux du Layon,Quarts de Chaume,Bonnezeaux,Anjou,Chinon|Blanc|Chenin 100
Vouvray,Montlouis-sur-Loire|Bulles|Chenin 100
Cabernet d’Anjou|Rosé|Cabernet franc,Cabernet sauvignon
Rosé d’Anjou|Rosé|Grolleau,Gamay
Crémant de Loire|Bulles|Chenin,Chardonnay,Cabernet franc
Côte-Rôtie|Rouge|Syrah 95,Viognier 5
Hermitage,Cornas,Crozes-Hermitage,Saint-Joseph|Rouge|Syrah 100
Hermitage,Crozes-Hermitage,Saint-Joseph|Blanc|Marsanne,Roussanne
Châteauneuf-du-Pape|Rouge|Grenache 70,Syrah 15,Mourvèdre 15
Gigondas,Vacqueyras,Rasteau,Cairanne,Vinsobres,Lirac|Rouge|Grenache 65,Syrah 20,Mourvèdre 15
Côtes du Rhône|Rouge|Grenache 60,Syrah 30,Mourvèdre 10
Ventoux,Luberon,Costières de Nîmes|Rouge|Grenache,Syrah
Condrieu|Blanc|Viognier 100
Tavel|Rosé|Grenache,Cinsault
Clairette de Die|Bulles|Muscat 80,Clairette 20
Riesling|Blanc|Riesling 100
Gewurztraminer|Blanc|Gewurztraminer 100
Pinot Gris|Blanc|Pinot gris 100
Sylvaner|Blanc|Sylvaner 100
Muscat d’Alsace|Blanc|Muscat 100
Pinot Blanc|Blanc|Pinot blanc,Auxerrois
Crémant d’Alsace|Bulles|Pinot blanc,Auxerrois
Champagne|Champagne|Pinot noir,Meunier,Chardonnay
Bandol|Rouge|Mourvèdre 70,Grenache 20,Cinsault 10
Bandol,Côtes de Provence,Coteaux d’Aix-en-Provence,Coteaux Varois,Les Baux-de-Provence|Rosé|Grenache,Cinsault,Syrah
Pic Saint-Loup|Rouge|Syrah 60,Grenache 30,Mourvèdre 10
Terrasses du Larzac,La Clape,Saint-Chinian,Faugères,Minervois,Corbières,Languedoc,Côtes du Roussillon|Rouge|Syrah,Grenache,Mourvèdre,Carignan
Fitou|Rouge|Carignan,Grenache,Syrah
Collioure|Rouge|Grenache,Syrah,Mourvèdre
Banyuls,Maury|Rouge|Grenache
Picpoul de Pinet|Blanc|Piquepoul blanc 100
Blanquette de Limoux|Bulles|Mauzac 90,Chardonnay 5,Chenin 5
Crémant de Limoux|Bulles|Chardonnay,Chenin
Madiran|Rouge|Tannat 60,Cabernet franc 20,Cabernet sauvignon 20
Cahors|Rouge|Malbec 85,Merlot 10,Tannat 5
Bergerac,Buzet,Pécharmant|Rouge|Merlot,Cabernet sauvignon,Cabernet franc
Fronton|Rouge|Négrette
Irouléguy|Rouge|Tannat,Cabernet franc
Marcillac|Rouge|Fer servadou 100
Jurançon,Pacherenc du Vic-Bilh|Blanc|Petit manseng,Gros manseng
Côtes de Gascogne|Blanc|Colombard,Ugni blanc
Château-Chalon|Blanc|Savagnin 100
Arbois,Côtes du Jura,L’Étoile|Blanc|Chardonnay,Savagnin
Arbois,Côtes du Jura|Rouge|Poulsard,Trousseau,Pinot noir
Roussette de Savoie|Blanc|Altesse 100
Chignin-Bergeron|Blanc|Roussanne 100
Apremont|Blanc|Jacquère 100
Patrimonio|Rouge|Nielluccio 90,Grenache 10
Ajaccio|Rouge|Sciaccarello
Barolo,Barbaresco|Rouge|Nebbiolo 100
Barbera d’Asti,Barbera d’Alba|Rouge|Barbera 100
Asti|Bulles|Moscato 100
Brunello di Montalcino|Rouge|Sangiovese 100
Chianti,Chianti Classico|Rouge|Sangiovese
Amarone della Valpolicella,Valpolicella|Rouge|Corvina,Corvinone,Rondinella
Prosecco|Bulles|Glera 100
Franciacorta|Bulles|Chardonnay,Pinot noir
Montepulciano d’Abruzzo|Rouge|Montepulciano 100
Primitivo|Rouge|Primitivo 100
Rioja|Rouge|Tempranillo 85,Garnacha 10,Graciano 5
Ribera del Duero|Rouge|Tempranillo 100
Rueda|Blanc|Verdejo 100
Rías Baixas|Blanc|Albariño 100
Priorat|Rouge|Garnacha,Cariñena
Cava|Bulles|Macabeo,Xarel·lo,Parellada
Porto,Douro|Rouge|Touriga nacional,Touriga franca,Tinta roriz
Dão|Rouge|Touriga nacional,Tinta roriz`;
const n = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const TABLE = T.trim().split('\n').flatMap((l) => {
  const [noms, col, c] = l.split('|');
  const cepages = c.split(',').map((x) => { const m = /^(.*?)(?: (\d+))?$/.exec(x); return { nom: m[1], part: m[2] ? +m[2] : null }; });
  return noms.split(',').map((x) => ({ app: n(x), col, cepages }));
}).sort((a, b) => b.app.length - a.app.length); // le nom le plus précis d'abord

// Assemblage habituel de l'appellation, dans la couleur du vin. « Chablis Premier Cru Fourchaume » suit « Chablis ».
export function habituels({ app, col }) {
  const a = n(app).replace(/^(vin d )?alsace (?=[a-z])(?!grand cru)/, '') + ' ';
  return TABLE.find((x) => x.col === col && a.startsWith(x.app + ' '))?.cepages || [];
}
export const pourcent = (p) => `${String(p).replace('.', ',')} %`;
export const ecrire = (l) => (l || []).map((c) => (c.part == null ? c.nom : `${c.nom} ${pourcent(c.part)}`)).join(', ');
const total = (l) => l.reduce((t, c) => t + (c.part || 0), 0);
// « Merlot 60 %, Cabernet franc 40 % », « 60% Merlot / 40% Cabernet franc », « Merlot 62,5 % »…
export function lire(texte) {
  const l = String(texte ?? '').split(/,(?!\d)|[;/+\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = /(\d+(?:[.,]\d+)?)\s*%?/.exec(x);
    return { nom: (m ? x.replace(m[0], ' ') : x).replace(/[%:()]/g, ' ').replace(/\s+/g, ' ').trim(), part: m ? +m[1].replace(',', '.') : null };
  });
  if (l.some((c) => !c.nom)) throw new Error('Écrivez chaque cépage avec sa part, par exemple : Merlot 60 %, Cabernet franc 40 %.');
  if (total(l) > 101) throw new Error('Le total des cépages dépasse 100 %.');
  return l;
}
// Réponse venue d'ailleurs : on ne garde que ce qui a la bonne forme, et aucune proportion si le total est impossible.
export function verifier(l) {
  const r = (Array.isArray(l) ? l : []).filter((c) => typeof c?.nom === 'string' && c.nom.trim()).slice(0, 13)
    .map((c) => ({ nom: c.nom.trim().slice(0, 40), part: typeof c.part === 'number' && c.part > 0 && c.part <= 100 ? Math.round(c.part * 10) / 10 : null }));
  return total(r) > 101 ? r.map((c) => ({ ...c, part: null })) : r;
}
