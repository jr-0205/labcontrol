import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(backendDir, '..');

const rootEnvFile = path.join(repoRoot, '.env');
if (existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}

const rawArgs = process.argv.slice(2);
const useTestDatabase = rawArgs.includes('--test');
const args = rawArgs.filter((arg) => arg !== '--test');

const env = { ...process.env };

if (useTestDatabase) {
  if (env.TEST_DATABASE_URL) {
    env.DATABASE_URL = env.TEST_DATABASE_URL;
  }
  if (env.TEST_MIGRATION_DATABASE_URL) {
    env.MIGRATION_DATABASE_URL = env.TEST_MIGRATION_DATABASE_URL;
  }
}

if (args[0] === 'migrate' && env.MIGRATION_DATABASE_URL) {
  env.DATABASE_URL = env.MIGRATION_DATABASE_URL;
}

const prismaEntry = path.join(repoRoot, 'node_modules', 'prisma', 'build', 'index.js');
if (!existsSync(prismaEntry)) {
  console.error(`No se encontró el CLI de Prisma en ${prismaEntry}. Ejecuta npm install.`);
  process.exit(1);
}

const result = spawnSync(process.execPath, [prismaEntry, ...args], {
  cwd: backendDir,
  env,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
