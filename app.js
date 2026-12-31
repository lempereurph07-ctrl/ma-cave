import * as D from './donnees.js';
import * as Compte from './compte.js';
import * as IA from './ia.js';
import * as Lecture from './lecture.js';
import { conseilSimple } from './accords.js';
import * as C from './cepages.js';
import { fusionner } from './achats.js';
import { APPELLATIONS, PAYS, appellation, situer } from './appellations.js';

const app = document.getElementById('app');
const h = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sans = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const AN = new Date().getFullYear();
const LISTES = { Rouge: 'Rouges', Blanc: 'Blancs', Rosé: 'Rosés', Champagne: 'Champagnes', Bulles: 'Autres bulles' };
const HEX = { Rouge: '#a3214b', Blanc: '#e6cf6e', Rosé: '#f2a08f', Champagne: '#dcc08c', Bulles: '#a9bd93' };
const bout = (n) => `${n} bouteille${n > 1 ? 's' : ''}`;
const euro = (p) => (p == null ? '' : p.toLocaleString('fr-FR', { minimumFractionDigits: p % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €');
const jour = (d) => (d ? d.split('-').reverse().join('/') : '');
const aujourdhui = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

const I = { accueil: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', cave: 'M4 4h16v16H4zM4 12h16M12 4v16', entrer: 'M12 3v11M7 10l5 5 5-5M4 20h16', sortir: 'M12 15V4M7 9l5-5 5 5M4 20h16',
  accord: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 5-4 9h4', retour: 'M15 5l-7 7 7 7', suite: 'M9 5l7 7-7 7', photo: 'M4 8h4l2-3h4l2 3h4v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',
  declin: 'M3 7l6 6 4-4 8 8M21 11v6h-6', resume: 'M5 20v-8M12 20V4M19 20v-5', ok: 'M5 13l5 5L20 7', cadeau: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-3-4s3 4 3 4c0 0 1-4 3-4s2 4-3 4', fermer: 'M6 6l12 12M18 6L6 18', chercher: 'M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM16 16l5 5', reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z' };
const ic = (n, t = 24) => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${I[n]}"/></svg>`;
const bouteille = (col, l) => `<svg aria-hidden="true" width="${l}" height="${l * 3}" viewBox="0 0 40 120"><path d="M15 3h10v31c0 8 11 10 11 24v53a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V58c0-14 11-16 11-24z" fill="${HEX[col]}"/><path d="M27 38c2 6 9 9 9 20v53a6 6 0 0 1-6 6h-5z" fill="#24101a" fill-opacity=".22"/><path d="M15 3h10v22H15z" fill="#24101a" fill-opacity=".45"/><path d="M4 66h32v32H4z" fill="#fff"/><path d="M10 75h20M13 82h14M15 89h10" stroke="#24101a" stroke-width="2"/></svg>`;
const tete = (titre, retour = '#/', classe = '') => `<header class="tete ${classe}"><a class="rond" href="${retour}" data-act="retour" aria-label="Retour">${ic('retour')}</a><h1>${h(titre)}</h1></header>`;
const nav = (c) => `<nav aria-label="Menu">${[['', 'Accueil', 'accueil'], ['cave', 'Ma cave', 'cave'], ['entrer', 'Entrer', 'entrer'], ['sortir', 'Sortir', 'sortir'], ['accord', 'Accord', 'accord']]
  .map(([r, t, i]) => `<a href="#/${r}"${r === c ? ' aria-current="page"' : ''}>${ic(i)}${t}</a>`).join('')}</nav>`;
const champ = (nom, label, val = '', attrs = '') => `<label class="champ">${label}<input name="${nom}" value="${h(val)}" ${attrs}></label>`;
let finAvis;
const avis = (t) => { const a = document.getElementById('avis'); a.textContent = t; clearTimeout(finAvis); finAvis = setTimeout(() => (a.textContent = ''), Math.max(5000, t.length * 70)); };

// ---- Données en mémoire ----
let vins = [], etat = { tri: 'reg', q: '' }, brouillon = null, camera = null, etatSauvegarde = '';
const qte = (v) => v.lots.reduce((t, l) => t + l.reste, 0);
const prix = (v) => { const p = v.lots.filter((l) => l.reste > 0 && l.prix != null).map((l) => l.prix); return p.length ? Math.min(...p) : null; };
const enCave = () => vins.filter((v) => !v.sup && qte(v) > 0);
const trouver = (id) => vins.find((v) => v.id === id && !v.sup);
const nomVin = (v) => [v.app || v.dom, v.an].filter(Boolean).join(' ');
const charger = async () => { vins = (await D.tousLesVins()).map((v) => fusionner(situer(v))); };
const enregistrer = async (v) => { const s = await D.enregistrer(fusionner(v)); await charger(); planifier(); return s; };
let minuteur;
const planifier = () => { clearTimeout(minuteur); minuteur = setTimeout(sauvegarder, 1200); };
let transfert = null; // texte de l'étape en cours, pendant la copie de l'ancienne sauvegarde vers le compte
async function sauvegarder() {
  const g = await D.lire('github'), c = await Compte.actuel();
  if (transfert || (!c && !g)) return;
  try {
    if (c && g) return await copier();
    const change = await D.synchroniser();
    etatSauvegarde = '';
    if (change) { await charger(); if (/^#?\/?(cave.*|liste.*|pays.*)?$/.test(location.hash) && !document.activeElement?.matches('input')) afficher(); }
  } catch (e) { etatSauvegarde = e instanceof TypeError ? '' : e.message; if (etatSauvegarde) avis(etatSauvegarde); }
}
async function copier() {
  const dire = (t) => { transfert = t; const z = document.getElementById('etape'); if (z) z.textContent = t; };
  dire('Préparation…');
  const ici = () => /^#\/transfert/.test(location.hash);
  try {
    const n = await Compte.transferer(dire);
    transfert = null; etatSauvegarde = ''; await charger();
    const t = `${n.vins} vin${n.vins > 1 ? 's différents' : ''} (${bout(enCave().reduce((q, v) => q + qte(v), 0))} en tout) et ${n.photos} photo${n.photos > 1 ? 's' : ''} copiés et vérifiés.${n.absentes ? ` ${n.absentes} photo${n.absentes > 1 ? 's' : ''} manquai${n.absentes > 1 ? 'en' : ''}t déjà dans l’ancienne sauvegarde.` : ''}`;
    if (ici()) fini('Votre cave est dans votre compte', `${t} L’ancienne copie reste en place sur GitHub.`); else avis(t);
  } catch (e) {
    transfert = null; await charger();
    etatSauvegarde = e instanceof TypeError ? 'Connexion perdue pendant la copie de votre cave. Elle reprendra toute seule.' : e.message;
    avis(etatSauvegarde); if (ici()) aller('#/', true);
  }
}

// ---- Cépages ----
// cepSource : 'etiquette', 'millesime', 'domaine' (trouvés), 'appellation' (estimation), '' (écrits à la main). cepVu : jour de la recherche.
const cepages = (v) => v.cepages ?? C.habituels(v);
const complet = (v) => v.cepages.every((c) => c.part != null);
const aChercher = (v) => (v.idealSource === 'estime' && v.an && !v.idealVu) || !v.cepVu && (!v.cepages || (v.cepSource === 'etiquette' && v.cepages.some((c) => c.part == null)));
const recherches = new Set(); // vins en cours de recherche
const lienSite = (u) => (/^https?:\/\//.test(u || '') ? ` <a href="${h(u)}" target="_blank" rel="noopener noreferrer">${h(new URL(u).hostname.replace(/^www\./, ''))}</a>` : '');
function blocCepages(v, ia, message = '') {
  const l = cepages(v), encours = recherches.has(v.id);
  const site = lienSite(v.cepLien);
  const origine = !l.length ? '' : !v.cepages ? 'Estimation d’après l’appellation, à corriger avec « Modifier ».'
    : { etiquette: 'Lu sur l’étiquette.', millesime: `Trouvé sur internet pour ${v.an} :${site}`, domaine: `Trouvé sur internet pour ce vin, sans précision ${v.an ? `pour ${v.an}` : 'd’année'} :${site}`, appellation: `Estimation d’après l’appellation, à corriger avec « Modifier ».${site}` }[v.cepSource] || '';
  const bouton = !encours && ia && (!l.length || !['', 'millesime'].includes(v.cepSource)) ? `<button class="lien" data-act="chercherCepages" data-id="${v.id}">${v.cepVu ? 'Chercher à nouveau' : 'Chercher sur internet'}</button>` : '';
  return `<div class="ligne"><h2>Cépages</h2>${bouton}</div>${l.length ? `<ul class="cepages">${l.map((c) => `<li><span>${h(c.nom)}</span><i>${c.part ? `<i style="width:${Math.min(100, c.part)}%"></i>` : ''}</i><b>${c.part == null ? '' : C.pourcent(c.part)}</b></li>`).join('')}</ul>` : encours ? '' : '<p>Non renseignés.</p>'}
${encours ? '<p class="gris" role="status">Recherche sur internet…</p>' : `${origine ? `<p class="gris">${origine}</p>` : ''}${message ? `<p class="gris">${h(message)}</p>` : ''}${!ia && !v.cepages ? '<p class="gris">Avec Claude activé dans les réglages, l’application les cherche sur internet.</p>' : ''}`}`;
}
// ---- Année à boire ----
// idealSource : 'estime' (pas encore vérifiée), 'internet' (vérifiée, voir idealLien), 'main' (écrite ou gardée par la personne), absent pour les vins d'avant la version 20.
// propose : année trouvée qui attend l'accord de la personne. idealVu : jour de la vérification.
const periode = (x) => `${x.ideal}${x.de && x.a ? ` (de ${x.de} à ${x.a})` : ''}`;
const proposition = (v) => `<div class="note"><p>Année proposée : <b>${periode(v.propose)}</b>${v.ideal ? `, au lieu de ${v.ideal}` : ''}.</p><p class="gris">D’après${lienSite(v.propose.lien)}</p><div class="deux" style="margin-top:8px"><button class="btn" data-act="accepterAnnee" data-id="${v.id}">Accepter</button><button class="btn clair" data-act="garderAnnee" data-id="${v.id}">${v.ideal ? `Garder ${v.ideal}` : 'Refuser'}</button></div></div>`;
function blocIdeal(v, ia) {
  const pos = v.ideal && v.de && v.a > v.de ? Math.max(0, Math.min(100, ((v.ideal - v.de) / (v.a - v.de)) * 100)) : null;
  const origine = !v.ideal ? '' : v.idealSource === 'internet' ? `Vérifié sur internet :${lienSite(v.idealLien)}` : v.idealSource === 'main' ? '' : v.idealVu ? 'Estimation : la recherche sur internet n’a pas donné d’année.' : 'Estimation, pas vérifiée sur internet.';
  const bouton = !v.propose && ia && v.an && !v.idealVu && !recherches.has(v.id) ? `<button class="lien" data-act="chercherCepages" data-id="${v.id}" aria-label="Vérifier l’année sur internet">${v.ideal ? 'Vérifier' : 'Vérifier l’année sur internet'}</button>` : '';
  return `${v.ideal || bouton ? `<div class="ligne">${v.ideal ? `<h2>À boire idéalement en ${v.ideal}</h2>` : ''}${bouton}</div>` : ''}${pos == null ? '' : `<div class="ligne"><span>Dès ${v.de}</span><div class="frise" aria-hidden="true"><i style="left:${pos}%"></i></div><span>Jusqu’en ${v.a}</span></div>`}${origine ? `<p class="gris">${origine}</p>` : ''}${v.propose ? proposition(v) : ''}`;
}
async function montrerInfos(id, message) {
  const ia = await IA.active(), z = document.getElementById('cepages'), v = trouver(id);
  if (z?.dataset.id === id && v) { z.innerHTML = blocCepages(v, ia, message); document.getElementById('ideal').innerHTML = blocIdeal(v, ia); document.getElementById('alcool').innerHTML = blocAlcool(v, ia); }
}
const RANG = { millesime: 3, domaine: 2, etiquette: 1.5, appellation: 1 };
// Une seule recherche par vin pour les cépages et l'année à boire. Rend le message d'erreur, ou ''.
async function chercher(id, demande = false) {
  if (recherches.has(id)) return '';
  recherches.add(id);
  let message = '', erreur = '';
  try {
    await montrerInfos(id);
    const avant = trouver(id), r = await IA.chercher(avant), v = trouver(id);
    // Le vin a pu être corrigé ou supprimé pendant la recherche : ce que la personne a écrit l'emporte.
    if (v && IDENTITE.every((k) => (v[k] || '') === (avant[k] || ''))) {
      const n = { ...v, cepVu: aujourdhui(), idealVu: aujourdhui() }, main = v.cepSource === '' && (v.cepages?.length || !demande);
      const mieux = r.cepages.length && !main && v.cepSource === avant.cepSource && !(v.cepSource === 'etiquette' && complet(v)) && RANG[r.source] >= (RANG[v.cepSource] || 0);
      if (mieux) Object.assign(n, { cepages: r.cepages, cepSource: r.source, cepLien: r.lien });
      else if (!main && !(v.cepSource === 'etiquette' && complet(v))) message = 'La recherche n’a rien trouvé de plus précis.';
      if (r.garde && v.ideal === avant.ideal && v.idealSource === avant.idealSource && (v.idealSource !== 'main' || demande)) {
        const { lien, ...annees } = r.garde;
        if (v.idealSource === 'estime' || v.ideal === annees.ideal) Object.assign(n, annees, { idealSource: 'internet', idealLien: lien, propose: undefined });
        else n.propose = r.garde; // vin déjà en cave : la personne décide
      }
      if (r.degre && !v.alc) Object.assign(n, { alc: r.degre.alc, alcSource: 'internet', alcLien: r.degre.lien });
      await enregistrer(n);
    }
  } catch (e) { message = erreur = e.message; } finally { recherches.delete(id); await montrerInfos(id, message); }
  return erreur;
}
// Juste après le rangement : la vérification se fait pendant que l'écran « C'est rangé » est affiché, sans rien bloquer.
async function verifierRange(id) {
  if (!(await IA.active()) || !aChercher(trouver(id))) return;
  const dire = (t) => { const z = document.getElementById('verif'); if (z?.dataset.id === id) z.textContent = t; };
  dire('Je vérifie l’année à boire et les cépages sur internet…');
  const erreur = await chercher(id), v = trouver(id);
  dire(!v ? '' : erreur ? 'Je n’ai pas pu vérifier l’année à boire. Je réessaierai quand vous ouvrirez la fiche du vin.' : v.idealSource === 'internet' ? `Année à boire vérifiée sur internet : ${periode(v)}.` : v.ideal && v.idealSource === 'estime' ? `Je n’ai pas trouvé d’année sur internet : ${v.ideal} reste une estimation.` : '');
}
// ---- Vérifier les années des vins déjà en cave ----
const aVerifier = () => enCave().filter((v) => v.an && !v.idealVu && !v.propose && v.idealSource !== 'main');
const proposes = () => enCave().filter((v) => v.propose);
let verification = null; // { total, fait, stop, message }
const dollars = (x) => x.toLocaleString('fr-FR', { style: 'currency', currency: 'USD' });
async function corpsAnnees() {
  const l = aVerifier(), p = proposes(), t = verification;
  const etape = t?.encours ? `<p role="status">Vérification en cours : ${t.fait} sur ${t.total}.</p><button class="btn clair" data-act="arreterAnnees">Arrêter</button>`
    : !(await IA.active()) ? '<p>La vérification sur internet se fait avec Claude. <a href="#/reglages">Activer Claude dans les réglages</a></p>'
    : l.length ? `<p>${l.length} vin${l.length > 1 ? 's ont une année' : ' a une année'} qui n’a pas été vérifiée. La recherche coûte 1 à 3 centimes par vin, soit au plus environ ${dollars(l.length * 0.03)}.</p><button class="btn" data-act="verifierAnnees">Vérifier ${l.length > 1 ? `mes ${l.length} vins` : 'ce vin'}</button>` : p.length ? '' : '<p>Toutes les années de votre cave sont vérifiées ou écrites par vous.</p>';
  return `${etape}${t?.message ? `<p class="note">${h(t.message)}</p>` : ''}${p.length ? `<h2>À vous de choisir</h2>${p.map((v) => `<div>${rang(v)}${proposition(v)}</div>`).join('')}` : t && !t.encours && !t.message ? '<p class="gris">Aucune nouvelle année à vous proposer.</p>' : ''}`;
}
const annees = async () => `${tete('Années à boire')}<main id="annees">${await corpsAnnees()}</main>${nav('cave')}`;
const majAnnees = async () => { const t = await corpsAnnees(), z = document.getElementById('annees'); if (z) z.innerHTML = t; };
async function verifierAnnees() {
  if (verification?.encours) return;
  const l = aVerifier().map((v) => v.id), t = (verification = { total: l.length, fait: 0, encours: true, stop: false, message: '' });
  await majAnnees();
  for (const id of l) {
    if (t.stop) break;
    if (trouver(id)) { const e = await chercher(id); if (e && !/n’a rien donné|n’a pas abouti/.test(e)) { t.message = `${e} La vérification s’est arrêtée ; vous pouvez la reprendre.`; break; } }
    t.fait++; await majAnnees();
  }
  t.encours = false; await majAnnees();
}
async function repondreAnnee(id, oui) {
  const v = trouver(id);
  if (!v?.propose) return;
  const { lien, ...annees } = v.propose;
  await enregistrer({ ...v, propose: undefined, ...(oui ? { ...annees, idealSource: 'internet', idealLien: lien } : { idealSource: 'main' }) });
  avis(oui ? `C’est noté : à boire en ${annees.ideal}.` : 'L’année n’a pas changé.');
  await majAnnees(); await montrerInfos(id);
}
// D'où vient l'année à boire après une saisie : changée par la personne, ou toujours une estimation à vérifier.
function avecAnnee(v, avant, change) {
  if (change) return { ...v, idealSource: v.ideal ? 'main' : 'estime', idealLien: '', idealVu: undefined, propose: undefined };
  if (avant && !IDENTITE.every((k) => (v[k] || '') === (avant[k] || ''))) return { ...v, propose: undefined, ...(v.idealSource !== 'main' && { idealVu: undefined, ...(v.idealSource && { idealSource: 'estime', idealLien: '' }) }) };
  return v;
}
// ---- Degré d'alcool ----
// alcSource : 'etiquette', 'internet' (voir alcLien) ou '' (écrit à la main). alcVu : la photo a déjà été lue.
const vol = (x) => `${String(x).replace('.', ',')} % vol.`;
function blocAlcool(v, ia) {
  const cherche = recherches.has(v.id);
  return `<dt>Degré d’alcool</dt><dd>${v.alc ? vol(v.alc) : cherche ? '…' : 'Non renseigné'}</dd>${v.alc ? (v.alcSource === 'internet' ? `<dd class="gris">${lienSite(v.alcLien)}</dd>` : '')
    : ia && !cherche ? `<dd><button class="lien" data-act="chercherCepages" data-id="${v.id}" aria-label="Chercher le degré sur internet">Chercher</button></dd>` : ''}`;
}
async function lireDegre(id) {
  const v = trouver(id), photo = await D.photo(v.photo);
  if (!photo) return;
  const alc = await IA.lireDegre(photo), n = trouver(id);
  if (n && n.photo === v.photo && !n.alc) { await enregistrer({ ...n, alcVu: aujourdhui(), ...(alc && { alc, alcSource: 'etiquette' }) }); await montrerInfos(id); }
}
const IDENTITE = ['dom', 'app', 'an', 'col'];
const champCepages = (l) => { const t = h(C.ecrire(l)); return `<label class="champ">Cépages<textarea name="cepages" rows="2" autocomplete="off" placeholder="Merlot 60 %, Cabernet franc 40 %">${t}</textarea></label><input type="hidden" name="cepInit" value="${t}">`; };
// Complète le vin avec le champ « Cépages ». Texte inchangé : on garde ce qu'on savait, sauf si le vin lui-même a changé.
function avecCepages(v, f, avant) {
  const t = String(f.get('cepages')).replace(/\s+/g, ' ').trim();
  if (t !== String(f.get('cepInit'))) { try { return { ...v, cepages: C.lire(t), cepSource: '', cepLien: '' }; } catch (e) { throw ['cepages', e.message]; } }
  if (!avant || v.cepSource === '' || IDENTITE.every((k) => (v[k] || '') === (avant[k] || ''))) return v;
  return { ...v, cepVu: undefined, ...(v.cepSource !== 'etiquette' && { cepages: undefined, cepSource: undefined, cepLien: undefined }) };
}

// ---- Écrans ----
const cmp = (a, b, k) => (k === 'prix' ? prix(a) ?? 1e9 : a[k] || 1e9) - (k === 'prix' ? prix(b) ?? 1e9 : b[k] || 1e9);
const lieu = (v) => [v.reg, v.pays].filter((x, i, l) => x && l.indexOf(x) === i).join(', ');
// Première ligne : le nom et l'année, en gras ; dessous, l'appellation.
const titre = (v) => [v.dom || v.app, v.an].filter(Boolean).join(' ');
const sousTitre = (v) => (v.dom ? v.app || '' : '');
const intitule = (v) => `<b>${h(titre(v))}</b>${sousTitre(v) ? `<small class="app">${h(sousTitre(v))}</small>` : ''}`;
// Sans année « jusque », on ne donne que l'année idéale : rien n'est inventé.
// En déclin : la dernière année pour le boire est passée. À boire maintenant : de l'année idéale à la dernière année, comprises ;
// sans dernière année connue, rien ne dit que le vin décline : il reste à boire.
const enDeclin = (v) => !!v.a && v.a < AN;
const maintenant = (v) => !!v.ideal && v.ideal <= AN && !enDeclin(v);
const rangDeclin = (v) => (enDeclin(v) ? 1 : v.ideal ? 0 : 2);
const parFin = (x, y) => (x.a || 9999) - (y.a || 9999) || cmp(x, y, 'ideal');
const aBoire = (v) => (!v.ideal ? '' : v.a > v.ideal ? `À boire entre ${v.ideal} et ${v.a}` : `À boire en ${v.ideal}`);
// La quantité et les années à boire ressortent ; le prix ne passe devant que dans le tri par prix.
const rang = (v, lien = `#/vin/${v.id}`, parPrix = false) => {
  const p = euro(prix(v)), france = sans(v.pays) === 'france', reg = sans(v.reg) === sans(v.app) ? '' : v.reg; // « Rioja » n'est pas répété
  const ou = france && v.reg ? reg : lieu({ reg, pays: v.pays });
  return `<a class="rang" href="${lien}">${bouteille(v.col, 21)}<span>${intitule(v)}${ou ? `<small>${h(ou)}</small>` : ''}${v.ideal ? `<small><strong>${aBoire(v)}</strong></small>` : ''}</span><span class="fin">${parPrix && p ? `<b>${p}</b><small>${qte(v)} en cave</small>` : `<b>${qte(v)}</b><small>en cave</small>${p ? `<small>${p}</small>` : ''}`}</span></a>`;
};

async function accueil() {
  const l = enCave(), a = l.filter(maintenant).sort(parFin);
  const c = await Compte.actuel(), g = await D.lire('github');
  if (Compte.possible && !c && !g && !vins.length && !(await D.lire('sansCompte'))) return bienvenue();
  return `<section class="hero sombre vigne"><div class="ligne"><h1>Ma cave</h1><span class="ligne"><span class="total"><b>${l.reduce((t, v) => t + qte(v), 0)}</b> bouteilles</span><a class="rond" href="#/reglages" aria-label="Réglages">${ic('reglages')}</a></span></div>
<div class="tuiles">${IA.COULEURS.map((c) => `<a class="tuile c-${c}" href="#/liste/${encodeURIComponent(c)}"><b>${l.filter((v) => v.col === c).reduce((t, v) => t + qte(v), 0)}</b>${LISTES[c]}</a>`).join('')}</div></section>
<main class="accueil"><div class="cote">${c?.perdu ? '<p class="note">Votre cave n’est plus sauvegardée. <a href="#/connexion">Se reconnecter</a></p>' : !c && !g ? `<p class="note">Vos vins ne sont enregistrés que sur cet appareil. ${Compte.possible ? '<a href="#/creer">Créer un compte</a>' : '<a href="#/reglages">Activer la sauvegarde</a>'}</p>` : etatSauvegarde ? `<p class="note">${h(etatSauvegarde)} <a href="#/reglages">Ouvrir les réglages</a></p>` : ''}
<div class="deux"><a class="grand" href="#/entrer">${ic('entrer', 26)}Entrer un vin</a><a class="grand clair" href="#/sortir">${ic('sortir', 26)}Sortir un vin</a></div>
<a class="plat" href="#/accord">${ic('accord', 28)}<span><b>Que mangez-vous ?</b>Trouver le bon vin dans ma cave</span>${ic('suite', 20)}</a>
${a.length ? `<div><div class="ligne"><h2>À boire cette année</h2>${a.length > 3 ? `<a class="lien" href="#/aboire">Voir les ${a.length} vins</a>` : ''}</div>${a.slice(0, 3).map((v) => rang(v)).join('')}</div>` : l.length ? '' : '<p class="gris">Votre cave est vide. Photographiez une première étiquette avec « Entrer un vin ».</p>'}</div><div class="cote"><a class="rang" href="#/offerts">${ic('cadeau')}<span><b>Vins offerts</b></span><span class="gris" style="flex:none">${bout(cadeaux().reduce((t, x) => t + x.s.n, 0))}</span>${ic('suite', 20)}</a><a class="rang" style="margin-top:-14px" href="#/recus">${ic('cadeau')}<span><b>Vins reçus</b></span><span class="gris" style="flex:none">${bout(cadeauxRecus().reduce((t, x) => t + x.l.reste, 0))}</span>${ic('suite', 20)}</a><a class="rang" style="margin-top:-14px" href="#/declin">${ic('declin')}<span><b>Vins en déclin</b></span><span class="gris" style="flex:none">${bout(l.filter(enDeclin).reduce((t, v) => t + qte(v), 0))}</span>${ic('suite', 20)}</a>${[['rentres', 'Derniers vins rentrés', 'entrer'], ['sortis', 'Derniers vins sortis', 'sortir']].map(([k, t, i]) => `<a class="rang" style="margin-top:-14px" href="#/${k}">${ic(i)}<span><b>${t}</b></span>${ic('suite', 20)}</a>`).join('')}<a class="rang" style="margin-top:-14px" href="#/resume">${ic('resume')}<span><b>Résumé par année</b></span>${ic('suite', 20)}</a></div></main>${nav('')}`;
}

// ---- Origine : d'abord les pays, puis dans un pays les régions et leurs appellations, les plus jeunes millésimes en premier ----
const clePays = (v) => sans(v.pays) || '-';
const jeunes = (a, b) => (b.an || 0) - (a.an || 0) || cmp(a, b, 'prix');
const grouper = (l, cle) => l.reduce((m, v) => m.set(cle(v), [...(m.get(cle(v)) || []), v]), new Map());
const groupe = (titre, vs, lien) => `<section><div class="ligne"><h2>${h(titre)}</h2><span class="gris">${bout(vs.reduce((t, v) => t + qte(v), 0))}</span></div>${vs.map((v) => rang(v, lien?.(v))).join('')}</section>`;
// « filtre » : une couleur, « sortir » pour choisir une bouteille à sortir, ou rien.
function ecranPays(l, filtre = '', sens = 1) {
  const g = [...grouper(l, clePays)].sort(([a], [b]) => (a === '-') - (b === '-') || sens * a.localeCompare(b, 'fr'));
  return g.map(([k, vs]) => `<a class="rang" href="#/pays/${encodeURIComponent(k)}${filtre && '/' + encodeURIComponent(filtre)}"><span><b>${h(vs[0].pays || 'Pays non renseigné')}</b></span><span class="fin"><b>${vs.reduce((t, v) => t + qte(v), 0)}</b><small>en cave</small></span>${ic('suite', 20)}</a>`).join('');
}
const parNom = (l, k) => [...grouper(l, (v) => sans(v[k]))].sort(([a], [b]) => !a - !b || a.localeCompare(b, 'fr'));
const total = (vs) => bout(vs.reduce((t, v) => t + qte(v), 0));
// Une région (« Bordeaux ») et ses appellations. Pas de sous-titre quand l'appellation porte le nom de la région (« Rioja »).
const parRegion = (l, lien, avant = '') => parNom(l, 'reg').map(([r, vs]) => `<section class="region"><div class="ligne"><h2>${h([avant, vs[0].reg || 'Région non renseignée'].filter(Boolean).join(' – '))}</h2><span>${total(vs)}</span></div>${parNom(vs, 'app')
  .map(([a, w]) => `${a && a === r ? '' : `<div class="ligne"><h3>${h(w[0].app || 'Appellation non renseignée')}</h3><span class="gris">${total(w)}</span></div>`}${w.sort(jeunes).map((v) => rang(v, lien?.(v))).join('')}`).join('')}</section>`).join('');
function pays(cle, filtre = '') {
  const sortie = filtre === 'sortir', l = enCave().filter((v) => clePays(v) === cle && (!LISTES[filtre] || v.col === filtre));
  const nom = l[0] ? l[0].pays || 'Pays non renseigné' : 'Ma cave';
  return `<header class="tete ${LISTES[filtre] ? 'c-' + filtre : 'sombre'}"><a class="rond" href="${sortie ? '#/choisir' : LISTES[filtre] ? `#/liste/${encodeURIComponent(filtre)}` : '#/cave'}" data-act="retour" aria-label="Retour">${ic('retour')}</a><h1>${h(nom)}${LISTES[filtre] ? ` – ${LISTES[filtre]}` : ''}</h1><span>${bout(l.reduce((t, v) => t + qte(v), 0))}</span></header>
<main>${parRegion(l, sortie ? (v) => `#/confirmer/${v.id}` : undefined) || '<p class="gris">Aucune bouteille pour le moment.</p>'}</main>${nav(sortie ? 'sortir' : 'cave')}`;
}

function resultats() {
  const mots = sans(etat.q).split(' ').filter(Boolean), k = etat.tri;
  const l = enCave().filter((v) => { const t = sans([v.dom, v.app, v.reg, v.pays, v.col, v.an, C.ecrire(cepages(v))].join(' ')); return mots.every((m) => t.includes(m)); });
  if (!l.length) return `<p class="gris">${mots.length ? 'Aucun vin ne correspond.' : 'Votre cave est vide.'}</p>`;
  const lien = (v) => (etat.sortie ? `#/confirmer/${v.id}` : `#/vin/${v.id}`);
  if (k === 'reg') { // sans recherche : les pays ; avec une recherche : directement les vins trouvés
    if (!mots.length) return `<div>${ecranPays(l, etat.sortie ? 'sortir' : '')}</div>`;
    return [...grouper(l, clePays)].sort(([x], [y]) => (x === '-') - (y === '-') || x.localeCompare(y, 'fr'))
      .map(([, vs]) => parRegion(vs, lien, vs[0].pays)).join('');
  }
  const cle = (v) => (k === 'col' ? LISTES[v.col] : (k === 'ideal' && enDeclin(v) ? 'En déclin' : v[k]) || (k === 'ideal' ? 'Année non renseignée' : 'Non renseigné'));
  const ordre = (a, b) => (k === 'ideal' && rangDeclin(a) - rangDeclin(b)) || (k === 'col' ? IA.COULEURS.indexOf(a.col) - IA.COULEURS.indexOf(b.col) : cmp(a, b, k)) || cmp(a, b, 'an') || cmp(a, b, 'prix');
  const verif = k === 'ideal' && !etat.sortie && !mots.length && (aVerifier().length || proposes().length) ? '<a class="btn clair" href="#/annees">Vérifier les années sur internet</a>' : '';
  return verif + [...grouper(l.sort(ordre), cle)].map(([n, vs]) => groupe(k === 'ideal' && +n ? 'À boire en ' + n : n, vs, lien)).join('');
}
function cave(tri, sortie = false) {
  if (tri) etat.tri = tri;
  etat.sortie = sortie; etat.q = '';
  return `<header class="hero sombre"><div class="ligne"><h1>${sortie ? 'Quel vin sortez-vous ?' : 'Ma cave'}</h1></div><label class="recherche">${ic('chercher', 20)}<input id="q" type="search" placeholder="Chercher un vin" aria-label="Chercher un vin" autocomplete="off"></label></header>
<div class="barre"><span class="gris">Classer par</span><div class="choix">${[['reg', 'Origine'], ['col', 'Couleur'], ['an', 'Année'], ['ideal', 'À boire']].map(([k, t]) => `<button data-act="tri" data-k="${k}" aria-pressed="${etat.tri === k}">${t}</button>`).join('')}</div></div>
<main id="resultats">${resultats()}</main>${nav(sortie ? 'sortir' : 'cave')}`;
}

const ORDRES = { an: ['Du plus ancien au plus récent, puis du moins cher au plus cher', 'Du plus récent au plus ancien, puis du moins cher au plus cher'], prix: ['Du moins cher au plus cher', 'Du plus cher au moins cher'], ideal: ['Les vins à boire en priorité d’abord, ceux en déclin à la fin', 'Les vins à garder le plus longtemps d’abord, ceux en déclin à la fin'], reg: ['Par pays, de A à Z', 'Par pays, de Z à A'] };
function liste(col, tri = 'an', sens = 1) {
  const l = enCave().filter((v) => v.col === col), k = tri;
  const vide = (v) => (k === 'prix' ? prix(v) == null : k === 'ideal' ? rangDeclin(v) : !v[k]); // non renseigné : toujours en dernier
  l.sort((a, b) => vide(a) - vide(b) || sens * cmp(a, b, k) || cmp(a, b, 'an') || cmp(a, b, 'prix'));
  etat.liste = { col, tri, sens };
  return `<header class="tete c-${col}"><a class="rond" href="#/" data-act="retour" aria-label="Retour">${ic('retour')}</a><h1>${LISTES[col]}</h1><span>${bout(l.reduce((t, v) => t + qte(v), 0))}</span></header>
<div class="barre"><span class="gris">Trier par</span><div class="choix">${[['an', 'Année'], ['prix', 'Prix'], ['reg', 'Origine'], ['ideal', 'À boire']].map(([c, t]) => `<button data-act="trier" data-k="${c}" aria-pressed="${k === c}">${t}${k === c ? (sens > 0 ? ' ↑' : ' ↓') : ''}</button>`).join('')}</div><p class="gris">${ORDRES[k][sens > 0 ? 0 : 1]}</p></div>
<main>${(k === 'reg' ? ecranPays(l, col, sens) : l.map((v) => rang(v, undefined, k === 'prix')).join('')) || '<p class="gris">Aucune bouteille pour le moment.</p>'}</main>${nav('cave')}`;
}

const detailLot = (l) => [[l.offert ? 'Offert le' : 'Acheté le', jour(l.le)], [l.offert ? 'Offert par' : 'Lieu d’achat', l.offert ? l.par : l.ou], [l.offert ? 'Valeur' : 'Prix unitaire', euro(l.prix)], ['Emplacement', l.casier]];
const ligneLot = (l) => `<li><b>${bout(l.reste)}</b><b>${euro(l.prix)}</b><span class="gris">${[`${l.offert ? 'Offert' : 'Acheté'}${l.le ? ` le ${jour(l.le)}` : ''}`, l.offert ? l.par && `par ${l.par}` : l.ou, l.casier && `emplacement ${l.casier}`].filter(Boolean).map(h).join(', ')}</span></li>`;
const infos = (l, fin = '') => `<dl class="infos">${l.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${h(v)}</dd></div>`).join('')}${fin}</dl>`;
async function fiche(id) {
  const v = trouver(id);
  if (!v) return perdu();
  const lots = v.lots.filter((l) => l.reste > 0), un = lots.length === 1, ia = await IA.active();
  return `<section class="fiche-haut sombre"><button class="rond" data-act="retour" aria-label="Retour">${ic('retour')}</button><div class="visuel" id="visuel">${bouteille(v.col, 40)}</div><div><h1${titre(v).length > 40 ? ' style="font-size:18px"' : ''}>${h(titre(v))}</h1>${sousTitre(v) ? `<p style="margin-top:4px">${h(sousTitre(v))}</p>` : ''}</div></section>
<main class="fiche">${infos([['Pays', v.pays], ['Région', v.reg], ['Appellation', v.app], ['Couleur', v.col], ['En cave', bout(qte(v))]], `<div id="alcool">${blocAlcool(v, ia)}</div>${un ? detailLot(lots[0]).filter(([, x]) => x).map(([k, x]) => `<div><dt>${k}</dt><dd>${h(x)}</dd></div>`).join('') : ''}`)}
<section id="ideal">${blocIdeal(v, ia)}</section>
<section id="cepages" data-id="${v.id}">${blocCepages(v, ia)}</section>
${lots.length > 1 ? `<section><h2>Vos achats</h2><ul class="achats">${lots.map(ligneLot).join('')}</ul></section>` : ''}</main>
<div class="actions">${qte(v) ? `<a class="btn" href="#/confirmer/${v.id}">Sortir une bouteille</a>` : ''}<button class="btn clair" data-act="ajouter" data-id="${v.id}">En ajouter</button><a class="btn clair" href="#/modifier/${v.id}">Modifier</a></div>`;
}
const perdu = () => `${tete('Vin introuvable')}<main><p>Ce vin n’est plus dans votre cave.</p><a class="btn" href="#/cave">Voir ma cave</a></main>`;

// ---- Appareil photo ----
const arreterCamera = () => { camera?.getTracks().forEach((t) => t.stop()); camera = null; };
async function ecranPhoto(mode) {
  if (!(await IA.active())) Lecture.preparer(); // charge le lecteur pendant que la personne cadre
  const alt = mode === 'entrer' ? '<button class="lien" data-act="manuel">Saisir à la main</button>' : '<a class="lien" href="#/choisir">Choisir dans ma liste</a>';
  setTimeout(demarrerCamera);
  return `${tete(mode === 'entrer' ? 'Entrer un vin' : 'Sortir un vin', '#/', 'sombre')}<div class="viseur"><video playsinline muted autoplay></video><div class="cadre" aria-hidden="true"></div></div>
<div class="commande"><p id="consigne">${mode === 'entrer' ? 'Placez l’étiquette dans le cadre' : 'Photographiez la bouteille que vous sortez'}</p><button class="declic" data-act="declic" data-mode="${mode}" aria-label="Prendre la photo" disabled>${ic('photo', 28)}</button><input type="file" id="fichier" accept="image/*" capture="environment" data-mode="${mode}" hidden>${alt}</div>`;
}
async function demarrerCamera() {
  const video = app.querySelector('video'), b = app.querySelector('.declic');
  if (!video) return;
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } } });
    if (!video.isConnected) return flux.getTracks().forEach((t) => t.stop());
    camera = flux; video.srcObject = flux; await video.play();
  } catch { if (video.isConnected) { camera = null; document.getElementById('consigne').textContent = 'Touchez le bouton pour ouvrir l’appareil photo'; } }
  if (b.isConnected) b.disabled = false;
}
async function reduire(source, l, H, max, q) {
  const e = Math.min(1, max / Math.max(l, H)), c = document.createElement('canvas');
  c.width = Math.round(l * e); c.height = Math.round(H * e);
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
}
async function photoPrise(mode, source, l, H) {
  const grande = await reduire(source, l, H, 1568, 0.85), petite = await reduire(source, l, H, 1000, 0.75);
  arreterCamera();
  const ia = await IA.active(), depart = location.hash;
  app.innerHTML = `<div class="plein sombre" role="status"><div class="tourne"></div><h1 style="font-size:26px">Lecture de l’étiquette</h1><p>${ia ? 'Cela prend quelques secondes.' : 'Cela prend quelques secondes. La toute première fois, le lecteur se télécharge : comptez une minute ou plus selon votre connexion.'}</p></div>`;
  let lu;
  try {
    if (ia) try { lu = await IA.lireEtiquette(grande); } catch (e) { avis(`${e.message} J’essaie la lecture gratuite.`); }
    lu ??= await Lecture.lireEtiquette(grande);
    if (!lu.lisible) throw new Error('Je n’ai pas pu lire cette étiquette.'); }
  catch (e) { if (location.hash !== depart) return; avis(e.message); if (mode === 'entrer') { brouillon = { photo: petite }; return aller('#/verifier'); } return aller('#/choisir'); }
  if (location.hash !== depart) return; // l'écran a été quitté pendant la lecture
  if (mode === 'entrer') { try { lu.cepages = C.lire(lu.cepages); } catch { lu.cepages = []; }
    brouillon = { photo: petite, vin: lu, lu: true }; return aller('#/verifier'); }
  const c = rapprocher(lu);
  if (c.length === 1) return aller(`#/confirmer/${c[0].id}`);
  etat.proches = c.map((v) => v.id); aller('#/proches');
}
// Retrouve dans la cave les vins qui ressemblent à l'étiquette lue.
function rapprocher(lu) {
  const mots = (t) => new Set(sans(t).split(' ').filter((m) => m.length > 2 && !['domaine', 'chateau', 'les', 'des', 'the'].includes(m)));
  const part = (a, b) => { const A = mots(a), B = mots(b); if (!A.size || !B.size) return 0; return [...A].filter((m) => B.has(m)).length / Math.min(A.size, B.size); };
  const s = enCave().map((v) => ({ v, n: part(v.dom, lu.dom) * 3 + part(v.app, lu.app) * 3 + (v.an && lu.an ? (v.an === lu.an ? 3 : -2) : 0) + (v.col === lu.col ? 1 : 0) })).filter((x) => x.n >= 4).sort((a, b) => b.n - a.n);
  return s.length && s[0].n >= 8 && (!s[1] || s[0].n - s[1].n >= 1.5) ? [s[0].v] : s.slice(0, 5).map((x) => x.v);
}
const proches = () => { const l = (etat.proches || []).map(trouver).filter(Boolean); return `${tete('Quel vin est-ce ?', '#/sortir')}<main>${l.length ? '<p>Plusieurs vins peuvent correspondre.</p>' + l.map((v) => rang(v, `#/confirmer/${v.id}`)).join('') : '<p>Je n’ai pas trouvé ce vin dans votre cave.</p>'}<div class="bas"><a class="btn clair" href="#/choisir">Choisir dans ma liste</a></div></main>`; };

// ---- Entrée ----
const couleurs = (c) => `<fieldset style="border:0;padding:0;margin:0"><legend class="gris" style="padding:0 0 3px">Couleur</legend><div class="choix">${IA.COULEURS.map((x) => `<label><input type="radio" name="col" value="${x}" required${x === c ? ' checked' : ''}>${x}</label>`).join('')}</div></fieldset>`;
const an = 'inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="–"';
const choix = (id, l) => `<datalist id="${id}">${[...new Set(l)].map((x) => `<option value="${h(x)}">`).join('')}</datalist>`;
const identite = (v) => `${champ('dom', 'Domaine', v.dom, 'autocomplete="off"')}<div class="deux">${champ('pays', 'Pays', v.pays, 'list="pays" autocomplete="off"')}${champ('reg', 'Région', v.reg, 'list="regions" autocomplete="off"')}</div>${champ('app', 'Appellation', v.app, 'list="appellations" autocomplete="off"')}${choix('pays', PAYS)}${choix('regions', APPELLATIONS.map((a) => a.reg))}${choix('appellations', APPELLATIONS.map((a) => a.nom))}`;
const prov = (l, p = '') => `<div class="choix">${[['0', 'Acheté'], ['1', 'Offert']].map(([x, t]) => `<label><input type="radio" name="${p}offert" value="${x}"${(l.offert ? '1' : '0') === x ? ' checked' : ''}>${t}</label>`).join('')}</div>
<div class="deux" data-prov="${p}">${champ(p + 'le', l.offert ? 'Offert le' : 'Acheté le', l.le, 'type="date"')}${champ(p + 'ou', l.offert ? 'Offert par' : 'Lieu d’achat', l.offert ? l.par : l.ou, 'list="lieux" autocomplete="off"')}</div>`;
const lieux = () => `<datalist id="lieux">${[...new Set(vins.flatMap((v) => v.lots.map((l) => (l.offert ? l.par : l.ou))).filter(Boolean))].map((x) => `<option value="${h(x)}">`).join('')}</datalist>`;
const pas = (n, max) => `<div class="pas"><button type="button" data-act="moins" aria-label="Moins">−</button><output id="n" data-max="${max}">${n}</output><button type="button" data-act="plus" aria-label="Plus">+</button></div>`;
const champAlc = (v) => champ('alc', 'Degré d’alcool (% vol.)', v.alc ? String(v.alc).replace('.', ',') : '', 'inputmode="decimal" autocomplete="off"');
function verifier() {
  if (!brouillon) { setTimeout(() => aller('#/entrer', true)); return ''; }
  const v = brouillon.vin || {};
  return `${tete(brouillon.lu ? 'Vérifier le vin' : 'Entrer un vin', '#/entrer')}<main><form id="entree" novalidate style="display:contents">${identite(v)}
<div class="deux">${champ('an', 'Année', v.an, an)}${champ('prix', '<span id="lprix">Prix payé (€)</span>', '', 'inputmode="decimal" autocomplete="off"')}</div>${couleurs(v.col)}${champAlc(v)}${champCepages(brouillon.id ? cepages(v) : v.cepages)}${prov({ le: aujourdhui() })}
<div class="deux">${champ('ideal', 'À boire idéalement en', v.ideal, an)}${champ('casier', 'Emplacement', '', 'autocomplete="off"')}</div><input type="hidden" name="de" value="${h(v.de)}"><input type="hidden" name="a" value="${h(v.a)}">
${brouillon.lu && v.ideal ? '<p class="gris">Vérifiez ce qui a été lu. L’année idéale est une estimation.</p>' : ''}<div class="ligne"><b>Nombre de bouteilles</b>${pas(1, 999)}</div><div class="bas"><button class="btn">Ranger dans ma cave</button></div>${lieux()}</form></main>`;
}
const nombre = (t) => { const s = String(t ?? '').replace(/[\s€]/g, '').replace(',', '.'); if (!s) return null; const x = Number(s); return Number.isFinite(x) && x >= 0 ? x : NaN; };
const lireAnnee = (t) => { t = String(t ?? '').trim(); if (!t) return null; return /^(1[89]|2[01])\d\d$/.test(t) ? +t : NaN; };
const inchange = (form, k) => form.elements[k].value.trim() === form.elements[k].defaultValue;
function lireVin(f) {
  const g = (k) => String(f.get(k) ?? '').trim();
  const v = { dom: g('dom'), app: g('app'), pays: g('pays'), reg: g('reg'), col: g('col'), an: lireAnnee(g('an')), ideal: lireAnnee(g('ideal')), de: lireAnnee(g('de')), a: lireAnnee(g('a')), alc: nombre(g('alc').replace(/%.*$/, '')) };
  if (v.alc != null && !IA.degre(v.alc)) throw ['alc', 'Écrivez le degré d’alcool en chiffres, par exemple 13,5.'];
  if (!v.dom && !v.app) throw ['dom', 'Indiquez au moins le domaine ou l’appellation.'];
  if (!v.col) throw ['col', 'Choisissez la couleur du vin.'];
  for (const k of ['an', 'ideal', 'de', 'a']) if (Number.isNaN(v[k])) throw [k, 'Écrivez l’année avec quatre chiffres, par exemple 2021.'];
  if (v.ideal && v.de > v.ideal) v.de = null;
  if (v.ideal && v.a && v.a < v.ideal) v.a = null;
  return v;
}
function lireLot(f, p = '') {
  const g = (k) => String(f.get(p + k) ?? '').trim(), offert = g('offert') === '1', x = nombre(g('prix'));
  if (Number.isNaN(x)) throw [p + 'prix', 'Écrivez le prix en chiffres, par exemple 14,50.'];
  return { offert, le: g('le'), ou: offert ? '' : g('ou'), par: offert ? g('ou') : '', prix: x, casier: g('casier') };
}
function erreurForm(form, e) {
  if (!Array.isArray(e)) { avis('L’enregistrement a échoué. ' + (e?.message || '')); return; }
  avis(e[1]); form.querySelector(`[name="${e[0]}"]`)?.focus();
}
const cleVin = (v) => [sans(v.dom), sans(v.app), v.an || '', v.col].join('|');
async function ranger(form) {
  const f = new FormData(form), n = +document.getElementById('n').textContent;
  const v = lireVin(f), lot = { id: D.id(), ...lireLot(f), n, reste: n, cree: aujourdhui() };
  const deja = trouver(brouillon.id) || vins.find((x) => !x.sup && cleVin(x) === cleVin(v));
  const avant = deja && structuredClone(deja);
  // Vin reconnu tout seul : on garde ce qui était déjà écrit et on ne complète que les vides.
  if (deja && !brouillon.id) for (const k in v) if (deja[k]) v[k] = deja[k];
  const photo = brouillon.photo ? await D.ajouterPhoto(brouillon.photo) : null;
  if (deja && brouillon.id && inchange(form, 'alc')) v.alc = deja.alc ?? null;
  const base = deja ? { ...deja } : { id: D.id(), sorties: [], lots: [] };
  if (v.alc !== (deja?.alc ?? null)) Object.assign(base, { alcSource: !brouillon.id && brouillon.vin?.alc === v.alc ? 'etiquette' : '', alcLien: '' });
  if (brouillon.photo) base.alcVu = brouillon.lu && brouillon.vin?.alc !== undefined ? aujourdhui() : undefined; // photo pas encore lue par Claude : le degré y sera cherché
  if (!base.cepages && !brouillon.id && brouillon.vin?.cepages?.length) Object.assign(base, { cepages: brouillon.vin.cepages, cepSource: 'etiquette' });
  // Un vin déjà connu garde son année et son origine ; sinon on retient si l'année vient de la personne ou d'une estimation.
  const lue = brouillon.vin?.ideal ?? null, changee = lireAnnee(f.get('ideal')) !== lue, garde = deja && (brouillon.id ? !changee : deja.ideal);
  if (!garde) Object.assign(base, { idealSource: changee && v.ideal ? 'main' : 'estime', idealLien: '', idealVu: undefined, propose: undefined });
  const s = await enregistrer(avecAnnee(avecCepages({ ...base, ...v, photo: photo || base.photo || null, lots: [...base.lots, lot] }, f, avant), brouillon.id ? avant : null, false));
  brouillon = null; navigator.storage?.persist?.();
  fini('C’est rangé', `${bout(n)} de ${nomVin(s)} ${n > 1 ? 'ajoutées' : 'ajoutée'}. Votre cave en compte maintenant ${enCave().reduce((t, x) => t + qte(x), 0)}.`, () => enregistrer(avant ? { ...avant, maj: s.maj } : { ...s, sup: true }), s.id);
  verifierRange(s.id).catch(console.error);
}

// ---- Sortie ----
function confirmer(id) {
  const v = trouver(id), q = v && qte(v);
  if (!q) return perdu();
  const lots = v.lots.filter((l) => l.reste > 0);
  return `${tete('Est-ce bien ce vin ?', '#/sortir')}<main><div class="carte" style="background:var(--rose)"><div class="visuel" id="visuel">${bouteille(v.col, 68)}</div><div><b>${h(titre(v))}</b><p style="margin-top:8px">${h(sousTitre(v))}</p><p>${h([lieu(v), v.col].filter(Boolean).join(', '))}</p>${v.ideal ? `<p style="margin-top:8px">À boire en ${v.ideal}</p>` : ''}</div></div>
<form id="sortie" data-id="${v.id}" style="display:contents">${lots.length > 1 ? `<label class="champ">Quel achat ?<select name="lot">${lots.map((l) => `<option value="${l.id}">${h([jour(l.le), l.offert ? l.par : l.ou, l.casier, l.reste + ' en cave'].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>` : lots[0].casier ? `<p>Emplacement <strong>${h(lots[0].casier)}</strong></p>` : ''}
<div class="ligne"><b>Bouteilles à sortir</b>${pas(1, lots[0].reste)}</div><dl class="infos"><div><dt>En cave</dt><dd style="font-size:30px">${q}</dd></div><div><dt>Après la sortie</dt><dd id="apres" data-q="${q}" style="font-size:30px;color:var(--vin)">${q - 1}</dd></div></dl>
<div class="ligne"><b>Pour offrir ?</b><div class="choix" style="width:150px">${[['0', 'Non'], ['1', 'Oui']].map(([x, t]) => `<label><input type="radio" name="offrir" value="${x}"${x === '0' ? ' checked' : ''}>${t}</label>`).join('')}</div></div>
<div class="deux" id="cadeau" hidden>${champ('a', 'À qui ?', '', 'list="gens" autocomplete="off"')}${champ('le', 'Offert le', aujourdhui(), 'type="date"')}</div>${choix('gens', vins.flatMap((x) => [...(x.sorties || []).map((y) => y.a), ...x.lots.map((y) => y.par)]).filter(Boolean))}
<div class="bas"><button class="btn">Oui, je la sors</button><a class="btn clair" href="#/choisir">Non, choisir un autre vin</a></div></form></main>`;
}
async function sortir(form) {
  const v = trouver(form.dataset.id), n = +document.getElementById('n').textContent, f = new FormData(form), choisi = f.get('lot');
  const offert = f.get('offrir') === '1', a = f.get('a').trim();
  if (offert && !a) throw ['a', 'Indiquez à qui vous offrez ce vin.'];
  const lot = v?.lots.find((l) => (choisi ? l.id === choisi : l.reste > 0));
  if (!lot || lot.reste < n) return avis('Le stock a changé. Vérifiez le nombre de bouteilles.'), afficher();
  const sortie = { id: D.id(), lot: lot.id, le: (offert && f.get('le')) || aujourdhui(), n, cree: aujourdhui(), ...(offert && { offert, a }) };
  const s = await enregistrer({ ...v, lots: v.lots.map((l) => (l.id === lot.id ? { ...l, reste: l.reste - n } : l)), sorties: [...(v.sorties || []), sortie] });
  const r = qte(s);
  fini(offert ? 'Beau cadeau' : 'Bonne dégustation', `${offert ? `Noté dans vos vins offerts, pour ${a}.` : 'L’inventaire est à jour.'} ${r ? `Il vous reste ${bout(r)}` : 'Il ne vous reste plus de bouteille'} de ${nomVin(v)}.`, () => enregistrer({ ...v, maj: s.maj }));
}
function fini(titre, message, annuler, verif) {
  etat.fini = { titre, message, annuler, verif }; aller('#/fini', true);
}
const ecranFini = () => { if (!etat.fini) { setTimeout(() => aller('#/', true)); return ''; } return `<div class="plein sombre">${ic('ok', 64)}<h1>${etat.fini.titre}</h1><p>${h(etat.fini.message)}</p>${etat.fini.verif ? `<p id="verif" role="status" data-id="${etat.fini.verif}" style="font-size:16px"></p>` : ''}<a class="btn blanc" href="#/">Retour à l’accueil</a>${etat.fini.annuler ? '<button class="lien" data-act="annuler">Annuler</button>' : ''}</div>`; };

// ---- Vins offerts ----
const cadeaux = () => vins.flatMap((v) => (v.sorties || []).filter((s) => s.offert).map((s) => ({ v, s }))).sort((x, y) => (y.s.le || '').localeCompare(x.s.le || ''));
function offerts() {
  const l = cadeaux();
  const ligne = ({ v, s }) => { const t = `${bouteille(v.col, 21)}<span>${intitule(v)}<small>Pour ${h(s.a)}, le ${jour(s.le)}</small></span><span class="fin"><b>${s.n}</b><small>bouteille${s.n > 1 ? 's' : ''}</small></span>`; return `${v.sup ? `<div class="rang">${t}</div>` : `<a class="rang" href="#/vin/${v.id}">${t}</a>`}<button class="lien remettre" data-act="remettre" data-id="${v.id}" data-sortie="${s.id}">Annuler et remettre en cave</button>`; };
  return `${tete('Vins offerts')}<main>${l.length ? `<p class="gris">${bout(l.reduce((t, x) => t + x.s.n, 0))}, du cadeau le plus récent au plus ancien</p><div>${l.map(ligne).join('')}</div>` : '<p>Vous n’avez encore offert aucun vin. À la sortie d’une bouteille, répondez « Oui » à « Pour offrir ? » et elle apparaîtra ici.</p>'}</main>${nav('cave')}`;
}

// ---- Vins reçus en cadeau : les entrées notées « Offert » dont il reste des bouteilles ----
const cadeauxRecus = () => vins.filter((v) => !v.sup).flatMap((v) => v.lots.filter((l) => l.offert && l.reste > 0).map((l) => ({ v, l }))).sort((x, y) => (y.l.le || '').localeCompare(x.l.le || ''));
function recus() {
  const l = cadeauxRecus();
  const ligne = ({ v, l: x }) => `<a class="rang" href="#/vin/${v.id}">${bouteille(v.col, 21)}<span>${intitule(v)}<small>${h([x.par && `De ${x.par}`, x.le && `${x.par ? 'le' : 'Le'} ${jour(x.le)}`].filter(Boolean).join(', '))}</small></span><span class="fin"><b>${x.reste}</b><small>en cave</small></span></a>`;
  return `${tete('Vins reçus')}<main>${l.length ? `<p class="gris">${bout(l.reduce((t, x) => t + x.l.reste, 0))}, du cadeau le plus récent au plus ancien</p><div>${l.map(ligne).join('')}</div>` : '<p>Aucun vin reçu en cadeau dans votre cave pour le moment. Quand vous entrez un vin, choisissez « Offert » et il apparaîtra ici.</p>'}</main>${nav('')}`;
}

// ---- À boire maintenant, et vins en déclin ----
const selection = (titre, garder, intro, vide) => { const l = enCave().filter(garder).sort(parFin); return `${tete(titre)}<main>${l.length ? `<p class="gris">${total(l)}. ${intro}</p><div>${l.map((v) => rang(v)).join('')}</div>` : `<p>${vide}</p>`}</main>${nav('')}`; };
const aboire = () => selection('À boire cette année', maintenant, 'Les plus pressés d’abord.', 'Aucun vin n’est dans sa meilleure période cette année.');
const declin = () => selection('Vins en déclin', enDeclin, 'Leur dernière année pour les boire est passée. Les plus anciens d’abord.', 'Aucun vin en déclin. Un vin apparaît ici quand sa dernière année pour le boire est passée.');

// ---- Derniers mouvements ----
// « cree » : jour où l'entrée ou la sortie a été notée (depuis la version 25) ; avant, on se sert de la date d'achat ou de sortie.
const DERNIERS = 30;
const quand = (x) => x.cree || x.le || '';
const derniers = (cle, garder) => vins.flatMap((v) => (v[cle] || []).map((x, i) => ({ v, x, i }))).filter(garder)
  .sort((p, q) => quand(q.x).localeCompare(quand(p.x)) || (p.v === q.v ? q.i - p.i : (q.v.maj || 0) - (p.v.maj || 0))).slice(0, DERNIERS);
const mouvement = ({ v, x }, n, detail) => { const t = `${bouteille(v.col, 21)}<span>${intitule(v)}<small>${h(detail)}</small></span><span class="fin"><b>${n}</b><small>bouteille${n > 1 ? 's' : ''}</small></span>`; return v.sup ? `<div class="rang">${t}</div>` : `<a class="rang" href="#/vin/${v.id}">${t}</a>`; };
const journal = (titre, l, vide) => `${tete(titre)}<main>${l.length ? `<p class="gris">Du plus récent au plus ancien${l.length === DERNIERS ? `, les ${DERNIERS} derniers` : ''}</p><div>${l.join('')}</div>` : `<p>${vide}</p>`}</main>${nav('')}`;
const rentres = () => journal('Derniers vins rentrés', derniers('lots', ({ v, x }) => !v.sup && entrees(v, x) > 0)
  .map((m) => mouvement(m, entrees(m.v, m.x), [quand(m.x) ? `Rentré le ${jour(quand(m.x))}` : 'Date non notée', m.x.offert && (m.x.par ? `offert par ${m.x.par}` : 'reçu en cadeau')].filter(Boolean).join(', '))), 'Aucun vin rentré pour le moment.');
const sortis = () => journal('Derniers vins sortis', derniers('sorties', () => true)
  .map((m) => `${mouvement(m, m.x.n, `Sorti le ${jour(m.x.le)}${m.x.offert ? `, offert à ${m.x.a}` : ''}`)}<button class="lien remettre" data-act="remettre" data-id="${m.v.id}" data-sortie="${m.x.id}">Annuler et remettre en cave</button>`), 'Aucun vin sorti pour le moment.');

// ---- Résumé par année ----
// Entrées d'un achat = ce qui reste + ce qui est sorti : une quantité corrigée avec « Modifier » est donc bien suivie.
// D'un vin supprimé, on ne retient que les bouteilles réellement sorties.
const entrees = (v, l) => (v.sup ? 0 : l.reste) + (v.sorties || []).reduce((t, s) => t + (s.lot === l.id ? s.n : 0), 0);
function bilan() {
  const g = new Map(), de = (d) => { const k = /^\d{4}-/.test(d || '') ? +d.slice(0, 4) : 0; if (!g.has(k)) g.set(k, { achats: 0, total: 0, sansPrix: 0, recues: 0, sorties: 0, offertes: 0 }); return g.get(k); };
  de(String(AN) + '-');
  for (const v of vins) {
    for (const l of v.lots) {
      const n = entrees(v, l);
      if (!n) continue;
      const b = de(l.le);
      if (l.offert) b.recues += n; else { b.achats += n; if (l.prix == null) b.sansPrix += n; else b.total += n * l.prix; }
    }
    for (const s of v.sorties || []) { const b = de(s.le); b.sorties += s.n; if (s.offert) b.offertes += s.n; }
  }
  return g;
}
function resume() {
  const g = bilan(), sans = g.get(0), pl = (n, t) => `${n} ${t}${n > 1 ? 's' : ''}`;
  const manque = vins.filter((v) => !v.sup && v.lots.some((l) => entrees(v, l) && (!l.le || (!l.offert && l.prix == null))));
  const an = ([k, b]) => `<section class="bloc"><h2>${k}${k === AN ? ' (en cours)' : ''}</h2>${infos([['Achetées', bout(b.achats)], ['Prix total', b.achats && b.sansPrix === b.achats ? 'Prix non notés' : euro(b.total)], ['Sorties', bout(b.sorties)], ['Reçues en cadeau', b.recues && bout(b.recues)]])}
${b.sansPrix && b.sansPrix < b.achats ? `<p class="gris">Le total ne compte pas ${pl(b.sansPrix, 'bouteille')} sans prix.</p>` : ''}${b.offertes ? `<p class="gris">Parmi les sorties, ${pl(b.offertes, 'bouteille')} ${b.offertes > 1 ? 'offertes' : 'offerte'}.</p>` : ''}</section>`;
  return `${tete('Résumé par année')}<main>${[...g].filter(([k]) => k).sort(([a], [b]) => b - a).map(an).join('')}
${sans ? `<p class="note">Sans date, donc dans aucune année : ${[sans.achats && `${pl(sans.achats, 'bouteille')} ${sans.achats > 1 ? 'achetées' : 'achetée'}`, sans.recues && `${pl(sans.recues, 'bouteille')} ${sans.recues > 1 ? 'reçues' : 'reçue'}`, sans.sorties && `${pl(sans.sorties, 'bouteille')} ${sans.sorties > 1 ? 'sorties' : 'sortie'}`].filter(Boolean).join(', ')}.</p>` : ''}
${manque.length ? `<div><h2>À compléter</h2><p class="gris">Il manque un prix ou une date. Ouvrez le vin, puis « Modifier ».</p>${manque.map((v) => rang(v)).join('')}</div>` : ''}</main>${nav('')}`;
}

// ---- Modifier ----
function modifier(id) {
  const v = trouver(id);
  if (!v) return perdu();
  return `${tete('Modifier', `#/vin/${id}`)}<main><form id="modif" data-id="${id}" novalidate style="display:contents">${identite(v)}${champ('an', 'Année', v.an, an)}${couleurs(v.col)}${champAlc(v)}${champCepages(cepages(v))}
<div class="trois" style="grid-template-columns:repeat(3,1fr)">${champ('de', 'À boire dès', v.de, an)}${champ('ideal', 'Idéal en', v.ideal, an)}${champ('a', 'Jusqu’en', v.a, an)}</div>
${v.lots.map((l, i) => `<section class="bloc"><h2>${v.lots.length > 1 ? `Achat ${i + 1}` : 'Provenance et stock'}</h2>${prov(l, `l${i}_`)}<div class="trois" style="grid-template-columns:repeat(3,1fr)">${champ(`l${i}_prix`, 'Prix (€)', l.prix == null ? '' : String(l.prix).replace('.', ','), 'inputmode="decimal"')}${champ(`l${i}_reste`, 'En cave', l.reste, 'inputmode="numeric"')}${champ(`l${i}_casier`, 'Emplacement', l.casier)}</div></section>`).join('')}
<div class="bas"><button class="btn">Enregistrer</button><button type="button" class="btn clair" data-act="supprimer" data-id="${id}">Supprimer ce vin</button></div>${lieux()}</form></main>`;
}
async function appliquerModif(form) {
  const v = trouver(form.dataset.id), f = new FormData(form);
  const lots = v.lots.map((l, i) => {
    const r = nombre(f.get(`l${i}_reste`));
    if (r == null || !Number.isInteger(r)) throw [`l${i}_reste`, 'Écrivez le nombre de bouteilles en cave.'];
    return { ...l, ...lireLot(f, `l${i}_`), reste: r, n: Math.max(l.n, r) };
  });
  const lu = lireVin(f);
  for (const k of ['alc', 'de', 'ideal', 'a']) if (inchange(form, k)) lu[k] = v[k] ?? null; // trouvé pendant la saisie : on ne l'efface pas
  if (lu.alc !== (v.alc ?? null)) Object.assign(lu, { alcSource: '', alcLien: '', alcVu: aujourdhui() });
  else if (v.alcSource === 'internet' && !IDENTITE.every((k) => (lu[k] || '') === (v[k] || ''))) Object.assign(lu, { alc: null, alcSource: '', alcLien: '' }); // autre vin ou autre année
  await enregistrer(avecAnnee(avecCepages({ ...v, ...lu, lots }, f, v), v, ['de', 'ideal', 'a'].some((k) => (lu[k] || null) !== (v[k] || null))));
  avis('Modifications enregistrées.'); remonter(['vin'], `#/vin/${v.id}`);
}

// ---- Accord ----
const PLATS = ['Gigot d’agneau', 'Sole meunière', 'Choucroute', 'Fromage de chèvre'];
function accord() {
  return `<form id="accord" class="hero" style="background:var(--rose)"><h1><label for="plat">Que mangez-vous ?</label></h1><input class="saisie" id="plat" style="height:50px;font-size:18px;margin:0" value="${h(etat.plat)}" placeholder="Par exemple : ${PLATS[0].toLowerCase()}" autocomplete="off" enterkeyhint="search"><button class="btn">Trouver un vin</button></form><main id="conseil">${etat.conseil || `<div class="deux">${PLATS.map((p) => `<button class="btn clair" style="font-size:15px" data-act="plat">${p}</button>`).join('')}</div>`}</main>${nav('accord')}`;
}
let demande = 0;
async function conseiller() {
  const plat = document.getElementById('plat').value.trim(), l = enCave(), z = document.getElementById('conseil'), moi = ++demande;
  if (!plat) return avis('Écrivez ce que vous allez manger.');
  etat.plat = plat; etat.conseil = '';
  if (!l.length) { z.innerHTML = '<p>Votre cave est vide pour le moment.</p>'; return; }
  document.activeElement?.blur();
  let r = [], note = '';
  if (await IA.active()) {
    z.innerHTML = '<div class="ligne" role="status" style="justify-content:flex-start"><div class="tourne" style="color:var(--vin);border-color:var(--trait);border-top-color:var(--vin)"></div>Je cherche dans votre cave…</div>';
    try { r = await IA.conseiller(plat, l.map((v) => ({ id: v.id, domaine: v.dom, appellation: v.app, pays: v.pays, region: v.reg, couleur: v.col, annee: v.an, cepages: C.ecrire(cepages(v)), des: v.de, ideal: v.ideal, jusque: v.a, prix: prix(v) }))); }
    catch (e) { note = `${e.message} Voici un conseil plus simple.`; r = conseilSimple(plat, l); }
  } else { r = conseilSimple(plat, l); note = 'Conseil simple, d’après le type de plat.'; }
  if (moi !== demande) return;
  const c = r.map((x) => ({ ...x, v: trouver(x.id) })).filter((x) => x.v), m = c[0];
  etat.conseil = !m ? `<p>Je n’ai pas trouvé d’accord convaincant pour ce plat dans votre cave.</p>${note ? `<p class="gris">${h(note)}</p>` : ''}` : `<h2>Je vous conseille</h2><div class="carte sombre">${bouteille(m.v.col, 50)}<div><b>${h(titre(m.v))}</b><p style="margin:4px 0 8px">${h(sousTitre(m.v))}</p><p style="font-size:15px">${h(m.raison)}</p></div></div>
<div class="ligne gris"><span>${m.v.ideal ? `À boire en ${m.v.ideal}` : ''}</span><span>${qte(m.v)} en cave</span><span>${h(m.v.lots.find((x) => x.reste > 0)?.casier && 'Emplacement ' + m.v.lots.find((x) => x.reste > 0).casier)}</span></div><a class="btn" href="#/confirmer/${m.v.id}">Sortir cette bouteille</a>
${c.length > 1 ? `<div><h2>Sinon, dans votre cave</h2>${c.slice(1).map((x) => rang(x.v)).join('')}</div>` : ''}${note ? `<p class="gris">${h(note)}</p>` : ''}`;
  const zone = document.getElementById('conseil'); if (zone) zone.innerHTML = etat.conseil;
}

// ---- Réglages ----
const ETAPES_CLE = `<details><summary>Comment obtenir une clé Claude ?</summary><ol>
<li>Un abonnement Claude, même Pro ou Max, ne suffit pas : il faut un compte à part, payé à l’usage.</li>
<li>Ouvrez <a href="https://platform.claude.com/" target="_blank" rel="noopener noreferrer">platform.claude.com</a> et créez ce compte.</li>
<li>Dans <a href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener noreferrer">Billing</a>, achetez un peu de crédit. 5 dollars suffisent pour commencer.</li>
<li>Dans <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">API keys</a>, touchez « Create key », puis copiez la clé aussitôt : elle ne s’affichera plus.</li>
<li>Collez-la ci-dessous. Elle commence par « sk-ant- ».</li></ol></details>`;
const formClaude = () => `${ETAPES_CLE}<form id="fia" style="display:contents">${champ('cle', 'Clé Claude', '', 'required type="password" autocomplete="off"')}<label class="champ">Niveau<select name="modele">${Object.entries(IA.MODELES).map(([k, m]) => `<option value="${k}">${m.nom}</option>`).join('')}</select></label><button class="btn">Activer Claude</button></form><p class="gris">La clé reste sur cet appareil. Il faut la saisir sur chacun de vos appareils.</p>`;
const lecture = () => `${tete('Lire les étiquettes')}<main><p>L’application lit vos étiquettes en photo. Choisissez comment. Vous pourrez changer dans les réglages.</p>
<section class="bloc"><h2>Lecture gratuite</h2><p class="gris">Elle se fait dans votre appareil, sans rien payer. Elle est moins précise : relisez ce qu’elle a trouvé.</p><a class="btn" href="#/">Choisir la lecture gratuite</a></section>
<section class="bloc"><h2>Avec votre clé Claude</h2><p class="gris">Plus précise. Elle cherche aussi sur internet l’année à boire, les cépages et le degré, et conseille un vin pour tous les plats. Vous payez à l’usage : moins d’un centime par photo, et 1 à 3 centimes par vin pour les recherches.</p>${formClaude()}</section></main>`;

// ---- Compte ----
const bienvenue = () => `<section class="hero sombre vigne accueillir"><h1>Ma cave à vin</h1></section><main><p style="font-size:18px">Photographiez vos étiquettes, retrouvez vos bouteilles et sachez quand les boire.</p>
<a class="btn" href="#/creer">Créer mon compte</a><a class="btn clair" href="#/connexion">J’ai déjà un compte</a><p class="gris">Le compte est gratuit. Il garde votre cave à l’abri et la montre sur tous vos appareils.</p><button class="lien" data-act="sansCompte">Essayer sans compte</button></main>`;
const mdp = (label, nouveau) => champ('mdp', label, '', `type="password" required ${nouveau ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"'}`);
async function acces(mode) {
  const c = await Compte.actuel(), g = await D.lire('github'), l = enCave().length;
  if (!Compte.possible || (c && !c.perdu)) { setTimeout(() => aller('#/reglages', true)); return ''; }
  const nouveau = mode === 'creer', oubli = mode === 'oubli', email = c?.email || etat.email || '';
  const note = oubli || c ? '' : g ? 'Votre cave actuelle, vins et photos, sera copiée dans ce compte. Elle restera aussi dans votre ancienne sauvegarde.' : l ? `${l > 1 ? `Les ${l} vins` : 'Le vin'} de cet appareil ${l > 1 ? 'seront ajoutés' : 'sera ajouté'} à ce compte.` : '';
  return `${tete(nouveau ? 'Créer mon compte' : oubli ? 'Mot de passe oublié' : 'Se connecter')}<main>${note ? `<p class="note">${note}</p>` : ''}${oubli ? '<p>Écrivez votre adresse : vous recevrez un e-mail pour choisir un autre mot de passe. Regardez aussi dans les indésirables.</p>' : ''}
<form id="fcompte" data-mode="${mode}" style="display:contents">${champ('email', 'Adresse e-mail', email, 'type="email" required autocomplete="username" autocapitalize="off" spellcheck="false"')}${oubli ? '' : mdp(nouveau ? 'Mot de passe (8 caractères au moins)' : 'Mot de passe', nouveau)}
<button class="btn">${nouveau ? 'Créer mon compte' : oubli ? 'Recevoir l’e-mail' : 'Me connecter'}</button></form>
${nouveau ? '<p class="gris">Vérifiez bien votre adresse : elle sert à retrouver votre cave si vous oubliez le mot de passe. Les autres utilisateurs ne voient pas votre cave.</p>' : ''}${oubli ? '' : nouveau ? '<a class="lien" href="#/connexion">J’ai déjà un compte</a>' : `<a class="lien" href="#/oubli">Mot de passe oublié ?</a>${c ? '' : '<a class="lien" href="#/creer">Créer un compte</a>'}`}</main>`;
}
async function validerAcces(f) {
  const d = new FormData(f), email = d.get('email').trim(), mot = d.get('mdp'), mode = f.dataset.mode;
  etat.email = email;
  if (mode === 'oubli') { await Compte.oublie(email); avis('Si un compte existe avec cette adresse, l’e-mail est parti.'); return aller('#/connexion', true); }
  if (mode === 'creer' && mot.length < 8) throw ['mdp', 'Choisissez un mot de passe d’au moins 8 caractères.'];
  await (mode === 'creer' ? Compte.creer : Compte.entrer)(email, mot);
  navigator.storage?.persist?.();
  if (await D.lire('github')) { aller('#/transfert', true); return void sauvegarder(); }
  avis(mode === 'creer' ? 'Votre compte est créé.' : 'Vous êtes connecté.');
  aller(await IA.active() ? '#/' : '#/lecture', true);
  sauvegarder();
}
const ecranTransfert = () => { if (!transfert) setTimeout(async () => { if (location.hash === '#/transfert' && !transfert && !(await D.lire('github'))) aller('#/', true); }, 300); return `<div class="plein sombre" role="status"><div class="tourne"></div><h1 style="font-size:26px">Copie de votre cave</h1><p id="etape">${h(transfert || 'Préparation…')}</p><p class="gris" style="color:inherit">Gardez l’application ouverte. Votre ancienne sauvegarde n’est pas modifiée.</p></div>`; };
async function reglages() {
  const [g, ia, s, d, c] = await Promise.all(['github', 'ia', 'derniereSauvegarde', 'depense', 'compte'].map(D.lire));
  const version = ('caches' in window ? await caches.keys() : []).filter((x) => x.startsWith('cave-')).map((x) => +x.slice(5)).sort((x, y) => y - x)[0];
  const etatS = `<p class="gris">${etatSauvegarde ? h(etatSauvegarde) : s ? 'Dernière sauvegarde : ' + new Date(s).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : 'Pas encore sauvegardé.'}</p><button class="btn clair" data-act="synchro">Sauvegarder maintenant</button>`;
  const inviter = '<div class="deux"><a class="btn" href="#/creer">Créer un compte</a><a class="btn clair" href="#/connexion">J’ai déjà un compte</a></div>';
  const compte = c ? `<section class="bloc"><h2>Mon compte</h2><p><strong>${h(c.email)}</strong></p>${c.perdu ? '<p class="note">Reconnectez-vous pour sauvegarder votre cave.</p><a class="btn" href="#/connexion">Se reconnecter</a>' : etatS}<button class="lien" data-act="quitter">Se déconnecter</button>
<details><summary>Supprimer mon compte</summary><p class="gris">Votre cave et vos photos seront effacées partout, sans retour possible.</p><form id="fsupprimer" style="display:contents">${mdp('Mot de passe')}<button class="btn clair">Supprimer définitivement</button></form></details></section>`
    : Compte.possible && !g ? `<section class="bloc"><h2>Mon compte</h2><p class="gris">Un compte gratuit garde votre cave à l’abri et la montre sur tous vos appareils.</p>${inviter}</section>`
    : `<section class="bloc"><h2>Sauvegarde sur GitHub</h2>${g ? `<p>Active dans <strong>${h(g.depot)}</strong>.</p>${etatS}<button class="lien" data-act="oublierGithub">Changer la clé</button>${Compte.possible ? `<h2>Passer à un compte</h2><p class="gris">Plus de clé GitHub : une adresse e-mail et un mot de passe suffisent. Votre cave est copiée sans rien ressaisir, et l’ancienne sauvegarde reste en place.</p>${inviter}` : ''}`
    : `<p class="gris">Vos vins et vos photos sont copiés dans votre espace privé.</p><form id="fgithub" style="display:contents">${champ('depot', 'Espace privé (compte/nom)', '', 'required placeholder="moncompte/cave-donnees" autocapitalize="off" autocomplete="off" spellcheck="false"')}${champ('cle', 'Clé GitHub', '', 'required type="password" autocomplete="off"')}<button class="btn">Activer la sauvegarde</button></form>`}</section>`;
  return `${tete('Réglages')}<main>${compte}
<section class="bloc"><h2>Lecture des étiquettes</h2>${ia?.cle ? `<p>Claude est actif, niveau <strong>${IA.MODELES[ia.modele].nom.toLowerCase()}</strong>.</p><p class="gris">L’année à boire, les cépages et le degré s’il n’est pas sur l’étiquette sont cherchés sur internet quand vous rangez un vin : 1 à 3 centimes par vin.</p><a class="lien" href="#/annees">Vérifier les années des vins déjà en cave</a><p class="gris">Coût estimé ce mois-ci : ${(d?.mois === new Date().toISOString().slice(0, 7) ? d.total : 0).toLocaleString('fr-FR', { style: 'currency', currency: 'USD' })}</p><button class="btn clair" data-act="verifierIA">Vérifier la clé</button><button class="lien" data-act="oublierIA">Changer ou désactiver</button>`
    : `<p>Gratuite : elle se fait dans votre appareil, sans clé. Vos photos ne sont envoyées à aucun service de lecture.</p><p class="gris">En option, Claude lit plus précisément et conseille un vin pour tous les plats. Ce service est payant à l’usage.</p>${formClaude()}`}</section>
<section class="bloc"><h2>Exporter</h2><p class="gris">Un fichier de toute votre cave, à ouvrir avec Excel.</p><button class="btn clair" data-act="exporter">Télécharger ma cave</button></section>${version ? `<p class="gris">Version ${version} de l’application</p>` : ''}</main>`;
}
function exporter() {
  // Une cellule qui commence par = + - @ serait lue comme une formule par Excel.
  const c = (x) => { let t = typeof x === 'number' ? String(x).replace('.', ',') : String(x ?? ''); if (typeof x === 'string' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const l = [['Domaine', 'Pays', 'Région', 'Appellation', 'Couleur', 'Année', 'Degré (% vol.)', 'Cépages', 'À boire dès', 'Idéal en', 'Jusqu’en', 'En cave', 'Emplacement', 'Provenance', 'Date', 'Lieu ou personne', 'Prix ou valeur (€)']];
  for (const v of vins.filter((x) => !x.sup)) for (const x of v.lots) l.push([v.dom, v.pays, v.reg, v.app, v.col, v.an, v.alc, C.ecrire(cepages(v)), v.de, v.ideal, v.a, x.reste, x.casier, x.offert ? 'Offert' : 'Acheté', jour(x.le), x.offert ? x.par : x.ou, x.prix]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + l.map((r) => r.map(c).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `ma-cave-${aujourdhui()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}

// ---- Navigation ----
const aller = (r, remplace) => { if (location.hash === r) return afficher(); if (remplace) { history.replaceState(history.state, '', r); afficher(); } else location.hash = r; };
// Chemin parcouru, pour que la flèche remonte toujours vers l'écran parent sans jamais tourner en rond.
let chemin = JSON.parse(sessionStorage.getItem('chemin') || '[]'), ici = chemin.length - 1;
function noter() {
  if (history.state?.i == null) { ici++; history.replaceState({ i: ici }, ''); chemin = chemin.slice(0, ici); } else ici = history.state.i;
  chemin[ici] = decodeURIComponent(location.hash) || '#/';
  sessionStorage.setItem('chemin', JSON.stringify(chemin));
}
const ecran = (r) => (r || '').split('/')[1] || '';
const PARENTS = { pays: ['cave', 'choisir', 'liste'], vin: ['', 'cave', 'liste', 'pays', 'offerts', 'recus', 'declin', 'aboire', 'annees', 'resume', 'rentres', 'sortis', 'accord'], annees: ['cave', 'reglages'], creer: ['', 'reglages'], connexion: ['', 'reglages'], oubli: ['connexion'], lecture: [''], modifier: ['vin'], verifier: ['entrer', 'vin'], proches: ['sortir'], confirmer: ['pays', 'choisir', 'sortir', 'proches', 'vin', 'accord'] };
function remonter(parents, defaut) {
  for (let i = ici - 1; i >= 0; i--) if (parents.includes(ecran(chemin[i])) && chemin[i] !== chemin[ici]) return history.go(i - ici);
  aller(defaut, true);
}
let tour = 0, urlPhoto, nouvelle = false;
// Nouvelle version prête : on recharge, mais jamais pendant une saisie ou une photo.
const recharger = () => { if (!nouvelle || recherches.size || !/^(#\/?((cave|liste|pays|vin|offerts|recus|declin|aboire|annees|resume|rentres|sortis)\b.*)?)?$/.test(location.hash) || document.querySelector('dialog')) return false; nouvelle = false; location.reload(); return true; };
async function afficher() {
  noter();
  if (recharger()) return;
  arreterCamera();
  const moi = ++tour, [, page = '', arg = '', filtre = ''] = decodeURIComponent(location.hash).split('/');
  if (page !== 'verifier' && page !== 'entrer') brouillon = null;
  if (page !== 'fini') etat.fini = null;
  if (page !== 'accord') etat.conseil = '';
  if (page === 'liste' && !LISTES[arg]) return aller('#/', true);
  const html = await ({ '': accueil, cave: () => cave(arg), choisir: () => cave(null, true), liste: () => (etat.liste?.col === arg ? liste(arg, etat.liste.tri, etat.liste.sens) : liste(arg)), pays: () => pays(arg, filtre), vin: () => fiche(arg), entrer: () => ecranPhoto('entrer'), verifier, sortir: () => ecranPhoto('sortir'), proches, confirmer: () => confirmer(arg), fini: ecranFini, offerts, recus, declin, aboire, annees, resume, rentres, sortis, modifier: () => modifier(arg), accord, reglages, lecture, creer: () => acces('creer'), connexion: () => acces('connexion'), oubli: () => acces('oubli'), transfert: ecranTransfert }[page] || accueil)();
  if (moi !== tour) return;
  app.innerHTML = html;
  if (page === 'vin' && trouver(arg)) IA.active().then(async (ia) => {
    const v = trouver(arg);
    if (!ia || !v || moi !== tour) return;
    if (!v.alc && !v.alcVu && v.photo) await lireDegre(arg).catch(console.error); // sans réussite, on réessaiera à la prochaine ouverture
    if (moi === tour && trouver(arg) && aChercher(trouver(arg))) await chercher(arg);
  }).catch(panne);
  const cle = ['vin', 'confirmer'].includes(page) && trouver(arg)?.photo;
  if (cle) D.photo(cle).then((b) => { const z = document.getElementById('visuel'); if (!b || !z || moi !== tour) return; URL.revokeObjectURL(urlPhoto); urlPhoto = URL.createObjectURL(b); const i = new Image(); i.alt = 'Photo de l’étiquette'; i.src = urlPhoto;
    const v = document.createElement('button'); v.dataset.act = 'agrandir'; v.setAttribute('aria-label', 'Voir l’étiquette en grand'); v.append(i); z.replaceChildren(v); }).catch(() => {});
}
addEventListener('hashchange', afficher);

const actions = {
  agrandir: () => {
    const d = document.createElement('dialog'), i = new Image();
    d.className = 'photo'; d.setAttribute('aria-label', 'Étiquette en grand'); i.alt = 'Photo de l’étiquette'; i.src = urlPhoto;
    d.innerHTML = `<button aria-label="Fermer">${ic('fermer', 28)}</button>`; d.append(i);
    const ouverte = performance.now();
    d.addEventListener('click', () => { if (performance.now() - ouverte > 500) d.close(); }); // le second clic d'un double-clic ne doit pas refermer
    d.addEventListener('close', () => d.remove()); // toucher n'importe où, ou le bouton retour du téléphone
    app.append(d); d.showModal();
  },
  retour: (b) => remonter(PARENTS[ecran(chemin[ici])] || [''], b.getAttribute('href') || '#/cave'),
  tri: (b) => { etat.tri = b.dataset.k; app.querySelectorAll('[data-act=tri]').forEach((x) => x.setAttribute('aria-pressed', x === b)); document.getElementById('resultats').innerHTML = resultats(); },
  trier: (b) => { const { col, tri, sens } = etat.liste; app.innerHTML = liste(col, b.dataset.k, b.dataset.k === tri ? -sens : 1); app.querySelector(`[data-act=trier][data-k=${b.dataset.k}]`).focus(); },
  manuel: () => { brouillon = {}; aller('#/verifier'); },
  ajouter: (b) => { const v = trouver(b.dataset.id); brouillon = { id: v.id, vin: v }; aller('#/verifier'); },
  declic: async (b) => { const v = app.querySelector('video'); if (!camera || !v.videoWidth) return document.getElementById('fichier').click(); b.disabled = true; v.pause(); await photoPrise(b.dataset.mode, v, v.videoWidth, v.videoHeight); },
  moins: () => compter(-1), plus: () => compter(1),
  annuler: async () => { const f = etat.fini; etat.fini = null; await f.annuler(); avis('C’est annulé.'); remonter([''], '#/'); },
  supprimer: async (b) => { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Toucher encore pour supprimer'; return; } await enregistrer({ ...trouver(b.dataset.id), sup: true }); avis('Vin supprimé.'); remonter(PARENTS.vin, '#/cave'); },
  remettre: async (b) => {
    if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Toucher encore pour confirmer'; return; }
    const v = vins.find((x) => x.id === b.dataset.id), s = v?.sorties.find((x) => x.id === b.dataset.sortie);
    if (!s) return afficher(); // déjà remis en cave
    // Un vin supprimé entre-temps revient avec les seules bouteilles offertes.
    await enregistrer({ ...v, sup: false, sorties: v.sorties.filter((x) => x !== s), lots: v.lots.map((l) => ({ ...l, reste: (v.sup ? 0 : l.reste) + (l.id === s.lot ? s.n : 0) })) });
    avis(`${bout(s.n)} de ${nomVin(v)} ${s.n > 1 ? 'remises' : 'remise'} en cave.`); await afficher();
  },
  plat: (b) => { document.getElementById('plat').value = b.textContent; return conseiller(); },
  synchro: async (b) => { b.disabled = true; b.textContent = 'Sauvegarde en cours…'; await sauvegarder(); if (!etatSauvegarde && !navigator.onLine) avis('Pas de connexion à Internet.'); if (location.hash === '#/reglages') afficher(); },
  oublierGithub: async () => { await D.ecrire('github', null); etatSauvegarde = ''; afficher(); },
  verifierIA: async (b) => { b.disabled = true; b.textContent = 'Vérification…'; try { await IA.verifierCle(await D.lire('ia')); avis('La clé fonctionne.'); } catch (e) { avis(e.message); } finally { b.disabled = false; b.textContent = 'Vérifier la clé'; } },
  sansCompte: async () => { await D.ecrire('sansCompte', true); afficher(); },
  quitter: async (b) => {
    b.disabled = true; await sauvegarder(); b.disabled = false;
    const n = await Compte.enAttente();
    if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = n ? 'Toucher encore : des vins non sauvegardés seront perdus' : 'Toucher encore pour vous déconnecter'; if (!n) avis('Votre cave reste dans votre compte. Elle sera retirée de cet appareil.'); return; }
    clearTimeout(minuteur); await Compte.quitter(); etatSauvegarde = ''; etat.email = ''; await charger(); aller('#/', true);
  },
  oublierIA: async () => { await D.ecrire('ia', null); afficher(); },
  chercherCepages: (b) => chercher(b.dataset.id, true),
  verifierAnnees, arreterAnnees: (b) => { verification.stop = true; b.disabled = true; b.textContent = 'J’arrête après ce vin…'; },
  accepterAnnee: (b) => repondreAnnee(b.dataset.id, true), garderAnnee: (b) => repondreAnnee(b.dataset.id, false),
  exporter,
};
function compter(d) {
  const o = document.getElementById('n'), n = Math.max(1, Math.min(+o.dataset.max, +o.textContent + d)); o.textContent = n;
  const a = document.getElementById('apres'); if (a) a.textContent = a.dataset.q - n;
}
const panne = (e) => { console.error(e); avis('Un problème est survenu. ' + (e?.message || '')); };
app.addEventListener('click', (e) => { const b = e.target.closest('[data-act]');
  const accueil = !b && e.target.closest('a[href="#/"]');
  if (b?.matches('a') || accueil) e.preventDefault();
  if (accueil) return ecran(chemin[ici]) ? remonter([''], '#/') : undefined; // l'accueil reste toujours le point de départ
  if (b) Promise.resolve(actions[b.dataset.act](b)).catch(panne); });
app.addEventListener('input', (e) => { if (e.target.id === 'q') { etat.q = e.target.value; document.getElementById('resultats').innerHTML = resultats(); } });
app.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'fichier' && t.files[0]) { try { const i = await createImageBitmap(t.files[0]); await photoPrise(t.dataset.mode, i, i.width, i.height); } catch (x) { panne(x); } }
  if (t.name?.endsWith('offert')) {
    const p = t.name.slice(0, -6), o = t.value === '1', [a, b] = t.form.querySelectorAll(`[data-prov="${p}"] .champ`);
    a.firstChild.data = o ? 'Offert le' : 'Acheté le'; b.firstChild.data = o ? 'Offert par' : 'Lieu d’achat';
    if (!p) document.getElementById('lprix').textContent = o ? 'Valeur (€)' : 'Prix payé (€)';
  }
  if (t.name === 'app') { // appellation connue : complète le pays et la région encore vides
    const a = appellation(t.value), { pays, reg } = t.form.elements;
    if (a) { if (!pays.value) pays.value = a.pays; if (!reg.value && pays.value === a.pays) reg.value = a.reg; }
  }
  if (t.name === 'offrir') { const z = document.getElementById('cadeau'); z.hidden = t.value !== '1'; if (!z.hidden) z.querySelector('input').focus(); }
  if (t.name === 'lot') { const l = trouver(t.form.dataset.id).lots.find((x) => x.id === t.value); document.getElementById('n').dataset.max = l.reste; compter(0); }
});
app.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, b = f.querySelector('button:not([type=button])');
  if (b?.disabled) return;
  if (b) b.disabled = true;
  try {
    if (f.id === 'entree') await ranger(f);
    else if (f.id === 'sortie') await sortir(f);
    else if (f.id === 'modif') await appliquerModif(f);
    else if (f.id === 'accord') await conseiller();
    else if (f.id === 'fcompte') { const t = b.textContent; b.textContent = 'Connexion en cours…'; try { await validerAcces(f); } finally { b.textContent = t; } }
    else if (f.id === 'fsupprimer') { b.textContent = 'Suppression…'; clearTimeout(minuteur); try { await Compte.supprimer(new FormData(f).get('mdp')); } finally { b.textContent = 'Supprimer définitivement'; } await charger(); avis('Votre compte et votre cave sont supprimés.'); aller('#/', true); }
    else if (f.id === 'fgithub') {
      const d = new FormData(f), g = { depot: d.get('depot').trim().replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, ''), cle: d.get('cle').trim() };
      if (!/^[\w.-]+\/[\w.-]+$/.test(g.depot)) throw ['depot', 'Écrivez l’espace sous la forme compte/nom.'];
      try { await D.verifierDepot(g); } catch (x) { throw ['cle', x.message]; }
      await D.ecrire('github', g); await sauvegarder(); if (!etatSauvegarde) avis('Sauvegarde activée.'); afficher();
    } else if (f.id === 'fia') { const d = new FormData(f); const ia = { cle: d.get('cle').trim(), modele: d.get('modele') }; b.textContent = 'Vérification de la clé…'; try { await IA.verifierCle(ia); } catch (x) { throw ['cle', x.message]; } finally { b.textContent = 'Activer Claude'; } await D.ecrire('ia', ia); avis('Clé vérifiée : Claude est activé.'); if (location.hash === '#/lecture') aller('#/', true); else afficher(); }
  } catch (x) { Array.isArray(x) ? erreurForm(f, x) : (console.error(x), erreurForm(f, x)); } finally { if (b) b.disabled = false; }
});
addEventListener('online', sauvegarder);
document.addEventListener('visibilitychange', () => { if (document.hidden) arreterCamera(); else { sauvegarder(); if (/^#\/(entrer|sortir)$/.test(location.hash) && app.querySelector('video')) demarrerCamera(); } });

try { await charger(); await afficher(); sauvegarder(); } catch (e) { panne(e); }
if ('serviceWorker' in navigator) {
  const dejaInstallee = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (dejaInstallee) { nouvelle = true; recharger(); } });
  const r = navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) r.then((x) => x?.update()).catch(() => {}); });
}
