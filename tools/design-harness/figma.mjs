import { imageBindings } from './figma-images.mjs';
import { svgBindings } from './figma-svg.mjs';
import { isFigmaNodeId } from './figma-node-id.mjs';
import { json, object, hashes, safeStat, sha256, stringify, within, writeBundle } from './io.mjs';
import { design, designInputs, id, normalize, wireframes, text } from './contracts.mjs';

export const figmaFiles = ['control/figma.json', '06-figma/node-map.json', '06-figma/nodes.json'];
export function figmaTarget(base) {
  const target = json(base, 'control/figma.json');
  if (!object(target) || typeof target.fileKey !== 'string' || typeof target.pageId !== 'string' || !/^[A-Za-z0-9_-]+$/.test(target.fileKey ?? '') || !/^\d+:\d+$/.test(target.pageId ?? '')) throw new Error('control/figma.json requires fileKey and pageId');
  return target;
}
const layoutPolicyPath = '06-figma/layout-policy.json';
const vectorTypes = new Set(['FRAME', 'GROUP', 'VECTOR', 'BOOLEAN_OPERATION', 'RECTANGLE', 'ELLIPSE', 'LINE', 'POLYGON', 'STAR']);

const reviewedReasons = new Set(['fixed-layout', 'parent-layout', 'deferred-feature']);

export function layoutReviewFingerprint(node, parent) {
  const stable = (_key, value) => object(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
    : value;
  const parentLayout = parent && { id: parent.id, layoutMode: parent.layoutMode, width: parent.width, height: parent.height };
  return sha256(JSON.stringify({ node, parentLayout }, stable));
}

function layoutPolicy(base, map, screens) {
  const explicit = Boolean(safeStat(within(base, layoutPolicyPath)));
  const policy = explicit ? json(base, layoutPolicyPath) : { version: 1, mode: 'content' };
  if (!object(policy) || policy.mode !== 'content'
    || (policy.version === 1 ? Object.keys(policy).length !== 2
      : policy.version !== 2 || Object.keys(policy).length !== 4
        || !Array.isArray(policy.reviewedFrames) || !Array.isArray(policy.deferredScreens))) {
    throw new Error('Invalid Figma layout policy');
  }
  const targets = new Map(screens.map(s => [`${s.id}/${s.state}`, s]));
  const entries = Array.isArray(map?.nodes) ? map.nodes : [];
  const mappedScreens = new Map(entries.map(entry => [`${entry.screen}/${entry.state}`, entry.nodeId]));
  const viewports = new Map(entries.map(entry => [entry.nodeId, targets.get(`${entry.screen}/${entry.state}`)]));
  const reviews = new Map(), deferredRoots = new Set();
  for (const review of policy.reviewedFrames ?? []) {
    if (!object(review) || Object.keys(review).length !== 3 || !isFigmaNodeId(review.nodeId)
      || !reviewedReasons.has(review.reason) || typeof review.fingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(review.fingerprint)
      || reviews.has(review.nodeId)) throw new Error('Invalid reviewed Figma frame in layout policy');
    reviews.set(review.nodeId, review);
  }
  for (const entry of policy.deferredScreens ?? []) {
    if (!object(entry) || Object.keys(entry).length !== 3 || !id(entry.screen) || !id(entry.state)
      || !isFigmaNodeId(entry.nodeId)) throw new Error('Invalid deferred Figma screen in layout policy');
    const key = `${entry.screen}/${entry.state}`;
    if (deferredRoots.has(entry.nodeId) || !targets.has(key) || mappedScreens.get(key) !== entry.nodeId) {
      throw new Error('Deferred Figma screen does not match an approved mapped screen');
    }
    deferredRoots.add(entry.nodeId);
  }
  return { explicit, viewports, reviews, deferredRoots };
}

function isVectorWrapper(node) {
  if (node.name.toLowerCase() !== 'svg') return false;
  let hasVector = false;
  function vectorOnly(layer) {
    if (!object(layer) || !vectorTypes.has(layer.type) || layer.interactive === true
      || !Array.isArray(layer.fills) || layer.fills.some(fill => fill?.type === 'IMAGE')
      || (layer.children !== undefined && !Array.isArray(layer.children))) return false;
    if (layer.type === 'VECTOR') hasVector = true;
    return (layer.children ?? []).every(vectorOnly);
  }
  return vectorOnly(node) && hasVector;
}

function classifyLayout(policy, node, parent, rootId) {
  if (node.type !== 'FRAME' || ['HORIZONTAL', 'VERTICAL'].includes(node.layoutMode)) return;
  const nodeId = node.id;
  const viewport = !parent && policy.viewports.get(nodeId);
  if (viewport && node.interactive !== true && node.width === viewport.width && node.height === viewport.height)
    return { exempt: { nodeId, reason: 'approved-viewport' } };
  if (parent && isVectorWrapper(node)) return { exempt: { nodeId, reason: 'vector-svg' } };
  if (parent && policy.deferredRoots.has(rootId)) return { deferred: { nodeId, reason: 'deferred-screen', rootId } };
  const review = policy.reviews.get(nodeId);
  if (parent && review && review.fingerprint === layoutReviewFingerprint(node, parent)) {
    const entry = { nodeId, reason: review.reason };
    return review.reason === 'deferred-feature' ? { deferred: entry } : { exempt: entry };
  }
  return { candidate: nodeId };
}

export function previewLayout(base, screens, entries, roots) {
  const policy = layoutPolicy(base, { nodes: entries }, screens);
  const summary = { content: [], other: [], exempt: 0, deferred: 0 };
  const pendingRoots = new Set();
  function visit(node, parent, rootId) {
    const layout = classifyLayout(policy, node, parent, rootId);
    let content = node.type === 'TEXT' || node.interactive === true;
    for (const child of node.children ?? []) content = visit(child, node, rootId) || content;
    if (layout?.candidate) {
      pendingRoots.add(rootId);
      (content ? summary.content : summary.other).push(node.id);
    }
    if (layout?.exempt) summary.exempt++;
    if (layout?.deferred) summary.deferred++;
    return content;
  }
  for (const root of roots.values()) visit(root, null, root.id);
  return { summary, pendingRoots };
}

export function scopedScreens(base, allScreens = wireframes(base)) {
  const projectPath = 'control/project.json';
  const { scope } = json(base, projectPath);
  let screens = allScreens;
  if (scope?.figmaRootCount !== undefined) {
    const { screen, states, figmaRootCount } = scope;
    if (!id(screen) || !Array.isArray(states) || !states.every(id) || !Number.isInteger(figmaRootCount)
      || figmaRootCount < 1 || states.length !== figmaRootCount || new Set(states).size !== figmaRootCount) {
      throw new Error('Invalid approved Figma scope');
    }
    screens = allScreens.filter(s => s.id === screen && states.includes(s.state));
    if (screens.length !== figmaRootCount) throw new Error('Approved Figma scope does not match wireframes');
  }
  return screens;
}

export function inspectFigma(base) {
  const target = figmaTarget(base), exported = json(base, '06-figma/nodes.json'), map = json(base, '06-figma/node-map.json');
  if (!object(exported) || exported.version !== 1 || exported.fileKey !== target.fileKey || exported.pageId !== target.pageId
    || typeof exported.exportedAt !== 'string' || !Number.isFinite(Date.parse(exported.exportedAt)) || !Array.isArray(exported.nodes) || !exported.nodes.length) throw new Error('Invalid Figma export or wrong target file/page');
  const { tokens, sizes, copy, components } = design(base);
  const images = imageBindings(base, map?.images);
  const svgs = svgBindings(base, map?.svgAssets);
  const allScreens = wireframes(base);
  const policy = layoutPolicy(base, map, allScreens);
  const issues = [], ids = new Set(), layoutExemptions = [], layoutDeferred = [];
  const colorHex = value => { let s = value.slice(1).toLowerCase(); if (s.length <= 4) s = [...s].map(c => c + c).join(''); return s.length === 6 ? `${s}ff` : s; };
  const colors = new Set(Object.values(tokens.colors).map(colorHex));
  function visit(node, parentOpacity = 1, parentRotated = false, parentVisible = true, svg, rootId, parent) {
    if (!object(node) || !isFigmaNodeId(node.id) || ids.has(node.id) || !text(node.type) || !text(node.name)
      || !['width', 'height'].every(k => Number.isFinite(node[k]) && node[k] >= 0)) throw new Error('Invalid or duplicate Figma node');
    if (node.opacity !== undefined && (!Number.isFinite(node.opacity) || node.opacity < 0 || node.opacity > 1)) throw new Error('Invalid node opacity');
    const rotated = parentRotated || (node.rotation !== undefined && node.rotation !== 0);
    ids.add(node.id);
    const effectiveOpacity = parentOpacity * (node.opacity ?? 1);
    const issue = (rule, detail) => issues.push({ nodeId: node.id, rule, detail });
    const visible = parentVisible && node.visible !== false;
    const logo = svgs.enter(node, svg, rotated, visible, issue);
    if (node.type === 'TEXT') {
      if (typeof node.characters !== 'string' || !Number.isFinite(node.fontSize)) throw new Error(`Incomplete TEXT export: ${node.id}`);
      if (!Object.values(sizes).includes(node.fontSize)) issue('font-size', String(node.fontSize));
      for (const term of copy.forbidden) if (normalize(node.characters).includes(normalize(term))) issue('forbidden-copy', term);
    }
    if (!Array.isArray(node.fills)) throw new Error(`Missing fills: ${node.id}`);
    for (const [index, fill] of node.fills.entries()) {
      if (!object(fill) || typeof fill.type !== 'string') throw new Error('Invalid fill');
      if (fill.visible === false) continue;
      if (fill.type === 'IMAGE') {
        const problem = images.inspect(node, fill, index, effectiveOpacity, rotated);
        if (problem) issue('image-provenance', problem);
        continue;
      }
      if (fill.type !== 'SOLID') { issue('unsupported-fill', fill.type); continue; }
      if (!object(fill.color) || !['r', 'g', 'b'].every(k => Number.isFinite(fill.color[k]) && fill.color[k] >= 0 && fill.color[k] <= 1)
        || (fill.opacity !== undefined && (!Number.isFinite(fill.opacity) || fill.opacity < 0 || fill.opacity > 1))) throw new Error('Invalid solid color');
      const hex = [...['r', 'g', 'b'].map(k => fill.color[k]), fill.opacity ?? 1].map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');
      if (!logo && !colors.has(hex)) issue('color', `#${hex}`);
    }
    const layout = classifyLayout(policy, node, parent, rootId);
    if (layout?.exempt) layoutExemptions.push(layout.exempt);
    if (layout?.deferred) layoutDeferred.push(layout.deferred);
    if (layout?.candidate) issue('auto-layout', 'FRAME needs HORIZONTAL or VERTICAL');
    if (node.componentName !== undefined && !Object.hasOwn(components, node.componentName)) issue('component', node.componentName);
    if ((node.interactive === true || /button/i.test(node.name)) && (node.width < 44 || node.height < 44)) issue('touch-target', `${node.width}x${node.height}`);
    if (node.children !== undefined && !Array.isArray(node.children)) throw new Error('Invalid children');
    if (logo) svgs.paints(logo, node, effectiveOpacity, issue);
    for (const child of node.children ?? []) visit(child, effectiveOpacity, rotated, visible, logo, rootId, node);
  }
  exported.nodes.forEach(node => visit(node, 1, false, true, undefined, node.id));
  for (const nodeId of policy.reviews.keys() ?? []) {
    if (!ids.has(nodeId)) throw new Error(`Reviewed Figma frame is missing: ${nodeId}`);
  }
  images.verifyUsed();
  const svgAssets = svgs.finish(issues);
  const screens = scopedScreens(base, allScreens);
  const roots = new Set(exported.nodes.map(n => n.id)), seen = new Set(), mapped = new Set();
  if (!object(map) || !Array.isArray(map.nodes) || !map.nodes.length) throw new Error('node-map.json requires nodes');
  for (const entry of map.nodes) {
    const key = `${entry.screen}/${entry.state}`;
    if (!screens.some(s => `${s.id}/${s.state}` === key) || seen.has(key) || !roots.has(entry.nodeId) || mapped.has(entry.nodeId)) throw new Error('Invalid node-map coverage');
    seen.add(key); mapped.add(entry.nodeId);
  }
  if (seen.size !== screens.length || mapped.size !== roots.size) throw new Error('Incomplete node-map coverage');
  const scopeInputs = screens.length === allScreens.length ? [] : ['control/project.json'];
  const layoutInputs = policy.explicit ? [layoutPolicyPath] : [];
  return { version: 1, command: 'lint:figma', inputs: hashes(base, [...figmaFiles, ...designInputs, ...images.inputs, ...svgs.inputs, ...scopeInputs, ...layoutInputs, '04-wireframes/wireframes.json']), issues, nodeCount: ids.size,
    ...(policy.explicit || layoutExemptions.length ? { layoutExemptions } : {}),
    ...(layoutDeferred.length ? { layoutDeferred } : {}),
    ...(svgAssets.length ? { svgAssets } : {}) };
}
export function lintFigma(base, options = {}) {
  const report = inspectFigma(base);
  writeBundle(base, { '07-validation/figma-lint.json': stringify(report) }, options.force);
  return report;
}
export function verifyFigma(base, progress) {
  const expected = inspectFigma(base);
  if (progress) progress.layout = {
    candidates: expected.issues.filter(i => i.rule === 'auto-layout').length,
    exempt: expected.layoutExemptions?.length ?? 0, deferred: expected.layoutDeferred?.length ?? 0,
    otherIssues: expected.issues.filter(i => i.rule !== 'auto-layout').length,
  };
  const actual = json(base, '07-validation/figma-lint.json');
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Stale or invalid lint:figma report');
  if (expected.issues.length) throw new Error(`Figma lint failed: ${[...new Set(expected.issues.map(i => i.rule))].join(', ')}`);
}
