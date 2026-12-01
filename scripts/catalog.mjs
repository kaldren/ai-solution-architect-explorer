import { deepStrictEqual } from 'node:assert';
import { catalog } from '../dist/catalog.js';

export const toolFields = [
  'name', 'category', 'ecosystem', 'role', 'summary',
  'fit', 'strength', 'tradeoff', 'docs', 'aliases',
];

const currentEcosystems = new Set(['Microsoft', 'AWS', 'Google Cloud', 'Independent', 'OpenAI', 'Anthropic']);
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

export function reviewStart(today) {
  requireThat(asDate(today), 'Incorrect refresh date');
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 120);
  return start.toISOString().slice(0, 10);
}

function safeUrl(value) {
  const url = new URL(value);
  requireThat(url.protocol === 'https:' && !url.username && !url.password && !url.port, 'Source link must use HTTPS');
  return url;
}

function normalizeSource(value) {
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

function sourcesReturned(sources) {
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

export function validate(data) {
  requireThat(asDate(data.updatedOn), 'Catalog requires a valid content update date');
  const categories = new Set(data.categories.map(category => category.id));
  const tools = new Set();
  const names = new Set();
  requireThat(categories.size > 0 && categories.size === data.categories.length, 'Duplicate or missing categories');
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
    requireThat(currentEcosystems.has(tool.ecosystem), `Unknown ecosystem on ${tool.id}`);
    safeUrl(tool.docs);
    tools.add(tool.id);
    names.add(name);
  }
  for (const category of categories) {
    requireThat(data.tools.filter(tool => tool.category === category).length >= 2, `Category ${category} needs at least two tools`);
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

export function applyUpdates(previous, batches, today) {
  requireThat(asDate(today) && previous.updatedOn <= today, 'Incorrect refresh date');
  const next = structuredClone(previous);
  const known = new Map(previous.tools.map(tool => [tool.id, tool]));
  const changed = new Set();
  const updates = [];
  const pendingMapChanges = new Map();
  const reviewEvidence = { ...previous.reviewEvidence };
  const windowStart = reviewStart(today);
  const formerNames = new Set(previous.namingNotes.map(([former]) => former.trim().toLowerCase()));

  for (const { categories, candidates, sources } of batches) {
    const evidence = sourcesReturned(sources);
    for (const { action, id, fields, source, sourceDate, adoptionSource, reason, successorId } of candidates) {
      requireThat(typeof id === 'string' && /^[a-z0-9-]+$/.test(id) && !changed.has(id), 'Invalid or conflicting candidate ID');
      const old = known.get(id);
      const removing = action === 'retire' || action === 'remove';
      const lifecycleChange = removing || (old && fields?.name !== old.name);
      const dated = asDate(sourceDate) && sourceDate <= today;
      requireThat(
        old ? dated && (lifecycleChange || sourceDate >= windowStart) : sourceDate === null || dated,
        `Unusable source date for ${id}`,
      );
      const canonicalSource = normalizeSource(source);
      requireThat(evidence.has(canonicalSource), `Source was not returned by search for ${id}`);
      const lastEvidence = Object.hasOwn(reviewEvidence, id) ? reviewEvidence[id] : null;
      if (lastEvidence && (
        (sourceDate && lastEvidence.date && sourceDate < lastEvidence.date) ||
        (lastEvidence.source === canonicalSource && lastEvidence.date === sourceDate)
      )) continue;
      requireThat(typeof reason === 'string' && reason.trim(), `Missing change reason for ${id}`);
      let name = old?.name;
      if (removing) {
        requireThat(old && categories.includes(old.category) && fields === null, `Invalid removal ${id}`);
        requireThat(isOfficialDomain(source) || publisherOf(source) === publisherOf(old.docs),
          `Removal requires publisher evidence for ${id}`);
        const replacement = known.get(successorId);
        requireThat(successorId === null || (replacement && successorId !== id), `Unknown or invalid successor for ${id}`);
        pendingMapChanges.set(id, successorId);
        next.tools = next.tools.filter(tool => tool.id !== id);
        if (action === 'retire') {
          addNamingNote(next, old.name, replacement ? replacement.name + ' (successor)' : 'Retired', source);
        }
      } else {
        requireThat(action === 'upsert' && fields && successorId === null, `Invalid upsert ${id}`);
        requireThat(categories.includes(fields.category) && (!old || old.category === fields.category), `Unexpected category for ${id}`);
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
          requireThat(typeof updated.name === 'string' && !formerNames.has(updated.name.trim().toLowerCase()),
            `Existing former name used for new entry ${id}`);
          requireThat(publisherOf(source) === publisher, `Official documentation and publisher evidence must match for ${id}`);
          requireThat(typeof adoptionSource === 'string' && evidence.has(normalizeSource(adoptionSource)),
            `New entry requires a returned adoption source for ${id}`);
          requireThat(publisherOf(adoptionSource) !== publisher,
            `New entry requires independent adoption evidence for ${id}`);
        }
        name = updated.name;
        if (old && sameTool(old, updated)) continue;
        if (old && old.name !== name) {
          const aliases = [...old.aliases.split(','), ...updated.aliases.split(',')].map(alias => alias.trim()).filter(Boolean);
          updated.aliases = [...new Set([old.name, ...aliases])].join(', ');
          addNamingNote(next, old.name, name, source);
        }
        if (old) next.tools[next.tools.findIndex(tool => tool.id === id)] = updated;
        else next.tools.push(updated);
      }
      changed.add(id);
      reviewEvidence[id] = { date: sourceDate, source: canonicalSource };
      updates.push({ action, name, reason, source, adoptionSource: old ? null : adoptionSource });
    }
  }

  for (const [id, successorId] of pendingMapChanges) {
    if (!next.cloudMap.some(row => row.slice(1).includes(id))) continue;
    if (successorId !== null) {
      const candidate = next.tools.find(tool => tool.id === successorId);
      const old = known.get(id);
      requireThat(candidate && old.category === candidate.category && old.ecosystem === candidate.ecosystem && old.role === candidate.role,
        `Cloud mapping for ${id} needs a supported replacement for the same role and ecosystem`);
    }
    const replacement = successorId ?? 'No listed alternative';
    next.cloudMap = next.cloudMap.map(([label, ...cells]) => [label, ...cells.map(cell => cell === id ? replacement : cell)]);
  }
  if (updates.length) {
    next.updatedOn = today;
    next.reviewEvidence = reviewEvidence;
  } else {
    deepStrictEqual(next, previous);
  }
  validate(next);
  return { next, updates };
}

export function renderCatalog(value) {
  return '// Catalog data for the explorer. Refreshes update only this module.\n'
    + 'export const catalog = ' + JSON.stringify(value, null, 2) + ';\n'
    + 'export const { updatedOn, categories, tools, cloudMap, namingNotes } = catalog;\n'
    + 'export const categoriesById = Object.fromEntries(categories.map(category => [category.id, category]));\n';
}
