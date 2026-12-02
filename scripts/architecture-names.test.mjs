import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  acceptNameChanges, nameCheckFormat, nameCheckInput, refreshServiceNames, renameInFiles, serviceNames, summarizeServiceNames,
} from './architecture-names.mjs';
import { variantIds } from './architectures.mjs';

// Fixtures stand in for dist/architectures.js, so a legitimate refresh can never fail these tests.
const prompt = await readFile(new URL('./service-names-prompt.md', import.meta.url), 'utf8');
const today = '2027-01-01';
const docs = 'https://learn.microsoft.com/en-us/azure/architecture/';
const renameSource = 'https://learn.microsoft.com/en-us/azure/frontdoor/front-door-overview';
const notes = ['First note.', 'Second note.'];
const services = {
  azure: [['edge', 'Azure Front Door and Azure Web Application Firewall'], ['agent', 'Foundry Agent Service', 'foundry-agent'], ['index', 'Foundry IQ (Azure AI Search)', 'foundry-iq']],
  aws: [['edge', 'Amazon CloudFront'], ['agent', 'Amazon Bedrock AgentCore Runtime', 'agentcore'], ['index', 'Amazon Bedrock Knowledge Bases']],
  gcp: [['edge', 'Cloud Armor'], ['agent', 'Agent Runtime'], ['index', 'Vector Search']],
};
const data = {
  variants: variantIds.map(id => ({ id, name: id.toUpperCase() })),
  architectures: [{
    id: 'test-chatbot', name: 'Test chatbot', summary: 'A test.', scenario: 'A test scenario.',
    components: [
      { id: 'edge', name: 'Edge firewall', role: 'Blocks abusive traffic.' },
      { id: 'agent', name: 'Agent', role: 'Answers questions.' },
      { id: 'index', name: 'Search index', role: 'Grounds answers.' },
    ],
    variants: Object.fromEntries(variantIds.map(id => [id, {
      title: `Test chatbot (${id})`, summary: id === 'azure' ? 'Azure Front Door guards the agent.' : 'A test variant.',
      figure: 'Requests flow left to right.', diagram: `diagrams/test-chatbot/${id}.svg`,
      steps: ['One.', 'Two.', 'Three.', 'Four.'], security: notes, reliability: notes, cost: notes, caution: 'Watch the quota.',
      learnMore: [{ label: 'Docs', url: docs, note: 'Reference.' }, { label: 'More docs', url: docs, note: 'Guide.' }],
      ...(id === 'generic' ? {} : {
        services: services[id].map(([component, name, tool]) => ({ component, name, role: 'Does its job.', docs, ...(tool ? { tool } : {}) })),
      }),
    }])),
  }],
};
const svg = (id, label, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 200" role="img" aria-labelledby="test-chatbot-${id}-title">
  <title id="test-chatbot-${id}-title">${title}</title>
  <g class="node node--check"><rect x="10" y="10" width="110" height="60" rx="8"/><text class="node-label" x="65" y="31">${label}</text><text class="node-sub" x="65" y="51">waf</text></g>
</svg>`;
const files = () => ({
  'architectures.js': `export const variants = ${JSON.stringify(data.variants)};\nexport const architectures = ${JSON.stringify(data.architectures)};\n`,
  ...Object.fromEntries(variantIds.map(id => [`diagrams/test-chatbot/${id}.svg`,
    id === 'azure' ? svg(id, 'Azure Front Door', 'Test chatbot on Azure: Azure Front Door guards the Foundry Agent Service agent.') : svg(id, 'Edge', `Test chatbot (${id}).`)])),
});
const catalog = { tools: [
  { id: 'foundry-agent', name: 'Foundry Agent Service' },
  { id: 'foundry-iq', name: 'Foundry IQ (Azure AI Search)' },
  { id: 'agentcore', name: 'Amazon Bedrock AgentCore Runtime' },
] };
const rename = (former, current, extra = {}) => ({ former, kind: 'rename', current, source: renameSource, sourceDate: '2026-12-01', reason: 'The publisher renamed it.', ...extra });

test('the name check covers provider services the catalog does not, splitting paired names', () => {
  assert.deepEqual(serviceNames(data.architectures, catalog.tools.map(tool => tool.name)), [
    'Agent Runtime', 'Amazon Bedrock Knowledge Bases', 'Amazon CloudFront', 'Azure Front Door',
    'Azure Web Application Firewall', 'Cloud Armor', 'Vector Search',
  ]);
});

test('the prompt explains every input field and the response format is strict', () => {
  const input = nameCheckInput(['Cloud Armor'], today);
  for (const key of Object.keys(input)) assert.match(prompt, new RegExp('`' + key + '`'), `prompt does not mention ${key}`);
  assert.match(prompt, /`service-name-check`/);
  const format = nameCheckFormat();
  assert.equal(format.strict, true);
  const item = format.schema.properties.changes.items;
  assert.equal(item.additionalProperties, false);
  assert.deepEqual([...item.required].sort(), Object.keys(item.properties).sort());
});

test('only renames and retirements backed by a returned publisher page are accepted', () => {
  const names = ['Azure Front Door', 'Cloud Armor', 'Vector Search', 'Agent Runtime'];
  const result = acceptNameChanges([
    rename('Azure Front Door', 'Azure Edge Door'),
    { ...rename('Cloud Armor', null), kind: 'retire' },
    rename('Unknown Service', 'Something'),
    rename('Vector Search', 'Vector Index', { source: 'https://learn.microsoft.com/en-us/azure/not-searched' }),
    rename('Agent Runtime', "Agent's Runtime"),
  ], names, [renameSource], today);
  assert.deepEqual(result.renames.map(item => `${item.former} → ${item.current}`), ['Azure Front Door → Azure Edge Door']);
  assert.deepEqual(result.retirements.map(item => item.name), ['Cloud Armor']);
  assert.deepEqual(result.rejected.map(item => item.message), [
    'Unknown or repeated service name', 'The source was not returned by search', 'Invalid new name',
  ]);
  const unofficial = acceptNameChanges([rename('Cloud Armor', 'Cloud Shield', { source: 'https://example.com/news' })], names, ['https://example.com/news'], today);
  assert.match(unofficial.rejected[0].message, /publisher/);
  const future = acceptNameChanges([rename('Cloud Armor', 'Cloud Shield', { sourceDate: '2027-02-01' })], names, [renameSource], today);
  assert.match(future.rejected[0].message, /source date/);
});

test('renames replace whole phrases, longest names first, and leave labels that would not fit', () => {
  const input = { ...files(), 'architectures.js': "a: 'Amazon Bedrock Guardrails', b: 'Amazon Bedrock', c: 'Amazon Bedrockish'" };
  const result = renameInFiles(input, [
    { former: 'Amazon Bedrock', current: 'Amazon Foundry', source: renameSource, reason: 'Renamed.', origin: 'catalog' },
    { former: 'Amazon Bedrock Guardrails', current: 'Amazon Safety', source: renameSource, reason: 'Renamed.', origin: 'catalog' },
    { former: 'Azure Front Door', current: 'Azure Global Edge Gateway', source: renameSource, reason: 'Renamed.', origin: 'name check' },
  ]);
  assert.equal(result.files['architectures.js'], "a: 'Amazon Safety', b: 'Amazon Foundry', c: 'Amazon Bedrockish'");
  const diagram = result.files['diagrams/test-chatbot/azure.svg'];
  assert.match(diagram, /<title[^>]*>Test chatbot on Azure: Azure Global Edge Gateway guards/);
  assert.match(diagram, /class="node-label"[^>]*>Azure Front Door</);
  assert.match(result.notes[0], /would not fit/);
});

test('a diagram that still shows the short form of a renamed service is flagged for a hand edit', () => {
  const input = files();
  input['diagrams/test-chatbot/azure.svg'] = svg('azure', 'Front Door', 'Test chatbot on Azure: Azure Front Door guards the agent.');
  const result = renameInFiles(input, [{ former: 'Azure Front Door', current: 'Azure Edge Door', source: renameSource, reason: 'Renamed.', origin: 'name check' }]);
  assert.match(result.files['diagrams/test-chatbot/azure.svg'], /Azure Edge Door guards/);
  assert.match(result.files['diagrams/test-chatbot/azure.svg'], /class="node-label"[^>]*>Front Door</);
  assert.deepEqual(result.notes, ['diagrams/test-chatbot/azure.svg still shows “Front Door”, the short form of Azure Front Door. Update the diagram by hand if the short name changed too.']);
});

test('a refresh replays catalog renames, applies checked renames and reports retired services', async () => {
  const input = files();
  let checked;
  const result = await refreshServiceNames({
    files: input, today,
    catalog: { tools: [...catalog.tools.filter(tool => tool.id !== 'agentcore'), { id: 'foundry-agent', name: 'Foundry Agents' }] },
    catalogUpdates: [
      { kind: 'renamed', id: 'foundry-agent', formerName: 'Foundry Agent Service', name: 'Foundry Agents', source: renameSource, reason: 'Renamed.' },
      { kind: 'retired', id: 'agentcore', name: 'Amazon Bedrock AgentCore Runtime', source: renameSource, reason: 'Retired.' },
    ],
    check: async names => {
      checked = names;
      return { output: { changes: [rename('Cloud Armor', 'Cloud Shield')] }, sources: [renameSource] };
    },
  });
  assert.ok(!checked.includes('Foundry Agents') && checked.includes('Cloud Armor'));
  assert.deepEqual(result.applied.map(item => `${item.former} → ${item.current} (${item.origin})`), [
    'Foundry Agent Service → Foundry Agents (catalog)', 'Cloud Armor → Cloud Shield (name check)',
  ]);
  assert.match(result.files['architectures.js'], /"name":"Foundry Agents"/);
  assert.match(result.files['architectures.js'], /"name":"Cloud Shield"/);
  assert.match(result.files['diagrams/test-chatbot/azure.svg'], /guards the Foundry Agents agent/);
  assert.deepEqual(result.retirements.map(item => item.name), ['Amazon Bedrock AgentCore Runtime']);
  assert.deepEqual(result.failures, []);
  assert.match(summarizeServiceNames(result, false), /Cloud Armor → Cloud Shield, 1 place \(name check\)/);
});

test('a rename that breaks the architecture rules is reverted, and a failed check changes nothing', async () => {
  const input = files();
  const tooLong = 'Azure Front Door Premium Global Edge Delivery Platform Service';
  const reverted = await refreshServiceNames({
    files: input, today, catalog, catalogUpdates: [],
    check: async () => ({ output: { changes: [rename('Azure Front Door', tooLong)] }, sources: [renameSource] }),
  });
  assert.deepEqual(reverted.files, input);
  assert.deepEqual(reverted.applied, []);
  assert.match(reverted.failures[0], /Reverted Azure Front Door → .*Service name/);
  const failed = await refreshServiceNames({
    files: input, today, catalog, catalogUpdates: [], check: async () => { throw new Error('rate limited'); },
  });
  assert.deepEqual(failed.files, input);
  assert.deepEqual(failed.failures, ['Service name check: rate limited']);
});
