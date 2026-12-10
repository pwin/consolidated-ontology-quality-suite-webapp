import * as fs from 'node:fs';
import { DataFactory, Parser, Quad, Writer } from 'n3';
import { localName, Registry } from './registryLoader';
import { renderPathExpression } from './pathExpression';
import type { ResultRow, Severity } from '../types';

const SEVERITY_LABEL: Record<string, Severity> = {
  'http://www.w3.org/ns/shacl#Violation': 'Violation',
  'http://www.w3.org/ns/shacl#Warning': 'Warning',
  'http://www.w3.org/ns/shacl#Info': 'Info',
};

/**
 * One result as the SHACL engine hands it back. Declared here because `Report.results` is still
 * `any` in semops-wasm-node 0.34.2's .d.ts, where the store's shapes are typed (pwin/SemopsSystem#117).
 */
interface WasmResult {
  focusNode: string;
  path: string | null;
  value: string | null;
  severity: string;
  sourceShape: string | null;
  component: string;
  message: string;
}

/**
 * `inference` selects what the engine materialises before validating:
 * `"none"` (what this runner asks for), `"rdfs"`, `"rules"`/`"rules-iterated"`
 * for SHACL-AF `sh:rule`, or -- since semops-wasm-node 0.34.0 -- `"owl-rl"`,
 * the OWL 2 RL closure HOLOS computes. None of the registry's shapes declare
 * rules, and inference is the reasoner tier's job here
 * (checks/reasoningRunner.ts, on the same closure), so this deliberately stays
 * at `"none"`: a SHACL finding should be about what the document says, not
 * about what a second inference pass added underneath it.
 */
interface WasmValidator {
  validateTurtle(text: string, base?: string | null, inference?: string | null): { results: WasmResult[] };
}

/**
 * Only the `Validator` path is used, never the module-level `validateTurtle`
 * one-shot beside it -- shapes here are compiled once per session and validated
 * against many graphs, which is what that split is for.
 *
 * Worth stating because the two are diverging. The engine's 0.2.0 reorders the
 * one-shot's arguments from `(shapes, data)` to `(data, shapes)`, having found
 * that a transposed call silently *conformed*: the data compiles as a shapes
 * graph, declares no shapes, and validating against no shapes passes. The
 * `Validator` method's own signature is unchanged across 0.1.10, 0.1.12 and that
 * rework, so nothing here moves with it.
 */
interface WasmModule {
  Validator: { fromTurtle(text: string, base?: string | null): WasmValidator };
}

interface CompiledShapes {
  validator: WasmValidator;
  /** Shape IRI -- including the skolem IRIs minted below -- to the registry check id it reports as. */
  checkIdByShapeIri: Map<string, string>;
  /** Shape IRI to its `sh:path` rendered as a property-path expression, for the paths that are not plain IRIs. */
  pathExpressionByShapeIri: Map<string, string>;
}

/** Shapes-file path -> its compiled shapes. Compiling is the expensive half; the shapes never change within a session. */
const cachedShapes = new Map<string, CompiledShapes>();

// The data graph is handed over as N-Triples rather than Turtle: the engine
// parses either, but N-Triples needs no prefix table, so nothing here depends on
// the prefixes a merged graph happens to carry.
const DATA_BASE = 'http://ontology-dev-suite.local/data/';

/**
 * Runs the registry's shapes/*.ttl (SHACL-SPARQL shapes named `oq:<CHECK-ID>`,
 * mirroring consolidated_ontology_suite's own runner) via the native Rust SHACL
 * engine, compiled to WebAssembly. It comes from **`semops-wasm-node`**, SemOps
 * System's one module for the store and the validator
 * (https://github.com/pwin/SemopsSystem), whose `Validator` is shacl-wasm's under
 * the same name and signatures. It is the CommonJS build; `semops-wasm` is the
 * ESM one, for bundlers.
 *
 * **Replaces `shacl-engine`** (the pure-JS engine used through v0.9.3), which
 * had two defects this engine does not, both confirmed against these exact
 * shapes rather than taken on trust:
 *
 * - `shapes/data.ttl` and `shapes/efficiency.ttl` threw `Tried to bind variable
 *   ?this in a GROUP BY operator`, losing every check in both files -- so
 *   `DAT-001`/`EFF-002` could never fire through the SHACL path at all. All six
 *   shapes files now compile and run.
 * - It silently dropped an `sh:severity` declared inside an `sh:sparql` block,
 *   reporting everything as `sh:Violation`; v0.9.2 worked around that by reading
 *   the declared severity out of the shapes graph here. The workaround is gone:
 *   this engine reports the declared severity itself.
 *
 * It is also dramatically faster on the same work -- 324ms against 71,237ms for
 * the six shapes files over `examples/ontology/domain.ttl`, producing an
 * identical 11 findings with identical severities. That difference is why
 * `enableShaclChecks` is no longer the toggle worth reaching for.
 *
 * Per-file isolation is kept: a shapes file that fails to compile costs only its
 * own checks, not the whole run.
 */
export function runShaclChecks(quads: Quad[], registry: Registry): ResultRow[] {
  let dataText: string;
  try {
    dataText = toNTriples(quads);
  } catch (err) {
    console.error('[ontologySuite] could not serialize the graph for SHACL validation:', err);
    return [];
  }

  const rows: ResultRow[] = [];
  for (const file of registry.shaclFiles) {
    const compiled = getOrBuildValidator(file, registry);
    if (!compiled) continue;
    try {
      const report = compiled.validator.validateTurtle(dataText, DATA_BASE, 'none');
      for (const r of toResultRows(report.results, registry, compiled)) rows.push(r);
    } catch (err) {
      console.error(`[ontologySuite] the SHACL engine failed validating against ${file}:`, err);
    }
  }
  return rows;
}

function toResultRows(results: WasmResult[], registry: Registry, compiled: CompiledShapes): ResultRow[] {
  const { checkIdByShapeIri, pathExpressionByShapeIri } = compiled;
  const rows: ResultRow[] = [];
  for (const result of results) {
    // The registry's shapes are named `oq:<CHECK-ID>`, so the shape IRI's local
    // name is usually the check id outright. Where it is not -- a nested property
    // shape, or a shape tagged with an `oq:checkId` annotation instead -- the map
    // built while compiling the shapes answers it (see nameNestedShapes).
    const direct = result.sourceShape ? localName(result.sourceShape) : null;
    const checkId = direct !== null && registry.checksById.has(direct)
      ? direct
      : result.sourceShape
        ? checkIdByShapeIri.get(result.sourceShape) ?? null
        : null;
    const check = checkId ? registry.checksById.get(checkId) : undefined;

    // A path that is a *path expression* rather than a plain IRI comes back as the
    // engine's own blank-node label (`_:0_b0`), which is meaningless to a reader and,
    // being part of the dedup key, never matches what the SPARQL twin renders -- so
    // LOG-001 reported one unsatisfiable class as two findings. The expression was
    // rendered while the shapes were compiled, keyed by the shape IRI minted in the
    // same pass; see nameNestedShapes.
    const rawPath = result.path ?? null;
    const path = rawPath !== null && rawPath.startsWith('_:') && result.sourceShape
      ? pathExpressionByShapeIri.get(result.sourceShape) ?? rawPath
      : rawPath;
    const value = result.value ?? result.focusNode;

    rows.push({
      checkId: check ? checkId : null,
      category: check?.category ?? null,
      title: check?.title ?? null,
      severity: SEVERITY_LABEL[result.severity] ?? 'Info',
      focusNode: result.focusNode,
      path,
      value,
      focusIsBlank: result.focusNode.startsWith('_:'),
      message: fillMessageTemplate(
        result.message, result.focusNode, path, value, result.focusNode.startsWith('_:')
      )
        || (check ? `Violates ${checkId}.` : 'SHACL validation failed.'),
      remediation: check?.remediation ?? null,
      sources: ['shacl'],
    });
  }
  return rows;
}

/**
 * Substitutes the SHACL message-template placeholders the engine leaves as written.
 *
 * `sh:message` is a template, not a string: SHACL 1.0 section 6.2 says `{$this}`,
 * `{$path}` and `{$value}` (and the `{?name}` spelling) are replaced with the
 * corresponding values of the result. `shacl-wasm` returns the template verbatim,
 * so seventeen of this registry's twenty shape messages reached the Problems panel
 * reading literally "{$this} is disjoint with one of its own transitive
 * superclasses" -- the placeholder being exactly the part that says *which* class.
 *
 * Only the three result-level placeholders are filled. A constraint parameter
 * (`{$maxCount}` and friends) is left as written rather than replaced with
 * something wrong or with the word "undefined": the parameter values are not in
 * the result, and a visible placeholder at least says so.
 *
 * `focusIsBlank` keeps an internal identifier out of the prose. A blank node's
 * label names nothing a reader can look up, differs between runs, and differs
 * between engines -- measured here as `"A label on _:1_b4 has no language tag."`
 * The portable `.rq` twins solved it in the query, with
 * `IF(isBlank(?e), "[a blank node]", STR(?e))`; a shape cannot, because
 * `{$this}` is SHACL's own substitution, so it is caught here for every shape
 * at once. Same text as the queries and as the Python suite's
 * `merge.ANONYMOUS_FOCUS`, so the two arms of one check say the same thing and
 * merge instead of showing a reader two sentences about one finding.
 */
const ANONYMOUS_FOCUS = '[a blank node]';

function fillMessageTemplate(
  message: string,
  focusNode: string,
  path: string | null,
  value: string | null,
  focusIsBlank = false,
): string {
  let out = message;
  if (focusIsBlank) {
    // Both spellings, and the prefix normalised off first: prefixing an
    // already-prefixed label gives `_:_:1_b4`, which matches nothing. `_:`
    // cannot begin a word so the prefixed form is replaced at any length,
    // while a bare label is only hunted for when it is long enough to be an
    // opaque token rather than prose.
    const bare = focusNode.startsWith('_:') ? focusNode.slice(2) : focusNode;
    if (bare) {
      out = out.split(`_:${bare}`).join(ANONYMOUS_FOCUS);
      if (bare.length >= 8) out = out.split(bare).join(ANONYMOUS_FOCUS);
    }
    if (value !== null && value === focusNode) value = ANONYMOUS_FOCUS;
    focusNode = ANONYMOUS_FOCUS;
  }
  if (!out.includes('{')) return out;
  const substitutions: [RegExp, string | null][] = [
    [/\{[$?]this\}/g, focusNode],
    [/\{[$?]path\}/g, path],
    [/\{[$?]value\}/g, value],
  ];
  for (const [pattern, replacement] of substitutions) {
    if (replacement !== null) out = out.replace(pattern, () => replacement);
  }
  return out;
}

function getOrBuildValidator(file: string, registry: Registry): CompiledShapes | undefined {
  const cached = cachedShapes.get(file);
  if (cached) return cached;

  let shapesText: string;
  try {
    shapesText = fs.readFileSync(file, 'utf8');
  } catch (err) {
    console.error(`[ontologySuite] failed to read shapes file ${file}:`, err);
    return undefined;
  }

  let mod: WasmModule;
  try {
    // Imported lazily, and left as a real runtime `require` by esbuild's
    // `packages: 'external'` -- its wasm-bindgen shim reads the .wasm from its
    // own package directory, which bundling would break. Same arrangement as
    // @viz-js/viz.
    mod = require('semops-wasm-node') as WasmModule;
  } catch (err) {
    console.error('[ontologySuite] could not load semops-wasm-node; SHACL checks are unavailable:', err);
    return undefined;
  }

  let named: NamedShapes;
  try {
    named = nameNestedShapes(shapesText, registry);
  } catch (err) {
    // A shapes file this project cannot parse itself is still one the engine may
    // well compile, so fall back to the text as written rather than losing the file.
    console.error(`[ontologySuite] could not pre-name the nested shapes in ${file}:`, err);
    named = { text: shapesText, checkIdByShapeIri: new Map(), pathExpressionByShapeIri: new Map() };
  }

  try {
    const compiled: CompiledShapes = {
      validator: mod.Validator.fromTurtle(named.text, DATA_BASE),
      checkIdByShapeIri: named.checkIdByShapeIri,
      pathExpressionByShapeIri: named.pathExpressionByShapeIri,
    };
    cachedShapes.set(file, compiled);
    return compiled;
  } catch (err) {
    console.error(`[ontologySuite] failed to compile shapes file ${file}:`, err);
    return undefined;
  }
}

const SH_PROPERTY = 'http://www.w3.org/ns/shacl#property';
const SH_PATH = 'http://www.w3.org/ns/shacl#path';
interface NamedShapes {
  text: string;
  /** Shape IRI to the registry check id it reports as. */
  checkIdByShapeIri: Map<string, string>;
  /** Shape IRI to its `sh:path` rendered as a property-path expression -- only the paths that are not plain IRIs. */
  pathExpressionByShapeIri: Map<string, string>;
}

/** Where the skolem IRIs minted for nested property shapes live. They never leave this module. */
const SHAPE_SKOLEM_BASE = 'http://ontology-dev-suite.local/shape/';

/**
 * Gives every nested `sh:property [ ... ]` shape a real IRI before the file is
 * compiled, and returns the map from those IRIs back to the check id they belong to.
 *
 * A property-constraint result reports `sh:sourceShape` as the *nested* property
 * shape, not the enclosing `oq:<CHECK-ID>` node shape the id is readable from --
 * and a blank node has no name to read one from. So every finding from a check
 * written in native SHACL core (`DAT-004`, `LOG-001`, `LOG-003`, `QUA-009`,
 * `QUA-010`, `STR-002`) arrived with a null checkId: no title, no category, no
 * remediation, and no dedup key in common with its SPARQL twin, so both engines'
 * copies of one finding survived into the Problems panel.
 * `consolidated_ontology_suite_python` hit the same bug against pyshacl and fixed
 * it by walking up `sh:property` in the shapes graph
 * (`checks/registry.py::_resolve_shape_id`, step 4).
 *
 * Walking up needs the reported blank node to be findable in *our* parse of the
 * shapes, and it is not: `_:0_b6` and n3's `_:b6_...` are two parsers' private
 * labels for the same node, and nothing lines them up. Naming the shapes before
 * compiling sidesteps the mismatch -- the engine then reports the IRI minted here,
 * which is a key into a map built in the same pass.
 *
 * The same pass picks up `oq:checkId` annotations (step 3 upstream), which is how
 * the split shapes -- `QUA-001`, `STR-003`, `STY-002` -- are tagged.
 */
function nameNestedShapes(shapesText: string, registry: Registry): NamedShapes {
  const quads = new Parser().parse(shapesText);

  const parentOf = new Map<string, string>();
  const annotated = new Map<string, string>();
  for (const q of quads) {
    if (q.predicate.value === SH_PROPERTY && q.object.termType === 'BlankNode') {
      parentOf.set(q.object.value, q.subject.value);
    }
    // Matched on local name rather than a fixed IRI: shapes/*.ttl and registry.json
    // already disagree about which namespace `oq:` is, and every other id lookup in
    // this runner is local-name based for the same reason.
    if (localName(q.predicate.value) === 'checkId' && q.object.termType === 'Literal') {
      annotated.set(q.subject.value, q.object.value);
    }
  }

  /** The check id a shape node reports as, following annotations and `sh:property` upwards. */
  const resolve = (node: string, seen = new Set<string>()): string | undefined => {
    if (seen.has(node)) return undefined;
    seen.add(node);
    const local = localName(node);
    if (registry.checksById.has(local)) return local;
    const annotation = annotated.get(node);
    if (annotation && registry.checksById.has(annotation)) return annotation;
    const parent = parentOf.get(node);
    return parent ? resolve(parent, seen) : undefined;
  };

  // Indexed for renderPathExpression, which walks the blank-node structure a path
  // expression is encoded as.
  const bySubject = new Map<string, Quad[]>();
  for (const q of quads) {
    const list = bySubject.get(q.subject.value);
    if (list) list.push(q);
    else bySubject.set(q.subject.value, [q]);
  }
  /** Every shape node's `sh:path`, where that path is an expression rather than a plain IRI. */
  const pathExpressionOf = new Map<string, string>();
  for (const q of quads) {
    if (q.predicate.value !== SH_PATH || q.object.termType !== 'BlankNode') continue;
    pathExpressionOf.set(q.subject.value, renderPathExpression(q.object, bySubject));
  }

  const skolemFor = new Map<string, string>();
  const checkIdByShapeIri = new Map<string, string>();
  const pathExpressionByShapeIri = new Map<string, string>();
  for (const blank of parentOf.keys()) {
    const checkId = resolve(blank);
    if (!checkId) continue;
    const iri = `${SHAPE_SKOLEM_BASE}${checkId}/property-${skolemFor.size + 1}`;
    skolemFor.set(blank, iri);
    checkIdByShapeIri.set(iri, checkId);
    const expression = pathExpressionOf.get(blank);
    if (expression !== undefined) pathExpressionByShapeIri.set(iri, expression);
  }
  // A *named* shape can carry its id in an annotation rather than in its own IRI.
  for (const [node, id] of annotated) {
    if (registry.checksById.has(id) && !registry.checksById.has(localName(node))) {
      checkIdByShapeIri.set(node, id);
    }
  }
  // A named shape reports under its own IRI, so its path expression is keyed by it.
  for (const [node, expression] of pathExpressionOf) {
    if (!skolemFor.has(node)) pathExpressionByShapeIri.set(node, expression);
  }
  if (skolemFor.size === 0) return { text: shapesText, checkIdByShapeIri, pathExpressionByShapeIri };

  const rename = <T extends Quad['subject'] | Quad['object']>(term: T): T =>
    term.termType === 'BlankNode' && skolemFor.has(term.value)
      ? (DataFactory.namedNode(skolemFor.get(term.value) as string) as unknown as T)
      : term;
  const renamed = quads.map((q) => DataFactory.quad(rename(q.subject), q.predicate, rename(q.object), q.graph));

  // Handed back as N-Triples for the same reason the data graph is: no prefix table
  // to keep in step, and `fromTurtle` reads it, N-Triples being a Turtle subset.
  const writer = new Writer({ format: 'N-Triples' });
  writer.addQuads(renamed);
  let text = '';
  let failure: Error | undefined;
  writer.end((err, result) => {
    if (err) failure = err;
    else text = result;
  });
  if (failure) throw failure;
  return { text, checkIdByShapeIri, pathExpressionByShapeIri };
}

/**
 * N3's Writer in N-Triples mode. Every term is written out in full, so the
 * engine sees the same graph regardless of what prefixes the merged document
 * used -- and blank node labels stay stable across the hand-off.
 */
function toNTriples(quads: Quad[]): string {
  const writer = new Writer({ format: 'N-Triples' });
  writer.addQuads(quads);
  let out = '';
  let failure: Error | undefined;
  // The callback form is synchronous for an in-memory writer, which is what
  // lets runShaclChecks stay synchronous for its callers.
  writer.end((err, result) => {
    if (err) failure = err;
    else out = result;
  });
  if (failure) throw failure;
  return out;
}
