import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { catalog } from '../dist/catalog.js';
import { renderCatalog, sectionColors, validate } from './catalog.mjs';

validate(catalog);
const assets = new URL('../dist/', import.meta.url);
assert.deepEqual((await readdir(assets)).sort(), ['app.js', 'catalog.js', 'index.html', 'styles.css']);
assert.equal(await readFile(new URL('catalog.js', assets), 'utf8'), renderCatalog(catalog));
const styles = await readFile(new URL('styles.css', assets), 'utf8');
for (const color of sectionColors) assert.match(styles, new RegExp(`\\.${color} \\{`), `styles.css needs a .${color} rule`);
const html = await readFile(new URL('index.html', assets), 'utf8');
assert.match(html, /src="app\.js"/);
assert.match(html, /href="styles\.css"/);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(ids.length, new Set(ids).size);
console.log(`Validated ${catalog.tools.length} tools across ${catalog.categories.length} categories.`);
