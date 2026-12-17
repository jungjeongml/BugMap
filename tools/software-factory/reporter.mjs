// Consume structured node:test events. Never infer reproduction from the exit code alone.
export default async function* report(events) {
  for await (const {type, data} of events) {
    if (type === 'test:pass' || type === 'test:fail') {
      const cause = data.details?.error?.cause;
      yield JSON.stringify({type, name:data.name, skipped:!!(data.skip || data.todo),
        code:cause?.code, operator:cause?.operator}) + '\n';
    }
  }
}
