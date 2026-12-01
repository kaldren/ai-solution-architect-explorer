import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyUpdates, isOfficialDomain, toolFields } from './catalog.mjs';
import { verifyVisibility } from './pages-visibility.mjs';

const today = '2027-01-01';
const sourceDate = '2026-12-29';
const source = 'https://learn.microsoft.com/en-us/agent-framework/overview/';
const agent = {
  id: 'test-agent', name: 'Test agent', category: 'agents', ecosystem: 'Microsoft',
  role: 'Orchestration', summary: 'A tool for workflows.', fit: 'Process orchestration.',
  strength: 'Explicit workflows.', tradeoff: 'Requires configuring workflows.', docs: source, aliases: '',
};
const seed = {
  updatedOn: '2026-11-30',
  categories: [{ id: 'agents' }],
  tools: [
    agent,
    { ...agent, id: 'test-alternative', name: 'Test alternative' },
  ],
  cloudMap: [['Agent workflow', agent.id, 'Test AWS service', 'Test Google service']],
  namingNotes: [],
};
const fields = Object.fromEntries(toolFields.map(field => [field, agent[field]]));
const rename = {
  action: 'upsert', id: agent.id, fields: { ...fields, name: agent.name + ' Test' },
  source, sourceDate, reason: 'Fixture for a documented rename.', successorId: null,
};
const batch = (candidates, sources = [source]) => [{ categories: ['agents'], candidates, sources }];

test('no change preserves the catalog and its edition', () => {
  const result = applyUpdates(seed, batch([]), today);
  assert.deepEqual(result.next, seed);
  assert.deepEqual(result.updates, []);
});

test('a sourced rename keeps the ID, search alias, naming note and cloud entry', () => {
  const result = applyUpdates(seed, batch([rename]), today);
  assert.equal(result.next.updatedOn, today);
  assert.deepEqual(result.next.cloudMap, seed.cloudMap);
  assert.ok(result.next.tools.find(tool => tool.id === agent.id).aliases.includes(agent.name));
  assert.deepEqual(result.next.namingNotes.at(-1), [agent.name, rename.fields.name, source]);
});

test('rejects unknown sources, future and stale source dates, and unreturned docs', () => {
  assert.throws(() => applyUpdates(seed, batch([rename], []), today), /Source was not returned/);
  assert.throws(() => applyUpdates(seed, batch([{ ...rename, sourceDate: '2027-02-01' }]), today), /Unusable source date/);
  assert.throws(() => applyUpdates(seed, batch([{ ...rename, sourceDate: '2026-11-30' }]), today), /Unusable source date/);
  assert.throws(() => applyUpdates(seed, batch([{ ...rename, fields: { ...rename.fields, docs: 'https://learn.microsoft.com/different' } }]), today), /New docs were not returned/);
  assert.equal(isOfficialDomain('https://learn.microsoft.com.example.com/'), false);
  assert.equal(isOfficialDomain('http://learn.microsoft.com/'), false);
});

test('a sourced new entry is appended and must stay in the catalog schema', () => {
  const add = { ...rename, id: 'tool-for-testing', fields: { ...fields, name: 'Sourced test entry' } };
  const result = applyUpdates(seed, batch([add]), today);
  assert.equal(result.next.tools.at(-1).id, add.id);
  assert.throws(() => applyUpdates(seed, batch([{ ...add, fields: { ...add.fields, ecosystem: 'Unknown' } }]), today), /Unknown ecosystem/);
});

test('retirement cannot leave a dangling cloud map tool', () => {
  const retire = { ...rename, action: 'retire', fields: null, successorId: null };
  assert.throws(() => applyUpdates(seed, batch([retire]), today), /Cloud mapping/);
});

test('Pages must report the specifically approved visibility', () => {
  assert.doesNotThrow(() => verifyVisibility({ public: false }));
  assert.throws(() => verifyVisibility({ public: true }), /is public/);
  assert.throws(() => verifyVisibility({}), /did not report visibility/);
  assert.throws(() => verifyVisibility({ public: false }, 'public'), /is private/);
  assert.doesNotThrow(() => verifyVisibility({ public: true }, 'public'));
});
