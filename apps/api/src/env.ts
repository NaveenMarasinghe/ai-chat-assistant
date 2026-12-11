import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Load .env before anything else is imported, so agent config (models,
// storage URL) sees it. Checks the cwd and the workspace root.
for (const file of [resolve('.env'), resolve(__dirname, '../../../.env')]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}
