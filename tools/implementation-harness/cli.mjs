#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { projectPath } from '../design-harness/harness.mjs';
import { approveImplementation, checkImplementation, requestImplementation } from './approval.mjs';
import { inspectMyPageRuntime } from './runtime.mjs';

const approvalCommands = {
  'implementation-request': [requestImplementation, ['scope', 'channel', 'evidence']],
  'implementation-approve': [approveImplementation, ['request', 'by']],
  'implementation-check': [checkImplementation, ['request', 'channel', 'evidence']],
};
const usage = `implementation-harness <command>
  implementation-request --project <id> --scope <text> --channel <channel> --evidence <project JSON>
  implementation-approve --project <id> --request <id> --by <name> (human only)
  implementation-check --project <id> --request <id> --channel <channel> --evidence <project JSON>
  probe-my-page --web <web origin>
  Approval commands also accept --root <repository> and --json.`;

try {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    console.log(usage);
  } else if (command === 'probe-my-page') {
    const { values } = parseArgs({ args, options: { web: { type: 'string' } } });
    const report = await inspectMyPageRuntime(values.web);
    console.log(JSON.stringify(report, null, 2));
    if (report.status !== 'ready') process.exitCode = 1;
  } else if (Object.hasOwn(approvalCommands, command)) {
    const [action, flags] = approvalCommands[command];
    const options = Object.fromEntries(['project', 'root', ...flags].map(flag => [flag, { type: 'string' }]));
    const { values, tokens } = parseArgs({ args, options: { ...options, json: { type: 'boolean' } }, tokens: true });
    const seen = new Set();
    for (const token of tokens) {
      if (seen.has(token.name)) throw new Error(`Duplicate option: --${token.name}`);
      seen.add(token.name);
    }
    const base = projectPath(values.root ?? process.cwd(), values.project ?? 'bugmap');
    const result = action(base, values);
    console.log(values.json ? JSON.stringify(result, null, 2) : `${command}: ${JSON.stringify(result)}`);
  } else {
    throw new Error(`Unknown command: ${command}`);
  }
} catch (error) {
  console.error(`implementation-harness: ${error.message}`);
  process.exitCode = 2;
}
