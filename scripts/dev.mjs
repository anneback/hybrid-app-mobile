#!/usr/bin/env node

import { execSync, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { select, input } from '@inquirer/prompts';
import { createHash } from 'node:crypto';

const PACKAGE = '@jesann-hybrid/webapp';
const DEV_CACHE = resolve('.dev-cache');

async function main() {
  checkAuth();
  const version = await pickVersion();
  installVersion(version);
  stageWebapp();
  await syncAndRun();
}

function checkAuth() {
  const locations = [join(process.env.HOME, '.npmrc'), resolve('.npmrc.local'), resolve('.npmrc')];

  const hasToken = locations.some((loc) => {
    if (!existsSync(loc)) return false;
    const content = readFileSync(loc, 'utf-8');
    return content.includes('gitlab.com') && content.includes(':_authToken=');
  });

  if (!hasToken) {
    console.error(
      `\nNo GitLab registry token found.\n\n` +
        `1. Create a Personal Access Token at https://gitlab.com/-/user_settings/personal_access_tokens\n` +
        `   Scope: read_api\n\n` +
        `2. Add this line to ~/.npmrc:\n` +
        `   //gitlab.com/api/v4/packages/npm/:_authToken=YOUR_TOKEN\n`,
    );
    process.exit(1);
  }
  console.log('✓ Authenticated to gitlab.com registry');
}

async function pickVersion() {
  const cliArg = process.argv[2];
  if (cliArg) {
    console.log(`Using CLI argument: ${cliArg}`);
    return cliArg;
  }

  let versions;
  try {
    const raw = execSync(`npm view ${PACKAGE} versions --json`, { encoding: 'utf-8' });
    versions = JSON.parse(raw);
    if (typeof versions === 'string') versions = [versions];
  } catch {
    console.error(`Could not fetch versions for ${PACKAGE}. Is the package published?`);
    process.exit(1);
  }

  const recent = versions.reverse().slice(0, 10);
  const choices = [
    ...recent.map((v) => ({ name: v, value: v })),
    { name: 'Enter manually...', value: '__manual__' },
  ];

  let picked = await select({ message: 'Pick a webapp version:', choices });
  if (picked === '__manual__') {
    picked = await input({ message: 'Enter version:' });
  }
  return picked;
}

function installVersion(version) {
  console.log(`Installing ${PACKAGE}@${version} into .dev-cache/...`);
  execSync(`pnpm add ${PACKAGE}@${version} --prefix ${DEV_CACHE}`, {
    stdio: 'inherit',
  });

  const pkgDir = join(DEV_CACHE, 'node_modules', PACKAGE);
  if (existsSync(join(pkgDir, 'dist', 'index.html'))) {
    try {
      const pkgJson = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf-8'));
      const hash = createHash('sha256')
        .update(readFileSync(join(pkgDir, 'dist', 'index.html')))
        .digest('hex')
        .slice(0, 12);
      console.log(`✓ Picked: ${PACKAGE}@${pkgJson.version}  (sha256:${hash})`);
    } catch {
      console.log(`✓ Picked: ${PACKAGE}@${version}`);
    }
  }
}

function stageWebapp() {
  const distDir = join(DEV_CACHE, 'node_modules', PACKAGE, 'dist');
  execFileSync('node', ['scripts/stage-webapp.mjs', distDir, 'www'], {
    stdio: 'inherit',
  });
}

async function syncAndRun() {
  console.log('Running cap sync...');
  execSync('pnpm exec cap sync', { stdio: 'inherit' });
  console.log('✓ cap sync done');

  const platform = await select({
    message: 'Launch on which platform?',
    choices: [
      { name: 'iOS', value: 'ios' },
      { name: 'Android', value: 'android' },
    ],
  });

  console.log(`▶ Launching ${platform}...`);
  execSync(`pnpm exec cap run ${platform} --no-sync`, { stdio: 'inherit' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
