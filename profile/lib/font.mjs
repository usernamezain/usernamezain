import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const fontDir = path.dirname(require.resolve('@fontsource/jetbrains-mono/package.json'));
const REGULAR_PATH = path.join(fontDir, 'files', 'jetbrains-mono-latin-400-normal.woff2');
const BOLD_PATH = path.join(fontDir, 'files', 'jetbrains-mono-latin-700-normal.woff2');

let regularBuf = null;
let boldBuf = null;

async function loadFonts() {
  if (!regularBuf) regularBuf = await fs.readFile(REGULAR_PATH);
  if (!boldBuf) boldBuf = await fs.readFile(BOLD_PATH);
}

export async function buildFontCss(text) {
  await loadFonts();
  const uniqueChars = [...new Set((text + ' 0123456789.,:-+->/()%').split(''))].join('');
  const [subReg, subBold] = await Promise.all([
    subsetFont(regularBuf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(boldBuf, uniqueChars, { targetFormat: 'woff2' })
  ]);

  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${subReg.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${subBold.toString('base64')}) format('woff2');
    }
  `;
}
