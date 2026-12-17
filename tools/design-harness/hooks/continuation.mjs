import { unlinkSync } from 'node:fs';
import { json, within, safeStat, sha256, stringify, writeBundle } from '../io.mjs';

const marker = session => '.design-harness-runs/' + sha256(session) + '.json';

// Each advance call arms at most one Stop retry, scoped to this checkout and chat.
export function markRun(root, project, progress, session = process.env.CODEX_THREAD_ID) {
  if (!session) return;
  const path = marker(session);
  if (progress.action === 'continue') {
    writeBundle(root, { [path]: stringify({ project, at: Date.now() }) }, true);
  } else if (safeStat(within(root, path))) unlinkSync(within(root, path));
}

export function consumeRun(root, input) {
  const session = input.session_id ?? process.env.CODEX_THREAD_ID;
  if (typeof session !== 'string' || !session) return;
  const path = marker(session);
  if (!safeStat(within(root, path))?.isFile()) return;
  const { project, at } = json(root, path);
  unlinkSync(within(root, path));
  const age = Date.now() - at;
  if (!input.stop_hook_active && age >= 0 && age < 30 * 60 * 1000) return project;
}
