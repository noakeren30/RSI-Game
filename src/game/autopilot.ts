import { FEEL } from './feel';
import type { Input } from './game';
import { popupClose, wormSegments } from './malware';
import type { MessageShip, World } from './world';

/**
 * A simple AI pilot for the arcade attract mode (and for soak tests).
 * It reads the answer key, so it plays well: it blocks threats, lets safe cards
 * through, pops drones, dodges, and fights bosses. It holds fire while a safe card
 * is in its line of fire or about to appear (a stray bullet can still, rarely, hit one).
 */
export function autopilot(w: World): Input {
  const p = w.player;
  const above = (s: MessageShip) => s.y + s.h + 24 < p.y && s.y + s.h > -20;
  const inColumn = (x: number, s: MessageShip) => Math.abs(x - s.x) < s.w / 2 + 16;
  const safeInColumn = (x: number) => w.ships.some((s) => !s.msg.threat && inColumn(x, s));

  let targetX: number | null = null;

  // Wave 16: a permission gate is coming: get under the right half.
  const g = w.gate;
  if (g && g.y > p.y - 260) {
    const allowLeft = g.allowLeft;
    const left = g.prompt.allow === allowLeft;
    targetX = left ? w.W * 0.25 : w.W * 0.75;
  }

  // 0. A pop-up ad blocks our shots: close it first.
  const popup = w.popups[0];
  const closeX = popup ? popupClose(popup).x : null;
  if (targetX === null && closeX !== null && !safeInColumn(closeX)) targetX = closeX;
  // A locked gun: go for the key orb.
  const key = w.keyOrb;
  if (targetX === null && key && !safeInColumn(key.x)) targetX = key.x;

  // 1. The lowest threat card we can hit without a safe card in the way.
  const threats = w.ships.filter((s) => s.msg.threat && above(s)).sort((a, b) => b.y - a.y);
  for (const t of targetX === null ? threats : []) {
    const edge = t.w / 2 - 16;
    const options = [t.x, t.x - edge, t.x + edge, t.x - edge / 2, t.x + edge / 2]
      .filter((x) => x > 24 && x < w.W - 24 && !safeInColumn(x))
      .sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x));
    if (options.length) {
      targetX = options[0];
      break;
    }
  }
  // 2. The boss.
  // Bosses launch a card from their belly every few seconds: hold fire just before,
  // so bullets already in flight can't hit a safe card that appears.
  const cardDue = !!w.boss && !w.ships.length && w.boss.cardTimer < 1;
  if (targetX === null && w.boss && w.boss.dying <= 0 && !safeInColumn(w.boss.x))
    targetX = w.boss.x;
  // 3. The nearest drone.
  if (targetX === null) {
    const drone = w.drones
      .filter((d) => d.y < p.y - 60 && !safeInColumn(d.x))
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (drone) targetX = drone.x;
  }
  const segs = w.worms.flatMap(wormSegments);
  const agents = w.agents.filter((a) => a.y > 0 && a.y < p.y - 60 && !safeInColumn(a.x));
  if (targetX === null && agents.length) targetX = agents.sort((a, b) => b.y - a.y)[0].x;
  if (targetX === null) {
    const seg = segs
      .filter((s) => s.y > 0 && s.y < p.y - 60 && !safeInColumn(s.x))
      .sort((a, b) => b.y - a.y)[0];
    if (seg) targetX = seg.x;
  }

  // Dodge anything about to hit us.
  const threatsToShip = [
    ...w.drones.map((d) => ({ x: d.x, y: d.y, r: d.r + 22 })),
    ...w.shots.map((s) => ({ x: s.x, y: s.y, r: 26 })),
    ...segs.map((s) => ({ x: s.x, y: s.y, r: 32 })),
    ...w.agents
      .filter((a) => a.kind === 'replicator' || a.kind === 'ransom')
      .map((a) => ({ x: a.x, y: a.y, r: 40 })),
  ].filter((o) => o.y < p.y + 10 && o.y > p.y - 130 && Math.abs(o.x - p.x) < o.r);
  if (threatsToShip.length) {
    const o = threatsToShip.sort((a, b) => b.y - a.y)[0];
    let away = o.x > p.x ? -1 : 1;
    if (p.x + away * 60 < 24 || p.x + away * 60 > w.W - 24) away = -away;
    targetX = p.x + away * 80;
  }

  const input: Input = { left: false, right: false, fire: false, pointerX: null };
  if (targetX !== null) {
    const d = targetX - p.x;
    const stopping = (p.vx * p.vx) / (2 * FEEL.brake);
    const headingThere = Math.sign(p.vx) === Math.sign(d);
    if (Math.abs(d) > 6 && !(headingThere && Math.abs(d) <= stopping + 4)) {
      input.left = d < 0;
      input.right = d > 0;
    }
  }
  // Fire only with a clear, useful shot.
  const hasTarget =
    w.ships.some((s) => s.msg.threat && above(s) && inColumn(p.x, s)) ||
    (!!w.boss && w.boss.dying <= 0 && !cardDue && Math.abs(w.boss.x - p.x) < 60) ||
    w.drones.some((d) => d.y < p.y - 40 && Math.abs(d.x - p.x) < d.r + 6) ||
    (closeX !== null && Math.abs(closeX - p.x) < 10) ||
    (!!key && Math.abs(key.x - p.x) < 12) ||
    w.agents.some((a) => a.y > 0 && a.y < p.y - 40 && Math.abs(a.x - p.x) < 14) ||
    segs.some((s) => s.y > 0 && s.y < p.y - 40 && Math.abs(s.x - p.x) < 12);
  // Likewise when a safe card is about to enter: a missed bullet could fly into it.
  const safeDue =
    w.ships.length < 2 && w.queue.length > 0 && !w.queue[0].threat && w.spawnTimer < 1.1;
  input.fire = hasTarget && !safeInColumn(p.x) && !safeDue;
  // Show off the scanner: read scan-only cards before acting on them.
  const unread = w.ships.find(
    (s) =>
      s.msg.scanOnly &&
      !s.revealed &&
      above(s) &&
      inColumn(p.x, s) &&
      p.y - (s.y + s.h) < FEEL.scan.range,
  );
  if (unread && (p.scanning || p.energy > 0.4)) {
    input.scan = true;
    input.fire = false;
  }
  return input;
}
