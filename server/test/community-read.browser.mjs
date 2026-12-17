import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
  const output = await mkdtemp(join(tmpdir(), 'bugmap-community-browser-'));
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
  await pool.query(`WITH post AS (
    INSERT INTO free_posts(author_id,title,body,updated_at)
    SELECT $1,'관찰 질문 ' || i,'먹이는 무엇인가요?',now() FROM generate_series(1,25) i RETURNING id)
    INSERT INTO free_post_comments(author_id,post_id,body) SELECT $1,id,'젤리를 줍니다' FROM post`, [owner.userId]);
  await pool.query(`INSERT INTO adoption_listings(author_id,title,description,species_label,region_label,listing_type,price_krw,status,updated_at)
    SELECT $1,'새 보금자리 ' || i,'건강한 개체입니다','장수풍뎅이','서울 마포구','paid',15000,'reserved',now()
    FROM generate_series(1,24) i`, [owner.userId]);
  await pool.query(`INSERT INTO adoption_listings(author_id,title,description,species_label,region_label,listing_type,price_krw,status,updated_at)
    VALUES ($1,'다른 지역','내용','장수풍뎅이','부산','free',0,'available',now())`, [owner.userId]);
  await execute('npm', ['run', 'export:web', '--', '--max-workers', '1', '--output-dir', output], {
    cwd: root, timeout: 125_000, maxBuffer: 2_000_000,
    env: {
      ...process.env, EXPO_PUBLIC_BUGMAP_COMMUNITY_READ: '1', CI: '1', EXPO_NO_DOTENV: '1',
      EXPO_PUBLIC_BUGMAP_AUTH_API_URL: 'https://auth.example.test',
      EXPO_PUBLIC_BUGMAP_WEB_AUTH_ORIGIN: origin.origin,
    },
  });
  let failComments = true;
  let failMore = true;
  server.on('request', async (request, response) => {
    try {
      const url = new URL(request.url, origin);
      if (url.pathname.startsWith('/v1/')) {
        // Inject one network failure per operation. Retries reach the real server.
        if (failComments && url.pathname.endsWith('/comments')) {
          failComments = false;
          return response.writeHead(503).end();
        }
        if (failMore && url.pathname === '/v1/posts' && url.searchParams.has('cursor')) {
          failMore = false;
          return response.writeHead(503).end();
        }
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
  return { origin: origin.href, pool };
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

test('read boards, restore filtered scroll and return to My Page', { timeout: 190_000 }, async t => {
  const { origin, pool } = await serveWeb(t);
  await withBrowser({ browser: process.env.DESIGN_HARNESS_BROWSER }, async page => {
    const visible = `[...document.querySelectorAll('button,[role=button],[role=tab]')].filter(n =>
      !n.closest('[inert],[aria-hidden=true]') && n.getClientRects().length)`;
    async function click(label) {
      const expr = visible + '.find(n => n.textContent.trim().startsWith(' + JSON.stringify(label) +
        ') || n.getAttribute("aria-label")?.startsWith(' + JSON.stringify(label) + '))';
      await waitFor(page, 'Boolean(' + expr + ')', 'Missing ' + label);
      await page.evaluate('(' + expr + ').click()');
    }
    const shows = label => waitFor(page, 'document.body.innerText.includes(' + JSON.stringify(label) + ')', label);
    async function fill(label, value) {
      const selector = 'input[aria-label="' + label + '"]';
      await waitFor(page, '!!document.querySelector(' + JSON.stringify(selector) + ')', label);
      await page.evaluate(`(() => {
        const node = document.querySelector(${JSON.stringify(selector)});
        node.focus();
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(node,${JSON.stringify(value)});
        node.dispatchEvent(new Event('input',{bubbles:true}));
      })()`);
    }
    for (const width of [360, 390]) {
      await page.goto(origin, { width, height: width === 360 ? 800 : 844 });
      await click('커뮤니티');
      await shows('관찰 질문');
      if (process.env.COMMUNITY_CAPTURES) await writeFile(join(process.env.COMMUNITY_CAPTURES,'free'+width+'.png'),await page.screenshot());
      if (width === 360) {
        await click('더 보기');
        await shows('더 불러오지 못했어요.');
        await shows('관찰 질문');
        await click('다시 시도');
        await waitFor(page, visible + '.filter(n => n.getAttribute("aria-label")?.startsWith("관찰 질문")).length===25', 'pagination retry');
      }
      await click('관찰 질문');
      if (width === 360) {
        await shows('먹이는 무엇인가요?');
        await click('댓글 다시 불러오기');
      }
      await shows('젤리를 줍니다');
      await click('뒤로');
      await click('분양 게시판');
      await fill('곤충 이름이나 제목 검색', '장수');
      await click('검색 실행');
      await click('분양 필터');
      await waitFor(page, `document.activeElement?.getAttribute('aria-label') === '필터 닫기'`, 'filter focus');
      if (process.env.COMMUNITY_CAPTURES) {
        await page.evaluate('new Promise(resolve=>setTimeout(resolve,400))');
        await writeFile(join(process.env.COMMUNITY_CAPTURES,'filter'+width+'.png'),await page.screenshot());
      }
      await click('유료');
      await click('예약 중');
      await fill('지역', '마포');
      await click('조건 적용');
      await shows('서울 마포구');
      await waitFor(page, "!document.body.innerText.includes('다른 지역') && document.body.innerText.includes('필터 3')", 'filtered results');
      const list = 'document.querySelector(\'[data-testid="adoption-feed"]\')';
      await waitFor(page, list + '.scrollHeight > 1000', 'scrollable results');
      await page.evaluate(list + '.scrollTop=420');

      await click('새 보금자리');
      await shows('건강한 개체입니다');
      await click('뒤로');
      await waitFor(page, list + '.scrollTop===420', 'restore scroll');
      assert.equal(await page.evaluate(`document.querySelector('input[aria-label="곤충 이름이나 제목 검색"]').value`), '장수');
      await click('자유게시판');
      await click('분양 게시판');
      await waitFor(page, list + '.scrollTop===420', 'tab scroll');
      await click('마이');
      await click('내 커뮤니티 글');
      await shows('새 보금자리');
      const mine = 'document.querySelector(\'[data-testid="mine-feed"]\')';
      await waitFor(page, mine + '.scrollHeight > 1000', 'mine scrollable results');
      await page.evaluate(mine + '.scrollTop=350');
      await click('새 보금자리');
      await shows('건강한 개체입니다');
      await click('뒤로');
      await waitFor(page, mine + '.scrollTop===350', 'mine scroll');
      await waitFor(page, visible + '.some(n=>n.textContent.startsWith("내 커뮤니티 글") && n.getAttribute("aria-selected")==="true")', 'mine return');
      await click('커뮤니티');
      await shows('관찰 질문');
      assert.equal(await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
      if (width === 390) {
        await pool.query('UPDATE sessions SET revoked_at=now()');
        await click('분양 게시판');
        await shows('계속하려면 다시 로그인해 주세요.');
        await click('다시 로그인');
        await waitFor(page, "!document.querySelector('[data-testid=adoption-feed]') && document.body.innerText.includes('계속하려면 다시 로그인해 주세요.')", 'expired session');
      }
    }
  });
});
