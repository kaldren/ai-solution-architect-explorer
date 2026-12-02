import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDiagram, diagramPath, validateArchitectures, variantIds } from './architectures.mjs';

const docs = 'https://learn.microsoft.com/en-us/azure/architecture/';
const notes = ['First note.', 'Second note.'];
const components = [
  { id: 'edge', name: 'Edge firewall', role: 'Blocks abusive traffic.' },
  { id: 'agent', name: 'Agent', role: 'Answers questions.', examples: ['langgraph'] },
  { id: 'index', name: 'Search index', role: 'Grounds answers.' },
];
const variant = id => ({
  title: `Test chatbot (${id})`, summary: 'A test variant.', figure: 'Requests flow left to right.',
  diagram: diagramPath('test-chatbot', id), steps: ['One.', 'Two.', 'Three.', 'Four.'],
  security: notes, reliability: notes, cost: notes, caution: 'Watch the quota.',
  learnMore: [{ label: 'Docs', url: docs, note: 'Reference.' }, { label: 'More docs', url: docs, note: 'Guide.' }],
  ...(id === 'generic' ? {} : {
    services: components.map(component => ({ component: component.id, name: `${id} ${component.name}`, role: 'Does its job.', docs })),
  }),
});
const data = () => ({
  variants: variantIds.map(id => ({ id, name: id.toUpperCase() })),
  architectures: [{
    id: 'test-chatbot', name: 'Test chatbot', summary: 'A test.', scenario: 'A test scenario.', components,
    variants: Object.fromEntries(variantIds.map(id => [id, variant(id)])),
  }],
});
const toolIds = ['langgraph', 'foundry'];
const svg = slug => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 200" role="img" aria-labelledby="${slug}-title">
  <title id="${slug}-title">Test chatbot: a visitor reaches the agent.</title>
  <g class="node node--agent"><rect x="10" y="10" width="92" height="60" rx="8"/><text class="node-label" x="56" y="31">Agent</text></g>
</svg>`;

test('a complete architecture validates and lists one diagram per variant', () => {
  const { warnings, diagrams } = validateArchitectures(data(), toolIds);
  assert.deepEqual(warnings, []);
  assert.deepEqual(diagrams.map(diagram => diagram.path), variantIds.map(id => `diagrams/test-chatbot/${id}.svg`));
});

test('every provider variant is required', () => {
  const input = data();
  delete input.architectures[0].variants.aws;
  assert.throws(() => validateArchitectures(input, toolIds), /needs exactly the variants/);
});

test('a service must map to a known component, and every component needs a service', () => {
  const unknown = data();
  unknown.architectures[0].variants.azure.services[0].component = 'cdn';
  assert.throws(() => validateArchitectures(unknown, toolIds), /Unknown component cdn/);
  const missing = data();
  missing.architectures[0].variants.gcp.services = missing.architectures[0].variants.gcp.services.filter(service => service.component !== 'index');
  assert.throws(() => validateArchitectures(missing, toolIds), /maps no service to component index/);
});

test('a catalog ID the refresh retired only warns', () => {
  const input = data();
  input.architectures[0].variants.azure.services[1].tool = 'retired-tool';
  const { warnings } = validateArchitectures(input, toolIds);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /retired-tool, which is no longer in the catalog/);
});

test('links must use HTTPS', () => {
  const input = data();
  input.architectures[0].variants.aws.services[0].docs = 'http://example.com/docs';
  assert.throws(() => validateArchitectures(input, toolIds), /must use HTTPS/);
});

test('diagrams follow the patterns diagram rules', () => {
  const slug = 'test-chatbot-azure';
  assert.doesNotThrow(() => checkDiagram(svg(slug), slug));
  assert.throws(() => checkDiagram(svg(slug).replace('<rect ', '<rect fill="#ff0000" '), slug), /must not set colors/);
  assert.throws(() => checkDiagram(svg(slug).replace('viewBox=', 'width="720" viewBox='), slug), /leave width and height off/);
  assert.throws(() => checkDiagram(svg(slug).replace('node--agent', 'node--robot'), slug), /unknown node kind/);
  assert.throws(() => checkDiagram(svg(slug), 'other-slug'), /aria-labelledby="other-slug-title"/);
});
