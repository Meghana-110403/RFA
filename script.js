/* ============================================================
   SAFFRON, world recipe finder | script.js
   Powered by the Spoonacular API: https://spoonacular.com/food-api

   On this computer the key comes from config.js (see config.example.js).
   Online, requests go through the functions in api/, which keep it secret.
   ============================================================ */

const BASE     = 'https://api.spoonacular.com';
const PER_PAGE = 12;

// Each cuisine is a tin holding the spice or herb it is known for
const TINS = [
    ['',               'All cuisines',   'a bit of everything', null],
    ['Italian',        'Italian',        'basil',               '#4b7a2c'],
    ['Indian',         'Indian',         'turmeric',            '#e59c0a'],
    ['Mexican',        'Mexican',        'ancho chilli',        '#7d2416'],
    ['Japanese',       'Japanese',       'shichimi',            '#cb5a2c'],
    ['Chinese',        'Chinese',        'Sichuan pepper',      '#94403a'],
    ['Thai',           'Thai',           'lemongrass',          '#c3c777'],
    ['French',         'French',         'herbes de Provence',  '#87915a'],
    ['Mediterranean',  'Mediterranean',  'rosemary',            '#50664b'],
    ['American',       'American',       'smoked paprika',      '#b8400f'],
    ['Middle Eastern', 'Middle Eastern', 'sumac',               '#801a3a'],
    ['Korean',         'Korean',         'gochugaru',           '#dc361b'],
    ['Greek',          'Greek',          'oregano',             '#6d7434'],
    ['Spanish',        'Spanish',        'saffron',             '#dd5a06'],
    ['Vietnamese',     'Vietnamese',     'star anise',          '#70401f'],
    ['African',        'African',        'berbere',             '#a8301c'],
];

const $ = id => document.getElementById(id);
const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
};
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

const state = {
    query: '', cuisine: '', diet: '', maxTime: '', sort: 'popularity',
    offset: 0, total: 0, results: [],
};
let saved = loadSaved();

// ============================================================
// ADDRESS
// The part after # records what is on screen, for example
// #cuisine=Indian&recipe=123. Links, reload and Back all rely on it.
// ============================================================
const SEARCH_FIELDS = { q: 'query', cuisine: 'cuisine', diet: 'diet', time: 'maxTime', sort: 'sort' };
const DEFAULT_SORT = 'popularity';
const HOME_TITLE = document.title;

function readRoute() {
    return Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
}

function navigate(changes, { replace = false } = {}) {
    const next = { ...readRoute(), ...changes };
    if (next.sort === DEFAULT_SORT) delete next.sort;
    Object.keys(next).forEach(k => { if (!next[k]) delete next[k]; });
    const hash = new URLSearchParams(next).toString();
    if (hash === new URLSearchParams(readRoute()).toString()) return false;
    const url = hash ? `#${hash}` : location.pathname + location.search;
    if (replace) history.replaceState(history.state, '', url);
    else history.pushState({ pushed: true }, '', url);
    route();
    return true;
}

// Close a layer: step back if we opened it, otherwise (a shared link) just drop it from the address
function leave(...keys) {
    if (!keys.some(k => readRoute()[k])) return;
    if (history.state?.pushed) history.back();
    else navigate(Object.fromEntries(keys.map(k => [k, ''])), { replace: true });
}

// Make the page match the address
function route() {
    const at = readRoute();

    $('dietSelect').value = at.diet || '';
    $('timeSelect').value = at.time || '';
    $('sortSelect').value = at.sort || DEFAULT_SORT;
    const wanted = {
        query: (at.q || '').trim(),
        cuisine: TINS.some(([value]) => value === at.cuisine) ? at.cuisine : '',
        diet: $('dietSelect').value,          // anything unknown falls back to blank
        maxTime: $('timeSelect').value,
        sort: $('sortSelect').value || ($('sortSelect').value = DEFAULT_SORT),
    };
    if (Object.keys(wanted).some(k => wanted[k] !== state[k])) {
        Object.assign(state, wanted);
        $('searchInput').value = state.query;
        markTin();
        search();
    }

    const drawer = $('savedPanel');
    if (at.saved && !drawer.open) drawer.showModal();
    if (!at.saved && drawer.open) drawer.close();

    const id = /^\d+$/.test(at.recipe || '') ? Number(at.recipe) : null;
    if (id && (shownId !== id || !modal.open)) showRecipe(id);
    if (!id && modal.open) modal.close();
    syncCook();
    if (!id) document.title = document.body.classList.contains('has-results') ? `${describeSearch()} | Saffron` : HOME_TITLE;
}

function syncCook() {
    const step = parseInt(readRoute().cook, 10);
    if (step && current && current.id === shownId && Cook.listSteps(current).length) Cook.show(current, step);
    else if (!step && $('cookMode').open) $('cookMode').close();
}

function setSearch(changes) {
    if (!navigate(changes)) search();   // same search again: retry it
}

window.addEventListener('popstate', route);

// A plain #main link would overwrite the address
document.querySelector('.skip-link').addEventListener('click', e => {
    e.preventDefault();
    $('main').focus();
    $('main').scrollIntoView();
});

// ============================================================
// API
// ============================================================
const ON_THIS_COMPUTER = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
const localKey = !ON_THIS_COMPUTER ? Promise.resolve('') : new Promise(done => {
    const tag = el('script');
    tag.src = 'config.js';
    tag.onload = tag.onerror = () => done(window.SAFFRON_API_KEY || '');
    document.head.append(tag);
});

function requestUrl(key, path, query) {
    if (key) return `${BASE}${path}?apiKey=${key}&${query}`;
    const id = path.match(/^\/recipes\/(\d+)\/information$/)?.[1];
    return id ? `/api/recipe?id=${id}` : `/api/search?${query}`;
}

const cache = new Map();   // repeat views cost none of the daily quota

async function api(path, params, signal) {
    const query = new URLSearchParams(params).toString();
    const cacheKey = `${path}?${query}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);

    const key = await localKey;
    if (!key && location.protocol === 'file:') throw new Error('No Spoonacular API key found. Copy config.example.js to config.js and add your key.');
    let res;
    try {
        res = await fetch(requestUrl(key, path, query), { signal });
    } catch (err) {
        if (err.name === 'AbortError') throw err;
        throw new Error('Could not reach the recipe service. Check your connection, then try again.');
    }
    if (res.status === 402 || res.status === 429) {
        throw new Error('The recipe service has reached its request limit. The daily allowance resets at midnight UTC.');
    }
    if (res.status === 401) throw new Error('The Spoonacular API key was rejected. Check that it is correct.');
    if (res.status === 404) throw new Error('This recipe is not in the recipe service. The link may be wrong or out of date.');
    if (!res.ok) throw new Error(`The recipe service returned an error (${res.status}). Try again in a moment.`);

    const data = await res.json();
    if (params.sort !== 'random') cache.set(cacheKey, data);
    return data;
}

// ============================================================
// SEARCH
// ============================================================
let searchCall = null;
const fullRecipes = new Map();   // id -> complete recipe, filled by searches

// Some records have no method, or ingredients without amounts. Those are not shown.
function isComplete(r) {
    const lines = (r.extendedIngredients || []).map(i => i.original || '');
    const measured = lines.filter(l => /[\d½¼¾⅓⅔⅛⅜⅝⅞]|to taste|pinch|dash|handful/i.test(l)).length;
    const method = getSteps(r).filter(s => !s.heading).map(s => s.text).join(' ');
    return lines.length >= 2 && measured >= lines.length / 2 && method.length >= 80;
}

async function search({ append = false } = {}) {
    searchCall?.abort();
    const call = searchCall = new AbortController();

    const active = state.query || state.cuisine || state.diet || state.maxTime;
    $('resetBtn').hidden = !active;
    if (!active) return showWelcome();

    const offset = append ? state.offset : 0;   // state.offset is where the next page starts
    if (append) {
        $('loadMoreBtn').disabled = true;
        $('loadMoreBtn').textContent = 'Loading…';
    } else {
        showLoading();
    }

    const params = {
        query: state.query, cuisine: state.cuisine, diet: state.diet, maxReadyTime: state.maxTime,
        sort: state.sort,
        sortDirection: state.sort === 'time' ? 'asc' : 'desc',
        number: PER_PAGE, offset, instructionsRequired: true,
        // Everything the recipe view needs, so opening a card costs no extra request
        addRecipeInformation: true, addRecipeInstructions: true, addRecipeNutrition: true, fillIngredients: true,
    };
    Object.keys(params).forEach(k => { if (params[k] === '') delete params[k]; });

    try {
        const known = new Set(append ? state.results.map(r => r.id) : []);
        const fresh = [];
        let next = offset, total = 0;
        // Incomplete recipes are left out; if that thins the page too much, fetch one more
        for (let page = 0; page < 2 && fresh.length < PER_PAGE / 2; page++) {
            const data = await api('/recipes/complexSearch', { ...params, offset: next }, call.signal);
            if (call.signal.aborted) return;
            total = data.totalResults || 0;
            next += PER_PAGE;
            for (const r of data.results || []) {
                if (known.has(r.id) || !isComplete(r)) continue;
                known.add(r.id);
                fullRecipes.set(r.id, r);
                fresh.push(r);
            }
            if (next >= total) break;
        }
        state.offset  = next;
        state.total   = total;
        state.results = append ? state.results.concat(fresh) : fresh;
        renderResults(fresh, append);
    } catch (err) {
        if (err.name === 'AbortError' || call.signal.aborted) return;
        if (append) {
            showToast(err.message);   // keep the recipes already on screen
            resetLoadMore();
        } else {
            $('recipeGrid').replaceChildren();
            $('resultsInfo').textContent = '';
            showMessage('Recipes did not load', err.message, 'Try again', () => search());
        }
    }
}

function describeSearch() {
    const kind = [
        state.diet && $('dietSelect').selectedOptions[0].text,
        state.cuisine,
    ].filter(Boolean).join(' ');
    if (state.query) return kind ? `${kind} recipes for “${state.query}”` : `Recipes for “${state.query}”`;
    return kind ? `${kind} recipes` : 'Quick recipes';
}

function renderResults(fresh, append) {
    const grid = $('recipeGrid');
    $('message').hidden = true;
    if (!append) grid.replaceChildren();
    grid.removeAttribute('aria-busy');

    if (!state.results.length && state.offset < state.total) {
        $('resultsInfo').textContent = '';
        $('loadMoreWrap').hidden = true;
        showMessage('No complete recipes on this page', 'The first matches had no measurements or method, so they were left out.', 'Look further', () => search({ append: true }));
        return;
    }
    if (!state.results.length) {
        $('resultsInfo').textContent = '';
        $('loadMoreWrap').hidden = true;
        showMessage('No recipes match', 'Try a simpler word, such as “chicken”, or remove a filter.', 'Clear everything', resetAll);
        return;
    }
    const allShown = state.offset >= state.total;
    $('resultsInfo').textContent = allShown ? `${state.results.length} found` : `About ${state.total.toLocaleString()} found`;
    const cards = fresh.map((r, i) => buildCard(r, i, !append && i === 0));
    grid.append(...cards);
    if (append) cards[0]?.querySelector('.card-open').focus({ preventScroll: true });

    $('loadMoreWrap').hidden = allShown;
    resetLoadMore();
}

function resetLoadMore() {
    $('loadMoreBtn').disabled = false;
    $('loadMoreBtn').textContent = 'Load more recipes';
}

function setPhoto(img, url, size) {
    img.onerror = () => { img.hidden = true; };
    img.hidden = !url;
    if (url) img.src = size ? url.replace(/-\d+x\d+\./, `-${size}.`) : url;
    else img.removeAttribute('src');
}

function buildCard(r, index, lead) {
    const card = el('article', lead ? 'card card-lead' : 'card');
    card.style.setProperty('--i', Math.min(index, 11));

    const photo = el('div', 'card-photo');
    const img = el('img');
    img.alt = '';
    img.loading = lead ? 'eager' : 'lazy';
    setPhoto(img, r.image, lead ? '636x393' : '480x360');
    photo.append(img);

    const title = el('h3', 'card-title');
    const open = el('button', 'card-open', r.title);
    open.type = 'button';
    open.addEventListener('click', () => navigate({ recipe: r.id, serves: '', cook: '' }));
    title.append(open);

    const facts = [
        r.readyInMinutes && `${r.readyInMinutes} min`,
        r.cuisines?.[0],
        r.vegan ? 'vegan' : r.vegetarian && 'vegetarian',
        r.glutenFree && 'gluten-free',
    ].filter(Boolean);

    card.append(photo, title, el('p', 'card-facts', facts.join(', ')), heartButton(r));
    return card;
}

function heartButton(r) {
    const btn = el('button', 'heart');
    btn.type = 'button';
    btn.dataset.id = r.id;
    btn.innerHTML = HEART;
    btn.setAttribute('aria-label', `Save ${r.title}`);
    btn.setAttribute('aria-pressed', isSaved(r.id));
    btn.addEventListener('click', () => toggleSave(r));
    return btn;
}

// Cards tilt in 3D under a mouse pointer
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const flatten = card => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); };
    let tilted = null;
    $('recipeGrid').addEventListener('pointermove', e => {
        const card = e.target.closest('.card');
        if (tilted && tilted !== card) flatten(tilted);
        tilted = card;
        if (!card || calm.matches) return;
        const box = card.getBoundingClientRect();
        card.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 14}deg`);
        card.style.setProperty('--rx', `${(0.5 - (e.clientY - box.top) / box.height) * 12}deg`);
    });
    $('recipeGrid').addEventListener('pointerleave', () => { if (tilted) flatten(tilted); tilted = null; });
}

// ============================================================
// PAGE STATES
// ============================================================
function showWelcome() {
    document.body.classList.remove('has-results');
    $('results').hidden = true;
}

function showLoading() {
    const first = !document.body.classList.contains('has-results');
    document.body.classList.add('has-results');
    $('results').hidden = false;
    $('message').hidden = true;
    $('loadMoreWrap').hidden = true;
    $('resultsTitle').textContent = describeSearch();
    $('resultsInfo').textContent = 'Searching…';
    const grid = $('recipeGrid');
    grid.setAttribute('aria-busy', 'true');
    grid.replaceChildren(...Array.from({ length: 7 }, (_, i) => {
        const s = el('div', i ? 'card skeleton' : 'card card-lead skeleton');
        s.append(el('div', 'card-photo'), el('div', 'bar'), el('div', 'bar bar-short'));
        return s;
    }));
    if (first || window.scrollY < $('main').offsetTop - 80) {
        $('main').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    }
}

function showMessage(title, text, action, onAction) {
    $('recipeGrid').removeAttribute('aria-busy');
    $('messageTitle').textContent = title;
    $('messageText').textContent = text;
    $('messageBtn').textContent = action;
    $('messageBtn').onclick = onAction;
    $('message').hidden = false;
}

function resetAll() {
    setSearch({ q: '', cuisine: '', diet: '', time: '', sort: '' });
}

// ============================================================
// SPICE TINS (cuisine picker)
// ============================================================
TINS.forEach(([value, name, spice, colour], i) => {
    const tin = el('button', colour ? 'tin' : 'tin tin-all');
    tin.type = 'button';
    tin.dataset.cuisine = value;
    tin.style.setProperty('--i', i);
    if (colour) tin.style.setProperty('--spice', colour);
    const pot = el('span', 'pot');
    const lid = el('span', 'lid');
    const [landmark, art] = LIDS[value];
    lid.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true">${art}</svg>`;
    tin.title = landmark;
    pot.append(el('span', 'spice'), lid);
    tin.append(pot, el('span', 'tin-name', name), el('span', 'tin-spice', spice));
    $('tins').append(tin);
});

function markTin() {
    $('tins').querySelectorAll('.tin').forEach(t =>
        t.setAttribute('aria-pressed', t.dataset.cuisine === state.cuisine));
}

$('tins').addEventListener('click', e => {
    const tin = e.target.closest('.tin');
    if (!tin) return;
    setSearch({ cuisine: state.cuisine === tin.dataset.cuisine ? '' : tin.dataset.cuisine });
});

// The illustrated lids swing shut once, when the shelf first scrolls into view
if (!calm.matches && 'IntersectionObserver' in window) {
    const shelf = $('shelf');
    shelf.classList.add('lids-open');
    new IntersectionObserver((entries, watcher) => {
        if (!entries.some(e => e.isIntersecting)) return;
        shelf.classList.replace('lids-open', 'lids-closing');
        watcher.disconnect();
    }, { threshold: 0.25 }).observe($('tins'));
}

// ============================================================
// SEARCH FORM AND FILTERS
// ============================================================
$('searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('searchInput').value.trim();
    if (!q && !state.cuisine && !state.diet && !state.maxTime) $('searchInput').focus();
    setSearch({ q });
});
document.querySelectorAll('.sug-btn').forEach(btn => btn.addEventListener('click', () => {
    setSearch({ q: btn.dataset.q });
}));
$('filters').addEventListener('submit', e => e.preventDefault());
[['dietSelect', 'diet'], ['timeSelect', 'time'], ['sortSelect', 'sort']].forEach(([id, field]) =>
    $(id).addEventListener('change', e => { setSearch({ [field]: e.target.value }); }));
$('resetBtn').addEventListener('click', resetAll);
$('loadMoreBtn').addEventListener('click', () => search({ append: true }));

// ============================================================
// RECIPE DIALOG
// ============================================================
const modal = $('recipeModal');
let current = null;      // full recipe on show
let shownId = null;
let servings = 1;
let recipeCall = null;

async function showRecipe(id) {
    recipeCall?.abort();
    const call = recipeCall = new AbortController();
    current = null;
    shownId = id;

    const stored = saved.find(s => s.id === id);
    const known = fullRecipes.get(id) || stored || state.results.find(r => r.id === id) || {};
    $('mTitle').textContent = known.title || 'Loading recipe…';
    $('mKind').textContent = '';
    setPhoto($('mImg'), known.image, '636x393');
    $('mStats').replaceChildren();
    $('mBody').hidden = $('mActions').hidden = true;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;

    if (known.extendedIngredients) return renderRecipe(known);   // already have all of it
    $('mKind').textContent = 'Loading the full recipe…';
    try {
        const r = await api(`/recipes/${id}/information`, { includeNutrition: true }, call.signal);
        if (call.signal.aborted) return;
        fullRecipes.set(id, r);
        // Recipes saved before full saving existed are completed the first time they are opened
        if (isSaved(id)) setSaved(saved.map(s => s.id === id ? slim(r) : s));
        renderRecipe(r);
    } catch (err) {
        if (err.name === 'AbortError') return;
        if (!known.title) $('mTitle').textContent = 'This recipe did not load';
        $('mKind').textContent = err.message;
    }
}

function renderFacts(list, facts) {
    list.replaceChildren(...facts.filter(([, v]) => v).map(([label, value]) => {
        const row = el('div');
        row.append(el('dt', '', label), el('dd', '', value));
        return row;
    }));
}

function renderRecipe(r) {
    current = r;
    servings = Math.min(99, Math.max(1, parseInt(readRoute().serves, 10) || r.servings || 1));
    document.title = `${r.title} | Saffron`;
    if ($('mImg').hidden && r.image) setPhoto($('mImg'), r.image, '636x393');

    $('mTitle').textContent = r.title;
    $('mKind').textContent = [
        r.cuisines?.[0], r.dishTypes?.[0],
        r.vegan ? 'vegan' : r.vegetarian && 'vegetarian',
        r.glutenFree && 'gluten-free', r.dairyFree && !r.vegan && 'dairy-free', r.cheap && 'budget-friendly',
    ].filter(Boolean).join(', ');
    renderFacts($('mStats'), [
        ['Ready in', r.readyInMinutes && `${r.readyInMinutes} min`],
        ['Score', r.spoonacularScore && `${Math.round(r.spoonacularScore)}/100`],
        ['Health', r.healthScore && `${Math.round(r.healthScore)}/100`],
    ]);

    $('mActions').hidden = false;
    $('mCookBtn').hidden = !Cook.listSteps(r).length;
    syncSaved();
    // The summary arrives as HTML; keep the text only
    const summary = new DOMParser().parseFromString(r.summary || '', 'text/html').body.textContent;
    $('mSummary').textContent = firstSentences(summary, 320);
    $('mSummary').hidden = !summary;

    $('mServings').hidden = !r.servings;
    $('mIngredients').replaceChildren(...(r.extendedIngredients || []).map(ing => {
        const li = el('li'), label = el('label'), box = el('input');
        box.type = 'checkbox';
        const line = el('span', 'ingr-line');
        line.dataset.original = (ing.original || ing.name || '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
        label.append(box, line);
        li.append(label);
        return li;
    }));
    renderAmounts();

    const steps = getSteps(r);
    $('mSteps').replaceChildren(...(steps.length ? steps : [{ text: 'The recipe service has no method for this one.', heading: true }])
        .map(s => el('li', s.heading ? 'step-heading' : '', s.text)));

    const nutrient = name => {
        const n = r.nutrition?.nutrients?.find(x => x.name === name);
        return n && `${Math.round(n.amount)} ${n.unit}`;
    };
    renderFacts($('mNutrFacts'), [
        ['Calories', nutrient('Calories')], ['Protein', nutrient('Protein')],
        ['Fat', nutrient('Fat')], ['Carbs', nutrient('Carbohydrates')],
    ]);
    $('mNutrition').hidden = !$('mNutrFacts').children.length;
    $('mBody').hidden = false;
    syncCook();   // a reload in the middle of cooking lands back on the same step
}

function firstSentences(text, limit) {
    if (text.length <= limit) return text;
    const cut = text.slice(0, limit), stop = cut.lastIndexOf('. ');
    return stop > 80 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

const WEB_JUNK = /\b(sign up (to|for)|subscribe(rs)?|newsletter|social media|convertkit|follow (me|us) on|pin (this|it) (for|to)|leave a comment|unsubscribe)\b/i;

// Returns [{ text, heading? }]. Headings name a part of the recipe, such as "For the frosting".
function getSteps(r) {
    const tidy = t => t.replace(/\s*Step \d+\s*$/i, '').replace(/([a-z)][.!?])(?=[A-Z])/g, '$1 ').trim();
    const steps = [];
    (r.analyzedInstructions || []).forEach(part => {
        const name = tidy(part.name || '');
        // Long "names" are really instructions the service has misfiled
        if (name) steps.push({ text: name, heading: name.length <= 50 });
        // Some authors number their own steps, and the service runs several together
        part.steps.forEach(s => s.step.split(/\bStep \d+\s*:/i).forEach(text => steps.push({ text: tidy(text) })));
    });
    // Authors' pages sometimes leave sign-up forms and social links in the method. Cut from the
    // sentence where that starts, then drop later steps that are more of it or just short scraps.
    let afterJunk = false;
    const found = steps.flatMap(s => {
        let { text } = s;
        if (WEB_JUNK.test(text)) {
            if (afterJunk) return [];
            afterJunk = true;
            const sentences = text.split(/(?<=[.!?])\s+/);
            text = sentences.slice(0, sentences.findIndex(x => WEB_JUNK.test(x))).join(' ');
        } else if (afterJunk && text.split(/\s+/).length <= 3) return [];
        return /[a-z]{2}/i.test(text) ? [{ ...s, text }] : [];
    });
    if (found.some(s => !s.heading)) return found;
    const html = (r.instructions || '').replace(/<\/(li|p)>|<br\s*\/?>/gi, '\n');
    return new DOMParser().parseFromString(html, 'text/html').body.textContent
        .split(/\n/).map(s => ({ text: tidy(s.replace(/^\s*\d+[.)]\s*/, '')) })).filter(s => /[a-z]{2}/i.test(s.text));
}

// ── Ingredient amounts ──
// The author's own line is kept word for word; only its quantities change with the servings.
const FRACTIONS = { '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8 };
const NUM = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d*\\s?[½¼¾⅓⅔⅛⅜⅝⅞]|\\d+(?:\\.\\d+)?)';
const UNIT = '(?:cups?|tablespoons?|tbsps?|teaspoons?|tsps?|T|t|ounces?|oz|pounds?|lbs?|grams?|gr?|kgs?|kilograms?|ml|milliliters?|cl|dl|liters?|litres?|l|quarts?|qt|pints?|pt|sticks?|cloves?|cans?|packages?|pkgs?|slices?|pieces?|pinch(?:es)?|dash(?:es)?|bunch(?:es)?|sprigs?|stalks?|handfuls?|drops?)\\b\\.?';
const LEAD = new RegExp(`^(\\(?(?:up to |about |approximately |approx\\.? |juice of |zest of )?)(${NUM})(?:(\\s*(?:-|–|to|or)\\s*)(${NUM}))?(\\s*${UNIT})?`, 'i');
// Further quantities of the same ingredient: "1 cup + 2 tbsp", "1 liter (4 cups)", "1 cup / 240 ml"
const ALSO = new RegExp(`(\\+\\s*|\\bplus\\s+|\\band\\s+|${UNIT}\\s*[(/]\\s*)(${NUM})(?=\\s*${UNIT})`, 'gi');

function toNumber(text) {
    return text.trim().replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/, c => ` ${FRACTIONS[c] ?? { '⅜': .375, '⅝': .625, '⅞': .875 }[c]}`).trim().split(/\s+/)
        .reduce((sum, part) => { const [a, b] = part.split('/'); return sum + (b ? a / b : Number(a)); }, 0);
}

function toText(n) {
    if (n >= 20) return String(Math.round(n));
    if (n < 0.1) return String(+n.toFixed(2));
    // Nearest measuring-spoon fraction: nobody can weigh out 0.56 tsp
    const whole = Math.floor(n), rest = n - whole;
    const [glyph, value] = [['', 0], ['', 1], ...Object.entries(FRACTIONS)]
        .reduce((a, b) => Math.abs(b[1] - rest) < Math.abs(a[1] - rest) ? b : a);
    return glyph ? `${whole || ''}${glyph}` : String(whole + value);
}

// Splits a line into [quantity, rest], scaled
function scaleLine(line, factor) {
    const scale = text => toText(toNumber(text) * factor);
    const lead = line.match(LEAD);
    if (!lead) return [/\d|to taste|optional|pinch|dash|handful|tablespoon|teaspoon/i.test(line) ? '' : 'as needed', line];
    const [all, before, from, join, to, unit = ''] = lead;
    if (factor === 1) return [all, line.slice(all.length)];
    const quantity = `${before}${scale(from)}${join ? join + scale(to) : ''}${unit}`;
    // Rescan from the unit so "1 liter (4 cups)" is recognised
    const tail = (unit + line.slice(all.length)).replace(ALSO, (m, glue, n) => glue + scale(n));
    return [quantity, tail.slice(unit.length)];
}

function renderAmounts() {
    const factor = servings / (current.servings || 1);
    $('mServingsOut').textContent = `${servings} ${servings === 1 ? 'serving' : 'servings'}`;
    $('mServings').querySelector('[data-step="-1"]').disabled = servings <= 1;
    $('mIngredients').querySelectorAll('.ingr-line').forEach(line => {
        const [quantity, rest] = scaleLine(line.dataset.original, factor);
        const bare = quantity === 'as needed';
        line.replaceChildren(...(bare ? [rest, el('span', 'ingr-note', ', as needed')] : [el('strong', '', quantity), rest]));
    });
}

$('mServings').addEventListener('click', e => {
    const step = e.target.closest('[data-step]')?.dataset.step;
    if (!step || !current) return;
    servings = Math.min(99, Math.max(1, servings + Number(step)));
    renderAmounts();
    navigate({ serves: servings === current.servings ? '' : servings }, { replace: true });
});
$('mSaveBtn').addEventListener('click', () => current && toggleSave(current));
$('mCookBtn').addEventListener('click', () => navigate({ cook: 1 }));
$('mShareBtn').addEventListener('click', shareRecipe);

async function shareRecipe() {
    if (!current) return;
    const link = new URL(location.href);
    link.hash = new URLSearchParams({ recipe: current.id, ...(servings !== current.servings && { serves: servings }) });
    // Phones get their own share sheet; elsewhere copy the link
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        try { return await navigator.share({ title: current.title, url: link.href }); }
        catch (err) { if (err.name === 'AbortError') return; }
    }
    try {
        await navigator.clipboard.writeText(link.href);
        showToast('Link copied');
    } catch {
        showToast('The link could not be copied. Copy it from the address bar instead.');
    }
}

// The browser can close a dialog itself (Esc), so the address follows the dialog
modal.addEventListener('close', () => {
    recipeCall?.abort();
    current = shownId = null;
    leave('recipe', 'serves', 'cook');
});
$('savedPanel').addEventListener('close', () => leave('saved'));
$('cookMode').addEventListener('close', () => leave('cook'));

document.querySelectorAll('dialog').forEach(d => {
    d.querySelector('[data-close]').addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });   // backdrop
});

// ============================================================
// SAVED RECIPES
// ============================================================
function loadSaved() {
    try {
        const list = JSON.parse(localStorage.getItem('saffron_saved') || '[]');
        return Array.isArray(list) ? list : [];
    } catch { return []; }
}

function isSaved(id) { return saved.some(s => s.id === id); }

// Keep what the recipe view shows and drop the rest, so hundreds fit in browser storage
function slim(r) {
    const { id, title, image, readyInMinutes, servings, cuisines, dishTypes, vegetarian, vegan, glutenFree,
        dairyFree, cheap, spoonacularScore, healthScore, summary, instructions } = r;
    const short = { id, title, image, readyInMinutes, servings, cuisines, dishTypes, vegetarian, vegan, glutenFree,
        dairyFree, cheap, spoonacularScore, healthScore, summary };
    if (!r.extendedIngredients) return short;   // only a preview so far
    return {
        ...short, instructions,
        extendedIngredients: r.extendedIngredients.map(({ original, name }) => ({ original, name })),
        analyzedInstructions: (r.analyzedInstructions || []).map(({ name, steps }) =>
            ({ name, steps: steps.map(({ step }) => ({ step })) })),
        nutrition: { nutrients: (r.nutrition?.nutrients || [])
            .filter(n => ['Calories', 'Protein', 'Fat', 'Carbohydrates'].includes(n.name))
            .map(({ name, amount, unit }) => ({ name, amount, unit })) },
    };
}

// Returns false, leaving the list as it was, if the browser refuses to store it
function setSaved(list) {
    try { localStorage.setItem('saffron_saved', JSON.stringify(list)); }
    catch {
        showToast('The browser has no room to save this. Remove a saved recipe and try again.');
        return false;
    }
    saved = list;
    syncSaved();
    return true;
}

function toggleSave(recipe) {
    const before = saved, { id } = recipe;
    if (isSaved(id)) {
        if (setSaved(saved.filter(s => s.id !== id))) showToast('Removed from saved', () => setSaved(before));
    } else if (setSaved([slim(fullRecipes.get(id) || recipe), ...saved])) {
        showToast('Recipe saved');
    }
}

// Every heart, the badge, the dialog button and the drawer follow one list
function syncSaved() {
    $('savedBadge').textContent = saved.length;
    document.querySelectorAll('.heart').forEach(h => h.setAttribute('aria-pressed', isSaved(Number(h.dataset.id))));
    if (current) $('mSaveBtn').textContent = isSaved(current.id) ? 'Remove from saved' : 'Save recipe';

    $('savedEmpty').hidden = saved.length > 0;
    $('clearSavedBtn').hidden = saved.length === 0;
    $('savedList').replaceChildren(...saved.map(r => {
        const li = el('li'), open = el('button', 'saved-open'), img = el('img'), text = el('span');
        open.type = 'button';
        img.alt = '';
        setPhoto(img, r.image, '240x150');
        text.append(el('strong', '', r.title),
            el('small', '', [r.readyInMinutes && `${r.readyInMinutes} min`, r.cuisines?.[0]].filter(Boolean).join(', ')));
        open.append(img, text);
        open.addEventListener('click', () => navigate({ recipe: r.id, serves: '', cook: '' }));
        const remove = el('button', 'icon-btn', '✕');
        remove.type = 'button';
        remove.setAttribute('aria-label', `Remove ${r.title}`);
        remove.addEventListener('click', () => { toggleSave(r); $('savedPanel').querySelector('[data-close]').focus(); });
        li.append(open, remove);
        return li;
    }));
}

$('savedToggle').addEventListener('click', () => navigate({ saved: 1 }));
$('clearSavedBtn').addEventListener('click', () => {
    const before = saved;
    if (setSaved([])) showToast('Saved recipes cleared', () => setSaved(before));
});

// ============================================================
// TOAST
// ============================================================
let toastTimer = null;

function showToast(text, undo) {
    const toast = $('toast');
    clearTimeout(toastTimer);
    $('toastText').textContent = text;
    $('toastUndo').hidden = !undo;
    $('toastUndo').onclick = () => { undo?.(); hideToast(); };
    // Inside an open dialog, so Undo stays clickable while the page behind is inert
    const host = [$('cookMode'), modal, $('savedPanel')].find(d => d.open) || document.body;
    hideToast();
    if (toast.parentElement !== host) host.append(toast);
    toast.showPopover?.();
    toastTimer = setTimeout(hideToast, undo ? 6000 : 2600);
}

function hideToast() {
    if ($('toast').matches(':popover-open')) $('toast').hidePopover();
}

// ============================================================
// PALETTES
// ============================================================
function markPalette() {
    const root = document.documentElement;
    document.querySelector(`#palettes input[value="${root.dataset.palette}"]`).checked = true;
    document.querySelector('meta[name="theme-color"]').content =
        getComputedStyle(root).getPropertyValue('--field').trim();
}
$('palettes').addEventListener('change', e => {
    document.documentElement.dataset.palette = e.target.value;
    try { localStorage.setItem('saffron_palette', e.target.value); } catch { /* storage blocked */ }
    markPalette();
    document.dispatchEvent(new Event('palettechange'));
});

markPalette();
markTin();
syncSaved();
