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
    const name = tool.name.toLowerCase();
    requireThat(!names.has(name), `Duplicate tool name ${tool.name}`);
    requireThat(categories.has(tool.category), `Unknown category on ${tool.id}`);
    requireThat(currentEcosystems.has(tool.ecosystem), `Unknown ecosystem on ${tool.id}`);
    safeUrl(tool.docs);
    tools.add(tool.id);
    names.add(name);
  }
  for (const category of categories) {
    requireThat(data.tools.some(tool => tool.category === category), `Empty category ${category}`);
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

  for (const { categories, candidates, sources } of batches) {
    const evidence = new Set(sources.filter(isOfficialDomain).map(normalizeSource));
    for (const { action, id, fields, source, sourceDate, reason, successorId } of candidates) {
      requireThat(typeof id === 'string' && /^[a-z0-9-]+$/.test(id) && !changed.has(id), 'Invalid or conflicting candidate ID');
      const old = known.get(id);
      requireThat(asDate(sourceDate) && sourceDate > previous.updatedOn && sourceDate <= today, `Unusable source date for ${id}`);
      requireThat(evidence.has(normalizeSource(source)), `Source was not returned by the official-source search for ${id}`);
      requireThat(typeof reason === 'string' && reason.trim(), `Missing change reason for ${id}`);
      let name = old?.name;
      if (action === 'retire') {
        requireThat(old && categories.includes(old.category) && fields === null, `Invalid retirement ${id}`);
        const replacement = known.get(successorId);
        requireThat(successorId === null || (replacement && successorId !== id), `Unknown or invalid successor for ${id}`);
        pendingMapChanges.set(id, successorId);
        next.tools = next.tools.filter(tool => tool.id !== id);
        addNamingNote(next, old.name, replacement ? replacement.name + ' (successor)' : 'Retired', source);
      } else {
        requireThat(action === 'upsert' && fields && successorId === null, `Invalid upsert ${id}`);
        requireThat(categories.includes(fields.category) && (!old || old.category === fields.category), `Unexpected category for ${id}`);
        requireThat(fields.docs === old?.docs || evidence.has(normalizeSource(fields.docs)), `New docs were not returned by search for ${id}`);
        const updated = { id, ...Object.fromEntries(toolFields.map(field => [field, fields[field]])) };
        name = updated.name;
        if (old && sameTool(old, updated)) continue;
        if (old && old.name !== name) {
          updated.aliases = [...new Set([old.name, ...updated.aliases.split(',').map(alias => alias.trim()).filter(Boolean)])].join(', ');
          addNamingNote(next, old.name, name, source);
        }
        if (old) next.tools[next.tools.findIndex(tool => tool.id === id)] = updated;
        else next.tools.push(updated);
      }
      changed.add(id);
      updates.push({ action, name, reason, source });
    }
  }

  for (const [id, successorId] of pendingMapChanges) {
    if (!next.cloudMap.some(row => row.slice(1).includes(id))) continue;
    const candidate = next.tools.find(tool => tool.id === successorId);
    const old = known.get(id);
    requireThat(candidate && old.category === candidate.category && old.ecosystem === candidate.ecosystem && old.role === candidate.role,
      `Cloud mapping for ${id} needs a supported replacement for the same role and ecosystem`);
    next.cloudMap = next.cloudMap.map(([label, ...cells]) => [label, ...cells.map(cell => cell === id ? successorId : cell)]);
  }
  if (updates.length) next.updatedOn = today;
  else deepStrictEqual(next, previous);
  validate(next);
  return { next, updates };
}

export function renderCatalog(value) {
  return '// Catalog data for the explorer. Refreshes update only this module.\n'
    + 'export const catalog = ' + JSON.stringify(value, null, 2) + ';\n'
    + 'export const { updatedOn, categories, tools, cloudMap, namingNotes } = catalog;\n'
    + 'export const categoriesById = Object.fromEntries(categories.map(category => [category.id, category]));\n';
}
