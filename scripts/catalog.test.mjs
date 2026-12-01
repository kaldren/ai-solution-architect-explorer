import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyUpdates, isOfficialDomain, reviewStart, toolFields } from './catalog.mjs';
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
  const staleEdit = { ...rename, fields: { ...fields, summary: 'Updated usage guidance.' }, sourceDate: '2026-01-01' };
  assert.throws(() => applyUpdates(seed, batch([staleEdit]), today), /Unusable source date/);
  assert.throws(() => applyUpdates(seed, batch([{ ...rename, fields: { ...rename.fields, docs: 'https://learn.microsoft.com/different' } }]), today), /New docs were not returned/);
  assert.equal(isOfficialDomain('https://learn.microsoft.com.example.com/'), false);
  assert.equal(isOfficialDomain('http://learn.microsoft.com/'), false);
});

test('the overlapping review catches a change older than the last catalog commit', () => {
  const change = { ...rename, sourceDate: '2026-11-28', fields: { ...fields, strength: 'Verified additional capability.' } };
  assert.equal(reviewStart(today), '2026-09-03');
  const result = applyUpdates(seed, batch([change]), today);
  assert.equal(result.updates.length, 1);
  assert.equal(result.next.tools[0].strength, change.fields.strength);
});

test('already applied or older evidence cannot churn or revert an updated card', () => {
  const first = applyUpdates(seed, batch([rename]), today).next;
  const repeated = { ...rename, fields: { ...rename.fields, summary: 'Unsubstantiated rewriting.' } };
  const stale = { ...rename, fields, sourceDate: '2026-12-20' };
  for (const change of [repeated, stale]) {
    const result = applyUpdates(first, batch([change]), '2027-02-01');
    assert.deepEqual(result.next, first);
    assert.deepEqual(result.updates, []);
  }
});

test('an established alternative from a new publisher needs independent adoption evidence', () => {
  const docs = 'https://docs.proven-tool.org/guide';
  const releases = 'https://proven-tool.org/releases';
  const adoptionSource = 'https://engineering.production-user.org/technology-report';
  const add = {
    ...rename, id: 'tool-for-testing', fields: { ...fields, name: 'Sourced test entry', docs },
    source: releases, sourceDate: null, adoptionSource,
  };
  const sources = [docs, releases, adoptionSource];
  const result = applyUpdates(seed, batch([add], sources), today);
  assert.equal(result.next.tools.at(-1).id, add.id);
  assert.equal(result.updates[0].adoptionSource, adoptionSource);
  assert.throws(() => applyUpdates(seed, batch([{ ...add, fields: { ...add.fields, ecosystem: 'Unknown' } }], sources), today), /Unknown ecosystem/);
  assert.throws(() => applyUpdates(seed, batch([{ ...add, adoptionSource: null }], sources), today), /requires a returned adoption source/);
  assert.throws(() => applyUpdates(seed, batch([{ ...add, adoptionSource }], [docs, releases]), today), /requires a returned adoption source/);
  assert.throws(() => applyUpdates(seed, batch([{ ...add, adoptionSource: docs }], sources), today), /independent adoption evidence/);
  assert.throws(() => applyUpdates(seed, batch([{ ...add, source: adoptionSource }], sources), today), /publisher evidence must match/);

  const former = { ...seed, namingNotes: [['Sourced test entry', 'Renamed tool', docs]] };
  assert.throws(() => applyUpdates(former, batch([add], sources), today), /Existing former name/);
});

test('a retirement cannot leave a category with fewer than two tools', () => {
  const retire = { ...rename, id: 'test-alternative', action: 'retire', fields: null, successorId: null };
  assert.throws(() => applyUpdates(seed, batch([retire]), today), /needs at least two tools/);
});

test('a removed preview is cleared from the cloud map without claiming it was retired', () => {
  const withSpare = { ...seed, tools: [...seed.tools, { ...agent, id: 'test-spare', name: 'Test spare', ecosystem: 'AWS' }] };
  const remove = { ...rename, action: 'remove', fields: null, successorId: null };
  const result = applyUpdates(withSpare, batch([remove]), today);
  assert.equal(result.next.cloudMap[0][1], 'No listed alternative');
  assert.equal(result.next.tools.length, 2);
  assert.deepEqual(result.next.namingNotes, []);
  assert.throws(() => applyUpdates(withSpare, batch([{ ...remove, successorId: 'test-spare' }]), today), /Cloud mapping/);
});

test('Pages must report the specifically approved visibility', () => {
  assert.doesNotThrow(() => verifyVisibility({ public: false }));
  assert.throws(() => verifyVisibility({ public: true }), /is public/);
  assert.throws(() => verifyVisibility({}), /did not report visibility/);
  assert.throws(() => verifyVisibility({ public: false }, 'public'), /is private/);
  assert.doesNotThrow(() => verifyVisibility({ public: true }, 'public'));
});
