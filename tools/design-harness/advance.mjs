import { check } from './harness.mjs';
import { createDesignMD } from './documents.mjs';
import { captureRefs, createWireframes, lintWeb } from './browser-commands.mjs';
import { lintFigma } from './figma.mjs';
import { createHandoff } from './handoff.mjs';
import { safeStat, within } from './io.mjs';

// Generate only owned artifacts. Never write a review, approval, design source or remote node.
const generators = {
  research: [captureRefs, '02-research/captures.json', ['02-research/refs.json']],
  wireframes: [createWireframes, '04-wireframes/wireframes-report.json', ['04-wireframes/wireframes.json']],
  'design-system': [createDesignMD, '05-design-system/design-md.json',
    ['05-design-system/components.json', '05-design-system/copy.json', '05-design-system/tokens.json']],
  figma: [lintFigma, '07-validation/figma-lint.json', ['06-figma/nodes.json', '06-figma/node-map.json']],
  validation: [lintWeb, '07-validation/web-lint.json', ['06-figma/web']],
  handoff: [createHandoff, '08-handoff/manifest.json', ['08-handoff/assets', '08-handoff/implementation-notes.md', '08-handoff/open-items.md']],
};

export async function advance(base, options = {}) {
  const generated = [];
  let { progress } = check(base);
  while (progress.action === 'continue') {
    const { stage, issues } = progress;
    if (!generators[stage] || generated.includes(stage)) break;
    if (stage === 'figma' && (progress.batchError || progress.figma?.phase !== 'inspect')) break;
    const [generate, report, sources] = generators[stage];
    if (!sources.every(path => safeStat(within(base, path)))) break;
    const existing = safeStat(within(base, report));
    if (existing && (!options.force || !issues.some(i => i.startsWith(stage + ':') &&
        !/human review|Review score|prototype|lint failed/i.test(i)))) break;
    await generate(base, options);
    generated.push(stage);
    progress = check(base).progress;
  }
  return { ...progress, generated };
}
