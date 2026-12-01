import { appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function verifyVisibility(site, expected = 'private') {
  if (expected !== 'private' && expected !== 'public') throw new Error('PAGES_VISIBILITY must be private or public.');
  if (typeof site?.public !== 'boolean') throw new Error('GitHub Pages did not report visibility.');
  const actual = site.public ? 'public' : 'private';
  if (actual !== expected) throw new Error(`GitHub Pages is ${actual}, but this workflow expects ${expected}. Deployment stopped.`);
}

async function checkPages(mode) {
  const repository = process.env.GITHUB_REPOSITORY;
  const token = process.env.GH_TOKEN;
  const expected = process.env.EXPECTED_VISIBILITY;
  if (!repository || !token || !expected) throw new Error('Missing GitHub Pages check configuration.');
  const endpoint = `${process.env.GITHUB_API_URL}/repos/${repository}/pages`;
  const response = await fetch(endpoint, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(15000),
  });
  const site = response.ok ? await response.json() : null;
  const disabled = response.status === 404 || site?.build_type === 'legacy';
  if (mode === 'probe' && disabled) {
    console.log('::notice::Select GitHub Actions as the publishing source in Settings → Pages to enable deployment.');
    await appendFile(process.env.GITHUB_OUTPUT, 'enabled=false\n');
    return;
  }
  if (!response.ok) throw new Error(`GitHub Pages settings returned HTTP ${response.status}.`);
  if (disabled) throw new Error('GitHub Actions is no longer the Pages publishing source.');
  verifyVisibility(site, expected);
  console.log(`Verified GitHub Pages visibility as ${expected}.`);
  if (mode === 'probe') await appendFile(process.env.GITHUB_OUTPUT, 'enabled=true\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  if (mode !== 'probe' && mode !== 'verify') throw new Error('Choose probe or verify.');
  await checkPages(mode);
}
