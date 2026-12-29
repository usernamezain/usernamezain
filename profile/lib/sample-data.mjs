export function getSampleData(username) {
  const weeks = [];
  const endDate = new Date('2026-12-29T00:00:00Z');
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 52 * 7 + 1);

  let totalContributions = 0;
  let longest = { length: 0, start: null, end: null };
  let run = { length: 0, start: null, end: null };

  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const cur = new Date(startDate);
      cur.setUTCDate(cur.getUTCDate() + w * 7 + d);
      const iso = cur.toISOString().slice(0, 10);

      // Deterministic activity pattern with a clear 19-day longest streak around weeks 30-32
      const inPeak = w >= 30 && w <= 32 && !(w === 30 && d < 2);
      const inRecent = w >= 50 && d <= 5;
      const hash = ((w * 37 + d * 13 + 7) % 11);
      let count = 0;
      if (inPeak) count = 4 + (hash % 7);
      else if (inRecent) count = 2 + (hash % 5);
      else if (hash >= 4) count = (hash - 3) * 2;

      totalContributions += count;
      const level =
        count === 0
          ? 'NONE'
          : count <= 2
            ? 'FIRST_QUARTILE'
            : count <= 5
              ? 'SECOND_QUARTILE'
              : count <= 8
                ? 'THIRD_QUARTILE'
                : 'FOURTH_QUARTILE';

      contributionDays.push({ date: iso, contributionCount: count, contributionLevel: level });

      if (count > 0) {
        if (run.length === 0) run.start = iso;
        run.length += 1;
        run.end = iso;
        if (run.length > longest.length) longest = { ...run };
      } else {
        run = { length: 0, start: null, end: null };
      }
    }
    weeks.push({ contributionDays });
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 642,
      prs: 38,
      issues: 19,
      stars: 84,
      repos: 24,
      followers: 42
    },
    calendar: {
      totalContributions,
      weeks,
      currentStreak: { length: 6, start: '2026-12-23', end: '2026-12-28' },
      longestStreak: longest
    },
    languages: [
      { name: 'TypeScript', color: '#3178c6', percent: 44 },
      { name: 'JavaScript', color: '#f1e05a', percent: 26 },
      { name: 'CSS', color: '#563d7c', percent: 14 },
      { name: 'GLSL', color: '#5686a5', percent: 9 },
      { name: 'HTML', color: '#e34c26', percent: 7 }
    ]
  };
}
