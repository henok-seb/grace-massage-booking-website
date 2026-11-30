/**
 * Cross-Platform Test Runner for Node 20 and 22
 * Discovers and executes all test suites across tests/unit/ and tests/integration/
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';

function findTestFiles(dir) {
  let files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(findTestFiles(full));
    } else if (entry.name.endsWith('.test.js')) {
      files.push(full);
    }
  }
  return files;
}

const testFiles = findTestFiles('tests');
console.log(`Running ${testFiles.length} test suites with Node ${process.version}...`);

const result = spawnSync(process.execPath, ['--test', ...testFiles], {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'test' }
});

process.exit(result.status ?? 0);
