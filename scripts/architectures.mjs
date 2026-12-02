// Rules for the hand-written reference architectures in dist/architectures.js and their diagrams.
// The monthly refresh never edits architectures, so a catalog ID it later retires only produces a warning.

export const variantIds = ['generic', 'azure', 'aws', 'gcp'];
export const nodeKinds = ['agent', 'model', 'tool', 'store', 'check', 'human', 'io'];
export const limits = { text: 350, longText: 700, minSteps: 4, maxSteps: 7, minNotes: 2, maxNotes: 4, minLinks: 2, maxLinks: 5 };
const idPattern = /^[a-z0-9-]+$/;

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function requireText(value, label, max = limits.text) {
  requireThat(typeof value === 'string' && value.trim().length > 0 && value === value.trim() && value.length <= max,
    `${label} needs text of at most ${max} characters`);
}

function requireList(value, label, min, max) {
  requireThat(Array.isArray(value) && value.length >= min && value.length <= max, `${label} needs ${min} to ${max} items`);
  value.forEach((item, index) => requireText(item, `${label} item ${index + 1}`));
}

function requireLink(value, label) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} needs a valid link`);
  }
  requireThat(url.protocol === 'https:' && !url.username && !url.password && !url.port, `${label} must use HTTPS`);
}

export function diagramPath(architectureId, variantId) {
  return `diagrams/${architectureId}/${variantId}.svg`;
}

export function diagramSlug(architectureId, variantId) {
  return `${architectureId}-${variantId}`;
}

export function validateArchitectures({ variants, architectures }, toolIds) {
  const tools = new Set(toolIds);
  const warnings = [];
  const catalogLink = (id, label) => {
    requireThat(typeof id === 'string' && idPattern.test(id), `Invalid catalog ID on ${label}`);
    if (!tools.has(id)) warnings.push(`${label} links to ${id}, which is no longer in the catalog`);
  };

  requireThat(Array.isArray(variants) && variants.map(variant => variant.id).join() === variantIds.join(),
    `Variants must be ${variantIds.join(', ')}, in that order`);
  variants.forEach(variant => requireText(variant.name, `Name on variant ${variant.id}`, 40));
  requireThat(Array.isArray(architectures) && architectures.length > 0, 'Add at least one architecture');

  const ids = new Set();
  const diagrams = [];
  for (const architecture of architectures) {
    requireThat(typeof architecture.id === 'string' && idPattern.test(architecture.id) && !ids.has(architecture.id),
      'Invalid or duplicate architecture ID');
    ids.add(architecture.id);
    const where = `architecture ${architecture.id}`;
    requireText(architecture.name, `Name on ${where}`, 60);
    requireText(architecture.summary, `Summary on ${where}`);
    requireText(architecture.scenario, `Scenario on ${where}`, limits.longText);

    requireThat(Array.isArray(architecture.components) && architecture.components.length >= 3, `${where} needs at least three components`);
    const components = new Set();
    for (const component of architecture.components) {
      requireThat(typeof component.id === 'string' && idPattern.test(component.id) && !components.has(component.id),
        `Invalid or duplicate component ID on ${where}`);
      components.add(component.id);
      requireText(component.name, `Name on component ${component.id}`, 60);
      requireText(component.role, `Role on component ${component.id}`);
      requireThat(component.examples === undefined || Array.isArray(component.examples), `Examples on component ${component.id} must be a list`);
      (component.examples ?? []).forEach(id => catalogLink(id, `Component ${component.id} on ${where}`));
    }

    requireThat(architecture.variants && Object.keys(architecture.variants).sort().join() === [...variantIds].sort().join(),
      `${where} needs exactly the variants ${variantIds.join(', ')}`);
    for (const variantId of variantIds) {
      const variant = architecture.variants[variantId];
      const at = `${where} (${variantId})`;
      requireText(variant.title, `Title on ${at}`, 80);
      requireText(variant.summary, `Summary on ${at}`);
      requireText(variant.figure, `Figure caption on ${at}`, limits.longText);
      requireText(variant.caution, `Caution on ${at}`, limits.longText);
      requireThat(variant.diagram === diagramPath(architecture.id, variantId), `${at} must use ${diagramPath(architecture.id, variantId)}`);
      diagrams.push({ path: variant.diagram, slug: diagramSlug(architecture.id, variantId) });
      requireList(variant.steps, `Steps on ${at}`, limits.minSteps, limits.maxSteps);
      for (const field of ['security', 'reliability', 'cost']) requireList(variant[field], `${field} on ${at}`, limits.minNotes, limits.maxNotes);
      requireThat(Array.isArray(variant.learnMore) && variant.learnMore.length >= limits.minLinks && variant.learnMore.length <= limits.maxLinks,
        `Learn more on ${at} needs ${limits.minLinks} to ${limits.maxLinks} links`);
      for (const link of variant.learnMore) {
        requireText(link.label, `Link label on ${at}`, 120);
        requireText(link.note, `Link note on ${at}`, 160);
        requireLink(link.url, `Link ${link.label} on ${at}`);
      }

      if (variantId === 'generic') {
        requireThat(variant.services === undefined, `${at} describes components, so it takes no services`);
        continue;
      }
      requireThat(Array.isArray(variant.services) && variant.services.length > 0, `${at} needs a list of services`);
      const covered = new Set();
      for (const service of variant.services) {
        requireThat(components.has(service.component), `Unknown component ${service.component} on ${at}`);
        requireText(service.name, `Service name on ${at}`, 80);
        requireText(service.role, `Role on service ${service.name}`);
        requireLink(service.docs, `Docs for ${service.name}`);
        if (service.tool !== undefined) catalogLink(service.tool, `Service ${service.name} on ${at}`);
        covered.add(service.component);
      }
      for (const component of components) requireThat(covered.has(component), `${at} maps no service to component ${component}`);
    }
  }
  return { warnings, diagrams };
}

// Mirrors the diagram rules of the kaloyandrenski.com patterns build, so diagrams move between both sites unchanged.
export function checkDiagram(svg, slug) {
  const problems = [];
  if (!svg.startsWith('<svg')) problems.push('must start with "<svg" (no XML prolog or comments before it)');
  if (!/^<svg\b[^>]*\brole="img"/.test(svg)) problems.push('the <svg> element needs role="img"');
  if (!new RegExp(`^<svg\\b[^>]*\\baria-labelledby="${slug}-title"`).test(svg)) problems.push(`the <svg> element needs aria-labelledby="${slug}-title"`);
  if (!new RegExp(`<title id="${slug}-title">[^<]*\\S[^<]*</title>`).test(svg)) problems.push('needs a non-empty <title> describing the diagram');
  if (/<script|\son[a-z]+\s*=/i.test(svg)) problems.push('must not contain scripts or event handlers');
  if (/\sstyle\s*=|<style/i.test(svg)) problems.push('must not use inline styles; use the classes styled in styles.css');
  if (/(?:fill|stroke|stop-color|color)\s*[=:]\s*["']?\s*(?:#|rgb|hsl)/i.test(svg)) problems.push('must not set colors; use the classes styled in styles.css');
  if (/<image\b|<foreignObject\b/i.test(svg)) problems.push('must not embed images or HTML; draw with the node and edge classes');
  for (const id of new Set([...svg.matchAll(/\sid="([^"]*)"/g)].map(match => match[1]))) {
    if (!id.startsWith(`${slug}-`)) problems.push(`id "${id}" must start with "${slug}-"`);
  }
  if (!/^<svg\b[^>]*\bviewBox="0 0 \d+(?:\.\d+)? \d+(?:\.\d+)?"/.test(svg)) problems.push('the <svg> element needs viewBox="0 0 {width} {height}"');
  if (/^<svg\b[^>]*\s(?:width|height)=/.test(svg)) problems.push('leave width and height off the <svg> element; the explorer sets them from viewBox');
  for (const [, kind] of svg.matchAll(/class="node ([^"]*)"/g)) {
    if (!nodeKinds.map(name => `node--${name}`).includes(kind)) problems.push(`unknown node kind "${kind}"`);
  }
  if (problems.length) throw new Error(`Diagram ${slug}: ${problems.join('; ')}`);
}
