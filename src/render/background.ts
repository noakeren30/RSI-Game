import { Container, Graphics, GraphicsContext } from 'pixi.js';
import { mix, PAL } from './palette';

interface Star {
  g: Graphics;
  x: number;
  y: number;
  z: number;
}

/** Synthwave sky: gradient bands, twinkling stars, a striped sun and a scrolling neon grid. */
export class Background {
  readonly root = new Container();
  private readonly sky = new Graphics();
  private readonly sun = new Graphics();
  private readonly grid = new Graphics();
  private readonly starLayer = new Container();
  private readonly stars: Star[] = [];
  private offset = 0;
  private W = 1;
  private H = 1;

  constructor() {
    this.root.addChild(this.sky, this.starLayer, this.sun, this.grid);
    const sizes = [1, 2, 3].map((s) => new GraphicsContext().rect(0, 0, s, s).fill(PAL.white));
    for (let i = 0; i < 110; i++) {
      const z = Math.random() * 0.8 + 0.2;
      const g = new Graphics(sizes[Math.min(2, Math.floor(z * 3))]);
      this.starLayer.addChild(g);
      this.stars.push({ g, x: Math.random(), y: Math.random(), z });
    }
  }

  private get horizon(): number {
    return this.H * 0.7;
  }

  resize(W: number, H: number): void {
    this.W = W;
    this.H = H;
    const hy = this.horizon;

    this.sky.clear();
    const bands = 14;
    for (let i = 0; i < bands; i++) {
      this.sky
        .rect(0, (hy / bands) * i, W, hy / bands + 1)
        .fill(mix(PAL.night, PAL.dusk, i / (bands - 1)));
    }
    this.sky.rect(0, hy, W, H - hy).fill(PAL.floor);

    // Striped sun sitting on the horizon.
    this.sun.clear();
    const r = Math.min(W * 0.22, 120);
    for (let y = -r; y < 0; y += 2) {
      const t = (y + r) / r; // 0 at the top of the sun, 1 at the horizon
      // Classic synthwave stripes: gaps start halfway down and widen toward the horizon.
      if (t > 0.45 && (y + r) % 10 < (t - 0.45) * 14) continue;
      const hw = Math.sqrt(r * r - y * y);
      this.sun.rect(W / 2 - hw, hy + y, hw * 2, 2).fill(mix(PAL.yellow, PAL.magenta, t));
    }
    this.sun.alpha = 0.5;
  }

  update(dt: number, speed: number): void {
    const hy = this.horizon;
    for (const s of this.stars) {
      s.y += dt * 0.02 * s.z * speed;
      if (s.y > 1) s.y -= 1;
      s.g.position.set(s.x * this.W, s.y * hy);
      s.g.alpha = s.z * (0.55 + 0.25 * Math.sin(s.x * 50 + s.y * 9 + performance.now() / 600));
    }

    this.offset = (this.offset + dt * 0.35 * speed) % 1;
    const g = this.grid.clear();
    const W = this.W;
    const depth = this.H - hy;
    const lines = 10;
    for (let k = 0; k < lines; k++) {
      const p = (k + this.offset) / lines;
      const y = hy + depth * p * p;
      g.moveTo(0, y).lineTo(W, y);
    }
    for (let i = -8; i <= 8; i++) {
      g.moveTo(W / 2 + i * (W / 40), hy).lineTo(W / 2 + i * (W / 5), this.H);
    }
    g.stroke({ width: 1.5, color: PAL.magenta, alpha: 0.35 });
    g.moveTo(0, hy).lineTo(W, hy).stroke({ width: 2, color: PAL.magenta, alpha: 0.7 });
  }
}
