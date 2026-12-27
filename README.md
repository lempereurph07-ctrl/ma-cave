# Ma cave à vin

Application installable (PWA) pour tenir l'inventaire d'une cave. Aucun outil de construction : ce sont des fichiers statiques servis par GitHub Pages.

- `app.js` : écrans et navigation
- `donnees.js` : copie locale (IndexedDB) et sauvegarde dans un dépôt GitHub **privé** séparé
- `ia.js` : lecture des étiquettes et accords avec l'API Claude (facultatif)
- `accords.js` : conseil simple, sans IA
- `sw.js` : fonctionnement sans réseau

Les clés sont saisies dans les réglages de l'application et restent sur le téléphone. Ne jamais en écrire dans ce dépôt.
