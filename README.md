# Recettes du mois d'or / Golden Month Recipes

Recettes traditionnelles pour l'après-accouchement (chinoises, vietnamiennes, françaises, grecques, italiennes).
Traditional postpartum "golden month" recipes (Chinese, Vietnamese, French, Greek, Italian).

## Français

### Ouvrir le site
Double-cliquez sur **`index.html`**. Le site fonctionne hors ligne, sans serveur ni installation.
Choisissez la langue (FR / EN) et la taille du texte (A / A+ / A++) en haut de la page.

### Ajouter ou modifier une recette
1. Copiez une fiche existante, par exemple `recipes/vietnamese/ga-rang-gung.md`, dans le bon dossier de cuisine
   (`chinese`, `vietnamese`, `french`, `greek`, `italian`). Le nom du fichier doit être identique à `id:`.
2. Remplissez-la en suivant `recipes/FORMAT.md`.
3. Lancez `node tools/build.js` (Node.js est nécessaire, uniquement pour cette étape).
   Le script affiche des avertissements si une fiche est incomplète, puis met à jour `assets/data/recipes.js`.
4. Rouvrez (ou rafraîchissez) `index.html`.

### Ajouter une photo
1. Mettez une image JPG dans le dossier `images/`, par exemple `images/ga-rang-gung.jpg`.
2. Dans la fiche, renseignez : `photo: images/ga-rang-gung.jpg`, `photo_credit:` (auteur et licence) et `photo_source:` (adresse web).
3. Relancez `node tools/build.js`. Sans photo, le site affiche une image de bol avec le nom du plat.

### Sections « Ustensiles » et « Où acheter »
Chaque fiche peut contenir `### Ustensiles` (liste, affichée juste après les ingrédients) et `### Où acheter` (à la fin ; deux blocs
`**Bangkok**` et `**France (Dordogne)**` suivis chacun d'une liste). Les deux sont facultatives, mais le script prévient si elles manquent.
Le temps total (préparation + cuisson) donne automatiquement la catégorie : rapide (≤ 30 min), normal (31–90 min), long (> 90 min).
L'étiquette `quick` n'existe plus : elle est ignorée.

### Le plan de 30 jours (`assets/data/plan.js`)
Le fichier `assets/data/plan.js` se modifie à la main (aucune compilation) : `start` est la date de naissance par défaut (`AAAA-MM-JJ`),
puis 30 jours, chacun avec `b` (petit-déjeuner), `l` (déjeuner) et `d` (dîner). Un repas est `{ recipe: "id-de-la-recette", en: "note", fr: "note" }`
ou, sans page de recette, un texte libre `{ en: "...", fr: "..." }`. Si l'identifiant n'existe pas encore, le plan affiche simplement le texte de l'identifiant, sans lien.
Sur la page « Plan 30 jours », la maman choisit la date de naissance (enregistrée dans le navigateur) ; tout se décale.

### Photos libres (Wikimedia)
`python3 tools/fetch_photos.py [cuisine...]` télécharge des photos libres de Wikimedia pour les recettes qui ont `wikipedia_en:`
(par exemple `python3 tools/fetch_photos.py italian`), puis renseigne `photo`, `photo_credit` et `photo_source`. Relancez ensuite `node tools/build.js`.

### Avertissement
Savoirs traditionnels, pas un avis médical. Suivez les conseils de la sage-femme ou du médecin (plantes, alcool, allergies).

## English

### Open the site
Double-click **`index.html`**. It works offline, with no server and nothing to install.
Pick the language (FR / EN) and text size (A / A+ / A++) in the top bar.

### Add or edit a recipe
1. Copy an existing file, e.g. `recipes/vietnamese/ga-rang-gung.md`, into the right cuisine folder
   (`chinese`, `vietnamese`, `french`, `greek`, `italian`). The file name must equal the `id:` field.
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

### "Equipment" and "Where to buy" sections
A recipe can contain `### Equipment` (a list, shown right after the ingredients) and `### Where to buy` (at the end; two blocks,
`**Bangkok**` and `**France (Dordogne)**`, each followed by a list). Both are optional, but the build script warns when they are missing.
Total time (prep + cooking) gives the category automatically: quick (≤ 30 min), normal (31–90 min), long (> 90 min).
The `quick` tag no longer exists: it is silently dropped.

### The 30-day plan (`assets/data/plan.js`)
Edit `assets/data/plan.js` by hand (no build step): `start` is the default birth date (`YYYY-MM-DD`), followed by 30 days, each with
`b` (breakfast), `l` (lunch) and `d` (dinner). A meal is `{ recipe: "recipe-id", en: "note", fr: "note" }`, or free text without a recipe page:
`{ en: "...", fr: "..." }`. If a recipe id does not exist (yet), the plan just shows the id as plain text, without a link.
On the "30-day plan" page the mother picks the birth date (saved in the browser); all dates shift.

### Free photos (Wikimedia)
`python3 tools/fetch_photos.py [cuisine...]` downloads free Wikimedia photos for recipes that have `wikipedia_en:`
(e.g. `python3 tools/fetch_photos.py italian`) and fills `photo`, `photo_credit` and `photo_source`. Then run `node tools/build.js` again.

### Disclaimer
Traditional knowledge, not medical advice. Follow your midwife or doctor, especially about herbs, alcohol and allergies.
