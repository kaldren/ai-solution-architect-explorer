import { categories, categoriesById, tools, cloudMap, namingNotes, updatedOn, sectionGlyphs as glyphs } from './catalog.js';
import { architectures, variants } from './architectures.js';

const byId = Object.fromEntries(tools.map(tool => [tool.id, tool]));
const architecturesById = Object.fromEntries(architectures.map(architecture => [architecture.id, architecture]));
const viewNames = { catalog: 'Catalog', architectures: 'Architectures', cloud: 'Cloud map', naming: 'Naming updates' };
const $ = id => document.getElementById(id);
const query = $('query');
const categoryFilter = $('category-filter');
const ecosystemFilter = $('ecosystem-filter');
const detailDialog = $('detail-dialog');
const comparisonDialog = $('comparison-dialog');
const maxPicks = 3;
let view = 'catalog';
let picks = restorePicks();
let keepPosition = '';
const diagrams = new Map();
const legend = [
  ['agent', 'Agent'], ['model', 'Model'], ['tool', 'Tool or API'], ['store', 'Store or index'],
  ['check', 'Gate or policy'], ['human', 'Person'], ['io', 'Entry point or content'], ['zone', 'Boundary'],
  ['main', 'Main path'], ['edge', 'Other flow'], ['optional', 'Optional or on demand'],
];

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

// A provider switch passes stay, so the reader keeps their place on the page.
function setView(next, stay = false) {
  if (!stay && next === 'catalog' && view === 'catalog') $('main').scrollIntoView();
  else if (!stay) window.scrollTo(0, 0);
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
  const [route, ...path] = location.hash.slice(1).split('/');
  if (route === 'architectures') renderArchitecture(...path);
  if (Object.hasOwn(viewNames, route)) setView(route, Boolean(keepPosition));
  if (!route) setView('catalog');
  if (keepPosition && route === 'architectures') {
    document.querySelector(`.${keepPosition} [aria-current="page"]`)?.focus({ preventScroll: true });
    announce(`Showing ${$('variant-title').textContent}.`);
  }
  keepPosition = '';
}

function architectureHref(architecture, variantId) {
  return `#architectures/${architecture.id}/${variantId}`;
}

function catalogButton(id, label, accessibleName = label) {
  return `<button type="button" class="detail-button" data-details="${id}" aria-label="${escapeHTML(accessibleName)}">${escapeHTML(label)}</button>`;
}

function inCatalog(id) {
  return typeof id === 'string' && Object.hasOwn(byId, id);
}

function listItems(items) {
  return items.map(item => `<li>${escapeHTML(item)}</li>`).join('');
}

function serviceTable(architecture, variantId) {
  const componentNames = Object.fromEntries(architecture.components.map(component => [component.id, component.name]));
  const [label, rows] = variantId === 'generic'
    ? ['Catalog examples', architecture.components.map(component => {
        const examples = (component.examples ?? []).filter(inCatalog).map(id => catalogButton(id, byId[id].name, `Details for ${byId[id].name}`));
        return `<tr><th scope="row">${escapeHTML(component.name)}</th><td>${escapeHTML(component.role)}</td><td>${examples.join('') || '<span class="muted">Any</span>'}</td></tr>`;
      })]
    : ['Component', architecture.variants[variantId].services.map(service => `<tr>
        <th scope="row"><a href="${escapeHTML(service.docs)}" target="_blank" rel="noopener noreferrer">${escapeHTML(service.name)}</a></th>
        <td>${escapeHTML(service.role)}</td>
        <td>${escapeHTML(componentNames[service.component])}${inCatalog(service.tool) ? catalogButton(service.tool, 'Catalog entry', `Catalog entry for ${service.name}`) : ''}</td></tr>`)];
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${variantId === 'generic' ? 'Components' : 'Services'} in this architecture">
    <table class="service-table"><thead><tr><th scope="col">${variantId === 'generic' ? 'Component' : 'Service'}</th><th scope="col">Role in this design</th><th scope="col">${label}</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>`;
}

function componentMap(architecture, current) {
  const providers = variants.filter(variant => variant.id !== 'generic');
  const cell = (variantId, componentId) => architecture.variants[variantId].services
    .filter(service => service.component === componentId)
    .map(service => inCatalog(service.tool) ? catalogButton(service.tool, service.name, `Details for ${service.name}`) : `<span>${escapeHTML(service.name)}</span>`)
    .join('');
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="Component map across providers">
    <table class="component-map"><thead><tr><th scope="col">Component</th>${providers.map(provider => `<th scope="col"${provider.id === current ? ' class="current"' : ''}>${escapeHTML(provider.name)}</th>`).join('')}</tr></thead>
    <tbody>${architecture.components.map(component => `<tr><th scope="row">${escapeHTML(component.name)}</th>${providers.map(provider => `<td${provider.id === current ? ' class="current"' : ''}>${cell(provider.id, component.id)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function renderArchitecture(architectureId, variantId) {
  const architecture = architecturesById[architectureId] ?? architectures[0];
  const current = Object.hasOwn(architecture.variants, variantId) ? variantId : 'generic';
  const variant = architecture.variants[current];
  const provider = variants.find(item => item.id === current);
  const picker = architectures.length > 1 ? `<nav class="architecture-picker" aria-label="Architectures">${architectures.map(item =>
    `<a href="${architectureHref(item, current)}"${item === architecture ? ' aria-current="page"' : ''}>${escapeHTML(item.name)}</a>`).join('')}</nav>` : '';
  $('architecture').innerHTML = `${picker}
    <article class="architecture" aria-labelledby="architecture-name">
      <h2 id="architecture-name">${escapeHTML(architecture.name)}</h2>
      <p class="architecture-summary">${escapeHTML(architecture.summary)}</p>
      <nav class="variant-switcher" aria-label="Provider">${variants.map(item =>
        `<a href="${architectureHref(architecture, item.id)}"${item.id === current ? ' aria-current="page"' : ''}>${escapeHTML(item.name)}</a>`).join('')}</nav>
      <h3 class="variant-title" id="variant-title">${escapeHTML(variant.title)}</h3>
      <p class="variant-summary">${escapeHTML(variant.summary)}</p>
      <figure class="architecture-figure">
        <div class="diagram-canvas" id="diagram-canvas" tabindex="0" role="region" aria-label="Diagram: ${escapeHTML(variant.title)}"><p class="diagram-status">Loading diagram…</p></div>
        <figcaption><span class="figure-label">Fig.</span> ${escapeHTML(variant.figure)}</figcaption>
        <ul class="diagram-legend" aria-label="How to read the diagram">${legend.map(([kind, label]) =>
          `<li><span aria-hidden="true" class="swatch swatch--${kind}"></span>${label}</li>`).join('')}</ul>
      </figure>
      <section class="architecture-section" aria-labelledby="scenario-title"><h3 id="scenario-title">Scenario</h3><p>${escapeHTML(architecture.scenario)}</p></section>
      <section class="architecture-section" aria-labelledby="steps-title"><h3 id="steps-title">How it works</h3><ol class="steps">${listItems(variant.steps)}</ol></section>
      <section class="architecture-section" aria-labelledby="services-title"><h3 id="services-title">${current === 'generic' ? 'Components' : `${escapeHTML(provider.name)} services`}</h3>${serviceTable(architecture, current)}</section>
      <div class="practice-grid">
        <section aria-labelledby="security-title"><h3 id="security-title">Security and identity</h3><ul>${listItems(variant.security)}</ul></section>
        <section aria-labelledby="reliability-title"><h3 id="reliability-title">Reliability and operations</h3><ul>${listItems(variant.reliability)}</ul></section>
        <section aria-labelledby="cost-title"><h3 id="cost-title">Cost</h3><ul>${listItems(variant.cost)}</ul></section>
      </div>
      <aside class="caution" aria-labelledby="caution-title"><h3 id="caution-title">Watch out</h3><p>${escapeHTML(variant.caution)}</p></aside>
      <section class="architecture-section" aria-labelledby="learn-title"><h3 id="learn-title">Learn more</h3><ul class="learn-more">${variant.learnMore.map(link =>
        `<li><a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(link.label)}</a><span>${escapeHTML(link.note)}</span></li>`).join('')}</ul></section>
      <section class="architecture-section" aria-labelledby="map-title"><h3 id="map-title">Component map</h3><p class="section-note">How each generic component maps to a service on every provider.</p>${componentMap(architecture, current)}</section>
    </article>`;
  showDiagram(variant.diagram);
}

// Diagrams are standalone SVG files, inlined so styles.css can color their classes.
function loadDiagram(path) {
  if (!diagrams.has(path)) {
    diagrams.set(path, fetch(new URL(path, import.meta.url))
      .then(response => {
        if (!response.ok) throw new Error(`Diagram request failed with status ${response.status}`);
        return response.text();
      })
      .then(svg => {
        const box = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
        return box ? svg.trim().replace(/^<svg\b/, `<svg width="${box[1]}" height="${box[2]}"`) : svg;
      })
      .catch(error => {
        diagrams.delete(path);
        throw error;
      }));
  }
  return diagrams.get(path);
}

function showDiagram(path) {
  const canvas = $('diagram-canvas');
  const shown = () => canvas.isConnected;
  loadDiagram(path).then(
    svg => { if (shown()) canvas.innerHTML = svg; },
    () => { if (shown()) canvas.innerHTML = '<p class="diagram-status">The diagram could not load. The caption and steps describe the same flow.</p>'; },
  );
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
  const link = event.target.closest('.variant-switcher a, .architecture-picker a');
  if (link && link.hash !== location.hash) keepPosition = link.parentElement.className;
});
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

// December only: snow, fairy lights and a Santa hat. It follows the viewer's local date, so it switches
// itself off on January 1. Delete this function, its call and the festive block in styles.css to retire it.
function decorateForDecember() {
  if (new Date().getMonth() !== 11) return;
  document.documentElement.classList.add('festive');
  const random = (min, max) => min + Math.random() * (max - min);
  const snow = count => {
    const layer = document.createElement('div');
    layer.className = 'snow';
    layer.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < count; index++) {
      const flake = document.createElement('i');
      const duration = random(9, 19);
      flake.style.cssText = `--x:${random(0, 100).toFixed(1)}%;--y:${random(0, 96).toFixed(1)}%;--size:${random(.16, .5).toFixed(2)}rem;`
        + `--duration:${duration.toFixed(1)}s;--delay:${(-random(0, duration)).toFixed(1)}s;--drift:${random(.3, 1.4).toFixed(2)}rem;--alpha:${random(.45, .95).toFixed(2)}`;
      layer.append(flake);
    }
    return layer;
  };
  const lights = document.createElement('div');
  lights.className = 'fairy-lights';
  lights.setAttribute('aria-hidden', 'true');
  lights.innerHTML = '<i></i>'.repeat(18);
  document.querySelector('.hero').prepend(snow(38), lights);
  document.querySelector('.sidebar').prepend(snow(16));
  document.querySelector('.brand-mark').insertAdjacentHTML('beforeend', '<svg class="santa-hat" viewBox="0 0 32 26" aria-hidden="true">'
    + '<path d="M5 19C6.5 10 12 4.5 19.5 3.5c4.6-.6 7.8 1.6 8.6 6.4-2.4-1.6-5-1.9-7 .2 2.2 2.6 3.6 5.6 3.9 9.4Z" fill="#d8453b"/>'
    + '<path d="M12.5 7.4c2.2-1.7 4.6-2.7 7-3.2" stroke="#f3897d" stroke-width="1.2" stroke-linecap="round" fill="none"/>'
    + '<rect x="2.5" y="17.5" width="24" height="6" rx="3" fill="#f5f1ea"/><circle cx="28.4" cy="11" r="3" fill="#f5f1ea"/></svg>');
  document.querySelector('.sidebar-footer > [aria-hidden]').textContent = '❄︎';
  document.querySelector('.hero .edition').insertAdjacentHTML('beforeend', '<em class="greeting">Happy holidays</em>');
}

setup();
decorateForDecember();
