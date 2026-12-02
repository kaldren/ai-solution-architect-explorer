import { daysBefore, ecosystems, limits, reviewStart, sectionColors, sectionGlyphs, toolFields } from './catalog.mjs';

export const model = 'gpt-6.2-sol';
export const reasoningEffort = 'high';

// Related sections are researched together. Sections added later are paired in catalog order.
const affinityGroups = [
  ['agents', 'mcp'],
  ['vectors', 'rag'],
  ['eval', 'observe'],
  ['models', 'cloud'],
  ['security', 'governance'],
];

export function researchGroups(sectionIds) {
  const remaining = new Set(sectionIds);
  const groups = [];
  for (const pair of affinityGroups) {
    const group = pair.filter(id => remaining.has(id));
    group.forEach(id => remaining.delete(id));
    if (group.length) groups.push(group);
  }
  const rest = sectionIds.filter(id => remaining.has(id));
  for (let index = 0; index < rest.length; index += 2) groups.push(rest.slice(index, index + 2));
  return groups;
}

const text = { type: 'string' };
const nullableText = { type: ['string', 'null'] };
const nullableChoice = values => ({ anyOf: [{ type: 'string', enum: values }, { type: 'null' }] });

function candidateSchema(sectionIds = null) {
  const properties = Object.fromEntries(toolFields.map(field => [field, text]));
  properties.ecosystem = { type: 'string', enum: ecosystems };
  if (sectionIds) properties.category = { type: 'string', enum: sectionIds };
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      action: { type: 'string', enum: ['upsert', 'retire', 'remove'] },
      id: text,
      source: text,
      sourceDate: nullableText,
      adoptionSource: nullableText,
      successorId: nullableText,
      fields: { type: ['object', 'null'], additionalProperties: false, properties, required: toolFields },
      reason: text,
    },
    required: ['action', 'id', 'source', 'sourceDate', 'adoptionSource', 'successorId', 'fields', 'reason'],
  };
}

function objectSchema(properties) {
  return { type: 'object', additionalProperties: false, properties, required: Object.keys(properties) };
}

export function toolReviewFormat(sectionIds) {
  return {
    type: 'json_schema',
    name: 'tool_review',
    strict: true,
    schema: objectSchema({ candidates: { type: 'array', items: candidateSchema(sectionIds) } }),
  };
}

export function sectionReviewFormat() {
  const change = objectSchema({
    action: { type: 'string', enum: ['add', 'rename', 'retire'] },
    id: text,
    source: text,
    sourceDate: nullableText,
    name: nullableText,
    glyph: nullableChoice(Object.keys(sectionGlyphs)),
    color: nullableChoice(sectionColors),
    relocations: { type: 'array', items: objectSchema({ toolId: text, category: text }) },
    newTools: { type: 'array', items: candidateSchema() },
    reason: text,
  });
  return {
    type: 'json_schema',
    name: 'section_review',
    strict: true,
    schema: objectSchema({ sectionChanges: { type: 'array', items: change } }),
  };
}

function roleLabels(state) {
  return [...new Set(state.tools.map(tool => tool.role))].sort();
}

function formerNames(state) {
  return state.namingNotes.map(([former, current]) => ({ former, current }));
}

export function sectionReviewInput(run) {
  const { state, today } = run;
  const cooldownStart = daysBefore(today, limits.sectionCooldownDays);
  return {
    task: 'section-review',
    reviewDate: today,
    lastCatalogUpdate: state.updatedOn,
    limits: {
      maxSectionChanges: limits.maxSectionChanges,
      maxSections: limits.maxSections,
      minEntriesPerSection: limits.minEntriesPerSection,
      maxNewEntriesPerSection: limits.maxNewEntriesPerSection,
    },
    allowedGlyphs: Object.keys(sectionGlyphs),
    allowedColors: sectionColors,
    allowedEcosystems: ecosystems,
    roleLabels: roleLabels(state),
    sections: state.categories.map(section => ({
      ...section,
      entries: state.tools.filter(tool => tool.category === section.id)
        .map(({ id, name, ecosystem, role, summary }) => ({ id, name, ecosystem, role, summary })),
    })),
    formerNames: formerNames(state),
    recentSectionChanges: Object.entries(run.reviewEvidence)
      .filter(([key, value]) => key.startsWith('section:') && value?.appliedOn > cooldownStart)
      .map(([key, value]) => ({ id: key.slice('section:'.length), changedOn: value.appliedOn })),
  };
}

export function toolReviewInput(run, sectionIds) {
  const { state, today } = run;
  const inScope = tool => sectionIds.includes(tool.category);
  const tools = state.tools.filter(inScope);
  const ids = new Set(tools.map(tool => tool.id));
  return {
    task: 'tool-review',
    reviewDate: today,
    lastCatalogUpdate: state.updatedOn,
    lookbackFromInclusive: reviewStart(today),
    maxCandidates: limits.maxCandidatesPerGroup,
    allowedEcosystems: ecosystems,
    sections: state.categories.filter(section => sectionIds.includes(section.id)).map(({ id, name }) => ({ id, name })),
    tools,
    entriesChangedThisRun: [...run.changed].filter(id => ids.has(id)),
    lastAppliedEvidence: Object.fromEntries(tools.filter(tool => Object.hasOwn(run.reviewEvidence, tool.id))
      .map(tool => [tool.id, run.reviewEvidence[tool.id]])),
    roleLabels: roleLabels(state),
    entriesInOtherSections: state.tools.filter(tool => !inScope(tool))
      .map(({ id, name, category, role, aliases }) => ({ id, name, category, role, aliases })),
    formerNames: formerNames(state),
    cloudMapRows: state.cloudMap.filter(([, ...cells]) => cells.some(cell => ids.has(cell)))
      .map(([decision, azure, aws, googleCloud]) => ({ decision, azure, aws, googleCloud })),
  };
}

export function requestBody(instructions, input, format, effort = reasoningEffort) {
  return {
    model,
    reasoning: { effort },
    instructions,
    input: JSON.stringify(input),
    tools: [{ type: 'web_search' }],
    tool_choice: 'required',
    include: ['web_search_call.action.sources'],
    text: { format },
  };
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Research requests are large, so a few at a time stay within the account's tokens-per-minute limit.
export const researchConcurrency = 2;

export async function mapWithConcurrency(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      try {
        results[index] = { status: 'fulfilled', value: await task(items[index], index) };
      } catch (reason) {
        results[index] = { status: 'rejected', reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

class RateLimited extends Error {}

// Background mode avoids HTTP timeouts on long reasoning and search runs. It requires stored responses.
// A request that fails on the rate limit is started again after an increasing wait.
export async function runResponse(body, options) {
  const { rateLimitRetries = 3, rateLimitDelayMs = 60000, onRetry = () => {} } = options;
  for (let attempt = 0; ; attempt++) {
    try {
      return await runOnce(body, options);
    } catch (error) {
      if (!(error instanceof RateLimited) || attempt >= rateLimitRetries) throw error;
      const wait = rateLimitDelayMs * 2 ** attempt;
      onRetry(wait);
      await sleep(wait);
    }
  }
}

async function runOnce(body, {
  key, label, fetchImpl = fetch, baseUrl = 'https://api.openai.com/v1',
  pollMs = 15000, retryMs = 5000, deadlineMs = 25 * 60 * 1000, attempts = 3,
}) {
  async function request(method, path, payload) {
    for (let attempt = 1; ; attempt++) {
      let response;
      try {
        response = await fetchImpl(baseUrl + path, {
          method,
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: payload ? JSON.stringify(payload) : undefined,
          signal: AbortSignal.timeout(90000),
        });
      } catch (error) {
        if (attempt < attempts) {
          await sleep(retryMs * attempt);
          continue;
        }
        throw new Error(`OpenAI request failed for ${label} (${error.name})`);
      }
      if (response.ok) return response.json();
      if ((response.status === 429 || response.status >= 500) && attempt < attempts) {
        await sleep(retryMs * attempt);
        continue;
      }
      const detail = await response.json().catch(() => null);
      const Failure = response.status === 429 ? RateLimited : Error;
      throw new Failure(`OpenAI Responses API returned ${response.status} for ${label} (${detail?.error?.code ?? 'unspecified'})`);
    }
  }

  let result = await request('POST', '/responses', { ...body, background: true, store: true });
  const deadline = Date.now() + deadlineMs;
  const query = '?' + new URLSearchParams(body.include.map(item => ['include[]', item]));
  while (result.status === 'queued' || result.status === 'in_progress') {
    if (Date.now() > deadline) {
      await request('POST', `/responses/${encodeURIComponent(result.id)}/cancel`).catch(() => {});
      throw new Error(`Research for ${label} did not finish within ${Math.round(deadlineMs / 60000)} minutes`);
    }
    await sleep(pollMs);
    result = await request('GET', `/responses/${encodeURIComponent(result.id)}${query}`);
  }
  if (result.status !== 'completed') {
    const why = result.error?.code ?? result.incomplete_details?.reason ?? 'unspecified';
    const Failure = why === 'rate_limit_exceeded' ? RateLimited : Error;
    throw new Failure(`Research for ${label} ended as ${result.status} (${why})`);
  }
  if (!result.output?.some(item => item.type === 'web_search_call' && item.status === 'completed')) {
    throw new Error(`Research for ${label} finished without a completed web search`);
  }
  return result;
}

export function extractSourceUrls(response) {
  const sources = new Set();
  for (const item of response.output ?? []) {
    if (item.type === 'web_search_call') {
      for (const source of item.action?.sources ?? []) {
        if (typeof source.url === 'string') sources.add(source.url);
      }
      // Pages the search tool opened directly.
      if (typeof item.action?.url === 'string') sources.add(item.action.url);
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

export function parseOutput(response, label) {
  const parts = (response.output ?? []).flatMap(item => item.type === 'message' ? item.content ?? [] : []);
  const refusal = parts.find(part => part.type === 'refusal');
  if (refusal) throw new Error(`The model declined the ${label} review`);
  const output = parts.filter(part => part.type === 'output_text').map(part => part.text).join('');
  try {
    return JSON.parse(output);
  } catch {
    throw new Error(`The ${label} review did not return valid JSON`);
  }
}

const kindLabels = {
  'add-section': 'New section', 'rename-section': 'Renamed section', 'retire-section': 'Retired section',
  added: 'Added', updated: 'Updated', renamed: 'Renamed', retired: 'Retired', removed: 'Removed',
};

export function plain(value) {
  return String(value).replace(/[\r\n]+/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function link(label, url) {
  const safe = String(url).replace(/[\s()<>[\]]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
  return `[${label}](${safe})`;
}

export function summarize({ updates, rejected, skipped, failures, dryRun, today }) {
  const lines = [`### Catalog refresh for ${today}${dryRun ? ' (dry run: nothing was committed)' : ''}`, ''];
  lines.push(updates.length ? `#### ${updates.length} accepted ${updates.length === 1 ? 'change' : 'changes'}` : 'No source-backed changes were accepted.');
  for (const update of updates) {
    let subject = update.name;
    if (update.kind === 'renamed') subject = `${update.formerName} → ${update.name}`;
    if (update.kind === 'updated') subject += ` (${update.changedFields.join(', ')})`;
    if (update.successor) subject += ` (successor: ${update.successor})`;
    const moved = update.moved?.length ? ` Moved: ${plain(update.moved.join(', '))}.` : '';
    const adoption = update.adoptionSource ? ' · ' + link('adoption', update.adoptionSource) : '';
    lines.push(`- **${kindLabels[update.kind] ?? update.kind}** ${plain(subject)}. ${plain(update.reason)}${moved} ${link('Source', update.source)}${adoption}`);
  }
  const list = (title, items, describe) => {
    if (!items.length) return;
    lines.push('', `#### ${title}`);
    for (const item of items) lines.push(`- ${describe(item)}`);
  };
  list('Rejected proposals', rejected, item => `\`${plain(item.id)}\`: ${plain(item.message)}`);
  list('Skipped proposals', skipped, item => `\`${plain(item.id)}\`: ${plain(item.message)}`);
  list('Research failures', failures, item => `${plain(item.label)}: ${plain(item.message)}`);
  const entries = updates.filter(update => update.entry).map(update => update.entry);
  if (entries.length) {
    lines.push('', '<details><summary>Proposed entries</summary>', '', '```json', JSON.stringify(entries, null, 2).replace(/`/g, "'"), '```', '', '</details>');
  }
  return lines.join('\n') + '\n';
}
