/**
 * The one place this extension crosses into holosdb.
 *
 * holosdb comes from `semops-wasm-node`, SemOps System's one WebAssembly module, which carries
 * the HOLOS store and the SHACL engine together (https://github.com/pwin/SemopsSystem). Its
 * `Store` is holos-wasm's under the same name and signatures, so nothing below depends on which
 * of the two packages provides it. `checks/shaclRunner` takes the validator from the same
 * module, so the extension loads one wasm instance rather than one per engine.
 *
 * The store takes RDF as text and hands results back as text or as rdf-js terms, so
 * every caller needs the same two conversions: n3 quads out to a document on the way in, and
 * N-Triples strings back to n3 quads on the way out. Three modules need them —
 * `checks/sparqlRunner`, `checks/repairEngine` and `triplify/previewEvaluator` — and three
 * copies of a boundary is three places for it to drift.
 *
 * The module is `require`d lazily and left external by esbuild's `packages: 'external'`: its
 * wasm-bindgen shim reads the `.wasm` from its own package directory, which bundling would
 * break. Same arrangement as `@viz-js/viz`.
 *
 * # Text, not the rdf-js graph API
 *
 * Engine 0.34.0 added `Store.addAll`, `Store.match` and a module-level `parse`, which take and
 * return rdf-js quads directly, and `addAll` keeps blank node labels where a document does not.
 * The text boundary below stays because it is still as fast or faster. 0.34.1 made the objects
 * cross in one call instead of one per field (pwin/SemopsSystem#93), and on a 4,830-quad
 * ontology filling a store took 29-46ms as N-Quads text against 59-66ms with `addAll`, while
 * reading it back came out level: `dump` plus n3's parser 25-40ms, `match` with its terms made
 * n3's 32-36ms. On 0.34.0, before that change, `addAll` and `match` took three to four times as
 * long as the text.
 *
 * # Blank node labels do not survive the crossing
 *
 * Adding a term programmatically preserves its label; parsing a document does not, because a
 * document's labels are document-scoped and a parser may rename them. holosdb does. So a
 * blank node that went in as n3's `n3-0` comes back under holosdb's own label, and anything
 * correlating results with the input graph has to do it by something other than the label —
 * see `checks/merge.anonymousKey`, which matches anonymous findings positionally for exactly
 * this reason.
 */
import { DataFactory, Parser, Quad, Writer } from 'n3';

/** As much of semops-wasm-node's `Store` as this extension uses. */
export interface HolosStore {
  /** Returns how many quads were added. `format` takes turtle, ntriples, nquads, trig, … */
  load(text: string, format: string, base?: string): number;
  /** A boolean for ASK, N-Triples strings for CONSTRUCT, rdf-js term rows for SELECT. */
  query(query: string, base?: string): unknown;
  /** A CONSTRUCT or DESCRIBE serialised. Refuses a SELECT or ASK. */
  queryRdf(query: string, format: string, base?: string): string;
  /** SPARQL Update. All-or-nothing: a refused write leaves the store as it was. */
  update(update: string, base?: string): UpdateOutcome;
  /** Everything the store holds. Use nquads or trig where named graphs matter. */
  dump(format: string): string;
  /**
   * The RDFS (`"rdfs"`) or OWL 2 RL (`"owl-rl"`) closure, written into a graph of its own
   * (`report.graph`), with each contradiction the OWL 2 RL rules found. More than `budget` new
   * triples is refused, and writes nothing. Since engine 0.34.0.
   */
  entail(profile?: string | null, graph?: string | null, budget?: number | null): EntailmentReport;
  readonly size: number;
  free?: () => void;
}

export interface UpdateOutcome {
  inserted: number;
  deleted: number;
  graphsCreated: number;
  graphsDropped: number;
}

/** What `HolosStore.entail` returns. */
export interface EntailmentReport {
  /** New triples written into `graph`. Running the closure twice adds nothing the second time. */
  added: number;
  rounds: number;
  /** The graph the conclusions went into: `https://holos.dev/ns#entailed` unless named. */
  graph: string;
  profile: string;
  /** Null under RDFS, which has no rules that conclude a contradiction. */
  inconsistencyCount: number | null;
  /** One per contradiction (the first thousand), with the rule and the terms it matched. */
  inconsistencies: Clash[];
}

/** A contradiction the OWL 2 RL rules found: `cax-dw`, `eq-diff1`, `prp-irp`, `cls-com`, … */
export interface Clash {
  rule: string;
  message: string;
  /** What the rule matched, in order: for `cax-dw` the individual and the two classes. */
  terms: RdfTerm[];
}

interface HolosModule {
  Store: new () => HolosStore;
  parse(text: string, format: string, base?: string | null): { quads: EngineQuad[]; prefixes: Record<string, string>; errors: EngineParseError[] };
}

/** A syntax error as the engine's `parse` reports it. Zero-based lines and columns, as editors count. */
export interface EngineParseError {
  message: string;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
}

/** A term as the engine's rdf-js graph API hands one back, triple terms included. */
interface EngineTerm {
  termType: string;
  value: string;
  language?: string;
  direction?: string;
  datatype?: { value: string };
  subject?: EngineTerm;
  predicate?: EngineTerm;
  object?: EngineTerm;
  graph?: EngineTerm;
}
type EngineQuad = Required<Pick<EngineTerm, 'subject' | 'predicate' | 'object' | 'graph'>>;

/**
 * A term as this extension reads one.
 *
 * n3 and holosdb agree on `termType` and `value`, and oxigraph did too, which is why the
 * result-walking code in `sparqlRunner` needed no change when the engine did: it was written
 * against this shape rather than against any one library.
 */
export interface RdfTerm {
  termType: string;
  value: string;
  language?: string;
  datatype?: { value: string };
}

export interface RdfQuad {
  subject: RdfTerm;
  predicate: RdfTerm;
  object: RdfTerm;
}

function holos(): HolosModule {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('semops-wasm-node') as HolosModule;
}

/**
 * n3 quads as one N-Quads document.
 *
 * N-Quads because it carries a graph name, streams a line at a time, and needs no prefixes to
 * round-trip. A write error is thrown rather than swallowed: a graph that only partly arrived
 * would make every query quietly under-report, which looks like the data getting smaller
 * rather than like a bug.
 */
export function quadsToNQuads(quads: Quad[]): string {
  if (quads.length === 0) return '';
  const writer = new Writer({ format: 'N-Quads' });
  for (const q of quads) writer.addQuad(q);
  let text = '';
  let failure: Error | undefined;
  // n3's Writer.end is callback-style but synchronous for an in-memory sink, so the result is
  // available by the time it returns.
  writer.end((err: Error | null, result: string) => {
    if (err) failure = err;
    else text = result;
  });
  if (failure) throw failure;
  return text;
}

/** An empty store. The caller owns it and should `free()` it. */
export function emptyStore(): HolosStore {
  const { Store } = holos();
  return new Store();
}

/** An empty store holding these quads. The caller owns it and should `free()` it. */
export function storeWithQuads(quads: Quad[]): HolosStore {
  const store = emptyStore();
  const text = quadsToNQuads(quads);
  if (text) store.load(text, 'nquads', undefined);
  return store;
}

/**
 * What `query` returned for a CONSTRUCT, as n3 quads.
 *
 * The binding hands back one N-Triples string per triple with no trailing separator, so the
 * separator is added here. A non-array, or an array of anything but strings, means the query
 * was not a CONSTRUCT — an ASK returns a boolean and a SELECT returns term rows — which is a
 * caller error rather than an empty result, so it is reported as one.
 */
export function constructedQuads(result: unknown): Quad[] {
  if (typeof result === 'boolean') {
    throw new Error('expected a CONSTRUCT, not an ASK');
  }
  if (!Array.isArray(result)) {
    throw new Error(`expected a CONSTRUCT; got ${typeof result}`);
  }
  if (result.length === 0) return [];
  if (typeof result[0] !== 'string') {
    throw new Error('expected a CONSTRUCT, not a SELECT');
  }
  const nt = (result as string[]).map((line) => `${line} .`).join('\n');
  return new Parser({ format: 'N-Triples' }).parse(nt);
}

/**
 * The IRI prefix a skolemised blank node wears while it is inside the store.
 *
 * Long and specific so it cannot collide with anything an ontology declares, and greppable
 * so a leak into a file is obvious.
 */
const SKOLEM = 'urn:x-holos-skolem:';

/**
 * A graph whose blank nodes are IRIs, so its labels survive a round trip through a document.
 *
 * Blank node labels are document-scoped: a parser may rename them, and both holosdb and n3
 * do. That is fine when results are only *reported* — `sparqlRunner` never correlates a
 * finding back to an input term — and fatal when they are *diffed*, which is what
 * `repairEngine` does: it compares the store before and after an update and then writes the
 * result back over the user's file.
 *
 * Replacing each blank node with a stable IRI makes every label round-trip exactly, so a diff
 * can be computed on plain term equality and the file keeps the labels it had.
 *
 * **It changes what the data means, so it is opt-in.** A skolemised node answers `isBlank()`
 * with false, so any query that asks would get a different answer. `repairEngine` is the only
 * caller, no repair template mentions `isBlank` or matches a blank-node pattern, and
 * `repairEngine.test.ts` asserts that stays true.
 */
export function skolemise(quads: Quad[]): Quad[] {
  return quads.map((q) => {
    const subject = q.subject.termType === 'BlankNode'
      ? DataFactory.namedNode(SKOLEM + q.subject.value)
      : q.subject;
    const object = q.object.termType === 'BlankNode'
      ? DataFactory.namedNode(SKOLEM + q.object.value)
      : q.object;
    if (subject === q.subject && object === q.object) return q;
    return DataFactory.quad(subject as never, q.predicate as never, object as never, q.graph);
  });
}

/** The inverse of `skolemise`. A term that was never skolemised passes through untouched. */
export function deskolemise(quads: Quad[]): Quad[] {
  const back = (t: Quad['subject'] | Quad['object']) =>
    t.termType === 'NamedNode' && t.value.startsWith(SKOLEM)
      ? DataFactory.blankNode(t.value.slice(SKOLEM.length))
      : t;
  return quads.map((q) => {
    const subject = back(q.subject);
    const object = back(q.object);
    if (subject === q.subject && object === q.object) return q;
    return DataFactory.quad(subject as never, q.predicate as never, object as never, q.graph);
  });
}

/** Everything a store holds, as n3 quads. Graph names survive; `dump` uses N-Quads. */
export function storeQuads(store: HolosStore): Quad[] {
  const nq = store.dump('nquads');
  if (!nq.trim()) return [];
  return new Parser({ format: 'N-Quads' }).parse(nq);
}

/**
 * The engine's tolerant parse: every quad that parses, the prefixes in the order the document
 * declares them, and every syntax error with its line and column. Where n3 stops at the first
 * error, this keeps going where the format allows: N-Triples and N-Quads at the next line,
 * Turtle and TriG at the statement after the mistake, in its graph (since 0.34.1,
 * pwin/SemopsSystem#92; a string left open still runs to the end of the file). RDF/XML stops at
 * its first mistake, keeping the quads before it, and places the mistake on its tag.
 *
 * Two callers. `rdf/formats/n3Family` calls it only after n3 has refused a Turtle-family
 * document, because on one that parses n3 is about three times faster (11-17ms against
 * 43-55ms for 4,830 quads on 0.34.1). `rdf/formats/rdfxml` calls it for every RDF/XML
 * document, where it is faster than the JavaScript parser it replaced and reports the
 * document's prefixes, which that one never did.
 *
 * No base is given, so a relative IRI is an error. In Turtle its triple is left out, where n3
 * keeps it for `checks/malformed` to report, but only on a path that already has an error. In
 * RDF/XML the parse stops there, as the previous parser's did.
 *
 * The quads come back as n3's own, so code downstream sees the objects it always has.
 */
export function parseKeepingGoing(text: string, format: 'turtle' | 'trig' | 'ntriples' | 'nquads' | 'rdfxml'): { quads: Quad[]; prefixes: Record<string, string>; errors: EngineParseError[] } {
  const parsed = holos().parse(text, format, null);
  return { quads: parsed.quads.map(toN3Quad), prefixes: parsed.prefixes, errors: parsed.errors };
}

function toN3Quad(q: EngineQuad): Quad {
  return DataFactory.quad(toN3Term(q.subject) as never, toN3Term(q.predicate) as never, toN3Term(q.object) as never, toN3Term(q.graph) as never);
}

/**
 * One term, as n3 would have made it. Written out rather than n3's `DataFactory.fromTerm`, which
 * drops a literal's base direction: `"x"@ar--rtl` came back as `"x"@ar` (n3 2.2.0).
 */
function toN3Term(t: EngineTerm): Quad['subject'] | Quad['object'] | Quad['graph'] {
  switch (t.termType) {
    case 'NamedNode':
      return DataFactory.namedNode(t.value);
    case 'BlankNode':
      return DataFactory.blankNode(t.value);
    case 'Literal':
      if (t.language) {
        return t.direction === 'ltr' || t.direction === 'rtl'
          ? DataFactory.literal(t.value, { language: t.language, direction: t.direction })
          : DataFactory.literal(t.value, t.language);
      }
      return DataFactory.literal(t.value, DataFactory.namedNode(t.datatype?.value ?? 'http://www.w3.org/2001/XMLSchema#string'));
    case 'Quad':
      return toN3Quad(t as EngineQuad) as unknown as Quad['object'];
    case 'DefaultGraph':
      return DataFactory.defaultGraph();
    default:
      throw new Error(`the engine returned a term of type ${t.termType}`);
  }
}
