import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startRefresh } from './catalog.mjs';
import {
  extractSourceUrls, mapWithConcurrency, parseOutput, requestBody, researchGroups, runResponse,
  sectionReviewFormat, sectionReviewInput, summarize, toolReviewFormat, toolReviewInput,
} from './research.mjs';

// Tests use fixtures rather than dist/catalog.js, so a legitimate refresh can never fail them.
const prompt = await readFile(new URL('./catalog-curation-prompt.md', import.meta.url), 'utf8');
const today = '2027-01-01';
const entry = (id, name, category) => ({
  id, name, category, ecosystem: 'Microsoft', role: 'Orchestration', summary: 'A tool.', fit: 'A workload.',
  strength: 'A strength.', tradeoff: 'A trade-off.', docs: 'https://learn.microsoft.com/en-us/agent-framework/overview/', aliases: '',
});
const fixture = {
  updatedOn: '2026-11-30',
  categories: [
    { id: 'agents', name: 'Agent frameworks', glyph: 'agent', color: 'mint' },
    { id: 'mcp', name: 'MCP & interoperability', glyph: 'link', color: 'amber' },
    { id: 'eval', name: 'Evaluation', glyph: 'check', color: 'lilac' },
  ],
  tools: [
    entry('maf', 'Agent framework', 'agents'), entry('graph', 'Graph framework', 'agents'),
    entry('protocol', 'Tool protocol', 'mcp'), entry('gateway', 'Tool gateway', 'mcp'),
    entry('judge', 'Judge service', 'eval'), entry('suite', 'Test suite', 'eval'),
  ],
  cloudMap: [['Code-first agents', 'maf', 'AWS option', 'Google option'], ['Evaluation', 'judge', 'AWS option', 'Google option']],
  namingNotes: [['Old framework', 'Agent framework', 'https://learn.microsoft.com/en-us/agent-framework/overview/']],
};

test('related sections are researched together and new sections are still covered', () => {
  const current = ['agents', 'vectors', 'rag', 'eval', 'observe', 'models', 'mcp', 'security', 'governance', 'cloud'];
  assert.deepEqual(researchGroups(current), [['agents', 'mcp'], ['vectors', 'rag'], ['eval', 'observe'], ['models', 'cloud'], ['security', 'governance']]);
  assert.deepEqual(researchGroups([...current, 'patterns']).at(-1), ['patterns']);
  assert.deepEqual(researchGroups(['agents', 'patterns', 'vectors', 'gateways', 'memory']), [['agents'], ['vectors'], ['patterns', 'gateways'], ['memory']]);
});

function assertStrict(schema, path = 'schema') {
  if (schema.anyOf) return schema.anyOf.forEach((option, index) => assertStrict(option, `${path}.anyOf[${index}]`));
  const types = [schema.type].flat();
  if (types.includes('object')) {
    assert.equal(schema.additionalProperties, false, `${path} must forbid additional properties`);
    assert.deepEqual([...schema.required].sort(), Object.keys(schema.properties).sort(), `${path} must require every property`);
    for (const [key, value] of Object.entries(schema.properties)) assertStrict(value, `${path}.${key}`);
  }
  if (types.includes('array')) assertStrict(schema.items, `${path}[]`);
}

test('response formats satisfy strict structured output rules', () => {
  for (const format of [toolReviewFormat(['agents', 'mcp']), sectionReviewFormat()]) {
    assert.equal(format.strict, true);
    assertStrict(format.schema);
  }
  const candidate = toolReviewFormat(['agents', 'mcp']).schema.properties.candidates.items;
  assert.deepEqual(candidate.properties.fields.properties.category.enum, ['agents', 'mcp']);
});

test('every input field the prompt relies on is supplied', () => {
  const run = startRefresh(fixture, today);
  const sectionInput = sectionReviewInput(run);
  const toolInput = toolReviewInput(run, ['agents', 'mcp']);
  const expectations = [
    [sectionInput, ['task', 'reviewDate', 'allowedGlyphs', 'allowedColors', 'allowedEcosystems', 'roleLabels', 'sections', 'formerNames', 'recentSectionChanges']],
    [sectionInput.limits, ['maxSectionChanges', 'minEntriesPerSection', 'maxNewEntriesPerSection']],
    [toolInput, ['task', 'reviewDate', 'lookbackFromInclusive', 'maxCandidates', 'allowedEcosystems', 'tools', 'roleLabels',
      'entriesInOtherSections', 'formerNames', 'cloudMapRows', 'entriesChangedThisRun', 'lastAppliedEvidence']],
  ];
  for (const [input, keys] of expectations) {
    for (const key of keys) {
      assert.ok(Object.hasOwn(input, key), `input is missing ${key}`);
      if (key !== 'task' && key !== 'sections') assert.match(prompt, new RegExp('`(limits\\.)?' + key + '`'), `prompt does not mention ${key}`);
    }
  }
  assert.equal(sectionInput.task, 'section-review');
  assert.equal(toolInput.task, 'tool-review');
  assert.deepEqual(toolInput.tools.map(tool => tool.id), ['maf', 'graph', 'protocol', 'gateway']);
  assert.deepEqual(toolInput.entriesInOtherSections.map(tool => tool.id), ['judge', 'suite']);
  assert.deepEqual(toolInput.cloudMapRows, [{ decision: 'Code-first agents', azure: 'maf', aws: 'AWS option', googleCloud: 'Google option' }]);
  assert.deepEqual(sectionInput.sections.map(section => section.entries.length), [2, 2, 2]);
  assert.match(prompt, /`section-review`/);
  assert.match(prompt, /`tool-review`/);
});

function fakeApi(script) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, method: options.method, body: options.body && JSON.parse(options.body) });
    const next = script.shift();
    if (next instanceof Error) throw next;
    return { ok: next.status === 200, status: next.status, json: async () => next.body };
  };
  return { calls, fetchImpl };
}

const completed = {
  id: 'resp_1', status: 'completed',
  output: [
    { type: 'web_search_call', status: 'completed', action: { type: 'search', sources: [{ type: 'url', url: 'https://example.com/a' }] } },
    { type: 'web_search_call', status: 'completed', action: { type: 'open_page', url: 'https://example.com/b' } },
    { type: 'message', content: [{ type: 'output_text', text: '{"candidates":[]}', annotations: [{ type: 'url_citation', url: 'https://example.com/c' }] }] },
  ],
};
const options = { key: 'test', label: 'agents/mcp', pollMs: 1, retryMs: 1 };
const body = requestBody('Instructions', { task: 'tool-review' }, toolReviewFormat(['agents']));

test('research runs in background mode and polls until the response completes', async () => {
  const api = fakeApi([
    { status: 200, body: { id: 'resp_1', status: 'queued' } },
    { status: 429, body: { error: { code: 'rate_limit_exceeded' } } },
    { status: 200, body: { id: 'resp_1', status: 'in_progress' } },
    { status: 200, body: completed },
  ]);
  const result = await runResponse(body, { ...options, fetchImpl: api.fetchImpl });
  assert.equal(result.status, 'completed');
  assert.equal(api.calls[0].method, 'POST');
  assert.equal(api.calls[0].body.background, true);
  assert.equal(api.calls[0].body.store, true);
  assert.equal(api.calls[0].body.model, 'gpt-6.2-sol');
  assert.equal(api.calls[1].method, 'GET');
  assert.equal(api.calls[1].url, 'https://api.openai.com/v1/responses/resp_1?include%5B%5D=web_search_call.action.sources');
  assert.deepEqual(extractSourceUrls(result), ['https://example.com/a', 'https://example.com/b', 'https://example.com/c']);
  assert.deepEqual(parseOutput(result, 'agents/mcp'), { candidates: [] });
});

test('research that hits the rate limit is started again after a wait', async () => {
  const api = fakeApi([
    { status: 200, body: { id: 'resp_5', status: 'queued' } },
    { status: 200, body: { id: 'resp_5', status: 'failed', error: { code: 'rate_limit_exceeded' } } },
    { status: 429, body: { error: { code: 'rate_limit_exceeded' } } },
    { status: 429, body: { error: { code: 'rate_limit_exceeded' } } },
    { status: 429, body: { error: { code: 'rate_limit_exceeded' } } },
    { status: 200, body: { id: 'resp_6', status: 'in_progress' } },
    { status: 200, body: completed },
  ]);
  const waits = [];
  const result = await runResponse(body, { ...options, rateLimitDelayMs: 1, onRetry: wait => waits.push(wait), fetchImpl: api.fetchImpl });
  assert.equal(result.status, 'completed');
  assert.deepEqual(waits, [1, 2]);
  assert.deepEqual(api.calls.map(call => call.method), ['POST', 'GET', 'POST', 'POST', 'POST', 'POST', 'GET']);
  const stuck = fakeApi([{ status: 200, body: { id: 'resp_7', status: 'failed', error: { code: 'rate_limit_exceeded' } } }]);
  await assert.rejects(runResponse(body, { ...options, rateLimitRetries: 0, fetchImpl: stuck.fetchImpl }), /rate_limit_exceeded/);
});

test('research groups run a few at a time and keep their order', async () => {
  let active = 0;
  let peak = 0;
  const results = await mapWithConcurrency([30, 10, 20, 5, 15], 2, async (ms, index) => {
    active++;
    peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, ms));
    active--;
    if (index === 3) throw new Error('failed group');
    return index;
  });
  assert.equal(peak, 2);
  assert.deepEqual(results.map(result => result.status), ['fulfilled', 'fulfilled', 'fulfilled', 'rejected', 'fulfilled']);
  assert.deepEqual(results.filter(result => result.value !== undefined).map(result => result.value), [0, 1, 2, 4]);
});

test('failed, incomplete, unsearched and overdue research is reported', async () => {
  const failed = fakeApi([{ status: 200, body: { id: 'resp_2', status: 'failed', error: { code: 'server_error' } } }]);
  await assert.rejects(runResponse(body, { ...options, fetchImpl: failed.fetchImpl }), /ended as failed \(server_error\)/);
  const unsearched = fakeApi([{ status: 200, body: { id: 'resp_3', status: 'completed', output: [] } }]);
  await assert.rejects(runResponse(body, { ...options, fetchImpl: unsearched.fetchImpl }), /without a completed web search/);
  const denied = fakeApi([{ status: 401, body: { error: { code: 'invalid_api_key' } } }]);
  await assert.rejects(runResponse(body, { ...options, fetchImpl: denied.fetchImpl }), /401 for agents\/mcp \(invalid_api_key\)/);
  const slow = fakeApi([{ status: 200, body: { id: 'resp_4', status: 'queued' } }, { status: 200, body: { id: 'resp_4', status: 'cancelled' } }]);
  await assert.rejects(runResponse(body, { ...options, deadlineMs: -1, fetchImpl: slow.fetchImpl }), /did not finish/);
  assert.equal(slow.calls[1].url, 'https://api.openai.com/v1/responses/resp_4/cancel');
  assert.throws(() => parseOutput({ output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'No.' }] }] }, 'section'), /declined/);
  assert.throws(() => parseOutput({ output: [] }, 'section'), /valid JSON/);
});

test('the run summary lists accepted, rejected and failed work', () => {
  const summary = summarize({
    today, dryRun: true,
    updates: [
      { kind: 'add-section', name: 'Architecture patterns', moved: ['Test third'], reason: 'Distinct decision.', source: 'https://example.com/s' },
      { kind: 'updated', name: 'LangGraph', changedFields: ['tradeoff'], reason: 'GA <checkpointing>.', source: 'https://example.com/(x)', entry: { id: 'langgraph' } },
    ],
    rejected: [{ id: 'bad-tool', message: 'Source was not returned by search for bad-tool' }],
    skipped: [],
    failures: [{ label: 'vectors/rag review', message: 'did not finish' }],
  });
  assert.match(summary, /dry run: nothing was committed/);
  assert.match(summary, /\*\*New section\*\* Architecture patterns\. Distinct decision\. Moved: Test third\./);
  assert.match(summary, /LangGraph \(tradeoff\)\. GA &lt;checkpointing&gt;\./);
  assert.match(summary, /\[Source\]\(https:\/\/example\.com\/%28x%29\)/);
  assert.match(summary, /`bad-tool`: Source was not returned/);
  assert.match(summary, /vectors\/rag review: did not finish/);
  assert.match(summary, /<details><summary>Proposed entries/);
});
