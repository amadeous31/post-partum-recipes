#!/usr/bin/env node
/*
 * Build ONE self-contained HTML file with everything inside (styles, scripts,
 * recipes, 30-day plan and pictures). Perfect to e-mail or copy on a USB key:
 * the person only has to double-click it.
 *
 * Usage:  node tools/build.js && node tools/bundle.js
 * Output: Recettes-du-mois-d-or.html (at the root of the project)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'Recettes-du-mois-d-or.html');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

// Load the recipe data, then replace each photo path by an embedded data: URI.
const sandbox = { window: {} };
vm.runInNewContext(read('assets/data/recipes.js'), sandbox);
const recipes = sandbox.window.RECIPES || [];
let embedded = 0;
for (const r of recipes) {
  if (!r.photo) continue;
  const file = path.join(ROOT, r.photo);
  const mime = MIME[path.extname(file).toLowerCase()];
  if (!mime || !fs.existsSync(file)) { console.warn('! missing image for ' + r.id + ': ' + r.photo); r.photo = ''; continue; }
  r.photo = 'data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64');
  embedded++;
}

// "</script" inside inlined code would close the tag early.
const safe = (js) => js.replace(/<\/script/gi, '<\\/script');
const script = (code) => '<script>\n' + safe(code) + '\n</script>';

let html = read('index.html');
const swap = (tag, replacement) => {
  if (!html.includes(tag)) throw new Error('tag not found in index.html: ' + tag);
  html = html.replace(tag, () => replacement);
};
swap('<link rel="stylesheet" href="assets/css/style.css">', '<style>\n' + read('assets/css/style.css') + '\n</style>');
swap('<script src="assets/data/recipes.js"></script>', script('window.RECIPES = ' + JSON.stringify(recipes) + ';'));
swap('<script src="assets/js/i18n.js"></script>', script(read('assets/js/i18n.js')));
swap('<script src="assets/js/guide.js"></script>', script(read('assets/js/guide.js')));
swap('<script src="assets/data/plan.js"></script>', script(read('assets/data/plan.js')));
swap('<script src="assets/js/app.js"></script>', script(read('assets/js/app.js')));

fs.writeFileSync(OUT, html);
const mb = (fs.statSync(OUT).size / 1048576).toFixed(1);
console.log('Wrote ' + path.basename(OUT) + ' (' + mb + ' MB, ' + recipes.length + ' recipes, ' + embedded + ' pictures embedded)');
