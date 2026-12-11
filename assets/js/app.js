/* Golden Month Recipes - single page app (hash routing). Classic script, no dependencies. */
(function () {
  'use strict';
  var I = window.I18N;
  var RECIPES = window.RECIPES || [];
  var GUIDE = window.GUIDE;
  var PLAN = window.PLAN || { start: '', days: [] };

  /* ---------- storage with fallbacks ---------- */
  var mem = {}, smem = {};
  function lget(k) { try { var v = window.localStorage.getItem(k); return v === null ? (mem[k] || null) : v; } catch (e) { return mem[k] || null; } }
  function lset(k, v) { mem[k] = v; try { window.localStorage.setItem(k, v); } catch (e) { /* in-memory only */ } }
  function sget(k) { try { var v = window.sessionStorage.getItem(k); return v === null ? (smem[k] || null) : v; } catch (e) { return smem[k] || null; } }
  function sset(k, v) { smem[k] = v; try { window.sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  /* ---------- state ---------- */
  var LANGS = ['fr', 'en', 'vi'];
  var lang = LANGS.indexOf(lget('gm_lang')) >= 0 ? lget('gm_lang') : 'fr';
  var size = ['0', '1', '2'].indexOf(lget('gm_size')) >= 0 ? lget('gm_size') : '0';
  var filters = { cuisine: '', tags: [], q: '', diff: [], time: [] };
  var homeHash = '#/';
  var currentRoute = null;
  var wakeLock = null;

  function T(k) { return I.ui[lang][k] || I.ui.fr[k] || k; }
  /* fallback language: English for FR and VI, French for EN */
  function other(l) { return l === 'en' ? 'fr' : 'en'; }
  var LOCALES = { fr: 'fr-FR', en: 'en-GB', vi: 'vi-VN' };
  var SKIP = { fr: 'Aller au contenu', en: 'Skip to content', vi: 'Bỏ qua, đến nội dung' };

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k) || attrs[k] === null || attrs[k] === undefined || attrs[k] === false) continue;
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  }
  function fmtTime(m) {
    if (!m) return '';
    var vi = lang === 'vi';
    if (m < 60) return m + (vi ? ' phút' : ' min');
    var hh = Math.floor(m / 60), mm = m % 60;
    if (vi) return hh + ' giờ' + (mm ? ' ' + mm + ' phút' : '');
    return hh + ' h' + (mm ? ' ' + (mm < 10 ? '0' : '') + mm : '');
  }
  function title(r) { return r['title_' + lang] || r['title_' + other(lang)] || r.id; }
  function tagLabel(t) { return I.tags[lang][t] || t; }

  /* ---------- routing ---------- */
  function qparse(query) {
    var o = {};
    String(query || '').split('&').forEach(function (p) {
      if (!p) return;
      var kv = p.split('='), v = '';
      try { v = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); } catch (e) { v = ''; }
      o[kv[0]] = v;
    });
    return o;
  }
  function parseHash() {
    var hash = location.hash || '#/';
    var qi = hash.indexOf('?');
    var path = qi >= 0 ? hash.slice(1, qi) : hash.slice(1);
    var query = qi >= 0 ? hash.slice(qi + 1) : '';
    var m;
    if ((m = path.match(/^\/recipe\/(.+)$/))) return { name: 'recipe', id: decodeURIComponent(m[1]) };
    if (path === '/guide') return { name: 'guide' };
    if (path === '/print') return { name: 'print', q: qparse(query) };
    if (path === '/plan') {
      var dm = query.match(/(?:^|&)day=(\d+)/);
      return { name: 'plan', day: dm ? parseInt(dm[1], 10) : 0 };
    }
    var f = { cuisine: '', tags: [], q: '', diff: [], time: [] };
    query.split('&').forEach(function (p) {
      if (!p) return;
      var kv = p.split('='), k = kv[0], v = '';
      try { v = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); } catch (e) { v = ''; }
      if (k === 'c') f.cuisine = v;
      else if (k === 't') f.tags = v ? v.split(',') : [];
      else if (k === 'q') f.q = v;
      else if (k === 'd') f.diff = v ? v.split(',') : [];
      else if (k === 'tm') f.time = v ? v.split(',') : [];
    });
    return { name: 'home', filters: f };
  }
  function homeHashFor(f) {
    var parts = [];
    if (f.cuisine) parts.push('c=' + encodeURIComponent(f.cuisine));
    if (f.tags.length) parts.push('t=' + f.tags.join(','));
    if (f.diff.length) parts.push('d=' + f.diff.join(','));
    if (f.time.length) parts.push('tm=' + f.time.join(','));
    if (f.q) parts.push('q=' + encodeURIComponent(f.q));
    return '#/' + (parts.length ? '?' + parts.join('&') : '');
  }
  function syncHash() {
    homeHash = homeHashFor(filters);
    sset('gm_home', homeHash);
    try { history.replaceState(null, '', homeHash); } catch (e) { /* file:// quirks: ignore */ }
  }

  var scrollMem = {};
  function saveScroll() {
    if (currentRoute && currentRoute.name === 'home') {
      scrollMem[homeHash] = window.pageYOffset;
      sset('gm_scroll_' + homeHash, String(window.pageYOffset));
    }
  }
  window.addEventListener('scroll', function () {
    if (currentRoute && currentRoute.name === 'home') saveScroll();
  }, { passive: true });

  function route() {
    var r = parseHash();
    releaseWake();
    currentRoute = r;
    var main = document.getElementById('main');
    clear(main);
    document.body.classList.toggle('route-print', r.name === 'print');
    if (r.name === 'home') {
      filters = r.filters;
      homeHash = homeHashFor(filters);
      sset('gm_home', homeHash);
      renderHome(main);
      var y = scrollMem[homeHash];
      if (y === undefined) { var s = sget('gm_scroll_' + homeHash); y = s ? parseInt(s, 10) : 0; }
      window.scrollTo(0, y || 0);
    } else {
      homeHash = sget('gm_home') || '#/';
      if (r.name === 'recipe') renderRecipe(main, r.id);
      else if (r.name === 'plan') renderPlan(main, r.day);
      else if (r.name === 'print') renderPrint(main, r.q);
      else renderGuide(main);
      window.scrollTo(0, 0);
      if (r.name === 'plan' && r.day) scrollToDay(r.day);
    }
    renderChrome();
    document.title = (r.name === 'recipe' ? (function () { var rec = byId(r.id); return rec ? title(rec) + ' - ' : ''; })() :
      r.name === 'guide' ? T('guideTitle') + ' - ' : r.name === 'print' ? T('printPageTitle') + ' - ' : r.name === 'plan' ? T('planTitle') + ' - ' : '') + T('siteTitle');
  }
  function byId(id) { for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === id) return RECIPES[i]; return null; }

  /* ---------- top bar / footer ---------- */
  function setLang(l) {
    lang = l; lset('gm_lang', l);
    route();
  }
  function setSize(s) {
    size = s; lset('gm_size', s);
    applySize(); renderChrome();
  }
  function applySize() {
    document.documentElement.className = size === '0' ? '' : 'size-' + size;
  }
  var LANG_NAMES = { fr: 'Français', en: 'English', vi: 'Tiếng Việt' };
  function renderChrome() {
    document.documentElement.lang = lang;
    document.getElementById('skip').textContent = SKIP[lang];
    var bar = document.getElementById('topbar');
    clear(bar);
    var isGuide = currentRoute && currentRoute.name === 'guide';
    var isPlan = currentRoute && currentRoute.name === 'plan';
    var langSeg = h('div', { class: 'seg', role: 'group', 'aria-label': T('language') },
      ['fr', 'en', 'vi'].map(function (l) {
        return h('button', { type: 'button', 'aria-pressed': String(lang === l), lang: l, title: LANG_NAMES[l], onclick: function () { setLang(l); } }, [l.toUpperCase()]);
      }));
    var sizeSeg = h('div', { class: 'seg size', role: 'group', 'aria-label': T('textSize') }, [
      ['0', 'A', 'sizeSmall'], ['1', 'A+', 'sizeMed'], ['2', 'A++', 'sizeLarge']
    ].map(function (s) {
      return h('button', { type: 'button', 'aria-pressed': String(size === s[0]), 'aria-label': T(s[2]), title: T(s[2]), onclick: function () { setSize(s[0]); } }, [s[1]]);
    }));
    bar.appendChild(h('div', { class: 'wrap' }, [
      h('a', { class: 'brand', href: '#/' }, ['🏮 ' + T('siteTitle')]),
      h('div', { class: 'controls' }, [
        h('a', { class: 'toplink plan', href: '#/plan', 'aria-current': isPlan ? 'page' : null }, ['📅 ' + T('planLink')]),
        h('a', { class: 'toplink', href: '#/guide', 'aria-current': isGuide ? 'page' : null }, [T('guideLink')]),
        langSeg, sizeSeg
      ])
    ]));
    document.getElementById('footer').textContent = T('footer');
  }

  /* ---------- placeholder / media ---------- */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function bowlSvg(color) {
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 120 90');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML =
      '<g fill="none" stroke="' + color + '" stroke-width="5" stroke-linecap="round">' +
      '<path d="M30 22c-5 7 5 10 0 17M52 16c-5 7 5 10 0 17M74 22c-5 7 5 10 0 17" opacity=".7"/></g>' +
      '<path d="M10 48h100c0 22-18 38-50 38S10 70 10 48z" fill="' + color + '"/>' +
      '<rect x="8" y="44" width="104" height="8" rx="4" fill="' + color + '"/>' +
      '<path d="M38 88h44" stroke="' + color + '" stroke-width="6" stroke-linecap="round"/>';
    return s;
  }
  function media(r, big) {
    var box = h('div', { class: 'media' });
    if (r.photo) {
      var img = h('img', { src: r.photo, alt: title(r) + (r.native_name ? ' (' + r.native_name + ')' : ''), loading: big ? null : 'lazy' });
      img.addEventListener('error', function () { clear(box); box.appendChild(placeholder(r)); });
      box.appendChild(img);
    } else box.appendChild(placeholder(r));
    return box;
  }
  function placeholder(r) {
    var c = I.cuisineColors[r.cuisine] || { bg: '#eee', fg: '#444' };
    var ph = h('div', { class: 'ph', role: 'img', 'aria-label': title(r), style: 'background:' + c.bg + ';color:' + c.fg }, []);
    ph.appendChild(bowlSvg(c.fg));
    ph.appendChild(h('div', { class: 'ph-name', 'aria-hidden': 'true' }, [r.native_name || title(r)]));
    return ph;
  }

  /* ---------- home ---------- */
  function matches(r) {
    if (filters.cuisine && r.cuisine !== filters.cuisine) return false;
    // within a group: OR; between groups: AND
    for (var g = 0; g < I.tagGroups.length; g++) {
      var sel = I.tagGroups[g].tags.filter(function (t) { return filters.tags.indexOf(t) >= 0; });
      if (sel.length && !sel.some(function (t) { return r.tags.indexOf(t) >= 0; })) return false;
    }
    if (filters.diff.length && filters.diff.indexOf(r.difficulty) < 0) return false;
    if (filters.time.length && filters.time.indexOf(r.time_category) < 0) return false;
    var q = norm(filters.q).trim();
    if (q) {
      var hay = r._hay || (r._hay = norm([r.title_en, r.title_fr, r.title_vi, r.native_name,
        (r.en && r.en.ingredients_text) || '', (r.fr && r.fr.ingredients_text) || '', (r.vi && r.vi.ingredients_text) || ''].join(' | ')));
      if (!q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; })) return false;
    }
    return true;
  }

  var homeRefs = null;
  function renderHome(main) {
    var wrap = h('div', { class: 'wrap' });
    var refs = homeRefs = { cuisineBtns: [], chips: [], diffBtns: [], timeBtns: [] };

    var cuisines = h('div', { class: 'cuisines', role: 'group', 'aria-label': T('cuisineTitle') });
    [''].concat(Object.keys(I.cuisines.fr)).forEach(function (c) {
      var label = c ? I.cuisineIcons[c] + ' ' + I.cuisines[lang][c] : T('all');
      var b = h('button', { type: 'button', class: 'btn', onclick: function () { filters.cuisine = c; refresh(); } }, [label]);
      refs.cuisineBtns.push([c, b]);
      cuisines.appendChild(b);
    });

    function toggleIn(arr, v) { var i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }
    var diffRow = h('div', { class: 'cuisines', role: 'group', 'aria-label': T('difficultyTitle') });
    I.difficultyList.forEach(function (d) {
      var b = h('button', { type: 'button', class: 'btn', onclick: function () { toggleIn(filters.diff, d); refresh(); } }, [I.difficulty[lang][d]]);
      refs.diffBtns.push([d, b]); diffRow.appendChild(b);
    });
    var timeRow = h('div', { class: 'cuisines', role: 'group', 'aria-label': T('timeTitle') });
    I.timeList.forEach(function (t) {
      var b = h('button', { type: 'button', class: 'btn', onclick: function () { toggleIn(filters.time, t); refresh(); } },
        [I.timeLabels[lang][t], h('small', {}, [I.timeRanges[lang][t]])]);
      refs.timeBtns.push([t, b]); timeRow.appendChild(b);
    });

    var groups = h('div', { class: 'groups' });
    I.tagGroups.forEach(function (g) {
      var chips = h('div', { class: 'chips', role: 'group', 'aria-label': g[lang] });
      g.tags.forEach(function (t) {
        var b = h('button', { type: 'button', class: 'chip', onclick: function () {
          var i = filters.tags.indexOf(t);
          if (i >= 0) filters.tags.splice(i, 1); else filters.tags.push(t);
          refresh();
        } }, [tagLabel(t)]);
        refs.chips.push([t, b]);
        chips.appendChild(b);
      });
      groups.appendChild(h('div', {}, [h('h2', {}, [g[lang]]), chips]));
    });

    var input = h('input', { type: 'search', id: 'q', value: filters.q, placeholder: T('searchPlaceholder'), autocomplete: 'off', enterkeyhint: 'search' });
    input.addEventListener('input', function () { filters.q = input.value; refresh(true); });
    var clearBtn = h('button', { type: 'button', class: 'btn', onclick: function () {
      filters = { cuisine: '', tags: [], q: '', diff: [], time: [] }; input.value = ''; refresh();
    } }, [T('clear')]);
    refs.clearBtn = clearBtn;
    refs.input = input;

    refs.count = h('div', { class: 'count', 'aria-live': 'polite' });
    refs.grid = h('ul', { class: 'grid' });
    refs.printBtn = printLink('btn primary printbtn', '', [], '');
    refs.bookBtn = printLink('btn', '🖨 ' + T('printBook'), allIdsByCuisine(), T('fullBookOf').replace('{n}', RECIPES.length));
    refs.printRow = h('div', { class: 'printrow' }, [refs.printBtn, refs.bookBtn]);

    wrap.appendChild(h('h1', { class: 'home-title' }, [T('siteTitle')]));
    wrap.appendChild(h('div', { class: 'planbanner' }, [
      h('div', {}, [h('h2', {}, ['📅 ' + T('planBannerTitle')]), h('p', {}, [T('planBannerText')])]),
      h('a', { class: 'btn primary', href: '#/plan' }, [T('planBannerBtn') + ' →'])
    ]));
    wrap.appendChild(h('div', { class: 'panel' }, [h('h2', {}, [T('cuisineTitle')]), cuisines]));
    wrap.appendChild(h('div', { class: 'panel twocol' }, [
      h('div', {}, [h('h2', {}, [T('difficultyTitle')]), diffRow]),
      h('div', {}, [h('h2', {}, [T('timeTitle')]), timeRow])
    ]));
    wrap.appendChild(h('div', { class: 'panel' }, [
      h('div', { class: 'searchrow' }, [
        h('div', { class: 'field' }, [h('label', { for: 'q' }, [T('searchLabel')]), input]),
        clearBtn
      ])
    ]));
    var det = h('details', { class: 'panel filters' }, [h('summary', {}, [T('filtersTitle')]), groups]);
    if (filters.tags.length) det.setAttribute('open', '');
    refs.det = det;
    wrap.appendChild(det);
    wrap.appendChild(refs.count);
    wrap.appendChild(refs.printRow);
    wrap.appendChild(refs.grid);
    main.appendChild(wrap);
    refresh(true, true);
  }

  function refresh(keepScroll, initial) {
    var refs = homeRefs;
    refs.cuisineBtns.forEach(function (p) { p[1].setAttribute('aria-pressed', String(filters.cuisine === p[0])); });
    refs.diffBtns.forEach(function (p) { p[1].setAttribute('aria-pressed', String(filters.diff.indexOf(p[0]) >= 0)); });
    refs.timeBtns.forEach(function (p) { p[1].setAttribute('aria-pressed', String(filters.time.indexOf(p[0]) >= 0)); });
    refs.chips.forEach(function (p) { p[1].setAttribute('aria-pressed', String(filters.tags.indexOf(p[0]) >= 0)); });
    var any = filters.cuisine || filters.tags.length || filters.diff.length || filters.time.length || filters.q;
    refs.clearBtn.disabled = !any;
    refs.clearBtn.style.opacity = any ? '1' : '.5';
    var list = RECIPES.filter(matches);
    var n = list.length;
    refs.count.textContent = !RECIPES.length ? '' : n === 0 ? T('count0') : n === 1 ? T('count1') : T('countN').replace('{n}', n);
    refs.printBtn.hidden = !n;
    refs.printBtn.textContent = '🖨 ' + T('printRecipes').replace('{n}', n);
    refs.printBtn.setAttribute('href', printHash(list.map(function (r) { return r.id; }), T('selectionOf').replace('{n}', n)));
    refs.bookBtn.hidden = !RECIPES.length;
    clear(refs.grid);
    list.forEach(function (r) { refs.grid.appendChild(card(r)); });
    if (!RECIPES.length) refs.grid.appendChild(h('li', {}, [h('p', {}, [T('noRecipes')])]));
    else if (!n) refs.grid.appendChild(h('li', {}, [h('p', {}, [T('noResults')])]));
    if (!initial) { syncHash(); }
  }

  function badges(r) {
    return h('div', { class: 'badges' }, [
      I.difficulty[lang][r.difficulty] ? h('span', { class: 'badge diff-' + r.difficulty }, [I.difficulty[lang][r.difficulty]]) : null,
      r.time_category ? h('span', { class: 'badge time-' + r.time_category }, ['⏱ ' + I.timeLabels[lang][r.time_category]]) : null
    ]);
  }

  function card(r) {
    var tags = r.tags.slice(0, 3).map(function (t) { return h('span', { class: 'tag' }, [tagLabel(t)]); });
    var cu = I.cuisineIcons[r.cuisine] + ' ' + (I.cuisines[lang][r.cuisine] || r.cuisine);
    return h('li', {}, [h('a', { class: 'card', href: '#/recipe/' + encodeURIComponent(r.id) }, [
      media(r, false),
      h('div', { class: 'body' }, [
        h('h3', {}, [title(r)]),
        r.native_name && r.native_name !== title(r) ? h('div', { class: 'native', lang: r.cuisine === 'chinese' ? 'zh' : r.cuisine === 'vietnamese' ? 'vi' : r.cuisine === 'greek' ? 'el' : null }, [r.native_name]) : null,
        h('div', { class: 'meta' }, [cu + (r.total_minutes ? '  ·  ⏱ ' + fmtTime(r.total_minutes) : '')]),
        badges(r),
        h('div', { class: 'mini-tags' }, tags)
      ])
    ])]);
  }

  /* ---------- recipe ---------- */
  function releaseWake() {
    if (wakeLock) { try { wakeLock.release(); } catch (e) { /* ignore */ } wakeLock = null; }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && wakeWanted && !wakeLock) requestWake();
  });
  var wakeWanted = false;
  function requestWake() {
    try {
      navigator.wakeLock.request('screen').then(function (l) {
        wakeLock = l;
        l.addEventListener('release', function () { if (wakeLock === l) wakeLock = null; });
      }, function () { /* denied */ });
    } catch (e) { /* ignore */ }
  }

  function pick(r, key) {
    var v = r[lang] && r[lang][key];
    var empty = function (x) { return !x || (Array.isArray(x) && !x.length); };
    if (!empty(v)) return { v: v, fb: false };
    var o = r[other(lang)] && r[other(lang)][key];
    if (!empty(o)) return { v: o, fb: true };
    return { v: null, fb: false };
  }

  function renderRecipe(main, id) {
    var r = byId(id);
    var wrap = h('div', { class: 'wrap recipe' });
    var back = h('a', { class: 'btn', href: homeHash }, [T('back')]);
    if (!r) {
      wrap.appendChild(h('div', { class: 'recipe-top' }, [back]));
      wrap.appendChild(h('p', {}, [T('notFound')]));
      main.appendChild(wrap); return;
    }
    var fallback = false;
    var sec = {};
    ['summary', 'why', 'ingredients', 'equipment', 'steps', 'tips', 'where'].forEach(function (k) {
      var p = pick(r, k); sec[k] = p.v; if (p.fb) fallback = true;
    });

    var top = h('div', { class: 'recipe-top' }, [back, printLink('btn primary', '🖨 ' + T('printRecipe'), [r.id], '')]);
    if (navigator.wakeLock && navigator.wakeLock.request) {
      var wb = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false' }, [T('keepOn')]);
      wb.addEventListener('click', function () {
        wakeWanted = !wakeWanted;
        wb.setAttribute('aria-pressed', String(wakeWanted));
        wb.textContent = wakeWanted ? '✓ ' + T('keepOnActive') : T('keepOn');
        if (wakeWanted) requestWake(); else releaseWake();
      });
      wakeWanted = false;
      top.appendChild(wb);
    }
    wrap.appendChild(top);

    var cu = I.cuisineIcons[r.cuisine] + ' ' + (I.cuisines[lang][r.cuisine] || r.cuisine);
    var text = h('div', {}, [
      h('div', { class: 'meta' }, [cu]),
      h('h1', {}, [title(r)]),
      r.native_name && r.native_name !== title(r) ? h('div', { class: 'native' }, [r.native_name]) : null
    ]);
    if (sec.summary) text.appendChild(h('div', { html: sec.summary }));
    var info = h('div', { class: 'info' }, []);
    function cell(k, v) { if (v) info.appendChild(h('div', {}, [h('span', { class: 'k' }, [T(k)]), h('span', { class: 'v' }, [v])])); }
    cell('prep', fmtTime(r.prep_minutes)); cell('cook', fmtTime(r.cook_minutes));
    cell('total', fmtTime(r.total_minutes));
    cell('servings', r.servings ? r.servings + ' ' + T('persons') : '');
    cell('difficulty', I.difficulty[lang][r.difficulty] || r.difficulty);
    cell('timeTitle', r.time_category ? I.timeLabels[lang][r.time_category] + ' (' + I.timeRanges[lang][r.time_category] + ')' : '');
    text.appendChild(info);
    text.appendChild(badges(r));
    var pd = planDaysOf(r.id);
    if (pd.length) {
      text.appendChild(h('p', { class: 'inplan' }, ['📅 ' + (pd.length > 1 ? T('inPlan') : T('inPlanDay')) + ' '].concat(
        pd.reduce(function (acc, d, i) {
          if (i) acc.push(', ');
          acc.push(h('a', { href: '#/plan?day=' + d }, [String(d)]));
          return acc;
        }, []))));
    }
    text.appendChild(h('div', { class: 'tags' }, r.tags.map(function (t) { return h('span', { class: 'tag' }, [tagLabel(t)]); })));

    var hero = h('div', { class: 'hero has-media' }, []);
    var left = h('div', {}, [media(r, true)]);
    if (r.photo && r.photo_credit === 'Illustration') {
      left.appendChild(h('div', { class: 'credit' }, [T('illustrationNote')]));
    } else if (r.photo && r.photo_credit) {
      var cr = h('div', { class: 'credit' }, [T('photoBy') + ' ']);
      if (/^https?:/.test(r.photo_source)) cr.appendChild(h('a', { href: r.photo_source, target: '_blank', rel: 'noopener' }, [r.photo_credit]));
      else cr.appendChild(document.createTextNode(r.photo_credit));
      left.appendChild(cr);
    }
    hero.appendChild(left); hero.appendChild(text);
    wrap.appendChild(hero);

    if (fallback) wrap.appendChild(h('div', { class: 'note', role: 'note' }, [T('fallbackNote')]));

    if (sec.why) wrap.appendChild(h('div', { class: 'why' }, [h('h2', {}, ['💛 ' + T('why')]), h('div', { html: sec.why })]));

    if (sec.ingredients) {
      var ul = h('ul', { class: 'ing' });
      sec.ingredients.forEach(function (it) {
        ul.appendChild(h('li', {}, [h('label', {}, [h('input', { type: 'checkbox' }), h('span', { html: it })])]));
      });
      wrap.appendChild(h('section', { class: 'section' }, [h('h2', {}, [T('ingredients')]), h('p', { class: 'hint' }, [T('ingredientsHint')]), ul]));
    }

    if (sec.equipment) {
      wrap.appendChild(h('section', { class: 'section equipment' }, [h('h2', {}, ['🍲 ' + T('equipment')]),
        h('ul', {}, sec.equipment.map(function (t) { return h('li', { html: t }); }))]));
    }

    if (sec.steps) {
      var ol = h('ol', { class: 'steps' });
      var stepEls = [];
      var update = function () {
        var cur = -1;
        stepEls.forEach(function (s, i) {
          var done = s.getAttribute('aria-checked') === 'true';
          s.classList.toggle('done', done);
          if (!done && cur < 0) cur = i;
        });
        stepEls.forEach(function (s, i) { s.classList.toggle('current', i === cur); });
      };
      sec.steps.forEach(function (st, i) {
        var li = h('li', { class: 'step', role: 'checkbox', 'aria-checked': 'false', tabindex: '0' }, [
          h('span', { class: 'num', 'aria-hidden': 'true' }, [h('span', {}, [String(i + 1)])]),
          h('div', { class: 'txt' }, [h('div', { class: 'state' }, [T('current')]), h('div', { html: st })])
        ]);
        var toggle = function () { li.setAttribute('aria-checked', li.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); update(); };
        li.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) return; toggle(); });
        li.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
        stepEls.push(li); ol.appendChild(li);
      });
      update();
      wrap.appendChild(h('section', { class: 'section' }, [h('h2', {}, [T('steps')]), h('p', { class: 'hint' }, [T('stepsHint')]), ol]));
    }

    if (sec.tips) {
      wrap.appendChild(h('section', { class: 'section tips' }, [h('h2', {}, ['💡 ' + T('tips')]),
        h('ul', {}, sec.tips.map(function (t) { return h('li', { html: t }); }))]));
    }

    if (sec.where && sec.where.length) {
      var cols = h('div', { class: 'where-cols' }, sec.where.map(function (g) {
        return h('div', { class: 'where-col' }, [g.label ? h('h3', {}, [g.label]) : null,
          h('ul', {}, g.items.map(function (t) { return h('li', { html: t }); }))]);
      }));
      wrap.appendChild(h('section', { class: 'section where' }, [h('h2', {}, ['🛒 ' + T('whereToBuy')]), cols]));
    }

    if (r.sources && r.sources.length) {
      wrap.appendChild(h('section', { class: 'section sources' }, [h('h2', {}, [T('sources')]),
        h('ul', {}, r.sources.map(function (u) {
          var label = u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
          return h('li', {}, [h('a', { href: u, target: '_blank', rel: 'noopener' }, [label])]);
        }))]));
    }
    main.appendChild(wrap);
  }

  /* ---------- plan ---------- */
  function planDaysOf(id) {
    var out = [];
    (PLAN.days || []).forEach(function (d, i) {
      if (['b', 'l', 'd'].some(function (k) { return d && d[k] && d[k].recipe === id; })) out.push(i + 1);
    });
    return out;
  }
  function parseISO(v) {
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d.getTime()) || d.getMonth() !== +m[2] - 1 ? null : d;
  }
  function getBirth() { return parseISO(lget('gm_birth')) || parseISO(PLAN.start) || new Date(); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dayDiff(a, b) { return Math.round((a.getTime() - b.getTime()) / 864e5); }
  function fmtDate(d, withWeekday) {
    var opts = withWeekday ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' };
    try { return d.toLocaleDateString(LOCALES[lang], opts); } catch (e) { return d.toDateString(); }
  }
  function iso(d) {
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function scrollToDay(n) {
    var el = document.getElementById('day-' + n);
    if (!el) return;
    try { el.scrollIntoView({ behavior: 'auto', block: 'center' }); } catch (e) { el.scrollIntoView(); }
    el.focus && el.focus({ preventScroll: true });
  }
  function planNote(m) { return m[lang] || m.en || m.fr || ''; }
  function mealContent(m) {
    if (!m) return h('span', {}, ['—']);
    var note = planNote(m);
    if (m.recipe) {
      var r = byId(m.recipe);
      var kids = [];
      if (r) {
        kids.push(h('a', { class: 'mlink', href: '#/recipe/' + encodeURIComponent(r.id) }, [title(r)]));
        kids.push(h('span', { class: 'cu' }, [I.cuisineIcons[r.cuisine] + ' ' + (I.cuisines[lang][r.cuisine] || r.cuisine)]));
      } else kids.push(h('span', { class: 'mlink missing' }, [m.recipe]));
      if (note) kids.push(h('span', { class: 'mnote' }, [note]));
      return h('div', { class: 'mc' }, kids);
    }
    return h('div', { class: 'mc' }, [h('span', { class: 'mfree' }, [note])]);
  }

  function renderPlan(main, goDay) {
    var P = I.plan[lang];
    var days = PLAN.days || [];
    var wrap = h('div', { class: 'wrap plan' }, [
      h('div', { class: 'recipe-top' }, [h('a', { class: 'btn', href: homeHash }, [T('back')]),
        h('button', { type: 'button', class: 'btn', onclick: function () { window.print(); } }, ['🖨 ' + P.printPlan]),
        printLink('btn primary', '🖨 ' + T('printPlanAll'), planIds(1, days.length), T('planAllTitle'))]),
      h('h1', {}, ['📅 ' + T('planTitle')]),
      h('p', { class: 'lead' }, [P.intro])
    ]);

    /* before the birth: checklist */
    var checks = [];
    try { checks = JSON.parse(lget('gm_plan_checks') || '[]'); } catch (e) { checks = []; }
    if (!Array.isArray(checks)) checks = [];
    var cnt = h('span', { class: 'cnt' }, []);
    var upd = function () {
      var n = P.checklist.filter(function (x, i) { return checks.indexOf(i) >= 0; }).length;
      cnt.textContent = ' — ' + P.beforeDone.replace('{a}', n).replace('{b}', P.checklist.length);
    };
    var cl = h('ul', { class: 'checklist' }, P.checklist.map(function (txt, i) {
      var cb = h('input', { type: 'checkbox', id: 'chk' + i });
      cb.checked = checks.indexOf(i) >= 0;
      cb.addEventListener('change', function () {
        var k = checks.indexOf(i);
        if (cb.checked && k < 0) checks.push(i); else if (!cb.checked && k >= 0) checks.splice(k, 1);
        lset('gm_plan_checks', JSON.stringify(checks)); upd();
      });
      return h('li', {}, [h('label', {}, [cb, h('span', {}, [txt])])]);
    }));
    upd();
    wrap.appendChild(h('details', { class: 'panel before', open: true }, [
      h('summary', {}, ['✅ ' + P.beforeTitle, cnt]), cl]));

    /* birth date */
    var dateInput = h('input', { type: 'date', id: 'birth', value: iso(getBirth()) });
    var body = h('div', { class: 'plan-body' });
    var onDate = function () {
      if (parseISO(dateInput.value)) { lset('gm_birth', dateInput.value); drawBody(); }
    };
    dateInput.addEventListener('change', onDate);
    dateInput.addEventListener('input', onDate);
    var resetBtn = h('button', { type: 'button', class: 'btn', onclick: function () {
      lset('gm_birth', ''); dateInput.value = iso(getBirth()); drawBody();
    } }, [P.reset]);
    wrap.appendChild(h('div', { class: 'panel birth' }, [
      h('label', { for: 'birth' }, [P.birthLabel]),
      h('div', { class: 'birthrow' }, [dateInput, resetBtn]),
      h('p', { class: 'hint' }, [P.birthHelp])
    ]));
    wrap.appendChild(body);
    main.appendChild(wrap);

    function drawBody() {
      clear(body);
      var start = getBirth();
      var now = new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var diff = dayDiff(today, start); // 0 = day 1
      var todayN = diff >= 0 && diff < days.length ? diff + 1 : 0;
      var status = null;
      if (diff < 0) {
        var n = -diff;
        status = h('div', { class: 'planstatus before' }, [h('strong', {}, ['⏳ ' + (n === 1 ? P.countdown1 : P.countdown.replace('{n}', n))])]);
      } else if (todayN) {
        status = h('div', { class: 'planstatus now' }, [
          h('strong', {}, ['⭐ ' + P.today + ' : ' + P.day + ' ' + todayN + ' — ' + fmtDate(addDays(start, diff), true)]),
          h('button', { type: 'button', class: 'btn primary', onclick: function () { scrollToDay(todayN); } }, [P.goToday])
        ]);
      } else if (days.length) {
        status = h('div', { class: 'planstatus' }, [h('strong', {}, ['🎉 ' + P.ended])]);
      }
      if (status) body.appendChild(status);

      for (var w = 0; w * 7 < days.length; w++) {
        (function (w) {
          var a = w * 7 + 1, b = Math.min(w * 7 + 7, days.length);
          var weekEl = h('section', { class: 'week' });
          var shop = h('div', { class: 'shop', hidden: true });
          var shopBtn = h('button', { type: 'button', class: 'btn', 'aria-expanded': 'false' }, ['🛒 ' + P.shopping]);
          shopBtn.addEventListener('click', function () {
            var open = shop.hidden;
            shop.hidden = !open;
            shopBtn.setAttribute('aria-expanded', String(open));
            shopBtn.textContent = '🛒 ' + (open ? P.shoppingHide : P.shopping);
          });
          // distinct recipes of the week
          var ids = planIds(a, b);
          weekEl.appendChild(h('div', { class: 'weekhead' }, [
            h('h2', {}, [P.week.replace('{n}', w + 1) + ' ', h('span', { class: 'wdays' }, ['(' + P.days.replace('{a}', a).replace('{b}', b) + ')'])]),
            h('div', { class: 'weekbtns' }, [shopBtn,
              printLink('btn', '🖨 ' + T('printWeek'), ids, T('planWeekTitle').replace('{n}', w + 1).replace('{d}', fmtRange(addDays(start, a - 1), addDays(start, b - 1))))])
          ]));
          shop.appendChild(h('h3', {}, [P.shoppingTitle]));
          shop.appendChild(h('p', { class: 'hint' }, [P.shoppingHint]));
          shop.appendChild(h('ul', {}, ids.map(function (id) {
            var r = byId(id);
            return h('li', {}, [r ? h('a', { href: '#/recipe/' + encodeURIComponent(id) }, [title(r)]) : id]);
          })));
          weekEl.appendChild(shop);
          var list = h('div', { class: 'daylist' });
          for (var n = a; n <= b; n++) {
            var d = days[n - 1] || {};
            var date = addDays(start, n - 1);
            var isToday = n === todayN;
            var card = h('article', { class: 'daycard' + (isToday ? ' today' : ''), id: 'day-' + n, tabindex: '-1' }, [
              h('h3', {}, [P.day + ' ' + n + ' — ' + fmtDate(date, true),
                isToday ? h('span', { class: 'todaybadge' }, ['⭐ ' + P.today]) : null])
            ]);
            [['b', P.b], ['l', P.l], ['d', P.d]].forEach(function (mk) {
              card.appendChild(h('div', { class: 'meal' }, [h('div', { class: 'ml' }, [mk[1]]), mealContent(d[mk[0]])]));
            });
            list.appendChild(card);
          }
          weekEl.appendChild(list);
          body.appendChild(weekEl);
        })(w);
      }
    }
    drawBody();
  }

  /* ---------- printing: preview route #/print and printable sheets ---------- */
  function printHash(ids, ttl) {
    return '#/print?ids=' + ids.map(encodeURIComponent).join(',') + (ttl ? '&title=' + encodeURIComponent(ttl) : '');
  }
  function rememberBack() { sset('gm_print_back', location.hash || '#/'); }
  function printLink(cls, label, ids, ttl) {
    return h('a', { class: cls, href: printHash(ids, ttl), onclick: rememberBack }, [label]);
  }
  function allIdsByCuisine() {
    var order = Object.keys(I.cuisines.fr);
    return RECIPES.map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) {
      return (order.indexOf(a.r.cuisine) - order.indexOf(b.r.cuisine)) || (a.i - b.i);
    }).map(function (x) { return x.r.id; });
  }
  function planIds(a, b) {
    var days = PLAN.days || [], ids = [];
    for (var i = a; i <= b; i++) ['b', 'l', 'd'].forEach(function (k) {
      var m = days[i - 1] && days[i - 1][k];
      if (m && m.recipe && ids.indexOf(m.recipe) < 0 && byId(m.recipe)) ids.push(m.recipe);
    });
    return ids;
  }
  function fmtRange(d1, d2) {
    var loc = LOCALES[lang];
    try {
      var m1 = d1.toLocaleDateString(loc, { month: 'long' }), m2 = d2.toLocaleDateString(loc, { month: 'long' });
      if (m1 === m2) return d1.getDate() + '–' + d2.getDate() + ' ' + m1;
      return d1.getDate() + ' ' + m1 + ' – ' + d2.getDate() + ' ' + m2;
    } catch (e) { return iso(d1) + ' – ' + iso(d2); }
  }

  var WHERE_VALUES = ['both', 'fr', 'bkk', 'none'];
  function whereKind(label) {
    var l = norm(label);
    if (l.indexOf('bangkok') >= 0) return 'bkk';
    if (l.indexOf('france') >= 0 || l.indexOf('phap') >= 0 || l.indexOf('dordogne') >= 0) return 'fr';
    return l.trim() ? 'fr' : ''; // any other labelled group = the France side
  }
  function langAttr(r) { return r.cuisine === 'chinese' ? 'zh' : r.cuisine === 'vietnamese' ? 'vi' : r.cuisine === 'greek' ? 'el' : null; }

  function printSheet(r, idx, total, opts) {
    var sec = {};
    ['why', 'ingredients', 'equipment', 'steps', 'tips', 'where'].forEach(function (k) { sec[k] = pick(r, k).v; });
    var inner = h('div', { class: 'ps-in' });

    /* header */
    var info = [];
    if (r.prep_minutes) info.push(T('prep') + ' ' + fmtTime(r.prep_minutes));
    if (r.cook_minutes) info.push(T('cook') + ' ' + fmtTime(r.cook_minutes));
    if (r.total_minutes) info.push(T('total') + ' ' + fmtTime(r.total_minutes));
    if (r.servings) info.push(r.servings + ' ' + T('persons'));
    if (I.difficulty[lang][r.difficulty]) info.push(I.difficulty[lang][r.difficulty]);
    var head = h('div', { class: 'ps-head' }, []);
    if (opts.img && r.photo) {
      var im = h('img', { class: 'ps-img', src: r.photo, alt: '' });
      im.addEventListener('error', function () { im.style.display = 'none'; });
      head.appendChild(im);
    }
    head.appendChild(h('h1', { class: 'ps-title' }, [title(r)]));
    head.appendChild(h('div', { class: 'ps-native' }, [
      r.native_name && r.native_name !== title(r) ? h('i', { lang: langAttr(r) }, [r.native_name]) : null,
      h('span', { class: 'ps-cuisine' }, [(I.cuisines[lang][r.cuisine] || r.cuisine)])]));
    head.appendChild(h('div', { class: 'ps-info' }, [info.join(' · ')]));
    inner.appendChild(head);

    if (sec.why) inner.appendChild(h('div', { class: 'ps-why' }, [h('div', { class: 'ps-why-h' }, [T('why')]), h('div', { class: 'ps-why-t', html: sec.why })]));

    /* ingredients + equipment */
    var ing = sec.ingredients && sec.ingredients.length ? sec.ingredients : null;
    var eq = sec.equipment && sec.equipment.length ? sec.equipment : null;
    function ingList() {
      return h('ul', { class: 'ps-ing' + (ing.length > 6 ? ' two' : '') }, ing.map(function (t) {
        return h('li', {}, [h('span', { class: 'ps-cb', 'aria-hidden': 'true' }), h('span', { class: 'ps-li-t', html: t })]);
      }));
    }
    if (ing) inner.appendChild(h('div', { class: 'ps-sec' }, [h('h2', { class: 'ps-h' }, [T('ingredients')]), ingList()]));
    if (eq) inner.appendChild(h('div', { class: 'ps-sec ps-eqs' }, [h('h2', { class: 'ps-h' }, [T('equipment')]),
      h('ul', { class: 'ps-eq' }, eq.map(function (t) { return h('li', { html: t }); }))]));

    /* steps */
    if (sec.steps && sec.steps.length) {
      var ol = h('ol', { class: 'ps-steps' }, sec.steps.map(function (t, i) {
        return h('li', {}, [h('span', { class: 'ps-n' }, [String(i + 1)]), h('div', { class: 'ps-st', html: t })]);
      }));
      inner.appendChild(h('div', { class: 'ps-sec' }, [h('h2', { class: 'ps-h' }, [T('steps')]), ol]));
    }

    if (sec.tips && sec.tips.length) {
      inner.appendChild(h('div', { class: 'ps-sec ps-tips' }, [h('h2', { class: 'ps-h' }, [T('tips')]),
        h('ul', {}, sec.tips.map(function (t) { return h('li', { html: t }); }))]));
    }

    /* where to buy */
    if (opts.where !== 'none' && sec.where && sec.where.length) {
      var groups = sec.where.filter(function (g) { return opts.where === 'both' || whereKind(g.label) === opts.where; });
      if (groups.length) {
        var single = groups.length === 1;
        inner.appendChild(h('div', { class: 'ps-sec ps-where' }, [h('h2', { class: 'ps-h' }, [T('whereToBuy')]),
          h('div', { class: 'ps-wcols' }, groups.map(function (g) {
            return h('div', { class: 'ps-wcol' }, [g.label ? h('h3', {}, [g.label]) : null,
              h('ul', { class: single && g.items.length > 3 ? 'two' : '' }, g.items.map(function (t) { return h('li', { html: t }); }))]);
          }))]));
      }
    }

    /* notes */
    var lines = [];
    for (var i = 0; i < 5; i++) lines.push(h('div', { class: 'ps-line' }, i === 0 ? [h('span', { class: 'ps-notes-h' }, [T('notes')])] : []));
    inner.appendChild(h('div', { class: 'ps-notes' }, lines));

    inner.appendChild(h('div', { class: 'ps-foot' }, [
      h('span', {}, [T('bookTitle') + ' — ' + title(r)]),
      total > 1 ? h('span', {}, [idx + ' / ' + total]) : null
    ]));
    return inner;
  }

  function printCover(recs, ttl) {
    var inner = h('div', { class: 'ps-in ps-cover' }, [
      h('div', { class: 'ps-cover-rule' }),
      h('h1', { class: 'ps-cover-title' }, [T('bookTitle')]),
      ttl ? h('div', { class: 'ps-cover-sub' }, [ttl]) : null,
      h('div', { class: 'ps-cover-rule' }),
      h('h2', { class: 'ps-h' }, [T('tocTitle')])
    ]);
    var ol = h('ol', { class: 'ps-toc' + (recs.length > 14 ? ' two' : '') + (recs.length > 36 ? ' dense' : '') }, recs.map(function (r, i) {
      return h('li', {}, [h('span', { class: 'ps-toc-n' }, [String(i + 1)]),
        h('span', { class: 'ps-toc-t' }, [h('b', {}, [title(r)]),
          r.native_name && r.native_name !== title(r) ? h('i', { lang: langAttr(r) }, [' · ' + r.native_name]) : null])]);
    }));
    inner.appendChild(ol);
    return inner;
  }

  function renderPrint(main, q) {
    function ov(key, vals, def) {
      var v = q[key] !== undefined ? q[key] : lget('gm_print_' + key);
      return vals.indexOf(v) >= 0 ? v : def;
    }
    var opts = {
      where: ov('where', WHERE_VALUES, 'both'),
      img: ov('img', ['0', '1'], '0') === '1',
      big: ov('big', ['0', '1'], '0') === '1'
    };
    var recs = (q.ids || '').split(',').map(byId).filter(function (r, i, a) { return r && a.indexOf(r) === i; });
    var ttl = q.title || '';
    var back = sget('gm_print_back') || homeHash;
    if (back.indexOf('#/print') === 0) back = homeHash;

    var wrap = h('div', { class: 'wrap print-wrap' });
    var pages = h('div', { class: 'ps-pages' });
    var zoomBox = h('div', { class: 'ps-zoom' }, [pages]);
    var btnRefs = [];

    function groupOf(label, key, choices) {
      var row = h('div', { class: 'btn-row', role: 'group', 'aria-label': label });
      choices.forEach(function (c) {
        var b = h('button', { type: 'button', class: 'btn', onclick: function () {
          opts[key] = key === 'where' ? c[0] : c[0] === '1';
          lset('gm_print_' + key, key === 'where' ? c[0] : (opts[key] ? '1' : '0'));
          try { history.replaceState(null, '', currentPrintHash()); } catch (e) { /* ignore */ }
          sync(); draw();
        } }, [c[1]]);
        btnRefs.push([key, c[0], b]);
        row.appendChild(b);
      });
      return h('div', { class: 'opt' }, [h('h2', {}, [label]), row]);
    }
    function currentPrintHash() {
      return '#/print?ids=' + recs.map(function (r) { return encodeURIComponent(r.id); }).join(',') +
        (ttl ? '&title=' + encodeURIComponent(ttl) : '') +
        '&where=' + opts.where + '&img=' + (opts.img ? 1 : 0) + '&big=' + (opts.big ? 1 : 0);
    }
    function sync() {
      btnRefs.forEach(function (x) {
        var cur = x[0] === 'where' ? opts.where : (opts[x[0]] ? '1' : '0');
        x[2].setAttribute('aria-pressed', String(cur === x[1]));
      });
    }

    var goBtn = h('button', { type: 'button', class: 'btn primary print-go', onclick: function () { window.print(); } }, ['🖨 ' + T('printNow')]);
    var info = h('p', { class: 'print-info', 'aria-live': 'polite' });
    wrap.appendChild(h('div', { class: 'print-toolbar' }, [
      h('div', { class: 'print-top' }, [h('a', { class: 'btn', href: back }, [T('printBack')]), goBtn]),
      h('p', { class: 'print-help' }, [T('printHelp')]),
      h('div', { class: 'print-opts' }, [
        groupOf(T('optWhere'), 'where', [['both', T('whereBoth')], ['fr', T('whereFr')], ['bkk', T('whereBkk')], ['none', T('whereNone')]]),
        groupOf(T('optImg'), 'img', [['0', T('optNo')], ['1', T('optYes')]]),
        groupOf(T('optSize'), 'big', [['0', T('sizeNormal')], ['1', T('sizeBig')]])
      ]),
      info
    ]));
    wrap.appendChild(zoomBox);
    main.appendChild(wrap);
    sync();

    function scale() {
      var avail = Math.max(240, (document.documentElement.clientWidth || window.innerWidth) - 2 * parseFloat(getComputedStyle(wrap).paddingLeft || 0) - 4);
      var full = 210 * 96 / 25.4;
      var k = Math.min(1, avail / full);
      zoomBox.style.zoom = k < 1 ? String(k) : '';
    }
    function draw() {
      clear(pages);
      zoomBox.style.zoom = '';
      if (!recs.length) { goBtn.disabled = true; pages.appendChild(h('p', { class: 'ps-empty' }, [T('noPrintRecipes')])); return; }
      var cls = 'ps' + (opts.big ? ' big' : '');
      var multi = recs.length > 1;
      var sheets = [];
      if (multi) {
        var c = h('section', { class: cls + ' ps-cover-sheet' }, [h('div', { class: 'ps-cap' }, [T('bookTitle')]), printCover(recs, ttl)]);
        pages.appendChild(c); sheets.push([c, null]);
      }
      recs.forEach(function (r, i) {
        var s = h('section', { class: cls }, [h('div', { class: 'ps-cap' }, [multi ? T('sheetOf').replace('{a}', i + 1).replace('{b}', recs.length) : '']),
          printSheet(r, i + 1, recs.length, opts)]);
        pages.appendChild(s); sheets.push([s, r]);
      });
      // normal size only: shrink slightly (never below 11.5pt) so a recipe fits on ONE page when it nearly does
      var mm0 = 96 / 25.4, onePage = 271 * mm0;
      if (!opts.big) sheets.forEach(function (x) {
        var inn = x[0].querySelector('.ps-in');
        inn.classList.add('measure');
        var sizes = [13, 12.5, 12, 11.5], fit = 0;
        for (var i = 0; i < sizes.length && !fit; i++) {
          x[0].style.fontSize = sizes[i] + 'pt';
          if (inn.offsetHeight <= onePage - 2) fit = sizes[i];
        }
        inn.classList.remove('measure');
        x[0].style.fontSize = fit ? (fit === 13 ? '' : fit + 'pt') : '';
      });
      // on-screen page estimate (A4 content height = 273 mm)
      var mm = 96 / 25.4, total = 0;
      sheets.forEach(function (x) {
        var inn = x[0].querySelector('.ps-in');
        var n = Math.max(1, Math.ceil((inn.offsetHeight - 2) / (273 * mm)));
        total += n;
        var cap = x[0].querySelector('.ps-cap');
        if (cap) cap.textContent = (cap.textContent ? cap.textContent + ' — ' : '') + T('pagesEst').replace('{n}', n);
      });
      info.textContent = (multi ? T('selectionOf').replace('{n}', recs.length) + ' — ' : '') + T('pagesEst').replace('{n}', total) + ' (A4)';
      scale();
    }
    draw();
    window.removeEventListener('resize', renderPrint.onresize || noop);
    renderPrint.onresize = function () { if (currentRoute && currentRoute.name === 'print') scale(); };
    window.addEventListener('resize', renderPrint.onresize);
  }
  function noop() {}

  /* ---------- guide ---------- */
  function renderGuide(main) {
    var g = GUIDE[lang];
    var wrap = h('div', { class: 'wrap guide' }, [
      h('div', { class: 'recipe-top' }, [h('a', { class: 'btn', href: homeHash }, [T('back')])]),
      h('h1', {}, [g.title]),
      h('p', { class: 'lead' }, [g.intro])
    ]);
    g.sections.forEach(function (s) {
      var sec = h('section', { class: s.warning ? 'warning' : '' }, [h('h2', {}, [(s.warning ? '⚠ ' : '') + s.h])]);
      (s.p || []).forEach(function (p) { sec.appendChild(h('p', { html: p })); });
      if (s.ul) sec.appendChild(h('ul', {}, s.ul.map(function (x) { return h('li', { html: x }); })));
      if (s.note) sec.appendChild(h('p', { class: 'gnote', html: s.note }));
      wrap.appendChild(sec);
    });
    main.appendChild(wrap);
  }

  /* ---------- init ---------- */
  applySize();
  window.addEventListener('hashchange', route);
  route();
})();
