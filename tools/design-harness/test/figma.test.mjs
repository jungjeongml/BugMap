import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fillPipeline, png, digest } from './fixtures.mjs';
const cli = fileURLToPath(new URL('../bin/design-harness', import.meta.url));
const hook = fileURLToPath(new URL('../hooks/run.mjs', import.meta.url));
function fixture(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'figma-guard-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const base = join(root, 'work/demo'); fillPipeline(base);
  const put = (p, v) => { mkdirSync(join(base, p, '..'), { recursive: true }); writeFileSync(join(base, p), typeof v === 'string' ? v : JSON.stringify(v)); };
  const run = (...a) => spawnSync(process.execPath, [cli, ...a, '--root', root, '--project', 'demo'], { encoding: 'utf8' });
  const invoke = (event, extra = {}) => {
    const r = spawnSync(process.execPath, [hook, event], { cwd: root, input: JSON.stringify({ cwd: root, hook_event_name: event, tool_name: 'mcp__codex_apps__figma__use_figma', tool_input: { fileKey: 'DemoFile' }, ...extra }), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout);
  };
  const approve = () => { for (const s of [1, 4, 5]) assert.equal(run('approve', String(s), '--by', 'fixture human').status, 0); };
  return { root, base, put, run, invoke, approve };
}
test('lint:figma validates actual node data and check rejects stale or failed lint', t => {
  const f = fixture(t);
  let r = f.run('lint:figma', '--force', '--json'); assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  data.nodes[0].children = [{ id: '2:1', type: 'TEXT', name: 'Bad copy', width: 80, height: 30, characters: '무조건 성공', fontSize: 13, fills: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }] }];
  f.put('06-figma/nodes.json', data);
  r = f.run('check', '--json'); assert.match(r.stdout, /Stale.*figma/i);
  r = f.run('lint:figma', '--force', '--json'); assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /forbidden-copy/); assert.match(r.stdout, /font-size/); assert.match(r.stdout, /color/);
});
test('Figma writes require valid system approval and exact configured file', t => {
  const f = fixture(t);
  assert.equal(f.invoke('PreToolUse').hookSpecificOutput.permissionDecision, 'deny');
  f.approve();
  assert.equal(f.invoke('PreToolUse').hookSpecificOutput?.permissionDecision, undefined);
  for (const input of [{ fileKey: 'OtherFile' }, {}, { fileKey: 'DemoFile', file_key: 'OtherFile' }]) {
    assert.equal(f.invoke('PreToolUse', { tool_input: input }).hookSpecificOutput.permissionDecision, 'deny');
  }
  f.put('control/figma.json', { fileKey: 'OtherFile', pageId: '0:1' });
  assert.equal(f.invoke('PreToolUse', { tool_input: { fileKey: 'OtherFile' } }).hookSpecificOutput.permissionDecision, 'deny');
});
test('read-only tools pass; unknown Figma writes and file creation fail closed', t => {
  const f = fixture(t);
  assert.deepEqual(f.invoke('PreToolUse', { tool_name: 'mcp__figma__get_metadata', tool_input: {} }), {});
  assert.equal(f.invoke('PreToolUse', { tool_name: 'mcp__figma__create_new_file', tool_input: {} }).hookSpecificOutput.permissionDecision, 'deny');
  f.approve();
  assert.equal(f.invoke('PreToolUse', { tool_name: 'mcp__figma__future_write', tool_input: {} }).hookSpecificOutput.permissionDecision, 'deny');
});
test('post write prompts fresh node export and Stop runs check without approval loops', t => {
  const f = fixture(t);
  assert.match(f.invoke('PostToolUse').hookSpecificOutput.additionalContext, /nodes.json/);
  const stop = f.invoke('Stop'); assert.match(stop.systemMessage, /prd/); assert.equal(stop.decision, undefined);
  assert.equal(f.invoke('Stop', { stop_hook_active: true }).decision, undefined);
  f.approve();
  f.put('05-design-system/preview.svg', 'changed');
  assert.equal(f.invoke('PreToolUse').hookSpecificOutput.permissionDecision, 'deny');
});
test('missing target/export, wrong file, duplicate node IDs, incomplete map and symlinks fail', t => {
  const f = fixture(t);
  const original = readFileSync(join(f.base, '06-figma/nodes.json'), 'utf8');
  for (const data of [{}, { ...JSON.parse(original), fileKey: 'OtherFile' }, { ...JSON.parse(original), nodes: [] }, { ...JSON.parse(original), nodes: [...JSON.parse(original).nodes, ...JSON.parse(original).nodes] }]) {
    f.put('06-figma/nodes.json', data); assert.equal(f.run('lint:figma', '--force').status, 2);
  }
  f.put('06-figma/nodes.json', original);
  f.put('06-figma/node-map.json', { nodes: [{ screen: 'map', state: 'default', nodeId: '9:9' }] });
  assert.equal(f.run('lint:figma', '--force').status, 2);
});

test('lint:figma requires only approved Figma states when wireframes include viewport checks', t => {
  const f = fixture(t);
  const { screens } = JSON.parse(readFileSync(join(f.base, '04-wireframes/wireframes.json')));
  f.put('04-wireframes/wireframes.json', { screens: [
    ...screens, { ...screens[0], id: 'map-compact-check', width: 360, height: 800 },
  ] });
  let result = f.run('lint:figma', '--force', '--json');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Incomplete node-map coverage/);

  const scope = { screen: 'map', states: ['default'], figmaRootCount: 1 };
  f.put('control/project.json', { id: 'demo', scope });
  result = f.run('lint:figma', '--force', '--json');
  assert.equal(result.status, 0, result.stderr);
  assert.match(JSON.parse(result.stdout).inputs['control/project.json'], /^[a-f0-9]{64}$/);

  f.put('control/project.json', { id: 'demo', scope: { ...scope, states: ['missing'] } });
  result = f.run('lint:figma', '--force', '--json');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Approved Figma scope does not match wireframes/);
});

test('hooks resolve subdirectories, reject ambiguity and malformed input, and accept target URLs', t => {
  const f = fixture(t); f.approve();
  const sub = join(f.root, 'src/deep'); mkdirSync(sub, { recursive: true });
  assert.deepEqual(f.invoke('PreToolUse', { cwd: sub, tool_input: { url: 'https://www.figma.com/design/DemoFile/Screen' } }), {});
  const second = join(f.root, 'work/second/control'); mkdirSync(second, { recursive: true }); writeFileSync(join(second, 'project.json'), '{}');
  assert.equal(f.invoke('PreToolUse').hookSpecificOutput.permissionDecision, 'deny');
  writeFileSync(join(f.root, '.design-harness.json'), JSON.stringify({ project: 'demo' }));
  assert.deepEqual(f.invoke('PreToolUse'), {});
  writeFileSync(join(f.root, '.design-harness.json'), '{');
  assert.equal(f.invoke('PreToolUse').hookSpecificOutput.permissionDecision, 'deny');
  const malformed = spawnSync(process.execPath, [hook, 'PreToolUse'], { input: '{', encoding: 'utf8' });
  assert.equal(malformed.status, 0); assert.equal(JSON.parse(malformed.stdout).hookSpecificOutput.permissionDecision, 'deny');
});

test('project discovery ignores regular work files without bypassing target checks', t => {
  const f = fixture(t); f.approve();
  writeFileSync(join(f.root, 'work/.DS_Store'), 'Finder metadata');
  writeFileSync(join(f.root, 'work/README.md'), 'Workspace notes');
  assert.deepEqual(f.invoke('PreToolUse'), {});
  assert.equal(f.invoke('PreToolUse', { tool_input: { fileKey: 'OtherFile' } }).hookSpecificOutput.permissionDecision, 'deny');
  assert.match(f.invoke('Stop').systemMessage, /design-harness check/);
});

test('lint flags layout, components, touch targets and refuses symlink exports', async t => {
  const f = fixture(t), data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  Object.assign(data.nodes[0], { name: 'Button', width: 20, height: 20, layoutMode: 'NONE', componentName: 'missing' });
  f.put('06-figma/nodes.json', data);
  const result = f.run('lint:figma', '--force', '--json'); assert.equal(result.status, 1, result.stderr);
  const rules = JSON.parse(result.stdout).issues.map(i => i.rule);
  for (const rule of ['auto-layout', 'component', 'touch-target']) assert.ok(rules.includes(rule));
  const { symlinkSync } = await import('node:fs');
  rmSync(join(f.base, '06-figma/nodes.json'));
  const outside = join(f.root, 'outside.json'); writeFileSync(outside, JSON.stringify(data));
  symlinkSync(outside, join(f.base, '06-figma/nodes.json'));
  assert.equal(f.run('lint:figma', '--force').status, 2);
});

test('Figma contracts reject numeric file keys and non-string export timestamps', t => {
  const f = fixture(t), original = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  f.put('control/figma.json', { fileKey: 123, pageId: '0:1' });
  f.put('06-figma/nodes.json', { ...original, fileKey: 123 });
  assert.equal(f.run('lint:figma', '--force').status, 2);
  f.put('control/figma.json', { fileKey: 'DemoFile', pageId: '0:1' });
  f.put('06-figma/nodes.json', { ...original, exportedAt: 1 });
  assert.equal(f.run('lint:figma', '--force').status, 2);
});

test('bridge read-only operations remain readable before design approval', t => {
  const f = fixture(t);
  for (const operation of ['list_files', 'get_document', 'get_node', 'get_selection', 'get_styles', 'get_motion_styles', 'get_node_motion', 'save_screenshots']) {
    for (const event of ['PreToolUse', 'PostToolUse']) assert.deepEqual(f.invoke(event, { tool_name: `mcp__figma_agent_mcp__${operation}`, tool_input: {} }), {}, operation);
  }
});

test('IMAGE fills require manifest-backed exact PNG provenance and preserved proportions', t => {
  const f = fixture(t), bytes = png(96, 48), asset = 'assets/brand.png', imageHash = 'a'.repeat(40);
  mkdirSync(join(f.base, '05-design-system/assets'), { recursive: true });
  writeFileSync(join(f.base, '05-design-system', asset), bytes);
  f.put('05-design-system/assets-manifest.json', { files: [{ path: asset, bytes: bytes.length, sha256: digest(bytes), dimensions: { width: 96, height: 48 } }] });
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  data.nodes[0].children = [{ id: '2:1', type: 'RECTANGLE', name: 'Official artwork', width: 96, height: 48, fills: [{ type: 'IMAGE', imageHash, scaleMode: 'FILL' }] }];
  f.put('06-figma/nodes.json', data);
  const map = { nodes: [{ screen: 'map', state: 'default', nodeId: '1:1' }], images: [{ nodeId: '2:1', fillIndex: 0, asset, imageHash }] };
  f.put('06-figma/node-map.json', map);
  let result = f.run('lint:figma', '--force', '--json'); assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.ok(Object.hasOwn(JSON.parse(result.stdout).inputs, '05-design-system/assets/brand.png'));
  data.nodes[0].children[0].fills = [{
    type: 'IMAGE', imageHash, scaleMode: 'FIT', opacity: 1, rotation: 0,
    filters: { contrast: 0, saturation: 0 }, scalingFactor: 1,
    imageTransform: [[1, 0, 0], [0, 1, 0]],
  }];
  f.put('06-figma/nodes.json', data);
  result = f.run('lint:figma', '--force', '--json');
  assert.equal(result.status, 0, 'native FIT export with identity transform: ' + result.stdout + result.stderr);
  for (const patch of [
    { imageHash: 'b'.repeat(40) }, { scaleMode: 'CROP', imageTransform: [[1, 0, 0], [0, 1, 0]] },
    { opacity: .5 }, { rotation: 20 }, { filters: { contrast: .2 } },
    { imageTransform: [[1, 0, .01], [0, 1, 0]] },
    { imageTransform: [[.9, 0, 0], [0, 1, 0]] }, { imageTransform: null },
  ]) {
    data.nodes[0].children[0].fills = [{ type: 'IMAGE', imageHash, scaleMode: 'FILL', ...patch }];
    f.put('06-figma/nodes.json', data); result = f.run('lint:figma', '--force', '--json'); assert.notEqual(result.status, 0, JSON.stringify(patch));
  }
  data.nodes[0].children[0].fills = [{ type: 'IMAGE', imageHash, scaleMode: 'FILL' }];
  for (const target of [data.nodes[0], data.nodes[0].children[0]]) {
    target.rotation = 30; f.put('06-figma/nodes.json', data);
    assert.notEqual(f.run('lint:figma', '--force').status, 0, 'node/ancestor rotation');
    delete target.rotation;
  }
  data.nodes[0].children[0].width = 80;
  f.put('06-figma/nodes.json', data); assert.notEqual(f.run('lint:figma', '--force').status, 0);
  data.nodes[0].children[0].width = 96; f.put('06-figma/nodes.json', data);
  for (const badAsset of ['../outside.png', 'assets/unregistered.png']) {
    f.put('06-figma/node-map.json', { ...map, images: [{ ...map.images[0], asset: badAsset }] });
    assert.notEqual(f.run('lint:figma', '--force').status, 0);
  }
  for (const images of [[], [{ ...map.images[0], nodeId: '9:9' }], [map.images[0], map.images[0]]]) {
    f.put('06-figma/node-map.json', { ...map, images });
    assert.notEqual(f.run('lint:figma', '--force').status, 0);
  }
  f.put('06-figma/node-map.json', map);
  data.nodes[0].opacity = .5; f.put('06-figma/nodes.json', data);
  assert.notEqual(f.run('lint:figma', '--force').status, 0);
  delete data.nodes[0].opacity; f.put('06-figma/nodes.json', data);
  writeFileSync(join(f.base, '05-design-system', asset), png(95, 48));
  assert.notEqual(f.run('lint:figma', '--force').status, 0);
});

test('native instance descendant IDs retain image provenance and duplicate checks', t => {
  const f = fixture(t), bytes = png(96, 48), asset = 'assets/brand.png', imageHash = 'a'.repeat(40);
  mkdirSync(join(f.base, '05-design-system/assets'), { recursive: true });
  writeFileSync(join(f.base, '05-design-system', asset), bytes);
  f.put('05-design-system/assets-manifest.json', { files: [{ path: asset, bytes: bytes.length, sha256: digest(bytes), dimensions: { width: 96, height: 48 } }] });
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  const artwork = { id: 'I71:5;70:31', type: 'RECTANGLE', name: 'Official artwork', width: 96, height: 48, fills: [{ type: 'IMAGE', imageHash, scaleMode: 'FILL' }] };
  data.nodes[0].children = [artwork];
  const map = { nodes: [{ screen: 'map', state: 'default', nodeId: '1:1' }], images: [{ nodeId: artwork.id, fillIndex: 0, asset, imageHash }] };
  f.put('06-figma/nodes.json', data); f.put('06-figma/node-map.json', map);
  let result = f.run('lint:figma', '--force', '--json');
  assert.equal(result.status, 0, result.stderr + result.stdout);
  data.nodes[0].children.push({ ...artwork }); f.put('06-figma/nodes.json', data);
  assert.equal(f.run('lint:figma', '--force').status, 2, 'duplicate IDs still rejected');
  data.nodes[0].children = [artwork]; artwork.fills[0].imageHash = 'b'.repeat(40); f.put('06-figma/nodes.json', data);
  assert.notEqual(f.run('lint:figma', '--force').status, 0, 'image provenance still enforced');
  for (const id of ['I71:5', '71:5;70:31', 'I71:5;', 'I71:5;invalid', 123]) {
    artwork.id = id; f.put('06-figma/nodes.json', data);
    assert.equal(f.run('lint:figma', '--force').status, 2, 'malformed IDs still rejected');
  }
});

 test('image geometry checks reject relative distortion and invalid opacity lineage', t => {
  const f = fixture(t), bytes = png(1, 1000), imageHash = 'a'.repeat(40);
  mkdirSync(join(f.base, '05-design-system/assets'), { recursive: true });
  writeFileSync(join(f.base, '05-design-system/assets/portrait.png'), bytes);
  f.put('05-design-system/assets-manifest.json', { files: [{ path: 'assets/portrait.png', bytes: bytes.length, sha256: digest(bytes), dimensions: { width: 1, height: 1000 } }] });
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  data.nodes[0].children = [{ id: '2:1', type: 'RECTANGLE', name: 'Portrait', width: 2, height: 1000, fills: [{ type: 'IMAGE', imageHash, scaleMode: 'FIT' }] }];
  f.put('06-figma/node-map.json', { nodes: [{ screen: 'map', state: 'default', nodeId: '1:1' }], images: [{ nodeId: '2:1', fillIndex: 0, asset: 'assets/portrait.png', imageHash }] });
  f.put('06-figma/nodes.json', data); assert.notEqual(f.run('lint:figma', '--force').status, 0, '100% distortion');
  data.nodes[0].children[0].width = 1; f.put('06-figma/nodes.json', data); assert.equal(f.run('lint:figma', '--force').status, 0, 'valid FIT');
  data.nodes[0].opacity = .5; data.nodes[0].children[0].opacity = 2; f.put('06-figma/nodes.json', data);
  assert.notEqual(f.run('lint:figma', '--force').status, 0, 'compensating invalid opacity');
});

test('official Mapbox SVG needs pinned bytes and exact scoped fills, strokes and opacity', t => {
  const f = fixture(t), asset = 'assets/mapbox-logo.svg', assetPath = '05-design-system/' + asset;
  const svg = readFileSync(new URL('./assets/mapbox-logo.svg', import.meta.url), 'utf8');
  const manifest = { files: [{ file: asset, bytes: Buffer.byteLength(svg), sha256: digest(svg) }] };
  f.put(assetPath, svg);
  f.put('05-design-system/assets-manifest.json', manifest);
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  const paint = (gray) => ({ type: 'SOLID', color: { r: gray, g: gray, b: gray } });
  const logo = JSON.parse(readFileSync(new URL('./assets/mapbox-logo-node.json', import.meta.url), 'utf8'));
  const [outline, foreground] = logo.children[0].children;
  const withStroke = outline.children[0].children.find(node => node.strokes?.length);
  data.nodes[0].children = [logo];
  const map = { nodes: [{ screen: 'map', state: 'default', nodeId: '1:1' }], svgAssets: [{ nodeId: logo.id, asset }] };
  f.put('06-figma/node-map.json', map);
  const lint = () => {
    f.put('06-figma/nodes.json', data);
    return f.run('lint:figma', '--force', '--json');
  };
  const ok = lint();
  assert.equal(ok.status, 0, ok.stderr + ok.stdout);
  const report = JSON.parse(ok.stdout);
  assert.equal(report.inputs[assetPath], manifest.files[0].sha256);
  assert.equal(report.svgAssets[0].paintCount, 12);
  assert.ok(report.inputs['05-design-system/assets-manifest.json']);

  data.nodes[0].children.push({ id: '2:99', type: 'VECTOR', name: 'UI', width: 24, height: 24, fills: [paint(0)] });
  assert.deepEqual(JSON.parse(lint().stdout).issues.map(({ rule }) => rule), ['color']);
  data.nodes[0].children.pop();

  const expectMismatch = (target, field, replacement) => {
    const previous = target[field];
    target[field] = replacement;
    const result = lint();
    assert.equal(result.status, 1, result.stderr + result.stdout);
    assert.ok(JSON.parse(result.stdout).issues.some(({ rule }) => rule === 'svg-provenance'));
    if (previous === undefined) delete target[field];
    else target[field] = previous;
  };
  expectMismatch(foreground.children[0], 'fills', [paint(0)]);
  expectMismatch(withStroke, 'strokes', [paint(1)]);
  expectMismatch(foreground.children[0], 'strokes', undefined);
  expectMismatch(foreground.children[0], 'vectorPaths', [{ windingRule: 'NONZERO', data: 'M 0 0 H 5 V 5 Z' }]);
  expectMismatch(foreground.children[0], 'blendMode', 'MULTIPLY');
  expectMismatch(outline, 'opacity', .3004);
  expectMismatch(foreground.children[1], 'visible', false);
  expectMismatch(logo, 'width', 100);
  expectMismatch(logo, 'rotation', 15);
  expectMismatch(logo, 'children', [...logo.children, { id: '2:98', type: 'TEXT', name: 'UI', width: 20, height: 20, characters: 'UI', fontSize: 14, fills: [] }]);

  f.put(assetPath, svg + '\n');
  assert.equal(lint().status, 2);
  f.put('05-design-system/assets-manifest.json', { files: [{ file: asset, bytes: Buffer.byteLength(svg + '\n'), sha256: digest(svg + '\n') }] });
  assert.match(lint().stderr, /Unsupported official SVG/);
  f.put(assetPath, svg);
  f.put('05-design-system/assets-manifest.json', manifest);
  const pngAsset = 'assets/brand.png', pngBytes = png(96, 48), imageHash = 'a'.repeat(40);
  writeFileSync(join(f.base, '05-design-system', pngAsset), pngBytes);
  const mixedManifest = { files: [...manifest.files, { path: pngAsset, bytes: pngBytes.length, sha256: digest(pngBytes), dimensions: { width: 96, height: 48 } }] };
  f.put('05-design-system/assets-manifest.json', mixedManifest);
  data.nodes[0].children.push({ id: '2:97', type: 'RECTANGLE', name: 'PNG', width: 96, height: 48, fills: [{ type: 'IMAGE', imageHash, scaleMode: 'FIT' }] });
  f.put('06-figma/node-map.json', { ...map, images: [{ nodeId: '2:97', fillIndex: 0, asset: pngAsset, imageHash }] });
  assert.equal(lint().status, 0);
  data.nodes[0].children.pop();
  f.put('05-design-system/assets-manifest.json', manifest);
  for (const svgAssets of [
    [map.svgAssets[0], map.svgAssets[0]],
    [{ nodeId: '99:99', asset }],
    [{ nodeId: logo.id, asset: 'assets/../mapbox-logo.svg' }],
    [map.svgAssets[0], { nodeId: foreground.id, asset }],
  ]) {
    f.put('06-figma/node-map.json', { ...map, svgAssets });
    assert.equal(lint().status, 2);
  }
});

test('default layout policy exempts approved viewports and purely vector SVG wrappers', t => {
  const f = fixture(t);
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  const frame = (id, name, children = []) => ({ id, name, children, type: 'FRAME', width: 24, height: 24, layoutMode: 'NONE', fills: [] });
  const vector = id => ({ id, name: 'Path', type: 'VECTOR', width: 18, height: 18, fills: [] });
  const text = { id: '2:6', name: 'Title', type: 'TEXT', width: 24, height: 18, fills: [], characters: '제목', fontSize: 16 };
  Object.assign(data.nodes[0], { layoutMode: 'NONE', children: [
    frame('2:1', 'svg', [vector('2:2')]),
    frame('2:3', 'svg', [vector('2:4'), text]),
    frame('2:7', 'Content'),
    { ...frame('2:8', 'svg', [vector('2:9')]), interactive: true },
    frame('2:10', 'Nested', [frame('2:11', 'svg', [vector('2:12')])]),
  ] });
  f.put('06-figma/nodes.json', data);
  const layoutIssues = () => {
    const r = f.run('lint:figma', '--force', '--json');
    assert.equal(r.status, 1, r.stderr);
    return JSON.parse(r.stdout);
  };
  assert.deepEqual(layoutIssues().layoutExemptions.map(e => e.nodeId), ['1:1', '2:1', '2:11']);
  f.put('06-figma/layout-policy.json', { version: 1, mode: 'content' });
  const report = layoutIssues();
  assert.deepEqual(report.issues.filter(i => i.rule === 'auto-layout').map(i => i.nodeId), ['2:3', '2:7', '2:8', '2:10']);
  assert.deepEqual(report.layoutExemptions, [
    { nodeId: '1:1', reason: 'approved-viewport' },
    { nodeId: '2:1', reason: 'vector-svg' },
    { nodeId: '2:11', reason: 'vector-svg' },
  ]);
  assert.ok(report.issues.some(i => i.nodeId === '2:8' && i.rule === 'touch-target'));
  assert.match(report.inputs['06-figma/layout-policy.json'], /^[a-f0-9]{64}$/);
  data.nodes[0].width = 389;
  f.put('06-figma/nodes.json', data);
  assert.ok(layoutIssues().issues.some(i => i.rule === 'auto-layout' && i.nodeId === '1:1'));
  f.put('06-figma/layout-policy.json', { version: 1, mode: 'ignore-all' });
  assert.equal(f.run('lint:figma', '--force', '--json').status, 2);
});

test('reviewed frames and mapped later screens defer only Auto Layout and require current evidence', async t => {
  const f = fixture(t);
  const figma = await import('../figma.mjs');
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  const root = data.nodes[0];
  const frame = (id, name, fills = []) => ({ id, name, type: 'FRAME', width: 40, height: 40, layoutMode: 'NONE', fills });
  const badFill = [{ type: 'SOLID', color: { r: 1, g: 0, b: 1 } }];
  const reviewed = frame('2:1', 'Fixed reviewed label');
  const laterButton = frame('2:2', 'Write post button', badFill);
  root.children = [reviewed, laterButton, frame('2:3', 'Needs layout')];
  const later = { ...root, id: '3:1', children: [frame('3:2', 'Later region', badFill)] };
  data.nodes.push(later);
  const { screens } = JSON.parse(readFileSync(join(f.base, '04-wireframes/wireframes.json')));
  f.put('04-wireframes/wireframes.json', { screens: [...screens, { ...screens[0], state: 'later' }] });
  f.put('06-figma/node-map.json', { nodes: [
    { screen: 'map', state: 'default', nodeId: '1:1' }, { screen: 'map', state: 'later', nodeId: '3:1' },
  ] });
  const fingerprint = figma.layoutReviewFingerprint ?? (() => '0'.repeat(64));
  const policy = {
    version: 2, mode: 'content',
    reviewedFrames: [
      { nodeId: '2:1', reason: 'fixed-layout', fingerprint: fingerprint(reviewed, root) },
      { nodeId: '2:2', reason: 'deferred-feature', fingerprint: fingerprint(laterButton, root) },
    ],
    deferredScreens: [{ screen: 'map', state: 'later', nodeId: '3:1' }],
  };
  f.put('06-figma/nodes.json', data);
  f.put('06-figma/layout-policy.json', policy);
  const run = () => f.run('lint:figma', '--force', '--json');
  let result = run();
  assert.equal(result.status, 1, result.stderr);
  let report = JSON.parse(result.stdout);
  assert.deepEqual(report.issues.filter(i => i.rule === 'auto-layout').map(i => i.nodeId), ['2:3']);
  assert.deepEqual(report.layoutExemptions, [{ nodeId: '2:1', reason: 'fixed-layout' }]);
  assert.deepEqual(report.layoutDeferred, [
    { nodeId: '2:2', reason: 'deferred-feature' }, { nodeId: '3:2', reason: 'deferred-screen', rootId: '3:1' },
  ]);
  assert.deepEqual(report.issues.filter(i => i.rule === 'color').map(i => i.nodeId), ['2:2', '3:2']);
  assert.ok(report.issues.some(i => i.rule === 'touch-target' && i.nodeId === '2:2'));
  reviewed.width += 1;
  f.put('06-figma/nodes.json', data);
  result = run();
  report = JSON.parse(result.stdout);
  assert.ok(report.issues.some(i => i.rule === 'auto-layout' && i.nodeId === '2:1'));
  for (const patch of [
    { deferredScreens: [{ screen: 'map', state: 'later', nodeId: '1:1' }] },
    { reviewedFrames: [...policy.reviewedFrames, policy.reviewedFrames[0]] },
    { reviewedFrames: [{ ...policy.reviewedFrames[0], nodeId: '9:9' }] },
  ]) {
    f.put('06-figma/layout-policy.json', { ...policy, ...patch });
    assert.equal(run().status, 2);
  }
});

test('batch plan requires reviewed representative capture before remaining states and resumes by mapping', async t => {
  const f = fixture(t);
  const { planBatch } = await import('../flow.mjs');
  const screen = { id: 'map', title: '지도', width: 390, height: 844, blocks: [] };
  f.put('04-wireframes/wireframes.json', { screens: ['loading','default','empty'].map(state => ({ ...screen, state })) });
  const entry = { screen: 'map', state: 'default', nodeId: '1:1', capture: '06-figma/captures/map.png' };
  f.put('06-figma/node-map.json', { nodes: [entry] });
  let plan = planBatch(f.base);
  assert.equal(plan.phase, 'representatives');
  assert.deepEqual(plan.batch.map(x => x.state), ['default']);
  assert.equal(plan.mapped, 1);
  assert.equal(plan.total, 3);
  const review = { ...entry, fingerprint: plan.batch[0].fingerprint, notes: '확인한 공통 버튼과 배치' };
  f.put('06-figma/representatives.json', { reviews: [review] });
  plan = planBatch(f.base);
  assert.equal(plan.phase, 'states');
  assert.deepEqual(plan.batch.map(x => x.state), ['loading', 'empty']);
  assert.equal(plan.batch[0].sourceNodeId, '1:1');
  f.put('06-figma/captures/map.png', 'invalid');
  assert.equal(planBatch(f.base).phase, 'representatives');
});

test('Stop nudges only a matching active design run and never loops or blocks approval', t => {
  const f = fixture(t);
  const session = 'fixture-design-run';
  const start = () => spawnSync(process.execPath, [cli, 'advance', '--root', f.root, '--project', 'demo', '--json'],
    { env: { ...process.env, CODEX_THREAD_ID: session }, encoding: 'utf8' });
  rmSync(join(f.base, '01-prd/PRD.md'));
  assert.equal(start().status, 0);
  assert.equal(f.invoke('Stop', { session_id: 'another' }).decision, undefined);
  assert.equal(f.invoke('Stop', { session_id: session }).decision, 'block');
  assert.equal(f.invoke('Stop', { session_id: session, stop_hook_active: true }).decision, undefined);
  assert.equal(f.invoke('Stop', { session_id: session }).decision, undefined);
  assert.equal(start().status, 0);
  f.put('01-prd/PRD.md', 'Evidence');
  assert.equal(f.invoke('Stop', { session_id: session }).decision, undefined);
});

test('v2 checks partial layout before expansion and rejects stale representative evidence', t => {
  const f = fixture(t);
  f.put('control/project.json', { designFlowVersion: 2 });
  f.approve();
  const get = () => JSON.parse(f.run('next', '--json').stdout);
  const entry = { screen: 'map', state: 'default', nodeId: '1:1', capture: '06-figma/captures/map.png' };
  f.put('06-figma/node-map.json', { nodes: [entry] });
  const data = JSON.parse(readFileSync(join(f.base, '06-figma/nodes.json')));
  data.nodes[0].layoutMode = 'NONE';
  data.nodes[0].children = [{ id: '2:1', type: 'FRAME', name: 'title row', width: 300, height: 50, fills: [], children: [
    { id: '2:2', type: 'TEXT', name: 'title', characters: '제목', fontSize: 14, width: 40, height: 20, fills: [] }
  ] }];
  f.put('06-figma/nodes.json', data);
  let p = get();
  assert.equal(p.stage, 'figma');
  assert.equal(p.action, 'continue');
  assert.equal(p.figma.layout.exempt, 1);
  assert.deepEqual(p.figma.layout.content, ['2:1']);
  assert.equal(p.figma.batch[0].fingerprint, undefined);
  data.nodes[0].children[0].layoutMode = 'VERTICAL';
  f.put('06-figma/nodes.json', data);
  p = get();
  assert.ok(p.figma.batch[0].fingerprint);
  f.put('06-figma/representatives.json', { reviews: [{ ...p.figma.batch[0], notes: '제목 줄바꿈 확인' }] });
  assert.equal(get().figma.phase, 'inspect');
  assert.equal(f.run('advance', '--force', '--json').status, 0);
  assert.equal(get().stage, 'validation');
  data.nodes[0].name = 'changed';
  f.put('06-figma/nodes.json', data);
  assert.equal(get().figma.phase, 'representatives');
});
