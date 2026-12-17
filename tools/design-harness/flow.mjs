import { json, read, safeStat, within, pngSize, sha256 } from './io.mjs';
import { figmaTarget, scopedScreens, previewLayout } from './figma.mjs';
import { isFigmaNodeId } from './figma-node-id.mjs';
import { design, text } from './contracts.mjs';

function optional(base, path) {
  return safeStat(within(base, path)) ? json(base, path) : undefined;
}

// Partial exports are useful while building. Only inspectFigma can certify full coverage.
export function planBatch(base) {
  const screens = scopedScreens(base);
  const { components, inputs } = design(base);
  const target = figmaTarget(base);
  const data = optional(base, '06-figma/nodes.json');
  if (data && (data.fileKey !== target.fileKey || data.pageId !== target.pageId))
    throw new Error('Wrong Figma batch target');
  const roots = new Map((data?.nodes ?? []).map(n => [n.id, n]));
  const entries = optional(base, '06-figma/node-map.json')?.nodes ?? [];
  const reviews = optional(base, '06-figma/representatives.json')?.reviews ?? [];
  if (!Array.isArray(reviews)) throw new Error('Invalid representative reviews');
  const mapped = new Map(), used = new Set();
  for (const entry of entries) {
    const key = entry.screen + '/' + entry.state;
    if (mapped.has(key) || used.has(entry.nodeId)) throw new Error('Duplicate batch mapping');
    used.add(entry.nodeId);
    if (isFigmaNodeId(entry.nodeId) && roots.has(entry.nodeId)) mapped.set(key, entry);
  }
  const { summary: layout, pendingRoots } = previewLayout(base, screens, entries, roots);
  const representatives = new Map(), items = [];
  for (const { id: screen, state, width, height } of screens) {
    const entry = mapped.get(screen + '/' + state);
    const item = { screen, state, width, height, nodeId: entry?.nodeId };
    const capture = entry?.capture;
    if (typeof capture === 'string' && /^06-figma\/captures\/(?!.*\.\.)[^\\]+\.png$/i.test(capture)
        && safeStat(within(base, capture))?.isFile()) {
      const bytes = read(base, capture);
      let size;
      try { size = pngSize(bytes); } catch { /* schedule a fresh capture */ }
      if (size?.width === width && size.height === height) {
        item.capture = capture;
        if (!pendingRoots.has(item.nodeId)) item.fingerprint = sha256(JSON.stringify([inputs, target.fileKey, target.pageId, screen, state,
          roots.get(entry.nodeId), sha256(bytes)]));
      }
    }
    items.push(item);
    if (!representatives.has(screen) || state === 'default') representatives.set(screen, item);
  }
  const pending = [...representatives.values()].filter(item => !item.fingerprint || !reviews.some(r =>
    r?.screen === item.screen && r.state === item.state && r.nodeId === item.nodeId &&
    r.capture === item.capture && r.fingerprint === item.fingerprint && text(r.notes)));
  const remaining = items.filter(item => !item.fingerprint).map(item =>
    ({ ...item, sourceNodeId: representatives.get(item.screen).nodeId }));
  return { layout, total: items.length, mapped: items.filter(i => i.nodeId).length,
    captured: items.filter(i => i.capture).length, components: Object.keys(components),
    representatives: representatives.size, reviewed: representatives.size - pending.length,
    phase: pending.length ? 'representatives' : remaining.length ? 'states' : 'inspect',
    batch: pending.length ? pending : remaining };
}

export function validationMode(base) {
  const { designFlowVersion, validationMode: mode = 'static' } = json(base, 'control/project.json');
  if (designFlowVersion !== undefined && designFlowVersion !== 2) throw new Error('Invalid designFlowVersion');
  if (!['static', 'prototype'].includes(mode)) throw new Error('Invalid validationMode');
  return mode;
}

export function verifyPrototype(base) {
  if (validationMode(base) !== 'prototype') return;
  const { runs } = json(base, '07-validation/prototype.json');
  if (!Array.isArray(runs) || !runs.length) throw new Error('Missing prototype runs');
  for (const run of runs) {
    if (!text(run?.flow) || run.result !== 'passed' || typeof run.evidence !== 'string'
        || !/^07-validation\/prototype\/(?!.*\.\.)[^\\]+$/.test(run.evidence)
        || !read(base, run.evidence).length) throw new Error('Incomplete prototype verification');
  }
}

export function progressFor(stages, details) {
  const current = stages.find(s => s.status !== 'passed');
  const issues = current?.issues ?? [];
  let action = current ? 'continue' : 'complete';
  if (current?.canApprove && ['awaiting_approval', 'needs_revision'].includes(current.status)) action = 'approve';
  if (current?.stage === 'validation' && issues.some(i => /^validation: (Missing|Stale) human review:/.test(i))
      && issues.every(i => /^(validation: (Missing|Stale) human review:|Missing file: 07-validation\/reviews.json$|Approval invalid:)/.test(i))) action = 'review';
  return { stage: current?.stage ?? null, passed: stages.filter(s => s.status === 'passed').length,
    stages: stages.map(({ stage, status }) => ({ stage, status })),
    total: stages.length, action, needsHuman: ['approve','review'].includes(action), issues, ...details };
}
