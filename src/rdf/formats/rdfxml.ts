import type { Quad, Literal } from '../rdfjs';
import { parseKeepingGoing } from '../holosStore';
import type { ParseResult } from './types';

const RDF_NS = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';

/**
 * Reads RDF/XML with the engine's parser (`semops-wasm-node`, through
 * `rdf/holosStore.parseKeepingGoing`), which stops at the first mistake, keeps the quads before
 * it, and places the mistake on its tag.
 *
 * Until 0.19.1 this used `rdfxml-streaming-parser`, which gave the same quads on every RDF/XML
 * fixture here but reported no prefixes at all (its `prefix` event never fired, so an RDF/XML
 * document reached the graph view and Convert with none) and put every error at line 0. Moved
 * once engine 0.34.1 fixed what kept it off the engine: on 0.34.0 the engine's parser read on
 * past a mistake and could give the next resource's properties to the one before it
 * (pwin/SemopsSystem#91). On a 614 KB document it is also the faster of the two, 46ms against
 * 60ms.
 *
 * Async only to keep the signature `parseRdf` awaits; the parse itself is synchronous.
 */
export async function parseRdfXml(text: string): Promise<ParseResult> {
  return parseKeepingGoing(text, 'rdfxml');
}

/**
 * Hand-written RDF/XML writer -- no `@rdfjs/serializer-rdfxml` (or
 * equivalent) exists on npm; `rdf-serialize` (the closest "universal"
 * serializer found) only wires up JSON-LD/Turtle-family/SHACL-Compact
 * actors, no RDF/XML. Deliberately simple/"flat" output (one
 * `rdf:Description` per subject, no abbreviated `rdf:parseType="Resource"`
 * nesting) -- valid and re-parseable, not the most compact form.
 */
export function serializeRdfXml(quads: Quad[], prefixes: Record<string, string> = {}): string {
  const byNamespace = new Map<string, string>(); // namespace -> prefix
  for (const [prefix, ns] of Object.entries(prefixes)) {
    if (prefix) byNamespace.set(ns, prefix);
  }
  let autoCounter = 0;
  const ensurePrefix = (namespace: string): string => {
    let prefix = byNamespace.get(namespace);
    if (!prefix) {
      prefix = `ns${autoCounter++}`;
      byNamespace.set(namespace, prefix);
    }
    return prefix;
  };
  const qname = (iri: string): string => {
    const splitAt = Math.max(iri.lastIndexOf('#'), iri.lastIndexOf('/'));
    if (splitAt <= 0) return `rdf:_unqualified_${escapeXmlAttr(iri)}`;
    const namespace = iri.slice(0, splitAt + 1);
    const local = iri.slice(splitAt + 1);
    if (!/^[A-Za-z_][\w.-]*$/.test(local)) return `rdf:_unqualified_${escapeXmlAttr(iri)}`;
    return `${ensurePrefix(namespace)}:${local}`;
  };

  const bySubject = new Map<string, Quad[]>();
  for (const q of quads) {
    const key = q.subject.termType === 'BlankNode' ? `_:${q.subject.value}` : q.subject.value;
    if (!bySubject.has(key)) bySubject.set(key, []);
    bySubject.get(key)!.push(q);
  }

  // Predicate QNames must be resolved before the header is written (namespaces are auto-minted on demand).
  const bodyParts: string[] = [];
  for (const [subjectKey, subjectQuads] of bySubject) {
    const isBlank = subjectKey.startsWith('_:');
    const aboutAttr = isBlank ? `rdf:nodeID="${escapeXmlAttr(subjectKey.slice(2))}"` : `rdf:about="${escapeXmlAttr(subjectKey)}"`;
    const propertyElements = subjectQuads
      .map((q) => {
        const pred = qname(q.predicate.value);
        if (q.object.termType === 'NamedNode') {
          return `    <${pred} rdf:resource="${escapeXmlAttr(q.object.value)}"/>`;
        }
        if (q.object.termType === 'BlankNode') {
          return `    <${pred} rdf:nodeID="${escapeXmlAttr(q.object.value)}"/>`;
        }
        const lit = q.object as Literal;
        const langAttr = lit.language ? ` xml:lang="${escapeXmlAttr(lit.language)}"` : '';
        const dtAttr = !lit.language && lit.datatype && lit.datatype.value !== 'http://www.w3.org/2001/XMLSchema#string' ? ` rdf:datatype="${escapeXmlAttr(lit.datatype.value)}"` : '';
        return `    <${pred}${langAttr}${dtAttr}>${escapeXmlText(lit.value)}</${pred}>`;
      })
      .join('\n');
    bodyParts.push(`  <rdf:Description ${aboutAttr}>\n${propertyElements}\n  </rdf:Description>`);
  }

  const namespaceDecls = [...byNamespace.entries()]
    .map(([ns, prefix]) => `xmlns:${prefix}="${escapeXmlAttr(ns)}"`)
    .join('\n  ');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rdf:RDF\n  xmlns:rdf="${RDF_NS}"\n  ${namespaceDecls}>\n${bodyParts.join('\n')}\n</rdf:RDF>\n`;
}

function escapeXmlText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeXmlAttr(s: string): string {
  return escapeXmlText(s).replace(/"/g, '&quot;');
}
