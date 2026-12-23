import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(rootDir, 'src', 'data', 'catalog.ts');
const source = fs.readFileSync(catalogPath, 'utf8');

const stubMatches = [...source.matchAll(/id:\s*'([^']+)'[\s\S]{0,240}?implemented:\s*false/g)];
if (stubMatches.length > 0) {
  const ids = stubMatches.map((m) => m[1]).join(', ');
  console.error(`Build blocked: unimplemented catalog stub(s) found: ${ids}`);
  process.exit(1);
}

console.log('Catalog stub check passed: 0 unimplemented tools.');
