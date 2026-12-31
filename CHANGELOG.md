# Changelog

## 0.20.3

`semops-wasm-node` moves from 0.39.1 to 0.39.2, the release SemOps System's `versions.toml` names
for every consumer.

**VOC-001 counts the built-in datatypes as declared** (pwin/SemopsSystem#186). RDF's and OWL 2's
datatypes (the XSD datatypes RDF 1.2 Concepts lists, `rdf:langString`, `rdf:dirLangString`,
`rdf:HTML`, `rdf:XMLLiteral`, `rdf:JSON`, `rdf:PlainLiteral`, `owl:real` and `owl:rational`), and
`rdfs:Literal`, `rdfs:Resource`, `owl:Thing` and `owl:Nothing`, need no declaration. A vocabulary
that declared one XSD datatype (`xsd:date a rdfs:Datatype`) made `xsd:` a namespace the graph knew,
and then every `rdfs:range xsd:string` was reported. The extension's VOC-001 is its own, in
`vocabularyChecks.ts`, and now carries the same list as `semops check` from SemOps System 0.39.2.
A misspelt datatype, `xsd:integr`, is still reported.

**CONSTRUCT writes each triple once** (pwin/SemopsSystem#183, pwin/SemopsSystem#156). 0.39.1's
HOLOS wrote a triple with a triple term in its object once per solution, and past about a million
triples could write one it had written before. The registry's checks build no triple terms and
none comes near a million triples, so Local Checks reports what it did. A competency question that
CONSTRUCTs a triple term now gets each triple once.

0.39.2's other fixes do not reach the extension: prefix-alignment (pwin/SemopsSystem#184) is a
`semops` command, and the integer types (pwin/SemopsSystem#154) are in the Python binding.

## 0.20.2

`semops-wasm-node` moves from 0.39.0 to 0.39.1, the release SemOps System's `versions.toml` names
for every consumer.

**REA-020 to REA-022 read as the reasoning that reports them** (pwin/SemopsSystem#188). The
registry wrote them for an external DL reasoner. The Ontology Quality Suite's default reasons with
SemOps System's own OWL 2 reasoning from its 0.35.0, so their titles, descriptions and remediation
now describe both. The extension's copy of the registry follows SemOps System's and the suite's,
character for character, and so do the three checks' entries in `severity-policy.schema.json`,
whose REA-022 still said "only owlrl-based checks ran". The extension runs none of the three
(`registryCoverage.test.ts` says why), so no finding here changes.

0.39.1's other fix, two unlisted checks' `UNMAPPED` findings merging in `semops check`
(pwin/SemopsSystem#187), does not reach the extension, which keeps a query's own check name when
the registry has no entry for it.

## 0.20.1

`semops-wasm-node` moves from 0.38.0 to 0.39.0, the release SemOps System's `versions.toml` names
for every consumer.

**Nothing the extension runs on changed.** 0.39.0 lets a project choose the checks it runs by id,
and bring its own registry, queries and shapes, from the command line and from Python
(pwin/SemopsSystem#177). The wasm package's code, HOLOS and the SHACL engine are unchanged from
0.38.0. The check library under them was reorganised for that selection, and with no selection it
runs every check, as before. So Local Checks reports what it did on 0.20.0, and the extension's
tests say so.

## 0.20.0

`semops-wasm-node` moves from 0.37.2 to 0.38.0. One thing it changes reaches the extension:
`STRDT` keeps the lexical form and datatype it is given (pwin/SemopsSystem#171). The CSV profiler
types the columns of the TARQL query it writes with `STRDT`, so the Query Workbench's preview now
shows a cell as the CSV writes it (`"5000.00"^^xsd:decimal`, `"0"^^xsd:boolean`), where it showed
the canonical form (`"5000"`, `"false"`). The checks don't use `STRDT` on values (TQL-005 reads a
BIND's kind, not its form), so Local Checks reports what it did on 0.37.2.

**The extension reads and writes RDF with its own engine alone.** n3 is gone: SemOps System's
`semops-wasm-node` now parses Turtle, TriG, N-Triples and N-Quads and writes every document,
where n3 used to parse first and the engine only read a document n3 refused. Terms and quads are
made by the extension's own rdf-js factory (`src/rdf/rdfjs.ts`), so `equals` works on every term as
before.

What changes for a document:

- **A relative IRI is a syntax error, reported where it is.** `<hasChild>`, with no base to resolve
  it against, names nothing (RFC 3986, section 5.1). The engine marks it at its place and leaves
  its statement out, as it does any other mistake. n3 kept it as a term, which MAL-003 then reported.
  MAL-003 stays, for quads that come from anywhere else.
- **Every mistake is reported**, not only the first, and a document over 2 MB keeps what parses
  around a mistake. n3 stopped at the first error, and a document that large was not read again by
  the engine, so it held no quads.
- **Nothing writes a relative IRI into a file.** Asked to, the engine refuses: the Add Subclass bug
  fixed in 0.14.0 could not come back.

The DSL's npm package (`ontology-suite/dsl`) declares its RDF types in `dsl/types/rdf/rdfjs.d.ts`,
member for member as `@rdfjs/types` has them, in place of 0.19's `dsl/types/n3.d.ts`, and its
bundle has no n3 in it. `build().quads` is still accepted wherever an RDF/JS `Quad` is.

The engine is the slower of the two on a document that parses (gist's 2,533 quads: 10.2 ms to parse
against n3's 4.6 ms, 9.6 ms to write against 0.8 ms). On an edit nobody sees the difference. Most
of it is carrying terms across to JavaScript rather than reading or writing RDF, which
pwin/SemopsSystem#173 is to reduce.

## 0.19.5

`semops-wasm-node` moves from 0.37.0 to 0.37.2. 0.37.1 fixes aggregates and `DISTINCT ?p` under
`FROM` (pwin/SemopsSystem#153), and 0.37.2 changes REA-022 and the OWL 2 EL classifier's report
(#159). The extension uses none of them: its checks query the default graph, and it runs neither
`check()` nor the OWL 2 reasoning. So it reports what it did on 0.19.4, and its 578 tests say so.

*Generate Documentation* gains a setting, `ontologySuite.docgenDiagrams`. Set to `graphviz`, it
asks the Python suite (0.33.0 or later) for `docgen --diagrams graphviz`. The page's overview
diagrams are then rendered to SVG when the page is built, laid out left to right, and shown at
page width; each class links to its card.

A large ontology's hierarchy could not be read with Mermaid at any size that fits a page. gist's
90 classes, drawn top-down, are 5,949 units wide, so its labels were under 2 px at page width.
Left to right they are 786 units wide, with labels around 13 px. The setting needs Graphviz's
`dot`; without it the suite falls back to Mermaid. The default stays `mermaid`, which passes no
new flag, so an older suite still runs.

## 0.19.4

`semops-wasm-node` moves from 0.36.0 to 0.37.0, the release SemOps System's `versions.toml` names
for every consumer. 0.37.0 adds to the engine (`sparqlAlgebra`, a query's algebra in SSE) and
changes nothing the checks, the SHACL validation or the OWL 2 RL closure run on: between the two
releases the engine's only code change is that new function. So the extension reports what it did
on 0.19.3, and its tests say so.

## 0.19.3

`semops-wasm-node` moves from 0.35.0 to 0.36.0, the release SemOps System's `versions.toml` names
for every consumer. On the 217 ontologies and data graphs in this repository and the testing
repository, the checks report what they did on 0.19.2: the SPARQL and SHACL tiers give 12,661 and
5,903 rows, and the reasoning tier 3 findings, on both 0.35.0 and 0.36.0, with no differences once
blank-node labels are set aside. 576 tests pass.

0.36.0's OWL 2 RL closure reports two more data contradictions (SemopsSystem#118): two values of a
functional data property (`prp-fp`) and an ill-typed literal (`dt-not-type`). Both already have a
check, LOG-002 and DAT-001, so the reasoning tier leaves them to those, as SemOps System's own
`semops check` does, rather than reporting each defect twice as REA-006. A data property's maximum
cardinality broken by data values has no other check and is reported as REA-006, as an object
property's already was.

The `ontology-suite` npm package is unchanged: it bundles the scripting DSL, which uses neither the
engine nor the reasoning tier.

## 0.19.2

`semops-wasm-node` moves from 0.34.1 to 0.35.0, by way of 0.34.2, and *Run Full Triplify* is
renamed. On the 213 ontologies and data graphs in this repository and the testing repository,
the checks report what they did on 0.19.1: the SPARQL and SHACL tiers give 12,610 and 5,877 rows
and 12,516 merged findings on both 0.34.1 and 0.35.0, and the reasoning tier the same findings,
with no differences. 575 tests pass, and the 10 integration tests. Production
dependencies have no advisories.

The `ontology-suite` npm package is unchanged at 0.19.1: built from this release, it differs from
the published 0.19.1 only in its version number.

*Run Full Triplify* is titled "Run Full Triplify (Python CLI)". It calls the Python suite's
`triplify`, which has run tarka rather than an `oxi-gen` build since the suite's 0.29.0, so the
old title named a binary the command no longer needs. The README and the tutorial say the same,
and `registryCoverage.test.ts` says the suite's mirror list now holds one check, `VOC-001`.
No behaviour changes.

`semops-wasm-node` moves to 0.34.2, the release SemOps System's `versions.toml` now names for
every consumer.

- **A string left open no longer loses the rest of the document.** When n3 refuses a document,
  the engine's tolerant parse reads it again (0.19.0). Up to 0.34.1 a `"` with no closing quote
  read on to the end of the file, so the outline, hover and completion lost every statement
  after it. 0.34.2 ends a short string at its line break and resumes on the next line
  (pwin/SemopsSystem#101). A test now holds that case. Only a long string (`"""`) left open
  still runs to the end of the file.
- **The engine's types are the package's.** 0.34.2's `.d.ts` names the shapes it hands back
  (pwin/SemopsSystem#100), so `rdf/holosStore` takes `UpdateReport`, `EntailReport`,
  `Inconsistency`, `ParseError` and the term types from it rather than declaring its own. A
  field the engine renames now fails the build. The copies had already drifted once: they said
  `inconsistencyCount` was null under RDFS, where the engine returns 0. `shaclRunner` keeps its
  own type for a validation result, which the package still types as `any`
  (pwin/SemopsSystem#117).
- Its other changes are not used here: GeoSPARQL units, the RDF 1.2 version directive in
  N-Triples, and OWL 2 RL clashes named in value order. The last does change which individual
  a `REA-005` finding is focused on, when the order in a document differed from the value
  order; it is now the same individual `semops check` and the Python suite name.

`semops-wasm-node` then moves to 0.35.0, which SemOps System's `versions.toml` names for every
consumer since its release. Its changes are to GeoSPARQL (set operations over every geometry
kind, the reference system of a new geometry, and `geof:asDGGS`), which the extension does not
use: the 575 tests pass on it as on 0.34.2, and typecheck and lint are as before.

## 0.19.1

`semops-wasm-node` moves to 0.34.1, the release SemOps System's `versions.toml` names for every
consumer. It fixes the three problems 0.19.0 found in 0.34.0 and reported (pwin/SemopsSystem#91,
#92, #93), and each changes something here. Its GeoSPARQL fix does not: no shipped check uses
GeoSPARQL.

**RDF/XML is read by the engine.** `rdfxml-streaming-parser` was kept in 0.19.0 because the
engine's RDF/XML parser read on past a mistake and could give the next resource's properties to
the one before it. 0.34.1 stops at the first mistake, as `rdfxml-streaming-parser` did, so it
replaces it:

- **The same quads** on every RDF/XML fixture.
- **Prefixes.** `rdfxml-streaming-parser` never reported any, so an RDF/XML document reached
  the graph view and Convert with none. The engine reads them from the `xmlns` declarations.
- **Positions.** Each mistake is placed on its tag, where every RDF/XML error used to be
  recorded at line 0.
- **Speed.** 46ms against 60ms on a 614 KB document.

`rdfxml-streaming-parser` and the packages only it needed are gone: the vsix is 10.6 MB and 291
files, down from 11.3 MB and 533.

**Recovering from a Turtle or TriG syntax error keeps the next statement.** On 0.34.0 a mistake
found at a statement's closing `.` (an object left out, the commonest while typing) lost the
statement after it too, and so did a dangling `;`, a `[` left open and a stray `}`. A mistake
inside a TriG graph block also put the statements after it in the wrong graph and reported the
block's `}` as a second error. Both are fixed, in the Turtle parser the engine carries (oxttl
0.2.5), and the tests now assert the statement after the mistake, in its graph, with one error.
Anonymous blank nodes also parse to the same ids every time, `b0`, `b1`, … in order of first
appearance, so a re-parse after an edit does not relabel them.

**The store boundary stays text, measured again.** 0.34.1 builds the rdf-js objects in one
crossing, not one per field. On a 4,830-quad ontology filling a store with `addAll` still took
longer than passing N-Quads text, 59-66ms against 29-46ms. Reading it back with `match` came
out level with `dump` and n3. n3 still parses a valid document about three times faster than
the engine, so it stays the first parser.

What does get faster with no change here is `query`, whose results now cross in one call too.
On the same ontology `SELECT *` went from about 57ms to 20ms, which the Query Workbench reads. A
`CONSTRUCT`, which Run Local Checks' SPARQL arm and the reasoning overlay run and which comes
back as N-Triples strings, went from about 15ms to 11ms.

`@rdfjs/types` is declared as a dev dependency. The npm package's test copies it into a
consumer project, and it used to be in `node_modules` only because `rdfxml-streaming-parser`
depended on it.

The SPARQL and SHACL tiers report the same 12,516 merged findings over 213 files as on 0.34.0
and 0.31.1, and the reasoning tier the same findings. 574 tests pass, and the 10 integration
tests. Production dependencies have no advisories.

The `ontology-suite` npm package is published as 0.19.1, its first release since 0.17.3. Its one
change is 0.19.0's: `dsl/types/n3.d.ts` declares `DataFactory.literal(value, { language,
direction })`, for a directional string. Built from this release, every other file is as 0.17.3
published it. This entry first said the package was unchanged, and 0.19.0's said so too; a
build compared with the registry's 0.17.3 showed otherwise.

## 0.19.0

`semops-wasm-node` moves to 0.34.0, and the reasoning tier moves onto it. Run Local Checks and
the Graph View's *Show inferred* overlay now use HOLOS's OWL 2 RL closure (`Store.entail`), in
the same WebAssembly module as the SPARQL and SHACL checks. Before, they ran a hand-written N3
ruleset (`resources/reasoning/core-rules.n3`) on the EYE reasoner. `eyereasoner`, and the
`swipl-wasm` it carried, are no longer dependencies. The vsix drops from 17.1 MB to 11.3 MB.

The move fixes a silent failure. EYE's range rule concluded triples with a literal subject
(`3 a xsd:integer`), the Turtle parser reading EYE's output refused them, and the code around
it returned no findings. So an ontology that gave a range to a property used with a literal,
which is most of them, got no reasoning findings at all, and an empty overlay. Adding
`ex:age rdfs:range xsd:integer . ex:rex ex:age 3 .` to the tutorial's `reasoning-demo.ttl`
was enough to lose both of its findings. A test now holds that case.

The closure is the whole OWL 2 RL ruleset, not a subset, so it finds more:

- REA-002, REA-003 and REA-004 when only inference shows them, e.g. a self-loop through a
  sub-property. An asserted case merges with the finding from the check's query, as REA-001's
  always has.
- REA-005 when the equality is entailed, e.g. a functional property making two
  `owl:differentFrom` individuals the same.
- REA-006 for any other contradiction, with the OWL 2 RL rule that found it: an individual in a
  class and its complement, disjoint properties both holding, a negative property assertion
  contradicted.

REA-005 and REA-006 have the focus, value and message of `semops check`, which runs them from
the same closure since SemOps System 0.34.0. Over the 213 ontologies and data graphs in this
project and the Python suite's testing repository, EYE and HOLOS reported the same findings, in
about 0.2s in total against about 20s. A closure over a million new triples is refused, and the run's
summary then says that the reasoning checks did not run.

A Turtle, TriG, N-Triples or N-Quads document with a syntax error used to hold no quads at all,
because n3 stops at the first error. The outline, hover and completion went blank, and Convert,
offering to "convert only what parsed successfully", wrote an empty graph. When n3 refuses a
document, the engine's tolerant parser (`parse`, new in 0.34.0) now reads it again. That keeps
the quads on both sides of the mistake, and gives every error a column, so the live squiggle
covers the span rather than the whole line. n3 still parses first: it is about ten times faster
on a document that parses, and on all 219 fixtures the two produce the same quads. Two limits,
measured on 0.34.0: a mistake found at a statement's closing `.` loses the next statement too,
and documents over 2 MB are not parsed a second time.

The other graph API calls (`addAll`, `match`) are not used. They took three to four times as
long as the N-Quads text this extension already passes.
RDF/XML stays on `rdfxml-streaming-parser`. Given a mismatched close tag, the engine's parser
went on past it and gave the triples after it the wrong subject, and its 425 errors had no
positions.

Taken from the engine's registry: its wording for REA-001, REA-004, REA-012, REA-020 and REA-022
(eight fields), which describes the OWL 2 RL closure rather than the `owlrl` package. It is the
Python suite's PR #9 word for word, merged with it taking `semops-system` 0.34.0, so all three
copies of the registry agree again. The engine parity test now compares
only the fields `registry.json` declares, since `listChecks()` also says how `semops check`
runs each one.

The SPARQL and SHACL tiers report the same on 0.34.0 as on 0.31.1. Over those 213 files that
is 12,610 SPARQL rows, 5,877 SHACL rows and 12,516 merged findings on each, with no
differences. The engine's GeoSPARQL changes, JSON-LD reading, R-tree index and `owl-rl`
SHACL inference are not used by any shipped check. The SHACL tier stays at `inference:
"none"`.

570 tests pass, the parity tests against the Python suite's `main` among them, and the 10
integration tests. Production dependencies have no advisories.

The `ontology-suite` npm package changes: `dsl/types/n3.d.ts` declares
`DataFactory.literal(value, { language, direction })`, which the parse recovery uses for a
directional string. This entry first said the package was unchanged. It was published with
0.19.1.

## 0.18.2

`semops-wasm-node` moves to 0.31.1. It fixes RDF 1.2 triple terms wherever a query pattern is
walked: a pre-bound `$this` inside a triple term in SHACL-SPARQL, and in HOLOS the variables
inside one in a `SERVICE` clause and blank nodes inside one in a rule template.

Both halves are reachable from here. Local Checks runs `sh:sparql` constraints, several of the
shipped shapes are SHACL-SPARQL, and the extension reads RDF 1.2 — so a triple term in data
being validated by a SPARQL constraint is a shape a project can have today. No shipped check
uses a triple term itself, so nothing in the bundled registry changes its answer; a project
writing its own checks over 1.2 data is who this is for.

Taken now rather than with the next feature because `^0.31.0` already admitted 0.31.1, so a
fresh `npm install` was resolving it while the committed lock and the shipped `.vsix` stayed on
0.31.0. The lock is what SemOps System's `check_pins.py` reads, and that gap is the subject of
SemopsSystem#38.

560 tests pass, unchanged. Production dependencies have no advisories.

## 0.18.1

The HOLOS store and the SHACL engine now come from one package, `semops-wasm-node` 0.31.0, the
WebAssembly build of [SemOps System](https://github.com/pwin/SemopsSystem). SemOps System is
the workspace HOLOS, the SHACL engine and tarka have been consolidated into, and the engines'
own repositories have stopped releasing. It replaces `holos-wasm-node` 0.26.4 and
`shacl-wasm-node` 0.3.8. Its `Store` and `Validator` have the names and signatures of the two
packages it replaces, so the change in the code is the package name in two `require` calls, and
the extension now loads one wasm module rather than two. The vsix is 17.1 MB, down from 18.5.

Nothing reports differently. The registry's SPARQL checks, SHACL shapes and the merge of the
two were run over 209 ontologies and data graphs, this project's fixtures and the Python
suite's testing repository, on the old engines and on the new: 12,529 SPARQL rows, 5,805 SHACL
rows and 12,435 merged findings on each, the same ones. The only difference is the label HOLOS
gives a blank node it reports as a value, and that label was never stable.

The engines' own changes since 0.26.4 and 0.3.8 matter to project shapes and queries, and the
comparison above shows none of them changes what the shipped checks report. HOLOS 0.27.0 stopped `sh:datatype` passing ill-formed values of the gregorian and
duration types (`"not-a-year"^^xsd:gYear` satisfied `sh:datatype xsd:gYear`), and a SPARQL
constraint's result now carries the `?value` it computed. The SHACL shapes take a few
milliseconds longer per file on engine 0.31.0, the same with or without the combined package.

SemOps System compiles its own copy of the check registry into the engine, copied from the
Python suite like this extension's. A new test compares the bundled `registry.json` with the
engine's (`listChecks()`), field by field, on every machine; the existing parity test runs only
where the Python suite is checked out. The two agree on all 61 checks. The engine does not expose
its shapes, queries or repair templates, so those still need the Python checkout to compare.

A vsix built from a checkout VS Code had been started in could carry a `debug.log`, which
Chromium's crash reporter writes into the working directory. `.vscodeignore` now leaves out
`*.log`.

The `ontology-suite` npm package is unchanged, and stays at 0.17.3.

## 0.18.0

Three checks were reporting findings that were not there, and one was also missing a finding that
was. Both defects were reported from a project whose ontology these checks had not been run
against before, and both are fixed here and in the Python suite, whose 0.28.0 carries the same
shared query files.

### A union domain or range is no longer a violation

A domain or range can be declared as a choice of classes:

```turtle
ex:locatedIn rdfs:domain [ a owl:Class ; owl:unionOf ( ex:Site ex:Region ) ] .
```

That union is an anonymous class node, and `CNF-003`/`CNF-004` decided whether a subject or value
satisfied a declared class by walking `?matchType rdfs:subClassOf* ?dc`. Nothing reaches a blank
node that way, so the `FILTER NOT EXISTS` always succeeded: **every** use of a union-domained
property was reported as a domain violation, and every value of a union-ranged one as a range
violation.

Both queries now step into a union's members with one property path, zero or more times, so a
named class is left alone, each member of a union is reached, and a union nested inside a union
expands all the way. Verified on HOLOS across eight cases: five were wrong before and all five
are right now, with the two genuine violations still reported.

This is not a corner case. gist declares 13 anonymous domains and ranges and every one is a
union, as are all three in the W3C org vocabulary.

### LOG-002 counts values, not spellings

The check was one filter comparing `STR(?o1)` with `STR(?o2)`, which both ordered the pair and
decided whether the two values differed. The second job was wrong: `STR()` returns a lexical
form, and two lexical forms are not two values. Measured over nine cases, the old filter was
wrong on four.

- **Two names for one individual.** Values linked by `owl:sameAs` were reported as two values.
  Now traversed in both directions and transitively, since `owl:sameAs` is symmetric and
  transitive and may be asserted either way round.
- **Two spellings of one value.** `"80"` and `"80.0"^^xsd:decimal` are one value. This one does
  not reproduce on HOLOS, which matches them as a single value before the filter is reached;
  fixed regardless, because the same query file ships in the Python suite and runs on other
  engines, and a check that is correct only because one engine is forgiving is not correct.
- **Two blank-node values, which used to be missed.** `STR()` of a blank node is a type error,
  an error inside a FILTER drops the row, and a functional property with two distinct blank-node
  values was reported as *clean*. That is the worse half: a false positive is an argument, a
  false negative is silence.

There is no inverse-functional check in this extension to carry the same flaw. `STR-001`'s
mention of `owl:InverseFunctionalProperty` is a meta-type exclusion, not a cardinality check.

`LOG-002.rq` and `shapes/logical.ttl` are shared data, and the same bytes now ship in the Python
suite -- a parity test there compares the two copies character for character.

559 tests pass, 16 of them new. Production dependencies have no advisories.

## 0.17.6

The HOLOS store moves to 0.26.4 and the SHACL engine to 0.3.8. Both now compare `xsd:date`,
`xsd:time` and the duration types by value. Until now `<`, `<=`, `>` and `>=` between two dates was
a type error, and an error inside a `FILTER` removes the row, so `FILTER(?d >= "2024-11-04"^^xsd:date)`
returned nothing, silently, and inside `EXISTS` the error made it false. A SPARQL constraint built on a
date comparison never fired: a certificate that expired on 2025-06-30 passed a shape asking for one
still in date, and now it is reported. Equality, sorting and `xsd:dateTime` comparisons already worked.
With the fix come date and duration arithmetic (`"2026-11-04"^^xsd:date - "2024-11-04"^^xsd:date` is
`P730D`) and `YEAR`, `MONTH` and `DAY` on an `xsd:date`.

The releases skipped here, HOLOS 0.26.3 and SHACL 0.3.7, brought the same comparison, but adding a
duration to a dateTime came out unbound for some values: their query optimizer orders the operands of
`+` by hash, and their evaluator took a duration only after the date. In the WebAssembly build every
`?d + "P2Y"^^xsd:yearMonthDuration` was unbound. 0.26.4 and 0.3.8 accept the duration on either side,
and all thirty sums the two engines were tested on come out, in both orders.

No shipped check compares dates: the registry's only `xsd:date` test, in DAT-001, checks a datatype IRI
and matches the lexical form, which neither release touches. So nothing here reports differently.
Project queries, shapes and scripts that compare dates now get answers where they got none.

543 tests pass. Production dependencies have no advisories.

The `ontology-suite` npm package is unchanged at 0.16.1. Building it from this release gives the
same files.

## 0.17.5

The HOLOS store moves to 0.26.2 and the SHACL engine to 0.3.6. Both now round an `xsd:decimal`
product or quotient to 18 fractional digits, half to even, where they used to leave the variable
unbound: `1.3 * 31.583333333333333333` had no value, so a SPARQL constraint whose message named it
printed `{?ratio}` as written. Division used to truncate, so `2 / 3` is now `0.666666666666666667`
rather than `0.666666666666666666`.

Both also move to Oxigraph's current SPARQL parser, which reads three things as written that the
old one did not. A chain of `-` or `/` groups from the left: `10 - 2 - 3` is 5, where it was 11. A
signed literal after an operand keeps the operator before it: `1 -2*3 -4` is -9, where it was -1.
And a `FILTER` in a group nested inside `OPTIONAL` stays in that group, where it cannot see the
variables bound outside it. `ROUND(-2.5001)` is -3, where it was -2.

Of the shipped checks, only EFF-002 does arithmetic: `?bnodes * 1.0 / ?total`, which the old parser
read as `?bnodes * (1.0 / ?total)`. The two readings differ at most in the 18th decimal place and
the ratio is compared with 0.2, so no shipped check reports differently. Project queries, shapes
and scripts that use any of the above get the corrected answers.

### The documentation names the engine that runs the checks

The README, the tutorial and the `ontologySuite.enableSparqlChecks` setting's description still said
that Oxigraph runs the SPARQL checks and the live triplify preview. Neither has run on Oxigraph since
0.13.11: the checks run on HOLOS through `holos-wasm-node` (`src/checks/sparqlRunner.ts`), and so does
the preview (`src/triplify/previewEvaluator.ts`). They now say HOLOS, and the tutorial names
`shacl-wasm-node` where it still named the JavaScript `shacl-engine` the extension replaced.

543 tests pass. Production dependencies have no advisories.

The `ontology-suite` npm package is unchanged at 0.16.1. Building it from this release gives the
same files.

## 0.17.4

The SHACL engine moves to 0.3.5. Its one change is to the engine command line's readable report,
which named each result's constraint component and focus node but never the shape's own
`sh:message`, so custom wording never reached the person reading it; each result now leads with
its severity and carries its messages underneath. That is the `human` output format only. This
extension does not use it — it validates through `shacl-wasm-node`'s `Validator`, and those
bindings have exposed `severity` and `message` all along — so nothing here behaves differently.

The reason to take it anyway is that the lock was the only place still on 0.3.4. `^0.3.4` already
admits 0.3.5, so a fresh `npm install` was resolving 0.3.5 while the committed lock and the
shipped `.vsix` stayed behind. That gap is the one the SemOps Manual had to write a caveat around
once before, when the extension's lock and the Python suite's release disagreed about which HOLOS
they ran.

543 tests pass. Production dependencies have no advisories.

## 0.17.3

`ontologySuite.checksRegistryPath` now says when it stops the bundled checks running, finds a
relative path, and explains a path it can't use. This came from reviewing the Python suite's
change since 0.25.0.

### A registry path that replaces the bundled checks says so

The Python suite has just made its `--shapes` warn when it replaces the suite's own shapes. On its
example project, a directory holding one house shape took a run from 37 findings to 1, with no
warning. Its `--sparql` had the same gap, found when a CI gate was running 8 of 61 checks and
reporting clean.

`checksRegistryPath` had the same gap, and wider. It replaces the bundled registry, queries and
shapes as one set, and the README and the setting's description both said it was for adding
project checks. A directory holding only your own checks stopped every shipped one, and Local
Checks then reported clean.

Now the first run with such a registry names the bundled checks it leaves out. The warning says
the setting replaces rather than adds, and gives the bundled registry's path to copy from. Every
run's summary repeats the count, because a run missing most of its checks still reads as a clean
one weeks after anyone saw the warning.

Checks are counted the way the Python suite now counts them. A shape's check is its local name
unless an `oq:checkId` annotation says otherwise, so a split shape is one check. That gives the
same 21 shape-backed checks as that suite's `declared_check_ids` over the same files. Pointing the
setting at a Python checkout's `ontology_suite/resources` names two checks, `CNF-003` and
`CNF-004`. They are this extension's own, and genuinely don't run from there.

### A relative path is found, and a path that isn't a registry is explained

The README has always said a relative `checksRegistryPath` is resolved against the workspace root.
It wasn't: it was taken as it stood, which made it relative to the extension host's working
directory. That is VS Code's install folder, so a relative path found nothing. It now resolves
against the workspace.

A path with no `registry.json` used to fail with a bare file-not-found error. It now says what is
missing, notes that a Python checkout keeps the file in `ontology_suite/resources`, and stops the
run before any check starts.

### Docs

- The README's notes on `checksRegistryPath` now cover how to add project checks: copy the bundled
  registry and add to the copy.
- They also cover why a check written as both a query and a shape must report the same focus
  node, path and value. The Python suite found that one by walking into it.
- They note that shape files belong at the top of `shapes/`: this extension reads subdirectories,
  and the Python suite doesn't.
- `docs/TESTING_TARQL.md` told readers to change a TQL check's severity by editing
  `default_severity` in a copied registry. No engine reads that field, so it never worked. That
  page now says the TARQL review's severities are fixed, and that the Python CLI's `sketch` takes
  a severity policy for CI.

543 unit tests and 10 integration tests pass. The new integration test fails against the old path
handling, which was checked; its first version didn't, for a reason now recorded in the test.
Production dependencies have no advisories.

The `ontology-suite` npm package is unchanged at 0.16.1. Building it from this release gives the
same files.

## 0.17.2

The HOLOS store moves to 0.26.1. Its one change is that a `GROUP BY` or aggregate over a single
triple pattern goes to HOLOS's evaluator again, instead of being built into a table first:
counting 50,000 matches of one pattern in 800k triples went from 87 ms to 4.5 ms in HOLOS's
measurement. The shipped checks are `CONSTRUCT`s over joins and filters, which keep the path they
had, so nothing here behaves differently; a project query that counts one pattern gets faster.

538 tests pass. Production dependencies have no advisories.

## 0.17.1

The HOLOS store moves to its current release, 0.26.0. Nothing the extension does behaves
differently, and the reasons are checked rather than taken from the release notes.

### `holos-wasm-node` 0.25.0 -> 0.26.0

0.26.0 adds backups of an in-memory store: the server's `POST /backup` writes a snapshot, and
Python gains `Store.dump()`. It moves holosdb's Python floor to 3.11, and fixes two error
messages in its validator and its Python binding. None of that is on this binding's surface.
The query pipeline `queryRdf` runs, which every portable check goes through, is the same as in
0.25.0.

One call here does change underneath. `holosStore.ts` reads the store back with `dump('nquads')`,
and from 0.26.0 that `dump()` is the same implementation as the command line's, Python's and the
server's. The output is the same N-Quads; only the refusal for a named graph in a graph-only
format is reworded, and N-Quads never meets it.

538 tests pass. `npm audit` reports 28 findings, the same 28 as 0.17.0. All of them are in
development tooling: `npm audit --omit=dev` reports none.

## 0.17.0

A severity policy says how strict each check is at each stage of a project. Deep Validation no
longer loses its results when the CLI finds a Violation. Both come from reviewing the Python
suite's releases since 0.24 against this extension.

### Severity policy

The Python suite's 0.25.0 added `--severity-policy` and `--stringency`. Their reasoning: the same
fault means different things at different times. A property with no domain or range is worth
knowing about while you sketch, and worth blocking a release over. Nothing about the check changes
between the two; only the stringency does. Projects had been copying the suite's shapes and queries
and rewriting their severities in place. That is fragile, and it fails silently when only one of a
check's two formulations is rewritten.

This release ports it. `.ontology-suite/severity-policy.json`, or wherever
`ontologySuite.severityPolicy` points, holds the same file the Python suite takes, read by the same
rules:

- Named stages, with `extends`.
- A flat object or a list of objects for a single stage.
- `off` to drop a check's findings at that stage.

In the editor, the file gets completion and validation from a bundled schema, as `class-rules.json`
does. It offers every check id, with its title on hover, and the four values.

`ontologySuite.stringency` picks the stage. *Run Local Checks* applies it after the engines' rows
are merged, so a check written as both a shape and a query is re-mapped once and wholly. *Run Deep
Validation* applies the same policy to the CLI's rows rather than passing the flags on. That way it
works with a CLI from before 0.25, and one file reads the same in both commands.

Nothing is relabelled quietly. A re-mapped finding says in the Problems panel what its check
declared. Every re-mapping is written to the new *Ontology Suite (Severity Policy)* output channel.
A stage that changed nothing says so.

A policy that cannot be applied whole is refused, and the run does not go ahead. That covers:

- an unknown check (with the near miss: `STR-0003` gets "did you mean STR-003?");
- a severity the suite does not have;
- an unknown stage, or an unnamed one when there are several;
- an `extends` cycle;
- a check listed twice with different severities.

Findings shown without the policy someone asked for would read as findings with it.

The port is tested against the Python suite's own test cases. Where both checkouts are present, a
further test runs the Python module itself on the same policies and compares every answer, error
messages included. One difference is deliberate: a policy here may name the checks only this
extension reports (`MAL-*`, `MDL-*`, `PRJ-REQUIRED`), which the Python suite refuses.

### Deep Validation kept nothing when the CLI found a Violation

The CLI's `run` defaults to `--fail-on Violation`, exiting 1 when it finds one. *Run Deep
Validation* treated any exit other than 0 as a failure. So on an ontology with a Violation in it,
it showed nothing, not even an error, which is exactly when a deep validation matters most. It now
passes `--fail-on never`, which the CLI has always accepted. The exit code is for CI; here the
findings are the result.

### `full_results.csv`

The CLI has written thirteen columns since 0.25, not the ten this extension's parser was documented
against:

- `source_file` and `line` (0.17);
- `declared_severity` (0.25).

Each was inserted mid-row. The parser reads by column name, so nothing broke. A second fixture,
captured from CLI 0.25.0 with a staged policy, now pins that, and `declared_severity` is read when
present.

538 unit tests and 9 integration tests pass. `npm audit` reports 15 findings, all in development
and packaging tooling, and none in what ships.

The `ontology-suite` npm package is unchanged at 0.16.1. It is the scripting DSL on its own, and
building it from this release gives the same files.

## 0.16.3

The HOLOS store moves to its current release, 0.25.0. Nothing you do in the editor behaves
differently on the checks this extension ships; the reasons are below, because the last entry
gave the wrong one.

### `holos-wasm-node` 0.23.0 -> 0.25.0

0.16.2 said this binding calls `query_with` and was never on the query pipeline that had
drifted. It is not so: `queryRdf`, which every portable check goes through, calls
`Engine::query`, which was that pipeline until HOLOS 0.23.0. So 0.16.2 did pick up the
unification, and with it a bug the unified pipeline carried: its index join treated a value it
had bound earlier as though the query had written it, so a zero-length path between two
variables (`?a rdfs:subClassOf* ?b`) could match a term that is not in the graph. HOLOS 0.24.0
fixes it.

Three shipped checks have a zero-length path. DAT-004's two `rdf:type/rdfs:subClassOf*` legs each
end at a constant, which keeps its meaning. CNF-003 and CNF-004 have the changed shape, with both
ends variables, but both ends are bound from triples in the graph -- the object of an `rdf:type`,
and of an `rdfs:domain` or `rdfs:range` -- so they are always nodes of it and the answer is the
same either side of the fix.

HOLOS 0.25.0 changes its own SHACL engine. This binding exposes no validation; SHACL here is
`shacl-wasm-node`, unchanged at 0.3.4.

509 tests pass. `npm audit` reports 18 findings, the same 18 as 0.16.2, all of them in development
and packaging tooling -- vsce, the test runners, vite -- and none in the engines.

The `ontology-suite` npm package is unchanged at 0.16.1: it is the scripting DSL on its own and
has no dependencies.

## 0.16.2

The SHACL engine and the HOLOS store move to their current releases. No behaviour here changes;
both were checked rather than taken from the release notes.

### `shacl-wasm-node` 0.3.2 -> 0.3.4

0.3.3 put `rdfsClosure` on the JavaScript surface. It is there because this project's Python
sibling hit a real defect with it missing: that suite runs every check twice, once as a SHACL
shape and once as a portable SPARQL query, and only the shape arm saw the entailed triples. The
two arms were reading different graphs, and their findings were then merged as though they came
from one run -- 479 findings against 497 on one ontology.

Nothing here calls it yet, and this is not a swap. Reasoning in Run Local Checks goes through the
EYE reasoner over `resources/reasoning/core-rules.n3`, which does more than RDFS: the disjointness
and contradiction detection behind REA-001 to REA-006 has no RDFS equivalent. Which closure is
authoritative for which checks is a decision still to make, and there are three closures across
this family of tools to reconcile.

0.3.4 itself is a command-line guard against validating a graph against no shapes, and does not
reach this surface.

### `holos-wasm-node` 0.21.0 -> 0.23.0

Housekeeping, and worth recording why it is only that. Both pins were caret ranges on a `0.x`
version, which pins the minor, so no amount of reinstalling could have reached either current
release.

`crates/holos-wasm` is byte-identical between the two tags. The one change in what it compiles is
the store's `Engine::query` unification, and this binding calls `query_with` directly, so it was
never on the pipeline that had drifted. HOLOS 0.22.0's fixes are the `holos validate` CLI exit
codes and its default validator; this surface exposes no validate at all. Two minors behind cost
nothing, which is not what the version numbers suggested.

The `ontology-suite` npm package is unchanged at 0.16.1: it is the scripting DSL on its own and
has no dependencies, so neither engine reaches it.

## 0.16.1

Two fixes to the scripting DSL, both reported by the SemOps manual, which tests it from the npm
package.

### `build().quads` goes to n3's Writer without a cast

The DSL's `Quad` type lacked `termType` and `value`, so under strict TypeScript with `@types/n3`,
`new Writer({ prefixes }).addQuads(build().quads)` failed with TS2345, though it ran. That is the
use the package's README suggests (the manual's claim C08.16). The term and quad types now match
RDF/JS (`@rdfjs/types`) member for member, as n3's runtime objects always did.

### Code the type checker did not see gets an error that names its mistake

A script run without type checking, with `tsx` or as JavaScript, could pass a DSL function
anything, and the DSL trusted its types. `defdatatypeproperty('id', { range: 'xsd:string' })`
failed inside the DSL with `TypeError: Cannot convert undefined or null to object` (claim C08.15),
and a domain given by name wrote an IRI made of `undefined` without failing at all. Every public
function now checks its arguments before it writes anything:

```text
defdatatypeproperty('hasEmployeeId'): range takes a datatype, made with datatype('xsd:string') say, and was given the string "xsd:string".
```

Three errors the DSL already gave, for a datatype property in a property chain, in `inverseOf`
or in `inverse()`, now use the same wording.

All 509 tests pass, 43 of them new, and the 8 integration tests.

## 0.16.0

### One relative IRI no longer makes Local Checks fail

The Outline's Add Subclass wrote a bare name in its restriction as a relative IRI, such as
`<hasChild>`, until 0.14.0. n3 parses one without complaint, but holosdb refuses the whole graph
("No scheme found in an absolute IRI"), the SPARQL tier did not catch that, and **Run Local
Checks** failed with no findings at all, on exactly the files those versions wrote. The statements
that use a relative IRI are now reported (MAL-003, below) and left out of what the engines are
given, and the rest of the file is checked. The SPARQL tier is also wrapped as the SHACL tier
already was, so any graph a store refuses costs that tier, not the run.

### Checks for malformed OWL left by earlier versions

Three `Violation`-severity checks, this extension's own rather than the registry's, which is
shared with the Python suite:

- **MAL-001:** a qualified cardinality written with `owl:cardinality` (or `min`/`max`) beside
  `owl:onClass`, as `exactly n C` was before 0.13.14. OWL 2 reads it as unqualified.
- **MAL-002:** a restriction with more than one `owl:onProperty`: two restrictions merged into one
  node, which Append and Add Subclass could leave before 0.13.14.
- **MAL-003:** an IRI with no scheme, as Add Subclass wrote a bare name before 0.14.0.

A finding about an anonymous restriction is placed on the named class that uses it. None of the
repository's 14 example ontologies trips any of them.

### A restriction on the inverse of a property, inline

Manchester's `inverse p some C`, written as OWL 2 does with `[ owl:inverseOf p ]` as the
restriction's property. This is what Local Checks' MDL-001 recommends in place of a named inverse
property, after gist's convention, and it now works everywhere the class-expression engine does:
`.omn` files, the Outline's Add Subclass, the DSL's new `inverse(p)` in every restriction builder,
and `mx` as either `inverse hasPart` or `${inverse(hasPart)}`. MDL-001 does not flag it. Checked
outside this project: Owlready2 reads the output as `Inverse(hasPart).some(Car)`, and HermiT
classifies an individual a car has as a part accordingly.

### Every check now runs on GitHub Actions

A CI workflow runs the type check, lint, unit tests and integration tests (in a real VS Code with
no screen), and builds both packages, on every push and pull request. Two new integration tests
cover what had been tested only outside VS Code: Run Ontology Script running unsaved editor text,
and VS Code's own TypeScript extension loading the plugin and marking an `mx` syntax error at its
column. `@vscode/vsce` is now a pinned dependency rather than whatever `npx` fetched.

### The npm package's README has LF line endings on any checkout

A Windows checkout gave it CRLF endings, which built a different package and failed its test.

All 466 tests pass, and the 8 integration tests.

## 0.15.0

### Individuals, property axioms, datatypes and references in the DSL

After Owlready2 and Tawny-OWL. `examples/scripting/zoo.ontology.ts` uses all of it.

- **`defindividual`** declares an `owl:NamedIndividual` with its `types` (classes or class
  expressions), `facts`, `sameAs` and `differentFrom`. A fact pairs an object property with an
  individual, or a datatype property with a literal: a string, a number (`xsd:integer` or
  `xsd:decimal`), a boolean, `{ value, language }` or `{ value, datatype }`. The editor marks a fact
  of the wrong kind before the script runs. **`allDifferent`** writes `owl:differentFrom` for every
  pair, the form the reasoner's rules read.
- **Object properties** take `characteristics` (`functional`, `inverseFunctional`, `transitive`,
  `symmetric`, `asymmetric`, `reflexive`, `irreflexive`), `inverseOf`, and a property `chain`. A
  named inverse draws Local Checks' MDL-001 hint, after gist's convention.
- **Datatype properties** take a `range` from `datatype('xsd:integer', { minInclusive: 0 })`, with
  any of OWL 2's facets, and can be `functional`. A datatype property's range is now a datatype
  rather than a class.
- **`classRef`, `objectPropertyRef`, `datatypePropertyRef`, `individualRef`** name a term declared
  elsewhere, such as `classRef('gist:Person')`, or later in the script. They write nothing.

`hasValue` and `` mx`...` `` take individuals and literals of every kind.

The zoo example's output was checked outside this project too: loaded into Owlready2 and reasoned
over with HermiT, it gives the inferences its axioms imply, and each of five deliberately broken
variants (an age outside the facet, two enclosures for a functional property, a thing both Fish
and Plant, two individuals both the same and different, an empty name) is inconsistent.

### The DSL on npm

The DSL is published on npm as [`ontology-suite`](https://www.npmjs.com/package/ontology-suite), so
`import ... from 'ontology-suite/dsl'` resolves after `npm install --save-dev ontology-suite`:
for type-checking scripts in CI or another editor, or running one under Node, where `build()`
returns RDF/JS quads. It has no dependencies, and its code is 44 KB. Inside VS Code the extension
needs no package; if one is installed, the editor uses its types and the extension still runs the
script with its own DSL, so keep the two at the same version.

### Two fixes in the class-expression parser

- An integer after `value`, as in `hasAge value 5`, is an `xsd:integer` literal. It was read as an
  individual named "5", which `.omn` files then wrote out as a relative IRI.
- A literal's datatype stops where its name does. In `(hasAge value "5"^^xsd:int)` the datatype was
  read as `xsd:int)`, and the closing bracket lost.

All 437 tests pass, 30 of them new.

## 0.14.0

### Manchester Syntax in a script, checked as you type

`` mx`...` `` takes a class expression in Manchester Syntax wherever a builder's result goes,
including the enumerations (`{a, b}`) and `Self` that the builders lack:

```typescript
defclass('Herbivore', { equivalentClass: mx`Animal and ${eats} only ${Plant}` });
defclass('FeedingTime', { equivalentClass: mx`{morning, evening}` });
```

A bare name is a term of the ontology and a CURIE uses `ontology()`'s prefixes; `${...}` takes a
class, property, number, string or class expression. Using a class where a property belongs, or
the reverse, stops the script with an error that names the term. The TypeScript plugin parses each
`mx` template in the editor and marks a syntax error at its column, so `livesIn soem Aquarium` is
underlined at `soem` before the script runs. It checks only the DSL's own `mx`, however it is
imported.

The parser behind it now has a strict mode that reports where an error is: a stray character, an
unclosed bracket, words after a complete expression, or a cardinality that isn't a number. The
lenient reading `.omn` files use is unchanged. The parser also moved into a module of its own with
no imports, so the plugin loads nothing but itself into the editor.

### Labels and annotations in any language, on classes and properties

A label or comment takes plain text, `{ value, language }`, or a list of them, and every class and
property takes `annotations`, as `defontology()` already did:

```typescript
const Animal = defclass('Animal', { label: [{ value: 'animal', language: 'en' }, { value: 'Tier', language: 'de' }] });
```

### Tawny-OWL's some-only and as-subclasses

`someOnly(property, ...fillers)` is a closure axiom: a `some` restriction for each filler and an
`only` over their union, to spread into `subClassOf`. `asSubclasses(parent, children, { disjoint,
cover })` makes each child a subclass of the parent; `disjoint` writes `owl:disjointWith` for every
pair, the form the reasoner's REA-DISJOINT check reads, and `cover` makes the parent a subclass of
the children's union. A triple a script states twice is now written once.

### The Outline's Add Subclass no longer writes relative IRIs

A restriction typed into Add Subclass or Add Sibling Class went into the file with its names as
typed. A bare name, as in the prompt's own example `hasChild some Person`, became a relative IRI,
`<hasChild>`, and a CURIE with an undeclared prefix became an IRI with that prefix as its scheme.
Names now resolve as `mx` resolves them: a bare name goes in the namespace the new class goes in, a
CURIE uses the file's prefixes, and anything else is an error to try again from. The prompt also
reads the expression strictly, so a stray word is reported with its position rather than dropped.
To find any an earlier version left in a file, search it for the regular expression `<[^:>]+>`,
which matches an IRI in angle brackets with no scheme.

All 407 tests pass, 46 of them new.

## 0.13.14

### A script can write the ontology's header

`defontology(iri, options)` writes `<iri> a owl:Ontology` with `versionIRI`, `versionInfo`,
`priorVersion`, `imports`, `label`, `comment`, and any other annotation on the ontology:
`annotations` takes a property CURIE or IRI, with a plain string, `{ value, language }`,
`{ value, datatype }` or `{ iri }` as the value, or a list of them. Until now `ontology()` only set
the base IRI and prefixes, so a scripted ontology had no header, and regenerating it with
**Replace whole file** deleted any header written by hand. The header comes first in the output
wherever the call is. A CURIE with an undeclared prefix stops the script with an error instead of
being written out as an IRI, and a second `defontology()` call is refused.

### A qualified exact cardinality is written as `owl:qualifiedCardinality`

`exactly n C` was written as `owl:cardinality` plus `owl:onClass`, which is not OWL 2: other tools
read it as an unqualified cardinality, or reject it. `min` and `max` were right. The slip was in the
shared class-expression engine, so it affected `.omn` files, the Outline's Add Subclass
restriction, and the DSL's `exactCardinality`. The round-trip tests could not see it, because the
reader also accepts the wrong form; a new test checks the property each restriction is written
with. Files written by earlier versions keep the old pair until edited. To find them:

```sparql
PREFIX owl: <http://www.w3.org/2002/07/owl#>
SELECT ?restriction WHERE { ?restriction owl:cardinality ?n ; owl:onClass ?class }
```

### Appending no longer merges a new restriction into an old one

Run Ontology Script's **Append**, and the Outline's **Add Subclass** and **Add Sibling Class** with a
restriction, write the new restriction's blank nodes into an existing file. Their labels come from
a counter that restarts, at `_:n3-0`, with every script run and every VS Code session, and a
Turtle file treats equal labels as one node. A restriction appended later could therefore merge
with one already in the file into a single malformed node, with both classes pointing at it.
Measured: two Appends of `livesIn some Aquarium` and `isPartOf some Enclosure` left one node with
both `owl:onProperty` values. New blank nodes now take labels the file doesn't already use. To
check a file for a merge that already happened:

```sparql
PREFIX owl: <http://www.w3.org/2002/07/owl#>
SELECT DISTINCT ?restriction WHERE { ?restriction owl:onProperty ?a, ?b . FILTER (?a != ?b) }
```

All 361 tests pass, 16 of them new.

## 0.13.13

### A `.ontology.ts` script gets its types in the editor

Every script showed "Cannot find module 'ontology-suite/dsl'", the two in `examples/scripting/`
included, so the DSL was typed as `any` and the IntelliSense that the README and TUTORIAL Part 11
describe never appeared. Run Ontology Script supplies that module itself when it runs a script,
and nothing told the editor's TypeScript service where to find it. Running a script was never
affected: esbuild doesn't type-check.

The extension now registers a TypeScript server plugin (`typescriptServerPlugins`), and the build
generates declarations for the DSL into `dist/dsl-types/`. When TypeScript can't resolve
`ontology-suite/dsl`, the plugin resolves it to them. Any other import, and an
`ontology-suite/dsl` that a project's own tsconfig `paths` already resolves, is left as it was.
n3's types go with the declarations as a module file rather than as the ambient `declare module
'n3'` the extension uses internally, so they don't leak into a user's project. Nothing is written
into the workspace, and with a workspace TypeScript older than 5.0 the plugin does nothing.

VS Code loads a plugin by package name from the extension's `node_modules`, so the build writes a
small package there that loads `dist/tsPlugin.js`. That package is not a dependency, so
`package-vsix.mjs` now checks that it, the plugin and the declarations all reach the archive. A
new test drives a real `tsserver` the way VS Code does, against a folder with no tsconfig; with the
plugin not loaded, four of its six tests fail.

### Run Ontology Script runs the script as it is in the editor

It read the file from disk, so unsaved edits were ignored, and a script created but not yet saved
ran as an empty file and reported that it produced no classes or properties. All 345 tests pass.

## 0.13.12

### A Quick Fix keeps a literal's base direction

Inserting a fix wrote `"x"@ar--rtl` back as `"x"@ar`, dropping the direction and changing the
datatype from `rdf:dirLangString` to `rdf:langString` in the user's own file. Only the insert
path was affected — the replace path serialises with n3's Writer, which keeps `--rtl` — and that
is the path QUA-001 takes when it adds a label in the project language, so an Arabic or Hebrew
ontology is where it would have shown. The serialiser moved to `repairTurtle.ts` so that it
could be tested outside the extension host, and seven tests now cover it.

### `holos-wasm-node` 0.21.0

`^0.17.0` could never have reached it: below 1.0 a caret admits patch releases only. Nothing in
the extension changes with it — the checks run CONSTRUCTs and parse what comes back, and the
competency-question runner only counts rows — so 0.20.0's change to how a triple term arrives in
a SELECT row does not touch it. The engine under it now uses a FILTER's constants to look rows
up, takes a GROUP BY's input from its index join, and answers `SELECT DISTINCT ?p` from the
store's predicate list. All 339 tests pass on it, as they did on 0.17.0.

## 0.13.11

### oxigraph is gone: every engine in this extension is now one we maintain

0.13.10 moved the 44 portable checks to holosdb. This moves the three places oxigraph was
still doing the work — the Query Workbench preview, the repair engine, and the
competency-question runner — so the extension now runs on `holos-wasm-node` for SPARQL and
`shacl-wasm-node` for SHACL and nothing else. All 332 tests pass; none needed changing for
the engine, and two were added for what did.

`holos-wasm-node` 0.17.0 exists for this: `queryRdf` serialises a CONSTRUCT to Turtle where
the preview asked oxigraph for `results_format`, `update` and `dump` cover what the repair
engine did with `store.update` and `match(null,null,null,null)`, and SELECT now returns
rdf-js terms. The competency-question runner needed nothing new — it only asks whether a
result is a boolean and how many rows it has.

The wasm boundary is now one module, `rdf/holosStore.ts`, rather than a copy in each caller.
`sparqlRunner`, `repairEngine` and `previewEvaluator` all lost their own term-mapping code to
it; `repairEngine` alone lost `toOxiQuad`, `fromOxiQuad` and two interfaces.

### A repair no longer risks renaming every blank node in the file

Found while moving the repair engine, and it would have been invisible. `computeRepair` diffs
the store before and after the update, and `applyRepair` serialises the result straight back
over the user's file. Blank node labels are document-scoped — a parser may rename them, and
holosdb and n3 both do, n3 even per `Parser` instance — so reading the store twice gave one
blank node two labels, and taking the result from the store would have renamed every
anonymous restriction in a real ontology on every repair.

Blank nodes now cross the boundary as IRIs and come back as blank nodes, so labels round-trip
exactly, the diff is plain term equality, and the file keeps what it had. The cost is that a
skolemised node answers `isBlank()` with false, which is safe only while no repair template
asks — and a test now asserts none does, rather than leaving it in a comment. No template or
fixture involved a blank node before, which is precisely why nothing would have caught this.

## 0.13.10

### The portable checks run on holosdb

`sparqlRunner.ts` evaluates the 44 registry checks through `holos-wasm-node` instead of
oxigraph. Both engines are conformant and they agree on these checks — the whole 330-test
suite passes unchanged — so this is not a bet on different answers. It makes both of this
extension's engines the ones this project maintains: the SHACL tier already ran on
`shacl-wasm-node`, and this is the other half, so a defect found here can be fixed here. The
Python suite made the same move for the same reason.

oxigraph is still a dependency. The Query Workbench preview, the repair engine and the
competency-question runner use it for SELECT results and for serialising a CONSTRUCT straight
to Turtle, neither of which the holosdb binding offers yet.

### An anonymous finding is reported once, and never by its internal label

Both defects were live, and both were found by measuring what the two tiers actually produce
for one anonymous restriction with an untagged label: two findings came out as **three rows**,
and the surviving message read `A label on _:1_b4 has no language tag.`

Blank node labels are not comparable between engines — a document's labels are
document-scoped and an engine may rename them — so shacl-wasm reported `_:1_b4` where the
SPARQL tier reported n3's `n3-0`, and a dedup key holding the label never matched.
`merge.anonymousKey` now matches anonymous findings positionally within
`(checkId, path, value)`: counts stay exact, cross-arm duplicates collapse, and nothing
within one tier ever merges. Dropping the focus node from the key instead would have merged
two distinct unlabelled restrictions sharing a label text, and a reader would fix one and
believe they were done.

The message half is separate and outlived the 0.13.9 fix, because that fix went into the
query while the *shape* interpolated the label independently — `sh:message` is a template and
`{$this}` is SHACL's own substitution. `shaclRunner.fillMessageTemplate` now guards it for
every shape at once, in the same words the queries use, so the two tiers say the same thing
and merge. The prefix is normalised off before matching: prefixing an already-prefixed label
gave `_:_:1_b4`, which matched nothing, and the 7-character remainder then fell under a
length floor meant to protect prose.

## 0.13.9

### STY-003 kept its message when the focus node is a blank node

The check built its `sh:resultMessage` with `STR(?e)`. SPARQL 1.1 §17.4.2.5
defines `STR()` for literals and IRIs, so `STR()` of a blank node is a type
error: `CONCAT` errors, `BIND` leaves `?msg` unbound, and the `CONSTRUCT`
template drops the message. This extension runs the checks through oxigraph,
which implements that faithfully, so the message has been missing for every
finding whose focus node is an anonymous restriction or axiom carrying an
`rdfs:label` — which on a real ontology is most of them. Measured on the
bundled oxigraph against a fixture with one blank-node label and one IRI
label: **1** `sh:resultMessage` for 2 findings before, **2** after.

It could not be seen from the Python suite. rdflib does not raise on `STR()`
of a blank node — it returns the internal blank node identifier — so there the
message was present but named something meaningless and unstable between runs.
Two implementations, one masking what the other dropped, and the shared
registry meant both carried the same query.

What found it is new in the Python repo: `tests/test_sparql_engine_parity.py`
runs all 44 portable checks under rdflib *and* pyoxigraph and fails on any
unexplained divergence, per predicate. `registryParity.test.ts` could not have
caught this — it compares the shared files character for character, and both
copies were identically wrong.

The same `STR(?focus)`-inside-`CONCAT` shape is in 29 of the 44 checks. Only
STY-003 is exposed by the current fixtures, because only its focus nodes are
blank there; the rest would start diverging the moment a fixture gives them
one, and now something would say so.

## 0.13.6

### The comment masker is checked against the Python suite's port of it

`stripComments` is not private plumbing: it decides which text rename,
find-references and go-to-definition are allowed to touch, and the Python
suite's `strip_comments` decides the same for `--apply-repairs`. Both shipped
the same defect for the same reason, and both were fixed in the same week,
independently, in two languages — which is the clearest possible evidence that
nothing was comparing them.

`registryParity.test.ts` could never have caught it. That test compares the
registry, the shapes, the queries and the repair templates — shared **data**,
character for character. Two hand-written ports of one algorithm are shared
**behaviour**, and the property that matters is the one nothing checked: given
the same text, both must blank the same characters, or a rename that is safe
through one tool is unsafe through the other.

So there is now a fixture of 16 cases that both repos carry, each side running
its own port against its own copy — so the suite still works on a machine with
only one checkout — plus a last test that compares the two copies for whoever
has both, which is precisely who makes them disagree. The awkward cases are
named in an assertion of their own, because the cheapest way to make a suite
green is to delete one.

Every `expected` is the same length as its `input`, and that is asserted
separately from the equality. A comment is blanked to spaces rather than
removed so that every offset in the mask still indexes the real document,
which is what lets the scanner report a column the editor can select. A port
that removed comments instead would pass the equality cases and misplace every
range after the first comment — so the two failures need to read differently.

### Correction to the 0.13.5 notes

Those notes said keeping CURIEs inside string literals scannable was a rule
that *differs* from the upstream repair's. It does not. Upstream reaches the
same behaviour from the other end: a TARQL IRI template is built out of string
literals, so a rename there usually **must** reach inside them. Different
reasons, one behaviour — worth recording accurately, because the two projects
now check each other, and "restoring parity" against a misremembered
difference would have meant changing working code.

## 0.13.5

Two defects of a kind the Python suite fixed upstream this week, found by
asking the same questions of this codebase rather than by porting anything.

### Renaming a term no longer rewrites the comment explaining the rename

The CURIE scanner behind rename, find-references and go-to-definition skipped
a line whose *first* non-space character was `#`. A trailing comment was
therefore scanned in full, so:

```turtle
ex:Dog a owl:Class .  # was ex:Dgo, renamed 2026-09-04
```

recorded an occurrence of `ex:Dgo` inside the remark. Renaming `ex:Dgo`
rewrote the note that explained the rename — turning a true remark into a
false one — find-references counted the mention as a use of the term, and the
reference count was inflated by every time anyone had written a term name in
prose. `--apply-repairs` in the Python suite had the identical defect for the
identical reason, and is fixed with the identical scanner.

That scanner is `stripComments` from the TARQL BIND analysis, which blanks a
comment with spaces of equal length rather than removing it, so every reported
column still indexes the real document. It also knows two things a
line-oriented scan cannot: `#` is the fragment separator in almost every RDF
namespace, so `<http://example.org/ns#Term>` must survive intact; and a `#`
inside a string literal is not a comment. The old scan got the second one
wrong in the other direction too — a line of a multi-line literal beginning
with `#` was silently dropped.

CURIEs inside string literals are still scanned, deliberately, and this is
where the rule differs from the upstream repair's: a term named in an
`sh:message` or an embedded query is a real reference, and dropping those
would make find-references quietly incomplete — worse than the occasional
false positive it saves.

The undeclared-prefix warning had the same blind spot from the same line of
code, and reported `Prefix 'foo:' is not declared` against
`# TODO: use foo:Bar`. Also fixed.

The scan is now `language/curieScan.ts`, free of `vscode` so it can be tested
directly, in the same shape as `completionContext.ts` and `statementRange.ts`.

### An unresolved import says where it actually looked

The warning read:

> `owl:imports <…>` could not be resolved locally (no workspace file declares
> this identity or owl:versionIRI).

Only the first three words were wrong, and they were the ones a reader acts
on. Import resolution walks the **document's own directory tree**, never the
workspace — so an ontology sitting in a sibling folder produced a warning
asserting, as fact, that no file in the workspace declared it, sending the
reader to look for a file that was present all along in a folder the resolver
never opened.

It now names the directory it searched and how many ontology files it found
there, because between them those two facts separate the two causes an IRI
alone cannot:

- **No ontology files under that directory** — nothing was matched *against*,
  so the location is the thing to check. Saying "none of them declares it"
  there would be true and useless.
- **Candidates, none matching** — the message names the `a owl:Ontology`
  subject and `owl:versionIRI` requirement, because the remaining cause is the
  one where the path was right all along: a file holding the entire vocabulary
  but carrying no ontology header can never satisfy an import.

The Python suite reached this from the opposite end — its `--import-dir`
resolved nothing at all when the directory did not exist, `glob` returning an
empty list rather than raising, so a mistyped path was indistinguishable from
genuinely missing imports.

### Reviewed and not changed

Of the eight defects fixed upstream in `0.13.1`–`0.14.1`, four have no
counterpart here and are recorded so the next reviewer need not re-derive it:
the `sketch` CONSTRUCT-termination and `--queries` path bugs are in a stage
this extension does not have; `docgen --ref`'s hardcoded Turtle parse has no
analogue, since imports already go through the format-aware reader; and the
non-deterministic multilingual-label pick cannot arise, as nothing here
chooses among language-tagged literals. `TQL-004`/`TQL-005` were already
handled in 0.13.4.

## 0.13.4

### A query the extension cannot run is no longer counted as one it can

The shared registry grew a `sparql/tarql/` directory upstream: checks over the
Python suite's *BIND facts* graph, one node per `BIND` statement carrying its
target, expression, skeleton, file and line. Nothing here builds that graph —
*Run Local Checks* reads an ontology document — so those queries would parse,
run against the document, and match nothing.

That is worse than it sounds, and it is why this needed a change rather than
being left alone. `registryCoverage.test.ts` treats the existence of a `.rq`
file as proof a check runs here, which is true for every other directory. It
would have counted `TQL-004` and `TQL-005` as implemented while they could
never fire, making the CLI-only list assert something false *and still pass* —
the precise failure that test was written to prevent.

`registryLoader` now splits `subjectSpecificSparqlFiles` out of `sparqlFiles`
by directory (`SUBJECT_SPECIFIC_DIRS`), so those queries are neither run nor
counted, and a new test asserts the two lists agree: anything held back from
the runner has to be declared CLI-only, and vice versa. Excluded by name
rather than left to match nothing anyway — a check that runs everywhere and is
silent everywhere is indistinguishable from one that has quietly stopped
working.

The registry copy is in step at 61 checks, and `registryParity.test.ts`
confirms it against the Python checkout.

## 0.13.3

### The TARQL testing guide uses examples a reader can run

Documentation only; no behaviour changes. `docs/TESTING_TARQL.md` ships inside
the `.vsix`, and its command examples named one particular repository's
layout — `--queries scripts/to_rdf`, an `ontology/MergedOntologies.ttl` — while
the worked `bind-review.txt` sample and the typo it illustrates were quoted
from that project's output. None of it was needed to make the point, and
nobody following the document could run any of it.

The paths are generic now, and the sample is real output from the Python
suite's own `examples/tarql_drift/` fixture, so it can actually be
reproduced. The typo is described rather than quoted: what matters about
`TQL-001` is that a single character buried in a long IRI template survived
several readings, not which name it was in.

## 0.13.2

### One defect, one finding, for all 21 checks written twice

Twenty-one checks have both a SHACL shape and a SPARQL twin, and *Run Local
Checks* runs both tiers in the same pass. So a check written twice reports
twice unless its two formulations agree on the whole dedup key `merge.ts`
uses — `(checkId, focusNode, path, value)`. One field differing is enough,
nothing throws, and the result looks like an ontology with more wrong with it
than it has.

That had happened four times in this registry and been found by hand each
time, after shipping. `checks/__fixtures__/dual-formulation.ttl` now seeds a
defect for every one of the 21, and `checks/dualFormulation.test.ts` asserts
each fires from both tiers and arrives as a single row. It found two more:

**`LOG-001` reported one unsatisfiable class as two findings.** Its path is a
path *expression*, `[ sh:oneOrMorePath rdfs:subClassOf ]` — a blank-node
structure, not an IRI. The SPARQL side has rendered those as SPARQL 1.1
property paths since the day the same bug was fixed there; the SHACL side
passed through whatever the engine reported, which is its own private label
for the node:

```
before   shacl   path=_:0_b0                                    "{$this} is disjoint with ..."
         sparql  path=(...rdf-schema#subClassOf)+               "Class ...#Unsatisfiable is ..."
after    both    path=(...rdf-schema#subClassOf)+               "...#Unsatisfiable is disjoint ..."
```

A label like `_:0_b0` is meaningless to a reader and different on every parse,
so those two rows could never have merged however correct both were. The
renderer is now one function in `checks/pathExpression.ts` that both runners
call, which is the part that lasts: two renderings of one path need only
differ by a bracket to stop merging, and nothing about that looks like a bug —
it looks like the two engines disagreeing.

**Seventeen of the twenty shape messages showed a placeholder where the term
should be.** `sh:message` is a template — SHACL 1.0 §6.2 says `{$this}`,
`{$path}` and `{$value}` are replaced with the values of the result — and
`shacl-wasm` returns it verbatim. So the Problems panel read, literally:

> `{$this}` is disjoint with one of its own transitive superclasses, making it logically unsatisfiable.

The placeholder being exactly the part that says *which* class. They are
substituted now. A constraint parameter (`{$maxCount}` and friends) is left as
written rather than replaced with the word "undefined": those values are not in
the result, and a visible placeholder at least says so.

A third, smaller thing on the way past: a node-shape constraint has no path,
and the engine returns `undefined` where the row's own type says
`string | null`. It reached the panel as the word "undefined", and would have
been a distinct dedup key from the twin's real `null` had `merge.ts` not
coalesced both to `''`.

### `CNF-003`/`CNF-004` are held to the gist behaviour they claim

Both queries read gist-style `domainIncludes`/`rangeIncludes` as well as
`rdfs:domain`/`rdfs:range`, and have since they were written — but nothing
checked it. `checks/conformanceGistDomainRange.test.ts` now does, including
the two halves that are easy to lose: a subclass of an *included* domain
satisfies it (the whole reason gist can declare a domain once on a property
reused across a hierarchy), and an includes annotation does **not** declare the
property — it is `rdfs:subPropertyOf skos:scopeNote` and entails nothing about
its subject, so a property known only by one is still `STR-002`'s business.

This is the counterpart of the cases added upstream, where the same check had
the `rdfs:domain`-only blind spot for real: on a gist ontology it was not less
sensitive, it was dead — and silence is also what a correct ontology looks
like.
### The check registry is one document again

`resources/checks-registry/` is a **copy**. The original is in
`consolidated_ontology_suite_python`, `ontologySuite.checksRegistryPath` can
point this extension at that checkout instead, and both copies are editable. So
the registry is the second place these two projects meet — the first being the
CLI, whose contract was silently wrong for six releases until 0.13.2 checked it
— and nothing had ever compared the two.

They had drifted, in five registry fields and three whole entries. The
consequential one was `CNF-003`/`CNF-004`: this copy's queries read gist-style
`domainIncludes`/`rangeIncludes`, the Python suite's native implementation read
only `rdfs:domain`/`rdfs:range`, and each side's description had drifted to
describe its own behaviour. gist *prefers* those annotations to `rdfs:domain`
for shared properties, so on a gist ontology the CLI's domain and range
conformance checks were not less sensitive — they were dead. The same graph
produced findings here and silence there.

Upstream now reads them too, and both copies carry the same `registry.json`,
character for character:

- `REA-005`, `REA-006` and `VOC-001` are declared in both, so this extension no
  longer emits three ids that a registry loaded from the Python checkout would
  be unable to name.
- `DAT-001`'s description says which value spaces each implementation actually
  covers, instead of each copy describing its own and neither saying so.
- `namespace` is `https://semantechs.co.uk/ontology-quality/` — the IRI every
  shape and query actually binds to `oq:`. Both copies previously carried a
  different placeholder, and neither of them was it. Nothing reads the field,
  which is exactly how it stayed wrong.

`checks/registryParity.test.ts` is the part that lasts: it compares
`registry.json`, the shapes, the queries and the repair templates against the
Python checkout whenever this machine has one, and skips when it does not — so
it is a test for whoever edits both, which is who breaks it. Line endings are
excluded and only line endings; neither repo has a `.gitattributes`, so
`core.autocrlf` decides those per checkout.

`conformance/CNF-003.rq` and `CNF-004.rq` stay one-sided, and the test says so
rather than tolerating it silently. They exist here because *Run Local Checks*
merges a document with its resolved imports into one graph and so has no second
graph to compare against; the Python suite has both graphs and does the same
check natively. Copying them upstream would make them fire against the
ontology's own axioms.


### One defect, one finding: the check ids are sorted out

Three pairs of checks were reporting the same defect twice, under two ids, and two
tiers were emitting ids the registry never declared. All of it surfaced from one
graph with four seeded defects, which produced **seven findings**.

**`REA-001` and the reasoning tier were the same check under different names.**
The tier emitted `REA-DISJOINT`/`REA-SAMEDIFF`/`REA-CONTRADICTION` — ids nothing
declared — while `registry.json` declared `REA-001`..`REA-004` it never produced.
And `REA-001` *is* the disjointness check ("after closure, an individual is a
member of two classes declared `owl:disjointWith`"), so the asserted case was
caught by both the tier and `sparql/reasoning/REA-001.rq` and arrived twice.

The reasons now map onto registry ids, and the reasoner binds the same `value` its
SPARQL twin does — both classes, distinct, sorted, joined — so the two merge
instead, exactly as the SHACL and SPARQL formulations of every other check do:

```
before   REA-001      | tibbles | v=Cat, Dog | sparql
         REA-DISJOINT | tibbles | v=         | reasoning
after    REA-001      | tibbles | v=Cat, Dog | reasoning+sparql
```

`sameAsAndDifferentFrom` gets a real entry as **`REA-005`**, and the unclassified
fallback **`REA-006`** — reported rather than dropped, because an unrecognised
reason is still a contradiction the reasoner found.

**`VOC-001` was duplicating `STR-001` and `STR-002`.** It read the `rdf:type`
object and the predicate position as well as the axiom positions, so an undeclared
class produced `STR-001` *and* `VOC-001` — with an identical focus node and value,
differing only by id — and an undeclared predicate produced `STR-002` *and*
`VOC-001`. Neither of those checks applies `VOC-001`'s namespace guard, so they
were already reporting a superset: nothing is lost by standing down. `VOC-001` now
covers only the axiom positions nothing else reads — `rdfs:subClassOf`/
`subPropertyOf`/`domain`/`range`, `owl:equivalentClass`/`disjointWith`/`inverseOf`/
restriction predicates, `sh:targetClass`/`class`/`path` — and is declared in the
registry, so the Problems panel, `disabledChecks` and the run summary all name it
the same way.

The same four defects now produce four findings, and a fifth defect in an axiom
position still produces exactly one.

**Nine declared checks can only come from the Python CLI**, which was true before
and invisible: a reader opening `registry.json` had no way to tell which entries
could ever fire. They are now named with the reason, and pinned as an exact set by
`checks/registryCoverage.test.ts` — adding an implementation makes that test fail
and say so. `REA-020`/`021`/`022` need a real DL reasoner; `REA-010`/`011`/`012`
are OWL2 profile membership, which this project computes for *Show Metrics* but
does not report as findings; `CNF-001`/`002`/`005` compare a data graph against a
*separate* ontology, where *Run Local Checks* has merged the document with its
imports into one graph before anything runs.
### Fixed: `CNF-004` reported a valid integer against a decimal range

The range check compared the literal’s datatype to the declared range by exact
IRI equality, so `gist:numericValue 2` against `rdfs:range xsd:decimal` was a
Violation. That is correct RDF — XSD derives `xsd:integer` from `xsd:decimal`,
and a Turtle `2` is an `xsd:integer` — and numeric ranges are most ranges, so it
was a false positive on the commonest data there is. A range of `rdfs:Literal`
matched nothing at all for the same reason.

Found by running `consolidated_ontology_suite`’s own conformance stage over
`examples/gist_patterns` and diffing it against this project’s: the Python side
reported one `CNF-004` where this reported two, and the extra one was ours.

The accepted set is now written against **what the store reports**, not the XSD
hierarchy alone, which the first attempt at this got wrong. Measured:

| declared | `DATATYPE()` reports |
|---|---|
| `xsd:short`/`long`/`byte`, `nonNegativeInteger`, `unsignedByte`, `negativeInteger` | **`xsd:integer`** |
| `xsd:token`, `NCName`, `language`, `normalizedString` | unchanged |
| `xsd:dateTimeStamp` | **`xsd:dateTime`** |
| `decimal`, `double`, `float`, `date`, `boolean` | unchanged |

So the integer family has to be accepted in *both* directions — a range of
`xsd:nonNegativeInteger` can only ever see `xsd:integer`, the store having
already discarded what would tell a conforming value from a violating one.
Whether `5` is actually non-negative is a value-space question, which is what
`DAT-001` and `checks/literalTyping.ts` are for. The string family survives the
store intact, so that side is real XSD derivation read downward from the range.

The check still fires on everything it should: a decimal where an integer is
declared, a string where a number is, a language-tagged literal against
`xsd:string`.
### SHACL engine 0.1.10 → 0.1.12

`shacl-wasm-node`, the WebAssembly build of
[the native Rust SHACL engine](https://github.com/pwin/SHACL_Engine). Two fixes
in it matter here, neither of which changes a single finding this project
currently produces — verified by diffing every SHACL and merged row across four
fixtures before and after, 106 and 134 rows respectively, identical down to the
severities and merge sources.

- **A term that left through `to_oxrdf` and came back could vanish.** Three
  functions claimed to reverse that rendering and each had its own idea of what
  could be reversed; an unresolvable term was not an error anywhere, so a result
  quietly lost its `sh:value`. That matters more here than the finding count
  suggests: `value` is part of the dedup key in `merge.ts`, so a lost one is a
  row that cannot merge with its SPARQL twin — the same failure this project hit
  from the other end in 0.13.0. Blank nodes were fixed in 0.1.10; RDF 1.2 triple
  terms survived neither boundary until 0.1.11.
- **Shape compilation is iterative rather than recursive**, so a deeply nested
  shapes file cannot overflow the stack while compiling. Not reachable through
  the bundled registry, whose shapes nest three deep at most; reachable through
  `ontologySuite.checksRegistryPath` and someone else’s shapes.

The engine’s next release reorders the arguments of its module-level
`validateTurtle` one-shot, having found that a transposed call silently
*conformed* — the data compiles as a shapes graph, declares no shapes, and
validating against no shapes passes. This project only ever uses the `Validator`
path, whose signature is unchanged across all three versions, so nothing here
moves with it. `shaclRunner.ts` now says so, since the two names are identical
and only the receiver tells them apart.

### Fixed: the Python CLI could never be found

Verified end to end this time rather than inferred from the manifest: the
installed console script is `ontology-quality-suite` and nothing else, the argv
*Run Deep Validation* builds (`run --ontology … --out-dir …`) produces the
`full_results.csv` it expects, and that file’s ten columns are what
`parseResultsCsv` reads. The parser moved to `cli/resultsCsv.ts` so it could be
tested at all, against a fixture cut from real output — including the row whose
message quotes a Java stack trace, so it carries an embedded newline and doubled
quotes. That is the only place these two projects meet at runtime, and the other
thing joining them was silently wrong for six releases.

`consolidated_ontology_suite` renamed its console script to
`ontology-quality-suite`, and `ontologySuite.pythonCliPath` still defaulted to
the old `ontology-suite`. So *Run Deep Validation*, *Run Full Triplify* and
*Generate Documentation* could not launch out of the box against any current
install — the default itself was unreachable, whatever the user had.

The old name is named in the failure message for anyone whose install predates
the rename, rather than tried as a silent fallback: `shell: true` on Windows
means a missing command surfaces as a non-zero exit rather than an `ENOENT`, so
there is no reliable signal to retry on and guessing twice would bury the real
error.

### `docs/TESTING_TARQL.md`

The companion to the `TQL-00x` checks added in 0.13.0: what goes wrong in a
folder of CONSTRUCT queries, which surface here catches each thing, what nothing
here catches, and a review order that puts the cheapest checks first. Adapted
from the same file upstream rather than copied — that one is written around CLI
stages, and two differences needed saying rather than glossing. The `TQL` checks
report twice here (diagnostics on the queries, each competing `BIND` carrying the
others as related information, plus the reviewer’s report in an output channel).
And this extension has **no sketch-graph stage**: the CLI renders CONSTRUCT
templates into a placeholder graph and runs `CNF-001`..`CNF-005` over it before
any data exists, while the Query Workbench covers only the undeclared-term half
of that.

## 0.13.1

### Fixed: a cyclic class expression crashed the Manchester serializer

`rdfToClassExpr` walked blank-node class expressions with no guard on either
cycles or descent. Two triples were enough to take it down:

```turtle
_:b owl:complementOf _:b .
```

That is malformed OWL and perfectly well-formed RDF, so it survives a parse and
reaches the serializer, where it came out as an unhandled
`RangeError: Maximum call stack size exceeded` — *Convert / Save As
Serialization* to Manchester dying on one corrupt file. Legitimate depth broke it
too, somewhere between 2,000 and 20,000 nested levels.

Same class of bug as `computeMaxDepth` in 0.11.4, and as the six walks
`consolidated_ontology_suite_python` moved onto the heap in its 0.7.0: a graph
walk that guards neither cycles nor descent. `readRdfList` beside it has been
cycle-guarded all along, but its `seen` set is per list, so a cycle running
between *levels* of an expression was invisible to it.

The path down to a node is now tracked, so a node that is its own ancestor stops
and returns `undefined`, and depth is capped at 200 — gist’s deepest expression
is single figures. Path-scoped rather than one visited set for the whole walk, so
a blank node legitimately reached down two different branches still renders in
both. Callers already handle `undefined`: the unrenderable axiom is dropped and
the rest of the class still serializes.

### The check that floods a run now says so, and offers to stop

`QUA-009`/`QUA-010` ask for SKOS documentation on every term, so on an ontology
documented with `rdfs:label` they do not *add* findings, they **are** the
findings — 52 of them on `examples/tutorial/clinic.ttl`. 0.13.0 shipped
`ontologySuite.disabledChecks` as the answer and left the user to find it.

The run summary now names the id when one check is both **half the findings** and
**at least ten** of them, and offers to disable it in one click — workspace
settings where there is a workspace, so the choice travels with the project
rather than silencing the check in every other ontology you open. Below either
threshold nothing changes: four findings, three of them one check, is true and
not a reason to change a setting.

### Correction to 0.13.0: the nested-shape fix was bigger than described

Those release notes said findings from a nested `sh:property` shape arrived
*without their check id*. Measured properly, it was worse: `checkId` is part of
the dedup key in `merge.ts`, so a null one could never match its SPARQL twin, and
a single defect reached the Problems panel as **two diagnostics** — one coded,
one anonymous, reading only `SHACL validation failed`.

`LOG-003` and `STR-002` are the pre-existing checks that behaved that way. Both
now merge to one row each, pinned by a test, since they are the ones nobody would
notice regressing — the checks added in 0.13.0 have their own coverage.

## 0.13.0

Six checks brought across from `consolidated_ontology_suite_python` (0.9.0 and
0.10.0), and the two things in this project that had to be fixed before they
could report properly.

### Three new graph checks: `QUA-009`, `QUA-010`, `DAT-004`

- **`QUA-009`** — a declared class or property must carry at least one
  `skos:prefLabel`, and no more than one per language. Not "exactly one":
  SKOS defines `prefLabel` as unique *per language tag*, so `"Road"@en` +
  `"Ffordd"@cy` is correct and flagging it would be wrong about SKOS rather
  than strict about it. An **untagged** literal counts as its own language —
  RDF 1.1 types a plain literal `xsd:string` with no tag, so it is a real slot
  with room for one value. That case needs stating because SHACL’s own
  `sh:uniqueLang` ignores untagged values entirely, and untagged is how
  gist-based ontologies label everything.
- **`QUA-010`** — a declared class or property must carry a `skos:definition`.
  Distinct from `STR-004`, which asks whether a class is formally *defined* by
  an axiom: that is a question about logic, this one about prose, and a term
  can be fully axiomatised and still leave a reader unable to act on it.
- **`DAT-004`** — a `gist:Magnitude` must have a `gist:hasUnitOfMeasure` value
  typed `gist:UnitOfMeasure`. A magnitude without a unit is not a quantity, and
  the omission stays invisible until someone tries to compare two of them.
  Both subclass walks come free from SHACL’s own semantics, so a project
  subclass of `gist:Magnitude` is still checked.

Each ships in both formulations — a SPARQL CONSTRUCT and a native SHACL core
shape — so the two engines cross-validate through genuinely different
mechanisms rather than running the same SPARQL twice.
`examples/gist_patterns/` comes across with them, seeding one case per check
plus the negative cases that pin the rules from the other side: two prefLabels
in *different* languages, and a magnitude typed through a subclass.

**`QUA-009` and `QUA-010` will be noisy on an ontology documented with
`rdfs:label`.** They ask for SKOS specifically; `examples/tutorial/clinic.ttl`
gains 52 findings. The new `ontologySuite.disabledChecks` setting is the way to
turn a check off — its SPARQL query is then not run at all, and findings for
the id are dropped whichever engine reported them.

### Fixed: every native-SHACL-core finding arrived with no check id

A property-constraint result reports `sh:sourceShape` as the *nested*
`sh:property [ ... ]` shape, not the enclosing `oq:<CHECK-ID>` node shape the
id is readable from — and a blank node has no name to read one from. So every
finding from a check written in native SHACL core (`DAT-004`, `LOG-001`,
`LOG-003`, `QUA-009`, `QUA-010`, `STR-002`) came back with a null `checkId`: no
title, no category, no remediation, and no dedup key in common with its SPARQL
twin, so **both engines’ copies of one finding survived into the Problems
panel**. 52 of 81 rows across this project’s two fixtures.

Upstream fixed the same bug against pyshacl by walking up `sh:property` in the
shapes graph. Walking up needs the reported blank node to be findable in *our*
parse of the shapes, and it is not: `_:0_b6` and n3’s `_:b6_…` are two parsers’
private labels for the same node. The shapes are now given real IRIs before
they are compiled, so the engine reports an IRI that is a key into a map built
in the same pass. The finding set is unchanged — same 81 rows, same severities
— every one of them now carrying its id.

### Three new query checks: the TARQL BIND review (`TQL-001`…`TQL-003`)

A folder of TARQL queries is a program, and like any program it drifts. The
same conceptual IRI gets minted in six files, five of them the same way. That
drift is invisible in the output — each query is valid, each produces triples,
and the two IRIs for what should be one node simply never join. It surfaces
much later as a dangling reference or a duplicate entity, a long way from the
query that caused it.

- **`TQL-001`** — one target variable bound by structurally different
  expressions across files. Compared as **skeletons**, with every `?var` reduced
  to `?`, so two files feeding the same template from differently-named columns
  are not reported and two files wrapping one of them in a `REPLACE()` are.
  Comparing raw text would report both and be ignored accordingly.
- **`TQL-002`** — a `?something_IRI` variable used in a CONSTRUCT template and
  never bound. By that naming convention it is built rather than read from a
  column, so nothing will bind it and every triple using it is dropped.
- **`TQL-003`** — the same for a variable *not* following that convention,
  reported at Info. TARQL binds each CSV header as a variable of the same name,
  so an unbound `?roadname` is ordinarily just a column; telling a column from a
  typo means reading the CSV header, which is a reviewer’s judgement.

These are **native** checks: `sketch.ts` keeps only a query’s prefixes and its
CONSTRUCT template, so the WHERE clause and every BIND in it is gone before the
sketch graph exists. No SPARQL or SHACL formulation over that graph can see any
of this. It reads the query text instead — with a comment stripper that knows
`#` is the fragment separator in almost every RDF namespace, and a
bracket-matcher rather than a regex, because a non-greedy regex stops at the
wrong paren the moment `AS` is not the outermost thing in the statement.

Run from *Ontology Suite: Review TARQL BIND Consistency*, with a query open or
on any folder in the explorer’s context menu. `TQL-001` is a cross-file finding,
so this is folder-scoped rather than document-scoped, and reports both ways:
diagnostics on the queries (each competing BIND pointing at the others through
related information) and the side-by-side reviewer’s report in a *TARQL BIND
Review* output channel.

## 0.12.5

### Query conformance no longer rebuilds the ontology model on every refresh

`checkUndeclaredTerms` ran `buildOntologyModel` over the whole merged ontology --
imports included -- and copied every term into two arrays, each time the Query
Workbench refreshed. None of it can have changed: it is derived entirely from the
*ontology*, while what is being edited is the *query*.

Against a 185k-quad ontology that was **100ms of a 110ms refresh**. The declared
class and property sets are now cached against the quad array itself, which
`QueryWorkbench`'s own ontology cache already keeps stable across refreshes. A
`WeakMap` is the entire invalidation story: a changed graph is a new array, so it is
a new key, and the old entry becomes collectible on its own.

| full refresh (conformance + preview) | before | after |
|---|---|---|
| 67-quad ontology | 1.0 ms | 0.8 ms |
| 185k-quad ontology | 110 ms | **5.8 ms** |

Same findings before and after, and a genuinely different graph still recomputes.

### Competency questions load their ontology once per run, not once per question

Every `.cq.rq` test read, parsed and import-resolved its target ontologies, serialized
the entire graph to N-Triples and re-parsed that into a fresh Oxigraph store --
**per test**. Questions in one folder almost always ask about the same ontology.

Stores are now shared across a run, keyed on the resolved target paths so a question
with its own `@against` still gets its own graph, and freed when the run ends (an
unfreed WASM store is heap the editor keeps until it exits -- see 0.12.1).

One graph load measured at 12.0s for a 185k-triple target:

| questions in a run | before | after |
|---|---|---|
| 2 | 24.0s | **12.0s** |
| 5 | 59.9s | **12.0s** |
| 20 | 239.5s | **12.0s** |

### Fixed: a large ontology silently failed every competency question

The same `push(...array)` overflow 0.11.3 fixed in ten places survived here, missed
because the file sits under `src/tests/` and reads as test code -- it is the Test
Explorer *provider*, which ships. Spreading makes every quad a function argument, and
this runtime refuses at ~125k of them.

Worse than the crash it caused elsewhere: the throw landed inside a `catch` meant for
a missing `@against` file, so a large ontology produced an **empty graph** and every
question failed against nothing, reporting the wrong reason.

### Saving an unrelated file no longer invalidates the term index

The save handler asked `detectFormat(path, document.getText())`. `detectFormat` falls
back to `'turtle'` for anything it cannot place, so that predicate was true for
**every file in the workspace**: saving a `.ts`, `.py`, `.json` or `.md` invalidated
the index and, before 0.12.4, re-parsed every ontology in the workspace on the next
hover. It also materialised the whole document to do it.

The sniff was never needed for the case the code was guarding: `.rdf` resolves from
its extension alone. Only `.owl` is genuinely content-ambiguous, and it answers
`'turtle'` either way -- which is all this predicate needs to know.
## 0.12.4

### The CURIE scan was the other half of the unresponsive-host profiles

Three further profiles of the same session put `scanFileForCuries` above the parser:
**2.2s of self time in one, and `expand` alone was 65% of another**. 0.12.3 stopped it
running repeatedly; this makes the run itself cheaper.

- **Occurrences hold line/column numbers instead of a `vscode.Range`.** The index keeps
  one occurrence per CURIE token in the workspace -- 317k of them in the measured
  corpus -- and a `Range` is three objects (itself plus two `Position`s) where three
  numbers do. Every consumer (go-to-definition, find-references, rename) works on the
  handful of occurrences for a single term, so the ranges are now built on demand.
- **`expand` is inlined into the scan.** The regex has already separated prefix from
  local name, so joining them into a CURIE only for `expand` to `indexOf`/`slice` it
  apart again allocated a string per match -- once per term occurrence in the workspace.
- **The first-non-whitespace search is hoisted out of the match loop.** It was
  recomputed per match to answer the same question each time.

### The merged quad array is no longer retained

`TermIndex` kept a workspace-wide `Quad[]` alive purely to hand out through
`getMergedQuads()`, which nothing called. It is only ever the input to
`buildOntologyModel`; the per-file quads in the cache are what an incremental rebuild
actually needs.

One settled index over the same 7 MB / 18-file corpus:

| | per index | 12 interleaved hover/save cycles |
|---|---|---|
| 0.12.1 | 184 MB | 1465 MB |
| 0.12.2 | 193 MB | 2065 MB |
| 0.12.3 | 193 MB | 270 MB |
| 0.12.4 | **161 MB** | **238 MB** |

Cold build 997 ms against 1107 ms, longest event-loop stall 101 ms against 121 ms.

What remains is inherent: an index costs roughly a kilobyte per quad, and 113 MB of
the 161 MB is the parsed quads themselves, held per file so that an edit to one
ontology does not re-parse the rest. `ontologySuite.maxIndexedFileSizeKb` is the lever
if a workspace holds data graphs that are not worth indexing.

### `Reset Index & Diagnostics` now reports what it rebuilt

Files, quads, term occurrences, and how many files were skipped for size. When the
editor is struggling the first useful question is how much there actually is to index,
and nothing in the UI answered it.
## 0.12.3

### Fixed: concurrent index rebuilds crashed the extension host at a 3.9 GB heap

`Ineffective mark-compacts near heap limit -- JavaScript heap out of memory`,
terminating the extension host and every extension running in it.

**0.12.2 did not fix this**, and measured slightly worse. It addressed how *long* a
rebuild took; this is about how many of them ran at once.

The tell was in the GC log rather than the profile:

```
Mark-Compact 3940.7 (4016.0) -> 3938.9 (4026.2) MB, 4726.50 / 0.00 ms
```

Nearly five seconds of mark-compact to free **2 MB of 3.9 GB**. That is not a
collector failing to keep up with garbage -- it is a collector finding almost
everything still reachable.

It was reachable because `invalidate()` set `building = undefined`. The rebuild it
was cancelling could not actually be cancelled: it kept running with nothing pointing
at it, while the next hover, completion or go-to-definition saw no build in flight and
started another from scratch. Invalidations arrive constantly in a real session --
every save, every scaffold command, every quick fix -- and each rebuild takes a second
or more, so several ran at once, each holding its own copy of every quad in the
workspace. Nothing leaked; there were simply N live indexes.

Rebuilds are now serialised. A caller arriving mid-build joins the one in flight
instead of starting a rival, so at most one index can be live no matter how many
invalidations land.

Measured on a 7 MB / 18-file workspace where **one settled index costs 184 MB**,
driving interleaved hover/save cycles:

| cycles | 0.12.1 | 0.12.2 | 0.12.3 |
|---|---|---|---|
| 4 | 691 MB | 847 MB | **265 MB** |
| 12 | 1465 MB | 2065 MB | **270 MB** |

Flat against the number of cycles, where both previous versions grow linearly with
them -- which is the runaway that reached 3.9 GB. A forced GC returned every version
to ~190 MB, confirming the diagnosis: all three hold the same amount of *retained*
memory, and the difference is purely how much is simultaneously live.

Cold build also came out faster (820 ms against 1330 ms) and the longest event-loop
stall shorter (101 ms against 155 ms), because the concurrent rebuilds had been
competing for the same CPU.

### `Reset Index & Diagnostics` is now authoritative over an in-flight rebuild

A rebuild already running cannot be cancelled -- that is the whole lesson above -- so
it used to finish and repopulate the very cache the reset had just cleared. Rebuilds
now carry a generation, and one superseded by a reset discards its results.
## 0.12.2

### Fixed: the term index re-parsed the whole workspace on every invalidation

Reported as `UNRESPONSIVE extension host: took 60% of 3008ms`, with a CPU profile.
The profile was unambiguous: **98% of it was N3 lexing under `TermIndex.rebuild`**,
reached through a single `provideHover` -- 3.5s in `_tokenizeToEnd`, plus 2s of GC
from the garbage it produced.

`rebuild` read and parsed *every* ontology in the workspace from scratch. Anything
that invalidates the index -- saving a file, any scaffold command, applying a quick
fix -- threw all of that away and paid for it again on the next hover, completion or
go-to-definition. Invalidation is necessarily coarse; the work it triggered was total.

Each file now keeps its own parse result, revalidated by size and mtime, so a rebuild
costs only what actually changed. Keying on the file rather than on an event also
covers changes the extension never hears about -- a `git checkout`, an external
editor -- which an event-driven cache would miss.

Measured over a 7 MB / 18-file workspace (185k quads):

| | time | files read |
|---|---|---|
| rebuild after invalidate | 1090 ms | 18 |
| **after** | **2 ms** | **0** |
| rebuild after editing one file | 1564 ms | 18 |
| **after** | **347 ms** | **1** |

Cold build is slightly faster too (~1.4s either way): the old merge did a `Map.set`
per *occurrence* rather than per new key.

### The index no longer blocks the extension host while it builds

A cold build is still real work, and it ran as one uninterrupted burst -- N3 parses
synchronously, and the `await`s between files resolve as microtasks, so the event
loop never got a turn. Measured on the same workspace: **the loop got zero turns**
across the entire 1.35s build, which is precisely why the host could not answer a
ping and VS Code declared it unresponsive.

The build now hands the loop back every 40ms. Same workspace: 12 turns, longest
stall 155ms -- of which 134ms is `buildOntologyModel`, a single pass that only runs
when something changed.

The yield is `setImmediate`, not `setTimeout(0)`: a zero timeout is clamped to the
platform timer granularity (~15ms on Windows), and paying that per slice nearly
doubled the cold build in measurement.

### New: `ontologySuite.maxIndexedFileSizeKb` (default 5120)

Files above the limit are stat'd but not parsed. A multi-MB data graph costs seconds
of blocked editor to index terms nobody is going to hover; hand-authored ontologies
are far below the default (gist core is under 1 MB). Skipped files are **named in the
extension host log** along with what is lost -- hover, completion, go-to-definition
and rename for their terms -- rather than silently disappearing.

### `Reset Index & Diagnostics` really resets

It called `invalidate()`, which now deliberately *keeps* per-file parse results. The
command is what someone reaches for when the editor is misbehaving, so it drops those
too.
## 0.12.1

### Fixed: the Query Workbench leaked memory until VS Code ran out of heap

Reported as the workbench slowing down badly in use, ending in
`Ineffective mark-compacts near heap limit — JavaScript heap out of memory` at
~3.8 GB, with GC mutator utilisation down at 1.8%: the collector running almost
continuously and reclaiming almost nothing.

`refresh()` runs on every edit, debounced at 500ms, and it rebuilt everything each
time — re-reading, re-parsing and re-resolving imports for every ontology, then
converting every resulting quad into wasm-bindgen wrappers to load a fresh Oxigraph
store. None of that can change while someone is typing a *query*.

The leak is that wasm-bindgen frees lazily through a `FinalizationRegistry` and
**WASM linear memory never shrinks**, so a store per keystroke grows the heap
monotonically. Measured against a **67-quad** ontology: **+59 MB over 200
refreshes**, none of it returned by a forced GC. A real ontology in a real session
is what reached 3.8 GB.

Two caches, because each alone was insufficient — freeing the store explicitly
recovered only 9 MB of the 59, since the per-quad wrappers were the bulk:

- **Parsed ontologies are held across refreshes**, keyed on each file's path, size
  and mtime, so an edit to the ontology is still picked up on the next refresh
  without watching anything.
- **The Oxigraph store is cached** against the quad array's identity -- which is
  exactly what the first cache makes stable. A genuinely new graph frees the old
  store before building the next, so at most one is ever live.

Measured over 200 refreshes, before and after:

| | memory | time |
|---|---|---|
| rebuilding each refresh | +59 MB | 909 ms |
| ontology cached | **+1 MB** | **42 ms** |

`runSparqlChecks` frees its store too. It runs once per checks run rather than per
keystroke, so it was never the leak, but it holds the whole merged graph and is the
larger single allocation.

## 0.12.0

### The term index now covers every serialization the extension opens

It globbed only `{ttl,owl}` and `{rq,sparql}`, so terms declared in a **TriG,
N-Triples, N-Quads, Manchester or RDF/XML** ontology were invisible to hover,
completion, go-to-definition and rename — as were `.tq`/`.tarql` queries, which
0.11.1 registered as a language without teaching the index about them.

Both globs now cover every registered serialization, and ontology files are read
through `readOntologyDocument` rather than assumed to be Turtle, so a `.omn` or
`.rdf` file contributes its terms instead of only parse errors.

One deliberate exception: the CURIE text scan does not run over RDF/XML. It
records *source positions*, which mean something only where `prefix:localName` is
the surface syntax; in RDF/XML that pattern is an XML QName in an attribute, so
scanning it would invent an occurrence of a term named `about` and offer it to
find-references and rename. Its quads are still indexed.

**Saving** now invalidates the index for any of those serializations, not just
Turtle and SPARQL. Keyed on `languageId` where this extension owns it and on
`detectFormat` otherwise, because `.rdf` registers as plain `xml` — shared with
every other XML file — so keying on languageId alone would rebuild on unrelated
saves.

### New: `Ontology Suite: Reset Index & Diagnostics`

Saving an indexed file already invalidates, but that is a side effect nobody
would guess at when the editor is misbehaving, and *Refresh Outline* only
refreshes the tree — an easy thing to reach for and be disappointed by. The new
command clears the term index and both diagnostic collections, then rebuilds.

### Language providers degrade instead of erroring

`hover`, `manchesterCompletion` and `definitionReferencesRename` called
`ensureBuilt` with no error handling, so an index failure escaped as a raw
`ERR …` notification **on every hover** — which is exactly how the 0.11.3 stack
overflow presented. New `ensureBuiltQuietly` returns false instead, degrading to
"no hover this time", and logs once per failure streak rather than once per
call. `ensureBuilt` still throws for callers that should report.

### A `files.associations` mismatch now explains itself

"Open a CONSTRUCT query file first" is actively misleading when such a file *is*
open. `files.associations` overrides an extension's language registration, so a
stale mapping silently sends the file elsewhere and every command gating on
`languageId` refuses it, naming none of that. This caught the same user twice —
`.rq` mapped away to work around a competing RDF extension, then `.tq` left
mapped to `"sparql"` after 0.11.1 made that workaround unnecessary.

The guard now distinguishes no-editor, unrelated-file, and **right extension /
wrong language** — reporting which language the file actually got, which is
needed, and that a `files.associations` entry for that glob is the cause, with a
**Fix association** action that writes the correction into whichever scope
currently defines the key.

### SHACL engine updated to `shacl-wasm-node` 0.1.10

Moves property descent off the call stack, so a recursive shape following a chain
costs one heap frame per link instead of one call frame. Verified through the npm
package the extension actually loads: a **20,000-link chain validates** (20,001
findings) where the engine previously refused at 47 links and overflowed the
stack at about 100.

Findings were captured per finding — shape, focus node, path, value, severity —
across `domain.ttl`, `clinic.ttl` and `expressions-demo.ttl` under 0.1.9, then
re-captured under 0.1.10 and compared: **identical, no crashes**.
## 0.11.4

### Fixed: metrics could overflow the stack on a deep class hierarchy

Found by auditing for the rest of the class of bug 0.11.3 fixed, rather than
from a report.

`computeMaxDepth` guarded *cycles* but not *descent*. Hierarchy depth follows the
longest subclass chain, and the recursive walk cost one stack frame per link, so
a long chain overflowed on what is only a metrics report. Memoisation hid it
whenever classes happened to be visited shallowest-first; declared the other way
round — which is just as valid a document — a 20,000-deep chain threw.

A depth cap was the obvious fix and the wrong one: measured on this runtime,
~5,000 frames of a closure that size already overflow, so any limit low enough to
be safe was also low enough to silently truncate a real answer. The walk is now
iterative over an explicit stack, which removes the ceiling instead of choosing
one — a 100,000-deep chain reports 99,999. Cycles still terminate with the same
result as before.

Also replaced `Math.max(...parents.map(...))` there: spread makes every element a
function argument, the same ~125k limit behind 0.11.3.

## 0.11.3

### Fixed: `Maximum call stack size exceeded` on hover

Reported against the installed 0.11.2 build:

```
ERR Maximum call stack size exceeded: RangeError: Maximum call stack size exceeded
    at At.rebuild (…/dist/extension.js)
    at async Object.provideHover (…/dist/extension.js)
```

`TermIndex.rebuild` merged each parsed file with `allQuads.push(...parsed.quads)`.
Spreading an array into `push` makes **every element a function argument**, and
this runtime throws at ~125,546 of them — measured, not estimated. So a single
`.ttl` or `.owl` past that many quads crashed the index, and since `rebuild`
scans the whole workspace (`**/*.{ttl,owl}`, up to 2000 files), one large data
graph anywhere in the project was enough. The failure then surfaced as a stack
overflow with nothing in the message naming the file responsible.

The same pattern was in **nine** other places, each on an array whose length is
set by the input rather than by syntax — `resolveImports` merging an imported
graph, the SPARQL and SHACL runners collecting findings, live diagnostics,
the registry walk, and the file/glob walks in `discovery.ts`. All ten now
iterate. The five remaining spread-pushes are bounded by document syntax (the
comment lines attached to one statement, one term’s annotation lines) and cannot
approach the limit.

Guarded by a behavioural regression test rather than a source grep: it builds a
130,000-quad import and asserts the merge completes with every quad present.
Confirmed to fail with the old code, reproducing exactly the reported
`RangeError`, and to pass with the fix.

### Fixed: one bad file left the editor looking permanently broken

Found while fixing the above. `TermIndex.ensureBuilt` memoises the in-flight
build so concurrent callers share one rebuild — but it memoised **rejections**
too. Once a build failed, every later hover, completion and go-to-definition
re-threw the same stale error until a save happened to invalidate the index.
That is why the crash above presented as continuous rather than one-off. A
failed build now clears the cached promise so the next caller retries, and
rethrows so the failure stays visible instead of silently serving an empty index.

## 0.11.2

### `queryOntologyPaths` accepts glob patterns

Entries may now be **literal paths, glob patterns, or any mix of the two in one
list** — the mix being the point, since a project typically has a couple of
ontologies worth naming and a directory of others worth sweeping up:

```json
"ontologySuite.queryOntologyPaths": [
  "core.ttl",
  "vocab/*_ontology.ttl",
  "imported/**/*.ttl",
  "C:/shared/gist/gistCore14.1.0.ttl"
]
```

`*` matches within one path segment, `?` one character, `**` any depth of
directories (including none, so `vocab/**/*.ttl` finds `vocab/draft.ttl` as well
as `vocab/nested/deep.ttl`). Matching is case-insensitive and results are sorted,
so a run over one project is reproducible. Duplicates are collapsed, since a
literal and a pattern can name the same file and an ontology should not be read
twice.

A **literal** entry still passes through without an existence check, so a
mistyped path surfaces as a read error naming the file rather than vanishing as
"no ontology found". A **pattern** that matches nothing contributes nothing —
there is no single path to blame, and `*_ontology.ttl` matching none is a normal
state for a project that hasn't written one yet.

Purely additive: a list of literal paths behaves exactly as it did in 0.11.1.

## 0.11.1

Four fixes to the TARQL/query side and to CURIE rendering. All four are
**webapp-only** — the Python CLI is unaffected, because it is *told* what the
extension has to infer: `--ontology` is `required=True` and `action="append"`,
and `.tq`/`.tarql` are already in its query globs.

### `.tq` and `.tarql` are recognised

The two halves of the extension disagreed. `triplify/discovery.ts` accepted
`.sparql`/`.rq`/`.tarql`/`.tq` for CSV pairing (ported faithfully from the
Python suite's `DEFAULT_QUERY_GLOBS`), but the manifest registered
`sparql-construct` for only `.rq`/`.sparql`/`.cq.rq`. So a `.tq` query was
*paired with its CSV* and then **rejected by Open Query Workbench**, which gates
on `languageId === 'sparql-construct'` — no syntax highlighting either. Both
extensions are now registered, added to this repo's `files.associations`, and the
command's error message names all four instead of just `.rq`.

### Query→ontology discovery finds the ontology, and finds all of them

It took the first `*.ttl` in the query's **own directory** and nothing else, so:

- `examples/tutorial/queries/appointments.rq`, whose ontology is one level up,
  silently got **no conformance checking at all** — the tutorial's own layout;
- a project built on several ontologies only ever saw one of them.

`triplify/discovery.ts` gains `findOntologies`, searching the query's own
directory, then its parent, then its siblings, and returning **every** ontology
in the first directory that yields any — an extension ontology plus the upper
ontology it builds on is the normal case. Each is import-resolved in its own
right and then merged. Stopping at the first productive directory is deliberate:
collecting across all three would drag unrelated ontologies into the check, and
a spurious "undeclared property" is worse than a missing one.

New **`ontologySuite.queryOntologyPaths`** pins an explicit list when the guess
is wrong — absolute, or relative to the workspace root.

### The Ontology Outline shows `ex:Thing`, not `:Thing`

`shrink()` returned the first prefix whose namespace matched, in whatever order
the parser produced them — so a document binding both `:` and `ex:` to one
namespace rendered `:Dog` or `ex:Dog` purely on which `@prefix` line came first.
Candidates are now ranked, which also fixes a latent bug found on the way:

- **Longest namespace wins.** With both `http://ex.org/` and
  `http://ex.org/sub/` bound, `http://ex.org/sub/Thing` was rendered
  `ex:sub/Thing` — a *different* CURIE that only round-trips by accident. Now
  `sub:Thing`.
- **A named prefix beats the empty one**, so the term says which vocabulary it
  came from. `:Dog` is still used when `:` is the only binding.

This reaches everything that renders a CURIE: the Outline, the graph view, and
the scaffolding commands that write Turtle.

## 0.11.0

Takes up the check fixes from `consolidated_ontology_suite_python` 0.5.0–0.6.0,
whose 0.6.0 came out of a sibling fixture repo of 13 deliberately broken OWL2
ontologies. Each was assessed against *this* stack rather than adopted on
trust — two of the four turned out not to apply here, and one applied in a
different form.

### `sh:severity` moved to where SHACL defines it

The registry's shapes declared `sh:severity` *inside* each
`sh:sparql [...] SPARQLConstraint` block rather than on the enclosing shape.
A strict engine is right to ignore it there, which is what `shacl-engine`
did — so 0.9.2's `extractDeclaredSeverities` workaround was treating
correct engine behaviour as an engine bug. **The shapes were authored
wrong.** All six now declare it on the shape, so every engine reads it.

### Two identical findings no longer counted twice

`LOG-001`'s and `STY-003`'s SPARQL formulations omitted a `sh:resultPath` /
`sh:value` that their SHACL twins emit, so the same finding arrived with two
different dedup keys and both survived. Both now emit them, and the effect is
visible: on `examples/ontology/domain.ttl`, **9 of 12** merged findings are now
corroborated by both engines rather than double-counted.

Supporting that required porting two fixes into `sparqlRunner.ts`:

- **`sh:resultPath` and `sh:value` are read as sets, not first-match.** Several
  CONSTRUCTs bind two values for one finding deliberately (`LOG-004`'s two
  inverses, `LOG-006`/`007`'s domain and range, `REA-001`'s two disjoint
  classes, `STR-007`'s subject and object). Taking one arbitrarily both halved
  the finding and made the dedup key depend on result order. Now sorted and
  joined. Pinned by a determinism check: three identical runs, one stable result.
- **SHACL property paths render as path expressions.** `LOG-001` now emits
  `sh:resultPath [ sh:oneOrMorePath rdfs:subClassOf ]`, a blank node — whose
  identifier is minted per parse, so it could never match its twin's. Rendered
  as `(rdfs:subClassOf)+`, including inverse, alternative and sequence paths.

### `STR-002` no longer flags W3C-namespace predicates

It exempted `rdf:`/`rdfs:`/`owl:` by their three individual namespace IRIs
while its siblings exempt `http://www.w3.org/` wholesale, so using
`skos:prefLabel` without redeclaring SKOS locally was a Violation-severity
"undefined property" — on the very predicate `QUA-001`/`002`/`004` accept as a
valid label. `domain.ttl` produced exactly two such false positives.

### `DAT-001` now checks value space, not just lexical form

Upstream found its `xsd:boolean` branch unreachable because rdflib coerces
`"yes"^^xsd:boolean` to `'false'` before the regex sees it. **That does not
apply here** — n3 stores the lexical form verbatim, so the portable
formulations already catch it (verified, not assumed).

The *other* half does apply: `"2021-02-30"^^xsd:date` is lexically perfect and
denotes nothing. Upstream leans on rdflib's `Literal.ill_typed`; there is no
equivalent here, so new `checks/literalTyping.ts` checks the value spaces
directly for `date`/`dateTime`/`gMonth`/`gDay` — the datatypes with an
unambiguous, cheaply-decidable value space. Anything else is left to the
lexical checks rather than guessed at, since a false "invalid" on real data is
worse than a miss. Reports as `DAT-001` so it merges with the existing
formulations. The registry description now says what is actually checked.

### Quick Fix no longer breaks on a non-IRI path or value

Upstream's equivalent finding, and one the changes above made *reachable* here
rather than merely possible. `repairEngine.ts`'s `formatIriOrUndef` wrapped any
non-empty string in `<...>`, so a property-path expression
(`<(rdfs:subClassOf)+>`) or a joined multi-value
(`<http://ex/p1, http://ex/p2>`) produced a malformed IRI — and since
`buildRepairUpdate` binds every variable in one `VALUES` row whether the
template uses it or not, one bad term made the whole update unparseable,
breaking repairs that never referenced it. It now requires a single absolute
IRI and emits `UNDEF` otherwise.

Upstream's `--engine` selection has no analogue here — this extension runs one
SHACL engine — so that item is not carried.

## 0.10.3

Updates the SHACL engine to `shacl-wasm-node` **0.1.9** (from 0.1.7), which
adds SHACL-AF rules (`sh:rule`, `sh:condition`, `sh:order`,
`sh:deactivated`) and fixes `$this` substitution in CONSTRUCT-based rules —
it previously fell through, so a SPARQL rule ran for every node in the graph
rather than for its focus node.

Neither affects this extension today: the change to the WASM API is purely
additive (`inference` gains `"rules"`/`"rules-iterated"` alongside `"none"`
and `"rdfs"`), the rules fix is in the rule path rather than the `sh:select`
constraint path the registry's shapes use, and this runner asks for
`"none"` deliberately — inference is the reasoner tier's job here, and a
SHACL finding should be about what the document says rather than about what
a second pass added underneath it.

Verified rather than assumed: findings were captured from both
`examples/ontology/domain.ttl` (11) and `examples/tutorial/clinic.ttl` (25)
under 0.1.7, then re-captured under 0.1.9 and compared per-finding on
shape/focus node/path/severity. Byte-identical, no crashes either way.

## 0.10.2

**The SHACL engine is now the `shacl-wasm-node` npm package (0.1.7)** rather
than a copy vendored into `resources/shacl-wasm/`, since it has been
published. Same engine, resolved from `node_modules` like every other WASM
dependency here — so `shaclRunner.ts` no longer threads an extension path
through to `createRequire` an absolute path, and 3.1 MB of binary leaves the
repo. `runShaclChecks(quads, registry)` is back to two arguments.

**Marketplace readiness**: removed `private: true` (which `vsce` refuses to
publish past), resized the icon from 1024×1024/2.5 MB to the 128×128 the
Marketplace actually displays, and added keywords, `homepage`/`bugs` and a
gallery banner. See the README's new "Publishing to the Marketplace" section.

**Dependency licences now ship.** `.vscodeignore` had been stripping
`node_modules/**/LICENSE*` from the vsix. MIT and Apache-2.0 — which is what
nearly every dependency here is — both require the licence and copyright
notice to travel with a redistribution, and a vsix redistributes them. The
245 licence files cost ~1.3 MB against a ~19 MB package.

Net effect on the package: 36.2 MB / 10,646 files at 0.9.3 → **18.8 MB / 567
files**.

## 0.10.1

The first packaged release since 0.9.2, carrying the three check-query fixes
from 0.9.3 and the SHACL engine replacement from 0.10.0 — both committed but
never released at the time. No changes of its own.

Superseded by 0.10.2 for publishing purposes: 0.10.1 shipped before the
Marketplace readiness work, so its `.vsix` still carries `private: true` and
the oversized icon. It installs fine from a file; it cannot be published to
the Marketplace.

## 0.10.0

### SHACL validation moves to a Rust→WASM engine: ~220x faster, and two defects gone

SHACL-SPARQL validation now runs on **`shacl-wasm`**, a WebAssembly build of
the native Rust engine at https://github.com/pwin/SHACL_Engine (v0.1.6),
vendored into `resources/shacl-wasm/`. It replaces `shacl-engine`, the
pure-JS engine used through 0.9.3.

Measured on the extension's own workload — all six registry shapes files
against `examples/ontology/domain.ttl`:

| | `shacl-engine` | `shacl-wasm` 0.1.6 |
|---|---|---|
| time | 71,237 ms | **324 ms** |
| findings | 11 | 11 (identical) |
| severities | `{Violation:2, Warning:1, Info:8}` | identical |
| shapes files that crashed | 2 | **0** |

Two long-standing defects go with it, both previously documented in
`shaclRunner.ts` as engine limitations rather than things we could fix:

- **`shapes/data.ttl` and `shapes/efficiency.ttl` crashed** with `Tried to
  bind variable ?this in a GROUP BY operator`, losing every check in both
  files — so `DAT-001` and `EFF-002` could never fire through the SHACL path
  at all, however the shapes were written. (0.9.3 fixed the *SPARQL*
  formulations of those two checks; this fixes the SHACL half.) All six
  files now compile and run.
- **`sh:severity` declared inside an `sh:sparql` block was dropped**,
  collapsing everything to `sh:Violation`. 0.9.2 worked around that by
  re-reading the declared severity out of the shapes graph in
  `shaclRunner.ts`; that workaround (`extractDeclaredSeverities`) is
  **deleted** — the engine reports the declared severity itself. The
  regression test that pinned the workaround now tests the engine.

`enableShaclChecks` stays, but its rationale is inverted: it existed
because SHACL was the slow tier worth turning off during a tight edit/check
loop, and at ~0.3s it no longer is.

### Dependencies removed

`shacl-engine`, `@zazuko/env-node`, `@rdfjs/data-model`, `patch-package`,
the `patches/shacl-engine+1.1.2.patch` QueryEngine-reuse patch (0.9.x), the
`postinstall` hook that applied it, and the `@comunica/query-sparql-rdfjs-lite`
version override are all gone — that whole Comunica-lite dependency tree
came in solely for SHACL. The three RDF/JS shims in `vendor-shims.d.ts` go
with them.

### Notes

`runShaclChecks` is now **synchronous** and takes the extension path (to
locate the vendored module), and hands the data graph to the engine as
N-Triples so nothing depends on what prefixes a merged graph happens to
carry. Its `ResultRow` output shape is unchanged, so the merge, diagnostics
and Quick Fix paths are untouched.

Side effect worth noting: `shaclRunner.test.ts` used to be the suite's
flaky test, timing out at 30s under parallel load. It now runs in ~2s.

## 0.9.3

### Fixed: three check queries -- two never fired at all, one raised false positives

Ported from `consolidated_ontology_suite_python`, which fixed all three
against rdflib/pyshacl. **Each was independently confirmed to reproduce
under this project's own engine (Oxigraph) before porting** -- different
engine, so the upstream report alone wasn't evidence -- and each is pinned
with a regression test verified to fail against the old query and pass
against the new one.

- **`DAT-001`** (literal lexical form contradicts its declared datatype)
  **never fired at all.** Against a fixture with `"not-a-date"^^xsd:date`,
  `"twelve"^^xsd:integer` and `"maybe"^^xsd:boolean`, it returned zero
  findings. Cause: a `UNION` whose branches contain only `FILTER`s and no
  triple pattern of their own silently matches nothing. This is the *same*
  failure mode this project already hit and documented while writing
  `CNF-003`/`CNF-004` -- it was latent in `DAT-001` the whole time. Fixed by
  collapsing the three branches into one `FILTER` with explicit `&&`/`||`.
- **`EFF-002`** (excessive blank-node ratio) **never fired at all**, for the
  same reason -- its `{ BIND(?s AS ?node) } UNION { BIND(?o AS ?node) ... }`
  has no triple pattern in either branch. Confirmed against a graph that is
  50% blank nodes (threshold is 20%): zero findings before, correct finding
  after. Fixed by giving each branch a real triple pattern.
- **`STY-004`** (`skos:prefLabel` disagrees with the URI local name) raised
  **false positives on any hyphenated URI**. It stripped only underscores
  from the URI side (`REPLACE(..., "_", "")`) while stripping *all*
  non-alphanumerics from the label side, so `ex:has-name` +
  `skos:prefLabel "has name"` compared `"has-name"` against `"hasname"` and
  reported a mismatch that isn't one. Both sides now strip
  `[^A-Za-z0-9]`.

The two SHACL shapes carrying the same `DAT-001`/`EFF-002` logic
(`shapes/data.ttl`, `shapes/efficiency.ttl`) were ported in step, keeping
`resources/checks-registry/` byte-identical to upstream. Note this does not
make those two checks reachable via the SHACL path here: both files still
crash `shacl-engine`'s SPARQL plugin with `Tried to bind variable ?this in a
GROUP BY operator`, a pre-existing limitation already documented in
`shaclRunner.ts` and unchanged by this port (verified explicitly: 2 crashing
shapes files before, 2 after). The SPARQL path now covers both checks
correctly, which is what actually reaches the Problems panel.

Upstream also documents a blank-node focus-node cross-join bug in its *own*
native Rust SHACL engine (N focus nodes yielding N² findings). That engine
isn't used here and the bug does not apply to `shacl-engine`.

## 0.9.2

### Fixed: SHACL findings all reported as `Violation`, ignoring the severity the shape declares

Found by diffing this project against `consolidated_ontology_suite_python`
(the further-developed successor of the `consolidated_ontology_suite` this
extension's checks registry was copied from), whose own 0.3.3 external
review flagged the identical problem in pyshacl. **The same bug was present
here**, independently confirmed against real fixtures rather than assumed
from the upstream report:

`shacl-engine` silently drops `sh:severity` when it's declared *inside* a
shape's `sh:sparql [ a sh:SPARQLConstraint ; ... ]` block -- which is where
17 of the 19 severity declarations in `resources/checks-registry/shapes/`
sit. Against `examples/ontology/domain.ttl`, all 11 SHACL findings came back
`Violation`, even though `STR-003` declares `sh:Warning` and `STY-003`
declares `sh:Info`. The *same* checks' SPARQL-CONSTRUCT counterparts
(`sparqlRunner.ts`, same registry) correctly reported 9 Info / 3 Warning /
2 Violation -- so the two engines contradicted each other on identical
findings, and **8 rows survived the merge into the Problems panel as red
errors that the registry says are Info/Warning**.

Fixed in `checks/shaclRunner.ts` by reading each shape's declared
`sh:severity` out of the shapes graph (`extractDeclaredSeverities`) and
applying it to that shape's results. A severity declared directly on the
shape -- the spec-proper location, which the engine already honors -- still
wins, so this can only correct a dropped value, never override one the
engine got right. Deliberately *not* fixed by rewriting the shapes, so
`resources/checks-registry/` stays byte-identical to the copied-in upstream
registry (verified during the same comparison: all 6 shapes files, all 39
shared SPARQL checks, and every repair template match upstream exactly).

Upstream resolved this by switching to a native SHACL engine; that isn't an
option here, since `shacl-engine` remains the only pure-JS engine
implementing SHACL-SPARQL at all. Pinned with a regression test asserting
the actual per-check severities rather than just "some severity".

### Fixed: raw NUL bytes in `checks/merge.ts` made it invisible to `grep`/ripgrep

Incidental find while running the comparison above (not an upstream issue --
`merge.py` uses a native tuple key and needs no separator). `mergeResultRows`
correctly uses `U+0000` to join its dedup key's fields, since a JS `Map`
needs a string key and NUL is the one separator that can't occur inside an
IRI or literal value. But it was written as *raw NUL bytes* in the source,
which made the whole file register as binary (silently skipped by ripgrep,
so it never appeared in content searches) and render as plain spaces in most
editors -- one "tidy up those odd spaces" edit away from silently
reintroducing key collisions. Now written as `\u0000` escapes: byte-identical
at runtime, file is text again, with a comment explaining why the separator
is what it is.

## 0.9.0

### Generate Documentation, wired to the Python CLI's `docgen`

New command, **Ontology Suite: Generate Documentation (Python CLI)** --
closes out the "docgen/version-diff command wiring" item that had sat on
the Roadmap since the original plan (version-diff is still unwired).
Shells out to `ontology-suite docgen --ontology ... --out-dir ...`
(confirmed against the actual CLI source in `consolidated_ontology_suite`,
not assumed: exact flag names `--instances`/`--ref`/`--prefix`/`--template`,
and the hard-coded output filename `ontology-documentation.html` traced
through `pipeline.py::run_docgen_stage`), producing a real HTML reference
page (classes, properties, per-class diagrams).

No prompts for the common case -- `--ref` (which resolves external terms'
labels/comments in the output, e.g. for an imported gist class) is
auto-populated from `resolveImports.ts`'s own local-first import
resolution, the exact same mechanism every other command here already
uses; `--instances` is picked up automatically if a conventionally-named
`instances.ttl` sits alongside the ontology (matching the same
same-directory convention `webviews/queryWorkbench.ts`'s ontology lookup
already uses). Output goes to `<ontology-dir>/out/docgen/`, with an "Open
in Browser" action once it's done.

`ontology/resolveImports.ts` now also returns `resolvedFilePaths` (the
on-disk paths of every import it actually resolved) alongside its existing
`mergedQuads`/`report` -- purely additive, no existing caller's destructured
shape changes -- specifically so this command (and any future one) can
reuse real import resolution instead of re-deriving file paths from
scratch.

## 0.8.0

### Sort Document / Clean Document

New commands: **Sort Document (Alphabetically)**, **Sort Document (By
Type)**, and **Clean Document** (removes unused `@prefix` declarations,
then sorts by type). Motivated by a competitor-research pass (Mentor for
VS Code, github.com/faubulous/mentor-vscode) which offers comparable
commands built on its own published Chevrotain-based CST parser/serializer
packages (`@faubulous/mentor-rdf-parsers`/`-serializers`). Those packages
were evaluated directly (not just read about) and rejected for this
project: real testing found `chevrotain@>=12` (used by every still-relevant
release of `mentor-rdf-parsers`, back through 1.7.2) throws
`TypeError: Object.groupBy is not a function` on import -- an ES2024 API
Node only shipped starting in v21, incompatible with this project's
current v20 toolchain. Pinning back further to the `chevrotain@11`-based
1.0.0-1.7.1 line would mean depending on an old, independently-unverified
release just to dodge a runtime wall.

Built instead as a dependency-free, text-block-based heuristic consistent
with this project's existing style (`language/termIndex.ts`'s statement-
span scan, `language/completionContext.ts`'s position heuristic):
`ontology/documentSort.ts` splits a document into `@prefix`/`@base`
declarations, a floating preamble (any comment separated from the next
statement by a blank line -- e.g. a file header), and one block per
top-level statement (each keeping its own directly-attached leading
comment). Reordering only ever moves whole blocks; no block's own text is
ever reparsed or reformatted, so nothing is reformatted and no comment is
lost. Confirmed lossless at the RDF level and idempotent by a real-fixture
test against `examples/tutorial/clinic.ttl` (parses to the identical quad
set before/after, and organizing an already-organized document produces
byte-identical output).

**Real bug found and fixed while building this** (not hypothetical): the
statement-span scanner this reuses (`language/termIndex.ts`'s
`findStatementRange`, added for the Outline click-to-reveal feature)
didn't account for a literal `.` appearing *inside* an IRIREF -- e.g.
`<http://example.org/clinic>` contains a `.` in "example.org" that was
being mistaken for the statement's terminator, silently truncating the
ontology header mid-declaration. It had gone unnoticed because a
slightly-short text *selection* still looks mostly right; splitting a
document into blocks made the resulting duplicate/orphaned block
impossible to miss. Fixed by extracting the statement-range logic into a
new pure module (`language/statementRange.ts`, no `vscode` import, so it's
directly unit-testable and reusable by `documentSort.ts`) and having it
strip IRIREF contents the same way it already stripped quoted-string
contents before scanning for the terminator. `termIndex.ts` now wraps this
shared logic rather than duplicating it.

## 0.7.0

### New check: closed-world vocabulary check (`VOC-001`)

SHACL's open-world semantics never flag "used `ex:Dgo`, meant `ex:Dog`" --
nothing *contradicts* an undeclared class/property existing, it's simply
never asserted to. `VOC-001` (`src/checks/vocabularyChecks.ts`) closes that
gap: it walks every triple's predicate (always a property reference) and,
for a fixed set of term-referencing predicates (`rdf:type`,
`rdfs:subClassOf`/`subPropertyOf`/`domain`/`range`,
`owl:equivalentClass`/`disjointWith`/`inverseOf`/`onProperty`/`onClass`/
`someValuesFrom`/`allValuesFrom`, `sh:targetClass`/`class`/`path`), its
object too, flagging any IRI that isn't declared as a class/property/
individual/annotation-property anywhere in the document or its resolved
imports.

Deliberately scoped to namespaces the graph has *some* closed-world
knowledge of -- at least one declared term already exists there --
otherwise every ordinary reference to an unimported external vocabulary
(`dcterms:`, `foaf:`) would misfire as a false positive. `rdf:`/`rdfs:`/
`owl:`/`sh:`/`skos:`/`xsd:` are excluded the same way, automatically: no
ontology declares e.g. `owl:Class a owl:Class` itself, so those namespaces
never accumulate any declared terms to become "known" in the first place --
no hardcoded exemption list needed. Verified against every real fixture in
`examples/` (clinic+core, the gist v11/v14 migration set, the Manchester
restrictions demo) with zero false positives before wiring it into `Run
Local Checks`; a deliberately-injected typo in each of predicate and object
position was confirmed caught. New `ontologySuite.enableVocabularyChecks`
setting (default on), following the same on/off pattern as the SPARQL/SHACL
toggles.

### Ontology Outline: click a term to see it, everywhere

Left-clicking any class/property/individual in the Ontology Outline now
does two things at once, instead of just placing the cursor:

- **Jumps to its full definition**, not just the CURIE token -- the whole
  Turtle statement (every triple about that subject, found via a bracket/
  string-literal-aware statement-span scan since N3 doesn't report source
  positions) is selected and centered in the editor.
- **Refocuses the graph view** on that term's neighborhood. A single
  extension-managed panel is reused across clicks (opened automatically on
  the first one) rather than piling up a new webview tab per term, and it
  never steals focus back from the editor -- browsing the Outline reads
  like Protégé's synchronized class/annotation panes, not like triggering
  a separate command per click. The manual "Visualize Subject Graph"
  command now targets this same shared panel.

### Real fix: SHACL validation was re-bootstrapping a Comunica query engine per constraint

`ontologySuite.enableShaclChecks`'s Validator-caching (added earlier)
claimed to make repeated SHACL runs in one session cheap, but timing real
runs against `examples/tutorial/clinic.ttl` showed three consecutive "warm"
runs all costing ~6.7s each -- the cache wasn't buying anything close to
what its own comment claimed. Root cause, found by reading `shacl-engine`'s
own source: its SPARQL plugin (`lib/sparql.js`) constructs a **brand new**
Comunica `QueryEngine` on every single `sh:sparql` constraint/target
evaluation -- once per focus node, not once per `validate()` call -- even
though Comunica's own docs recommend building one `QueryEngine` and reusing
it across queries. Fixed via `patches/shacl-engine+1.1.2.patch`
(`patch-package`, reapplied automatically on `npm install` via
`postinstall`): a module-scope singleton `QueryEngine` in `sparql.js`, no
change to which sources/bindings each query runs against. Same 18 findings
against the same fixture before and after -- confirmed correctness held,
not just speed: warm runs dropped from ~6.7s to ~1.1s (roughly 6x).

## 0.6.0

### Protégé-style Ontology Outline actions

Right-click (or hover for an inline `+` icon on) any class or property node
in the Ontology Outline -- not just the file root -- for **Add Subclass**,
**Add Sibling Class** (inherits the sibling's own parent(s), not just a
copy of the sibling), or **Add Sub-property** (object/datatype, matching
the clicked property's own kind). **Add Subclass** optionally accepts a
real Manchester class-expression restriction (e.g. `hasChild some Person`),
parsed and rendered by the same `classExpression.ts` engine `.omn` files
already use, retrying in place on a parse error rather than discarding what
was typed. The Outline is also now a real drag-and-drop target: dragging a
class/property onto another of the same kind adds it as an *additional*
parent, deliberately additive-only -- the dragged term keeps whatever
parent(s) it already had, and the confirmation message says so explicitly,
consistent with this project's append-only editing philosophy everywhere
else (scaffolding, Quick Fix, script output).

### Scripting: build an ontology as TypeScript code

New **"Ontology Suite: Run Ontology Script"** command, and a small DSL
(`ontology-suite/dsl`: `defclass`/`defobjectproperty`/`defdatatypeproperty`
with `subClassOf`/`equivalentClass`/`disjointWith`, and restriction-builders
`some`/`only`/`hasValue`/cardinality/`and`/`or`/`not`) importable from a
plain `.ts` file -- full VS Code IntelliSense/type-checking, not a custom
language. Inspired by [Tawny-OWL](https://github.com/phillord/tawny-owl)'s
approach of using a real language's loops/functions for ontology patterns
that don't fit a one-term-at-a-time GUI. Scripts run in a forked child
process (a real process boundary, not the extension host) via an esbuild
in-memory transpile; output is applied append-only by default, with an
explicit-confirmation whole-file-replace option, matching every other
scaffold/repair flow in this project. No new testing story was built --
**Run Local Checks** and `.cq.rq` competency questions already validate
any graph, script-generated or hand-authored. See TUTORIAL.md Part 11 for
a full worked example (a loop-generated breed-class family, `disjointWith`,
and a `some()` restriction, verified against Local Checks and the
reasoner).

### Graph View: visualize the reasoner's inferred closure

New **"Show inferred (reasoner closure)"** toolbar checkbox. When enabled,
runs the same EYE reasoner as *Run Local Checks* against the current
neighborhood and overlays whatever additional triples it derives (e.g. a
subclass-chain-entailed `rdf:type`) as dashed purple edges alongside the
asserted graph's normal solid edges -- the same "asserted vs. inferred"
distinction `REA-DISJOINT`/`REA-SAMEDIFF` findings already report as text,
now visible directly on the graph. Computed once per panel and cached, so
toggling other decluttering controls afterward doesn't re-run the reasoner.

**Bug, found and fixed before it reached users**: the first end-to-end test
of this feature showed five inferred edges where only one was expected --
four of them turned out to be the reasoning engine's own internal
bookkeeping triples (the blank-node scaffolding `runReasoningChecks` uses
internally to explain a `REA-DISJOINT` finding), not genuine domain-level
inferences. Fixed by exporting the reasoner's internal namespace constant
and filtering any quad that touches it out of the "inferred" set before
diffing against the asserted graph.

## 0.5.0

### Graph View: more decluttering controls, PNG export

Four new controls in the graph webview's toolbar, on top of 0.4.0's
pan/zoom and Download SVG:

- **Hide `rdfs:isDefinedBy` edges** -- a dedicated checkbox, separate from
  "Hide annotation edges": `isDefinedBy` is "which ontology defines this
  term" bookkeeping that tends to point at a handful of hub nodes (the
  ontologies themselves), cluttering the layout more than
  label/comment/definition edges do.
- **Layout direction dropdown** (`LR`/`RL`/`TB`/`BT`) -- previously
  hardcoded to `LR`.
- **Hide imported terms' downstream** -- stops traversal at the boundary
  of the main document's own subjects. An imported class/property
  referenced by the document still appears as a leaf node (so you can see
  *that* it's used), but none of *its own* further connections from the
  imported ontology are pulled in -- decluttering a large imported
  upper/foundational ontology's internal structure out of the picture
  without losing the fact that the main document references it. Still
  expands normally if you explicitly pick an imported term as one of the
  selected root subjects.
- **Download PNG**, alongside the existing Download SVG. Graphviz's own
  WASM build (`@viz-js/viz`) has no PNG output at all -- confirmed
  directly: `renderString`'s `format` option only accepts vector/text
  formats (svg, dot, json, ps, eps, ...), no rasterization plugin is
  compiled in. PNG rasterization runs via `@resvg/resvg-wasm` (the WASM
  sibling of the native `@resvg/resvg-js` this project tried once before
  for the README's graph image and didn't keep as a dependency -- WASM
  avoids the same cross-platform native-binary distribution problem here
  too). Saving a PNG also opens it in a new editor tab via VS Code's
  built-in image preview, so download and view are the same action rather
  than two separate UIs.

**Bug, found and fixed before it reached users**: the first PNG export
attempt produced valid PNGs with correct shapes/colors/borders but
completely blank text -- every node box empty. Root-caused via a real
pixel-content check (not just PNG-signature validity, which is all the
original test asserted): `resvg-wasm`'s `font.loadSystemFonts: true`
default silently finds zero fonts in this Node/WASM context (WASM has no
OS font-enumeration API the way native resvg-js's `fontdb` does), and
resvg renders missing glyphs as nothing, with no error. Fixed by bundling
an explicit font (`resources/fonts/roboto-latin-400-normal.woff2`, Roboto,
SIL OFL 1.1 -- license text alongside it) and supplying it via
`font.fontBuffers`; confirmed resvg's font parser accepts WOFF2 directly,
no raw TTF/OTF needed. The regression test added alongside the fix
inspects actual rendered pixel darkness in the text region, specifically
because a PNG-signature-only check is exactly what let this ship in the
first place.

## 0.4.0

### New checks: `CNF-003`/`CNF-004`, real implementations for the first time

The registry has always listed `CNF-003` ("rdfs:domain violation") and
`CNF-004` ("rdfs:range violation"), but neither had a local implementation
before now -- like `CNF-001`/`CNF-002`, they were Python-CLI-only. Both are
now real SPARQL CONSTRUCT checks (`resources/checks-registry/sparql/
conformance/`), and both recognize gist's `domainIncludes`/`rangeIncludes`
annotation properties as equally valid declared domain/range, matched by
local name (the same technique `STR-003.rq` already established), not just
`rdfs:domain`/`rdfs:range` -- otherwise neither check would ever fire on
gist-based data at all, since gist deliberately favors the soft annotation
properties for most shared properties.

- Domain/range matching walks `rdfs:subClassOf*` so a subject/value typed
  as a *subclass* of the declared domain/range correctly doesn't count as
  a violation, not just an exact type match.
- A subject/resource-object with no asserted type at all is never flagged
  here -- that's `STR-009`/`STR-006`'s job ("untyped subject/object of a
  triple"), so the two check families don't double-report the same gap.
- `CNF-004` covers both range shapes a declared range can take: literal
  values by exact datatype IRI, resource values by asserted type (or
  ancestor).
- Found and routed around a real Oxigraph quirk while building this: a
  `UNION` branch that is *only* a `FILTER` (no triple pattern of its own)
  produces silently wrong (empty) results when combined with
  `FILTER NOT EXISTS`, or even at the top level of a `WHERE` clause paired
  with a sibling branch that has no matching data -- confirmed via an
  isolated repro, not assumed. `CNF-004.rq` is written to avoid the shape
  entirely (one `FILTER` combining cases with `&&`/`||`/`EXISTS` instead of
  a `UNION` of two filter-only groups), and the query's own comments
  document why.

### Autocomplete/scaffolding: always the current (w3id.org) gist namespace

- `rdf/vocab.ts`'s `WELL_KNOWN_PREFIXES` now includes `gist` (bound to the
  w3id.org 14.1.0 namespace), so `gist:` term completion, project-rules
  CURIE resolution, and prefix-name completion all work even before a
  document declares `@prefix gist:` itself -- previously gist was only
  ever offered if the current file had already declared *some* namespace
  for it, correct or not.
- The New Ontology wizard's `owl:imports` picker (gist, schema.org, SKOS,
  Dublin Core Terms, PROV-O) now also inserts the matching `@prefix`
  binding for each pick, deduplicated against the base prefixes already in
  every new file (SKOS is both) -- previously picking any of the five only
  added `owl:imports`, leaving the file unable to actually use `gist:`/
  `schema:`/etc. as a CURIE without the user adding the declaration by
  hand first.
- The gist namespace constant is now defined once (`rdf/vocab.ts`'s
  `GIST`) and referenced everywhere it was previously a separate hardcoded
  string literal (`projectStandardsCore.ts`'s default standards,
  `extension.ts`'s "add gist: prefix" quick-fix), so it can't drift out of
  sync with itself again.
- Default example base IRIs (New Ontology wizard, Infer-from-CSV draft,
  default project standards) changed from `http://example.org/x#` to
  `https://example.org/x/` -- `https://` and slash-terminated, matching
  `QUA-008`'s own check ("Ontology or version IRI does not use the
  https:// scheme") instead of failing it by default out of the box.

### Graph View: pan/zoom, download, and turtle-editor-viewer-matched styling

- Scroll/pinch to zoom, drag to pan -- a small hand-rolled CSS-transform
  viewport, not a bundled pan/zoom library (the webview's CSP only allows
  this page's own nonce'd inline script, no CDN/bundled dependency to
  load).
- **Download SVG** button, round-tripped through the extension host
  (`vscode.window.showSaveDialog` + `vscode.workspace.fs.writeFile`) since
  a webview can't write arbitrary files to disk directly.
- Node shapes/colors now match `turtle-editor-viewer`'s own
  `graph-generator.ts` (which `graph/dotGenerator.ts` was originally
  ported from): rounded boxes throughout, literal nodes in blue, blank
  nodes in orange -- previously literals used a distinct filled "note"
  shape and blank nodes had no color treatment at all, a visual style that
  had drifted from the source project during the original port.

### Settings: toggle SPARQL/SHACL checks independently

`ontologySuite.enableSparqlChecks` / `ontologySuite.enableShaclChecks`
(both default `true`). Measured directly against this project's own test
fixtures: the SPARQL CONSTRUCT check suite runs in ~0.2s via Oxigraph, the
SHACL-SPARQL shapes suite takes ~10s via `shacl-engine`'s Comunica-based
SPARQL layer -- roughly 50x slower for a same-sized check suite, because
Comunica is a much heavier, general-purpose federated query engine
compared to Oxigraph's purpose-built native/WASM store, and `shacl-engine`
instantiates it fresh per shapes file. Turning off SHACL checks gives a
noticeably tighter edit/check loop on a large ontology, at the cost of
missing SHACL-only findings.

### Documentation

README's Settings section rewritten as **Configuration**, distinguishing
VS Code settings (behavioral toggles, User vs Workspace scope) from the
`.ontology-suite/*.json` project config files (committed alongside the
ontology, not a VS Code setting at all) -- with explicit guidance on which
belongs where when personalizing the extension to yourself vs. to your
project/team.

## 0.3.0

### Quick Fix: SPARQL-based repair, in the same spirit as Schematron Quick Fix

Findings from the local checks engine can now offer a real, one-click
lightbulb fix, not just a diagnosis.

- **`checks/repairEngine.ts`**: each fixable check has a real SPARQL 1.1
  Update template (`resources/checks-registry/repairs/*.ru`). The
  finding's own `ResultRow` (`focusNode`/`path`/`value` -- the same
  normalized shape every engine already produces) is bound into the
  template via an injected `VALUES` clause, alongside a project's
  resolved standards and a `?derivedLabel` humanized from the focus
  node's local name, then executed as a real SPARQL Update against an
  isolated in-memory Oxigraph store built from *only the open document's
  own quads* -- a fix never reaches across file boundaries into an
  imported ontology, and safely no-ops (no edit at all) if the triple it
  targets isn't actually present locally.
- **15 checks covered**: `STR-001/002/005/007/008` (declare an
  undeclared class/property), `QUA-001/002/004/005/007` (missing
  label/prefLabel/versionInfo/versionIRI/ontology declaration),
  `LOG-003`/`MDL-002` (policy-driven: which of a redundant pair of axioms
  to keep, and whether `equivalentClass` becomes `subClassOf` or
  `skos:closeMatch`), `MDL-001` (remove a named inverse property),
  `MDL-003` (retype to the project's category class), `STY-003` (tag an
  untagged label with the project's default language). `DAT-003` and
  `CNF-001`/`CNF-002` were scoped out: the first is a genuine judgment
  call (RDF is set-based, so "duplicate" literals differing only in type
  aren't safely mergeable by a machine), the other two don't exist as
  SPARQL/SHACL files in this engine at all (Python-native only upstream).
- **`checks/projectStandards.ts`**: a workspace-local
  `.ontology-suite/standards.json` (path configurable via
  `ontologySuite.projectStandardsPath`) supplies the project-specific
  values that complete a repair -- default language tag, category class,
  `equivalentClass`/redundant-axiom policy, default ontology base
  IRI/version. This is the flagship scenario the feature was built for:
  the *same* `MDL-003` finding retypes a class to `gist:Category` on one
  project and to a project-local `ex:Classification` on another, purely
  from configuration.
- **`checks/classRules.ts`** + **`checks/classRulesLoader.ts`**: a second,
  simpler project-configuration surface -- `.ontology-suite/class-rules.json`
  declares "minimum required content" rules (e.g. every `owl:Class` needs
  `rdfs:label`; every `owl:ObjectProperty` needs `rdfs:domain`+`rdfs:range`)
  as plain JSON rather than hand-written SHACL, so VS Code's built-in JSON
  language support gives autocomplete/validation for free (schema at
  `resources/checks-registry/class-rules.schema.json`, wired through
  `contributes.jsonValidation`). Findings (`PRJ-REQUIRED`) flow through the
  same diagnostics/repair pipeline as every other check -- a missing
  `rdfs:label`/`skos:prefLabel` is auto-fixable the same way `QUA-001`/
  `QUA-004` are; structural predicates like `rdfs:domain`/`rdfs:range` have
  no safe auto-generated value and are correctly left as a flagged finding
  with no Quick Fix offered.
- **Every repair is preview-then-apply, with no auto-apply path anywhere**:
  selecting a Quick Fix opens a modal listing the exact triples (`+`/`-`,
  CURIE-shrunk) it would add/remove, names the specific check, and warns
  explicitly when a fix reformats the whole file (the `replace`-kind
  fixes -- anything that deletes an existing triple -- can't in general be
  spliced into arbitrary hand-authored Turtle without a real
  parser-preserving editor, so those reserialize the whole document
  instead of appending). Nothing is written until "Apply Fix" is clicked;
  dismissing the modal in any way makes no change. `insert`-kind fixes
  (the majority) append a new Turtle block instead, preserving the rest of
  the file's formatting/comments exactly, the same approach `ontology/
  scaffold.ts`'s Add Class/Add Property commands already use.
- **New settings**: `ontologySuite.projectStandardsPath` (default
  `.ontology-suite/standards.json`), `ontologySuite.projectRulesPath`
  (default `.ontology-suite/class-rules.json`).
- **`examples/tutorial/`**: `.ontology-suite/standards.json` and
  `.ontology-suite/class-rules.json` fixtures, plus a small addition to
  `core.ttl`/`clinic.ttl` (`ex:Classification`, `ex:Vaccination`) so the
  tutorial's existing `MDL-001`/`002`/`003` smells have real, working
  Quick Fixes to demonstrate, and the new `PRJ-REQUIRED` check has a
  genuine missing-label finding to fix.
- 23 new unit tests (`repairEngine.test.ts`, `classRules.test.ts`,
  `projectStandardsCore.test.ts`) covering every template, both policy
  branches of `LOG-003`/`MDL-002`, the label-only auto-fix boundary on
  `PRJ-REQUIRED`, and the cross-file safe-no-op case.
- Marketplace packaging metadata added: `license` (MIT, matching the
  existing `LICENSE` file), `icon`, `repository`.

## 0.2.0

### Test suite and tutorial

- **`TUTORIAL.md`**: a full step-by-step walkthrough of every feature,
  built around two real fixture sets: `examples/tutorial/` (a coherent
  "veterinary clinic" ontology -- `core.ttl` imported by `clinic.ttl`,
  instance data, a CSV-to-RDF triplification example with a deliberately
  undeclared property, and two competency questions, one red and one
  green on purpose) and `examples/gist/` (two real, unmodified `gist`
  releases -- v11.0.0 and v14.1.0, copied from
  `consolidated_ontology_suite` -- used for a genuine "ontology written
  against an older upstream version, checked against a newer one"
  scenario: gist moved its entire namespace between these versions while
  keeping local names identical, so a workspace upgraded to gist14.1.0
  without updating the `gist:` prefix binding gets real unresolved-import
  and dangling-superclass findings, and the fix is exactly two lines).
- **`npm test`** (Vitest, new dev dependency): 98 tests across 22 files,
  covering every pure-logic module against the fixtures above. Nothing in
  `TUTORIAL.md` is aspirational -- everything it describes is also
  asserted by a test.
- **`npm run test:integration`** (`@vscode/test-cli` + `@vscode/test-electron`,
  new dev dependencies): launches a real, headless VS Code Extension
  Development Host -- activation, command registration, language
  assignment, and a full Run Local Checks run against `clinic.ttl`
  asserting real diagnostics land in the Problems panel. Confirmed
  working in this environment (4/4 passing, ~35s including first-run VS
  Code binary download).
- Building this surfaced and fixed two real bugs:
  - **`shacl-engine` crashing on real ontology data**: the `Tried to bind
    variable ?this in a GROUP BY operator` crash (see the "Fixed while
    investigating" entry below) turned out to still occur for some
    registry shapes (`data.ttl`, `efficiency.ttl`) against a real,
    richer ontology, even with Comunica pinned to 5.2.3 -- confirmed
    data/query-shape-dependent, not resolved by the version pin alone.
    `checks/shaclRunner.ts` now validates **one shapes file at a time**
    instead of merging all six into one Validator, so a crash in one file
    only costs that file's findings instead of silently zeroing out the
    other five's real results (22 real SHACL findings recovered against
    `clinic.ttl` that were previously lost entirely).
  - **`triplify/discovery.ts`'s `findPair` never searched sibling
    directories**: every example fixture in this repo (including the ones
    that shipped in 0.1.0) puts CSVs and queries in sibling `csv/`/
    `queries/` folders, but `findPair` (which the Query Workbench's live
    preview depends on) only ever searched the *same* directory as the
    given file -- meaning the live preview never actually found its
    paired CSV for that layout. Now falls back to sibling directories of
    the parent when the same-directory search comes up empty.
  - Smaller: `rdf/ontologyModel.ts` treated `skos:example` (and a few
    other purely-documentary predicates) as "real structure" for the
    MDL-003 gist:Category heuristic, caught by a test expecting a
    deliberately structure-less class to be flagged and it wasn't.

### Multi-serialization support

Read, write, and convert between Turtle,
TriG, N-Triples, N-Quads, RDF/XML, and OWL Manchester Syntax.

- **Turtle / TriG / N-Triples / N-Quads** — handled directly by N3.js (one
  Turtle-family grammar covers all four; no new dependency).
- **RDF/XML** — read via `rdfxml-streaming-parser`; written by a
  hand-rolled serializer (`rdf/formats/rdfxml.ts` — no
  `@rdfjs/serializer-rdfxml` or equivalent exists on npm).
- **OWL Manchester Syntax** — no npm package exists for this at all.
  Built from scratch (`rdf/formats/manchester.ts` +
  `rdf/formats/classExpression.ts`): a real hand-rolled tokenizer and
  recursive-descent parser for the Manchester class-expression grammar
  (`and`/`or`/`not`/`some`/`only`/`value`/`Self`/`min`/`max`/`exactly`,
  parenthesization, `{individual, sets}`), translating to and from the
  standard OWL2-in-RDF blank-node encoding
  (`owl:intersectionOf`/`unionOf`/`complementOf`/`oneOf`,
  `owl:Restriction` + `owl:onProperty` + `someValuesFrom`/`allValuesFrom`/
  `hasValue`/`hasSelf`/cardinality restrictions). Verified round-tripping a
  real ontology with `someValuesFrom`, `intersectionOf`, and
  `qualifiedCardinality` axioms with zero triple loss. Frame-level
  declarations/annotations/domain/range/subClassOf/equivalentClass are
  supported; this is still an intentionally-scoped subset of full OWL2
  Manchester Syntax (property characteristics, property chains, and
  data-range expressions aren't covered) -- `FORMATS.manchester.
  losslessGraph` is `false` for exactly this reason.
- **Format auto-detection** (`rdf/serialization.ts`): by file extension,
  with content-sniffing for the ambiguous `.owl` case (Protege defaults it
  to RDF/XML; plenty of hand-authored `.owl` files are actually Turtle).
  The TriG content-sniff initially only matched a graph name written as a
  bare `prefix:` immediately before `{` -- missed the standard
  `prefix:localName {` form every real TriG file actually uses (caught by
  hand-authoring a genuine named-graph example instead of only round-
  tripping `domain.ttl`, which has no named graphs and produced "TriG"
  output indistinguishable from plain Turtle -- not a useful test case).
- **New command**: *Ontology Suite: Convert / Save As Serialization...* —
  pick a target format, converts the active document and opens the result.
  Warns before converting into a lossy format (Manchester Syntax).
- **`resolveImports` is now format-aware**: an `owl:imports` target can be
  in any supported serialization, not just Turtle.
- **Broadened commands**: Run Local Checks, Show Metrics & DL Expressivity,
  Run Deep Validation, and Visualize Subject Graph now work against any of
  the six formats, not just Turtle (the status bar's expressivity/profile
  badge updates for any of them too). Add Class/Category and Add Property
  remain Turtle-only (they edit by textual append, which is
  Turtle-specific); live per-edit diagnostics remain scoped to Turtle/TriG
  (both parse synchronously/fast via N3 -- N-Triples/N-Quads have no
  `@prefix`/`owl:imports` to check, and RDF/XML/Manchester are rarely
  hand-edited, so they go through the async universal reader on-demand
  instead, via the commands above).
- **Position-aware completion for Turtle/SPARQL** (`language/
  completionContext.ts`): autocomplete after `prefix:` now filters by
  cursor position instead of showing every class/property/individual in
  the namespace regardless of context -- predicate slot suggests
  properties only; object of `a`/`rdfs:subClassOf`/`rdfs:domain`/
  `rdfs:range`/`owl:equivalentClass` suggests classes only; object of
  `rdfs:subPropertyOf`/`owl:inverseOf` suggests properties only. A
  lightweight statement-position heuristic (token-counting between `.`/
  `;`/`,`, not a real parser -- doesn't specially handle nested `[ ... ]`
  blank-node property lists), fails open to unfiltered wherever it can't
  confidently classify the position.
- **Manchester Syntax completion** (`language/manchesterSection.ts` +
  `manchesterCompletion.ts`): `.omn` files previously had no completion at
  all. Now: prefix completion, section-aware term completion (`Domain:`/
  `Range:` → classes; `SubPropertyOf:` → properties; `SubClassOf:`/
  `EquivalentTo:`/`Types:` → classes *and* properties, since a class
  expression can start with either an atomic class or a property
  immediately followed by a restriction keyword), and class-expression
  keyword completion (`and`/`or`/`not`/`some`/`only`/`value`/`Self`/`min`/
  `max`/`exactly`).

### Fixed while investigating (carried over from 0.1.0's known gap)

`shacl-engine`'s SPARQL plugin crashed (`Tried to bind variable ?this in a
GROUP BY operator`) on every SHACL-SPARQL shape in the registry --
root-caused to a regression between `@comunica/query-sparql-rdfjs-lite`
5.2.3 (what `shacl-engine` actually declares support for) and 5.3.0 (what
npm's semver range resolution had picked up). Pinned via `package.json`'s
`overrides`; the local checks engine's SHACL layer now works correctly
rather than silently returning zero findings.

## 0.1.0

Initial build: ontology creation/scaffolding, TARQL-style CSV-to-RDF
triplification with a live preview, an in-process SPARQL/SHACL/OWL2-RL
checks engine with gist-informed modelling guidance, DL-expressivity/OWL2-
profile metrics, a hierarchical Ontology Outline, workspace-wide rename/
find-references, competency questions as VS Code tests, and an optional
Python CLI fallback for full OWL2 DL reasoning/docgen/version-diff/the real
`oxi-gen` triplifier. See `README.md` for the full feature list.
