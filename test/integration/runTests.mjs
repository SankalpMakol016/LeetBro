/**
 * Runs the extension integration tests in a real VS Code instance using
 * @vscode/test-electron. The suite is compiled with esbuild before launch.
 *
 * The extension under test is loaded from the repository root
 * (extensionDevelopmentPath). Tests never require a LeetCode account:
 * network access is disabled via LEETBRO_TEST_DISABLE_NETWORK.
 */
import { runTests } from '@vscode/test-electron';
import * as esbuild from 'esbuild';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');
const outDir = path.join(repoRoot, '.vscode-test-dist', 'suite');

await esbuild.build({
  entryPoints: {
    index: path.join(__dirname, 'suite', 'index.ts'),
    'extension.test': path.join(__dirname, 'suite', 'extension.test.ts'),
  },
  bundle: true,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  outdir: outDir,
  external: ['vscode'],
  logLevel: 'error',
});

const userDataDir = path.join(os.tmpdir(), `leetbro-test-user-${process.pid}`);

try {
  await runTests({
    extensionDevelopmentPath: repoRoot,
    extensionTestsPath: path.join(outDir, 'index.js'),
    launchArgs: ['--user-data-dir', userDataDir, '--disable-extensions'],
  });
} finally {
  await esbuild.stop?.();
}