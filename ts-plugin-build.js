// Build steps for the TypeScript server plugin that types a user's `.ontology.ts` script
// (src/scripting/tsPlugin.ts). esbuild.js runs them on every build; tsPlugin.test.ts runs them
// into a temporary directory laid out like an installed extension.
//
// Run Ontology Script supplies `ontology-suite/dsl` at run time (scriptRunnerEntry.ts), but the
// editor's TypeScript service has no way to find that module, so without the plugin every script
// shows "Cannot find module 'ontology-suite/dsl'" and the DSL is typed as `any`.

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const PLUGIN_NAME = 'ontology-suite-ts-plugin';
const SRC = path.join(__dirname, 'src');

/**
 * Writes declarations for scripting/dsl.ts, and for the files its types come from, under
 * `outDir` (scripting/dsl.d.ts is the one the plugin resolves the import to).
 *
 * Those types include the RDF terms and quads of src/rdf/rdfjs.ts, which declares them itself
 * rather than importing them from a package, so the declarations written here are complete as
 * they are: nothing in them needs a package the user's project may not have. (Until 0.20.0 they
 * were n3's, from an ambient `declare module 'n3'`, and a module copy of it was written beside
 * them.)
 */
function writeDslTypes(outDir) {
  fs.rmSync(outDir, { recursive: true, force: true });
  const options = {
    target: ts.ScriptTarget.ES2022,
    lib: ['lib.es2022.d.ts'],
    module: ts.ModuleKind.Node16,
    moduleResolution: ts.ModuleResolutionKind.Node16,
    strict: true,
    // No @types: a DSL type that needed Node's would need it in the user's project too.
    types: [],
    declaration: true,
    emitDeclarationOnly: true,
    rootDir: SRC,
    outDir,
  };
  const program = ts.createProgram([path.join(SRC, 'scripting', 'dsl.ts')], options);
  const emitted = program.emit(undefined, undefined, undefined, true);
  const diagnostics = [...ts.getPreEmitDiagnostics(program), ...emitted.diagnostics];
  if (diagnostics.length > 0) {
    throw new Error(
      ts.formatDiagnostics(diagnostics, { getCanonicalFileName: (f) => f, getCurrentDirectory: () => __dirname, getNewLine: () => '\n' }),
    );
  }
}

/**
 * VS Code gives tsserver a plugin by package name, and tsserver `require`s it from
 * `<extension>/node_modules/<name>`, so the plugin has to be a package there. This writes one
 * that loads the real plugin from dist/. It is not a dependency in package.json -- it would have
 * to be published or linked to be -- but vsce ships it all the same, since `npm ls` lists every
 * package in node_modules; package-vsix.mjs checks that it did. An `npm install` can remove it,
 * and the next build writes it back.
 */
function writePluginShim(extensionRoot) {
  const dir = path.join(extensionRoot, 'node_modules', PLUGIN_NAME);
  fs.mkdirSync(dir, { recursive: true });
  const manifest = { name: PLUGIN_NAME, version: '0.0.0', private: true, main: 'index.js' };
  fs.writeFileSync(path.join(dir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  fs.writeFileSync(
    path.join(dir, 'index.js'),
    "// Written by ts-plugin-build.js; see writePluginShim there.\nmodule.exports = require('../../dist/tsPlugin.js').init;\n",
  );
}

module.exports = { PLUGIN_NAME, writeDslTypes, writePluginShim };
