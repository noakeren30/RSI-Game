import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { bossRadii } from '../game/boss/boss';
import { POWERS, type PowerKind } from '../game/powerups';
import type { World } from '../game/world';
import { multiplier } from '../game/combo';
import { pixelArt } from './pixelart';
import { FONT_PIXEL, hex, mix, PAL } from './palette';

const pixel = (size: number, fill: number) => ({ fontFamily: FONT_PIXEL, fontSize: size, fill });

/** Arcade heads-up display: 1UP, HI-SCORE, lives, sector, takeover meter, banners, boss bar. */
export class Hud {
  readonly root = new Container();
  private readonly backing = new Graphics();
  private readonly oneUpLabel = new Text({ text: '1UP', style: pixel(10, PAL.magenta) });
  private readonly score = new Text({ text: '0', style: pixel(12, PAL.ink) });
  private readonly hiLabel = new Text({ text: 'HI-SCORE', style: pixel(10, PAL.magenta) });
  private readonly hi = new Text({ text: '0', style: pixel(12, PAL.ink) });
  private readonly sector = new Text({ text: '', style: pixel(8, PAL.cyan) });
  private readonly lives = new Graphics();
  private readonly livesCount = new Text({ text: '', style: pixel(10, PAL.cyan) });
  private readonly meter = new Graphics();
  private readonly scanBar = new Graphics();
  /** Active power-ups: icon + timer ring, top-right under the lives. */
  private readonly powerRow = new Container();
  private readonly powerIcons = new Map<string, { root: Container; ring: Graphics }>();
  private readonly scanLabel = new Text({ text: 'SCAN', style: pixel(8, 0x7dff6a) });
  private readonly meterLabel = new Text({ text: 'TAKEOVER', style: pixel(8, PAL.magenta) });
  private readonly bannerBig = new Text({ text: '', style: pixel(26, PAL.yellow) });
  private readonly bannerSmall = new Text({ text: '', style: pixel(10, PAL.magenta) });
  private readonly bossBar = new Graphics();
  private readonly bossName = new Text({ text: '', style: pixel(8, PAL.ink) });
  /** Log Wiper: black boxes over the monitoring. */
  private readonly wipe = new Graphics();
  private readonly wipeText = new Text({ text: 'LOGS DELETED', style: pixel(8, 0x9a9a9a) });
  private readonly wipeText2 = new Text({ text: 'LOGS DELETED', style: pixel(8, 0x9a9a9a) });
  /** Ransomware: a warning while the gun is locked. */
  private readonly lockText = new Text({ text: '', style: pixel(9, 0xff6c11) });
  /** Wave 13: the combo multiplier under the score. */
  private readonly comboText = new Text({ text: '', style: pixel(9, PAL.yellow) });
  private lastLives = -1;
  private lastW = -1;
  private lastBackingW = -1;

  constructor() {
    this.hiLabel.anchor.set(0.5, 0);
    this.hi.anchor.set(0.5, 0);
    this.bannerBig.anchor.set(0.5);
    this.bannerSmall.anchor.set(0.5);
    this.bossName.anchor.set(0.5, 0);
    this.livesCount.anchor.set(1, 0);
    this.lockText.anchor.set(0.5, 0);
    for (const t of [this.bannerBig, this.bannerSmall]) {
      t.style.stroke = { color: PAL.night, width: 4 };
      t.style.align = 'center';
    }
    this.root.addChild(
      this.backing,
      this.oneUpLabel,
      this.score,
      this.hiLabel,
      this.hi,
      this.sector,
      this.lives,
      this.livesCount,
      this.meterLabel,
      this.meter,
      this.scanLabel,
      this.scanBar,
      this.powerRow,
      this.bossBar,
      this.bossName,
      this.wipe,
      this.wipeText,
      this.wipeText2,
      this.lockText,
      this.comboText,
      this.bannerBig,
      this.bannerSmall,
    );
  }

  update(w: World, hiScore: number, t: number): void {
    const W = w.W;
    const H = w.H;
    // Dark fade behind the top HUD so text reads over cards and stars.
    if (W !== this.lastBackingW) {
      this.lastBackingW = W;
      this.backing.clear();
      for (let i = 0; i < 8; i++)
        this.backing.rect(0, i * 8, W, 8).fill({ color: PAL.night, alpha: 0.6 * (1 - i / 8) });
    }
    this.oneUpLabel.position.set(12, 10);
    this.oneUpLabel.alpha = Math.floor(t * 2) % 2 ? 1 : 0.35; // classic blinking 1UP
    this.score.text = String(w.score).padStart(6, '0');
    this.score.position.set(12, 24);
    this.hiLabel.position.set(W / 2, 10);
    this.hi.text = String(Math.max(hiScore, w.score)).padStart(6, '0');
    this.hi.position.set(W / 2, 24);
    this.sector.text = w.training
      ? 'TRAINING SIMULATION'
      : `LVL ${w.sector.level} ${w.sector.name.toUpperCase()}  W${w.wave}`;
    this.sector.position.set(12, 44);

    // Up to 3 ship icons; more lives show as one icon plus "x6" so it never reaches HI-SCORE.
    if (w.lives !== this.lastLives || W !== this.lastW) {
      this.lastLives = w.lives;
      this.lastW = W;
      const g = this.lives.clear();
      const icons = w.lives > 3 ? 1 : Math.max(0, w.lives);
      for (let i = 0; i < icons; i++) {
        const x = W - 18 - i * 22;
        g.poly([x, 12, x + 8, 26, x, 23, x - 8, 26]).fill(PAL.cyan);
      }
      this.livesCount.visible = w.lives > 3;
      this.livesCount.text = `x${w.lives}`;
      this.livesCount.position.set(W - 32, 15);
    }

    // Takeover meter, bottom-left: fills from cyan to red as NEUROTRON gains control.
    const mw = Math.min(120, W * 0.3);

    // Power-up timers.
    const active: [PowerKind, number][] = [];
    if (w.powers.rapid > 0) active.push(['rapid', w.powers.rapid / POWERS.rapid.seconds]);
    if (w.powers.power > 0) active.push(['power', w.powers.power / POWERS.power.seconds]);
    if (w.powers.hitl > 0) active.push(['hitl', w.powers.hitl / POWERS.hitl.seconds]);
    if (w.powers.bubble) active.push(['bubble', 1]);
    for (const [k, v] of this.powerIcons) v.root.visible = active.some(([a]) => a === k);
    active.forEach(([kind, frac], i) => {
      let v = this.powerIcons.get(kind);
      if (!v) {
        const root = new Container();
        const icon = new Sprite(pixelArt().icons[kind]);
        icon.anchor.set(0.5);
        icon.scale.set(2);
        const ring = new Graphics();
        root.addChild(ring, icon);
        this.powerRow.addChild(root);
        v = { root, ring };
        this.powerIcons.set(kind, v);
      }
      v.root.position.set(W - 22 - i * 32, 52);
      const c = POWERS[kind].colour;
      const blink = frac < 0.25 && Math.floor(t * 8) % 2 === 0;
      v.ring
        .clear()
        .circle(0, 0, 13)
        .fill({ color: 0x0d0221, alpha: 0.85 })
        .circle(0, 0, 13)
        .stroke({ width: 1, color: c, alpha: 0.3 })
        .arc(0, 0, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac)
        .stroke({ width: 3, color: blink ? 0xffffff : c });
    });

    // Scanner energy, just above it.
    const e = w.player.energy;
    this.scanLabel.position.set(12, H - 50);
    this.scanLabel.alpha = w.player.scanning && Math.floor(t * 8) % 2 ? 0.4 : 1;
    this.scanBar
      .clear()
      .rect(12, H - 38, mw, 5)
      .fill(0x0f2a14)
      .rect(12, H - 38, mw * e, 5)
      .fill({ color: 0x7dff6a, alpha: e < 1 && !w.player.scanning ? 0.6 : 1 });
    this.meterLabel.position.set(12, H - 26);
    const pct = w.takeover / 100;
    const danger = pct >= 0.5 && Math.floor(t * 4) % 2 === 0;
    this.meter
      .clear()
      .rect(12, H - 14, mw, 7)
      .fill(0x2a1458)
      .rect(12, H - 14, mw, 7)
      .stroke({ width: 1, color: PAL.magenta, alpha: 0.6 });
    if (pct > 0)
      this.meter
        .rect(12, H - 14, mw * pct, 7)
        .fill(danger ? PAL.white : mix(PAL.cyan, 0xff1f1f, pct));
    this.meterLabel.style.fill = pct >= 0.75 ? 0xff1f1f : PAL.magenta;

    // Wave banner.
    const showBanner = w.banner > 0;
    this.bannerBig.visible = this.bannerSmall.visible = showBanner;
    if (showBanner) {
      const a = Math.min(1, w.banner);
      this.bannerBig.text = w.training ? 'TRAINING' : `WAVE ${w.wave}`;
      this.bannerBig.position.set(W / 2, H * 0.34);
      this.bannerSmall.text = w.training
        ? 'SIMULATION ONLINE\nNOTHING HERE IS REAL'
        : `NEUROTRON v${w.sector.level} ONLINE\n${w.sector.name.toUpperCase()}`;
      this.bannerSmall.position.set(W / 2, H * 0.34 + 46);
      this.bannerBig.alpha = this.bannerSmall.alpha = a;
    }

    // Boss health bar.
    const b = w.boss;
    this.bossBar.visible = this.bossName.visible = !!b;
    if (b) {
      const bw = Math.min(W - 40, 360);
      const bx = (W - bw) / 2;
      const color = b.exposed > 0 ? PAL.yellow : hex(b.def.colour);
      this.bossBar.clear().rect(bx, 62, bw, 8).fill(0x2a1458);
      if (b.hp > 0) this.bossBar.rect(bx, 62, Math.max(4, (bw * b.hp) / b.max), 8).fill(color);
      this.bossBar.rect(bx, 62, bw, 8).stroke({ width: 1, color: PAL.ink, alpha: 0.5 });
      this.bossName.text = `${b.def.name}${b.exposed > 0 ? ' - ARMOUR CRACKED!' : ''}`;
      this.bossName.position.set(W / 2, 76);
      // Keep the name clear of the boss body.
      this.bossName.visible = b.y - bossRadii(W)[1] > 90 || b.y < 0;
    }
  }

  /** Status effects drawn over the HUD: the Log Wiper blackout and the ransomware warning. */
  status(w: World, t: number): void {
    const wiped = w.agents.some((a) => a.kind === 'wiper' && a.arrived);
    this.wipe.clear();
    this.wipeText.visible = this.wipeText2.visible = wiped;
    if (wiped) {
      const glitch = Math.floor(t * 10) % 7 === 0 ? 3 : 0;
      // Score, top-left; scanner and takeover meter, bottom-left.
      this.wipe
        .rect(4 + glitch, 4, 150, 46)
        .fill(0x000000)
        .rect(4, w.H - 66, 150, 60)
        .fill(0x000000);
      for (let i = 0; i < 6; i++) {
        const y = (t * 80 + i * 17) % 46;
        this.wipe.rect(4, 4 + y, 150, 1).fill({ color: 0x333333 });
      }
      this.wipeText.position.set(14, 20);
      this.wipeText2.position.set(14, w.H - 42);
    }
    const mult = multiplier(w.combo);
    this.comboText.visible = mult > 1;
    if (mult > 1) {
      this.comboText.text = `x${mult} COMBO ${w.combo}`;
      this.comboText.position.set(12, 54);
      this.comboText.scale.set(1 + Math.max(0, Math.sin(t * 6)) * 0.06);
    }
    this.lockText.visible = w.gunLock > 0;
    if (w.gunLock > 0) {
      this.lockText.text = `GUN LOCKED! SHOOT THE KEY  ${Math.ceil(w.gunLock)}`;
      this.lockText.position.set(w.W / 2, 74);
      this.lockText.alpha = Math.floor(t * 4) % 2 ? 1 : 0.55;
    }
  }
}
