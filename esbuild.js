const esbuild = require('esbuild');

const args = process.argv.slice(2);
const production = args.includes('--production');
const watch = args.includes('--watch');

const options = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  external: ['vscode'],
  outfile: 'dist/extension.js',
  sourcemap: !production,
  minify: production,
  logLevel: 'info',
};

async function main() {
  if (watch) {
    const context = await esbuild.context(options);
    await context.watch();
    console.log('[esbuild] watching for changes…');
  } else {
    await esbuild.build(options);
  }
}

main().catch((error) => {
  console.error('[esbuild] build failed:', error);
  process.exit(1);
});