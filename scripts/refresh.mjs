import { appendFile, readFile, rename, writeFile } from 'node:fs/promises';
import { catalog } from '../dist/catalog.js';
import { applySectionChanges, applyToolBatches, finishRefresh, renderCatalog, startRefresh } from './catalog.mjs';
import {
  extractSourceUrls, mapWithConcurrency, parseOutput, requestBody, researchConcurrency, researchGroups, runResponse,
  sectionReviewFormat, sectionReviewInput, summarize, toolReviewFormat, toolReviewInput,
} from './research.mjs';
import {
  nameCheckEffort, nameCheckFormat, nameCheckInput, readArchitectureFiles, refreshServiceNames, summarizeServiceNames,
} from './architecture-names.mjs';

const key = process.env.OPENAI_API_KEY?.trim();
if (!key) throw new Error('Set the OPENAI_API_KEY repository secret to enable monthly research.');
const dryRun = process.env.DRY_RUN === 'true';
const baseUrl = process.env.OPENAI_BASE_URL?.trim() || undefined;
const instructions = (await readFile(new URL('./catalog-curation-prompt.md', import.meta.url), 'utf8')).trim();
const namePrompt = (await readFile(new URL('./service-names-prompt.md', import.meta.url), 'utf8')).trim();
const today = new Date().toISOString().slice(0, 10);
const run = startRefresh(catalog, today);
const failures = [];
const dist = new URL('../dist/', import.meta.url);

async function writeAtomically(target, contents) {
  const temporary = new URL(target.href + '.refresh.tmp');
  await writeFile(temporary, contents);
  await rename(temporary, target);
}

async function research(label, input, format, { prompt = instructions, effort } = {}) {
  const started = Date.now();
  console.log(`${label} review started`);
  const onRetry = wait => console.log(`${label} review hit the rate limit; retrying in ${wait / 1000} seconds`);
  const response = await runResponse(requestBody(prompt, input, format, effort), { key, label, baseUrl, onRetry });
  const minutes = ((Date.now() - started) / 60000).toFixed(1);
  const { input_tokens: inputTokens = '?', output_tokens: outputTokens = '?' } = response.usage ?? {};
  console.log(`${label} review finished in ${minutes} min (${inputTokens} input and ${outputTokens} output tokens)`);
  return { output: parseOutput(response, label), sources: extractSourceUrls(response) };
}

// 1. Review the section structure. Tool reviews then run against the resulting sections.
try {
  const { output, sources } = await research('section', sectionReviewInput(run), sectionReviewFormat());
  applySectionChanges(run, { changes: output.sectionChanges, sources });
} catch (error) {
  failures.push({ label: 'section review', message: error.message });
}

// 2. Review the entries of every section, a few related sections per request and a few requests at a time.
const groups = researchGroups(run.state.categories.map(section => section.id));
const results = await mapWithConcurrency(groups, researchConcurrency, sectionIds =>
  research(sectionIds.join('/'), toolReviewInput(run, sectionIds), toolReviewFormat(sectionIds)));
const batches = [];
results.forEach((result, index) => {
  if (result.status === 'fulfilled') {
    batches.push({ categories: groups[index], candidates: result.value.output.candidates, sources: result.value.sources });
  } else {
    failures.push({ label: groups[index].join('/') + ' review', message: result.reason?.message ?? String(result.reason) });
  }
});
applyToolBatches(run, batches);
const { next, updates, rejected, skipped } = finishRefresh(run);
const catalogFailed = failures.length === groups.length + 1;

if (updates.length && !dryRun) await writeAtomically(new URL('catalog.js', dist), renderCatalog(next));

// 3. Architectures are written by hand and never re-researched. Only their service names follow renames:
// catalog renames are replayed for free, and one small request checks the names the catalog doesn't cover.
// When every catalog request failed, the run commits nothing, so the name check is skipped too.
const architectureFiles = await readArchitectureFiles(dist);
const names = await refreshServiceNames({
  files: architectureFiles, catalogUpdates: updates, catalog: next, today,
  check: async list => {
    if (catalogFailed) throw new Error('skipped because every catalog request failed');
    return research('service names', nameCheckInput(list, today), nameCheckFormat(), { prompt: namePrompt, effort: nameCheckEffort });
  },
});
if (!dryRun) {
  for (const [path, contents] of Object.entries(names.files)) {
    if (contents !== architectureFiles[path]) await writeAtomically(new URL(path, dist), contents);
  }
}

const summary = summarize({ updates, rejected, skipped, failures, dryRun, today }) + summarizeServiceNames(names, dryRun);
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
for (const failure of failures) {
  console.log(`::warning::${(failure.label + ': ' + failure.message).replace(/[\r\n%]/g, ' ')}`);
}
for (const failure of names.failures) console.log(`::warning::${failure.replace(/[\r\n%]/g, ' ')}`);
if (catalogFailed) {
  console.error('Every research request failed.');
  process.exitCode = 1;
}
