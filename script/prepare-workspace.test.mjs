import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { findWorkspaceBuild } from './prepare-workspace.mjs';

test('只复用前端资源完整且已发布的构建目录', (context) => {
  const directory = mkdtempSync(join(tmpdir(), 'rings-build-test-'));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const ready = join(directory, 'ready-workspace');
  const staging = join(directory, 'build-staging');

  for (const build of [ready, staging]) {
    mkdirSync(join(build, '.vite'), { recursive: true });
    mkdirSync(join(build, 'assets'), { recursive: true });
    writeFileSync(join(build, 'index.html'), '<div id="root"></div>');
    writeFileSync(join(build, 'gantt.html'), '<div id="root"></div>');
    writeFileSync(join(build, '.vite', 'manifest.json'), JSON.stringify({
      'index.html': { file: 'assets/index.js', isEntry: true },
      'gantt.html': { file: 'assets/gantt.js', isEntry: true },
    }));
    writeFileSync(join(build, 'assets', 'index.js'), 'export {};');
  }
  writeFileSync(join(staging, 'assets', 'gantt.js'), 'export {};');

  assert.equal(findWorkspaceBuild(directory), null);
  writeFileSync(join(ready, 'assets', 'gantt.js'), 'export {};');
  assert.equal(findWorkspaceBuild(directory), ready);
  writeFileSync(join(ready, 'assets', 'gantt.js'), '');
  assert.equal(findWorkspaceBuild(directory), null);
});
