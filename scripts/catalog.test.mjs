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
  categories: [{ id: 'agents', name: 'Agent frameworks', glyph: 'agent', color: 'mint' }],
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
  source, sourceDate, adoptionSource: null, reason: 'Fixture for a documented rename.', successorId: null,
};
const batch = (candidates, sources = [source]) => [{ categories: ['agents'], candidates, sources }];
const rejects = (result, pattern) => {
  assert.deepEqual(result.updates, []);
  assert.ok(result.rejected.some(item => pattern.test(item.message)), `Expected a rejection matching ${pattern}: ${JSON.stringify(result.rejected)}`);
};

test('no change preserves the catalog and its edition', () => {
  const result = applyUpdates(seed, batch([]), today);
  assert.deepEqual(result.next, seed);
  assert.deepEqual(result.updates, []);
});

test('a sourced rename keeps the ID, search alias, naming note and cloud entry', () => {
  const result = applyUpdates(seed, batch([rename]), today);
  assert.equal(result.next.updatedOn, today);
  assert.equal(result.updates[0].kind, 'renamed');
  assert.deepEqual(result.next.cloudMap, seed.cloudMap);
  assert.ok(result.next.tools.find(tool => tool.id === agent.id).aliases.includes(agent.name));
  assert.deepEqual(result.next.namingNotes.at(-1), [agent.name, rename.fields.name, source]);
});

test('rejects unknown sources, future and stale source dates, and unreturned docs', () => {
  rejects(applyUpdates(seed, batch([rename], []), today), /Source was not returned/);
  rejects(applyUpdates(seed, batch([{ ...rename, sourceDate: '2027-02-01' }]), today), /Unusable source date/);
  const staleEdit = { ...rename, fields: { ...fields, summary: 'Updated usage guidance.' }, sourceDate: '2026-01-01' };
  rejects(applyUpdates(seed, batch([staleEdit]), today), /Unusable source date/);
  rejects(applyUpdates(seed, batch([{ ...rename, fields: { ...rename.fields, docs: 'https://learn.microsoft.com/different' } }]), today), /New docs were not returned/);
  assert.equal(isOfficialDomain('https://learn.microsoft.com.example.com/'), false);
  assert.equal(isOfficialDomain('http://learn.microsoft.com/'), false);
});

test('one invalid proposal is rejected without blocking the valid ones', () => {
  const invented = { ...rename, id: 'test-alternative', fields: { ...fields, name: 'Invented name' }, source: 'https://learn.microsoft.com/invented' };
  const result = applyUpdates(seed, batch([invented, rename]), today);
  assert.equal(result.updates.length, 1);
  assert.equal(result.updates[0].id, agent.id);
  assert.match(result.rejected[0].message, /Source was not returned/);
  assert.equal(result.next.tools.find(tool => tool.id === 'test-alternative').name, 'Test alternative');
});

test('the overlapping review catches a change older than the last catalog commit', () => {
  const change = { ...rename, sourceDate: '2026-11-28', fields: { ...fields, strength: 'Verified additional capability.' } };
  assert.equal(reviewStart(today), '2026-09-03');
  const result = applyUpdates(seed, batch([change]), today);
  assert.equal(result.updates.length, 1);
  assert.deepEqual(result.updates[0].changedFields, ['strength']);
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
    assert.equal(result.skipped.length, 1);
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
  assert.equal(result.updates[0].kind, 'added');
  assert.equal(result.updates[0].adoptionSource, adoptionSource);
  rejects(applyUpdates(seed, batch([{ ...add, fields: { ...add.fields, ecosystem: 'Unknown' } }], sources), today), /Unknown ecosystem/);
  rejects(applyUpdates(seed, batch([{ ...add, adoptionSource: null }], sources), today), /requires a returned adoption source/);
  rejects(applyUpdates(seed, batch([{ ...add, adoptionSource }], [docs, releases]), today), /requires a returned adoption source/);
  rejects(applyUpdates(seed, batch([{ ...add, adoptionSource: docs }], sources), today), /independent adoption evidence/);
  rejects(applyUpdates(seed, batch([{ ...add, source: adoptionSource }], sources), today), /publisher evidence must match/);

  const former = { ...seed, namingNotes: [['Sourced test entry', 'Renamed tool', docs]] };
  rejects(applyUpdates(former, batch([add], sources), today), /Existing former name/);
});

test('a retirement cannot leave a category with fewer than two tools', () => {
  const retire = { ...rename, id: 'test-alternative', action: 'retire', fields: null, successorId: null };
  rejects(applyUpdates(seed, batch([retire]), today), /needs at least 2 tools/);
});

test('a removed preview is cleared from the cloud map without claiming it was retired', () => {
  const withSpare = { ...seed, tools: [...seed.tools, { ...agent, id: 'test-spare', name: 'Test spare', ecosystem: 'AWS' }] };
  const remove = { ...rename, action: 'remove', fields: null, successorId: null };
  const result = applyUpdates(withSpare, batch([remove]), today);
  assert.equal(result.next.cloudMap[0][1], 'No listed alternative');
  assert.equal(result.next.tools.length, 2);
  assert.deepEqual(result.next.namingNotes, []);
  rejects(applyUpdates(withSpare, batch([{ ...remove, successorId: 'test-spare' }]), today), /Cloud mapping/);
});

// Section review fixtures: two sections, so entries can move between them.
const evalTool = (id, name) => ({ ...agent, id, name, category: 'eval', role: 'Evaluation' });
const sectioned = {
  ...seed,
  categories: [...seed.categories, { id: 'eval', name: 'Evaluation', glyph: 'check', color: 'lilac' }],
  tools: [...seed.tools, { ...agent, id: 'test-third', name: 'Test third' }, evalTool('eval-a', 'Eval A'), evalTool('eval-b', 'Eval B')],
};
const sectionSource = 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/';
const patternDocs = 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag';
const patternAdoption = 'https://www.thoughtworks.com/radar/techniques/retrieval-augmented-generation';
const pattern = {
  action: 'upsert', id: 'rag-pattern', source: patternDocs, sourceDate: null, adoptionSource: patternAdoption, successorId: null,
  fields: { ...fields, name: 'Retrieval-augmented generation', category: 'patterns', ecosystem: 'Independent', role: 'Grounded generation', docs: patternDocs },
  reason: 'Reference architecture and independent production evidence.',
};
const addPatterns = {
  action: 'add', id: 'patterns', name: 'Architecture patterns', glyph: 'blueprint', color: 'amber',
  relocations: [{ toolId: 'test-third', category: 'patterns' }], newTools: [pattern],
  source: sectionSource, sourceDate: null, reason: 'Cloud architecture centers document these patterns as distinct decisions.',
};
const review = (changes, sources = [sectionSource, patternDocs, patternAdoption]) => ({ changes, sources });

test('a new section is created from relocated and seeded entries', () => {
  const result = applyUpdates(freshSections(), [], today, review([addPatterns]));
  assert.deepEqual(result.next.categories.at(-1), { id: 'patterns', name: 'Architecture patterns', glyph: 'blueprint', color: 'amber' });
  assert.deepEqual(result.next.tools.filter(tool => tool.category === 'patterns').map(tool => tool.id), ['test-third', 'rag-pattern']);
  assert.deepEqual(result.updates.map(update => update.kind), ['added', 'add-section']);
  assert.equal(result.next.reviewEvidence['section:patterns'].appliedOn, today);
});

test('a new section without enough qualifying entries is not created', () => {
  const result = applyUpdates(freshSections(), [], today, review([addPatterns], [sectionSource]));
  assert.deepEqual(result.next, freshSections());
  assert.match(result.rejected.find(item => item.id === 'rag-pattern').message, /Source was not returned/);
  assert.match(result.rejected.find(item => item.id === 'section:patterns').message, /needs 2/);
  const unknownGlyph = applyUpdates(freshSections(), [], today, review([{ ...addPatterns, glyph: 'rocket' }]));
  assert.match(unknownGlyph.rejected[0].message, /Unknown glyph/);
  const draining = applyUpdates(freshSections(), [], today, review([{ ...addPatterns, relocations: [{ toolId: 'eval-a', category: 'patterns' }] }]));
  assert.match(draining.rejected.at(-1).message, /Section eval would keep fewer than 2 entries/);
});

test('sections merge by adding one and retiring the old ones, and retirement must relocate every entry', () => {
  const merge = {
    ...addPatterns, id: 'quality', name: 'Quality engineering', glyph: 'check', newTools: [],
    relocations: [{ toolId: 'eval-a', category: 'quality' }, { toolId: 'eval-b', category: 'quality' }],
  };
  const retireEval = { action: 'retire', id: 'eval', name: null, glyph: null, color: null, relocations: [], newTools: [], source: sectionSource, sourceDate: null, reason: 'Merged into quality engineering.' };
  const result = applyUpdates(freshSections(), [], today, review([retireEval, merge]));
  assert.deepEqual(result.next.categories.map(category => category.id), ['agents', 'quality']);
  assert.deepEqual(result.updates.map(update => update.kind), ['add-section', 'retire-section']);

  const partial = { ...retireEval, relocations: [{ toolId: 'eval-a', category: 'agents' }] };
  const kept = applyUpdates(freshSections(), [], today, review([partial]));
  assert.deepEqual(kept.next, freshSections());
  assert.match(kept.rejected[0].message, /relocating each of its entries/);
});

test('section changes respect the per-run limit and the six-month cooldown', () => {
  const renameEval = { action: 'rename', id: 'eval', name: 'Evaluation & testing', glyph: null, color: null, relocations: [], newTools: [], source: sectionSource, sourceDate: null, reason: 'Scope now includes testing.' };
  const first = applyUpdates(freshSections(), [], today, review([renameEval]));
  assert.equal(first.next.categories[1].name, 'Evaluation & testing');
  const again = applyUpdates(first.next, [], '2027-03-01', review([{ ...renameEval, name: 'Evaluation' }]));
  assert.match(again.rejected[0].message, /within the last 180 days/);
  const tooMany = applyUpdates(freshSections(), [], today, review([renameEval, renameEval, renameEval, { ...renameEval, id: 'agents' }]));
  assert.match(tooMany.rejected.at(0).message, /Exceeds 3 section changes/);
});

function freshSections() {
  return structuredClone(sectioned);
}

test('Pages must report the specifically approved visibility', () => {
  assert.doesNotThrow(() => verifyVisibility({ public: false }));
  assert.throws(() => verifyVisibility({ public: true }), /is public/);
  assert.throws(() => verifyVisibility({}), /did not report visibility/);
  assert.throws(() => verifyVisibility({ public: false }, 'public'), /is private/);
  assert.doesNotThrow(() => verifyVisibility({ public: true }, 'public'));
});
