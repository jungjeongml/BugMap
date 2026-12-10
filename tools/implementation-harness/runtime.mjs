const endpoints = [
  ['GET', '/v1/auth/web/session'],
  ['GET', '/v1/sightings/mine'],
  ['POST', '/v1/auth/web/nickname/edit'],
];
const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);

export async function inspectMyPageRuntime(value, request = fetch) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('--web must be an HTTPS or loopback HTTP origin');
  }
  if (url.username || url.password || url.href !== url.origin + '/' ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback.has(url.hostname)))) {
    throw new Error('--web must be an HTTPS or loopback HTTP origin');
  }

  const checks = await Promise.all(endpoints.map(async ([method, path]) => {
    const options = { method, redirect: 'manual', signal: AbortSignal.timeout(5000) };
    if (method === 'POST') {
      options.headers = { Origin: url.origin, 'Content-Type': 'application/json' };
      options.body = '{}';
    }
    try {
      const response = await request(url.origin + path, options);
      const contentType = response.headers.get('content-type') ?? '';
      await response.body?.cancel();
      return { method, path, status: response.status, ok: response.status === 401 && contentType.includes('application/json') };
    } catch {
      return { method, path, status: null, ok: false };
    }
  }));
  return { status: checks.every(check => check.ok) ? 'ready' : 'blocked', origin: url.origin, checks };
}
