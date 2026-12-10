# Recipe file format / Format des fiches recettes

One recipe = one Markdown file in `recipes/<cuisine>/<id>.md`, where `<id>` is a lowercase
ASCII slug (letters, digits, hyphens), e.g. `recipes/vietnamese/ga-ham-gung.md`.

After adding or editing a recipe, run `node tools/build.js` to regenerate `assets/data/recipes.js`.

## Front matter (strict — the build script parses it)

```yaml
---
id: ga-ham-gung                 # same as file name
cuisine: vietnamese             # chinese | vietnamese | french | greek
native_name: Gà hầm gừng        # original-language name (Chinese characters for Chinese dishes); may be empty for French
title_en: Ginger Braised Chicken
title_fr: Poulet mijoté au gingembre
tags: [stew, chicken, meat, warming, recovery]
prep_minutes: 15
cook_minutes: 60
servings: 4
difficulty: easy                # easy | medium | hard
wikipedia_en:                   # optional: exact English Wikipedia article title for a free photo of this dish
photo:                          # filled in later, e.g. images/ga-ham-gung.jpg
photo_credit:                   # filled in later
photo_source:                   # filled in later (URL)
sources:
  - https://example.com/recipe-1
  - https://example.com/recipe-2
---
```

Rules: one `key: value` per line; lists as `[a, b, c]` on one line, except `sources`, which is
a `- url` list. Don't use quotes unless the value contains a colon.

### Allowed tags (use ONLY these keys; 3–7 per recipe)

| Group | Tags |
|-------|------|
| Dish type | `soup`, `stew`, `porridge`, `main`, `carbs`, `side`, `sweet`, `drink` |
| Protein | `meat`, `chicken`, `pork`, `beef`, `lamb`, `fish`, `seafood`, `egg`, `vegetarian` |
| Benefit | `warming`, `milk-supply`, `iron-rich`, `recovery`, `digestion` |
| Effort | `quick` (total time ≤ 30 min) |

`meat` goes with every chicken/pork/beef/lamb dish. `carbs` = rice, noodles, bread, pasta, potatoes.

## Body (strict headings, English section first, then French)

```markdown
## EN

### Summary
One or two plain sentences describing the dish.

### Why it helps after delivery
2–4 sentences: traditional postpartum reasoning (warming, blood, milk, digestion) and nutrition.

### Ingredients
- 1 whole chicken (about 1.2 kg), cut in pieces
- 50 g fresh ginger, sliced

### Steps
1. Short, clear step, one action per step.
2. ...

### Tips
- Optional tips, substitutions, how to store/reheat.

## FR

### Résumé
...

### Pourquoi c'est bon après l'accouchement
...

### Ingrédients
- ...

### Étapes
1. ...

### Astuces
- ...
```

Use metric units. Write simply: the readers are grandparents learning to cook these dishes.
