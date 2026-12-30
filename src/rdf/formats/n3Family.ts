import { parseKeepingGoing, serializeQuads } from '../holosStore';
import type { Quad } from '../rdfjs';
import type { RdfFormat, ParseResult } from './types';

/**
 * Turtle, TriG, N-Triples and N-Quads, the Turtle family of formats, read and written by the
 * extension's own engine, SemOps System's semops-wasm-node.
 *
 * Reading keeps going past a syntax error where the format allows (`parseKeepingGoing`): the
 * outline, hover, completion and Convert's "convert only what parsed successfully" all see every
 * quad around a mistake, and every mistake is reported with its line and column.
 *
 * Until 0.20.0 n3 parsed these first and the engine only after n3 refused a document, because
 * n3 was the faster on a document that parses. The engine reads them alone now (4.6ms with n3
 * against 10.2ms for gist's 2,533 quads on 0.37.2: a difference no one sees on an edit).
 */
export function parseN3Family(text: string, format: 'turtle' | 'trig' | 'ntriples' | 'nquads'): ParseResult {
  const { quads, prefixes, errors } = parseKeepingGoing(text, format);
  return { quads, prefixes, errors };
}

/**
 * Quads as a document in `format`, written by the engine: the prefixes declared and used where
 * the format has them (Turtle, TriG), and every literal's lexical form as it is.
 */
export async function serializeN3Family(quads: Quad[], format: 'turtle' | 'trig' | 'ntriples' | 'nquads', prefixes: Record<string, string> = {}): Promise<string> {
  return serializeQuads(quads, format, format === 'turtle' || format === 'trig' ? prefixes : null);
}

export function isN3Family(format: RdfFormat): format is 'turtle' | 'trig' | 'ntriples' | 'nquads' {
  return format === 'turtle' || format === 'trig' || format === 'ntriples' || format === 'nquads';
}
