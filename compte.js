// Comptes et caves de chacun : Firebase (Authentication et Firestore), appelé directement, sans bibliothèque.
// Un vin = un document caves/{compte}/vins/{id} : « d » le vin, « maj » sa date de modification, « t » l'heure du serveur.
import { FIREBASE } from './config.js';
import { lire, ecrire, req, magasin, fusionner, tousLesVins, enBase64, photo, vinsGithub, effacerTout, synchroniser } from './donnees.js';

export const possible = !!(FIREBASE.cle && FIREBASE.projet);
const BASE = `projects/${FIREBASE.projet}/databases/(default)/documents`;
export const actuel = () => lire('compte');

// ---- Connexion ----
const MESSAGES = {
  EMAIL_EXISTS: ['email', 'Un compte existe déjà avec cette adresse. Choisissez « J’ai déjà un compte ».'],
  INVALID_EMAIL: ['email', 'Cette adresse e-mail n’est pas valable.'], MISSING_EMAIL: ['email', 'Écrivez votre adresse e-mail.'],
  EMAIL_NOT_FOUND: ['mdp', 'Adresse ou mot de passe incorrect.'], INVALID_PASSWORD: ['mdp', 'Adresse ou mot de passe incorrect.'], INVALID_LOGIN_CREDENTIALS: ['mdp', 'Adresse ou mot de passe incorrect.'],
  WEAK_PASSWORD: ['mdp', 'Choisissez un mot de passe plus long.'], PASSWORD_DOES_NOT_MEET_REQUIREMENTS: ['mdp', 'Choisissez un mot de passe plus long.'],
  USER_DISABLED: ['email', 'Ce compte a été désactivé.'],
  TOO_MANY_ATTEMPTS_TRY_LATER: ['mdp', 'Trop d’essais. Attendez quelques minutes, puis recommencez.'],
};
// Il arrive qu'une première tentative reste sans réponse alors qu'une nouvelle passe aussitôt : on n'attend pas les minutes du navigateur, on recommence.
async function joindre(url, options) {
  const lourd = (options.body?.length || 0) > 100_000;
  for (const delai of lourd ? [60, 90] : [7, 10, 15, 20]) {
    if (!navigator.onLine) throw new TypeError('Pas de connexion à Internet.');
    const c = new AbortController(), m = setTimeout(() => c.abort(), delai * 1000), debut = Date.now();
    try { const r = await fetch(url, { cache: 'no-store', ...options, signal: c.signal }); r.repris = delai !== 7 && !lourd; return r; } catch { if (Date.now() - debut < 1000) await new Promise((ok) => setTimeout(ok, 1000)); } finally { clearTimeout(m); }
  }
  throw new TypeError(navigator.onLine ? `Internet marche, mais ${new URL(url).host} ne répond pas à cet appareil. Un antivirus, un bloqueur de publicité ou un VPN le bloque peut-être. Réessayez, ou essayez un autre navigateur.` : 'Pas de connexion à Internet.');
}
async function poster(url, corps, entetes = {}) {
  const r = await joindre(url, { method: 'POST', headers: entetes, body: corps });
  return [r, await r.json().catch(() => ({}))];
}
async function auth(action, corps) {
  const [r, d] = await poster(`https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${FIREBASE.cle}`, JSON.stringify(corps), { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'fr' });
  if (r.ok) return d;
  const code = String(d.error?.message || '').split(/[ :]/)[0];
  // La première demande était passée, seule sa réponse s'était perdue.
  if (r.repris && action === 'signUp' && code === 'EMAIL_EXISTS') return auth('signInWithPassword', corps).catch(() => { throw MESSAGES.EMAIL_EXISTS; });
  if (r.repris && action === 'delete' && code === 'USER_NOT_FOUND') return d;
  throw Object.assign(MESSAGES[code] ? [...MESSAGES[code]] : ['email', `La connexion a échoué (${code || r.status}).`], { code });
}
let jeton = null; // { valeur, fin } : valable une heure, gardé en mémoire seulement
const garderJeton = (valeur, duree) => { jeton = { valeur, fin: Date.now() + (duree - 300) * 1000 }; };
async function obtenirJeton() {
  if (jeton && Date.now() < jeton.fin) return jeton.valeur;
  const c = await actuel();
  if (!c || c.perdu) throw new Error('Reconnectez-vous dans les réglages pour sauvegarder votre cave.');
  const [r, d] = await poster(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE.cle}`, new URLSearchParams({ grant_type: 'refresh_token', refresh_token: c.jeton }));
  if (!r.ok) {
    if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(d.error?.message)) { await ecrire('compte', { ...c, perdu: true }); throw new Error('Reconnectez-vous dans les réglages pour sauvegarder votre cave.'); }
    throw new Error(`La connexion à votre compte a échoué (${r.status}).`);
  }
  garderJeton(d.id_token, +d.expires_in);
  if (d.refresh_token !== c.jeton) await ecrire('compte', { ...c, jeton: d.refresh_token });
  return jeton.valeur;
}
async function ouvrir(action, email, password) {
  const avant = await actuel(), d = await auth(action, { email, password, returnSecureToken: true });
  if (avant && avant.uid !== d.localId) throw ['email', `Cet appareil contient la cave de ${avant.email}. Déconnectez d’abord ce compte.`];
  garderJeton(d.idToken, +d.expiresIn);
  await ecrire('compte', { uid: d.localId, email: d.email, jeton: d.refreshToken });
}
export const creer = (email, mdp) => ouvrir('signUp', email, mdp);
export const entrer = (email, mdp) => ouvrir('signInWithPassword', email, mdp);
export async function oublie(email) {
  try { await auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }); } catch (e) { if (e.code !== 'EMAIL_NOT_FOUND') throw e; } // ne dit pas si l'adresse a un compte
}

// ---- Firestore ----
async function appel(chemin, corps, encore = true) {
  const j = await obtenirJeton();
  const r = await joindre(`https://firestore.googleapis.com/v1/${BASE}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { Authorization: `Bearer ${j}`, ...(corps && { 'Content-Type': 'application/json' }) }, body: corps && JSON.stringify(corps) });
  if (r.status === 401 && encore) { jeton = null; return appel(chemin, corps, false); }
  if (r.ok || r.status === 404) return r;
  throw Object.assign(new Error(r.status === 429 ? 'La limite gratuite du jour est atteinte. Vos vins restent sur cet appareil et seront sauvegardés plus tard.' : `La sauvegarde a échoué (${r.status}).`), { statut: r.status });
}
const cave = async () => `/caves/${(await actuel()).uid}`;
const nom = (d) => d.name.split('/').pop();
async function lister(collection, requete = {}) {
  const r = await appel(`${await cave()}:runQuery`, { structuredQuery: { from: [{ collectionId: collection }], ...requete } });
  if (!r.ok) throw new Error(`La sauvegarde a échoué (${r.status}).`);
  return (await r.json()).filter((x) => x.document).map((x) => x.document);
}
const noms = async (collection) => (await lister(collection, { select: { fields: [{ fieldPath: '__name__' }] } })).map(nom);

// Ne relit que ce qui a changé depuis la dernière fois, avec une minute de recouvrement.
async function recevoir(tout = false) {
  const curseur = tout ? 0 : await lire('curseur') || 0;
  const docs = await lister('vins', curseur ? { where: { fieldFilter: { field: { fieldPath: 't' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: new Date(curseur - 6e4).toISOString() } } } } : {});
  const change = await fusionner(docs.map((d) => JSON.parse(d.fields.d.stringValue)));
  const connus = tout ? {} : await lire('connus') || {};
  for (const d of docs) connus[nom(d)] = +d.fields.maj.integerValue;
  await ecrire('connus', connus);
  await ecrire('curseur', docs.reduce((m, d) => Math.max(m, Date.parse(d.fields.t.timestampValue)), curseur));
  return change;
}
const aEnvoyer = async () => { const connus = await lire('connus') || {}; return (await tousLesVins()).filter((v) => !(connus[v.id] >= (v.maj || 0))); };
export async function enAttente() { return (await aEnvoyer()).length + (await lire('photosAEnvoyer') || []).length; }

const MAX_PHOTO = 700_000; // un document ne peut pas dépasser 1 Mio
async function alleger(blob) {
  for (let max = 1000, q = 0.6; blob.size > MAX_PHOTO && max > 300; max -= 200) {
    const i = await createImageBitmap(blob), e = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
    c.width = Math.round(i.width * e); c.height = Math.round(i.height * e); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i.close();
    blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
  }
  return blob;
}
async function envoyerPhotos(avancer) {
  let n = 0;
  for (const cle of await lire('photosAEnvoyer') || []) {
    let blob = await req((await magasin('photos')).get(cle));
    if (blob) {
      blob = await alleger(blob);
      await appel(':commit', { writes: [{ update: { name: `${BASE}${await cave()}/photos/${cle}`, fields: { image: { bytesValue: enBase64(new Uint8Array(await blob.arrayBuffer())) } } } }] });
    }
    await ecrire('photosAEnvoyer', (await lire('photosAEnvoyer')).filter((c) => c !== cle));
    avancer?.(++n);
  }
}
export async function synchro() {
  await envoyerPhotos();
  let change = false;
  for (let essai = 0; ; essai++) {
    change = (await recevoir()) || change;
    const l = await aEnvoyer(), prefixe = `${BASE}${await cave()}/vins/`;
    if (!l.length) break;
    try {
      for (let i = 0; i < l.length; i += 50) {
        const lot = l.slice(i, i + 50);
        await appel(':commit', { writes: lot.map((v) => ({ update: { name: prefixe + v.id, fields: { maj: { integerValue: String(v.maj || 0) }, d: { stringValue: JSON.stringify(v) } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] })) });
        const connus = await lire('connus') || {};
        for (const v of lot) connus[v.id] = v.maj || 0;
        await ecrire('connus', connus);
      }
      break;
    } catch (e) { if (![403, 409].includes(e.statut) || essai >= 3) throw e; } // un autre appareil a écrit entre-temps : on relit
  }
  await ecrire('derniereSauvegarde', Date.now());
  return change;
}
export async function photoDistante(cle) {
  const r = await appel(`${await cave()}/photos/${cle}`);
  if (!r.ok) return null;
  const o = Uint8Array.from(atob((await r.json()).fields.image.bytesValue), (c) => c.charCodeAt(0));
  return new Blob([o], { type: 'image/jpeg' });
}

// ---- Reprise de l'ancienne sauvegarde GitHub ----
// Copie tout, puis relit le compte pour vérifier. L'ancien espace n'est jamais modifié. Interrompu, le transfert reprend où il en était.
export async function transferer(dire = () => {}) {
  const g = await lire('github');
  dire('Lecture de votre cave actuelle…');
  try { await fusionner(await vinsGithub(g)); } catch (e) { if (!(e instanceof TypeError)) await synchro(); throw e; } // l'ancien espace ne répond plus : ce qui est ici est sauvegardé quand même
  await synchro();
  const cles = [...new Set((await tousLesVins()).filter((v) => !v.sup && v.photo).map((v) => v.photo))], la = new Set(await noms('photos')), absentes = [];
  let n = 0;
  for (const cle of cles) {
    dire(`Photo ${++n} sur ${cles.length}…`);
    if (la.has(cle)) continue;
    if (!(await photo(cle))) { absentes.push(cle); continue; } // déjà perdue dans l'ancienne sauvegarde
    await ecrire('photosAEnvoyer', [...new Set([...(await lire('photosAEnvoyer') || []), cle])]);
    await envoyerPhotos();
  }
  dire('Vérification…');
  await recevoir(true);
  const presentes = new Set(await noms('photos'));
  if (await enAttente() || cles.some((c) => !presentes.has(c) && !absentes.includes(c))) throw new Error('Le transfert n’est pas complet. Il reprendra à la prochaine ouverture.');
  await ecrire('ancienGithub', g);
  await ecrire('github', null);
  return { vins: (await tousLesVins()).filter((v) => !v.sup && v.lots.some((l) => l.reste > 0)).length, photos: cles.length - absentes.length, absentes: absentes.length };
}

// ---- Quitter ----
export async function quitter() { jeton = null; await effacerTout(); }
export async function supprimer(mdp) {
  const c = await actuel();
  await entrer(c.email, mdp); // vérifie la personne
  await synchroniser().catch(() => {});
  for (const k of ['photos', 'vins']) {
    const l = await noms(k);
    for (let i = 0; i < l.length; i += 200) await appel(':commit', { writes: l.slice(i, i + 200).map((x) => ({ delete: `${BASE}/caves/${c.uid}/${k}/${x}` })) });
  }
  await auth('delete', { idToken: await obtenirJeton() });
  await quitter();
}
