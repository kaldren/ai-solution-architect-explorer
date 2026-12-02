import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog } from '../dist/catalog.js';
import { architectures, variants } from '../dist/architectures.js';
import { renderCatalog, sectionColors, validate } from './catalog.mjs';
import { checkDiagram, validateArchitectures } from './architectures.mjs';

validate(catalog);
const assets = new URL('../dist/', import.meta.url);
assert.deepEqual((await readdir(assets)).sort(), ['app.js', 'architectures.js', 'catalog.js', 'diagrams', 'index.html', 'styles.css']);
assert.equal(await readFile(new URL('catalog.js', assets), 'utf8'), renderCatalog(catalog));
const styles = await readFile(new URL('styles.css', assets), 'utf8');
for (const color of sectionColors) assert.match(styles, new RegExp(`\\.${color} \\{`), `styles.css needs a .${color} rule`);
const html = await readFile(new URL('index.html', assets), 'utf8');
assert.match(html, /src="app\.js"/);
assert.match(html, /href="styles\.css"/);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(ids.length, new Set(ids).size);

const { warnings, diagrams } = validateArchitectures({ variants, architectures }, catalog.tools.map(tool => tool.id));
for (const warning of warnings) console.log(`::warning::${warning}`);
const diagramFiles = (await readdir(new URL('diagrams/', assets), { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile())
  .map(entry => relative(fileURLToPath(assets), join(entry.parentPath, entry.name)).split(sep).join('/'));
assert.deepEqual(diagramFiles.sort(), diagrams.map(diagram => diagram.path).sort(), 'Every diagram file must belong to exactly one architecture variant');
for (const { path, slug } of diagrams) checkDiagram(await readFile(new URL(path, assets), 'utf8'), slug);

console.log(`Validated ${catalog.tools.length} tools across ${catalog.categories.length} categories and ${architectures.length} architectures with ${diagrams.length} diagrams.`);
