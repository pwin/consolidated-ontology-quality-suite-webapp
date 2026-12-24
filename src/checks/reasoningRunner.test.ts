import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTurtle } from '../rdf/parseDocument';
import { computeInferredClosure, isTrivialEntailment, REASONING_CHECK_IDS, runReasoningChecks } from './reasoningRunner';
import { loadRegistry } from './registryLoader';
import { runSparqlChecks } from './sparqlRunner';
import { mergeResultRows } from './merge';

const EX = 'http://example.org/clinic#';
const DEMO = path.resolve(__dirname, '../../examples/tutorial/reasoning-demo.ttl');
const REGISTRY_DIR = path.resolve(__dirname, '../../resources/checks-registry');

const PREFIXES = `@prefix ex: <http://example.com/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
`;
const turtle = (body: string) => parseTurtle('test://doc', `${PREFIXES}${body}`).quads;
const demo = () => parseTurtle(DEMO, fs.readFileSync(DEMO, 'utf8')).quads;

describe('runReasoningChecks against examples/tutorial/reasoning-demo.ttl', () => {
  it('detects a disjointness contradiction that only appears after subclass-inferred typing', () => {
    const rows = runReasoningChecks(demo());

    // Registry ids, not ids private to this runner: REA-001 is the entry whose
    // description is this exact check ("after closure, an individual is a member of
    // two classes declared owl:disjointWith"), and sharing it is what lets the
    // asserted case merge with sparql/reasoning/REA-001.rq instead of arriving twice.
    const disjoint = rows.find((r) => r.checkId === 'REA-001');
    expect(disjoint).toBeDefined();
    expect(disjoint!.focusNode).toBe(`${EX}rex`);
    expect(disjoint!.severity).toBe('Violation');
    // The value has to be what the .rq twin binds -- both classes, distinct, sorted,
    // joined with ", " -- or the two rows have different dedup keys and both survive.
    expect(disjoint!.value).toBe([`${EX}Cat`, `${EX}Dog`].sort().join(', '));

    const sameDiff = rows.find((r) => r.checkId === 'REA-005');
    expect(sameDiff).toBeDefined();
    expect(sameDiff!.focusNode).toBe(`${EX}alice`);
    expect(sameDiff!.value).toBe(`${EX}alicia`);
    expect(rows).toHaveLength(2);
  });

  /**
   * The EYE ruleset this replaced concluded `3 a xsd:integer` from a range and a literal
   * value. A literal cannot be a Turtle subject, the parser reading EYE's output threw, and
   * the catch around it returned no findings at all: both of the demo's contradictions
   * vanished as soon as the ontology gave a range to a property used with a literal, which
   * nearly every real one does.
   */
  it('still finds both when a property with a range is used with a literal', () => {
    const quads = parseTurtle(
      DEMO,
      `${fs.readFileSync(DEMO, 'utf8')}\nex:age a owl:DatatypeProperty ; rdfs:range xsd:integer .\nex:rex ex:age 3 .\n`,
    ).quads;
    expect(runReasoningChecks(quads).map((r) => r.checkId).sort()).toEqual(['REA-001', 'REA-005']);
  });

  /**
   * Every id this runner emits is declared in registry.json, with the registry's title and
   * severity. The titles are duplicated into this runner rather than read from the registry,
   * which it has no handle on -- so they have to be kept in step, and this is what notices
   * when they are not.
   */
  it('reports only ids the registry declares, with their titles', () => {
    const registry = JSON.parse(fs.readFileSync(path.join(REGISTRY_DIR, 'registry.json'), 'utf8')) as {
      checks: { id: string; title: string; default_severity: string }[];
    };
    const declared = new Map(registry.checks.map((c) => [c.id, c]));
    for (const { checkId, title } of REASONING_CHECK_IDS) {
      expect(declared.get(checkId), `${checkId} is not in registry.json`).toBeDefined();
      expect(title).toBe(declared.get(checkId)?.title);
      expect(declared.get(checkId)?.default_severity).toBe('Violation');
    }
  });

  it('finds no contradictions in a clean ontology (examples/ontology/domain.ttl)', () => {
    const domainPath = path.resolve(__dirname, '../../examples/ontology/domain.ttl');
    const doc = parseTurtle(domainPath, fs.readFileSync(domainPath, 'utf8'));
    expect(runReasoningChecks(doc.quads)).toEqual([]);
  });
});

describe('the OWL 2 RL contradictions beyond the demo', () => {
  it('finds a contradiction that only inference shows: two different individuals made the same', () => {
    // As SemOps System's own test: the sameAs comes from a functional property, through a
    // sub-property. No query over the asserted triples sees it.
    const rows = runReasoningChecks(
      turtle('ex:p a owl:FunctionalProperty . ex:q rdfs:subPropertyOf ex:p . ex:x ex:p ex:a . ex:x ex:q ex:b . ex:a owl:differentFrom ex:b .'),
    );
    expect(rows.map((r) => r.checkId)).toEqual(['REA-005']);
    expect(rows[0].message).toMatch(/owl:sameAs and owl:differentFrom .* \(rule eq-diff\d\)/);
  });

  it('reports what no other check names as REA-006, with the rule', () => {
    const rows = runReasoningChecks(turtle('ex:NotA owl:complementOf ex:A . ex:x a ex:NotA , ex:A .'));
    expect(rows).toHaveLength(1);
    expect(rows[0].checkId).toBe('REA-006');
    expect(rows[0].focusNode).toBe('http://example.com/x');
    expect(rows[0].value).toBe('http://example.com/A, http://example.com/NotA');
    expect(rows[0].message).toContain('(rule cls-com)');
  });

  it('leaves an ill-typed literal to DAT-001 and a functional data property to LOG-002', () => {
    // Both are contradictions to the engine from SemOps 0.36.0 (dt-not-type, prp-fp), and both
    // already have a check of their own: one defect, one finding.
    const illTyped = turtle('ex:acme ex:headcount "twelve"^^xsd:integer .');
    expect(runReasoningChecks(illTyped)).toEqual([]);
    const functional = turtle('ex:founded a owl:DatatypeProperty , owl:FunctionalProperty . ex:acme ex:founded 1921 , 1923 .');
    expect(runReasoningChecks(functional)).toEqual([]);
    // A maximum cardinality broken by data values has no other check, so it is still REA-006.
    const maxc = turtle(`ex:Firm owl:equivalentClass [ a owl:Restriction ; owl:onProperty ex:founded ; owl:maxCardinality 1 ] .
ex:acme a ex:Firm ; ex:founded 1921 , 1923 .`);
    expect(runReasoningChecks(maxc).map((r) => r.checkId)).toEqual(['REA-006']);
  });

  it('never names a blank node by its label', () => {
    const rows = runReasoningChecks(turtle('ex:A owl:disjointWith ex:B . _:who a ex:A , ex:B .'));
    expect(rows).toHaveLength(1);
    expect(rows[0].focusIsBlank).toBe(true);
    expect(rows[0].message).toContain('[a blank node]');
    expect(rows[0].message).not.toMatch(/_:/);
  });

  /**
   * REA-002 to REA-004 run as queries over the asserted triples as well. Reported with the
   * query's focus, path and value, an asserted contradiction is one row with two sources, and
   * one only the closure shows -- here a self-loop through a sub-property -- is added, from
   * the reasoner alone.
   */
  it('merges with the REA-00x queries on what is asserted, and adds what only the closure shows', () => {
    const quads = turtle(`
      ex:parentOf a owl:IrreflexiveProperty . ex:a ex:parentOf ex:a .
      ex:sub rdfs:subPropertyOf ex:parentOf . ex:k ex:sub ex:k .
      ex:olderThan a owl:AsymmetricProperty . ex:a ex:olderThan ex:b . ex:b ex:olderThan ex:a .
      ex:z a owl:Nothing .
      ex:Cat owl:disjointWith ex:Dog . ex:felix a ex:Cat , ex:Dog .
    `);
    const registry = loadRegistry(REGISTRY_DIR);
    const sparql = runSparqlChecks(quads, registry).filter((r) => r.checkId?.startsWith('REA-'));
    const merged = mergeResultRows(sparql, runReasoningChecks(quads)).filter((r) => r.checkId?.startsWith('REA-'));
    const summary = merged.map((r) => `${r.checkId} ${r.focusNode.replace('http://example.com/', '')} ${r.sources.join('+')}`).sort();
    expect(summary).toEqual([
      'REA-001 felix reasoning+sparql',
      // The query reports both directions; the closure reports the pair once, and merges with one.
      'REA-002 a reasoning+sparql',
      'REA-002 b sparql',
      'REA-003 a reasoning+sparql',
      'REA-003 k reasoning',
      'REA-004 z reasoning+sparql',
    ]);
  });
});

describe('computeInferredClosure, for the Graph View overlay', () => {
  it('holds what the ontology entails and none of what every closure concludes', () => {
    const closure = computeInferredClosure(demo());
    const has = (s: string, p: string, o: string) => closure.some((q) => q.subject.value === s && q.predicate.value === p && q.object.value === o);
    expect(has(`${EX}rex`, 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type', `${EX}Dog`)).toBe(true);
    expect(has(`${EX}alicia`, 'http://www.w3.org/2002/07/owl#sameAs', `${EX}alice`)).toBe(true);
    expect(closure.filter(isTrivialEntailment)).toEqual([]);
    expect(closure.some((q) => q.subject.value === q.object.value)).toBe(false);
    expect(closure.some((q) => q.object.value === 'http://www.w3.org/2002/07/owl#Thing')).toBe(false);
    // In the default graph, so the overlay can diff it against the asserted quads.
    expect(closure.every((q) => q.graph.termType === 'DefaultGraph')).toBe(true);
  });
});
