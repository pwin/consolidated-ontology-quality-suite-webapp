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
 * every caller needs the same two conversions: quads out to a document on the way in, and
 * N-Triples strings back to quads on the way out, both done by the engine. Three modules need them —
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
 * reading it back came out level: `dump` and a parse 25-40ms, `match` 32-36ms. On 0.34.0, before that change, `addAll` and `match` took three to four times as
 * long as the text.
 *
 * # Blank node labels do not survive the crossing
 *
 * Adding a term programmatically preserves its label; parsing a document does not, because a
 * document's labels are document-scoped and a parser may rename them. holosdb does. So a
 * blank node that went in as `bnode0` comes back under holosdb's own label, and anything
 * correlating results with the input graph has to do it by something other than the label —
 * see `checks/merge.anonymousKey`, which matches anonymous findings positionally for exactly
 * this reason.
 *
 * # The engine's types are the package's
 *
 * From engine 0.34.2 the package's `.d.ts` names every structured value it hands out
 * (pwin/SemopsSystem#100), so the shapes below are its own rather than copies written here:
 * a field the engine renames now fails `tsc` instead of failing at run time. The copies had
 * already drifted once, saying `inconsistencyCount` was null under RDFS when the engine
 * returns 0. `HolosStore` stays this extension's narrower port, and `emptyStore` returning the
 * engine's `Store` as one is what checks that the engine still fits it.
 */
import { DataFactory, Quad } from './rdfjs';
import type * as Semops from 'semops-wasm-node';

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

/** What `HolosStore.update` returns: quads inserted and deleted, graphs created and dropped. */
export type UpdateOutcome = Semops.UpdateReport;

/**
 * What `HolosStore.entail` returns: the triples added to `graph` (`https://holos.dev/ns#entailed`
 * unless named), and each contradiction the OWL 2 RL rules found, the first thousand of them.
 * Running the closure twice adds nothing the second time.
 */
export type EntailmentReport = Semops.EntailReport;

/**
 * A contradiction the OWL 2 RL rules found: `cax-dw`, `eq-diff1`, `prp-irp`, `cls-com`, …, with
 * what the rule matched, in order: for `cax-dw` the individual and the two classes.
 */
export type Clash = Semops.Inconsistency;

type HolosModule = typeof Semops;

/** A syntax error as the engine's `parse` reports it. Zero-based lines and columns, as editors count. */
export type EngineParseError = Semops.ParseError;

/** A term as the engine hands one back, triple terms and a quad's default graph included. */
type EngineTerm = Semops.Term | Semops.DefaultGraph;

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
 * Quads as one N-Quads document, written by the engine.
 *
 * N-Quads because it carries a graph name, streams a line at a time, and needs no prefixes to
 * round-trip. A write error is thrown rather than swallowed: a graph that only partly arrived
 * would make every query quietly under-report, which looks like the data getting smaller
 * rather than like a bug.
 */
export function quadsToNQuads(quads: Quad[]): string {
  if (quads.length === 0) return '';
  return holos().serialize(quads, 'nquads', null);
}

/**
 * Quads as a document in `format`, written by the engine, with `prefixes` declared and used
 * where the format has them.
 */
export function serializeQuads(quads: Quad[], format: 'turtle' | 'trig' | 'ntriples' | 'nquads', prefixes: Record<string, string> | null): string {
  return holos().serialize(quads, format, prefixes);
}

/**
 * A document read all or nothing: its quads, or the first syntax error, thrown. For text the
 * engine wrote, which is well formed, so an error there is a bug, and for a caller that skips a
 * document that does not parse.
 */
export function parseOrThrow(text: string, format: 'turtle' | 'ntriples' | 'nquads'): Quad[] {
  const parsed = holos().parse(text, format, null);
  if (parsed.errors.length > 0) {
    const e = parsed.errors[0];
    throw new Error(`${e.message} (line ${e.line + 1}, column ${e.column + 1})`);
  }
  return parsed.quads.map(toRdfjsQuad);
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
 * What `query` returned for a CONSTRUCT, as quads.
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
  return parseOrThrow(nt, 'ntriples');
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

/** Everything a store holds, as quads. Graph names survive; `dump` uses N-Quads. */
export function storeQuads(store: HolosStore): Quad[] {
  const nq = store.dump('nquads');
  if (!nq.trim()) return [];
  return parseOrThrow(nq, 'nquads');
}

/**
 * The engine's tolerant parse: every quad that parses, the prefixes in the order the document
 * declares them, and every syntax error with its line and column. It keeps going past an error
 * where the format allows: N-Triples and N-Quads at the next line,
 * Turtle and TriG at the statement after the mistake, in its graph (since 0.34.1,
 * pwin/SemopsSystem#92). A short string left open ends at its line (since 0.34.2,
 * pwin/SemopsSystem#101); only a long one (`"""`) still runs to the end of the file. RDF/XML stops at
 * its first mistake, keeping the quads before it, and places the mistake on its tag.
 *
 * Every document the extension reads comes through here: `rdf/formats/n3Family` for Turtle,
 * TriG, N-Triples and N-Quads, and `rdf/formats/rdfxml` for RDF/XML. n3 used to parse the
 * Turtle family first, as about twice as fast on a document that parses (4.6ms against 10.2ms
 * for gist's 2,533 quads on 0.37.2); the extension reads RDF with its own engine alone now.
 *
 * No base is given, so a relative IRI is an error, and its triple is left out.
 *
 * The quads come back made by `rdf/rdfjs`'s factory, each term with `equals`.
 */
export function parseKeepingGoing(text: string, format: 'turtle' | 'trig' | 'ntriples' | 'nquads' | 'rdfxml'): { quads: Quad[]; prefixes: Record<string, string>; errors: EngineParseError[] } {
  const parsed = holos().parse(text, format, null);
  return { quads: parsed.quads.map(toRdfjsQuad), prefixes: parsed.prefixes, errors: parsed.errors };
}

function toRdfjsQuad(q: Semops.Quad | Semops.TripleTerm): Quad {
  return DataFactory.quad(toRdfjsTerm(q.subject) as never, toRdfjsTerm(q.predicate) as never, toRdfjsTerm(q.object) as never, toRdfjsTerm(q.graph) as never);
}

/** One term the engine returned, made by `rdf/rdfjs`'s factory, a literal's base direction kept. */
function toRdfjsTerm(t: EngineTerm): Quad['subject'] | Quad['object'] | Quad['graph'] {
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
      return DataFactory.literal(t.value, DataFactory.namedNode(t.datatype.value));
    case 'Quad':
      return toRdfjsQuad(t) as unknown as Quad['object'];
    case 'DefaultGraph':
      return DataFactory.defaultGraph();
    default:
      throw new Error(`the engine returned a term of type ${(t as { termType: string }).termType}`);
  }
}
