import { describe, expect, it } from 'vitest';
import { parseTurtle, readOntologyDocument } from './parseDocument';
import { parseN3Family } from './formats/n3Family';

/**
 * The engine's tolerant parse keeps going past a syntax error. (Until 0.19.0 n3 alone read these
 * documents, stopping at the first mistake, so a document with one held no quads at all.)
 */
describe('a Turtle-family document with a syntax error', () => {
  const broken = [
    '@prefix ex: <http://example.org/> .',
    'ex:before ex:p ex:o .',
    'ex:bad ex:p "unterminated ; ex:q ex:r .',
    '',
    'ex:after ex:p "kept"@ar--rtl .',
  ].join('\n');

  it('keeps what parses on both sides of the mistake, and says where it is', () => {
    const doc = parseN3Family(
      '@prefix ex: <http://example.org/> .\nex:before ex:p ex:o .\nex:bad ex:p ex:q ex:r .\nex:next ex:p ex:o .\nex:last ex:p ex:o .\n',
      'turtle',
    );
    const subjects = doc.quads.map((q) => q.subject.value);
    expect(subjects).toContain('http://example.org/before');
    // The statement straight after the mistake. Engine 0.34.0 lost it, resuming at the `.`
    // after the one it failed on (pwin/SemopsSystem#92, fixed in 0.34.1).
    expect(subjects).toContain('http://example.org/next');
    expect(subjects).toContain('http://example.org/last');
    expect(doc.prefixes).toEqual({ ex: 'http://example.org/' });
    expect(doc.errors.length).toBeGreaterThan(0);
    // Zero-based, as editors count: the mistake is on the third line.
    expect(doc.errors[0].line).toBe(2);
    expect(doc.errors[0].column).toBeGreaterThan(0);
  });

  it('hands back rdf-js terms with `equals`, a directional string included', async () => {
    const doc = await readOntologyDocument('broken.ttl', broken.replace('"unterminated ;', 'ex:x ex:y'));
    const kept = doc.quads.find((q) => q.subject.value === 'http://example.org/after');
    expect(kept).toBeDefined();
    // Made by rdf/rdfjs's factory, as every other path's are, so `.equals` works.
    expect(kept!.object.equals(kept!.object)).toBe(true);
    expect(kept!.object).toMatchObject({ value: 'kept', language: 'ar', direction: 'rtl' });
  });

  it('keeps the statements after a string left open, which ends at its line', () => {
    // The commonest state of a document mid-edit. Up to engine 0.34.1 the open quote read on
    // to the end of the file, and everything after it was lost (pwin/SemopsSystem#101).
    const doc = parseN3Family(broken, 'turtle');
    const subjects = doc.quads.map((q) => q.subject.value);
    expect(subjects).toContain('http://example.org/before');
    expect(subjects).toContain('http://example.org/after');
    expect(subjects).not.toContain('http://example.org/bad');
    expect(doc.errors.length).toBeGreaterThan(0);
    expect(doc.errors[0].line).toBe(2);
  });

  it('keeps a TriG statement after a mistake in its own graph', () => {
    const doc = parseN3Family(
      '@prefix ex: <http://example.org/> .\nex:G {\n  ex:a ex:p ex:o .\n  ex:bad ex:p .\n  ex:next ex:p ex:o .\n}\n',
      'trig',
    );
    const placed = doc.quads.map((q) => `${q.subject.value.slice(19)}@${q.graph.value.slice(19)}`).sort();
    expect(placed).toEqual(['a@G', 'next@G']);
    // One mistake, not a second one at the block's closing brace (as on engine 0.34.0).
    expect(doc.errors).toHaveLength(1);
  });

  it('keeps going past a mistake in a large document, as in a small one', () => {
    // Until 0.20.0 a document over 2 MB that n3 refused was not read again by the engine, and
    // held no quads; the engine is the only reader now, at any size.
    const big = `${'# padding\n'.repeat(250_000)}@prefix ex: <http://example.org/> .\nex:a ex:p .\nex:d ex:p ex:e .\n`;
    const doc = parseN3Family(big, 'turtle');
    expect(doc.quads.map((q) => q.subject.value)).toEqual(['http://example.org/d']);
    expect(doc.errors).toHaveLength(1);
    expect(doc.errors[0].line).toBe(250_001);
  });

  it('reports a relative IRI where it is, and leaves its statement out', () => {
    // With no base, a relative IRI names nothing (RFC 3986, section 5.1), and the engine reports
    // it as the mistake it is. n3 kept it as a term, which checks/malformed reported as MAL-003.
    const doc = parseN3Family(
      '<http://example.org/a> <http://example.org/p> <relative> .\n<http://example.org/b> <http://example.org/p> <http://example.org/c> .\n',
      'turtle',
    );
    expect(doc.quads.map((q) => q.subject.value)).toEqual(['http://example.org/b']);
    expect(doc.errors).toHaveLength(1);
    // Zero-based: the column of the `<` that opens `<relative>`.
    expect(doc.errors[0]).toMatchObject({ line: 0, column: 46 });
    expect(doc.errors[0].message).toContain('No scheme found in an absolute IRI');
  });
});

describe('parseTurtle', () => {
  it('parses a well-formed document and collects prefixes', () => {
    const doc = parseTurtle(
      'test://doc',
      '@prefix ex: <http://example.org/> .\nex:a ex:b ex:c .\n',
    );
    expect(doc.errors).toEqual([]);
    expect(doc.quads).toHaveLength(1);
    expect(doc.prefixes.ex).toBe('http://example.org/');
  });

  it('reports each mistake with its line, and still recovers declared prefixes', () => {
    const doc = parseTurtle(
      'test://doc',
      '@prefix ex: <http://example.org/> .\nex:a ex:b .\nex:bad',
    );
    // The object missing on the second line, and the statement the file ends in the middle of.
    expect(doc.errors.map((e) => e.line)).toEqual([1, 2]);
    expect(doc.prefixes.ex).toBe('http://example.org/');
  });
});
