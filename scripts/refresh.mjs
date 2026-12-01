import { appendFile, readFile, rename, writeFile } from 'node:fs/promises';
import { catalog } from '../dist/catalog.js';
import { applySectionChanges, applyToolBatches, finishRefresh, renderCatalog, startRefresh } from './catalog.mjs';
import {
  extractSourceUrls, mapWithConcurrency, parseOutput, requestBody, researchConcurrency, researchGroups, runResponse,
  sectionReviewFormat, sectionReviewInput, summarize, toolReviewFormat, toolReviewInput,
} from './research.mjs';

const key = process.env.OPENAI_API_KEY?.trim();
if (!key) throw new Error('Set the OPENAI_API_KEY repository secret to enable monthly research.');
const dryRun = process.env.DRY_RUN === 'true';
const baseUrl = process.env.OPENAI_BASE_URL?.trim() || undefined;
const instructions = (await readFile(new URL('./catalog-curation-prompt.md', import.meta.url), 'utf8')).trim();
const today = new Date().toISOString().slice(0, 10);
const run = startRefresh(catalog, today);
const failures = [];

async function research(label, input, format) {
  const started = Date.now();
  console.log(`${label} review started`);
  const onRetry = wait => console.log(`${label} review hit the rate limit; retrying in ${wait / 1000} seconds`);
  const response = await runResponse(requestBody(instructions, input, format), { key, label, baseUrl, onRetry });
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

if (updates.length && !dryRun) {
  const target = new URL('../dist/catalog.js', import.meta.url);
  const temporary = new URL('../dist/.catalog-refresh.tmp', import.meta.url);
  await writeFile(temporary, renderCatalog(next));
  await rename(temporary, target);
}

const summary = summarize({ updates, rejected, skipped, failures, dryRun, today });
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
for (const failure of failures) {
  console.log(`::warning::${(failure.label + ': ' + failure.message).replace(/[\r\n%]/g, ' ')}`);
}
if (failures.length === groups.length + 1) {
  console.error('Every research request failed.');
  process.exitCode = 1;
}
