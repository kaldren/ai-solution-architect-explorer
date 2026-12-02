import { deepStrictEqual } from 'node:assert';
import { catalog } from '../dist/catalog.js';

export const toolFields = [
  'name', 'category', 'ecosystem', 'role', 'summary',
  'fit', 'strength', 'tradeoff', 'docs', 'aliases',
];
export const ecosystems = ['Microsoft', 'AWS', 'Google Cloud', 'OpenAI', 'Anthropic', 'Independent'];

// Section icons and colors. renderCatalog publishes the glyphs for the explorer, and styles.css defines each color.
export const sectionGlyphs = {
  agent: '⌘', database: '▤', layers: '◫', check: '✓', activity: '≋',
  model: '✳', link: '↔', shield: '◇', policy: '▧', cloud: '☁',
  blueprint: '⊞', gateway: '⇄', chip: '▣', document: '◧', flow: '⇉',
  memory: '◎', gauge: '◔', spark: '✦',
};
export const sectionColors = ['mint', 'blue', 'amber', 'lilac'];

export const limits = {
  reviewDays: 120,
  maxCandidatesPerGroup: 8,
  maxSections: 14,
  minEntriesPerSection: 2,
  maxSectionChanges: 3,
  maxNewEntriesPerSection: 6,
  sectionCooldownDays: 180,
  maxSectionNameLength: 40,
  maxReasonLength: 600,
};

const extraSources = [
  'azure.microsoft.com', 'devblogs.microsoft.com', 'microsoft.com',
  'news.microsoft.com', 'cloud.google.com', 'blog.google', 'google.github.io',
  'aws.amazon.com', 'docs.aws.amazon.com', 'openai.com', 'developers.openai.com',
  'www.anthropic.com', 'claude.com', 'platform.claude.com', 'github.com',
  'www.databricks.com', 'opentelemetry.io', 'nvlpubs.nist.gov',
];
export const sourceDomains = [...new Set([
  ...catalog.tools.map(tool => new URL(tool.docs).hostname),
  ...catalog.namingNotes.map(note => new URL(note[2]).hostname),
  ...extraSources,
])].sort();

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

export function asDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function daysBefore(date, days) {
  requireThat(asDate(date), 'Incorrect refresh date');
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() - days);
  return shifted.toISOString().slice(0, 10);
}

export function reviewStart(today) {
  return daysBefore(today, limits.reviewDays);
}

function safeUrl(value) {
  requireThat(typeof value === 'string', 'Source link must be a URL');
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Invalid link ${value.slice(0, 200)}`);
  }
  requireThat(url.protocol === 'https:' && !url.username && !url.password && !url.port, 'Source link must use HTTPS');
  return url;
}

export function normalizeSource(value) {
  const url = safeUrl(value);
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|ref$|refid$|site_locale$|trk$)/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.origin + url.pathname.replace(/\/$/, '') + url.search;
}

export function isOfficialDomain(value) {
  try {
    const { hostname } = safeUrl(value);
    return sourceDomains.some(domain => hostname === domain || hostname.endsWith('.' + domain));
  } catch {
    return false;
  }
}

function publisherOf(value) {
  const { hostname, pathname } = safeUrl(value);
  if (hostname === 'github.com' || hostname === 'raw.githubusercontent.com') {
    return 'github.com/' + (pathname.split('/')[1] || '').toLowerCase();
  }
  if (hostname.endsWith('.github.io')) {
    return 'github.com/' + hostname.slice(0, -'.github.io'.length);
  }
  const platformHosts = ['microsoft.com', 'amazon.com', 'google.com', 'openai.com', 'anthropic.com', 'claude.com'];
  const platform = platformHosts.find(host => hostname === host || hostname.endsWith('.' + host));
  if (platform === 'claude.com') return 'anthropic.com';
  return platform ?? hostname.replace(/^(www|api|docs?|developer[s]?|learn|platform|news|blogs?|engineering|support)\./, '');
}

export function sourcesReturned(sources) {
  const evidence = new Set();
  for (const source of sources) {
    try {
      evidence.add(normalizeSource(source));
    } catch {
      // Ignore non-HTTPS result metadata. Candidates must still match a valid returned URL.
    }
  }
  return evidence;
}

export function validate(data, { allowSmallSections = false } = {}) {
  requireThat(asDate(data.updatedOn), 'Catalog requires a valid content update date');
  requireThat(Array.isArray(data.categories) && data.categories.length > 0 && data.categories.length <= limits.maxSections,
    `The catalog needs between 1 and ${limits.maxSections} sections`);
  const categories = new Set();
  const sectionNames = new Set();
  for (const category of data.categories) {
    requireThat(typeof category.id === 'string' && /^[a-z0-9-]+$/.test(category.id) && !categories.has(category.id),
      'Invalid or duplicate section ID');
    requireThat(typeof category.name === 'string' && category.name.length > 0 && category.name === category.name.trim()
      && category.name.length <= limits.maxSectionNameLength, `Invalid name on section ${category.id}`);
    requireThat(!sectionNames.has(category.name.toLowerCase()), `Duplicate section name ${category.name}`);
    requireThat(Object.hasOwn(sectionGlyphs, category.glyph), `Unknown glyph on section ${category.id}`);
    requireThat(sectionColors.includes(category.color), `Unknown color on section ${category.id}`);
    categories.add(category.id);
    sectionNames.add(category.name.toLowerCase());
  }
  const tools = new Set();
  const names = new Set();
  for (const tool of data.tools) {
    requireThat(typeof tool.id === 'string' && /^[a-z0-9-]+$/.test(tool.id) && !tools.has(tool.id), 'Invalid or duplicate tool ID');
    for (const field of toolFields) {
      const value = tool[field];
      const min = field === 'aliases' ? 0 : 1;
      const max = field === 'docs' ? 1000 : 350;
      requireThat(typeof value === 'string' && value.trim().length >= min && value.length <= max, `Invalid ${field} on ${tool.id}`);
    }
    const name = tool.name.trim().toLowerCase();
    requireThat(!names.has(name), `Duplicate tool name ${tool.name}`);
    requireThat(categories.has(tool.category), `Unknown category on ${tool.id}`);
    requireThat(ecosystems.includes(tool.ecosystem), `Unknown ecosystem on ${tool.id}`);
    safeUrl(tool.docs);
    tools.add(tool.id);
    names.add(name);
  }
  if (!allowSmallSections) {
    for (const category of categories) {
      requireThat(data.tools.filter(tool => tool.category === category).length >= limits.minEntriesPerSection,
        `Category ${category} needs at least ${limits.minEntriesPerSection} tools`);
    }
  }
  for (const row of data.cloudMap) {
    requireThat(row.length === 4 && row.every(cell => typeof cell === 'string' && cell.trim()), 'Invalid cloud mapping');
    for (const value of row.slice(1)) {
      requireThat(!/^[a-z0-9-]+$/.test(value) || tools.has(value), `Unknown cloud mapping ${value}`);
    }
  }
  for (const note of data.namingNotes) {
    requireThat(note.length === 3 && note.every(cell => typeof cell === 'string' && cell.trim()), 'Invalid naming note');
    safeUrl(note[2]);
  }
}

function sameTool(a, b) {
  return a.id === b.id && toolFields.every(field => a[field] === b[field]);
}

function addNamingNote(catalog, former, current, evidence) {
  const existing = catalog.namingNotes.find(note => note[0] === former && note[1] === current);
  if (!existing) catalog.namingNotes.push([former, current, evidence]);
}

function validReason(reason) {
  return typeof reason === 'string' && reason.trim().length > 0 && reason.length <= limits.maxReasonLength;
}

// Applies one tool candidate to `state` in place. Returns the accepted change, or { skip } when nothing should change.
function toolChange(state, run, candidate, scope, evidence) {
  requireThat(candidate && typeof candidate === 'object', 'Malformed candidate');
  const { action, id, fields, source, sourceDate, adoptionSource, reason, successorId } = candidate;
  requireThat(typeof id === 'string' && /^[a-z0-9-]+$/.test(id), 'Invalid candidate ID');
  requireThat(!run.changed.has(id), `Another change to ${id} was already accepted in this run`);
  requireThat(['upsert', 'retire', 'remove'].includes(action), `Unknown action for ${id}`);
  const old = state.tools.find(tool => tool.id === id);
  const removing = action !== 'upsert';
  const lifecycleChange = removing || Boolean(old && fields && fields.name !== old.name);
  const dated = asDate(sourceDate) && sourceDate <= run.today;
  requireThat(
    old ? dated && (lifecycleChange || sourceDate >= run.windowStart) : sourceDate === null || dated,
    `Unusable source date for ${id}`,
  );
  const canonicalSource = normalizeSource(source);
  requireThat(evidence.has(canonicalSource), `Source was not returned by search for ${id}`);
  const last = Object.hasOwn(run.reviewEvidence, id) ? run.reviewEvidence[id] : null;
  if (last && (
    (sourceDate && last.date && sourceDate < last.date) ||
    (last.source === canonicalSource && last.date === sourceDate)
  )) return { skip: 'The catalog already applied this or newer evidence' };
  requireThat(validReason(reason), `Missing or overlong reason for ${id}`);

  if (removing) {
    requireThat(old && scope.includes(old.category) && fields === null, `Invalid removal ${id}`);
    requireThat(isOfficialDomain(source) || publisherOf(source) === publisherOf(old.docs),
      `Removal requires publisher evidence for ${id}`);
    const replacement = successorId === null ? null : state.tools.find(tool => tool.id === successorId);
    requireThat(successorId === null || (replacement && successorId !== id), `Unknown or invalid successor for ${id}`);
    state.tools = state.tools.filter(tool => tool.id !== id);
    if (state.cloudMap.some(row => row.slice(1).includes(id))) {
      requireThat(!replacement || (replacement.category === old.category && replacement.ecosystem === old.ecosystem && replacement.role === old.role),
        `Cloud mapping for ${id} needs a supported replacement for the same role and ecosystem`);
      const cell = replacement ? replacement.id : 'No listed alternative';
      state.cloudMap = state.cloudMap.map(([label, ...cells]) => [label, ...cells.map(value => value === id ? cell : value)]);
    }
    if (action === 'retire') {
      addNamingNote(state, old.name, replacement ? replacement.name + ' (successor)' : 'Retired', source);
    }
    return {
      evidence: { date: sourceDate, source: canonicalSource },
      update: { kind: action === 'retire' ? 'retired' : 'removed', id, name: old.name, successor: replacement?.name ?? null, reason, source },
    };
  }

  requireThat(fields && typeof fields === 'object' && successorId === null, `Invalid upsert ${id}`);
  requireThat(toolFields.every(field => typeof fields[field] === 'string'), `Every field must be text for ${id}`);
  requireThat(scope.includes(fields.category) && (!old || old.category === fields.category), `Unexpected category for ${id}`);
  requireThat(fields.docs === old?.docs || evidence.has(normalizeSource(fields.docs)), `New docs were not returned by search for ${id}`);
  const updated = { id, ...Object.fromEntries(toolFields.map(field => [field, fields[field]])) };
  const publisher = publisherOf(fields.docs);
  if (old) {
    requireThat(
      isOfficialDomain(source) || publisherOf(source) === publisherOf(old.docs) || publisherOf(source) === publisher,
      `Update requires publisher evidence for ${id}`,
    );
    if (normalizeSource(fields.docs) === normalizeSource(old.docs)) updated.docs = old.docs;
  } else {
    const formerNames = new Set(state.namingNotes.map(([former]) => former.trim().toLowerCase()));
    requireThat(!formerNames.has(updated.name.trim().toLowerCase()), `Existing former name used for new entry ${id}`);
    requireThat(publisherOf(source) === publisher, `Official documentation and publisher evidence must match for ${id}`);
    requireThat(typeof adoptionSource === 'string' && evidence.has(normalizeSource(adoptionSource)),
      `New entry requires a returned adoption source for ${id}`);
    requireThat(publisherOf(adoptionSource) !== publisher, `New entry requires independent adoption evidence for ${id}`);
  }
  if (old && sameTool(old, updated)) return { skip: 'The proposal matches the current entry' };
  const renamed = Boolean(old && old.name !== updated.name);
  if (renamed) {
    const aliases = [...old.aliases.split(','), ...updated.aliases.split(',')].map(alias => alias.trim()).filter(Boolean);
    updated.aliases = [...new Set([old.name, ...aliases])].join(', ');
    addNamingNote(state, old.name, updated.name, source);
  }
  if (old) state.tools[state.tools.findIndex(tool => tool.id === id)] = updated;
  else state.tools.push(updated);
  return {
    evidence: { date: sourceDate, source: canonicalSource },
    update: {
      kind: old ? (renamed ? 'renamed' : 'updated') : 'added',
      id, name: updated.name, formerName: renamed ? old.name : null,
      changedFields: old ? toolFields.filter(field => old[field] !== updated[field]) : toolFields,
      reason, source, adoptionSource: old ? null : adoptionSource, entry: updated,
    },
  };
}

function snapshot(run) {
  return { state: run.state, changed: new Set(run.changed), reviewEvidence: { ...run.reviewEvidence }, updates: run.updates.length };
}

function restore(run, saved) {
  run.state = saved.state;
  run.changed = saved.changed;
  run.reviewEvidence = saved.reviewEvidence;
  run.updates.length = saved.updates;
}

// Each candidate is applied to a copy and kept only if the result is valid, so one bad proposal cannot block the others.
function attemptTool(run, candidate, scope, evidence, { allowSmallSections = false, seedFor = null } = {}) {
  const id = typeof candidate?.id === 'string' ? candidate.id : '(missing id)';
  const draft = structuredClone(run.state);
  try {
    if (seedFor) {
      requireThat(candidate?.action === 'upsert' && !draft.tools.some(tool => tool.id === id),
        `New section ${seedFor} can only seed new entries`);
    }
    const outcome = toolChange(draft, run, candidate, scope, evidence);
    if (outcome.skip) {
      run.skipped.push({ id, message: outcome.skip });
      return;
    }
    validate(draft, { allowSmallSections });
    run.state = draft;
    run.changed.add(id);
    run.reviewEvidence[id] = outcome.evidence;
    run.updates.push(outcome.update);
  } catch (error) {
    run.rejected.push({ id, message: error.message });
  }
}

function relocate(state, relocations, allowedTarget, message) {
  const seen = new Set();
  return relocations.map(item => {
    const tool = state.tools.find(entry => entry.id === item?.toolId);
    requireThat(tool && !seen.has(tool.id), `Unknown or repeated relocation ${item?.toolId}`);
    requireThat(allowedTarget(item.category), message);
    seen.add(tool.id);
    tool.category = item.category;
    return tool.name;
  });
}

function sectionChange(run, change, evidence, pendingRetirements) {
  const saved = snapshot(run);
  const label = 'section:' + (typeof change?.id === 'string' ? change.id : '(missing id)');
  try {
    requireThat(change && typeof change === 'object', 'Malformed section change');
    const { action, id, name, glyph, color, relocations, newTools, source, sourceDate, reason } = change;
    requireThat(['add', 'rename', 'retire'].includes(action), `Unknown section action for ${id}`);
    requireThat(typeof id === 'string' && /^[a-z0-9-]+$/.test(id), 'Invalid section ID');
    requireThat(Array.isArray(relocations) && Array.isArray(newTools), `Malformed section change for ${id}`);
    requireThat(validReason(reason), `Missing or overlong reason for section ${id}`);
    requireThat(sourceDate === null || (asDate(sourceDate) && sourceDate <= run.today), `Unusable source date for section ${id}`);
    const canonicalSource = normalizeSource(source);
    requireThat(evidence.has(canonicalSource), `Source was not returned by search for section ${id}`);
    const key = 'section:' + id;
    const last = Object.hasOwn(run.reviewEvidence, key) ? run.reviewEvidence[key] : null;
    requireThat(!last || last.appliedOn <= daysBefore(run.today, limits.sectionCooldownDays),
      `Section ${id} already changed within the last ${limits.sectionCooldownDays} days`);

    const draft = structuredClone(run.state);
    const section = draft.categories.find(category => category.id === id);
    const validName = value => typeof value === 'string' && value.length > 0 && value === value.trim()
      && value.length <= limits.maxSectionNameLength;
    let title = name;
    let moved = [];
    if (action === 'add') {
      requireThat(!section, `Section ${id} already exists`);
      requireThat(validName(name), `Invalid name for new section ${id}`);
      requireThat(Object.hasOwn(sectionGlyphs, glyph) && sectionColors.includes(color), `Unknown glyph or color for section ${id}`);
      requireThat(newTools.length <= limits.maxNewEntriesPerSection, `Too many new entries for section ${id}`);
      draft.categories.push({ id, name, glyph, color });
      moved = relocate(draft, relocations, target => target === id, `Relocations for ${id} must move entries into the new section`);
    } else {
      requireThat(section, `Unknown section ${id}`);
      requireThat(newTools.length === 0, `Only a new section can add entries (${id})`);
      if (action === 'rename') {
        requireThat(validName(name) && name !== section.name, `Invalid new name for section ${id}`);
        requireThat(relocations.length === 0, `A section rename cannot move entries (${id})`);
        title = `${section.name} → ${name}`;
        section.name = name;
      } else {
        const members = draft.tools.filter(tool => tool.category === id).map(tool => tool.id).sort();
        const listed = relocations.map(item => item?.toolId).sort();
        requireThat(JSON.stringify(members) === JSON.stringify(listed),
          `Retiring ${id} requires relocating each of its entries exactly once`);
        moved = relocate(draft, relocations, target => target !== id && draft.categories.some(category => category.id === target),
          `Entries from ${id} must move to another existing section`);
        draft.categories = draft.categories.filter(category => category.id !== id);
        title = section.name;
      }
    }
    validate(draft, { allowSmallSections: true });
    const depleted = draft.categories.filter(category => category.id !== id && !pendingRetirements.has(category.id)
      && draft.tools.filter(tool => tool.category === category.id).length < limits.minEntriesPerSection);
    requireThat(!depleted.length, `Section ${depleted[0]?.id} would keep fewer than ${limits.minEntriesPerSection} entries`);
    run.state = draft;
    if (action === 'add') {
      for (const seed of newTools) attemptTool(run, seed, [id], evidence, { allowSmallSections: true, seedFor: id });
      const size = run.state.tools.filter(tool => tool.category === id).length;
      requireThat(size >= limits.minEntriesPerSection,
        `New section ${id} has ${size} qualifying entries and needs ${limits.minEntriesPerSection}`);
    }
    run.reviewEvidence[key] = { appliedOn: run.today, source: canonicalSource };
    run.updates.push({ kind: `${action}-section`, id, name: title, moved, reason, source });
  } catch (error) {
    restore(run, saved);
    run.rejected.push({ id: label, message: error.message });
  }
}

export function startRefresh(previous, today) {
  requireThat(asDate(today) && previous.updatedOn <= today, 'Incorrect refresh date');
  validate(previous);
  return {
    previous,
    today,
    windowStart: reviewStart(today),
    state: structuredClone(previous),
    changed: new Set(),
    reviewEvidence: { ...previous.reviewEvidence },
    updates: [],
    rejected: [],
    skipped: [],
  };
}

// Section changes apply first, as one batch: a merge adds a section and retires others in the same run.
export function applySectionChanges(run, { changes = [], sources = [] } = {}) {
  const saved = snapshot(run);
  const evidence = sourcesReturned(sources);
  const accepted = changes.slice(0, limits.maxSectionChanges);
  for (const extra of changes.slice(limits.maxSectionChanges)) {
    run.rejected.push({ id: 'section:' + extra?.id, message: `Exceeds ${limits.maxSectionChanges} section changes per run` });
  }
  const pendingRetirements = new Set(accepted.filter(change => change?.action === 'retire').map(change => change.id));
  const order = { add: 0, rename: 1, retire: 2 };
  for (const change of [...accepted].sort((a, b) => (order[a?.action] ?? 3) - (order[b?.action] ?? 3))) {
    sectionChange(run, change, evidence, pendingRetirements);
  }
  try {
    validate(run.state);
  } catch (error) {
    restore(run, saved);
    run.rejected.push({ id: 'sections', message: `Reverted every section change: ${error.message}` });
  }
}

export function applyToolBatches(run, batches) {
  for (const { categories, candidates, sources } of batches) {
    const evidence = sourcesReturned(sources);
    for (const extra of candidates.slice(limits.maxCandidatesPerGroup)) {
      run.rejected.push({ id: String(extra?.id), message: `Exceeds ${limits.maxCandidatesPerGroup} candidates for ${categories.join('/')}` });
    }
    for (const candidate of candidates.slice(0, limits.maxCandidatesPerGroup)) {
      attemptTool(run, candidate, categories, evidence);
    }
  }
}

export function finishRefresh(run) {
  const next = run.state;
  if (run.updates.length) {
    next.updatedOn = run.today;
    next.reviewEvidence = run.reviewEvidence;
  } else {
    deepStrictEqual(next, run.previous);
  }
  validate(next);
  return { next, updates: run.updates, rejected: run.rejected, skipped: run.skipped };
}

export function applyUpdates(previous, batches, today, sectionReview = null) {
  const run = startRefresh(previous, today);
  if (sectionReview) applySectionChanges(run, sectionReview);
  applyToolBatches(run, batches);
  return finishRefresh(run);
}

export function renderCatalog(value) {
  return '// Catalog data for the explorer. Refreshes update only this module.\n'
    + 'export const catalog = ' + JSON.stringify(value, null, 2) + ';\n'
    + 'export const { updatedOn, categories, tools, cloudMap, namingNotes } = catalog;\n'
    + 'export const categoriesById = Object.fromEntries(categories.map(category => [category.id, category]));\n'
    + 'export const sectionGlyphs = ' + JSON.stringify(sectionGlyphs) + ';\n';
}
