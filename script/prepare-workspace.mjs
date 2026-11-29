import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const buildRoot = join(projectRoot, '.runtime', 'workspace-builds');
const entryPages = ['index.html', 'gantt.html'];

function hashInputs(hash, path) {
  for (const entry of readdirSync(join(projectRoot, path), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
    const childPath = `${path}/${entry.name}`;
    if (entry.isDirectory()) hashInputs(hash, childPath);
    else hashFile(hash, childPath);
  }
}

function hashFile(hash, path) {
  hash.update(path).update('\0').update(readFileSync(join(projectRoot, path))).update('\0');
}

function getWorkspaceBuildDirectory() {
  const hash = createHash('sha256');
  hashInputs(hash, 'apps/client/workspace');
  for (const path of [
    'apps/client/package.json', 'package.json', 'pnpm-lock.yaml',
    'tsconfig.base.json', 'script/prepare-workspace.mjs', 'script/preview.config.mjs',
  ]) hashFile(hash, path);
  return join(buildRoot, hash.digest('hex'));
}

function buildExists(directory) {
  try {
    const manifest = JSON.parse(readFileSync(join(directory, '.vite', 'manifest.json'), 'utf8'));
    const assets = Object.values(manifest).flatMap(({ file, css = [], assets = [] }) => [file, ...css, ...assets]);
    return assets.some(file => file.endsWith('.js'))
      && [...entryPages, ...assets].every(file => {
        const stat = statSync(join(directory, file), { throwIfNoEntry: false });
        return stat?.isFile() && stat.size > 0;
      });
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError || error instanceof TypeError) return false;
    throw error;
  }
}

export function findWorkspaceBuild(directory) {
  try {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isDirectory() || !entry.name.startsWith('ready-')) continue;
      const candidate = join(directory, entry.name);
      if (buildExists(candidate)) return candidate;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return null;
}

export function prepareWorkspace() {
  const directory = getWorkspaceBuildDirectory();
  const cached = findWorkspaceBuild(directory);
  if (cached) return cached;

  const vite = join(projectRoot, 'apps/client/node_modules/vite/bin/vite.js');
  if (!existsSync(vite)) throw new Error('缺少前端依赖，请先运行 pnpm install --frozen-lockfile。');

  mkdirSync(directory, { recursive: true });
  const staging = mkdtempSync(join(directory, 'build-'));
  const destination = join(directory, basename(staging).replace('build-', 'ready-'));
  try {
    const result = spawnSync(process.execPath, [
      vite, 'build', '--config', join(projectRoot, 'script/preview.config.mjs'), '--outDir', staging, '--emptyOutDir',
    ], { cwd: projectRoot, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0 || !buildExists(staging)) throw new Error('React 工作台构建失败。');
    const concurrentBuild = findWorkspaceBuild(directory);
    if (concurrentBuild) return concurrentBuild;
    renameSync(staging, destination);
    return destination;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv[2] === '--check') {
    if (!findWorkspaceBuild(getWorkspaceBuildDirectory())) process.exitCode = 10;
  } else {
    try {
      prepareWorkspace();
    } catch (error) {
      console.error(`[构建] ${error.message}`);
      process.exitCode = 1;
    }
  }
}
