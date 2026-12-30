import type { ParsedDocument, PrefixMap } from '../types';
import { parseKeepingGoing } from './holosStore';
import { detectFormat, parseRdf } from './serialization';

/**
 * Universal, format-aware entry point (v0.2.0): detects the serialization
 * from the file extension (content-sniffed for the ambiguous `.owl` case)
 * and parses accordingly -- Turtle/TriG/N-Triples/N-Quads and RDF/XML with the
 * engine's tolerant parse (formats/n3Family.ts, formats/rdfxml.ts), OWL Manchester Syntax
 * via the best-effort reader in rdf/formats/manchester.ts. Prefer this over `parseTurtle` for
 * any file read from disk that isn't already known to be Turtle.
 */
export async function readOntologyDocument(filePath: string, text: string): Promise<ParsedDocument> {
  const format = detectFormat(filePath, text) ?? 'turtle';
  const { quads, prefixes, errors } = await parseRdf(text, format);
  return { uri: filePath, text, quads, prefixes, errors };
}

/**
 * Parses a Turtle document with the engine, which keeps every quad around a syntax error and
 * reports each error with its line and column -- live diagnostics need a best-effort
 * document, not an all-or-nothing parse.
 */
export function parseTurtle(uri: string, text: string): ParsedDocument {
  const { quads, prefixes, errors } = parseKeepingGoing(text, 'turtle');
  return { uri, text, quads, prefixes, errors };
}

/** Parses a CONSTRUCT/query file's PREFIX block only (query bodies aren't valid Turtle). */
export function parseSparqlPrefixes(text: string): PrefixMap {
  const prefixes: PrefixMap = {};
  const re = /PREFIX\s+([\w-]*)\s*:\s*<([^>]+)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    prefixes[m[1]] = m[2];
  }
  return prefixes;
}
