// Keeps the service names in the hand-written architectures current, without ever re-researching the designs.
// Catalog renames cost nothing: they are replayed as text replacements. One small request then checks the names
// the catalog doesn't cover. Retirements are only reported, because replacing a service changes the design.
import { readFile } from 'node:fs/promises';
import { asDate, isOfficialDomain, limits, normalizeSource, sourcesReturned } from './catalog.mjs';
import { checkDiagram, validateArchitectures } from './architectures.mjs';
import { link, plain } from './research.mjs';

export const nameCheckEffort = 'medium';
export const maxNameChanges = 20;
const maxNameLength = 80;
// Characters that would need escaping in a JS string or an SVG. No product name uses them.
const unsafe = /['"\\<>&\r\n]/;
// Diagram labels have room for this many characters. A longer name is left for a hand edit.
const labelRoom = { 'node-label': 16, 'node-sub': 18 };

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

export async function loadArchitectures(source) {
  return import('data:text/javascript,' + encodeURIComponent(source));
}

// Returns { 'architectures.js': text, 'diagrams/…svg': text } for the files a rename may touch.
export async function readArchitectureFiles(dist) {
  const files = { 'architectures.js': await readFile(new URL('architectures.js', dist), 'utf8') };
  const { architectures } = await loadArchitectures(files['architectures.js']);
  for (const architecture of architectures) {
    for (const variant of Object.values(architecture.variants)) {
      files[variant.diagram] = await readFile(new URL(variant.diagram, dist), 'utf8');
    }
  }
  return files;
}

// Product names used by the provider variants. "X and Y" names are checked as two products.
// Names that are also catalog entries are skipped, because the catalog review already watches them.
export function serviceNames(architectures, catalogNames = []) {
  const covered = new Set(catalogNames.map(name => name.toLowerCase()));
  const names = new Set();
  for (const architecture of architectures) {
    for (const variant of Object.values(architecture.variants)) {
      for (const service of variant.services ?? []) {
        for (const part of service.name.split(' and ')) {
          const name = part.trim();
          if (name && !covered.has(name.toLowerCase())) names.add(name);
        }
      }
    }
  }
  return [...names].sort();
}

export function nameCheckInput(names, today) {
  return { task: 'service-name-check', reviewDate: today, serviceNames: names };
}

const text = { type: 'string' };
const nullableText = { type: ['string', 'null'] };
function objectSchema(properties) {
  return { type: 'object', additionalProperties: false, properties, required: Object.keys(properties) };
}

export function nameCheckFormat() {
  const change = objectSchema({
    former: text, kind: { type: 'string', enum: ['rename', 'retire'] }, current: nullableText,
    source: text, sourceDate: nullableText, reason: text,
  });
  return { type: 'json_schema', name: 'service_name_check', strict: true, schema: objectSchema({ changes: { type: 'array', items: change } }) };
}

// Keeps only proposals backed by a publisher page the search returned. Each bad proposal is rejected on its own.
export function acceptNameChanges(changes, names, sources, today) {
  const evidence = sourcesReturned(sources);
  const known = new Set(names);
  const seen = new Set();
  const result = { renames: [], retirements: [], rejected: [] };
  const list = Array.isArray(changes) ? changes : [];
  for (const extra of list.slice(maxNameChanges)) result.rejected.push({ id: String(extra?.former), message: `Exceeds ${maxNameChanges} name changes` });
  for (const change of list.slice(0, maxNameChanges)) {
    try {
      requireThat(change && typeof change === 'object', 'Malformed name change');
      const { former, kind, current, source, sourceDate, reason } = change;
      requireThat(known.has(former) && !seen.has(former), 'Unknown or repeated service name');
      requireThat(kind === 'rename' || kind === 'retire', 'Unknown kind of change');
      requireThat(typeof reason === 'string' && reason.trim().length > 0 && reason.length <= limits.maxReasonLength, 'Missing or overlong reason');
      requireThat(sourceDate === null || (asDate(sourceDate) && sourceDate <= today), 'Unusable source date');
      requireThat(typeof source === 'string' && isOfficialDomain(source), 'The source must be the publisher’s own page');
      requireThat(evidence.has(normalizeSource(source)), 'The source was not returned by search');
      if (kind === 'rename') {
        requireThat(typeof current === 'string' && current.length > 0 && current === current.trim() && current.length <= maxNameLength
          && !unsafe.test(current) && current !== former, 'Invalid new name');
        result.renames.push({ former, current, source, reason, origin: 'name check' });
      } else {
        requireThat(current === null, 'A retirement has no new name');
        result.retirements.push({ name: former, source, reason });
      }
      seen.add(former);
    } catch (error) {
      result.rejected.push({ id: String(change?.former), message: error.message });
    }
  }
  return result;
}

const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const phrase = name => new RegExp(`(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`, 'g');
const occurrences = (value, pattern) => value.match(pattern)?.length ?? 0;
// Diagram labels drop the vendor ("Front Door" for Azure Front Door), so a full-name rename can't reach them.
const shortName = name => name.replace(/^(Azure|Amazon|AWS|Google Cloud|Google|Microsoft)\s+/, '');
const svgTexts = svg => [...svg.matchAll(/<(title|text)\b[^>]*>([^<]*)<\/\1>/g)].map(match => match[2]);

function renameInSvg(svg, pattern, rename, path, notes) {
  let count = 0;
  const result = svg.replace(/(<(title|text)\b([^>]*)>)([^<]*)(<\/\2>)/g, (whole, open, tag, attributes, content, close) => {
    const found = occurrences(content, pattern);
    if (!found) return whole;
    const updated = content.replace(pattern, () => rename.current);
    const room = labelRoom[attributes.match(/class="([^"]+)"/)?.[1]];
    if (room && updated.length > room) {
      notes.push(`${path}: the label “${content}” would not fit as “${updated}”. Shorten it by hand.`);
      return whole;
    }
    count += found;
    return open + updated + close;
  });
  return { text: result, count };
}

// Replaces whole-phrase occurrences of each former name. Longer names go first, so "Amazon Bedrock Guardrails"
// is renamed before "Amazon Bedrock".
export function renameInFiles(files, renames) {
  const next = { ...files };
  const applied = [];
  const notes = [];
  for (const rename of [...renames].sort((a, b) => b.former.length - a.former.length)) {
    if (unsafe.test(rename.current)) {
      notes.push(`${rename.former} → ${rename.current}: the new name can’t be written safely. Rename it by hand.`);
      continue;
    }
    const pattern = phrase(rename.former);
    let count = 0;
    for (const [path, source] of Object.entries(next)) {
      if (path.endsWith('.svg')) {
        const result = renameInSvg(source, pattern, rename, path, notes);
        next[path] = result.text;
        count += result.count;
      } else {
        count += occurrences(source, pattern);
        next[path] = source.replace(pattern, () => rename.current);
      }
    }
    if (!count) continue;
    applied.push({ ...rename, count });
    const short = shortName(rename.former);
    if (short === rename.former) continue;
    for (const [path, source] of Object.entries(next)) {
      if (path.endsWith('.svg') && svgTexts(source).some(content => occurrences(content, phrase(short)))) {
        notes.push(`${path} still shows “${short}”, the short form of ${rename.former}. Update the diagram by hand if the short name changed too.`);
      }
    }
  }
  return { files: next, applied, notes };
}

async function checkFiles(files, toolIds) {
  const { diagrams } = validateArchitectures(await loadArchitectures(files['architectures.js']), toolIds);
  for (const { path, slug } of diagrams) checkDiagram(files[path], slug);
}

// Applies a group of renames and keeps the result only if the architectures still validate.
async function applyGroup(files, renames, toolIds, report) {
  if (!renames.length) return files;
  const result = renameInFiles(files, renames);
  report.notes.push(...result.notes);
  try {
    await checkFiles(result.files, toolIds);
  } catch (error) {
    report.failures.push(`Reverted ${renames.map(rename => `${rename.former} → ${rename.current}`).join(', ')}: ${error.message}`);
    return files;
  }
  report.applied.push(...result.applied);
  return result.files;
}

// `check(names)` runs the name-check request and resolves to { output, sources }.
export async function refreshServiceNames({ files, catalogUpdates, catalog, today, check }) {
  const toolIds = catalog.tools.map(tool => tool.id);
  const report = { applied: [], rejected: [], retirements: [], notes: [], failures: [], checked: 0 };

  const catalogRenames = catalogUpdates.filter(update => update.kind === 'renamed')
    .map(update => ({ former: update.formerName, current: update.name, source: update.source, reason: update.reason, origin: 'catalog' }));
  let current = await applyGroup(files, catalogRenames, toolIds, report);

  const { architectures } = await loadArchitectures(current['architectures.js']);
  const linked = new Map();
  for (const architecture of architectures) {
    for (const variant of Object.values(architecture.variants)) {
      for (const service of variant.services ?? []) if (service.tool) linked.set(service.tool, service.name);
    }
  }
  for (const update of catalogUpdates) {
    if ((update.kind === 'retired' || update.kind === 'removed') && linked.has(update.id)) {
      report.retirements.push({ name: linked.get(update.id), source: update.source, reason: `The catalog ${update.kind} ${update.name}. ${update.reason}` });
    }
  }

  const names = serviceNames(architectures, catalog.tools.map(tool => tool.name));
  report.checked = names.length;
  if (names.length) {
    try {
      const { output, sources } = await check(names);
      const accepted = acceptNameChanges(output?.changes, names, sources, today);
      report.rejected.push(...accepted.rejected);
      report.retirements.push(...accepted.retirements);
      current = await applyGroup(current, accepted.renames, toolIds, report);
    } catch (error) {
      report.failures.push(`Service name check: ${error.message}`);
    }
  }
  return { files: current, ...report };
}

export function summarizeServiceNames(report, dryRun) {
  const lines = ['', `### Architecture service names${dryRun ? ' (dry run: nothing was committed)' : ''}`, ''];
  lines.push(`Checked ${report.checked} service names that the catalog doesn’t cover. The architectures themselves are not reviewed.`);
  if (report.applied.length) {
    lines.push('', '#### Renamed');
    for (const rename of report.applied) {
      lines.push(`- ${plain(rename.former)} → ${plain(rename.current)}, ${rename.count} ${rename.count === 1 ? 'place' : 'places'} (${rename.origin}). ${plain(rename.reason)} ${link('Source', rename.source)}`);
    }
  }
  const list = (title, items, describe) => {
    if (!items.length) return;
    lines.push('', `#### ${title}`);
    for (const item of items) lines.push(`- ${describe(item)}`);
  };
  list('Retired services to replace by hand', report.retirements, item => `${plain(item.name)}: ${plain(item.reason)} ${link('Source', item.source)}`);
  list('Hand edits needed', report.notes, plain);
  list('Rejected name proposals', report.rejected, item => `${plain(item.id)}: ${plain(item.message)}`);
  list('Name check failures', report.failures, plain);
  return lines.join('\n') + '\n';
}
