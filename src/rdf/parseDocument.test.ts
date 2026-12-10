import { describe, expect, it } from 'vitest';
import { parseTurtle, readOntologyDocument } from './parseDocument';
import { parseN3Family, RECOVERY_MAX_CHARS } from './formats/n3Family';

/**
 * n3 stops at the first syntax error. Until 0.19.0 a document with one mistake therefore held
 * no quads at all; the engine's tolerant parse now picks up after n3 refuses one.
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

  it('hands back n3 terms, a directional string included', async () => {
    const doc = await readOntologyDocument('broken.ttl', broken.replace('"unterminated ;', 'ex:x ex:y'));
    const kept = doc.quads.find((q) => q.subject.value === 'http://example.org/after');
    expect(kept).toBeDefined();
    // n3's own objects, as every other path produces, so `.equals` and friends work.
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

  it('leaves a document too large to parse twice as n3 had it', () => {
    const big = `${'# padding\n'.repeat(Math.ceil(RECOVERY_MAX_CHARS / 10) + 1)}@prefix ex: <http://example.org/> .\nex:a ex:p ex:b ex:c .\nex:d ex:p ex:e .\n`;
    const doc = parseN3Family(big, 'turtle');
    expect(doc.quads).toEqual([]);
    expect(doc.errors).toHaveLength(1);
    expect(doc.errors[0].column).toBeUndefined();
  });

  it('parses a well-formed document with n3 alone', () => {
    const doc = parseN3Family('<http://example.org/a> <http://example.org/p> <relative> .\n', 'turtle');
    // n3 keeps a relative IRI, for checks/malformed to report; the engine would refuse it.
    expect(doc.errors).toEqual([]);
    expect(doc.quads[0].object.value).toBe('relative');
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

  it('reports a line-numbered error but still recovers declared prefixes', () => {
    const doc = parseTurtle(
      'test://doc',
      '@prefix ex: <http://example.org/> .\nex:a ex:b .\nex:bad',
    );
    expect(doc.errors).toHaveLength(1);
    expect(doc.errors[0].line).toBeGreaterThanOrEqual(0);
    expect(doc.prefixes.ex).toBe('http://example.org/');
  });
});
