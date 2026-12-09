import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..', '..');
const rootEnvFile = path.join(repoRoot, '.env');

if (existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}
