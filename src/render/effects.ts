import { Container, Graphics, Text } from 'pixi.js';
import { FONT_PIXEL } from './palette';
import { sparkContext } from './sprites';

interface Particle {
  g: Graphics;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

interface Floater {
  t: Text;
  life: number;
}

/** Additive particle bursts, floating score text and screen shake. Purely visual. */
export class Effects {
  readonly particles = new Container();
  readonly floaters = new Container();
  private readonly live: Particle[] = [];
  private readonly pool: Graphics[] = [];
  private readonly texts: Floater[] = [];
  private shakeTime = 0;
  private shakeAmount = 0;
  reducedMotion = false;
  /** Wave 18: low-end mode spawns fewer particles. */
  particleScale = 1;
  W = 600;

  burst(x: number, y: number, color: number, count = 16, speed = 180): void {
    count = Math.max(1, Math.round(count * this.particleScale));
    for (let i = 0; i < count; i++) {
      const g = this.pool.pop() ?? new Graphics(sparkContext);
      g.blendMode = 'add';
      g.tint = color;
      g.position.set(x, y);
      g.visible = true;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random());
      const life = 0.5 + Math.random() * 0.5;
      this.particles.addChild(g);
      this.live.push({ g, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life });
    }
  }

  float(x: number, y: number, text: string, color: number): void {
    const t = new Text({
      text,
      style: {
        fontFamily: FONT_PIXEL,
        fontSize: 10,
        fill: color,
        stroke: { color: 0x0d0221, width: 3 },
      },
    });
    t.anchor.set(0.5);
    t.position.set(Math.max(t.width / 2 + 6, Math.min(this.W - t.width / 2 - 6, x)), y);
    this.floaters.addChild(t);
    this.texts.push({ t, life: 1.3 });
  }

  shake(amount: number, time = 0.25): void {
    if (this.reducedMotion) return;
    this.shakeAmount = Math.max(this.shakeAmount, amount);
    this.shakeTime = Math.max(this.shakeTime, time);
  }

  /** Current camera offset for screen shake. */
  offset(): [number, number] {
    if (this.shakeTime <= 0) return [0, 0];
    const a = this.shakeAmount * (this.shakeTime / 0.25);
    return [(Math.random() - 0.5) * a, (Math.random() - 0.5) * a];
  }

  update(dt: number): void {
    if (this.shakeTime > 0) this.shakeTime -= dt;
    else this.shakeAmount = 0;

    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.g.visible = false;
        this.particles.removeChild(p.g);
        this.pool.push(p.g);
        this.live.splice(i, 1);
        continue;
      }
      p.vy += 60 * dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.g.alpha = p.life / p.max;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const f = this.texts[i];
      f.life -= dt;
      f.t.y -= 32 * dt;
      f.t.alpha = Math.min(1, f.life * 2);
      if (f.life <= 0) {
        f.t.destroy();
        this.texts.splice(i, 1);
      }
    }
  }

  clear(): void {
    for (const p of this.live) {
      p.g.visible = false;
      this.pool.push(p.g);
    }
    this.live.length = 0;
    this.particles.removeChildren();
    for (const f of this.texts) f.t.destroy();
    this.texts.length = 0;
  }
}
