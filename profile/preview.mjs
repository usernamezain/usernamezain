import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARDS_DIR = path.join(__dirname, 'cards');
const PORT = 4173;

function buildHtml(theme) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#0d1117' : '#ffffff';
  const text = isDark ? '#e6edf3' : '#1f2328';
  const muted = isDark ? '#8b949e' : '#656d76';
  const border = isDark ? '#30363d' : '#d0d7de';
  const card = (name, width) =>
    `<img src="/cards/${name}-${theme}.svg" alt="${name}" style="width:${width};height:auto;display:inline-block;vertical-align:top;" />`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Profile Cards Preview (${theme})</title>
  <style>
    body { margin: 0; padding: 24px; background: ${bg}; color: ${text}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    .bar { max-width: 896px; margin: 0 auto 20px; display: flex; justify-content: space-between; align-items: center; padding-bottom: 12px; border-bottom: 1px solid ${border}; }
    .tabs a { color: ${text}; text-decoration: none; padding: 6px 14px; border: 1px solid ${border}; border-radius: 6px; margin-left: 8px; font-size: 13px; }
    .tabs a.active { background: #238636; color: #fff; border-color: #238636; }
    .readme { max-width: 896px; margin: 0 auto; }
    .row { text-align: center; margin-bottom: 12px; display: flex; justify-content: center; gap: 1.5%; flex-wrap: wrap; }
    .note { color: ${muted}; font-size: 13px; }
  </style>
</head>
<body>
  <div class="bar">
    <div><strong>GitHub README Preview</strong> <span class="note">(${theme} mode · 896px)</span></div>
    <div class="tabs">
      <a href="/?theme=dark" class="${isDark ? 'active' : ''}">Dark</a>
      <a href="/?theme=light" class="${!isDark ? 'active' : ''}">Light</a>
    </div>
  </div>
  <div class="readme">
    <div class="row">${card('header', '100%')}</div>
    <div class="row">${card('about', '100%')}</div>
    <div class="row">${card('stack', '100%')}</div>
    <div class="row">${card('stats', '49%')}${card('languages', '49%')}</div>
    <div class="row">${card('streak', '100%')}</div>
    <div class="row">${card('projects-heading', '100%')}</div>
    <div class="row">${card('project-0', '49%')}${card('project-1', '49%')}</div>
    <div class="row">${card('project-2', '49%')}${card('project-3', '49%')}</div>
    <div class="row">${card('project-4', '49%')}</div>
    <div class="row">${card('link-0', '23.5%')}${card('link-1', '23.5%')}${card('link-2', '23.5%')}${card('link-3', '23.5%')}</div>
    <div class="row">${card('link-4', '23.5%')}${card('link-5', '23.5%')}${card('link-6', '23.5%')}${card('link-7', '23.5%')}</div>
    <div class="row">${card('guide', '100%')}</div>
    <div class="row">${card('footer', '100%')}</div>
  </div>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  if (url.pathname.startsWith('/cards/')) {
    const fileName = path.basename(url.pathname);
    try {
      const svg = await fs.readFile(path.join(CARDS_DIR, fileName));
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(svg);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
    return;
  }

  const theme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(buildHtml(theme));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}/?theme=dark`);
});
