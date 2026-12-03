import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { withBrowser } from '../../tools/design-harness/browser.mjs';
import { launchRecords } from './support/records.mjs';

const execute = promisify(execFile);
const root = resolve(import.meta.dirname, '../..');
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2',
};

async function serveWeb(t) {
  const output = await mkdtemp(join(tmpdir(), 'bugmap-my-page-browser-'));
  t.after(() => rm(output, { force: true, recursive: true }));
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  });
  const origin = new URL(`http://127.0.0.1:${server.address().port}`);
  const { baseUrl, login, pool } = await launchRecords(t, { origin });
  const owner = await login('숲길탐험가', true);
  await pool.query("INSERT INTO sightings (author_id, kind, species_label, occurred_at) VALUES ($1, 'collected', '왕잠자리', now())", [owner.userId]);
  await execute('npm', ['run', 'export:web', '--', '--max-workers', '1', '--output-dir', output], {
    cwd: root, timeout: 85_000, maxBuffer: 2_000_000,
    env: {
      ...process.env, CI: '1', EXPO_NO_DOTENV: '1',
      EXPO_PUBLIC_BUGMAP_AUTH_API_URL: 'https://auth.example.test',
      EXPO_PUBLIC_BUGMAP_WEB_AUTH_ORIGIN: origin.origin,
    },
  });
  server.on('request', async (request, response) => {
    try {
      const url = new URL(request.url, origin);
      if (url.pathname.startsWith('/v1/')) {
        const headers = {};
        for (const key of ['cookie', 'origin', 'content-type']) {
          if (request.headers[key]) headers[key] = request.headers[key];
        }
        const chunks = [];
        for await (const chunk of request) chunks.push(chunk);
        const upstream = await fetch(baseUrl + url.pathname + url.search, {
          method: request.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined,
        });
        response.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json' });
        response.end(Buffer.from(await upstream.arrayBuffer()));
        return;
      }
      const path = resolve(output, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
      if (!path.startsWith(output + sep)) {
        response.writeHead(404).end();
        return;
      }
      const content = await readFile(path);
      if (url.pathname === '/') response.setHeader('Set-Cookie', owner.headers.cookie + '; Path=/; HttpOnly; SameSite=Lax');
      response.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' }).end(content);
    } catch (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 502).end();
    }
  });
  return origin.href;
}

function waitFor(page, expression, label) {
  return page.evaluate(`(async () => {
    const deadline = Date.now() + 8000;
    do {
      const value = (${expression});
      if (value) return value;
      await new Promise(resolve => setTimeout(resolve, 50));
    } while (Date.now() < deadline);
    throw new Error(${JSON.stringify(label)});
  })()`);
}

async function openMyPage(page) {
  const navigation = "[...document.querySelectorAll('[role=tab]')].find(node => node.textContent.trim() === '마이')";
  await waitFor(page, `Boolean(${navigation})`, '전역 마이 탭 누락');
  await page.evaluate(`${navigation}.click()`);
  await waitFor(page, `Boolean(document.querySelector('button[aria-label="닉네임 수정"]'))`, '마이 화면을 열 수 없습니다.');
}

test('My Page in Chromium with the real API and an isolated PostGIS account', { timeout: 140_000 }, async t => {
  const origin = await serveWeb(t);
  await withBrowser({ browser: process.env.DESIGN_HARNESS_BROWSER }, async page => {
    await page.goto(origin, { width: 390, height: 844 });
    await openMyPage(page);
    await t.test('collection count appears next to the real seeded record', async () => {
      await waitFor(page, "document.body.textContent.includes('채집 1건') && document.body.textContent.includes('왕잠자리')", '채집 건수 또는 실제 기록 누락');
    });
    await t.test('nickname saves in the browser and is present after reload', async () => {
      await page.evaluate(`document.querySelector('button[aria-label="닉네임 수정"]').click()`);
      await waitFor(page, "Boolean(document.querySelector('input[aria-labelledby=edit-nickname-label]'))", '닉네임 수정 입력란 누락');
      await page.evaluate(`(() => {
        const input = document.querySelector('input[aria-labelledby=edit-nickname-label]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '숲길산책자');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
      await waitFor(page, "[...document.querySelectorAll('button')].some(node => node.textContent.trim() === '저장' && !node.disabled)", '변경 후 저장 버튼 비활성');
      await page.evaluate(`[...document.querySelectorAll('button')].find(node => node.textContent.trim() === '저장').click()`);
      await waitFor(page, "document.body.textContent.includes('닉네임을 수정했어요.')", '저장 성공 안내 누락');
      await page.goto(origin, { width: 390, height: 844 });
      const saved = await page.evaluate(`fetch('/v1/auth/web/session').then(response => response.json()).then(profile => profile.displayName)`);
      assert.equal(saved, '숲길산책자');
      await openMyPage(page);
      await waitFor(page, `document.querySelector('button[aria-label="닉네임 수정"]').textContent === '숲길산책자'`, '새로고침 후 닉네임 표시 누락');
    });
    await t.test('both My Page list tabs are available and selectable', async () => {
      const tabs = await page.evaluate(`[...document.querySelectorAll('[role=tab]')].map(node => node.textContent.trim())`);
      const missing = ['내 기록', '내 커뮤니티 글'].filter(name => !tabs.some(label => label.startsWith(name)));
      assert.deepEqual(missing, [], '마이 목록 탭 누락');
      await page.evaluate(`[...document.querySelectorAll('[role=tab]')].find(node => node.textContent.trim().startsWith('내 커뮤니티 글')).click()`);
      await waitFor(page, "document.body.textContent.includes('아직 작성한 글이 없어요.') && [...document.querySelectorAll('[role=tab][aria-selected=true]')].some(node => node.textContent.trim().startsWith('내 커뮤니티 글'))", '커뮤니티 글 선택 또는 빈 상태 누락');
      await page.evaluate(`[...document.querySelectorAll('[role=tab]')].find(node => node.textContent.trim().startsWith('내 기록')).click()`);
      await waitFor(page, "document.body.textContent.includes('왕잠자리') && [...document.querySelectorAll('[role=tab][aria-selected=true]')].some(node => node.textContent.trim().startsWith('내 기록'))", '내 기록 탭 복귀 또는 기존 목록 누락');
    });
  });
});
