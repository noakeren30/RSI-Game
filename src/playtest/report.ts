import type { RunRecord, Session } from './recorder';

/** Headline numbers for one run, used by the dev stats overlay and the report. */
const rate = (xs: { correct: boolean }[]) =>
  xs.length ? xs.filter((x) => x.correct).length / xs.length : null;

export function runStats(r: RunRecord) {
  const threats = r.threatsBlocked + r.threatsMissed;
  const cards = threats + r.safeApproved + r.safeBlocked;
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  return {
    accuracy: r.shots ? r.hits / r.shots : null,
    correctCalls: cards ? (r.threatsBlocked + r.safeApproved) / cards : null,
    blockRate: threats ? r.threatsBlocked / threats : null,
    avgDecision: avg(r.decisionTimes),
    avgLesson: avg(r.lessonSeconds),
    livesLost: r.livesLost.drone + r.livesLost.boss + r.livesLost.blockedSafe,
  };
}

const pct = (n: number | null) => (n === null ? '–' : `${Math.round(n * 100)}%`);
const sec = (n: number | null) => (n === null ? '–' : `${n.toFixed(1)} s`);

/** A Markdown report for docs/playtests, with one row per run. */
export function sessionReport(s: Session): string {
  const rows = s.runs.map((r, i) => {
    const st = runStats(r);
    const lost = `${r.livesLost.drone} drone / ${r.livesLost.boss} boss / ${r.livesLost.blockedSafe} safe card`;
    return `| ${i + 1} | ${r.difficulty} | ${Math.round(r.seconds)} s | ${r.wave} | ${r.score} | ${pct(st.accuracy)} | ${pct(st.correctCalls)} | ${pct(st.blockRate)} | ${sec(st.avgDecision)} | ${lost} | ${r.bossesBeaten} | ${r.quizRight}/${r.quizRight + r.quizWrong} | ${sec(st.avgLesson)} | ${r.endedBy ?? 'playing'} |`;
  });
  const mistakes = new Map<string, number>();
  for (const r of s.runs)
    for (const m of r.mistakes) mistakes.set(m.id, (mistakes.get(m.id) ?? 0) + 1);
  const top = [...mistakes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return [
    `### Session ${s.startedAt.slice(0, 16).replace('T', ' ')}`,
    '',
    `Frame rate: ${s.fps ? `${s.fps.avg} fps average, ${s.fps.min} lowest` : 'not measured'}`,
    '',
    '| Run | Mode | Time | Wave | Score | Accuracy | Right calls | Threats blocked | Decision time | Lives lost to | Bosses | Debrief | Lesson reading | Ended by |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
    `Most-missed cards: ${top.length ? top.map(([id, n]) => `${id} (${n})`).join(', ') : 'none'}`,
    '',
    scannerLine(s),
    '',
    powerLine(s),
    '',
  ].join('\n');
}

/** Wave 4 metric: how often tricky (scan-only) cards were scanned, and accuracy with and without. */
function scannerLine(s: Session): string {
  const all = s.runs.flatMap((r) => r.tricky);
  const scans = s.runs.reduce((n, r) => n + r.scans, 0);
  if (!all.length)
    return `Scanner: ${scans} scans. No scan-only cards seen yet (they start in sector 4).`;
  const scanned = all.filter((x) => x.scanned);
  const unscanned = all.filter((x) => !x.scanned);
  return `Scanner: ${scans} scans. Scan-only cards: ${all.length} seen, ${pct(scanned.length / all.length)} scanned. Right calls when scanned ${pct(rate(scanned))}, when not ${pct(rate(unscanned))}.`;
}

/** Wave 5 metric: which power-ups were caught, and how many capsules were missed. */
function powerLine(s: Session): string {
  const caught: Record<string, number> = {};
  let missed = 0;
  for (const r of s.runs) {
    for (const [k, n] of Object.entries(r.powerUps ?? {})) caught[k] = (caught[k] ?? 0) + n;
    missed += r.capsulesMissed ?? 0;
  }
  const list = Object.entries(caught).map(([k, n]) => `${k} ${n}`);
  return `Power-ups caught: ${list.length ? list.join(', ') : 'none'}. Capsules missed: ${missed}.`;
}
