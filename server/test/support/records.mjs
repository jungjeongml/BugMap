import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { createAuthApp } from '../../dist/app.mjs';
import { AuthStore, digest } from '../../dist/auth/auth.store.mjs';

export const webOrigin = new URL('http://localhost:8081');

export async function recordsDatabase(t) {
  const baseUrl = process.env.AUTH_TEST_DATABASE_URL;
  assert.ok(baseUrl, 'Set AUTH_TEST_DATABASE_URL to a PostgreSQL connection with PostGIS');
  const schema = 'records_test_' + randomUUID().replaceAll('-', '');
  const url = new URL(baseUrl);
  const sqlUrl = new URL(baseUrl);
  const searchPath = '-csearch_path=' + schema + ',public';
  sqlUrl.searchParams.set('options', [sqlUrl.searchParams.get('options'), searchPath].filter(Boolean).join(' '));
  const pool = new Pool({ connectionString: sqlUrl.href, max: 1 });
  t.after(async () => {
    try {
      await pool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await pool.end();
    }
  });
  await pool.query(`CREATE SCHEMA "${schema}"`);
  const migrations = new URL('../../prisma/migrations/', import.meta.url);
  const entries = await readdir(migrations, { withFileTypes: true });
  for (const migration of entries.filter(entry => entry.isDirectory()).map(entry => entry.name).sort()) {
    await pool.query(await readFile(new URL(`${migration}/migration.sql`, migrations), 'utf8'));
  }
  url.searchParams.set('schema', schema);
  return { pool, url: url.href, schema };
}

export async function launchRecords(t, { storage, database, origin = webOrigin } = {}) {
  const { pool, url } = database ?? await recordsDatabase(t);
  const store = new AuthStore(url);
  const app = await createAuthApp(store, {}, origin, storage);
  t.after(() => app.close());
  await app.listen(0, '127.0.0.1');
  const baseUrl = await app.getUrl();

  function request(path, { session, headers, body, ...options } = {}) {
    return fetch(baseUrl + '/v1/' + path, {
      ...options,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        ...session?.headers,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
    });
  }

  async function login(subject, browser = false) {
    const verifier = 'record-tests-verifier';
    const scope = browser ? 'web:' + origin.href : '';
    const code = await store.createCode({ provider: 'google', challenge: scope + digest(verifier) }, subject);
    const session = await store.exchange('google', code, verifier, scope);
    await store.setupNickname(session.userId, subject);
    const headers = browser
      ? { cookie: 'bugmap-session=' + session.refreshToken, origin: origin.origin }
      : { authorization: 'Bearer ' + session.accessToken };
    return { ...session, headers };
  }
  return { pool, store, request, login, baseUrl };
}

export async function json(response, status) {
  const content = await response.text();
  assert.equal(response.status, status, content);
  return JSON.parse(content);
}
