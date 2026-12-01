import { categories, categoriesById, tools, cloudMap, namingNotes, updatedOn } from './catalog.js';

const byId = Object.fromEntries(tools.map(tool => [tool.id, tool]));
const glyphs = {
  agent: '⌘', database: '▤', layers: '◫', check: '✓', activity: '≋',
  model: '✳', link: '↔', shield: '◇', policy: '▧', cloud: '☁',
};
const viewNames = { catalog: 'Catalog', cloud: 'Cloud map', naming: 'Naming updates' };
const $ = id => document.getElementById(id);
const query = $('query');
const categoryFilter = $('category-filter');
const ecosystemFilter = $('ecosystem-filter');
const detailDialog = $('detail-dialog');
const comparisonDialog = $('comparison-dialog');
const maxPicks = 3;
let view = 'catalog';
let picks = restorePicks();

function restorePicks() {
  try {
    const saved = JSON.parse(localStorage.getItem('architect-explorer-shortlist') || '[]');
    return Array.isArray(saved) ? [...new Set(saved.filter(id => typeof id === 'string' && Object.hasOwn(byId, id)))].slice(0, maxPicks) : [];
  } catch {
    return [];
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function icon(category, className = 'tool-icon') {
  return `<span aria-hidden="true" class="${className} ${category.color}">${glyphs[category.glyph]}</span>`;
}

function option(value, text) {
  return `<option value="${escapeHTML(value)}">${escapeHTML(text)}</option>`;
}

function compareButton(tool, prominent = false) {
  const selected = picks.includes(tool.id);
  return `<button type="button" data-pick="${tool.id}" class="${prominent ? 'primary-button' : 'compare-button'}" aria-pressed="${selected}" aria-label="Compare ${escapeHTML(tool.name)}"><span aria-hidden="true">${selected ? '✓' : '+'}</span> <span data-pick-label>${selected ? 'Added' : 'Compare'}</span></button>`;
}

function card(tool) {
  const category = categoriesById[tool.category];
  return `<article class="card">
    <div class="card-top">${icon(category)}<span class="ecosystem">${escapeHTML(tool.ecosystem)}</span></div>
    <p class="card-category">${escapeHTML(category.name)}</p>
    <h3><button type="button" class="tool-link" data-details="${tool.id}">${escapeHTML(tool.name)}</button></h3>
    <p class="card-summary">${escapeHTML(tool.summary)}</p>
    <div class="card-actions"><button type="button" class="detail-button" data-details="${tool.id}" aria-label="Details for ${escapeHTML(tool.name)}">Details</button>${compareButton(tool)}</div>
  </article>`;
}

function renderCatalog() {
  const category = categoryFilter.value;
  const ecosystem = ecosystemFilter.value;
  const words = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = tools.filter(tool => {
    if (category && tool.category !== category) return false;
    if (ecosystem && tool.ecosystem !== ecosystem) return false;
    const searchable = [tool.name, tool.ecosystem, tool.role, tool.summary, tool.fit, tool.strength, tool.tradeoff, tool.aliases, categoriesById[tool.category].name].join(' ').toLowerCase();
    return words.every(word => searchable.includes(word));
  });
  const resultContext = [category && categoriesById[category].name, ecosystem, words.length && `“${query.value.trim()}”`].filter(Boolean).join(' · ');
  $('results-heading').textContent = category ? categoriesById[category].name : 'Technology catalog';
  $('results-count').textContent = `${matches.length} ${matches.length === 1 ? 'technology' : 'technologies'}`;
  $('cards').innerHTML = matches.length ? matches.map(card).join('') :
    `<div class="empty-state"><h3>No matching tools</h3><p>${escapeHTML(resultContext)}</p><button class="primary-button" id="reset-filters" type="button">Clear filters</button></div>`;
  syncNavigation();
}

function syncNavigation() {
  document.querySelectorAll('[data-view], [data-category]').forEach(button => {
    const active = button.dataset.view
      ? view === button.dataset.view && (view !== 'catalog' || !categoryFilter.value)
      : view === 'catalog' && categoryFilter.value === button.dataset.category;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}

function setView(next) {
  if (next === 'catalog' && view === 'catalog') $('main').scrollIntoView();
  else window.scrollTo(0, 0);
  view = next;
  Object.keys(viewNames).forEach(key => { $(`${key}-view`).hidden = key !== view; });
  $('current-view').textContent = viewNames[view];
  const menu = $('menu-trigger');
  if (menu.getAttribute('aria-expanded') === 'true') menu.focus({ preventScroll: true });
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Open navigation');
  syncNavigation();
}

function readView() {
  const route = location.hash.slice(1);
  if (Object.hasOwn(viewNames, route)) setView(route);
  if (!route) setView('catalog');
}

function changeView(next) {
  if (location.hash === `#${next}`) setView(next);
  else location.hash = next;
}

function renderDetails(tool) {
  const category = categoriesById[tool.category];
  $('details').innerHTML = `<div class="detail-meta">${icon(category)}<span>${escapeHTML(category.name)} · ${escapeHTML(tool.ecosystem)}</span></div>
    <h2 id="detail-title">${escapeHTML(tool.name)}</h2>
    <p class="detail-summary">${escapeHTML(tool.summary)}</p>
    <dl class="facts">
      <div><dt>Role</dt><dd>${escapeHTML(tool.role)}</dd></div>
      <div><dt>Best fit</dt><dd>${escapeHTML(tool.fit)}</dd></div>
      <div><dt>Strength</dt><dd>${escapeHTML(tool.strength)}</dd></div>
      <div><dt>Trade-off</dt><dd>${escapeHTML(tool.tradeoff)}</dd></div>
      ${tool.aliases ? `<div><dt>Related or former names</dt><dd>${escapeHTML(tool.aliases)}</dd></div>` : ''}
    </dl>
    <div class="dialog-actions">${compareButton(tool, true)}<a class="docs-link" href="${escapeHTML(tool.docs)}" target="_blank" rel="noopener noreferrer">Official documentation</a></div>
    <p id="detail-status" class="detail-status" role="status"></p>`;
}

function showDetails(id) {
  renderDetails(byId[id]);
  detailDialog.showModal();
}

function renderComparison() {
  const selected = picks.map(id => byId[id]);
  if (selected.length < 2) {
    $('comparison').innerHTML = `<p class="comparison-intro">Select two or three tools in the catalog to compare their fit, strengths and trade-offs.</p>
      ${selected.length ? `<p class="selected-note">Selected: ${escapeHTML(selected[0].name)}</p>` : ''}
      <button type="button" class="primary-button" data-close="comparison-dialog">Back to catalog</button>`;
    return;
  }
  const fields = [['Role','role'], ['Ecosystem','ecosystem'], ['Best fit','fit'], ['Strength','strength'], ['Trade-off','tradeoff']];
  $('comparison').innerHTML = `<p class="comparison-intro">Use the role and best-fit rows to see where each tool fits in your architecture.</p>
    <p class="comparison-scroll-hint">Scroll the table to see every column.</p>
    <div class="table-wrap comparison-wrap" role="region" aria-label="Side-by-side technology comparison" tabindex="0">
      <table class="comparison-table">
        <thead><tr><th scope="col">Criteria</th>${selected.map(tool => `<th scope="col">${escapeHTML(tool.name)}</th>`).join('')}</tr></thead>
        <tbody>${fields.map(([label, key]) => `<tr><th scope="row">${label}</th>${selected.map(tool => `<td>${escapeHTML(tool[key])}</td>`).join('')}</tr>`).join('')}
        <tr><th scope="row">Sources</th>${selected.map(tool => `<td><a href="${escapeHTML(tool.docs)}" target="_blank" rel="noopener noreferrer">Official docs<span class="sr-only"> for ${escapeHTML(tool.name)}</span></a></td>`).join('')}</tr></tbody>
      </table>
    </div>`;
}

function openComparison() {
  renderComparison();
  comparisonDialog.showModal();
}

function announce(message, visible = false) {
  $('announcement').textContent = message;
  $('shortlist-status').textContent = visible && !detailDialog.open ? message : '';
  if (detailDialog.open) $('detail-status').textContent = visible ? message : '';
}

function syncShortlist() {
  try {
    localStorage.setItem('architect-explorer-shortlist', JSON.stringify(picks));
  } catch {
    // Comparison remains available for the current page when browser storage is blocked.
  }

  $('header-count').textContent = picks.length;
  $('shortlist').hidden = !picks.length;
  document.body.classList.toggle('has-shortlist', picks.length > 0);
  $('shortlist-picks').innerHTML = picks.map(id => `<button type="button" class="pick-chip" data-remove="${id}" aria-label="Remove ${escapeHTML(byId[id].name)} from comparison" title="${escapeHTML(byId[id].name)}"><span>${escapeHTML(byId[id].name)}</span><b aria-hidden="true">×</b></button>`).join('');
  $('view-comparison').disabled = picks.length < 2;
  document.querySelectorAll('[data-pick]').forEach(button => {
    const selected = picks.includes(button.dataset.pick);
    button.setAttribute('aria-pressed', selected);
    button.querySelector('span').textContent = selected ? '✓' : '+';
    button.querySelector('[data-pick-label]').textContent = selected ? 'Added' : 'Compare';
  });
}

function togglePick(id) {
  const tool = byId[id];
  if (picks.includes(id)) {
    picks = picks.filter(pick => pick !== id);
    announce(`${tool.name} removed from comparison.`);
  } else if (picks.length === maxPicks) {
    announce('Choose up to three tools. Remove one to add another.', true);
    return;
  } else {
    picks = [...picks, id];
    announce(`${tool.name} added to comparison.`);
  }
  syncShortlist();
}

function setup() {
  const edition = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(updatedOn));
  $('hero-edition').textContent = edition;
  $('sidebar-edition').textContent = edition + ' edition';
  $('naming-edition').textContent = edition;
  $('tool-count').textContent = tools.length;
  $('category-count').textContent = categories.length;
  $('category-navigation').innerHTML = categories.map(category => `<button class="nav-button" type="button" data-category="${category.id}"><span class="nav-icon" aria-hidden="true">${glyphs[category.glyph]}</span>${escapeHTML(category.name)}<span class="nav-count">${tools.filter(tool => tool.category === category.id).length}</span></button>`).join('');
  categoryFilter.insertAdjacentHTML('beforeend', categories.map(category => option(category.id, category.name)).join(''));
  const ecosystems = [...new Set(tools.map(tool => tool.ecosystem))].sort();
  ecosystemFilter.insertAdjacentHTML('beforeend', ecosystems.map(name => option(name, name)).join(''));
  document.querySelector('#cloud-table tbody').innerHTML = cloudMap.map(([label, ...cells]) =>
    `<tr><th scope="row">${escapeHTML(label)}</th>${cells.map(cell => `<td>${Object.hasOwn(byId, cell) ? `<button class="detail-button" data-details="${cell}" type="button">${escapeHTML(byId[cell].name)}</button>` : escapeHTML(cell)}</td>`).join('')}</tr>`).join('');
  document.querySelector('#naming-table tbody').innerHTML = namingNotes.map(([oldName, current, docs]) =>
    `<tr><th scope="row">${escapeHTML(oldName)}</th><td>${escapeHTML(current)}</td><td><a href="${escapeHTML(docs)}" target="_blank" rel="noopener noreferrer">Official source<span class="sr-only"> for ${escapeHTML(current)}</span></a></td></tr>`).join('');
  renderCatalog();
  syncShortlist();
  readView();
}

$('filters').addEventListener('submit', event => event.preventDefault());
query.addEventListener('input', renderCatalog);
categoryFilter.addEventListener('change', renderCatalog);
ecosystemFilter.addEventListener('change', renderCatalog);
$('open-comparison').addEventListener('click', openComparison);
$('view-comparison').addEventListener('click', openComparison);
$('clear-comparison').addEventListener('click', () => {
  picks = [];
  syncShortlist();
  announce('Comparison shortlist cleared.');
  $('open-comparison').focus();
});
$('menu-trigger').addEventListener('click', event => {
  const button = event.currentTarget;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!expanded));
  button.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
});
window.addEventListener('hashchange', readView);
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { category, view: page, pick, remove, details, close } = button.dataset;
  if (details) showDetails(details);
  if (pick) togglePick(pick);
  if (remove) {
    const index = picks.indexOf(remove);
    togglePick(remove);
    const next = picks[Math.min(index, picks.length - 1)];
    if (next) document.querySelector(`[data-remove="${next}"]`).focus();
    else $('open-comparison').focus();
  }
  if (close) {
    $(close).close();
    if (button.textContent === 'Back to catalog') changeView('catalog');
  }
  if (category) {
    categoryFilter.value = category;
    renderCatalog();
    changeView('catalog');
  }
  if (page) {
    if (page === 'catalog') {
      categoryFilter.value = '';
      renderCatalog();
    }
    changeView(page);
  }
  if (button.id === 'reset-filters') {
    $('filters').reset();
    renderCatalog();
    query.focus();
  }
});
setup();
