import type { Application, Container, Filter } from 'pixi.js';
import { AdvancedBloomFilter, CRTFilter, RGBSplitFilter, ShockwaveFilter } from 'pixi-filters';

/**
 * WebGL post-processing: neon bloom on glowing objects, and a CRT pass over the whole
 * screen (curvature, scanlines, vignette, noise, slight colour split). "Clean screen"
 * turns the CRT pass off; bloom stays because it doesn't flicker or distort.
 */
export class ScreenFx {
  private readonly crt = new CRTFilter({
    curvature: 1.6,
    lineWidth: 1.4,
    lineContrast: 0.18,
    noise: 0.06,
    noiseSize: 1,
    vignetting: 0.45,
    vignettingAlpha: 0.5,
    vignettingBlur: 0.35,
  });
  private readonly split = new RGBSplitFilter({ red: [-1, 0], green: [0, 0], blue: [1, 0] });
  private readonly shocks: { filter: ShockwaveFilter; life: number }[] = [];
  private clean = false;
  private readonly glow: { layer: Container; filter: Filter }[] = [];

  constructor(
    private readonly app: Application,
    glowLayers: Container[],
  ) {
    for (const layer of glowLayers) {
      const filter = new AdvancedBloomFilter({
        threshold: 0.42,
        bloomScale: 0.9,
        brightness: 1,
        blur: 5,
        quality: 4,
      });
      layer.filters = [filter];
      this.glow.push({ layer, filter });
    }
    app.stage.filterArea = app.screen;
    this.apply();
  }

  /** Wave 18: low-end mode drops the bloom glow (the most expensive effect). */
  setLowEnd(on: boolean): void {
    for (const g of this.glow) g.layer.filters = on ? [] : [g.filter];
  }

  setClean(clean: boolean): void {
    this.clean = clean;
    this.apply();
  }

  /** A ripple across the game, for boss deaths. */
  shockwave(x: number, y: number): void {
    if (this.clean) return;
    const filter = new ShockwaveFilter({
      center: { x, y },
      speed: 700,
      amplitude: 22,
      wavelength: 140,
      brightness: 1.25,
      radius: -1,
      time: 0,
    });
    this.shocks.push({ filter, life: 1.1 });
    this.apply();
  }

  update(dt: number): void {
    this.crt.time += dt * 10;
    this.crt.seed = Math.random();
    let changed = false;
    for (let i = this.shocks.length - 1; i >= 0; i--) {
      const s = this.shocks[i];
      s.life -= dt;
      s.filter.time += dt;
      if (s.life <= 0) {
        s.filter.destroy();
        this.shocks.splice(i, 1);
        changed = true;
      }
    }
    if (changed) this.apply();
  }

  private apply(): void {
    const filters: Filter[] = this.shocks.map((s) => s.filter);
    if (!this.clean) filters.push(this.split, this.crt);
    this.app.stage.filters = filters;
  }
}
