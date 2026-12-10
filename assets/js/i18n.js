/* UI strings (FR + EN). Classic script: defines window.I18N */
window.I18N = {
  ui: {
    fr: {
      siteTitle: "Recettes du mois d'or",
      guide: "Le mois d'or",
      guideLink: "Guide : le mois d'or",
      language: "Langue",
      textSize: "Taille du texte",
      sizeSmall: "Texte normal", sizeMed: "Texte plus grand", sizeLarge: "Texte très grand",
      cuisineTitle: "Cuisine",
      all: "Tous",
      filtersTitle: "Plus de filtres : type de plat, protéine, bienfaits…",
      searchLabel: "Chercher une recette",
      searchPlaceholder: "Ex. : poulet, gingembre, 猪脚姜…",
      clear: "Effacer les filtres",
      count0: "Aucune recette",
      count1: "1 recette",
      countN: "{n} recettes",
      noResults: "Aucune recette ne correspond. Essayez d'enlever un filtre.",
      noRecipes: "Aucune recette pour le moment. Ajoutez des fiches dans le dossier recipes/ puis lancez « node tools/build.js ».",
      back: "← Retour aux recettes",
      prep: "Préparation", cook: "Cuisson", total: "Total", servings: "Portions", difficulty: "Difficulté",
      persons: "personnes",
      why: "Pourquoi c'est bon après l'accouchement",
      ingredients: "Ingrédients",
      steps: "Étapes",
      tips: "Astuces",
      sources: "Sources",
      print: "Imprimer",
      keepOn: "Garder l'écran allumé",
      keepOnActive: "Écran gardé allumé (toucher pour arrêter)",
      stepsHint: "Touchez une étape quand elle est faite.",
      ingredientsHint: "Cochez les ingrédients au fur et à mesure.",
      fallbackNote: "Cette partie n'est pas encore disponible en français ; voici la version anglaise.",
      photoBy: "Photo :",
      notFound: "Recette introuvable.",
      guideTitle: "Le mois d'or",
      nativeName: "Nom d'origine",
      current: "À faire maintenant",
      footer: "Savoirs traditionnels, ne remplaçant pas l'avis d'un professionnel de santé."
    },
    en: {
      siteTitle: "Golden Month Recipes",
      guide: "Golden Month",
      guideLink: "Guide: the golden month",
      language: "Language",
      textSize: "Text size",
      sizeSmall: "Normal text", sizeMed: "Larger text", sizeLarge: "Very large text",
      cuisineTitle: "Cuisine",
      all: "All",
      filtersTitle: "More filters: type of dish, protein, benefits…",
      searchLabel: "Search for a recipe",
      searchPlaceholder: "E.g. chicken, ginger, 猪脚姜…",
      clear: "Clear filters",
      count0: "No recipes",
      count1: "1 recipe",
      countN: "{n} recipes",
      noResults: "No recipe matches. Try removing a filter.",
      noRecipes: "No recipes yet. Add files to the recipes/ folder, then run \"node tools/build.js\".",
      back: "← Back to recipes",
      prep: "Prep", cook: "Cooking", total: "Total", servings: "Servings", difficulty: "Difficulty",
      persons: "people",
      why: "Why it helps after delivery",
      ingredients: "Ingredients",
      steps: "Steps",
      tips: "Tips",
      sources: "Sources",
      print: "Print",
      keepOn: "Keep screen on",
      keepOnActive: "Screen kept on (tap to stop)",
      stepsHint: "Tap a step when it is done.",
      ingredientsHint: "Tick ingredients as you go.",
      fallbackNote: "This part is not available in English yet; here is the French version.",
      photoBy: "Photo:",
      notFound: "Recipe not found.",
      guideTitle: "The Golden Month",
      nativeName: "Original name",
      current: "Do this now",
      footer: "Traditional knowledge, not a substitute for professional medical advice."
    }
  },
  cuisines: {
    fr: { chinese: "Chinois", vietnamese: "Vietnamien", french: "Français", greek: "Grec" },
    en: { chinese: "Chinese", vietnamese: "Vietnamese", french: "French", greek: "Greek" }
  },
  cuisineIcons: { chinese: "🥢", vietnamese: "🍜", french: "🥖", greek: "🫒" },
  cuisineColors: {
    chinese: { bg: "#f6d9d3", fg: "#7a1f1f" },
    vietnamese: { bg: "#dcebc8", fg: "#2f5217" },
    french: { bg: "#d9e3f3", fg: "#233d6b" },
    greek: { bg: "#d2ebee", fg: "#145560" }
  },
  tagGroups: [
    { id: "type", fr: "Type de plat", en: "Type of dish",
      tags: ["soup", "stew", "porridge", "main", "carbs", "side", "sweet", "drink"] },
    { id: "protein", fr: "Protéine", en: "Protein",
      tags: ["meat", "chicken", "pork", "beef", "lamb", "fish", "seafood", "egg", "vegetarian"] },
    { id: "benefit", fr: "Bienfaits", en: "Benefits",
      tags: ["warming", "milk-supply", "iron-rich", "recovery", "digestion"] },
    { id: "effort", fr: "Rapide", en: "Quick",
      tags: ["quick"] }
  ],
  tags: {
    fr: {
      soup: "Soupe", stew: "Mijoté", porridge: "Congee / bouillie", main: "Plat principal", carbs: "Riz, pâtes, pain", side: "Accompagnement", sweet: "Dessert", drink: "Boisson",
      meat: "Viande", chicken: "Poulet", pork: "Porc", beef: "Bœuf", lamb: "Agneau", fish: "Poisson", seafood: "Fruits de mer", egg: "Œuf", vegetarian: "Végétarien",
      warming: "Réchauffant", "milk-supply": "Lactation", "iron-rich": "Riche en fer", recovery: "Récupération", digestion: "Digestion",
      quick: "Rapide (30 min ou moins)"
    },
    en: {
      soup: "Soup", stew: "Stew", porridge: "Porridge / congee", main: "Main dish", carbs: "Rice, noodles, bread", side: "Side dish", sweet: "Sweet", drink: "Drink",
      meat: "Meat", chicken: "Chicken", pork: "Pork", beef: "Beef", lamb: "Lamb", fish: "Fish", seafood: "Seafood", egg: "Egg", vegetarian: "Vegetarian",
      warming: "Warming", "milk-supply": "Milk supply", "iron-rich": "Iron-rich", recovery: "Recovery", digestion: "Digestion",
      quick: "Quick (30 min or less)"
    }
  },
  difficulty: {
    fr: { easy: "Facile", medium: "Moyen", hard: "Difficile" },
    en: { easy: "Easy", medium: "Medium", hard: "Hard" }
  }
};
