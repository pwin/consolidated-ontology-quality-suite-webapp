import { Parser, Writer, Quad } from 'n3';
import { parseKeepingGoing } from '../holosStore';
import type { RdfFormat, ParseResult, ParseError } from './types';

const LINE_FROM_MESSAGE = /on line (\d+)/i;

/**
 * Past this many characters a document n3 cannot parse is not parsed a second time. The
 * engine's parse is synchronous and blocks the extension host: about 250ms at this size on
 * engine 0.34.1, and it is run on every debounced edit while the document stays broken.
 */
export const RECOVERY_MAX_CHARS = 2_000_000;

const N3_FORMAT_STRING: Record<'turtle' | 'trig' | 'ntriples' | 'nquads', string> = {
  turtle: 'text/turtle',
  trig: 'application/trig',
  ntriples: 'application/n-triples',
  nquads: 'application/n-quads',
};

/**
 * Turtle, TriG, N-Triples, and N-Quads are all handled directly by N3.js
 * (the same Turtle-family grammar, varying only in named-graph and
 * prefix-abbreviation support) -- no extra dependency needed for four of
 * the six formats.
 *
 * n3 stops at the first syntax error and throws, which used to leave a document with one
 * mistake holding no quads at all: the outline, hover and completion went blank, and Convert's
 * "convert only what parsed successfully" wrote an empty graph. So when n3 throws, the
 * document is parsed again by the engine, which keeps every quad around the mistake and
 * reports every error with its column (`parseKeepingGoing`). n3 stays the first parser
 * because it is about three times faster on a document that parses, which is nearly always.
 */
export function parseN3Family(text: string, format: 'turtle' | 'trig' | 'ntriples' | 'nquads'): ParseResult {
  const prefixes: Record<string, string> = {};

  const parser = new Parser({ format: N3_FORMAT_STRING[format] });
  try {
    const quads = parser.parse(text, undefined, (prefix, iri) => {
      prefixes[prefix] = iri.value;
    });
    return { quads, prefixes, errors: [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const match = LINE_FROM_MESSAGE.exec(message);
    return recover(text, format, { message, line: match ? Number(match[1]) - 1 : 0 }, prefixes);
  }
}

/**
 * The document after n3 has refused it: the engine's quads and errors, or n3's answer (no
 * quads, its one error) when the document is too large to parse twice or the engine cannot.
 *
 * n3's error is kept when the engine finds none. The two parsers agree on every fixture this
 * project and the Python suite's testing repository carry, so that would be a disagreement
 * between them, and a reader is better told than not.
 */
function recover(text: string, format: 'turtle' | 'trig' | 'ntriples' | 'nquads', n3Error: ParseError, n3Prefixes: Record<string, string>): ParseResult {
  if (text.length > RECOVERY_MAX_CHARS) return { quads: [], prefixes: n3Prefixes, errors: [n3Error] };
  try {
    const { quads, prefixes, errors } = parseKeepingGoing(text, format);
    return { quads, prefixes, errors: errors.length > 0 ? errors : [n3Error] };
  } catch (err) {
    console.error('[ontologySuite] the engine could not re-parse a document n3 refused:', err);
    return { quads: [], prefixes: n3Prefixes, errors: [n3Error] };
  }
}

export function serializeN3Family(quads: Quad[], format: 'turtle' | 'trig' | 'ntriples' | 'nquads', prefixes: Record<string, string> = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new Writer({ format: N3_FORMAT_STRING[format], prefixes: format === 'turtle' || format === 'trig' ? prefixes : undefined });
    writer.addQuads(quads);
    writer.end((err, result) => (err ? reject(err) : resolve(result)));
  });
}

export function isN3Family(format: RdfFormat): format is 'turtle' | 'trig' | 'ntriples' | 'nquads' {
  return format === 'turtle' || format === 'trig' || format === 'ntriples' || format === 'nquads';
}
