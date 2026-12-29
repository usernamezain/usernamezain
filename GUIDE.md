<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/guide-banner-dark.svg" />
    <img src="profile/cards/guide-banner-light.svg" alt="Contribution-Square Profile Guide Banner" width="100%" />
  </picture>
</p>

# Build an Animated Contribution-Square GitHub Profile README

A complete guide — **both an interactive AI Agent Prompt and a Simple Manual Method** — to build a self-animating GitHub profile README made of contribution squares, using **[`usernamezain/usernamezain`](https://github.com/usernamezain/usernamezain)** as the working reference implementation.

---

## Reference Architecture (This Repository)

| File | Purpose |
| --- | --- |
| [`profile/config.json`](profile/config.json) | **Single source of truth** for your name, role, location, `about` commits, categorized `stack`, `projects`, `links`, and light/dark `colors`. |
| [`profile/avatar.jpg`](profile/avatar.jpg) | Your portrait photo, cropped to your face and converted into a 40×40 grid of contribution squares. |
| [`profile/fetch.mjs`](profile/fetch.mjs) | Fetches your real GitHub stats, contribution calendar, streaks, and language sizes via GitHub GraphQL (`GITHUB_TOKEN`) into `profile/data/github.json`. Exits cleanly with code `0` if no token is set. |
| [`profile/render.mjs`](profile/render.mjs) | Renders all SVG cards in both `light` and `dark` themes into `profile/cards/` and generates `README.md`. |
| [`profile/lib/avatar.mjs`](profile/lib/avatar.mjs) | Reads `profile/avatar.jpg` with `sharp`, strips plain/studio backgrounds, and maps luminance to 7 shades (flipped between light & dark mode). |
| [`profile/lib/font.mjs`](profile/lib/font.mjs) | Subsets `@fontsource/jetbrains-mono` per card with `subset-font` and embeds it as base64 WOFF2 inside each SVG. |
| [`profile/lib/icons.mjs`](profile/lib/icons.mjs) | Resolves tool & social logos from `simple-icons`, with clean SVG line-icon fallbacks. |
| [`profile/lib/pixel-font.mjs`](profile/lib/pixel-font.mjs) | 5×7 bitmap font for rendering your short name on a contribution-square grid. |
| [`profile/lib/sample-data.mjs`](profile/lib/sample-data.mjs) | Deterministic sample data used until GitHub Actions fetches your real stats. |
| [`profile/preview.mjs`](profile/preview.mjs) | Local HTTP preview server (`http://127.0.0.1:4173/?theme=dark` and `?theme=light`) at GitHub's 896px README width. |
| [`.github/workflows/profile-cards.yml`](.github/workflows/profile-cards.yml) | Daily cron + manual + `profile/**` push workflow (`contents: write`) that fetches real data, re-renders SVGs, and commits only if changed. |

---

## Method 1: Copy-Paste AI Agent Prompt

Create your `<YOUR-USERNAME>/<YOUR-USERNAME>` public repo, clone it, place your photo at `profile/avatar.jpg` (optional — a fallback silhouette works until you add it), and paste this prompt into your AI coding agent (Claude Code, Cursor, Antigravity, Windsurf, etc.).

> **Reference:** You can also point the agent to `https://github.com/usernamezain/usernamezain` as a working example.

```text
Build my GitHub profile README as a stack of animated SVG cards where everything is made of GitHub contribution squares. Use Node.js (ES modules, no framework). Use https://github.com/usernamezain/usernamezain as a structural reference.

STEP 1 — ASK ME QUESTIONS FIRST (do not guess my details)
Before writing code, ask me in one concise batch for:
1. Identity: GitHub username, short header name (up to 8 letters), role/title, and location.
2. About timeline (4 commits, newest first): what I'm building now, this week, shipped recently, and background/writing.
3. Tech stack: my tools/languages (can be grouped into categories, 8 tiles per row).
4. Featured projects: 4–5 repos (repo name, URL, 1-line description, main language, 2–3 tags).
5. Links & SEO backlinks: website, Instagram, GitHub, email, LinkedIn, Medium/Hashnode/DEV.to, and whether to include a crawlable SEO backlink footer in README.md.
6. Animation level:
   - Full (recommended): staggered build + type-in clip-path + subtle text blur reveal + fade-out loop (12s)
   - Minimal: simple opacity fade-in/out only
   - Static: finished cards with no loop
7. Color palette: GitHub Green (#2DA44E / #39D353), Red (#E1141A), Cyan (#00D1FF), or custom hex (build full light & dark palettes from it).
8. Panels to include/skip: Header, About (git log), Stack, Stats, Languages, Streak, Projects, Links, Footer.

STEP 2 — FILES & DEPENDENCIES
- Pin exact versions in package.json and commit package-lock.json: sharp, simple-icons, subset-font, @fontsource/jetbrains-mono.
- profile/config.json: store all my answers + light/dark color palettes so it's the only file I edit later.
- profile/fetch.mjs: query GitHub GraphQL API (GITHUB_TOKEN) for contribution calendar, commits, PRs, issues, stars, repos, followers, and language sizes -> save to profile/data/github.json. If no token is present, print a message and exit 0.
- profile/render.mjs (+ profile/lib/*): render every selected card in light and dark mode into profile/cards/, validate every SVG with sharp, and generate README.md using <picture> with prefers-color-scheme.
- .github/workflows/profile-cards.yml: daily cron, workflow_dispatch, and push to profile/** (excluding profile/cards/** and profile/data/**), permissions: contents: write, using GITHUB_TOKEN.
- .gitignore: node_modules/ and profile/data/.

STEP 3 — GITHUB & PERFORMANCE RULES (NO LAG)
- Cards are loaded as <img>: NO JavaScript, NO external files, NO :hover. Animate only with CSS @keyframes inside each SVG.
- Subset JetBrains Mono per card with subset-font and embed as base64 WOFF2.
- Keep animations 60fps and lag-free:
  - Never apply filter: blur() or scale() to hundreds of tiny grid squares at once. Use opacity-only staggered waves (.av-sq) for the 40x40 avatar grid.
  - Apply clip-path type-in (.type-in) and blur-in/fade-out (.blur-fade / .slide-blur) only to text elements.
  - Stagger elements one-by-one (animation-delay) so builds ripple smoothly without frame spikes.
  - Resting/reduced-motion state (@media (prefers-reduced-motion: reduce)) must show the finished card with no movement.

STEP 4 — CARD SPECS (1280px full width, 630px half width)
1. Header (1280x420): Left = 40x40 face grid from profile/avatar.jpg (7 shades, background stripped to empty squares, shades flipped between light/dark). Right = name in 5x7 pixel font on a random contribution grid that lights up left-to-right with a soft light sweep; role (type-in) and location underneath.
2. About (1280x270): git log --graph panel. Side branch line draws upward strictly between commit nodes (no overflow). Each commit row slides in from the left with blur + grow-up (.slide-blur), clipped so text never collides with dates.
3. Stack (1280px wide): 8 square tiles per row, grouped by category if provided, flipping in one by one with logos (simple-icons + line-icon fallback).
4. Stats (630x310): Commits, PRs, Issues, Stars, Repos as log-scale towers of blocks that drop in, with blur-fade numbers on top.
5. Languages (630x310): 10x10 grid (1 square = 1%), filling square by square, with staggered legend.
6. Streak (1280x260): 52-week contribution graph + longest streak highlighting day by day + Total, Current Streak, Longest Streak with dates.
7. Projects: Heading card (1280x72, squares pop in then title types in) + clickable half-width (630x195) repo cards with description, language dot, and tags.
8. Links: Clickable buttons (295x82, width 23% in rows of 4) — logo pops in, label types in with blur, right dot fades in with a right-to-left swipe.
9. Footer (1280x130): "$ git push origin main" types in, 40 progress squares fill left-to-right, "Everything up-to-date" types in.
- If profile/data/github.json is missing, use deterministic sample data and show a small "Sample data" badge on Stats, Languages, and Streak.

STEP 5 — VERIFY
- Run render, validate every SVG with sharp, and start a local preview server (light & dark at 896px). Do not push until I review.
```

---

## Method 2: Simple Manual Method (Fork / Clone & Customize)

If you want to customize this exact repo manually without an AI agent:

### 1. Clone & Install
```bash
git clone https://github.com/usernamezain/usernamezain.git
cd usernamezain
npm ci
```
*(Requires Node.js 22+.)*

### 2. Replace Your Photo
Save your portrait photo as **`profile/avatar.jpg`** (a clear face on a plain light or studio background works best).
- Background stripping is handled in [`profile/lib/avatar.mjs`](profile/lib/avatar.mjs). If your photo has a colored background that isn't stripped cleanly, adjust the threshold in `loadAvatarGrid()`.

### 3. Edit `profile/config.json` (Only File You Normally Need)
Open [`profile/config.json`](profile/config.json) and update:
- **`username`, `name`, `role`, `location`, `website`** — shown in the Header card and SEO footer. (`name` should be ≤ 8 characters to fit the 5×7 pixel grid.)
- **`about`** — 4 commit objects (`{ "message": "...", "date": "..." }`), newest first.
- **`stack`** — array of category objects (`{ "title": "...", "items": [...] }`) or a flat array of tool names. Icons are mapped in [`profile/lib/icons.mjs`](profile/lib/icons.mjs).
- **`projects`** — list of your repos (`name`, `url`, `description`, `language`, `tags`). Rendered 2 per row at `49%`.
- **`links`** — list of link buttons (`label`, `url`, `icon`). Rendered 4 per row at `23%`.
- **`colors.light` / `colors.dark`** — swap `card`, `border`, `text`, `secondary`, `squares` (5 shades), and `avatarShades` (7 shades) to any palette you like.

### 4. Where to Change Panels or Animations (`profile/render.mjs`)
Open [`profile/render.mjs`](profile/render.mjs):
- **Add / remove / reorder panels:** edit `outputs` in `main()` and the HTML layout in `buildReadme(config)`.
- **Change animation speed or style:**
  - Loop duration (`12s`) and keyframes (`popSq`, `fadeSq`, `blurFade`, `typeIn`) live in `wrapSvg()`.
  - `renderAbout()` controls `drawLineUp` and `slideLeftBlur`.
  - `renderLinkCard()` controls `dotSwipe` (right-to-left dot swipe).
  - `renderStack()` controls `flipIn`.
  - `renderStats()` controls `dropIn`.
- **Edit SEO backlinks:** update the `<sub>...</sub>` block at the bottom of `buildReadme(config)`.

### 5. Render, Preview & Push
```bash
npm run fetch     # optional locally (uses GITHUB_TOKEN if set; otherwise uses sample data)
npm run render    # generates all SVGs in profile/cards/ and updates README.md
npm run preview   # opens http://127.0.0.1:4173/?theme=dark and ?theme=light
```

When the preview looks good:
```bash
git add .
git commit -m "New profile README"
git push
```

### 6. Enable Live GitHub Stats (Actions)
1. On GitHub, go to **Settings → Actions → General → Workflow permissions**, select **Read and write permissions**, and save.
2. Open the **Actions** tab and run **Profile cards** (if it didn't start automatically).
3. Once green, `"Sample data"` disappears and your stats update daily at `03:00 UTC`.
4. **Before future local edits:** always run `git pull --rebase` first so your branch includes the latest daily Actions commit.
