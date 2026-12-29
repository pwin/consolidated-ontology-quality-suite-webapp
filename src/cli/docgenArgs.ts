/**
 * The arguments for `ontology-quality-suite docgen`, kept apart from OntologySuiteClient so they
 * can be tested without a VS Code host.
 */

/** How the page's overview diagrams are drawn: the `ontologySuite.docgenDiagrams` setting. */
export type DocgenDiagrams = 'mermaid' | 'graphviz';

export interface DocgenOptions {
  instancesPath?: string;
  refPaths?: string[];
  /**
   * `graphviz` asks the suite to render the diagrams to SVG when it builds the page, laid out
   * left to right so a large hierarchy stays legible (suite 0.33.0 or later, with Graphviz's
   * `dot`; without `dot` the suite falls back to Mermaid). `mermaid`, the default, passes no
   * flag at all, so an older suite without `--diagrams` still works.
   */
  diagrams?: DocgenDiagrams;
}

export function docgenArgs(ontologyPath: string, outDir: string, options: DocgenOptions = {}): string[] {
  const args = ['docgen', '--ontology', ontologyPath, '--out-dir', outDir];
  if (options.instancesPath) args.push('--instances', options.instancesPath);
  for (const ref of options.refPaths ?? []) args.push('--ref', ref);
  if (options.diagrams === 'graphviz') args.push('--diagrams', 'graphviz');
  return args;
}
