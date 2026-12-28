// Appellations courantes : région, couleur habituelle ('' si plusieurs), années de garde conseillées [dès, idéal, jusqu'à] après le millésime.
// Les années sont des repères généraux, pas une vérité : l'utilisateur peut toujours les corriger.
const T = `
Bordeaux|Pauillac,Saint-Julien,Saint-Estèphe,Margaux,Pessac-Léognan|Rouge|6,12,22
Bordeaux|Pomerol,Saint-Émilion Grand Cru,Saint-Émilion|Rouge|5,10,18
Bordeaux|Haut-Médoc,Médoc,Moulis-en-Médoc,Moulis,Listrac-Médoc,Graves,Lalande-de-Pomerol,Fronsac,Canon-Fronsac,Montagne-Saint-Émilion,Lussac-Saint-Émilion,Puisseguin-Saint-Émilion|Rouge|3,7,12
Bordeaux|Bordeaux Supérieur,Côtes de Bourg,Blaye Côtes de Bordeaux,Castillon Côtes de Bordeaux,Côtes de Bordeaux,Bordeaux|Rouge|2,4,7
Bordeaux|Sauternes,Barsac|Blanc|5,12,30
Bordeaux|Entre-Deux-Mers|Blanc|1,2,3
Bourgogne|Gevrey-Chambertin,Chambertin,Chambolle-Musigny,Vosne-Romanée,Nuits-Saint-Georges,Clos de Vougeot,Morey-Saint-Denis,Pommard,Volnay,Corton|Rouge|5,9,16
Bourgogne|Mercurey,Givry,Santenay,Savigny-lès-Beaune,Beaune,Aloxe-Corton,Fixin,Marsannay,Côte de Nuits-Villages,Côte de Beaune-Villages,Hautes-Côtes de Nuits,Hautes-Côtes de Beaune,Monthélie|Rouge|3,6,10
Bourgogne|Meursault,Puligny-Montrachet,Chassagne-Montrachet,Montrachet,Corton-Charlemagne|Blanc|4,7,13
Bourgogne|Chablis Grand Cru,Chablis Premier Cru|Blanc|4,7,12
Bourgogne|Petit Chablis,Chablis,Pouilly-Fuissé,Saint-Véran,Mâcon-Villages,Mâcon,Rully,Montagny,Viré-Clessé,Bourgogne Aligoté|Blanc|1,3,6
Bourgogne|Crémant de Bourgogne|Bulles|0,1,3
Bourgogne|Bourgogne||2,4,6
Beaujolais|Morgon,Moulin-à-Vent,Fleurie,Juliénas,Chénas,Côte de Brouilly,Brouilly,Chiroubles,Régnié,Saint-Amour|Rouge|2,4,8
Beaujolais|Beaujolais-Villages,Beaujolais Nouveau,Beaujolais|Rouge|0,1,3
Loire|Chinon,Bourgueil,Saint-Nicolas-de-Bourgueil,Saumur-Champigny|Rouge|2,5,10
Loire|Sancerre,Pouilly-Fumé,Menetou-Salon,Quincy,Reuilly|Blanc|1,3,5
Loire|Muscadet Sèvre et Maine,Muscadet,Touraine,Cheverny|Blanc|0,2,4
Loire|Vouvray,Montlouis-sur-Loire,Savennières,Saumur,Jasnières|Blanc|2,5,12
Loire|Coteaux du Layon,Quarts de Chaume,Bonnezeaux|Blanc|4,10,25
Loire|Anjou-Villages,Anjou||2,4,7
Loire|Cabernet d’Anjou,Rosé d’Anjou,Rosé de Loire|Rosé|0,1,2
Loire|Crémant de Loire|Bulles|0,1,3
Rhône|Côte-Rôtie,Hermitage,Cornas|Rouge|6,11,20
Rhône|Châteauneuf-du-Pape|Rouge|4,9,16
Rhône|Crozes-Hermitage,Saint-Joseph,Gigondas,Vacqueyras,Rasteau,Cairanne,Vinsobres,Lirac|Rouge|3,6,10
Rhône|Côtes du Rhône Villages,Côtes du Rhône,Ventoux,Luberon,Costières de Nîmes|Rouge|1,3,6
Rhône|Condrieu|Blanc|1,3,6
Rhône|Tavel|Rosé|0,1,3
Rhône|Clairette de Die|Bulles|0,1,2
Alsace|Alsace Grand Cru|Blanc|3,7,15
Alsace|Crémant d’Alsace|Bulles|0,1,3
Alsace|Riesling,Gewurztraminer,Pinot Gris,Sylvaner,Muscat d’Alsace,Pinot Blanc,Vin d’Alsace,Alsace|Blanc|1,4,7
Champagne|Champagne|Champagne|3,6,10
Provence|Bandol|Rouge|5,10,18
Provence|Côtes de Provence,Coteaux d’Aix-en-Provence,Coteaux Varois,Les Baux-de-Provence|Rosé|0,1,2
Provence|Cassis,Bellet,Palette||1,3,6
Languedoc|Pic Saint-Loup,Terrasses du Larzac,La Clape,Saint-Chinian,Faugères,Minervois,Corbières,Fitou,Languedoc|Rouge|2,4,8
Languedoc|Picpoul de Pinet|Blanc|0,1,2
Languedoc|Blanquette de Limoux,Crémant de Limoux|Bulles|0,1,3
Languedoc|Pays d’Oc||0,2,4
Roussillon|Côtes du Roussillon Villages,Côtes du Roussillon,Collioure|Rouge|2,5,9
Roussillon|Banyuls,Maury,Rivesaltes||3,10,25
Sud-Ouest|Madiran,Cahors|Rouge|4,8,15
Sud-Ouest|Bergerac,Fronton,Gaillac,Buzet,Saint-Mont,Irouléguy,Pécharmant,Marcillac|Rouge|2,4,7
Sud-Ouest|Jurançon,Monbazillac,Pacherenc du Vic-Bilh|Blanc|2,6,15
Sud-Ouest|Côtes de Gascogne|Blanc|0,1,2
Jura|Château-Chalon|Blanc|10,20,50
Jura|Crémant du Jura|Bulles|0,1,3
Jura|Arbois,Côtes du Jura,L’Étoile||3,6,12
Savoie|Vin de Savoie,Savoie,Roussette de Savoie,Chignin-Bergeron,Apremont|Blanc|0,2,5
Corse|Patrimonio,Ajaccio,Corse,Île de Beauté||1,3,6
Italie>Piémont|Barolo,Barbaresco|Rouge|7,12,22
Italie>Piémont|Barbera d’Asti,Barbera d’Alba|Rouge|2,5,9
Italie>Piémont|Asti|Bulles|0,1,2
Italie>Toscane|Brunello di Montalcino|Rouge|7,12,22
Italie>Toscane|Chianti Classico,Chianti|Rouge|2,5,9
Italie>Vénétie|Amarone della Valpolicella|Rouge|7,12,22
Italie>Vénétie|Valpolicella|Rouge|2,5,9
Italie>Vénétie|Prosecco|Bulles|0,1,2
Italie>Lombardie|Franciacorta|Bulles|0,1,2
Italie>Émilie-Romagne|Lambrusco|Bulles|0,1,2
Italie>Abruzzes|Montepulciano d’Abruzzo|Rouge|2,5,9
Italie>Pouilles|Primitivo|Rouge|2,5,9
Espagne>Rioja|Rioja|Rouge|3,7,14
Espagne>Castille-et-León|Ribera del Duero|Rouge|3,7,14
Espagne>Castille-et-León|Rueda|Blanc|0,2,4
Espagne>Catalogne|Priorat|Rouge|3,7,14
Espagne>Catalogne|Cava|Bulles|0,1,3
Espagne>Galice|Rías Baixas|Blanc|0,2,4
Portugal>Douro|Porto|Rouge|3,12,30
Portugal>Douro|Douro|Rouge|3,6,11
Portugal>Dão|Dão|Rouge|3,6,11
Portugal>Alentejo|Alentejo|Rouge|3,6,11
Portugal>Vinho Verde|Vinho Verde|Blanc|0,1,2`;
export const APPELLATIONS = T.trim().split('\n').flatMap((l) => {
  const [lieu, noms, col, g] = l.split('|'), [pays, reg] = lieu.includes('>') ? lieu.split('>') : ['France', lieu];
  return noms.split(',').map((nom) => ({ nom, pays, reg, col, garde: g.split(',').map(Number) }));
});
export const PAYS = ['France', 'Italie', 'Espagne', 'Portugal', 'Allemagne', 'Autriche', 'Suisse', 'Luxembourg', 'Grèce', 'Hongrie', 'Roumanie', 'Bulgarie', 'Moldavie', 'Croatie', 'Slovénie', 'Géorgie', 'Liban', 'Israël', 'Maroc', 'Algérie', 'Tunisie', 'Afrique du Sud', 'États-Unis', 'Canada', 'Chili', 'Argentine', 'Uruguay', 'Brésil', 'Australie', 'Nouvelle-Zélande', 'Angleterre', 'Chine', 'Japon'];

const n = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const appellation = (nom) => (n(nom) ? APPELLATIONS.find((a) => n(a.nom) === n(nom)) : undefined);
// Vins enregistrés avant la séparation du pays et de la région : « Italie » ou « Toscane, Italie » était noté comme région.
export function situer(v) {
  if (v.pays) return v;
  const a = appellation(v.app), bouts = String(v.reg ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const i = bouts.findIndex((x) => PAYS.some((p) => n(p) === n(x)));
  if (i >= 0) {
    const pays = PAYS.find((p) => n(p) === n(bouts[i])), reste = bouts.filter((_, j) => j !== i).join(', ');
    return { ...v, pays, reg: reste || (a?.pays === pays ? a.reg : '') };
  }
  const connue = APPELLATIONS.find((x) => n(x.reg) === n(v.reg)) || appellation(v.reg);
  return { ...v, pays: (v.reg ? connue : a)?.pays || '', reg: v.reg || a?.reg || '' };
}
