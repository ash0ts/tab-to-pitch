// Weave 0.16.11 (Apache-2.0) constructs the v1 Resource class. Keep the SDK's
// existing attributes and routing when using OpenTelemetry's v2 factory.
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../node_modules/weave/', import.meta.url);
const manifest = await readFile(new URL('package.json', root), 'utf8').catch((error) => {
  // Weave is an evaluation-only devDependency, absent from production installs.
  if (error.code === 'ENOENT' && process.env.npm_config_omit?.split(/\s+/).includes('dev'))
    return null;
  throw error;
});

if (manifest) {
  const { version } = JSON.parse(manifest);
  if (version !== '0.16.11') throw new Error(`Requalify Weave resource creation for ${version}`);

  for (const [file, edits] of [
    [
      'provider.mjs',
      [
        [
          "import { Resource } from '@opentelemetry/resources';",
          "import { resourceFromAttributes } from '@opentelemetry/resources';",
        ],
        ['new Resource({', 'resourceFromAttributes({'],
      ],
    ],
    ['provider.js', [['new resources_1.Resource({', 'resources_1.resourceFromAttributes({']]],
  ]) {
    const path = new URL(`dist/genai/${file}`, root);
    const original = await readFile(path, 'utf8');
    let text = original;
    for (const [before, after] of edits) {
      const matches = text.split(before).length + text.split(after).length - 2;
      if (matches !== 1) throw new Error(`Unexpected Weave ${file} resource adapter`);
      text = text.replace(before, after);
    }
    if (text !== original) await writeFile(path, text);
  }
}
