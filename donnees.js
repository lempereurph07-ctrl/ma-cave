// Données : copie locale (IndexedDB) + sauvegarde dans le compte de la personne (compte.js) ou, à l'ancienne, dans un dépôt GitHub privé.
import * as Compte from './compte.js';
let base;
const ouvrir = () => base ??= new Promise((ok, ko) => {
  const r = indexedDB.open('cave-a-vin', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('vins', { keyPath: 'id' });
    r.result.createObjectStore('photos');
    r.result.createObjectStore('reglages');
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { base = null; ko(r.error); };
});
export const req = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
export const magasin = async (nom, mode = 'readonly') => (await ouvrir()).transaction(nom, mode).objectStore(nom);

export const id = () => crypto.randomUUID();
export const lire = async (k) => req((await magasin('reglages')).get(k));
export const ecrire = async (k, v) => req((await magasin('reglages', 'readwrite')).put(v, k));
export const tousLesVins = async () => req((await magasin('vins')).getAll());
export async function enregistrer(vin) {
  const v = { ...vin, maj: Math.max(Date.now(), (vin.maj || 0) + 1) };
  await req((await magasin('vins', 'readwrite')).put(v));
  return v;
}

export async function ajouterPhoto(blob) {
  const cle = id();
  await req((await magasin('photos', 'readwrite')).put(blob, cle));
  await ecrire('photosAEnvoyer', [...(await lire('photosAEnvoyer') || []), cle]);
  return cle;
}
export async function photo(cle) {
  const locale = await req((await magasin('photos')).get(cle));
  if (locale) return locale;
  let blob = await lire('compte') ? await Compte.photoDistante(cle) : null;
  blob ??= await photoGithub(cle);
  if (blob) await req((await magasin('photos', 'readwrite')).put(blob, cle));
  return blob;
}
async function photoGithub(cle) {
  const g = await lire('github') || await lire('ancienGithub');
  if (!g) return null;
  const r = await appel(g, `contents/photos/${cle}.jpg`, { accept: 'application/vnd.github.raw+json' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`GitHub a répondu par une erreur (${r.status}).`);
  return new Blob([await r.arrayBuffer()], { type: 'image/jpeg' });
}
export async function effacerTout() { for (const k of ['vins', 'photos', 'reglages']) await req((await magasin(k, 'readwrite')).clear()); }

// ---- GitHub ----
const appel = (g, chemin, { methode = 'GET', corps, accept = 'application/vnd.github+json' } = {}) =>
  fetch(`https://api.github.com/repos/${g.depot}${chemin ? '/' + chemin : ''}`, {
    method: methode, cache: 'no-store',
    headers: { Authorization: `Bearer ${g.cle}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' },
    body: corps && JSON.stringify(corps),
  });
export const enBase64 = (octets) => {
  let s = '';
  for (let i = 0; i < octets.length; i += 32768) s += String.fromCharCode(...octets.subarray(i, i + 32768));
  return btoa(s);
};
const deBase64 = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export async function verifierDepot(g) {
  let r;
  try { r = await appel(g, ''); } catch { throw new Error('Pas de connexion à GitHub. Vérifiez votre accès à Internet.'); }
  if (r.status === 401) throw new Error('Cette clé GitHub n’est pas valable ou a expiré.');
  if (!r.ok) throw new Error('Espace introuvable. Vérifiez son nom et l’accès donné à la clé.');
  const d = await r.json();
  if (!d.private) throw new Error('Cet espace est public : votre cave serait visible de tous. Choisissez un espace privé.');
  if (d.permissions && !d.permissions.push) throw new Error('Cette clé ne permet pas d’écrire dans cet espace.');
}

async function lireDistant(g) {
  const r = await appel(g, 'contents/cave.json');
  if (r.status === 404) return { vins: [], sha: undefined };
  if (r.status === 401) throw new Error('La clé GitHub a expiré ou n’est plus valable.');
  if (!r.ok) throw new Error(`GitHub a répondu par une erreur (${r.status}).`);
  const f = await r.json();
  let contenu = f.content;
  if (!contenu || f.encoding === 'none') { // au-delà de 1 Mo
    const b = await appel(g, `git/blobs/${f.sha}`);
    if (!b.ok) throw new Error(`GitHub a répondu par une erreur (${b.status}).`);
    contenu = (await b.json()).content;
  }
  const d = JSON.parse(deBase64(contenu));
  if (!Array.isArray(d.vins)) throw new Error('Le fichier de sauvegarde est illisible.');
  return { vins: d.vins, sha: f.sha };
}
export const vinsGithub = async (g) => (await lireDistant(g)).vins;
const parId = (l) => JSON.stringify([...l].sort((a, b) => (a.id < b.id ? -1 : 1)));

// La version la plus récente de chaque vin l'emporte ; un vin supprimé reste marqué « sup ».
export async function fusionner(distants) {
  const m = await magasin('vins', 'readwrite');
  let change = false;
  for (const d of distants) {
    const l = await req(m.get(d.id));
    if (!l || d.maj > l.maj) { await req(m.put(d)); change = true; }
  }
  return change;
}

let enCours = null, encore = false;
export function synchroniser() {
  if (enCours) { encore = true; return enCours; }
  enCours = (async () => {
    let change = false;
    try {
      do { encore = false; change = (await uneFois()) || change; } while (encore);
    } finally { enCours = null; }
    return change;
  })();
  return enCours;
}
async function uneFois() {
  if (await lire('compte')) return Compte.synchro();
  const g = await lire('github');
  if (!g) return false;
  let change = false;
  for (const cle of await lire('photosAEnvoyer') || []) {
    const blob = await req((await magasin('photos')).get(cle));
    if (blob) {
      const r = await appel(g, `contents/photos/${cle}.jpg`, { methode: 'PUT',
        corps: { message: 'Photo d’étiquette', content: enBase64(new Uint8Array(await blob.arrayBuffer())) } });
      if (!r.ok && r.status !== 422) throw new Error(`La photo n’a pas pu être sauvegardée (${r.status}).`); // 422 : déjà envoyée
    }
    await ecrire('photosAEnvoyer', (await lire('photosAEnvoyer')).filter((c) => c !== cle));
  }
  for (let essai = 0; ; essai++) {
    const { vins, sha } = await lireDistant(g);
    change = (await fusionner(vins)) || change;
    const locaux = await tousLesVins();
    if (parId(locaux) === parId(vins)) break;
    const r = await appel(g, 'contents/cave.json', { methode: 'PUT', corps: {
      message: 'Mise à jour de la cave', sha,
      content: enBase64(new TextEncoder().encode(JSON.stringify({ version: 1, vins: locaux }, null, 1))) } });
    if (r.ok) break;
    if ((r.status !== 409 && r.status !== 422) || essai >= 3) throw new Error(`La sauvegarde a échoué (${r.status}).`);
  }
  await ecrire('derniereSauvegarde', Date.now());
  return change;
}
