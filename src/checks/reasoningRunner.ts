import type { Quad } from '../rdf/rdfjs';
import { Clash, constructedQuads, EntailmentReport, HolosStore, RdfTerm, storeWithQuads } from '../rdf/holosStore';
import type { ResultRow } from '../types';

/**
 * The reasoning tier: HOLOS's OWL 2 RL closure, from `Store.entail('owl-rl')` in the same
 * `semops-wasm-node` module that runs the SPARQL and SHACL checks.
 *
 * Until 0.19.0 this ran a hand-written N3 ruleset (`resources/reasoning/core-rules.n3`) on
 * the EYE reasoner (`eyereasoner`, Prolog compiled to WebAssembly). HOLOS's closure is the
 * whole OWL 2 RL/RDF ruleset rather than a subset of it, finds the contradictions by rule
 * rather than through marker triples, and took 40-130ms on a 4,830-quad ontology where EYE
 * took 1.5-3s. It also fixed a silent failure: EYE's range rule concluded triples with a
 * literal subject (`3 a xsd:integer`), which the Turtle parser reading its output refused, so
 * any ontology that gave a range to a property used with a literal got no reasoning findings
 * at all, and an empty "Show inferred" overlay.
 *
 * Not an OWL 2 DL reasoner: complete DL reasoning (HermiT, Pellet) remains the Python CLI's
 * deep validation.
 */

/**
 * At most this many new triples. Beyond it the engine refuses the closure and writes nothing,
 * and the run says the tier did not run. Lower than the engine's own default of ten million,
 * because the store lives in the extension host's WebAssembly memory, shared with the SPARQL
 * and SHACL engines. An ontology closes into thousands of triples; it is a large data graph
 * that comes near this.
 */
export const REASONING_BUDGET = 1_000_000;

/**
 * The registry check each OWL 2 RL contradiction rule reports as, with the value its `.rq`
 * twin binds.
 *
 * REA-001 to REA-004 also run as queries over the asserted triples
 * (`sparql/reasoning/REA-00x.rq`). Reported here with the same focus, path and value, an
 * asserted contradiction merges with the query's finding into one row, and one only the
 * closure shows (a type inherited through `rdfs:subClassOf`, a self-loop through a
 * sub-property) is added. The registry describes all four as holding after the closure, which
 * the queries alone cannot see.
 *
 * `semops check` leaves those four to the queries and reports only REA-005 and REA-006 from
 * the closure. This extension has reported REA-001 from the closure since 0.13.2, so it reports
 * the other three the same way rather than dropping what it already found.
 *
 * REA-005 and REA-006 follow `semops check` (SemopsSystem `semops-checks/src/run/reasoning.rs`):
 * the same rules, focus, value and message.
 */
interface Mapping {
  checkId: string;
  title: string;
  /** Focus, path and values, read from the clash's terms. */
  read(terms: RdfTerm[]): { focus: RdfTerm; path: string | null; values: RdfTerm[] } | undefined;
  message(terms: RdfTerm[], clash: Clash): string;
}

const AFTER = 'after the OWL 2 RL closure';

const DISJOINT: Mapping = {
  checkId: 'REA-001',
  title: 'Individual in two disjoint classes (post-closure)',
  // REA-001.rq binds `sh:value ?c1, ?c2`.
  read: ([x, c1, c2]) => (x && c1 && c2 ? { focus: x, path: null, values: [c1, c2] } : undefined),
  message: ([x, c1, c2], clash) =>
    `${name(x)} is a member of both ${name(c1)} and ${name(c2)} ${AFTER}, and the two are declared owl:disjointWith each other (rule ${clash.rule}).`,
};

const ASYMMETRIC: Mapping = {
  checkId: 'REA-002',
  title: 'Asymmetric property holds in both directions',
  // REA-002.rq: focus ?s, path ?p, value ?o.
  read: ([s, p, o]) => (s && p && o ? { focus: s, path: p.value, values: [o] } : undefined),
  message: ([s, p, o], clash) =>
    `Asymmetric property ${name(p)} holds in both directions between ${name(s)} and ${name(o)} ${AFTER} (rule ${clash.rule}).`,
};

const IRREFLEXIVE: Mapping = {
  checkId: 'REA-003',
  title: 'Irreflexive property asserted as a self-loop',
  // REA-003.rq: focus ?s, path ?p, and no value, so the value is the focus.
  read: ([s, p]) => (s && p ? { focus: s, path: p.value, values: [] } : undefined),
  message: ([s, p], clash) => `Irreflexive property ${name(p)} relates ${name(s)} to itself ${AFTER} (rule ${clash.rule}).`,
};

const NOTHING: Mapping = {
  checkId: 'REA-004',
  title: 'Individual inferred to be a member of owl:Nothing',
  // REA-004.rq: focus ?i, and no value.
  read: ([i]) => (i ? { focus: i, path: null, values: [] } : undefined),
  message: ([i], clash) =>
    `${name(i)} is a member of owl:Nothing ${AFTER} (rule ${clash.rule}), so at least one class it is typed with is unsatisfiable.`,
};

const SAME_AND_DIFFERENT: Mapping = {
  checkId: 'REA-005',
  title: 'Individual both owl:sameAs and owl:differentFrom the same node',
  read: ([a, b]) => (a ? { focus: a, path: null, values: b ? [b] : [] } : undefined),
  message: ([a, b], clash) => `${name(a)} is both owl:sameAs and owl:differentFrom ${b ? name(b) : '?'}, ${AFTER} (rule ${clash.rule}).`,
};

/** Any other rule, including ones a later engine adds: still a contradiction, so reported. */
const UNCLASSIFIED: Mapping = {
  checkId: 'REA-006',
  title: 'Reasoner-derived contradiction (unclassified)',
  read: ([first, ...rest]) => (first ? { focus: first, path: null, values: rest } : undefined),
  message: (terms, clash) => `The OWL 2 RL closure is contradictory: ${anonymise(clash.message, terms)} (rule ${clash.rule}).`,
};

const BY_RULE: Record<string, Mapping> = {
  'cax-dw': DISJOINT,
  'prp-asyp': ASYMMETRIC,
  'prp-irp': IRREFLEXIVE,
  'cls-nothing2': NOTHING,
  'eq-diff1': SAME_AND_DIFFERENT,
  'eq-diff2': SAME_AND_DIFFERENT,
};

/**
 * Rules whose contradiction another check already reports, so reporting it here too would
 * give one defect two findings: two values of a functional data property (`prp-fp`) is
 * LOG-002's, and an ill-typed literal (`dt-not-type`) is DAT-001's. SemOps System reports both
 * from 0.36.0 (SemopsSystem#118), comparing literals by value, and its own `semops check`
 * leaves them to those two checks for the same reason; so does this.
 */
const COVERED_ELSEWHERE = new Set(['prp-fp', 'dt-not-type']);

/** The ids this tier can report, for the test that holds them to the registry. */
export const REASONING_CHECK_IDS = [DISJOINT, ASYMMETRIC, IRREFLEXIVE, NOTHING, SAME_AND_DIFFERENT, UNCLASSIFIED].map((m) => ({
  checkId: m.checkId,
  title: m.title,
}));

const ANONYMOUS = '[a blank node]';

/** A term as a message names it: an IRI bare, as the other checks write them, a blank node never by its label. */
function name(term: RdfTerm): string {
  if (term.termType === 'BlankNode') return ANONYMOUS;
  if (term.termType === 'Literal') return `"${term.value}"`;
  return term.value;
}

/** The engine's own message, with any blank node label it names replaced, as `shaclRunner` does. */
function anonymise(message: string, terms: RdfTerm[]): string {
  let out = message;
  for (const t of terms) if (t.termType === 'BlankNode') out = out.split(`_:${t.value}`).join(ANONYMOUS);
  return out;
}

/** As `sparqlRunner`'s rendering: values distinct, sorted and joined, or the focus when there are none. */
function joinedValue(values: RdfTerm[], focus: RdfTerm): string {
  if (values.length === 0) return focus.value;
  return [...new Set(values.map((v) => v.value))].sort().join(', ');
}

/** The closure of `quads` in a store of its own. The caller frees the store. */
function close(quads: Quad[]): { store: HolosStore; report: EntailmentReport } {
  const store = storeWithQuads(quads);
  try {
    return { store, report: store.entail('owl-rl', null, REASONING_BUDGET) };
  } catch (err) {
    store.free?.();
    throw err;
  }
}

/**
 * The contradictions the OWL 2 RL closure of `quads` finds, as findings.
 *
 * Throws when the closure cannot be computed, which in practice means more than
 * `REASONING_BUDGET` new triples: the caller says the tier did not run rather than reporting
 * a run with nothing found.
 */
export function runReasoningChecks(quads: Quad[]): ResultRow[] {
  const { store, report } = close(quads);
  store.free?.();
  return clashesToRows(report.inconsistencies);
}

export function clashesToRows(clashes: Clash[]): ResultRow[] {
  const rows: ResultRow[] = [];
  for (const clash of clashes) {
    if (COVERED_ELSEWHERE.has(clash.rule)) continue;
    const mapping = BY_RULE[clash.rule] ?? UNCLASSIFIED;
    const read = mapping.read(clash.terms);
    // A focus node is an IRI or a blank node. No rule here puts a literal first, and a
    // finding about one would have nowhere in the document to point.
    if (!read || (read.focus.termType !== 'NamedNode' && read.focus.termType !== 'BlankNode')) continue;
    rows.push({
      checkId: mapping.checkId,
      category: 'reasoning',
      title: mapping.title,
      severity: 'Violation',
      focusNode: read.focus.value,
      focusIsBlank: read.focus.termType === 'BlankNode',
      path: read.path,
      value: joinedValue(read.values, read.focus),
      message: mapping.message(clash.terms, clash),
      remediation: 'Review the conflicting assertions above and correct or remove one of them.',
      sources: ['reasoning'],
    });
  }
  return rows;
}

const RDF = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';
const RDFS = 'http://www.w3.org/2000/01/rdf-schema#';
const OWL = 'http://www.w3.org/2002/07/owl#';
const XSD = 'http://www.w3.org/2001/XMLSchema#';
const BUILT_IN = [RDF, RDFS, OWL, XSD];
const UNIVERSAL = new Set([`${OWL}Thing`, `${RDFS}Resource`]);

/**
 * True for a conclusion every OWL 2 RL closure draws whatever the ontology says, which would
 * bury the informative ones in an overlay.
 *
 * - Reflexive: every class is its own subclass and equivalent (`scm-cls`), every property its
 *   own sub-property (`scm-op`, `scm-dp`), every individual in an equality its own `owl:sameAs`.
 * - About the built-in vocabulary: `owl:Nothing rdfs:subClassOf ex:Dog`,
 *   `rdf:type rdfs:subPropertyOf rdf:type`.
 * - That something is an `owl:Thing` or an `rdfs:Resource`.
 */
export function isTrivialEntailment(q: Quad): boolean {
  if (q.subject.termType === q.object.termType && q.subject.value === q.object.value) return true;
  if (q.subject.termType === 'NamedNode' && BUILT_IN.some((ns) => q.subject.value.startsWith(ns))) return true;
  return q.object.termType === 'NamedNode' && UNIVERSAL.has(q.object.value);
}

/**
 * What the OWL 2 RL closure of `quads` adds to them, less the trivial conclusions
 * (`isTrivialEntailment`), as quads in the default graph: the Graph View's "Show inferred"
 * overlay (`webviews/graphView.ts`), which draws them dashed beside the asserted graph.
 *
 * Read back through a CONSTRUCT rather than `match`, for the reason `rdf/holosStore.ts` gives.
 * Throws as `runReasoningChecks` does.
 */
export function computeInferredClosure(quads: Quad[]): Quad[] {
  const { store, report } = close(quads);
  try {
    const entailed = constructedQuads(store.query(`CONSTRUCT { ?s ?p ?o } WHERE { GRAPH <${report.graph}> { ?s ?p ?o } }`, undefined));
    return entailed.filter((q) => !isTrivialEntailment(q));
  } finally {
    store.free?.();
  }
}
