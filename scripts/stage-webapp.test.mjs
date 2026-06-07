import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

function runStage(distDir, wwwDir) {
  return execFileSync('node', ['scripts/stage-webapp.mjs', distDir, wwwDir], {
    encoding: 'utf-8',
    timeout: 10_000,
  });
}

describe('stage-webapp', () => {
  let tmpDir;
  let distDir;
  let wwwDir;

  beforeEach(() => {
    tmpDir = join(tmpdir(), `stage-test-${Date.now()}`);
    distDir = join(tmpDir, 'dist');
    wwwDir = join(tmpDir, 'www');
    mkdirSync(distDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('copies dist/ contents into www/ when dist/index.html exists', () => {
    writeFileSync(join(distDir, 'index.html'), '<html></html>');
    mkdirSync(join(distDir, 'assets'), { recursive: true });
    writeFileSync(join(distDir, 'assets', 'app.js'), 'console.log("app")');

    const output = runStage(distDir, wwwDir);

    expect(existsSync(join(wwwDir, 'index.html'))).toBe(true);
    expect(existsSync(join(wwwDir, 'assets', 'app.js'))).toBe(true);
    expect(readFileSync(join(wwwDir, 'index.html'), 'utf-8')).toBe('<html></html>');
    expect(output).toContain('Staged');
  });

  it('clears www/ before copying (idempotent)', () => {
    mkdirSync(wwwDir, { recursive: true });
    writeFileSync(join(wwwDir, 'stale.txt'), 'old');
    writeFileSync(join(distDir, 'index.html'), '<html></html>');

    runStage(distDir, wwwDir);

    expect(existsSync(join(wwwDir, 'stale.txt'))).toBe(false);
    expect(existsSync(join(wwwDir, 'index.html'))).toBe(true);
  });

  it('exits non-zero when dist/index.html is missing', () => {
    expect(() => runStage(distDir, wwwDir)).toThrow();
  });

  it('exits non-zero when dist/ directory does not exist', () => {
    rmSync(distDir, { recursive: true });
    expect(() => runStage(join(tmpDir, 'nonexistent'), wwwDir)).toThrow();
  });
});
