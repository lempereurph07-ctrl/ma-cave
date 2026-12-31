# Ma cave à vin

Application installable (PWA) pour tenir l'inventaire d'une cave. Aucun outil de construction : ce sont des fichiers statiques servis par GitHub Pages.

- `app.js` : écrans et navigation
- `donnees.js` : copie locale (IndexedDB) et ancienne sauvegarde dans un dépôt GitHub **privé** séparé
- `compte.js` et `config.js` : comptes et caves de chacun (Firebase, formule gratuite) ; reprise de l'ancienne sauvegarde
- `firestore.rules` : règles à publier dans Firebase, qui réservent chaque cave à son propriétaire
- `lecture.js` et `vendor/lecture/` : lecture gratuite des étiquettes dans le téléphone (PP-OCRv6 et ONNX Runtime)
- `appellations.js` : régions, couleurs et durées de garde indicatives
- `achats.js` : réunit les achats d'un même vin faits le même jour
- `cepages.js` : assemblage habituel par appellation, lecture du champ « Cépages »
- `ia.js` : lecture plus précise, accords et recherche des cépages sur internet avec l'API Claude (facultatif, payant)
- `accords.js` : conseil simple, sans IA
- `sw.js` : fonctionnement sans réseau

Les clés Claude et GitHub sont saisies dans les réglages de l'application et restent sur l'appareil. Ne jamais en écrire dans ce dépôt. La clé web de Firebase (`config.js`) n'est pas un secret : elle désigne le projet.
