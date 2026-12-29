import * as si from 'simple-icons';

const NAME_TO_SLUG = {
  'three.js': 'siThreedotjs',
  threejs: 'siThreedotjs',
  react: 'siReact',
  'next.js': 'siNextdotjs',
  nextjs: 'siNextdotjs',
  typescript: 'siTypescript',
  'vue.js': 'siVuedotjs',
  vuejs: 'siVuedotjs',
  'node.js': 'siNodedotjs',
  nodejs: 'siNodedotjs',
  javascript: 'siJavascript',
  vite: 'siVite',
  html5: 'siHtml5',
  html: 'siHtml5',
  css3: 'siCss3',
  css: 'siCss',
  gsap: 'siGreensock',
  'framer motion': 'siFramer',
  framer: 'siFramer',
  webgl: 'siWebgl',
  graphql: 'siGraphql',
  docker: 'siDocker',
  figma: 'siFigma',
  git: 'siGit',
  tailwind: 'siTailwindcss',
  tailwindcss: 'siTailwindcss',
  python: 'siPython',
  rust: 'siRust',
  go: 'siGo',
  instagram: 'siInstagram',
  github: 'siGithub',
  linkedin: 'siLinkedin',
  gmail: 'siGmail',
  email: 'siGmail',
  vercel: 'siVercel',
  medium: 'siMedium',
  hashnode: 'siHashnode',
  devto: 'siDevdotto',
  'dev.to': 'siDevdotto',
  claude: 'siAnthropic',
  anthropic: 'siAnthropic',
  openai: 'siOpenai',
  chatgpt: 'siOpenai',
  gemini: 'siGooglegemini',
  cursor: 'siCursor',
  'cursor ai': 'siCursor',
  bootstrap: 'siBootstrap',
  astro: 'siAstro',
  express: 'siExpress',
  mongodb: 'siMongodb',
  postgresql: 'siPostgresql',
  mysql: 'siMysql',
  prisma: 'siPrisma',
  supabase: 'siSupabase',
  wordpress: 'siWordpress',
  'headless wordpress': 'siWordpress',
  'custom wp themes': 'siWordpress',
  woocommerce: 'siWoocommerce',
  shopify: 'siShopify',
  'electron.js': 'siElectron',
  electron: 'siElectron',
  'chrome extensions': 'siGooglechrome',
  'discord.js': 'siDiscord',
  copilot: 'siGithubcopilot',
  'replit agent': 'siReplit',
  'v0.dev': 'siVercel',
  'react three fiber': 'siThreedotjs'
};

const LINE_ICONS = {
  'prompt eng': `<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 18h14" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round"/>`,
  mcp: `<circle cx="6" cy="6" r="2.5" fill="none" stroke="COLOR" stroke-width="1.8"/><circle cx="18" cy="6" r="2.5" fill="none" stroke="COLOR" stroke-width="1.8"/><circle cx="12" cy="18" r="2.5" fill="none" stroke="COLOR" stroke-width="1.8"/><line x1="8" y1="7.5" x2="10.8" y2="15.8" stroke="COLOR" stroke-width="1.8"/><line x1="16" y1="7.5" x2="13.2" y2="15.8" stroke="COLOR" stroke-width="1.8"/><line x1="8.5" y1="6" x2="15.5" y2="6" stroke="COLOR" stroke-width="1.8"/>`,
  cursor: `<polygon points="5 3 19 12 12 14 9 21 5 3" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/>`,
  openai: `<circle cx="12" cy="12" r="8" fill="none" stroke="COLOR" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="COLOR" stroke-width="1.8"/>`,
  website: `<circle cx="12" cy="12" r="9" fill="none" stroke="COLOR" stroke-width="1.8"/><line x1="3" y1="12" x2="21" y2="12" fill="none" stroke="COLOR" stroke-width="1.8"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" fill="none" stroke="COLOR" stroke-width="1.8"/>`,
  linkedin: `<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="2" y="9" width="4" height="12" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4" cy="4" r="2" fill="none" stroke="COLOR" stroke-width="1.8"/>`,
  css3: `<path d="M4 3h16l-1.5 14.5L12 20l-6.5-2.5L4 3z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 8h8l-.5 4.5-3.5 1.2-3.5-1.2" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  default: `<polyline points="16 18 22 12 16 6" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><polyline points="8 6 2 12 8 18" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
};

export function getIconInner(name, color) {
  const key = name.trim().toLowerCase();
  const exportName = NAME_TO_SLUG[key];
  const icon = exportName ? si[exportName] : null;

  if (icon?.path) {
    return `<path d="${icon.path}" fill="${color}"/>`;
  }

  return (LINE_ICONS[key] || LINE_ICONS.default).replaceAll('COLOR', color);
}

export function getIconSvg(name, size, color) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}">${getIconInner(name, color)}</svg>`;
}
