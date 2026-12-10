#!/usr/bin/env node
/*
 * Build script: recipes/<cuisine>/*.md  ->  assets/data/recipes.js
 * Zero dependencies. Usage:
 *   node tools/build.js [inputDir] [outputFile]
 * Defaults: <repo>/recipes  ->  <repo>/assets/data/recipes.js
 * Always exits 0, even when there are warnings.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const inputDir = path.resolve(process.argv[2] || path.join(ROOT, 'recipes'));
const outFile = path.resolve(process.argv[3] || path.join(ROOT, 'assets', 'data', 'recipes.js'));

const CUISINES = ['chinese', 'vietnamese', 'french', 'greek', 'italian'];
const TAGS = ['soup', 'stew', 'porridge', 'main', 'carbs', 'side', 'sweet', 'drink',
  'meat', 'chicken', 'pork', 'beef', 'lamb', 'fish', 'seafood', 'egg', 'vegetarian',
  'warming', 'milk-supply', 'iron-rich', 'recovery', 'digestion'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const REQUIRED = ['id', 'cuisine', 'title_en', 'title_fr', 'tags', 'prep_minutes', 'cook_minutes', 'servings', 'difficulty'];
const NUMERIC = ['prep_minutes', 'cook_minutes', 'servings'];

// section name (normalised) -> key, per language
const SECTION_KEYS = {
  en: { 'summary': 'summary', 'why it helps after delivery': 'why', 'ingredients': 'ingredients', 'equipment': 'equipment', 'steps': 'steps', 'tips': 'tips', 'where to buy': 'where' },
  fr: { 'resume': 'summary', "pourquoi c'est bon apres l'accouchement": 'why', 'ingredients': 'ingredients', 'ustensiles': 'equipment', 'etapes': 'steps', 'astuces': 'tips', 'ou acheter': 'where' },
  vi: { 'tom tat': 'summary', 'vi sao tot cho me sau sinh': 'why', 'nguyen lieu': 'ingredients', 'dung cu': 'equipment', 'cach lam': 'steps', 'meo': 'tips', 'mua o dau': 'where' },
};
const LANGS = ['en', 'fr', 'vi'];
const OPTIONAL_LANGS = ['vi']; // missing section = one warning, site falls back to English
const REQUIRED_SECTIONS = ['summary', 'why', 'ingredients', 'steps']; // tips optional
const WARN_SECTIONS = ['equipment', 'where']; // optional for now: one-line warning if missing

const warnings = [];
function warn(file, msg) { warnings.push(file + ': ' + msg); }

function norm(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/[’‘]/g, "'").toLowerCase().trim();
}

// ---------- front matter ----------
function stripComment(v) {
  const m = v.match(/\s#/);
  return m ? v.slice(0, m.index).trim() : v.trim();
}
function unquote(v) {
  if (v.length >= 2 && ((v[0] === '"' && v[v.length - 1] === '"') || (v[0] === "'" && v[v.length - 1] === "'"))) return v.slice(1, -1);
  return v;
}
function parseFrontMatter(text, file) {
  const m = text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/);
  if (!m) { warn(file, 'no front matter found (file must start with ---)'); return null; }
  const meta = {};
  let listKey = null;
  m[1].split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim() || /^\s*#/.test(raw)) return;
    const item = raw.match(/^\s+-\s*(.*)$/);
    if (item && listKey) {
      const v = unquote(stripComment(item[1]));
      if (v) meta[listKey].push(v);
      return;
    }
    const kv = raw.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) { warn(file, 'front matter line ' + (i + 1) + ' not understood: ' + raw.trim()); return; }
    const key = kv[1];
    const val = unquote(stripComment(kv[2]));
    listKey = null;
    if (key === 'sources') { meta.sources = []; listKey = 'sources'; if (val) meta.sources.push(val); return; }
    if (/^\[.*\]$/.test(val)) {
      meta[key] = val.slice(1, -1).split(',').map(s => unquote(s.trim())).filter(Boolean);
    } else meta[key] = val;
  });
  return { meta, body: m[2] };
}

// ---------- markdown subset ----------
function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function inline(s) {
  let t = esc(s);
  t = t.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|\.\/|#)[^)\s]*)\)/g,
    (_, txt, url) => '<a href="' + url + '" target="_blank" rel="noopener">' + txt + '</a>');
  t = t.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
  return t;
}
function plain(s) {
  return s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*+/g, '').trim();
}
// Returns blocks: {type:'p'|'ul'|'ol', items:[raw strings]}
function parseBlocks(lines) {
  const blocks = [];
  let cur = null;
  const flush = () => { if (cur) blocks.push(cur); cur = null; };
  for (const line of lines) {
    if (!line.trim()) { flush(); continue; }
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul && !/^\s*\*\*/.test(line)) {
      if (!cur || cur.type !== 'ul') { flush(); cur = { type: 'ul', items: [] }; }
      cur.items.push(ul[1]);
    } else if (ol) {
      if (!cur || cur.type !== 'ol') { flush(); cur = { type: 'ol', items: [] }; }
      cur.items.push(ol[1]);
    } else if (cur && (cur.type === 'ul' || cur.type === 'ol') && /^\s+\S/.test(line)) {
      cur.items[cur.items.length - 1] += ' ' + line.trim();
    } else {
      if (!cur || cur.type !== 'p') { flush(); cur = { type: 'p', items: [] }; }
      cur.items.push(line.trim());
    }
  }
  flush();
  return blocks;
}
function paragraphsHtml(blocks) {
  return blocks.map(b => b.type === 'p'
    ? '<p>' + inline(b.items.join(' ')) + '</p>'
    : '<' + b.type + '>' + b.items.map(i => '<li>' + inline(i) + '</li>').join('') + '</' + b.type + '>').join('');
}
function listItems(blocks) {
  const out = [];
  blocks.forEach(b => {
    if (b.type === 'p') b.items.forEach(i => out.push(i));
    else b.items.forEach(i => out.push(i));
  });
  return out;
}

// ---------- body ----------
function parseBody(body, file) {
  const result = {};
  const secs = {}; // lang -> [{name, lines}]
  let lang = null, sec = null;
  body.split(/\r?\n/).forEach(line => {
    const h2 = line.match(/^##\s+(.+?)\s*$/);
    const h3 = line.match(/^###\s+(.+?)\s*$/);
    if (h2 && !line.startsWith('###')) {
      const l = h2[1].trim().toLowerCase();
      if (LANGS.includes(l)) { lang = l; secs[lang] = secs[lang] || []; sec = null; }
      else warn(file, 'unknown language heading "' + h2[1] + '" (expected ## EN, ## FR or ## VI)');
      return;
    }
    if (h3 && lang) { sec = { name: h3[1], lines: [] }; secs[lang].push(sec); return; }
    if (sec) sec.lines.push(line);
  });
  const missing = [];
  LANGS.forEach(l => {
    if (!secs[l]) { warn(file, OPTIONAL_LANGS.includes(l) ? 'missing ' + l.toUpperCase() + ' section' : 'missing "## ' + l.toUpperCase() + '" section'); return; }
    const out = {};
    secs[l].forEach(s => {
      const key = SECTION_KEYS[l][norm(s.name)];
      if (!key) { warn(file, 'unknown subsection "### ' + s.name + '" in ' + l.toUpperCase()); return; }
      const blocks = parseBlocks(s.lines);
      if (!blocks.length) return;
      if (key === 'summary' || key === 'why') {
        out[key] = paragraphsHtml(blocks);
        if (key === 'summary') out.summary_text = plain(blocks.map(b => b.items.join(' ')).join(' '));
      } else if (key === 'where') {
        // bold label paragraphs (e.g. **Bangkok**) followed by lists -> [{label, items}]
        const groups = [];
        let g = null;
        blocks.forEach(b => {
          const txt = b.items.join(' ').trim();
          if (b.type === 'p' && /^\*\*[^*]+\*\*:?$/.test(txt)) { g = { label: plain(txt).replace(/:$/, ''), items: [] }; groups.push(g); return; }
          if (!g) { g = { label: '', items: [] }; groups.push(g); }
          b.items.forEach(i => g.items.push(inline(i)));
        });
        out.where = groups.filter(x => x.items.length);
      } else {
        out[key] = listItems(blocks).map(inline);
        if (key === 'ingredients') out.ingredients_text = listItems(blocks).map(plain).join(' | ');
      }
    });
    REQUIRED_SECTIONS.forEach(k => {
      if (!out[k] || (Array.isArray(out[k]) && !out[k].length)) warn(file, 'missing or empty ' + l.toUpperCase() + ' section: ' + k);
    });
    const miss = WARN_SECTIONS.filter(k => !out[k] || !out[k].length);
    miss.forEach(k => missing.push(l.toUpperCase() + ':' + k));
    result[l] = out;
  });
  if (missing.length) warn(file, 'missing optional section(s): ' + missing.join(', '));
  return result;
}

// ---------- main ----------
function main() {
  if (!fs.existsSync(inputDir)) { console.log('Input directory not found: ' + inputDir); }
  const recipes = [];
  const seen = {};
  const baseForPhotos = ROOT;
  let dirs = [];
  try { dirs = fs.readdirSync(inputDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(); } catch (e) { /* none */ }

  dirs.forEach(dir => {
    let files = [];
    try { files = fs.readdirSync(path.join(inputDir, dir)).filter(f => /\.md$/i.test(f)).sort(); } catch (e) { /* ignore */ }
    files.forEach(f => {
      const rel = dir + '/' + f;
      let text;
      try { text = fs.readFileSync(path.join(inputDir, dir, f), 'utf8'); } catch (e) { warn(rel, 'cannot read: ' + e.message); return; }
      const fm = parseFrontMatter(text, rel);
      if (!fm) return;
      const m = fm.meta;
      REQUIRED.forEach(k => {
        const v = m[k];
        if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) warn(rel, 'missing required field: ' + k);
      });
      const slug = f.replace(/\.md$/i, '');
      if (m.id && m.id !== slug) warn(rel, 'id "' + m.id + '" does not match file name "' + slug + '"');
      if (m.id && !/^[a-z0-9-]+$/.test(m.id)) warn(rel, 'id "' + m.id + '" should be lowercase ASCII letters, digits, hyphens');
      const id = m.id || slug;
      if (seen[id]) warn(rel, 'duplicate id "' + id + '" (also in ' + seen[id] + ')');
      seen[id] = rel;
      const cuisine = m.cuisine || dir;
      if (m.cuisine && !CUISINES.includes(m.cuisine)) warn(rel, 'unknown cuisine "' + m.cuisine + '"');
      if (m.cuisine && m.cuisine !== dir) warn(rel, 'cuisine "' + m.cuisine + '" does not match folder "' + dir + '"');
      if (m.difficulty && !DIFFICULTIES.includes(m.difficulty)) warn(rel, 'unknown difficulty "' + m.difficulty + '"');
      const tags = (Array.isArray(m.tags) ? m.tags : (m.tags ? [m.tags] : [])).filter(t => t !== 'quick');
      tags.forEach(t => { if (!TAGS.includes(t)) warn(rel, 'unknown tag "' + t + '"'); });
      if (tags.length && (tags.length < 3 || tags.length > 7)) warn(rel, 'has ' + tags.length + ' tags (expected 3-7)');
      const nums = {};
      NUMERIC.forEach(k => {
        const n = parseInt(m[k], 10);
        if (m[k] !== undefined && m[k] !== '' && isNaN(n)) warn(rel, k + ' is not a number: "' + m[k] + '"');
        nums[k] = isNaN(n) ? 0 : n;
      });
      const total = nums.prep_minutes + nums.cook_minutes;
      const time_category = total <= 30 ? 'quick' : total <= 90 ? 'normal' : 'long';

      let photo = m.photo || '';
      if (photo && !fs.existsSync(path.join(baseForPhotos, photo))) {
        warn(rel, 'photo file not found: ' + photo + ' (photo dropped)');
        photo = '';
      }
      const body = parseBody(fm.body, rel);
      if (body.vi && !m.title_vi) warn(rel, 'has a VI section but no title_vi');
      recipes.push({
        id, cuisine,
        native_name: m.native_name || '',
        title_en: m.title_en || '',
        title_fr: m.title_fr || '',
        title_vi: m.title_vi || '',
        tags,
        prep_minutes: nums.prep_minutes,
        cook_minutes: nums.cook_minutes,
        total_minutes: total,
        time_category,
        servings: nums.servings,
        difficulty: m.difficulty || '',
        photo,
        photo_credit: photo ? (m.photo_credit || '') : '',
        photo_source: photo ? (m.photo_source || '') : '',
        wikipedia_en: m.wikipedia_en || '',
        sources: (m.sources || []).filter(u => /^https?:\/\//.test(u)),
        en: body.en || {},
        fr: body.fr || {},
        vi: body.vi || {},
      });
    });
  });

  const order = c => { const i = CUISINES.indexOf(c); return i < 0 ? 99 : i; };
  recipes.sort((a, b) => order(a.cuisine) - order(b.cuisine) || a.cuisine.localeCompare(b.cuisine) ||
    (a.title_fr || a.title_en).localeCompare(b.title_fr || b.title_en, 'fr'));

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, '/* Generated by tools/build.js - do not edit by hand */\nwindow.RECIPES = ' +
    JSON.stringify(recipes, null, 1).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/<\/script/gi, '<\\/script') + ';\n');

  if (warnings.length) {
    console.log('\nWarnings (' + warnings.length + '):');
    warnings.forEach(w => console.log('  ! ' + w));
  }
  console.log('\nBuilt ' + recipes.length + ' recipe(s) -> ' + path.relative(process.cwd(), outFile));
  const counts = {};
  recipes.forEach(r => { counts[r.cuisine] = (counts[r.cuisine] || 0) + 1; });
  Object.keys(counts).sort((a, b) => order(a) - order(b)).forEach(c => console.log('  ' + c + ': ' + counts[c]));
}

try { main(); } catch (e) { console.log('Build error: ' + (e && e.stack || e)); }
process.exitCode = 0;
