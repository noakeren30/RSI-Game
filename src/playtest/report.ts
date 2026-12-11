import type { RunRecord, Session } from './recorder';

/** Headline numbers for one run, used by the dev stats overlay and the report. */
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
  ].join('\n');
}
