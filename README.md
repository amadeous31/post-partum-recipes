# Recettes du mois d'or / Golden Month Recipes

Recettes traditionnelles pour l'après-accouchement (chinoises, vietnamiennes, françaises, grecques).
Traditional postpartum "golden month" recipes (Chinese, Vietnamese, French, Greek).

## Français

### Ouvrir le site
Double-cliquez sur **`index.html`**. Le site fonctionne hors ligne, sans serveur ni installation.
Choisissez la langue (FR / EN) et la taille du texte (A / A+ / A++) en haut de la page.

### Ajouter ou modifier une recette
1. Copiez une fiche existante, par exemple `recipes/vietnamese/ga-rang-gung.md`, dans le bon dossier de cuisine
   (`chinese`, `vietnamese`, `french`, `greek`). Le nom du fichier doit être identique à `id:`.
2. Remplissez-la en suivant `recipes/FORMAT.md`.
3. Lancez `node tools/build.js` (Node.js est nécessaire, uniquement pour cette étape).
   Le script affiche des avertissements si une fiche est incomplète, puis met à jour `assets/data/recipes.js`.
4. Rouvrez (ou rafraîchissez) `index.html`.

### Ajouter une photo
1. Mettez une image JPG dans le dossier `images/`, par exemple `images/ga-rang-gung.jpg`.
2. Dans la fiche, renseignez : `photo: images/ga-rang-gung.jpg`, `photo_credit:` (auteur et licence) et `photo_source:` (adresse web).
3. Relancez `node tools/build.js`. Sans photo, le site affiche une image de bol avec le nom du plat.

### Avertissement
Savoirs traditionnels, pas un avis médical. Suivez les conseils de la sage-femme ou du médecin (plantes, alcool, allergies).

## English

### Open the site
Double-click **`index.html`**. It works offline, with no server and nothing to install.
Pick the language (FR / EN) and text size (A / A+ / A++) in the top bar.

### Add or edit a recipe
1. Copy an existing file, e.g. `recipes/vietnamese/ga-rang-gung.md`, into the right cuisine folder
   (`chinese`, `vietnamese`, `french`, `greek`). The file name must equal the `id:` field.
2. Fill it in following `recipes/FORMAT.md`.
3. Run `node tools/build.js` (Node.js is needed for this step only). It prints warnings for incomplete recipes
   and regenerates `assets/data/recipes.js`.
4. Reopen or refresh `index.html`.

### Add a photo
1. Put a JPG in `images/`, e.g. `images/ga-rang-gung.jpg`.
2. In the recipe, set `photo: images/ga-rang-gung.jpg`, `photo_credit:` (author and licence) and `photo_source:` (URL).
3. Run `node tools/build.js` again. Without a photo, the site shows a bowl illustration with the dish name.
   If `photo` points to a missing file, the build warns and ignores it.

### Build script options
`node tools/build.js [inputDir] [outputFile]` (defaults: `recipes/` and `assets/data/recipes.js`). It never fails the build:
problems are printed as warnings with the file name.

### Disclaimer
Traditional knowledge, not medical advice. Follow your midwife or doctor, especially about herbs, alcohol and allergies.
