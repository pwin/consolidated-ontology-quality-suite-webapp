// Builds the .vsix, then checks it actually contains the runtime assets.
//
//   node package-vsix.mjs        (or: npm run vsix)
//
// The flags matter and are easy to get wrong. `vsce package --no-dependencies`
// produces an archive that packages without error, installs without error, and
// is missing every engine the extension runs: esbuild is configured with
// `packages: 'external'`, so semops-wasm-node (the HOLOS store, the SHACL
// engine and the OWL 2 RL closure in one module) and @viz-js/viz are never
// bundled into dist/extension.js -- they are `require`d at runtime from
// node_modules, which .vscodeignore therefore ships on purpose. Without them Run
// Local Checks logs "could not load semops-wasm-node" and silently offers fewer
// checks.
//
// Every engine has to be in the list below, and adding one is the step easy to
// forget: holos-wasm-node shipped correctly in 0.13.10 while this check would
// have passed without it, because the list was written before that engine
// existed. A missing engine is not a packaging error -- it is a feature that
// quietly stops working.
//
// A 590 KB vsix is the symptom; a correct one is around 11 MB since 0.19.0 (17
// MB before, with the EYE reasoner's swipl-wasm). Rather than rely on noticing
// that, this asserts the specific files are present.

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, unlinkSync } from 'node:fs';

// Each engine, named by a file that must survive into the archive. A path
// rather than a package name: the point is that the asset is there, not that
// a directory with the right name is.
// swipl-wasm, which carried the EYE reasoner, left the list in 0.19.0 with the reasoner: the
// OWL 2 RL closure is semops-wasm-node's.
const REQUIRED = [
  'node_modules/semops-wasm-node/semops_wasm_bg.wasm',
];

// What types a user's `.ontology.ts` script in the editor: the package VS Code's TypeScript
// server loads the plugin by, the plugin, and the declarations it resolves `ontology-suite/dsl`
// to. The build writes all three (see ts-plugin-build.js). The first is not a dependency, so an
// `npm install` after the build can remove it, and nothing else would notice: the script still
// runs, and the editor goes back to "Cannot find module 'ontology-suite/dsl'".
const EDITOR_TYPES = [
  'node_modules/ontology-suite-ts-plugin/index.js',
  'dist/tsPlugin.js',
  'dist/dsl-types/scripting/dsl.d.ts',
];

for (const f of readdirSync('.').filter((n) => n.endsWith('.vsix'))) {
  unlinkSync(f);
}

execFileSync('npx', ['@vscode/vsce', 'package', '--allow-star-activation'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

const vsix = readdirSync('.').find((n) => n.endsWith('.vsix'));
if (!vsix) {
  console.error('no .vsix was produced');
  process.exit(1);
}

// A zip stores each entry's name uncompressed, in the local header and again
// in the central directory, so searching the raw bytes is enough to answer
// "is this file in the archive" without unpacking it or taking a dependency.
const bytes = readFileSync(vsix);
const inVsix = (p) => bytes.includes(`extension/${p}`);
const missing = REQUIRED.filter((p) => !inVsix(p));
const missingTypes = EDITOR_TYPES.filter((p) => !inVsix(p));

const mb = (bytes.length / 1048576).toFixed(1);
if (missing.length) {
  console.error(`\n${vsix} is ${mb} MB and is missing runtime assets:`);
  for (const m of missing) console.error(`  ${m}`);
  console.error('\nThis is what `--no-dependencies` produces. The extension');
  console.error('loads these from node_modules at runtime; see .vscodeignore.');
}
if (missingTypes.length) {
  console.error(`\n${vsix} is missing what types .ontology.ts scripts in the editor:`);
  for (const m of missingTypes) console.error(`  ${m}`);
  console.error('\n`node esbuild.js` writes these; see ts-plugin-build.js.');
}
if (missing.length || missingTypes.length) process.exit(1);

console.log(`\n${vsix} — ${mb} MB, all runtime assets present:`);
for (const p of REQUIRED) console.log(`  ${p.split('/').slice(1, -1).join('/')}`);
console.log('  and the TypeScript plugin that types .ontology.ts scripts');
