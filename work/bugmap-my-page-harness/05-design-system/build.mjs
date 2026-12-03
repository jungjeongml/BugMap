import { readFileSync, writeFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url));
const write = (path, value) => writeFileSync(new URL(path, import.meta.url), value);
const { colors, typography, layout, spacing, corners } = JSON.parse(read('tokens.json'));
const { strings } = JSON.parse(read('copy.json'));
const { screens } = JSON.parse(read('../04-wireframes/wireframes.json'));
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const rect = (x, y, width, height, fill, radius = 0, stroke = 'none', id = '') => `<rect id="${id}" x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="${stroke}"/>`;
const label = (id, value, x, y, role, ink = colors.text, anchor = 'start') => {
  const { fontSize, fontWeight } = typography[role];
  return `<text id="${id}" x="${x}" y="${y}" fill="${ink}" font-size="${fontSize}" font-weight="${fontWeight}" text-anchor="${anchor}">${escape(value)}</text>`;
};
const icons = new Map();
function icon(name, x, y, size, ink, id = '') {
  if (!icons.has(name)) {
    const file = read(`../../../node_modules/lucide-react-native/dist/cjs/icons/${name}.js`).toString();
    const source = file.match(/node: (\[[\s\S]+?\])\s*,?\s*\n\s*(?:aliases:|};)/)?.[1] ??
      file.match(/node: (\[[\s\S]+?\])\s*\n};/)?.[1];
    if (!source) throw new Error(`Could not find Lucide icon data: ${name}`);
    const json = source.replace(/([{,]\s*)([a-zA-Z][\w-]*)\s*:/g, '$1"$2":');
    const nodes = JSON.parse(json).map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([key]) => key !== 'key').map(([key, val]) => `${key}="${escape(val)}"`).join(' ')}/>`);
    icons.set(name, nodes.join(''));
  }
  return `<svg id="${id}" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons.get(name)}</svg>`;
}
const font = [500, 700].map((weight) => {
  const kind = weight === 500 ? 'Medium' : 'Bold';
  return `@font-face{font-family:Pretendard;font-weight:${weight};src:url("../assets/Pretendard-${kind}.woff2") format("woff2")}`;
}).join('');
const areas = {
  status: `<g stroke="${colors.secondary}" fill="none" stroke-width="1.3"><rect x="348" y="22" width="22" height="10" rx="2"/><path d="M372 25v4"/><path d="M306 28v3m4-5v5m4-7v7m4-9v9m8-3q7-6 14 0m-11 1q4-3 8 0m-5 3h2"/></g>${rect(350, 24, 18, 6, colors.secondary, 1)}`,
  navigation: `<g aria-label="하단 메뉴">${rect(0, 744, 390, 100, colors.footer)}${rect(0, 744, 390, 1, colors.border)}${[['map',strings['nav-map']],['users-round',strings['nav-community']],['message-circle',strings['nav-chat']],['user-round',strings['nav-my']]].map(([symbol, text], index) => {
    const x = 16 + index * 91;
    const active = index === 3;
    const ink = active ? colors.accent : colors.secondary;
    return `<g id="nav-${index}" aria-label="${text}">${rect(x, 752, 85, 50, active ? colors.selected : 'transparent', corners.globalTab, active ? colors.selectedBorder : 'none')}${icon(symbol, x + 32, 759, 21, ink)}${label(`nav-label-${index}`, text, x + 42.5, 794, 'nav', ink, 'middle')}</g>`;
  }).join('')}</g>`,
  home: rect(128, 828, 134, 4, colors.secondary, 2),
};

function tabLabel(name, count) {
  return count === null ? name : strings['list-tab-count'].replace('{label}', name).replace('{count}', count);
}

function profile(blocks, screen, nickname) {
  const posts = screen.id === 'my-posts';
  const recordCounts = [blocks.observations.text, blocks.collections.text]
    .map((text) => text.match(/(\d+)건$/)?.[1]);
  const records = recordCounts.every((count) => count !== undefined)
    ? recordCounts.reduce((total, count) => total + Number(count), 0) : null;
  const postCounts = { default: 4, 'many-posts': 6, empty: 0, loading: null, error: null };
  const postCount = posts ? postCounts[screen.state] : 4;
  const width = Math.max(120, [...nickname].length * 18.5 + 50);
  const left = (390 - width) / 2;
  const out = [
    label('page-title', blocks.title.text, 20, 67, 'heading'),
    rect(155, 84, 80, 80, colors.selected, 40, colors.selectedBorder, 'avatar'),
    icon('user-round', 176, 105, 38, colors.accent),
    rect(left, 170, width, 44, 'transparent', 12, 'none', 'nickname-control'),
    label('nickname', nickname, left + 12, 198, 'nickname'),
    icon('pencil', left + width - 28, 184, 16, colors.accent, 'edit-pencil'),
    label('observations', blocks.observations.text, 146, 238, 'tab', colors.secondary, 'middle'),
    rect(194, 226, 1, 15, colors.border),
    label('collections', blocks.collections.text, 244, 238, 'tab', colors.secondary, 'middle'),
    rect(spacing.screenInset, 264, layout.width - 2 * spacing.screenInset, 48, colors.surface, corners.listTabTrack, colors.border, 'list-tab-track'),
    rect(posts ? 196 : 22, 266, 172, 44, colors.selected, 12, colors.selectedBorder),
    label('records-tab', tabLabel(blocks['records-tab'].text, records), 108, 293, 'tab', posts ? colors.secondary : colors.accent, 'middle'),
    label('posts-tab', tabLabel(blocks['posts-tab'].text, postCount), 282, 293, 'tab', posts ? colors.accent : colors.secondary, 'middle'),
  ];
  return out.join('');
}

const photos = {
  '넓적사슴벌레': 'stag-beetle',
  '왕잠자리': 'dragonfly',
  '칠성무당벌레': 'ladybird',
  '이름 모름': 'white',
  '노랑나비': 'yellow',
};
function photo(title, row, index) {
  const x = spacing.screenInset + spacing.recordPhotoInset;
  const y = row.y + spacing.recordPhotoInset;
  const clipId = `photo-clip-${index}`;
  const asset = photos[title];
  if (!asset) return rect(x, y, 68, 68, colors.placeholder, corners.thumbnail) + icon('image', x + 24, y + 24, 20, colors.muted);
  return `<clipPath id="${clipId}">${rect(x, y, 68, 68, '#fff', corners.thumbnail)}</clipPath><image x="${x}" y="${y}" width="68" height="68" href="../assets/photos/${asset}.png" clip-path="url(#${clipId})"/>`;
}

function listing(blocks, posts) {
  const out = [];
  for (let index = 0; blocks[`row-${index}`]; index++) {
    const row = blocks[`row-${index}`];
    const title = blocks[`name-${index}`].text;
    const y = row.y;
    out.push(rect(spacing.screenInset, y, layout.width - 2 * spacing.screenInset, layout.rowHeight, colors.surface, corners.listRow, colors.border, `row-${index}`));
    out.push(icon('chevron-right', 338, y + 35, 18, colors.muted));
    if (posts) {
      const line2 = blocks[`name-${index}-continuation`];
      out.push(label(`name-${index}`, title, 32, y + (line2 ? 19 : 25), 'title'));
      if (line2) out.push(label(`name-${index}-continuation`, line2.text, 32, y + 37, 'title'));
      out.push(label(`kind-${index}`, blocks[`kind-${index}`].text, 32, y + (line2 ? 56 : 47), 'meta', colors.secondary));
      if (blocks[`meta-${index}`]) out.push(label(`meta-${index}`, blocks[`meta-${index}`].text, 32, y + 74, 'meta', colors.accent));
    } else {
      const kind = blocks[`kind-${index}`].text;
      out.push(photo(title, row, index));
      out.push(label(`name-${index}`, title, 110, y + 27, 'title'));
      out.push(label(`kind-${index}`, kind, 110, y + 48, 'meta', kind === '채집' ? colors.accent : colors.secondary));
      out.push(label(`meta-${index}`, blocks[`meta-${index}`].text, 110, y + 69, 'meta', colors.secondary));
    }
  }
  if (blocks['row-4-peek']) {
    const { y } = blocks['row-4-peek'];
    const name = blocks['name-4-peek'].text;
    out.push(`<g clip-path="url(#list-viewport)">${rect(spacing.screenInset, y, layout.width - 2 * spacing.screenInset, layout.rowHeight, colors.surface, corners.listRow, colors.border, 'fifth-row')}${posts ? '' : photo(name, { y }, 4)}${label('fifth-title', name, posts ? 32 : 110, y + 22, 'title')}</g>`);
  }
  for (const id of ['loading-label', 'empty', 'error']) {
    if (blocks[id]) out.push(label(id, blocks[id].text, 20, blocks[id].y + 22, 'body', colors.secondary));
  }
  for (const id of ['loading-placeholder-1', 'loading-placeholder-2']) {
    const box = blocks[id];
    if (box) out.push(rect(spacing.screenInset, box.y, layout.width - 2 * spacing.screenInset, box.height, colors.surface, corners.listRow, colors.border) + rect(34, box.y + 24, 142, 10, colors.placeholder, 5));
  }
  if (blocks.retry) {
    const { x, y, width, height, text } = blocks.retry;
    out.push(rect(x, y, width, height, colors.selected, 14, colors.selectedBorder));
    out.push(label('retry', text, x + width / 2, y + 30, 'button', colors.accent, 'middle'));
  }
  return out.join('');
}

function editing(blocks, state) {
  const invalid = ['invalid', 'duplicate'].includes(state);
  const enabled = ['editing', 'request-error'].includes(state);
  const saving = state === 'saving';
  const feedback = invalid || state === 'request-error' ? colors.danger : colors.secondary;
  const out = [
    label('edit-title', blocks.heading.text, 20, 85, 'heading'),
    label('field-label', blocks['field-label'].text, 20, 141, 'body'),
    rect(spacing.screenInset, 150, layout.width - 2 * spacing.screenInset, 54, colors.field, corners.field, invalid ? colors.danger : enabled ? colors.focus : colors.fieldBorder, 'field'),
    label('field-value', blocks.field.text, 36, 183, 'field'),
    label('field-feedback', blocks['field-feedback'].text, 20, 230, 'meta', feedback),
    rect(20, 275, 166, 48, saving ? colors.surface : colors.selected, 14, colors.selectedBorder),
    label('cancel', blocks.cancel.text, 103, 305, 'button', saving ? colors.muted : colors.text, 'middle'),
    rect(196, 275, 174, 48, enabled ? colors.accent : colors.placeholder, 14),
    label('save', blocks.save.text, 283, 305, 'button', enabled ? colors.onAccent : colors.muted, 'middle'),
    rect(0, 540, 390, 304, colors.footer, 18, colors.border, 'system-keyboard-placeholder'),
    label('keyboard', blocks.keyboard.text, 20, 572, 'meta', colors.muted),
  ];
  return out.join('');
}

function render(screen, longName = false) {
  const blocks = Object.fromEntries(screen.blocks.map((item) => {
    if (!item.text || ['edit-pencil', 'avatar', 'keyboard'].includes(item.id) || /^(?:chevron|photo)/.test(item.id)) {
      return [item.id, item];
    }
    const key = `${screen.id}.${screen.state}.${item.id}`;
    const approved = strings[key] ?? strings[item.id];
    if (approved !== item.text) throw new Error(`Copy/wireframe mismatch at ${key}`);
    return [item.id, { ...item, text: approved }];
  }));
  const nicknameForm = screen.id === 'my-nickname-edit' && screen.state !== 'saved';
  const body = nicknameForm ? editing(blocks, screen.state) : [
    profile(blocks, screen, longName ? strings['long-nickname-fixture'] : blocks['edit-name'].text),
    listing(blocks, screen.id === 'my-posts'),
    areas.navigation,
    blocks['saved-message'] ? `${rect(158, 45, 212, 35, colors.selected, 12, colors.selectedBorder)}${icon('check', 171, 54, 16, colors.accent)}${label('saved-message', blocks['saved-message'].text, 195, 67, 'meta', colors.accent)}` : '',
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" lang="ko"><title>${escape(screen.title)}</title><defs><style>${font}text{font-family:Pretendard,sans-serif}</style><clipPath id="list-viewport"><rect x="0" y="312" width="390" height="432"/></clipPath></defs>${rect(0, 0, 390, 844, colors.canvas)}${label('status-time', blocks.status.text, 24, 33, 'system')}${areas.status}${body}${areas.home}</svg>\n`;
}

for (const screen of screens) {
  const name = `${screen.id}--${screen.state}`;
  write(`previews/${name}.svg`, render(screen));
}
const first = screens.find(({ id, state }) => id === 'my-records' && state === 'default');
write('preview.svg', render(first).replaceAll('../assets/', 'assets/'));
write('previews/my-records--long-nickname.svg', render(first, true));
