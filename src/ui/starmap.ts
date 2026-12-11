/**
 * Wave 14: the sector map, an 80s vector star chart. Cleared sectors glow cyan, the
 * next one pulses magenta, and NEUROTRON's core waits at the end.
 */
/** Star positions (0–1): evenly spaced left to right, zig-zagging up and down. */
function spot(i: number, n: number): [number, number] {
  return [0.08 + (0.84 * i) / Math.max(1, n - 1), i % 2 ? 0.68 : 0.32];
}

export function drawStarMap(
  cv: HTMLCanvasElement | null,
  names: readonly string[],
  /** Index of the sector you're heading into. */
  next: number,
  t = 0,
): void {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const W = cv.width;
  const H = cv.height;
  ctx.clearRect(0, 0, W, H);
  // Grid.
  ctx.strokeStyle = 'rgba(5,217,232,0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
  // Background stars (seeded so they don't jump).
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i++) ctx.fillRect(rnd() * W, rnd() * H, 1, 1);

  const pts = names.map((_, i) => {
    const [x, y] = spot(i, names.length);
    return [x * W, y * H] as const;
  });
  // Route.
  ctx.lineWidth = 2;
  for (let i = 1; i < pts.length; i++) {
    ctx.strokeStyle = i <= next ? '#05d9e8' : 'rgba(255,42,109,0.5)';
    ctx.setLineDash(i <= next ? [] : [5, 5]);
    ctx.beginPath();
    ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
    ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Sectors.
  ctx.font = '7px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  pts.forEach(([x, y], i) => {
    const done = i < next;
    const here = i === next;
    const r = here ? 7 + Math.sin(t * 5) * 2 : 5;
    ctx.strokeStyle = done ? '#05d9e8' : here ? '#ff2a6d' : 'rgba(255,255,255,0.45)';
    ctx.fillStyle = done ? '#05d9e8' : here ? '#ff2a6d' : '#0d0221';
    ctx.beginPath();
    // Diamonds for sectors, a star for the final core.
    if (i === pts.length - 1) {
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5 - Math.PI / 2;
        const rr = k % 2 ? r * 0.5 : r * 1.5;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
    } else {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = done ? '#05d9e8' : here ? '#f9c80e' : 'rgba(255,255,255,0.55)';
    // Two short lines, kept inside the chart, on the open side of the star.
    const lines = (done ? '✓ ' : '') + names[i].toUpperCase();
    const rows = lines.split(' ').reduce<string[]>((acc, word) => {
      const last = acc[acc.length - 1];
      if (last && (last + ' ' + word).length <= 9) acc[acc.length - 1] = `${last} ${word}`;
      else acc.push(word);
      return acc;
    }, []);
    const below = y < H / 2;
    rows.forEach((row, k) => {
      const half = ctx.measureText(row).width / 2 + 3;
      const lx = Math.max(half, Math.min(W - half, x));
      const ly = below ? y + 20 + k * 11 : y - 14 - (rows.length - 1 - k) * 11;
      ctx.fillText(row, lx, ly);
    });
  });
}

/** Draws the map and keeps the next sector pulsing until the canvas leaves the page. */
export function mountStarMap(
  cv: HTMLCanvasElement | null,
  names: readonly string[],
  next: number,
): void {
  if (!cv) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = (ms: number) => {
    if (!cv.isConnected) return;
    drawStarMap(cv, names, next, ms / 1000);
    if (!still) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
