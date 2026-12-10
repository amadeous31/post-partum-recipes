# Recipe file format / Format des fiches recettes

One recipe = one Markdown file in `recipes/<cuisine>/<id>.md`, where `<id>` is a lowercase
ASCII slug (letters, digits, hyphens), e.g. `recipes/vietnamese/ga-ham-gung.md`.

After adding or editing a recipe, run `node tools/build.js` to regenerate `assets/data/recipes.js`.

## Front matter (strict — the build script parses it)

```yaml
---
id: ga-ham-gung                 # same as file name
cuisine: vietnamese             # chinese | vietnamese | french | greek | italian
native_name: Gà hầm gừng        # original-language name (Chinese characters for Chinese dishes); may be empty for French
title_en: Ginger Braised Chicken
title_fr: Poulet mijoté au gingembre
title_vi: Gà hầm gừng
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

Do NOT add a time tag: the site computes Quick (≤ 30 min total), Normal (31–90 min) and Long (> 90 min)
from prep_minutes + cook_minutes, and shows `difficulty` as a filter too.

`meat` goes with every chicken/pork/beef/lamb dish. `carbs` = rice, noodles, bread, pasta, potatoes.

## Body (strict headings: English section first, then French, then Vietnamese)

```markdown
## EN

### Summary
One or two plain sentences describing the dish.

### Why it helps after delivery
2–4 sentences: traditional postpartum reasoning (warming, blood, milk, digestion) and nutrition.

### Ingredients
- 1 whole chicken (about 1.2 kg), cut in pieces
- 50 g fresh ginger, sliced

### Equipment
- Large pot with lid (5 L) — or a clay pot
- Chopping board and sharp knife
- Ladle

### Steps
1. Short, clear step, one action per step.
2. ...

### Tips
- Optional tips, substitutions, how to store/reheat.

### Where to buy
**Bangkok**
- Pork trotters (ขาหมู, kha mu): butcher stall at any wet market (talat sot), or Tops / Lotus's meat counter.
- Red dates (พุทราจีนแห้ง): Chinese herb shops in Yaowarat, or the dried-goods shelf at Tops.

**France (Dordogne)**
- Pieds de porc : rayon boucherie / traiteur of Leclerc, Carrefour, Intermarché — or order from the butcher.
- Dates rouges (jujubes) : épicerie asiatique (Périgueux, Bergerac) or online; substitute: a few dried figs.

## FR

### Résumé
...

### Pourquoi c'est bon après l'accouchement
...

### Ingrédients
- ...

### Ustensiles
- Grande cocotte ou faitout avec couvercle (5 L)
- ...

### Étapes
1. ...

### Astuces
- ...

### Où acheter
**Bangkok**
- ...

**France (Dordogne)**
- ...

## VI

### Tóm tắt
...

### Vì sao tốt cho mẹ sau sinh
...

### Nguyên liệu
- ...

### Dụng cụ
- ...

### Cách làm
1. ...

### Mẹo
- ...

### Mua ở đâu
**Bangkok**
- ...

**Pháp (Dordogne)**
- ...
```

The `## VI` section is a faithful Vietnamese translation of the EN/FR content, written in natural
**Northern Vietnamese** (miền Bắc) wording: thịt lợn (not heo), thìa (not muỗng), lạc (not đậu phộng),
vừng (not mè), ngô (not bắp), dứa (not thơm/khóm), bát (not chén), mì chính (not bột ngọt), etc.
Keep the Thai names in the Bangkok list.

"Equipment" / "Ustensiles" is required: every pot, pan, steamer, clay pot, blender, sieve, etc.
the recipe needs, with size where useful and a common alternative for Asian-specific tools
(e.g. clay pot → small cast-iron casserole; bamboo steamer → pot with steaming basket).

"Where to buy" / "Où acheter" is required: list every ingredient that isn't an everyday staple
(skip salt, water, oil, onions…), with the Thai name/script for Bangkok and the supermarket aisle
("rayon") or shop type for a small town in Dordogne (Leclerc, Intermarché, Carrefour, Super U,
local market, butcher/fishmonger, épicerie asiatique in Périgueux/Bergerac, or online). Give a
substitute whenever an ingredient is hard to find there.

All ingredients must be findable in Bangkok AND in a small town in Dordogne (with a substitute
if needed). Use metric units. Write simply: the readers are grandparents learning to cook these dishes.
