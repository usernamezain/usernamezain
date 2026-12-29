import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAvatarGrid } from './lib/avatar.mjs';
import { buildFontCss } from './lib/font.mjs';
import { getIconInner } from './lib/icons.mjs';
import { renderNameGrid } from './lib/pixel-font.mjs';
import { getSampleData } from './lib/sample-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function wrapSvg({ width, height, label, fontCss, extraCss = '', palette, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}">
  <style>
    ${fontCss}
    * { box-sizing: border-box; }
    text { font-family: 'JetBrains Mono', monospace; }
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: popSq 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    .av-sq {
      animation: fadeSq 12s ease-out infinite backwards;
    }
    .blur-fade {
      animation: blurFade 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    .type-in {
      animation: typeIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    @keyframes popSq {
      0% { opacity: 0; transform: scale(0.4); }
      6% { opacity: 1; transform: scale(1.05); }
      9% { opacity: 1; transform: scale(1); }
      86% { opacity: 1; transform: scale(1); }
      93% { opacity: 0; transform: scale(0.4); }
      100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes fadeSq {
      0% { opacity: 0; }
      7% { opacity: 1; }
      86% { opacity: 1; }
      93% { opacity: 0; }
      100% { opacity: 0; }
    }
    @keyframes blurFade {
      0% { opacity: 0; filter: blur(4px); transform: translateY(4px); }
      8% { opacity: 1; filter: blur(0px); transform: translateY(0); }
      86% { opacity: 1; filter: blur(0px); transform: translateY(0); }
      93% { opacity: 0; filter: blur(4px); transform: translateY(-3px); }
      100% { opacity: 0; filter: blur(4px); transform: translateY(-3px); }
    }
    @keyframes typeIn {
      0% { opacity: 0; filter: blur(3px); clip-path: inset(0 100% 0 0); }
      3% { opacity: 1; filter: blur(1px); clip-path: inset(0 70% 0 0); }
      10% { opacity: 1; filter: blur(0px); clip-path: inset(0 0% 0 0); }
      86% { opacity: 1; filter: blur(0px); clip-path: inset(0 0% 0 0); }
      93% { opacity: 0; filter: blur(4px); clip-path: inset(0 0% 0 0); }
      100% { opacity: 0; filter: blur(4px); clip-path: inset(0 100% 0 0); }
    }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        filter: none !important;
        clip-path: none !important;
      }
    }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

function sampleBadge(width, palette) {
  return `<g>
    <rect x="${width - 114}" y="16" width="94" height="22" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${width - 67}" y="31" text-anchor="middle" font-size="10" font-weight="400" fill="${palette.secondary}">Sample data</text>
  </g>`;
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader(config, avatarGrid, palette) {
  const W = 1280;
  const H = 420;
  const nameGrid = renderNameGrid(config.name);
  const textForFont = `${config.role} ${config.location} @${config.username} ${config.name}`;
  const fontCss = await buildFontCss(textForFont);

  // Left: 40x40 avatar grid
  const avSize = 7;
  const avGap = 2;
  const avStep = avSize + avGap; // 9px -> 40*9 - 2 = 358px
  const avX0 = 42;
  const avY0 = 31;

  const avatarRects = [];
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const shadeIdx = avatarGrid[r][c];
      const fill = palette.avatarShades[shadeIdx] || palette.squares[0];
      const delay = (((r + c) / 78) * 1.4).toFixed(2);
      avatarRects.push(
        `<rect class="av-sq" x="${avX0 + c * avStep}" y="${avY0 + r * avStep}" width="${avSize}" height="${avSize}" rx="2" fill="${fill}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Right: Name on a contribution grid (with 2-col padding around name)
  const padCols = 3;
  const padRows = 2;
  const totalCols = Math.max(44, nameGrid.cols + padCols * 2);
  const totalRows = nameGrid.rows + padRows * 2; // 11 rows
  const sqSize = 14;
  const sqGap = 3;
  const sqStep = sqSize + sqGap;
  const gridX0 = 454;
  const gridY0 = 46;
  const nameOffsetC = Math.floor((totalCols - nameGrid.cols) / 2);

  const nameRects = [];
  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const nr = r - padRows;
      const nc = c - nameOffsetC;
      const lit = nr >= 0 && nr < nameGrid.rows && nc >= 0 && nc < nameGrid.cols && nameGrid.isLit(nr, nc);
      const randLevel = ((r * 17 + c * 31 + 5) % 10);
      const bgFill = randLevel < 5 ? palette.squares[0] : palette.squares[1];
      const x = gridX0 + c * sqStep;
      const y = gridY0 + r * sqStep;

      if (lit) {
        const delay = (0.4 + (c / totalCols) * 1.6).toFixed(2);
        nameRects.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3" fill="${bgFill}"/>` +
          `<rect class="name-sq" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3" fill="${palette.squares[4]}" style="animation-delay:${delay}s"/>`
        );
      } else {
        const delay = (((r + c) / (totalRows + totalCols)) * 0.9).toFixed(2);
        nameRects.push(
          `<rect class="sq" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3" fill="${bgFill}" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const extraCss = `
    .name-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameLit 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    @keyframes nameLit {
      0% { opacity: 0; transform: scale(0.5); }
      7% { opacity: 1; transform: scale(1.1); }
      11% { opacity: 1; transform: scale(1); }
      86% { opacity: 1; transform: scale(1); }
      93% { opacity: 0; transform: scale(0.5); }
      100% { opacity: 0; transform: scale(0.5); }
    }
    .sweep {
      animation: sweepAnim 12s ease-in-out infinite;
    }
    @keyframes sweepAnim {
      0%, 18% { opacity: 0; transform: translateX(-180px); }
      24% { opacity: 0.45; }
      38% { opacity: 0; transform: translateX(820px); }
      100% { opacity: 0; transform: translateX(820px); }
    }
    .meta-fade {
      animation: popSq 12s ease infinite backwards;
    }
  `;

  const gridW = totalCols * sqStep - sqGap;
  const gridH = totalRows * sqStep - sqGap;

  const body = `
    <defs>
      <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${palette.squares[4]}" stop-opacity="0"/>
        <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.6"/>
        <stop offset="100%" stop-color="${palette.squares[4]}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="nameClip">
        <rect x="${gridX0}" y="${gridY0}" width="${gridW}" height="${gridH}" rx="4"/>
      </clipPath>
    </defs>
    ${avatarRects.join('\n    ')}
    ${nameRects.join('\n    ')}
    <g clip-path="url(#nameClip)">
      <rect class="sweep" x="${gridX0}" y="${gridY0}" width="160" height="${gridH}" fill="url(#sweepGrad)"/>
    </g>
    <g>
      <text class="type-in" x="${gridX0}" y="${gridY0 + gridH + 54}" font-size="18.5" font-weight="700" fill="${palette.text}" style="animation-delay:1.80s">${esc(config.role)}</text>
      <g class="blur-fade" style="animation-delay:2.25s">
        <rect x="${gridX0}" y="${gridY0 + gridH + 74}" width="10" height="10" rx="2" fill="${palette.squares[3]}"/>
        <text class="type-in" x="${gridX0 + 18}" y="${gridY0 + gridH + 83}" font-size="14" font-weight="400" fill="${palette.secondary}" style="animation-delay:2.35s">${esc(config.location)}  ·  @${esc(config.username)}</text>
      </g>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: `${config.name} GitHub profile header`,
    fontCss,
    extraCss,
    palette,
    body
  });
}

// 2. ABOUT CARD (git log --graph, 1280 x 270)
async function renderAbout(config, palette) {
  const W = 1280;
  const H = 270;
  const commits = config.about.slice(0, 4);
  const textForFont = commits.map((c) => `${shortHash(c.message)} ${c.message} ${c.date} (HEAD -> main)`).join(' ') + ' $ git log --graph --oneline';
  const fontCss = await buildFontCss(textForFont);

  const startY = 82;
  const rowH = 44;
  const lineX = 54;
  const endY = startY + (commits.length - 1) * rowH;
  const lineLen = endY - startY;

  const rows = commits.map((c, i) => {
    const y = startY + i * rowH;
    const hash = shortHash(c.message);
    const delay = (0.25 + i * 0.42).toFixed(2);
    const slideDelay = (0.35 + i * 0.42).toFixed(2);
    const isHead = i === 0;
    const nodeFill = isHead ? palette.squares[4] : palette.squares[2];
    const msgX = isHead ? 286 : 156;
    const maxChars = isHead ? 64 : 78;
    const msgText = c.message.length > maxChars ? c.message.slice(0, maxChars - 1) + '…' : c.message;

    return `<g>
      <rect class="sq" x="${lineX - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${nodeFill}" style="animation-delay:${delay}s"/>
      <text class="slide-blur" x="82" y="${y + 4}" font-size="14" font-weight="700" fill="${palette.squares[3]}" style="animation-delay:${delay}s">${hash}</text>
      ${isHead ? `<text class="slide-blur" x="156" y="${y + 4}" font-size="13" font-weight="700" fill="${palette.squares[4]}" style="animation-delay:${delay}s">(HEAD -&gt; main)</text>` : ''}
      <g clip-path="url(#aboutMsgClip)">
        <text class="slide-blur" x="${msgX}" y="${y + 4}" font-size="14" font-weight="400" fill="${palette.text}" style="animation-delay:${slideDelay}s">${esc(msgText)}</text>
      </g>
      <text class="blur-fade" x="${W - 42}" y="${y + 4}" text-anchor="end" font-size="13" font-weight="400" fill="${palette.secondary}" style="animation-delay:${slideDelay}s">${esc(c.date)}</text>
    </g>`;
  });

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: ${lineLen};
      animation: drawLineUp 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes drawLineUp {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0; }
      4% { opacity: 1; }
      22% { stroke-dashoffset: 0; opacity: 1; }
      86% { stroke-dashoffset: 0; opacity: 1; }
      93% { stroke-dashoffset: ${lineLen}; opacity: 0; }
      100% { stroke-dashoffset: ${lineLen}; opacity: 0; }
    }
    .slide-blur {
      transform-box: fill-box;
      transform-origin: left bottom;
      animation: slideLeftBlur 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    @keyframes slideLeftBlur {
      0% { opacity: 0; filter: blur(5px); transform: translateX(-26px) translateY(8px) scaleY(0.85); }
      9% { opacity: 1; filter: blur(0px); transform: translateX(0) translateY(0) scaleY(1); }
      86% { opacity: 1; filter: blur(0px); transform: translateX(0) translateY(0) scaleY(1); }
      93% { opacity: 0; filter: blur(5px); transform: translateX(12px) translateY(-4px) scaleY(0.95); }
      100% { opacity: 0; filter: blur(5px); transform: translateX(12px) translateY(-4px) scaleY(0.95); }
    }
  `;

  const body = `
    <defs>
      <clipPath id="aboutMsgClip">
        <rect x="70" y="54" width="${W - 210}" height="${H - 72}"/>
      </clipPath>
    </defs>
    <text class="slide-blur" x="42" y="38" font-size="13" font-weight="700" fill="${palette.secondary}" style="animation-delay:0.05s">$ git log --graph --oneline</text>
    <line class="branch-line" x1="${lineX}" y1="${endY}" x2="${lineX}" y2="${startY}" stroke="${palette.squares[2]}" stroke-width="2.5" stroke-linecap="butt"/>
    ${rows.join('\n    ')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'About me git log',
    fontCss,
    extraCss,
    palette,
    body
  });
}

// 3. STACK CARD (categorized 8 tiles per row)
async function renderStack(config, palette) {
  const W = 1280;
  const categories = Array.isArray(config.stack) && typeof config.stack[0] === 'string'
    ? [{ title: 'TECH STACK', items: config.stack }]
    : config.stack;

  const cols = 8;
  const tileW = 140;
  const tileH = 52;
  const gapX = 11;
  const gapY = 8;
  const x0 = Math.round((W - (cols * tileW + (cols - 1) * gapX)) / 2);

  let curY = 58;
  const tiles = [];
  let globalIdx = 0;

  for (const cat of categories) {
    tiles.push(
      `<text x="${x0}" y="${curY}" font-size="12" font-weight="700" fill="${palette.squares[3]}">${esc(cat.title)} (${cat.items.length})</text>`
    );
    curY += 12;

    cat.items.forEach((tool, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = x0 + c * (tileW + gapX);
      const y = curY + r * (tileH + gapY);
      const delay = (0.1 + Math.min(globalIdx * 0.035, 2.2)).toFixed(2);
      globalIdx += 1;
      const iconInner = getIconInner(tool, palette.squares[4]);
      const label = tool.length > 15 ? tool.slice(0, 14) + '…' : tool;

      tiles.push(`<g class="flip-tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="8" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <g transform="translate(${x + 10}, ${y + 16}) scale(0.82)">
          ${iconInner}
        </g>
        <text x="${x + 36}" y="${y + 30}" font-size="10.5" font-weight="700" fill="${palette.text}">${esc(label)}</text>
      </g>`);
    });

    const rowsCount = Math.ceil(cat.items.length / cols);
    curY += rowsCount * tileH + (rowsCount - 1) * gapY + 28;
  }

  const H = curY + 6;
  const allText = 'TECH STACK ' + categories.map((c) => `${c.title} (${c.items.length}) ` + c.items.join(' ')).join(' ') + '…';
  const fontCss = await buildFontCss(allText);

  const extraCss = `
    .flip-tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: flipIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    @keyframes flipIn {
      0% { opacity: 0; transform: scaleX(0.05); }
      7% { opacity: 1; transform: scaleX(1.04); }
      10% { opacity: 1; transform: scaleX(1); }
      86% { opacity: 1; transform: scaleX(1); }
      93% { opacity: 0; transform: scaleX(0.05); }
      100% { opacity: 0; transform: scaleX(0.05); }
    }
  `;

  const body = `
    <text x="${x0}" y="34" font-size="13" font-weight="700" fill="${palette.secondary}">TECH STACK · ${globalIdx} TECHNOLOGIES</text>
    ${tiles.join('\n    ')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'Tech stack',
    fontCss,
    extraCss,
    palette,
    body
  });
}

// 4. STATS CARD (half width, 630 x 310)
async function renderStats(data, palette) {
  const W = 630;
  const H = 310;
  const items = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos }
  ];

  const textForFont = 'GITHUB STATS Sample data ' + items.map((i) => `${i.label} ${fmtNum(i.value)}`).join(' ');
  const fontCss = await buildFontCss(textForFont);

  const maxBlocks = 10;
  const blockW = 54;
  const blockH = 14;
  const blockGap = 4;
  const baseLineY = 250;
  const colSpan = (W - 84) / items.length;

  const towers = [];
  items.forEach((item, colIdx) => {
    const cx = Math.round(42 + colSpan * colIdx + colSpan / 2);
    const x = cx - blockW / 2;
    const count = item.value <= 0 ? 1 : Math.max(1, Math.min(maxBlocks, Math.round(Math.log10(item.value + 1) * 3.2)));

    for (let b = 0; b < count; b++) {
      const y = baseLineY - (b + 1) * (blockH + blockGap);
      const shade = palette.squares[Math.min(4, 1 + Math.floor((b / maxBlocks) * 4))];
      const delay = (0.2 + colIdx * 0.16 + b * 0.08).toFixed(2);
      towers.push(
        `<rect class="drop-sq" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`
      );
    }

    const numY = baseLineY - count * (blockH + blockGap) - 10;
    const numDelay = (0.2 + colIdx * 0.16 + count * 0.08 + 0.1).toFixed(2);
    towers.push(
      `<text class="blur-fade" x="${cx}" y="${numY}" text-anchor="middle" font-size="14" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${fmtNum(item.value)}</text>`
    );
    towers.push(
      `<text x="${cx}" y="278" text-anchor="middle" font-size="12" font-weight="400" fill="${palette.secondary}">${esc(item.label)}</text>`
    );
  });

  const extraCss = `
    .drop-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: dropIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    @keyframes dropIn {
      0% { opacity: 0; transform: translateY(-22px) scale(0.8); }
      7% { opacity: 1; transform: translateY(2px) scale(1); }
      10% { opacity: 1; transform: translateY(0) scale(1); }
      86% { opacity: 1; transform: translateY(0) scale(1); }
      93% { opacity: 0; transform: translateY(10px) scale(0.8); }
      100% { opacity: 0; transform: translateY(10px) scale(0.8); }
    }
  `;

  const body = `
    <text x="32" y="38" font-size="13" font-weight="700" fill="${palette.secondary}">GITHUB STATS</text>
    ${data.isSample ? sampleBadge(W, palette) : ''}
    ${towers.join('\n    ')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'GitHub stats',
    fontCss,
    extraCss,
    palette,
    body
  });
}

// 5. LANGUAGES CARD (half width, 630 x 310, 10x10 grid = 100%)
async function renderLanguages(data, palette) {
  const W = 630;
  const H = 310;
  const topLangs = data.languages.slice(0, 5);

  // Allocate exact 100 squares proportionally
  const raw = topLangs.map((l) => l.percent);
  const sumRaw = raw.reduce((a, b) => a + b, 0) || 100;
  const counts = raw.map((v) => Math.floor((v / sumRaw) * 100));
  let rem = 100 - counts.reduce((a, b) => a + b, 0);
  for (let i = 0; rem > 0 && i < counts.length; i++) {
    counts[i] += 1;
    rem -= 1;
  }

  const squareColors = [];
  topLangs.forEach((lang, idx) => {
    const shade = palette.squares[4 - (idx % 4)];
    const color = lang.color || shade;
    for (let k = 0; k < counts[idx]; k++) {
      squareColors.push(color);
    }
  });
  while (squareColors.length < 100) squareColors.push(palette.squares[0]);

  const textForFont = 'LANGUAGES Sample data ' + topLangs.map((l, i) => `${l.name} ${counts[i]}%`).join(' ');
  const fontCss = await buildFontCss(textForFont);

  const sq = 16;
  const gap = 3;
  const step = sq + gap;
  const x0 = 32;
  const y0 = 68;

  const gridSquares = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = (0.15 + i * 0.018).toFixed(2);
    gridSquares.push(
      `<rect class="sq" x="${x0 + c * step}" y="${y0 + r * step}" width="${sq}" height="${sq}" rx="3" fill="${squareColors[i]}" style="animation-delay:${delay}s"/>`
    );
  }

  const legendX = 258;
  const legendItems = topLangs.map((lang, idx) => {
    const y = 84 + idx * 38;
    const color = lang.color || palette.squares[4 - (idx % 4)];
    const delay = (0.35 + idx * 0.28).toFixed(2);
    return `<g>
      <rect class="sq" x="${legendX}" y="${y - 11}" width="14" height="14" rx="3" fill="${color}" style="animation-delay:${delay}s"/>
      <text class="type-in" x="${legendX + 24}" y="${y}" font-size="14" font-weight="700" fill="${palette.text}" style="animation-delay:${delay}s">${esc(lang.name)}</text>
      <text class="blur-fade" x="${W - 32}" y="${y}" text-anchor="end" font-size="14" font-weight="400" fill="${palette.secondary}" style="animation-delay:${delay}s">${counts[idx]}%</text>
    </g>`;
  });

  const body = `
    <text x="32" y="38" font-size="13" font-weight="700" fill="${palette.secondary}">LANGUAGES (1 SQ = 1%)</text>
    ${data.isSample ? sampleBadge(W, palette) : ''}
    ${gridSquares.join('\n    ')}
    ${legendItems.join('\n    ')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'Top languages',
    fontCss,
    palette,
    body
  });
}

// 6. STREAK CARD (1280 x 260)
async function renderStreak(data, palette) {
  const W = 1280;
  const H = 260;
  const { totalContributions, weeks, currentStreak, longestStreak } = data.calendar;

  const textForFont = `CONTRIBUTION STREAK Total Contributions Current Streak Longest Streak Sample data ${fmtNum(totalContributions)} ${currentStreak.length} days ${longestStreak.length} days ${currentStreak.start || ''} ${currentStreak.end || ''} ${longestStreak.start || ''} ${longestStreak.end || ''}`;
  const fontCss = await buildFontCss(textForFont);

  const sq = 13;
  const gap = 3;
  const step = sq + gap;
  const x0 = 42;
  const y0 = 72;

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };

  const graphRects = [];
  let streakDayIdx = 0;
  const sliceWeeks = weeks.slice(-52);

  sliceWeeks.forEach((week, wIdx) => {
    week.contributionDays.forEach((day, dIdx) => {
      const x = x0 + wIdx * step;
      const y = y0 + dIdx * step;
      const lvl = levelMap[day.contributionLevel] ?? 0;
      const inLongest =
        longestStreak.start &&
        longestStreak.end &&
        day.date >= longestStreak.start &&
        day.date <= longestStreak.end;

      const baseDelay = (0.1 + (wIdx / 52) * 1.1).toFixed(2);
      graphRects.push(
        `<rect class="sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[lvl]}" style="animation-delay:${baseDelay}s"/>`
      );

      if (inLongest) {
        const sDelay = (1.35 + streakDayIdx * 0.05).toFixed(2);
        streakDayIdx += 1;
        graphRects.push(
          `<rect class="streak-hi" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[4]}" style="animation-delay:${sDelay}s"/>`
        );
      }
    });
  });

  const statsX = 918;
  const statBlocks = [
    {
      title: 'Total Contributions',
      value: fmtNum(totalContributions),
      sub: 'Past 12 months',
      y: 78
    },
    {
      title: 'Current Streak',
      value: `${currentStreak.length} days`,
      sub: currentStreak.start ? `${currentStreak.start} → ${currentStreak.end}` : 'No active streak',
      y: 138
    },
    {
      title: 'Longest Streak',
      value: `${longestStreak.length} days`,
      sub: longestStreak.start ? `${longestStreak.start} → ${longestStreak.end}` : '—',
      y: 198
    }
  ];

  const statsMarkup = statBlocks.map((s, idx) => {
    const delay = (0.75 + idx * 0.38).toFixed(2);
    return `<g>
      <rect class="sq" x="${statsX}" y="${s.y - 10}" width="10" height="10" rx="2" fill="${idx === 2 ? palette.squares[4] : palette.squares[3]}" style="animation-delay:${delay}s"/>
      <text class="type-in" x="${statsX + 18}" y="${s.y}" font-size="12" font-weight="400" fill="${palette.secondary}" style="animation-delay:${delay}s">${esc(s.title)}</text>
      <text class="blur-fade" x="${W - 42}" y="${s.y}" text-anchor="end" font-size="16" font-weight="700" fill="${palette.text}" style="animation-delay:${delay}s">${esc(s.value)}</text>
      <text class="blur-fade" x="${W - 42}" y="${s.y + 18}" text-anchor="end" font-size="11" font-weight="400" fill="${palette.secondary}" style="animation-delay:${(Number(delay) + 0.12).toFixed(2)}s">${esc(s.sub)}</text>
    </g>`;
  });

  const extraCss = `
    .streak-hi {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakGlow 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    @keyframes streakGlow {
      0% { opacity: 0; transform: scale(0.4); }
      7% { opacity: 1; transform: scale(1.22); }
      11% { opacity: 1; transform: scale(1); }
      86% { opacity: 1; transform: scale(1); }
      93% { opacity: 0; transform: scale(0.4); }
      100% { opacity: 0; transform: scale(0.4); }
    }
  `;

  const body = `
    <text x="42" y="38" font-size="13" font-weight="700" fill="${palette.secondary}">CONTRIBUTION STREAK</text>
    ${data.isSample ? sampleBadge(W, palette) : ''}
    ${graphRects.join('\n    ')}
    <line x1="892" y1="62" x2="892" y2="222" stroke="${palette.border}" stroke-width="1"/>
    ${statsMarkup.join('\n    ')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'Contribution streak',
    fontCss,
    extraCss,
    palette,
    body
  });
}

// 7A. PROJECTS HEADING CARD (1280 x 72)
async function renderProjectsHeading(palette) {
  const W = 1280;
  const H = 72;
  const fontCss = await buildFontCss('FEATURED PROJECTS');
  const sqs = Array.from({ length: 5 }, (_, i) =>
    `<rect class="sq" x="${42 + i * 16}" y="29" width="12" height="12" rx="2.5" fill="${palette.squares[i]}" style="animation-delay:${(i * 0.1).toFixed(2)}s"/>`
  ).join('\n    ');

  const body = `
    ${sqs}
    <text class="type-in" x="134" y="40" font-size="15" font-weight="700" fill="${palette.text}" style="animation-delay:0.45s">FEATURED PROJECTS</text>
  `;

  return wrapSvg({ width: W, height: H, label: 'Featured projects', fontCss, palette, body });
}

// 7B. PROJECT CARD (half width, 630 x 195)
const LANG_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Rust: '#dea584',
  Python: '#3572A5',
  CSS: '#563d7c',
  HTML: '#e34c26'
};

async function renderProjectCard(project, idx, palette) {
  const W = 630;
  const H = 195;
  const textForFont = `${project.name} ${project.description} ${project.language} ${project.tags.join(' ')} ->`;
  const fontCss = await buildFontCss(textForFont);

  // Word-wrap description to ~54 chars per line (max 2 lines)
  const words = project.description.split(' ');
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if ((cur + ' ' + w).trim().length <= 56) {
      lines[lines.length - 1] = (cur + ' ' + w).trim();
    } else if (lines.length < 2) {
      lines.push(w);
    }
  }

  let tagX = 32;
  const tagEls = project.tags.slice(0, 3).map((tag, tIdx) => {
    const tw = tag.length * 8 + 20;
    const delay = (0.35 + idx * 0.12 + tIdx * 0.1).toFixed(2);
    const el = `<g class="sq" style="animation-delay:${delay}s">
      <rect x="${tagX}" y="142" width="${tw}" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${tagX + tw / 2}" y="158" text-anchor="middle" font-size="11" font-weight="400" fill="${palette.secondary}">${esc(tag)}</text>
    </g>`;
    tagX += tw + 8;
    return el;
  });

  const langColor = LANG_COLORS[project.language] || palette.squares[4];
  const delay = (0.15 + idx * 0.22).toFixed(2);
  const descDelay = (0.3 + idx * 0.22).toFixed(2);

  const body = `
    <g>
      <rect class="sq" x="32" y="28" width="12" height="12" rx="3" fill="${palette.squares[4]}" style="animation-delay:${delay}s"/>
      <text class="type-in" x="54" y="39" font-size="18" font-weight="700" fill="${palette.text}" style="animation-delay:${delay}s">${esc(project.name)}</text>
      <text class="blur-fade" x="${W - 32}" y="39" text-anchor="end" font-size="15" font-weight="700" fill="${palette.squares[3]}" style="animation-delay:${delay}s">-&gt;</text>
      <text class="type-in" x="32" y="78" font-size="13.5" font-weight="400" fill="${palette.secondary}" style="animation-delay:${descDelay}s">${esc(lines[0] || '')}</text>
      ${lines[1] ? `<text class="type-in" x="32" y="99" font-size="13.5" font-weight="400" fill="${palette.secondary}" style="animation-delay:${(Number(descDelay) + 0.14).toFixed(2)}s">${esc(lines[1])}</text>` : ''}
      <g class="blur-fade" style="animation-delay:${descDelay}s">
        <circle cx="${W - 110}" cy="154" r="5" fill="${langColor}"/>
        <text x="${W - 98}" y="158" font-size="12" font-weight="400" fill="${palette.secondary}">${esc(project.language)}</text>
      </g>
    </g>
    ${tagEls.join('\n    ')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: `Project ${project.name}`,
    fontCss,
    palette,
    body
  });
}

// 8. LINK BUTTON CARD (295 x 82)
async function renderLinkCard(link, idx, palette) {
  const W = 295;
  const H = 82;
  const fontCss = await buildFontCss(link.label);
  const logoDelay = (0.12 + idx * 0.1).toFixed(2);
  const textDelay = (0.28 + idx * 0.1).toFixed(2);
  const dotDelay = (0.42 + idx * 0.1).toFixed(2);
  const iconInner = getIconInner(link.icon || link.label, palette.squares[4]);

  const extraCss = `
    .dot-swipe {
      animation: dotSwipe 12s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    @keyframes dotSwipe {
      0% { opacity: 0; transform: translateX(18px); }
      9% { opacity: 1; transform: translateX(0); }
      86% { opacity: 1; transform: translateX(0); }
      93% { opacity: 0; transform: translateX(-8px); }
      100% { opacity: 0; transform: translateX(-8px); }
    }
  `;

  const body = `
    <g class="sq" style="animation-delay:${logoDelay}s">
      <rect x="20" y="19" width="44" height="44" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(30, 29)">
        ${iconInner}
      </g>
    </g>
    <text class="type-in" x="80" y="46" font-size="16" font-weight="700" fill="${palette.text}" style="animation-delay:${textDelay}s">${esc(link.label)}</text>
    <rect class="dot-swipe" x="${W - 30}" y="35" width="12" height="12" rx="3" fill="${palette.squares[3]}" style="animation-delay:${dotDelay}s"/>
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: link.label,
    fontCss,
    extraCss,
    palette,
    body
  });
}

// 9B. GUIDE LINK CARD (1280 x 136)
async function renderGuideCard(palette) {
  const W = 1280;
  const H = 136;
  const title = 'BUILD YOUR OWN ANIMATED PROFILE README';
  const sub = 'Full AI Agent Prompt + Simple Manual Method · Copy & Customize';
  const cta = 'OPEN GUIDE.md ->';
  const fontCss = await buildFontCss(`${title} ${sub} ${cta}`);

  const blocks = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 4; c++) {
      const shade = palette.squares[(r + c) % 5];
      const delay = (0.08 + (r + c) * 0.06).toFixed(2);
      blocks.push(
        `<rect class="sq" x="${42 + c * 15}" y="${32 + r * 15}" width="11" height="11" rx="2.5" fill="${shade}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  const body = `
    ${blocks.join('\n    ')}
    <text class="type-in" x="122" y="56" font-size="18" font-weight="700" fill="${palette.text}" style="animation-delay:0.25s">${esc(title)}</text>
    <text class="type-in" x="122" y="86" font-size="13.5" font-weight="400" fill="${palette.secondary}" style="animation-delay:0.45s">${esc(sub)}</text>
    <g class="blur-fade" style="animation-delay:0.65s">
      <rect x="${W - 228}" y="46" width="186" height="44" rx="10" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1.5"/>
      <text x="${W - 135}" y="73" text-anchor="middle" font-size="13" font-weight="700" fill="${palette.squares[4]}">${esc(cta)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'Guide: Build your own animated GitHub profile README',
    fontCss,
    palette,
    body
  });
}

// 9C. GUIDE HERO BANNER (1280 x 240, animated contribution blocks for top of GUIDE.md)
async function renderGuideBanner(palette) {
  const W = 1280;
  const H = 240;
  const title = 'CONTRIBUTION-SQUARE PROFILE GUIDE';
  const sub = 'Self-Animating SVG Cards · Zero JS · Light & Dark Mode · Daily Auto-Sync';
  const badge = 'AI PROMPT + MANUAL METHOD';
  const fontCss = await buildFontCss(`${title} ${sub} ${badge}`);

  const cols = 64;
  const rows = 11;
  const sq = 14;
  const gap = 5;
  const step = sq + gap;
  const x0 = Math.round((W - (cols * step - gap)) / 2);
  const y0 = 18;

  const bgBlocks = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Frame the center text area cleanly with subtle squares inside and vibrant squares on edges
      const inCenter = r >= 2 && r <= 8 && c >= 8 && c <= 55;
      const hash = (r * 29 + c * 17 + 3) % 10;
      const shade = inCenter
        ? palette.squares[0]
        : palette.squares[hash < 3 ? 0 : hash < 6 ? 1 : hash < 8 ? 2 : hash < 9 ? 3 : 4];
      const delay = (((r + c) / (rows + cols)) * 1.1).toFixed(2);
      bgBlocks.push(
        `<rect class="av-sq" x="${x0 + c * step}" y="${y0 + r * step}" width="${sq}" height="${sq}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  const body = `
    ${bgBlocks.join('\n    ')}
    <rect x="200" y="50" width="880" height="140" rx="14" fill="${palette.card}" fill-opacity="0.92" stroke="${palette.border}" stroke-width="1"/>
    <g class="blur-fade" style="animation-delay:0.25s">
      <rect x="515" y="66" width="250" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1"/>
      <text x="640" y="82" text-anchor="middle" font-size="11" font-weight="700" fill="${palette.squares[4]}">${esc(badge)}</text>
    </g>
    <text class="type-in" x="640" y="126" text-anchor="middle" font-size="24" font-weight="700" fill="${palette.text}" style="animation-delay:0.45s">${esc(title)}</text>
    <text class="type-in" x="640" y="158" text-anchor="middle" font-size="13.5" font-weight="400" fill="${palette.secondary}" style="animation-delay:0.70s">${esc(sub)}</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'Contribution-Square Profile Guide Banner',
    fontCss,
    palette,
    body
  });
}

// 9. FOOTER CARD (1280 x 130)
async function renderFooter(palette) {
  const W = 1280;
  const H = 130;
  const textForFont = '$ git push origin main Everything up-to-date';
  const fontCss = await buildFontCss(textForFont);

  const barCount = 40;
  const sq = 14;
  const gap = 4;
  const x0 = 42;
  const y0 = 56;
  const squares = [];
  for (let i = 0; i < barCount; i++) {
    const shade = palette.squares[1 + Math.floor((i / barCount) * 4)];
    const delay = (0.15 + i * 0.045).toFixed(2);
    squares.push(
      `<rect class="sq" x="${x0 + i * (sq + gap)}" y="${y0}" width="${sq}" height="${sq}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`
    );
  }

  const body = `
    <text class="type-in" x="42" y="36" font-size="14" font-weight="700" fill="${palette.text}" style="animation-delay:0.05s">$ git push origin main</text>
    ${squares.join('\n    ')}
    <text class="type-in" x="42" y="102" font-size="13" font-weight="700" fill="${palette.squares[4]}" style="animation-delay:2.05s">Everything up-to-date</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    label: 'git push origin main — Everything up-to-date',
    fontCss,
    palette,
    body
  });
}

function pictureTag(name, alt, width) {
  return `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
    <img src="profile/cards/${name}-light.svg" alt="${esc(alt)}" width="${width}" />
  </picture>`;
}

function buildReadme(config) {
  const projects = config.projects;
  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const chunk = projects.slice(i, i + 2);
    projectRows.push(
      `<p align="center">\n  ${chunk.map((p, j) => `<a href="${esc(p.url)}">${pictureTag(`project-${i + j}`, p.name, '49%')}</a>`).join('\n  ')}\n</p>`
    );
  }
  const links = config.links;
  const linkRows = [];
  for (let i = 0; i < links.length; i += 4) {
    const chunk = links.slice(i, i + 4);
    linkRows.push(
      `<p align="center">\n  ${chunk.map((l, j) => `<a href="${esc(l.url)}">${pictureTag(`link-${i + j}`, l.label, '23%')}</a>`).join('\n  ')}\n</p>`
    );
  }

  return `<!-- Auto-generated by profile/render.mjs — edit profile/config.json instead -->
<p align="center">
  ${pictureTag('header', `${config.name} — animated GitHub contribution square header`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', 'About me — git log --graph', '100%')}
</p>

<p align="center">
  ${pictureTag('stack', 'Tech stack', '100%')}
</p>

<p align="center">
  ${pictureTag('stats', 'GitHub stats', '49%')}
  ${pictureTag('languages', 'Top languages', '49%')}
</p>

<p align="center">
  ${pictureTag('streak', 'Contribution streak', '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured projects', '100%')}
</p>

${projectRows.join('\n\n')}

${linkRows.join('\n\n')}

<p align="center">
  <a href="https://github.com/${esc(config.username)}/${esc(config.username)}/blob/main/GUIDE.md">${pictureTag('guide', 'How to build this animated GitHub profile README — Full Guide & Prompt', '100%')}</a>
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>

---

<sub>
  <strong>Zain Ali (@usernamezain)</strong> — Senior Frontend Developer, Prompt Engineer, and AI-Assisted Programmer based in ${esc(config.location)} specializing in WebGL, Three.js, React, Next.js, and production AI workflows.
  Visit my portfolio at <a href="https://zaindev.me">zaindev.me</a> or read my technical writing on
  <a href="https://medium.com/@devmughal8">Medium (@devmughal8)</a>,
  <a href="https://zaindev.hashnode.dev">Hashnode (zaindev.hashnode.dev)</a>, and
  <a href="https://dev.to/zainme">DEV.to (zainme)</a>.
  Connect on <a href="https://instagram.com/zainalioffic">Instagram (@zainalioffic)</a>,
  <a href="https://linkedin.com/in/usernamezain">LinkedIn</a>, or email <a href="mailto:devmughal8@gmail.com">devmughal8@gmail.com</a>.
</sub>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    data = { isSample: false, ...JSON.parse(raw) };
  } catch {
    data = getSampleData(config.username);
  }

  const avatarGrid = await loadAvatarGrid(path.join(ROOT, config.avatar || 'profile/avatar.jpg'));
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const themes = ['light', 'dark'];
  let totalFiles = 0;
  for (const theme of themes) {
    const palette = config.colors[theme];

    const outputs = [
      ['header', await renderHeader(config, avatarGrid, palette)],
      ['about', await renderAbout(config, palette)],
      ['stack', await renderStack(config, palette)],
      ['stats', await renderStats(data, palette)],
      ['languages', await renderLanguages(data, palette)],
      ['streak', await renderStreak(data, palette)],
      ['projects-heading', await renderProjectsHeading(palette)],
      ...await Promise.all(
        config.projects.map(async (p, i) => [`project-${i}`, await renderProjectCard(p, i, palette)])
      ),
      ...await Promise.all(
        config.links.map(async (l, i) => [`link-${i}`, await renderLinkCard(l, i, palette)])
      ),
      ['guide', await renderGuideCard(palette)],
      ['guide-banner', await renderGuideBanner(palette)],
      ['footer', await renderFooter(palette)]
    ];

    totalFiles += outputs.length;
    await Promise.all(
      outputs.map(([name, svg]) => fs.writeFile(path.join(CARDS_DIR, `${name}-${theme}.svg`), svg, 'utf8'))
    );
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${totalFiles} SVG cards to profile/cards/ and updated README.md (${data.isSample ? 'sample data' : 'live GitHub data'}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
