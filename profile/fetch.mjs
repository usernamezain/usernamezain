import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(DATA_DIR, 'github.json');

const QUERY = `
query($login: String!) {
  user(login: $login) {
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  let longest = { length: 0, start: null, end: null };
  let run = { length: 0, start: null, end: null };

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (run.length === 0) run.start = d.date;
      run.length += 1;
      run.end = d.date;
      if (run.length > longest.length) {
        longest = { ...run };
      }
    } else {
      run = { length: 0, start: null, end: null };
    }
  }

  let current = { length: 0, start: null, end: null };
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.contributionCount > 0) {
      if (current.length === 0) current.end = d.date;
      current.length += 1;
      current.start = d.date;
    } else if (i === days.length - 1) {
      // Allow today to have 0 contributions if yesterday had contributions
      continue;
    } else {
      break;
    }
  }

  return { current, longest };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN found; skipping GitHub API fetch. Sample data will be used.');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'usernamezain-profile-cards'
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username } })
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found`);
  }

  const cc = user.contributionsCollection;
  const calendar = cc.contributionCalendar;
  const streaks = computeStreaks(calendar.weeks);

  const repoNodes = user.repositories.nodes || [];
  const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  const langTotals = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langTotals.get(name) || { name, color: edge.node.color || '#39D353', size: 0 };
      prev.size += edge.size || 0;
      langTotals.set(name, prev);
    }
  }

  const totalBytes = [...langTotals.values()].reduce((s, l) => s + l.size, 0);
  const languages = [...langTotals.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: totalBytes > 0 ? (l.size / totalBytes) * 100 : 0
    }));

  const output = {
    fetchedAt: new Date().toISOString(),
    username,
    stats: {
      commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
      prs: cc.totalPullRequestContributions || 0,
      issues: cc.totalIssueContributions || 0,
      stars,
      repos: user.repositories.totalCount || 0,
      followers: user.followers?.totalCount || 0
    },
    calendar: {
      totalContributions: calendar.totalContributions || 0,
      weeks: calendar.weeks || [],
      currentStreak: streaks.current,
      longestStreak: streaks.longest
    },
    languages
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`Saved GitHub data for @${username} to ${path.relative(ROOT, OUT_PATH)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
