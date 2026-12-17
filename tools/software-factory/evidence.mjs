import { createHash, createPublicKey, verify } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { canonical } from './canonical.mjs';

const cwd = fileURLToPath(new URL('../../', import.meta.url));
export const digest = value => createHash('sha256').update(value).digest('hex');
export const text = value => typeof value === 'string' && !!value.trim();
export const sha256 = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export const binding = ({issue,approval,candidate,target,test}) =>
  digest(canonical({issue,approval,candidate,target,test}));

export function requiredChecks({target,issue}) {
  const names = ['typecheck','implementation','regression','acceptance','security'];
  if (target.startsWith('server/')) names.push('server','api');
  if (issue.scope === 'screen') names.push('device');
  return names;
}

// Trust anchors belong to the receiving checkout, never to the submitted JSON.
function publicKey(role) {
  const encoded = execFileSync('git',['config','--local','--get','factory.'+role+'Key'],
    {cwd,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  const key = createPublicKey({key:Buffer.from(encoded,'base64'),format:'der',type:'spki'});
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('Ed25519 required');
  return key;
}

export function signedBytes(role, record) {
  const {signature, ...payload} = record;
  return Buffer.from(canonical(['BugMap factory v1',role,payload]));
}

function authentic(role, record) {
  try {
    const key = publicKey(role);
    if (key.equals(publicKey(role === 'verification' ? 'review' : 'verification'))) return false;
    return verify(null,signedBytes(role,record),key,Buffer.from(record.signature,'base64'));
  } catch { return false; }
}

export function verified(input,sha) {
  const v = input.verification;
  const required = requiredChecks(input);
  return v?.sha === sha && v.binding === binding(input) && text(v.model) &&
    Array.isArray(v.checks) && v.checks.length === required.length &&
    required.every((name,i) => {
      const check = v.checks[i];
      return check?.name === name && check.exitCode === 0 && check.status === 'passed' &&
        sha256(check.outputHash) && text(check.command) && !Object.hasOwn(check,'evidence');
    }) && authentic('verification',v);
}

export function reviewed(input,sha) {
  const r = input.review;
  return r?.sha === sha && r.verificationHash === digest(canonical(input.verification)) &&
    text(r.model) && r.verdict === 'PASS' && Array.isArray(r.findings) && !r.findings.length &&
    text(r.summary) && authentic('review',r);
}
