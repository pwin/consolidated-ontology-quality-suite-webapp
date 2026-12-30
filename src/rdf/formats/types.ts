export type RdfFormat = 'turtle' | 'trig' | 'ntriples' | 'nquads' | 'rdfxml' | 'manchester';

export interface FormatInfo {
  id: RdfFormat;
  label: string;
  /** File extensions this format is unambiguously associated with (no other supported format shares them). */
  extensions: string[];
  languageId: string;
  /** True for the four RDF-triple-serialization formats that carry the exact same graph losslessly; false for formats that only round-trip an OWL-axiom subset. */
  losslessGraph: boolean;
}

export const FORMATS: Record<RdfFormat, FormatInfo> = {
  turtle: { id: 'turtle', label: 'Turtle', extensions: ['.ttl'], languageId: 'turtle', losslessGraph: true },
  trig: { id: 'trig', label: 'TriG', extensions: ['.trig'], languageId: 'trig', losslessGraph: true },
  ntriples: { id: 'ntriples', label: 'N-Triples', extensions: ['.nt'], languageId: 'ntriples', losslessGraph: true },
  nquads: { id: 'nquads', label: 'N-Quads', extensions: ['.nq'], languageId: 'nquads', losslessGraph: true },
  rdfxml: { id: 'rdfxml', label: 'RDF/XML', extensions: ['.rdf'], languageId: 'rdfxml', losslessGraph: true },
  manchester: { id: 'manchester', label: 'OWL Manchester Syntax', extensions: ['.omn'], languageId: 'owl-manchester', losslessGraph: false },
};

/**
 * A syntax error. Lines and columns are zero-based, as editors count. `line` is always there;
 * the rest only where the parser gave a position: the engine's tolerant parse does
 * (`rdf/holosStore.parseKeepingGoing`), n3 and the RDF/XML parser give a line at most.
 */
export interface ParseError {
  message: string;
  line: number;
  column?: number;
  endLine?: number;
  endColumn?: number;
}

export interface ParseResult {
  quads: import('../rdfjs').Quad[];
  prefixes: Record<string, string>;
  errors: ParseError[];
}
