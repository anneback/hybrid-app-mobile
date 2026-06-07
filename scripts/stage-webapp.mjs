#!/usr/bin/env node

import { cpSync, existsSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const distDir = resolve(process.argv[2] || 'node_modules/@jesann-hybrid/webapp/dist');
const wwwDir = resolve(process.argv[3] || 'www');

const indexPath = join(distDir, 'index.html');
if (!existsSync(indexPath)) {
  console.error(
    `ERROR: ${indexPath} not found.\n` +
      `The published tarball appears to have no dist/; check the webapp prepack script.`,
  );
  process.exit(1);
}

if (existsSync(wwwDir)) {
  rmSync(wwwDir, { recursive: true });
}
mkdirSync(wwwDir, { recursive: true });

cpSync(distDir, wwwDir, { recursive: true });

const count = countFiles(wwwDir);
console.log(`Staged ${count} files → ${wwwDir}`);

function countFiles(dir) {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
}
