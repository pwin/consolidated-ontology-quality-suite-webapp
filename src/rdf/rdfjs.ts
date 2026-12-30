/**
 * RDF terms and quads in the rdf-js data model (https://rdf.js.org/data-model-spec/), and a
 * `DataFactory` to make them.
 *
 * The extension's own, in place of n3's. The engine, semops-wasm-node, reads and writes any
 * object of this shape, and `holosStore`'s parses hand back terms made here, so `equals` works
 * on every term the extension holds. `termEquals` compares any two rdf-js terms, whoever made
 * them.
 *
 * The types are declared here, member for member as `@rdfjs/types` has them, rather than
 * imported from it: the DSL's declarations (ts-plugin-build.js) ship this file to the user's
 * project, which need not have `@rdfjs/types`. `npmPackage.test.ts` checks they still match.
 */

export type TermType = 'NamedNode' | 'BlankNode' | 'Literal' | 'Variable' | 'DefaultGraph' | 'Quad';

/** What every term has. A `Term` is one of the six kinds below, told apart by `termType`. */
interface TermBase {
  termType: TermType;
  value: string;
  equals(other: Term | null | undefined): boolean;
}

export type Term = NamedNode | BlankNode | Literal | Variable | DefaultGraph | Quad;

export interface NamedNode<Iri extends string = string> extends TermBase {
  termType: 'NamedNode';
  value: Iri;
}

export interface BlankNode extends TermBase {
  termType: 'BlankNode';
}

export interface Literal extends TermBase {
  termType: 'Literal';
  language: string;
  /** The base direction of a directional language-tagged string (RDF 1.2): `"x"@ar--rtl`. */
  direction?: 'ltr' | 'rtl' | '' | null;
  datatype: NamedNode;
}

export interface Variable extends TermBase {
  termType: 'Variable';
}

export interface DefaultGraph extends TermBase {
  termType: 'DefaultGraph';
  value: '';
}

export type Quad_Subject = NamedNode | BlankNode | Quad | Variable;
export type Quad_Predicate = NamedNode | Variable;
export type Quad_Object = NamedNode | Literal | BlankNode | Quad | Variable;
export type Quad_Graph = DefaultGraph | NamedNode | BlankNode | Variable;

export interface Quad extends TermBase {
  termType: 'Quad';
  value: '';
  subject: Quad_Subject;
  predicate: Quad_Predicate;
  object: Quad_Object;
  graph: Quad_Graph;
}

const XSD_STRING = 'http://www.w3.org/2001/XMLSchema#string';
const RDF_LANG_STRING = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#langString';
const RDF_DIR_LANG_STRING = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#dirLangString';

/** Whether two terms are the same RDF term, whoever made them. */
export function termEquals(a: Term | null | undefined, b: Term | null | undefined): boolean {
  if (!a || !b) return a === b;
  if (a.termType !== b.termType || a.value !== b.value) return false;
  if (a.termType === 'Literal') {
    const l = b as Literal;
    return (
      a.language === l.language &&
      a.datatype.value === l.datatype.value &&
      (a.direction ?? '') === (l.direction ?? '')
    );
  }
  if (a.termType === 'Quad') return quadEquals(a, b as Quad);
  return true;
}

/** Whether two quads are the same, graph included. */
export function quadEquals(a: Quad, b: Quad): boolean {
  return (
    termEquals(a.subject, b.subject) &&
    termEquals(a.predicate, b.predicate) &&
    termEquals(a.object, b.object) &&
    termEquals(a.graph, b.graph)
  );
}

function withEquals<T extends Term>(term: T): T {
  return Object.assign(term, { equals: (other: Term | null | undefined) => termEquals(term, other) });
}

let blankCounter = 0;

function namedNode<I extends string = string>(value: I): NamedNode<I> {
  return withEquals({ termType: 'NamedNode', value } as NamedNode<I>);
}

/** A blank node; with no label, a fresh one, `bnode0`, `bnode1`, ..., unlikely in a hand-written document. */
function blankNode(value?: string): BlankNode {
  return withEquals({ termType: 'BlankNode', value: value ?? `bnode${blankCounter++}` } as BlankNode);
}

/**
 * A literal. `languageOrDatatype` is a language tag, `{ language, direction }`, or a datatype;
 * absent, the literal is an `xsd:string`.
 */
function literal(value: string, languageOrDatatype?: string | NamedNode | { language: string; direction?: 'ltr' | 'rtl' | '' | null }): Literal {
  let language = '';
  let direction: string | undefined;
  let datatype: NamedNode;
  if (typeof languageOrDatatype === 'string') {
    language = languageOrDatatype;
    datatype = namedNode(RDF_LANG_STRING);
  } else if (languageOrDatatype && 'termType' in languageOrDatatype) {
    datatype = namedNode(languageOrDatatype.value);
  } else if (languageOrDatatype && 'language' in languageOrDatatype) {
    language = languageOrDatatype.language;
    direction = languageOrDatatype.direction || undefined;
    datatype = namedNode(direction ? RDF_DIR_LANG_STRING : RDF_LANG_STRING);
  } else {
    datatype = namedNode(XSD_STRING);
  }
  const term = { termType: 'Literal', value, language, datatype } as Literal;
  if (direction) term.direction = direction as 'ltr' | 'rtl';
  return withEquals(term);
}

function variable(value: string): Variable {
  return withEquals({ termType: 'Variable', value } as Variable);
}

const DEFAULT_GRAPH: DefaultGraph = withEquals({ termType: 'DefaultGraph', value: '' } as DefaultGraph);

function defaultGraph(): DefaultGraph {
  return DEFAULT_GRAPH;
}

function quad(subject: Quad_Subject, predicate: Quad_Predicate, object: Quad_Object, graph?: Quad_Graph): Quad {
  const q = { termType: 'Quad', value: '', subject, predicate, object, graph: graph ?? DEFAULT_GRAPH } as Quad;
  return Object.assign(q, { equals: (other: Term | null | undefined) => !!other && other.termType === 'Quad' && quadEquals(q, other as Quad) });
}

/** A copy of any rdf-js term, made by this factory. */
function fromTerm<T extends Term>(term: T): T {
  switch (term.termType) {
    case 'NamedNode':
      return namedNode(term.value) as unknown as T;
    case 'BlankNode':
      return blankNode(term.value) as unknown as T;
    case 'Literal': {
      const direction = term.direction;
      if (term.language) return literal(term.value, direction ? { language: term.language, direction } : term.language) as unknown as T;
      return literal(term.value, namedNode(term.datatype.value)) as unknown as T;
    }
    case 'Variable':
      return variable(term.value) as unknown as T;
    case 'DefaultGraph':
      return DEFAULT_GRAPH as unknown as T;
    case 'Quad':
      return fromQuad(term) as unknown as T;
  }
  throw new Error(`not an rdf-js term: ${JSON.stringify(term)}`);
}

/** A copy of any rdf-js quad, made by this factory. */
function fromQuad(q: Quad): Quad {
  return quad(fromTerm(q.subject), fromTerm(q.predicate), fromTerm(q.object), fromTerm(q.graph));
}

/** The rdf-js `DataFactory`, with n3's names, so `const { namedNode, quad } = DataFactory` reads as before. */
export const DataFactory = { namedNode, blankNode, literal, variable, defaultGraph, quad, triple: quad, fromTerm, fromQuad };
