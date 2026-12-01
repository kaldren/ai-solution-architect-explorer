import { appendFile, readFile, rename, writeFile } from 'node:fs/promises';
import { catalog } from '../dist/catalog.js';
import { applyUpdates, renderCatalog, reviewStart, toolFields } from './catalog.mjs';

const researchGroups = [
  ['agents', 'mcp'],
  ['vectors', 'rag'],
  ['eval', 'observe'],
  ['models', 'cloud'],
  ['security', 'governance'],
];

const instructions = (await readFile(new URL('./catalog-curation-prompt.md', import.meta.url), 'utf8')).trim();
const maxCandidates = 8;

const string = { type: 'string' };
const optionalString = { type: ['string', 'null'] };
const fields = {
  type: ['object', 'null'],
  additionalProperties: false,
  required: toolFields,
  properties: Object.fromEntries(toolFields.map(field => [field, string])),
};
const candidate = {
  type: 'object',
  additionalProperties: false,
  properties: {
    action: { type: 'string', enum: ['upsert', 'retire', 'remove'] },
    id: string, fields, source: string, sourceDate: optionalString, adoptionSource: optionalString,
    reason: string, successorId: optionalString,
  },
  required: ['action', 'id', 'fields', 'source', 'sourceDate', 'adoptionSource', 'reason', 'successorId'],
};
const schema = {
  type: 'object',
  additionalProperties: false,
  properties: { candidates: { type: 'array', items: candidate } },
  required: ['candidates'],
};

function extractSourceUrls(response) {
  const sources = new Set();
  for (const item of response.output) {
    if (item.type === 'web_search_call') {
      for (const source of item.action?.sources ?? []) {
        if (typeof source.url === 'string') sources.add(source.url);
      }
    }
    if (item.type === 'message') {
      for (const part of item.content ?? []) {
        for (const annotation of part.annotations ?? []) {
          if (annotation.type === 'url_citation') sources.add(annotation.url);
        }
      }
    }
  }
  return [...sources];
}

async function research(categories, today, key) {
  const options = catalog.tools.filter(tool => categories.includes(tool.category));
  const input = {
    lastCatalogUpdate: catalog.updatedOn,
    lookbackFromInclusive: reviewStart(today),
    maxCandidates,
    throughInclusive: today,
    categories: catalog.categories.filter(category => categories.includes(category.id)),
    ecosystems: [...new Set(catalog.tools.map(tool => tool.ecosystem))],
    tools: options,
    knownAlternatives: catalog.tools.filter(tool => !categories.includes(tool.category))
      .map(({ id, name, category, aliases }) => ({ id, name, category, aliases })),
    formerNames: catalog.namingNotes.map(([former, current]) => ({ former, current })),
    cloudMapToolIds: [...new Set(catalog.cloudMap.flatMap(row => row.slice(1)))].filter(id => options.some(tool => tool.id === id)),
  };
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(240000),
    body: JSON.stringify({
      model: 'gpt-6.2-sol',
      reasoning: { effort: 'high' },
      store: false,
      instructions,
      input: JSON.stringify(input),
      tools: [{ type: 'web_search' }],
      tool_choice: 'required',
      include: ['web_search_call.action.sources'],
      text: { format: { type: 'json_schema', name: 'catalog_updates', strict: true, schema } },
    }),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(`OpenAI Responses API returned ${response.status} for ${categories.join('/')} (${payload?.error?.code ?? 'unspecified'})`);
  }
  const result = await response.json();
  if (result.status !== 'completed' || !result.output?.some(item => item.type === 'web_search_call' && item.status === 'completed')) {
    throw new Error(`Source research did not complete for ${categories.join('/')}`);
  }
  const output = result.output.flatMap(item => item.type === 'message' ? item.content : [])
    .filter(part => part.type === 'output_text').map(part => part.text).join('');
  const { candidates } = JSON.parse(output);
  if (!Array.isArray(candidates) || candidates.length > maxCandidates) {
    throw new Error(`Unexpected candidate count for ${categories.join('/')}`);
  }
  return { categories, candidates, sources: extractSourceUrls(result) };
}

const key = process.env.OPENAI_API_KEY?.trim();
if (!key) throw new Error('Set the OPENAI_API_KEY repository secret to enable monthly research.');
const today = new Date().toISOString().slice(0, 10);
const batches = await Promise.all(researchGroups.map(categories => research(categories, today, key)));
const { next, updates } = applyUpdates(catalog, batches, today);

if (updates.length) {
  const target = new URL('../dist/catalog.js', import.meta.url);
  const temporary = new URL('../dist/.catalog-refresh.tmp', import.meta.url);
  await writeFile(temporary, renderCatalog(next));
  await rename(temporary, target);
}
console.log(updates.length ? `Validated ${updates.length} source-backed catalog changes.` : 'No source-backed catalog changes found.');
if (process.env.GITHUB_STEP_SUMMARY) {
  const strip = value => String(value).replace(/[\r\n]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines = updates.map(({ name, reason, source, adoptionSource }) => {
    const adoption = adoptionSource ? ` · Adoption <${encodeURI(adoptionSource)}>` : '';
    return `- ${strip(name)}. ${strip(reason)} <${encodeURI(source)}>${adoption}`;
  });
  const summary = lines.length ? lines : ['No source-backed changes found.'];
  await appendFile(process.env.GITHUB_STEP_SUMMARY, ['### Catalog refresh', ...summary, ''].join('\n'));
}
