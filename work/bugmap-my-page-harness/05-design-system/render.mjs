import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { withBrowser } from '../../bugmap-login-kyro/05-design-system/browser-review.mjs';

const types = { svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
const read = (path) => readFileSync(new URL(path, import.meta.url));
const write = (path, value) => writeFileSync(new URL(path, import.meta.url), value);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const { layout, colors, spacing } = JSON.parse(read('tokens.json'));
const viewport = { width: layout.width, height: layout.height };
const states = [];
const server = createServer((request, response) => {
  const path = request.url?.slice(1) ?? '';
  if (!/^(?:previews|assets)(?:\/[\w-]+)+\.(?:svg|png|woff2)$/.test(path)) {
    response.writeHead(404).end();
    return;
  }
  try {
    response.writeHead(200, { 'Content-Type': types[path.split('.').at(-1)] }).end(read(path));
  } catch {
    response.writeHead(404).end();
  }
});
const luminance = (color) => color.match(/\w\w/g).map((hex, index) => {
  const value = parseInt(hex, 16) / 255;
  return [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
}).reduce((total, item) => total + item);
const contrast = [
  ['text', 'canvas'], ['text', 'surface'], ['secondary', 'surface'], ['accent', 'selected'],
  ['onAccent', 'accent'], ['danger', 'canvas'], ['muted', 'placeholder'], ['fieldBorder', 'field', 3],
].map(([fg, bg, minimum = 4.5]) => {
  const values = [luminance(colors[fg].slice(1)), luminance(colors[bg].slice(1))].sort((a, b) => b - a);
  const ratio = (values[0] + 0.05) / (values[1] + 0.05);
  if (ratio < minimum) throw new Error(`${fg}/${bg} contrast is ${ratio}`);
  return { fg, bg, ratio: Number(ratio.toFixed(2)), minimum };
});

server.listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  await withBrowser({}, async (page) => {
    await page.cdp('DOM.enable');
    await page.cdp('CSS.enable');
    for (const file of readdirSync(new URL('previews/', import.meta.url)).filter((name) => name.endsWith('.svg')).sort()) {
      const state = file.slice(0, -4);
      const preview = `previews/${file}`;
      await page.goto(`http://127.0.0.1:${server.address().port}/${preview}`, viewport);
      const geometry = await page.evaluate(String.raw`(() => {
        const element = (id) => document.getElementById(id);
        const bounds = (id) => {
          const node = element(id);
          if (!node) return null;
          const { x, y, width, height } = node.getBoundingClientRect();
          return { x, y, width, height };
        };
        const nickname = element('nickname');
        return {
          viewport: [document.documentElement.width.baseVal.value, document.documentElement.height.baseVal.value],
          nicknameLength: nickname ? [...nickname.textContent].length : null,
          nickname: bounds('nickname'),
          nicknameControl: bounds('nickname-control'),
          pencil: bounds('edit-pencil'),
          tabTrack: bounds('list-tab-track'),
          first: bounds('row-0'),
          heading: Boolean(element('listing-heading')),
          fourth: bounds('row-3'),
          fifth: bounds('fifth-row'),
          fifthTitle: bounds('fifth-title'),
          listViewportBottom: 744,
          imageCount: document.querySelectorAll('image').length,
        };
      })()`);
      const { root } = await page.cdp('DOM.getDocument');
      const { nodeId } = await page.cdp('DOM.querySelector', { nodeId: root.nodeId, selector: geometry.nickname ? '#nickname' : '#field-value' });
      const { fonts } = await page.cdp('CSS.getPlatformFontsForNode', { nodeId });
      if (!fonts.length || !fonts.every((font) => font.isCustomFont && font.familyName.includes('Pretendard'))) throw new Error(`Pretendard failed to render: ${state}`);
      if (geometry.viewport.join('x') !== '390x844') throw new Error(`Unexpected viewport: ${state}`);
      if (geometry.heading || (geometry.first && (!geometry.tabTrack ||
        geometry.first.y - geometry.tabTrack.y - geometry.tabTrack.height !== spacing.listTopGap))) {
        throw new Error(`List heading or incorrect top gap: ${state}`);
      }
      if (geometry.fifth && (geometry.listViewportBottom - geometry.fifth.y !== layout.fifthRowPeek ||
        geometry.fourth.y + geometry.fourth.height >= geometry.fifth.y ||
        geometry.fifthTitle.y + geometry.fifthTitle.height > geometry.listViewportBottom)) throw new Error(`Fifth-row preview overflows: ${state}`);
      if (geometry.nickname && (geometry.nicknameControl.height < layout.minimumTouchTarget ||
        geometry.nickname.x + geometry.nickname.width + 10 > geometry.pencil.x)) throw new Error(`Nickname or pencil overlaps: ${state}`);
      if (state.endsWith('long-nickname') && geometry.nicknameLength !== 12) throw new Error('Long nickname fixture must contain 12 characters');
      const bytes = await page.screenshot();
      const capture = `captures/${viewport.width}x${viewport.height}-${state}.png`;
      if (bytes.readUInt32BE(16) !== viewport.width || bytes.readUInt32BE(20) !== viewport.height) throw new Error(`Unexpected capture size: ${state}`);
      write(capture, bytes);
      states.push({ state, preview, previewSha256: hash(read(preview)), capture, sha256: hash(bytes), geometry, fonts });
    }
  });
} finally {
  server.close();
}
write('render-report.json', JSON.stringify({ source: hash(read('../04-wireframes/wireframes.json')), contrast, states }, null, 2) + '\n');
console.log(`${states.length} viewport captures verified`);
