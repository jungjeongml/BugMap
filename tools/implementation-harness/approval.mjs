import { randomUUID } from 'node:crypto';
import { figmaTarget } from '../design-harness/figma.mjs';
import { isFigmaNodeId } from '../design-harness/figma-node-id.mjs';
import { check } from '../design-harness/harness.mjs';
import { hashes, json, object, read, safeStat, sha256, stringify, within, writeBundle } from '../design-harness/io.mjs';

const localDir = 'control/implementation';
const handoffPath = '08-handoff/HANDOFF.md';
const mapPath = '06-figma/node-map.json';
const observationMaxAge = 15 * 60_000;
const uuidPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const channelPattern = /^[A-Za-z0-9_-]{1,100}$/;
const shaPattern = /^[a-f0-9]{64}$/;
const text = value => typeof value === 'string' && value.trim().length > 0;

function inputs(base) {
  const design = check(base);
  const handoff = design.stages.find(stage => stage.stage === 'handoff');
  if (!design.complete || !handoff?.upstreamApprovals?.handoff) {
    throw new Error(`A current handoff approval is required (design stage: ${design.currentStage ?? 'handoff'})`);
  }
  return { handoffApprovalId: handoff.upstreamApprovals.handoff, files: hashes(base, [handoffPath, 'control/figma.json', mapPath]) };
}

function observe(base, options) {
  if (!channelPattern.test(options.channel ?? '')) throw new Error('--channel must name the current Cursor MCP channel');
  if (!text(options.evidence)) throw new Error('--evidence must point to a fresh Cursor MCP observation');
  const evidence = json(base, options.evidence);
  if (evidence?.source !== 'cursor-talk-to-figma') throw new Error('Live Cursor Talk to Figma evidence is required');
  if (evidence.channel !== options.channel) throw new Error('Cursor MCP evidence has a different channel');
  const observedAt = Date.parse(evidence.observedAt);
  const now = Date.now();
  if (!Number.isFinite(observedAt) || observedAt > now || now - observedAt > observationMaxAge) {
    throw new Error('A fresh Cursor MCP observation from the last 15 minutes is required');
  }
  const target = figmaTarget(base);
  const { fileKey, documentName, pageId, pageName } = evidence;
  const namesMatch = text(documentName) && text(pageName)
    && (!target.documentName || target.documentName === documentName) && (!target.pageName || target.pageName === pageName);
  const fileMatches = fileKey === target.fileKey || (fileKey === null && target.documentName === documentName && target.pageName === pageName);
  if (!namesMatch || !fileMatches || pageId !== target.pageId) throw new Error('Cursor MCP observation does not match the configured Figma target');

  const mapped = new Set(json(base, mapPath).nodes.map(frame => frame.nodeId));
  if (!Array.isArray(evidence.frames) || !evidence.frames.length) throw new Error('At least one live Figma frame is required');
  const seen = new Set();
  const frames = evidence.frames.map(frame => {
    if (!object(frame) || !isFigmaNodeId(frame.nodeId) || !text(frame.name) || !shaPattern.test(frame.sha256 ?? '')) {
      throw new Error('Each live frame requires nodeId, name and a valid sha256');
    }
    if (!mapped.has(frame.nodeId) || seen.has(frame.nodeId)) throw new Error(`Expected a unique mapped Figma frame: ${frame.nodeId}`);
    seen.add(frame.nodeId);
    return { nodeId: frame.nodeId, name: frame.name, sha256: frame.sha256 };
  }).sort((a, b) => a.nodeId.localeCompare(b.nodeId));
  return { observedAt: evidence.observedAt, channel: options.channel, target: { fileKey: target.fileKey, documentName, pageId, pageName }, frames };
}

function requestDir(id) {
  if (!uuidPattern.test(id ?? '')) throw new Error('--request must be a valid implementation request ID');
  return `${localDir}/${id}`;
}

function currentRequest(base, id) {
  const dir = requestDir(id);
  const path = `${dir}/request.json`;
  const bytes = read(base, path);
  const request = JSON.parse(bytes);
  if (request.version !== 1 || request.id !== id || stringify(request.inputs) !== stringify(inputs(base))) {
    throw new Error('Implementation request is invalid or the approved handoff changed');
  }
  return { request, hash: sha256(bytes), approvalPath: `${dir}/approval.json` };
}

export function requestImplementation(base, options) {
  if (!text(options.scope)) throw new Error('--scope must describe the feature or repair');
  const approvedInputs = inputs(base);
  const observation = observe(base, options);
  const id = randomUUID();
  const request = { version: 1, id, scope: options.scope.trim(), inputs: approvedInputs, observation };
  writeBundle(base, { [`${requestDir(id)}/request.json`]: stringify(request) });
  return { status: 'awaiting_approval', ...request };
}

export function approveImplementation(base, options) {
  if (!text(options.by)) throw new Error('--by must name the person approving this implementation');
  const { request, hash, approvalPath } = currentRequest(base, options.request);
  const approval = { version: 1, requestId: request.id, requestSha256: hash, by: options.by.trim(), at: new Date().toISOString() };
  writeBundle(base, { [approvalPath]: stringify(approval) });
  return { status: 'approved', scope: request.scope, ...approval };
}

export function checkImplementation(base, options) {
  const { request, hash, approvalPath } = currentRequest(base, options.request);
  if (!safeStat(within(base, approvalPath))?.isFile()) throw new Error('Local implementation approval is missing');
  const approval = json(base, approvalPath);
  if (approval.version !== 1 || approval.requestId !== request.id || approval.requestSha256 !== hash
    || !text(approval.by) || !Number.isFinite(Date.parse(approval.at)) || Date.parse(approval.at) < Date.parse(request.observation.observedAt)) {
    throw new Error('Local implementation approval is invalid or stale');
  }
  const { observedAt, ...live } = observe(base, options);
  if (Date.parse(observedAt) <= Date.parse(approval.at)) throw new Error('Re-read the live Figma frames after approval');
  const { channel, target, frames } = request.observation;
  const approved = { channel, target, frames };
  if (stringify(live) !== stringify(approved)) throw new Error('The approved channel, target or Figma frames changed; create a new request');
  return { status: 'ready', requestId: request.id, scope: request.scope, approvedBy: approval.by, observedAt, ...live };
}
