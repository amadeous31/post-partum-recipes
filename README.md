# Recettes du mois d'or / Golden Month Recipes

Recettes traditionnelles pour l'après-accouchement (chinoises, vietnamiennes, françaises, grecques, italiennes). Site en français (par défaut), anglais et vietnamien (FR / EN / VI).
Traditional postpartum "golden month" recipes (Chinese, Vietnamese, French, Greek, Italian). The site is in French (default), English and Vietnamese (FR / EN / VI).

## 👵👴 Le plus simple : un seul fichier / The easiest way: one single file

**`Recettes-du-mois-d-or.html`** contient tout le site (recettes, plan, images) dans un seul fichier.
Envoyez-le par e-mail ou copiez-le sur une clé USB : il suffit de **double-cliquer dessus**.
Pas d'internet, pas d'installation. L'impression fonctionne.

**`Recettes-du-mois-d-or.html`** holds the whole site (recipes, plan, pictures) in one file.
E-mail it or copy it on a USB stick: just **double-click it**. No internet, no install. Printing works.

Après chaque modification des recettes / after changing recipes:
`node tools/build.js && node tools/bundle.js`

## Français

### Ouvrir le site
Double-cliquez sur **`Recettes-du-mois-d-or.html`** (un seul fichier), ou sur **`index.html`** (version en plusieurs fichiers). Le site fonctionne hors ligne, sans serveur ni installation.
Choisissez la langue (FR / EN / VI) et la taille du texte (A / A+ / A++) en haut de la page.

### Ajouter ou modifier une recette
1. Copiez une fiche existante, par exemple `recipes/vietnamese/ga-rang-gung.md`, dans le bon dossier de cuisine
   (`chinese`, `vietnamese`, `french`, `greek`, `italian`). Le nom du fichier doit être identique à `id:`.
2. Remplissez-la en suivant `recipes/FORMAT.md`.
3. Lancez `node tools/build.js` (Node.js est nécessaire, uniquement pour cette étape).
   Le script affiche des avertissements si une fiche est incomplète, puis met à jour `assets/data/recipes.js`.
4. Rouvrez (ou rafraîchissez) `index.html`.

### Langues : FR / EN / VI
Chaque fiche contient `title_fr`, `title_en`, `title_vi` et trois sections de corps : `## EN`, `## FR` et `## VI` (vietnamien du Nord, avec les sous-titres
`### Tóm tắt`, `### Vì sao tốt cho mẹ sau sinh`, `### Nguyên liệu`, `### Dụng cụ`, `### Cách làm`, `### Mẹo`, `### Mua ở đâu` ; dans « Mua ở đâu », les blocs `**Bangkok**` et `**Pháp (Dordogne)**`).
La section `## VI` est facultative pour l'instant : si elle manque, `node tools/build.js` avertit (« missing VI section ») et le site affiche la version anglaise avec une petite note.
La recherche ignore les accents (y compris le vietnamien, đ = d). Les notes du plan (`assets/data/plan.js`) peuvent aussi avoir `vi: "..."` (sinon l'anglais est utilisé).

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
puis 30 jours, chacun avec `b` (petit-déjeuner), `l` (déjeuner) et `d` (dîner). Un repas est `{ recipe: "id-de-la-recette", en: "note", fr: "note", vi: "ghi chú" }`
ou, sans page de recette, un texte libre `{ en: "...", fr: "...", vi: "..." }`. Si l'identifiant n'existe pas encore, le plan affiche simplement le texte de l'identifiant, sans lien.
Sur la page « Plan 30 jours », la maman choisit la date de naissance (enregistrée dans le navigateur) ; tout se décale.

### Photos libres (Wikimedia)
`python3 tools/fetch_photos.py [cuisine...]` télécharge des photos libres de Wikimedia pour les recettes qui ont `wikipedia_en:`
(par exemple `python3 tools/fetch_photos.py italian`), puis renseigne `photo`, `photo_credit` et `photo_source`. Relancez ensuite `node tools/build.js`.

### Imprimer
Le bouton « 🖨 Imprimer la recette » (page d'une recette) ouvre un **aperçu avant impression** (`#/print`) : on voit exactement les feuilles A4 qui sortiront de l'imprimante.
En haut : le grand bouton « Imprimer », puis des choix simples (mémorisés pour la prochaine fois) : **Où acheter** (les deux / France (« Pháp ») / Bangkok / aucun), **Image du plat** (non / oui), **Taille du texte** (normale 13 pt / grande 16 pt).
On peut aussi imprimer plusieurs recettes d'un coup, avec une page de garde et un sommaire : « Imprimer ces recettes (N) » sur la page d'accueil (liste filtrée), « Imprimer le livre complet », et, dans le plan, « Imprimer les recettes de la semaine » ou « … du plan ».
Chaque fiche commence sur une nouvelle page, avec cases à cocher pour les ingrédients, étapes numérotées et un cadre « Mes notes » ; les liens et crédits photo ne sont pas imprimés. Une fiche tient sur 1 à 2 pages A4 (la plupart sur 2 avec « Où acheter » ; choisir « Aucun » ou « France » en économise souvent une).
L'adresse de l'aperçu accepte : `#/print?ids=a,b,c&where=both|fr|bkk|none&img=0|1&big=0|1&title=Mon%20titre`.
« Imprimer le plan » (page Plan) imprime toujours le calendrier jour par jour.

### Avertissement
Savoirs traditionnels, pas un avis médical. Suivez les conseils de la sage-femme ou du médecin (plantes, alcool, allergies).

## English

### Open the site
Double-click **`index.html`**. It works offline, with no server and nothing to install.
Pick the language (FR / EN / VI) and text size (A / A+ / A++) in the top bar.

### Add or edit a recipe
1. Copy an existing file, e.g. `recipes/vietnamese/ga-rang-gung.md`, into the right cuisine folder
   (`chinese`, `vietnamese`, `french`, `greek`, `italian`). The file name must equal the `id:` field.
2. Fill it in following `recipes/FORMAT.md`.
3. Run `node tools/build.js` (Node.js is needed for this step only). It prints warnings for incomplete recipes
   and regenerates `assets/data/recipes.js`.
4. Reopen or refresh `index.html`.

### Languages: FR / EN / VI
Each recipe has `title_fr`, `title_en`, `title_vi` and three body sections: `## EN`, `## FR` and `## VI` (Northern Vietnamese, with the subsections
`### Tóm tắt`, `### Vì sao tốt cho mẹ sau sinh`, `### Nguyên liệu`, `### Dụng cụ`, `### Cách làm`, `### Mẹo`, `### Mua ở đâu`; inside "Mua ở đâu", the blocks `**Bangkok**` and `**Pháp (Dordogne)**`).
The `## VI` section is optional for now: when it is missing, `node tools/build.js` warns ("missing VI section") and the site shows the English version with a small note.
Search ignores accents (including Vietnamese, đ = d). Plan notes (`assets/data/plan.js`) can also carry `vi: "..."` (English is used otherwise).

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
`b` (breakfast), `l` (lunch) and `d` (dinner). A meal is `{ recipe: "recipe-id", en: "note", fr: "note", vi: "ghi chú" }`, or free text without a recipe page:
`{ en: "...", fr: "...", vi: "..." }`. If a recipe id does not exist (yet), the plan just shows the id as plain text, without a link.
On the "30-day plan" page the mother picks the birth date (saved in the browser); all dates shift.

### Free photos (Wikimedia)
`python3 tools/fetch_photos.py [cuisine...]` downloads free Wikimedia photos for recipes that have `wikipedia_en:`
(e.g. `python3 tools/fetch_photos.py italian`) and fills `photo`, `photo_credit` and `photo_source`. Then run `node tools/build.js` again.

### Printing
The "🖨 Print the recipe" button (recipe page) opens a **print preview** (`#/print`) showing exactly the A4 sheets that will come out of the printer.
At the top: the big "Print" button, then simple choices (remembered for next time): **Where to buy** (both / France / Bangkok / none), **Dish picture** (no / yes), **Text size** (normal 13 pt / large 16 pt).
Several recipes can be printed at once, with a cover page and contents list: "Print these recipes (N)" on the home page (filtered list), "Print the complete book", and, in the plan, "Print this week's recipes" or "Print all the plan's recipes".
Each recipe starts on a new page, with tick boxes for ingredients, numbered steps and a "My notes" box; links and photo credits are not printed. A recipe takes 1 to 2 A4 pages (most take 2 with "Where to buy"; choosing "None" or "France" often saves one).
The preview address accepts: `#/print?ids=a,b,c&where=both|fr|bkk|none&img=0|1&big=0|1&title=My%20title`.
"Print the plan" (Plan page) still prints the day-by-day calendar.

### Disclaimer
Traditional knowledge, not medical advice. Follow your midwife or doctor, especially about herbs, alcohol and allergies.
