import { describe, expect, it } from 'vitest';
import { docgenArgs } from './docgenArgs';

describe('docgenArgs', () => {
  it('passes the ontology, the output folder, instances and refs', () => {
    expect(docgenArgs('o.ttl', 'out', { instancesPath: 'i.ttl', refPaths: ['a.ttl', 'b.ttl'] })).toEqual([
      'docgen', '--ontology', 'o.ttl', '--out-dir', 'out', '--instances', 'i.ttl', '--ref', 'a.ttl', '--ref', 'b.ttl',
    ]);
  });

  it('asks for Graphviz diagrams only when the setting says graphviz', () => {
    expect(docgenArgs('o.ttl', 'out', { diagrams: 'graphviz' })).toEqual([
      'docgen', '--ontology', 'o.ttl', '--out-dir', 'out', '--diagrams', 'graphviz',
    ]);
    // Mermaid, the default, passes no flag, so a suite from before --diagrams still runs.
    expect(docgenArgs('o.ttl', 'out', { diagrams: 'mermaid' })).not.toContain('--diagrams');
    expect(docgenArgs('o.ttl', 'out')).not.toContain('--diagrams');
  });
});
