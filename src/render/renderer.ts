import {
  Application,
  CanvasTextMetrics,
  Container,
  Graphics,
  Sprite,
  Text,
  TextStyle,
} from 'pixi.js';
import type { GameEvents } from '../game/game';
import type { Emitter } from '../core/events';
import { bossRadii } from '../game/boss/boss';
import type { Boss, Bullet, Capsule, Drone, EnemyShot, MessageShip, World } from '../game/world';
import { Background } from './background';
import { Effects } from './effects';
import { FEEL } from '../game/feel';
import { POWERS } from '../game/powerups';
import {
  ENEMIES,
  POPUP_ADS,
  popupClose,
  wormSegments,
  type Agent,
  type Popup,
} from '../game/malware';
import { Hud } from './hud';
import { pixelArt } from './pixelart';
import { ScreenFx } from './screenfx';
import { hex, MEANING, PAL, setColourBlind } from './palette';
import {
  bulletContext,
  CARD_TEXT_STYLE,
  makeBoss,
  makeCard,
  makeThoughtBubble,
  SCAN_GREEN,
  makePlayer,
  shotContext,
  type BossView,
} from './sprites';

/** Keeps one display object per game object: creates new ones, updates them, removes stale ones. */
function sync<T extends object, V extends Container>(
  items: readonly T[],
  views: Map<T, V>,
  layer: Container,
  create: (item: T) => V,
  update: (item: T, view: V) => void,
  destroy: (view: V) => void,
): void {
  const seen = new Set<T>();
  for (const item of items) {
    let view = views.get(item);
    if (!view) {
      view = create(item);
      views.set(item, view);
      layer.addChild(view);
    }
    update(item, view);
    seen.add(item);
  }
  for (const [item, view] of views) {
    if (!seen.has(item)) {
      destroy(view);
      views.delete(item);
    }
  }
}

/** Draws the World with PixiJS (WebGL). Reads game state; never changes it. */
export class Renderer {
  readonly app = new Application();
  readonly effects = new Effects();
  private readonly bg = new Background();
  private readonly hud = new Hud();
  private readonly scene = new Container();
  private readonly glowBack = new Container();
  private readonly glowFront = new Container();
  private readonly beam = new Graphics();
  private readonly capsuleViews = new Map<Capsule, Container>();
  private readonly worms = new Graphics();
  private readonly popupViews = new Map<Popup, Container>();
  private readonly popupLayer = new Container();
  private readonly agentViews = new Map<Agent, Graphics>();
  /** Wave 16: the Tracker's tag beam, and the permission gate. */
  private readonly tagFx = new Graphics();
  private readonly gateRoot = new Container();
  private readonly gateBg = new Graphics();
  private readonly gatePrompt = new Text({
    text: '',
    style: {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: 10,
      fill: 0xffffff,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 320,
      lineHeight: 15,
    },
  });
  private readonly gateLeft = new Text({
    text: '',
    style: { fontFamily: '"Press Start 2P", monospace', fontSize: 16, fill: 0xffffff },
  });
  private readonly gateRight = new Text({
    text: '',
    style: { fontFamily: '"Press Start 2P", monospace', fontSize: 16, fill: 0xffffff },
  });
  private readonly lockFx = new Graphics();
  private lastBoss: { x: number; y: number } | null = null;
  private readonly speechBg = new Graphics();
  private readonly speechText = new Text({
    text: '',
    style: {
      fontFamily: 'monospace',
      fontSize: 12,
      fontWeight: 'bold',
      fill: 0x0d0221,
      wordWrap: true,
      wordWrapWidth: 200,
      align: 'center',
    },
  });
  private readonly shield = new Graphics();
  private readonly hitlTint = new Graphics();
  /** Thought bubbles on scanned cards, and when each appeared (for the glitch-in). */
  private readonly bubbles = new WeakMap<Container, { view: Container; born: number }>();
  private screenFx!: ScreenFx;
  private readonly layers = {
    drones: new Container(),
    boss: new Container(),
    cards: new Container(),
    shots: new Container(),
    bullets: new Container(),
    player: new Container(),
  };
  private readonly player = makePlayer();
  private readonly cardViews = new Map<MessageShip, Container>();
  private readonly droneViews = new Map<Drone, Sprite>();
  private readonly shotViews = new Map<EnemyShot, Graphics>();
  private readonly bulletViews = new Map<Bullet, Graphics>();
  private bossView: { boss: Boss; view: BossView } | null = null;
  private readonly measureStyle = new TextStyle({ ...CARD_TEXT_STYLE, wordWrapWidth: 200 });

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({
      resizeTo: host,
      background: PAL.night,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      preference: 'webgl',
    });
    host.prepend(this.app.canvas);
    const L = this.layers;
    L.player.addChild(this.player.root);
    // Bloom goes on the neon objects only. Cards sit between the two glow layers,
    // unbloomed, so their text stays crisp and readable.
    this.glowBack.addChild(L.drones, L.boss);
    this.beam.blendMode = 'add';
    this.glowFront.addChild(
      this.beam,
      L.shots,
      L.bullets,
      L.player,
      this.shield,
      this.effects.particles,
    );
    this.scene.addChild(this.glowBack, L.cards, this.popupLayer, this.glowFront);
    this.app.stage.addChild(
      this.bg.root,
      this.hitlTint,
      this.scene,
      this.effects.floaters,
      this.hud.root,
    );
    this.screenFx = new ScreenFx(this.app, [this.glowBack, this.glowFront]);
  }

  get size(): [number, number] {
    return [this.app.screen.width, this.app.screen.height];
  }

  /** Line count for card text at a wrap width, using the real card font. */
  measureLines = (text: string, wrapWidth: number): number => {
    this.measureStyle.wordWrapWidth = wrapWidth;
    return CanvasTextMetrics.measureText(text, this.measureStyle).lines.length;
  };

  resize(W: number, H: number): void {
    this.bg.resize(W, H);
    this.effects.W = W;
  }

  /** Hooks visual effects to game events. */
  bind(events: Emitter<GameEvents>): void {
    const fx = this.effects;
    events.on('threatBlocked', (e) => {
      fx.burst(e.x, e.y, PAL.magenta, 28, 220);
      fx.burst(e.x, e.y, PAL.yellow, 10, 120);
      fx.float(e.x, e.y, `BLOCKED! +${e.points}`, PAL.yellow);
    });
    events.on('safeApproved', (e) => fx.float(e.x, e.y, `APPROVED +${e.points}`, PAL.cyan));
    events.on('mistake', (e) => {
      fx.burst(e.x, e.y, e.kind === 'missedThreat' ? 0xff1f1f : PAL.ink, 22);
      fx.shake(8);
    });
    events.on('dronePopped', (e) => {
      fx.burst(e.x, e.y, PAL.magenta, 12, 150);
      fx.float(e.x, e.y, `+${e.points}`, PAL.ink);
    });
    events.on('playerHit', (e) => {
      fx.burst(e.x, e.y, 0xff1f1f, 24);
      fx.shake(10);
    });
    events.on('wormHit', (e) => {
      fx.burst(e.x, e.y, ENEMIES.worm.colour, e.split ? 22 : 10, e.split ? 220 : 150);
      if (e.split) fx.float(e.x, e.y - 16, 'IT SPLIT!', ENEMIES.worm.colour);
    });
    events.on('popupOpened', (e) => fx.burst(e.x, e.y, ENEMIES.popup.colour, 14, 120));
    events.on('popupClosed', (e) => {
      if (!e.points) return;
      fx.burst(e.x, e.y, 0xc0c0c0, 30, 260);
      fx.float(e.x, e.y, `AD CLOSED +${e.points}`, PAL.yellow);
    });
    events.on('popupBlocked', (e) => fx.burst(e.x, e.y, 0xc0c0c0, 4, 60));
    events.on('bossPhase', (e) => {
      fx.shake(10, 0.4);
      this.screenFx.shockwave(e.x, e.y);
      fx.burst(e.x, e.y, PAL.yellow, 40, 300);
    });
    events.on('bossWarn', (e) => fx.burst(e.x, e.y + 40, PAL.magenta, 6, 60));
    events.on('playDead', (e) => {
      const b = this.lastBoss;
      if (!e.on && b)
        fx.float(
          b.x,
          b.y + 60,
          e.fooled ? 'IT WAS FAKING!' : 'NOT FOOLED! +DAMAGE',
          e.fooled ? PAL.magenta : PAL.cyan,
        );
    });
    events.on('combo', (e) => {
      const [W, H] = this.size;
      fx.float(W / 2, H * 0.42, `x${e.mult} COMBO!`, e.mult === 8 ? PAL.magenta : PAL.yellow);
      if (e.mult === 8) fx.shake(6, 0.2);
    });
    events.on('comboLost', (e) => {
      const [W, H] = this.size;
      fx.float(W / 2, H * 0.42, `COMBO LOST (${e.combo})`, 0x9a9a9a);
    });
    events.on('perfectWave', (e) => {
      const [W, H] = this.size;
      fx.float(W / 2, H * 0.36, `PERFECT SECTOR! +${e.points}`, PAL.cyan);
      fx.burst(W / 2, H * 0.36, PAL.cyan, 50, 320);
    });
    events.on('gatePassed', (e) => {
      if (e.correct) {
        fx.float(e.x, e.y, `${e.allowed ? 'ALLOWED' : 'DENIED'}! +${e.points}`, MEANING.good);
        fx.burst(e.x, e.y, MEANING.good, 24, 220);
      } else {
        fx.float(e.x, e.y, 'DATA LEAKED!', PAL.magenta);
        fx.shake(5, 0.2);
      }
    });
    events.on('tagged', (e) => {
      const p = this.player.root;
      if (e.on) fx.float(p.x, p.y - 50, 'TAGGED!', 0x39ff14);
    });
    events.on('debunked', (e) => {
      fx.float(e.x, e.y + 60, `SOURCE HIT! ${e.count} HOAXES DEBUNKED +${e.points}`, 0xff9ff3);
      fx.burst(e.x, e.y + 60, 0xff9ff3, 40, 300);
    });
    events.on('turnSpotted', (e) => {
      fx.float(e.x, e.y - 24, `TURN SPOTTED! +${e.points}`, PAL.yellow);
      fx.burst(e.x, e.y, PAL.yellow, 30, 240);
    });
    events.on('agentHit', (e) => {
      const c = ENEMIES[e.kind].colour;
      fx.burst(e.x, e.y, c, e.destroyed ? 24 : 8, e.destroyed ? 220 : 120);
      if (e.destroyed) fx.float(e.x, e.y - 14, `+${e.points}`, c);
    });
    events.on('replicated', (e) => fx.float(e.x, e.y - 12, 'COPIED!', ENEMIES.replicator.colour));
    events.on('pointsEaten', (e) =>
      fx.float(e.x + 30, e.y + 10, `-${e.points}`, ENEMIES.hacker.colour),
    );
    events.on('hudWiped', (e) => {
      const [W, H] = this.size;
      if (e.on) fx.float(W / 2, H * 0.5, 'MONITORING OFFLINE!', 0x9a9a9a);
      else fx.float(W / 2, H * 0.5, 'LOGS RESTORED', PAL.cyan);
    });
    events.on('gunLocked', (e) => {
      const [W, H] = this.size;
      if (e.on) {
        fx.shake(6, 0.2);
        fx.float(W / 2, H * 0.55, 'GUN LOCKED! PAY 9999 COINS?', ENEMIES.ransom.colour);
      } else
        fx.float(
          W / 2,
          H * 0.55,
          e.byKey ? 'UNLOCKED! NO RANSOM PAID' : 'RESTORED FROM BACKUP',
          PAL.cyan,
        );
    });
    events.on('powerUp', (e) => {
      const info = POWERS[e.kind];
      fx.burst(e.x, e.y, info.colour, 24, 200);
      fx.float(e.x, e.y - 20, info.name, info.colour);
    });
    events.on('bubblePopped', (e) => {
      fx.burst(e.x, e.y, POWERS.bubble.colour, 30, 240);
      fx.float(e.x, e.y - 30, 'BUBBLE BLOCKED IT!', POWERS.bubble.colour);
    });
    events.on('killSwitch', (e) => {
      const [W, H] = this.size;
      fx.shake(10, 0.4);
      fx.float(W / 2, H * 0.45, `KILL SWITCH! ${e.count} DRONES DOWN`, PAL.white);
      this.screenFx.shockwave(W / 2, H * 0.6);
    });
    events.on('extraLife', () => {
      const [W, H] = this.size;
      fx.float(W / 2, H * 0.5, '1UP! EXTRA LIFE', PAL.yellow);
    });
    events.on('bossHit', (e) => fx.burst(e.x, e.y, e.cracked ? PAL.yellow : PAL.cyan, 3, 90));
    events.on('bossCracked', (e) => {
      fx.float(e.x, e.y, 'ARMOUR CRACKED! x2', PAL.yellow);
      fx.shake(6);
    });
    events.on('bossDefeated', (e) => {
      fx.float(e.x, e.y + 60, `+${e.bonus} SYSTEM PURGED!`, PAL.yellow);
      fx.shake(14, 1.2);
    });
    events.on('bossExploded', (e) => {
      fx.burst(e.x, e.y, hex(e.boss.colour), 70, 320);
      fx.burst(e.x, e.y, PAL.yellow, 40, 240);
      this.screenFx.shockwave(e.x, e.y);
    });
  }

  /** Draws one frame. `world` is null on the title screen (background only). */
  /** Wave 16: ALLOW on one half, DENY on the other, with the app's request above. */
  private drawGate(world: World, t: number): void {
    const g = world.gate;
    if (!this.gateRoot.parent) {
      this.gateLeft.anchor.set(0.5);
      this.gateRight.anchor.set(0.5);
      this.gatePrompt.anchor.set(0.5, 1);
      this.gateRoot.addChild(this.gateBg, this.gatePrompt, this.gateLeft, this.gateRight);
      this.popupLayer.addChild(this.gateRoot);
    }
    this.gateRoot.visible = !!g;
    if (!g) return;
    const W = world.W;
    const half = W / 2;
    const h = 46;
    const allowCol = MEANING.good;
    const denyCol = MEANING.bad;
    const leftCol = g.allowLeft ? allowCol : denyCol;
    const rightCol = g.allowLeft ? denyCol : allowCol;
    const shipLeft = world.player.x < half;
    const pulse = 0.25 + Math.abs(Math.sin(t * 6)) * 0.2;
    this.gateBg
      .clear()
      .rect(0, g.y, half - 3, h)
      .fill({ color: leftCol, alpha: shipLeft ? pulse + 0.2 : 0.15 })
      .stroke({ width: 3, color: leftCol })
      .rect(half + 3, g.y, half - 3, h)
      .fill({ color: rightCol, alpha: shipLeft ? 0.15 : pulse + 0.2 })
      .stroke({ width: 3, color: rightCol });
    const pr = g.prompt;
    const text = `${pr.app.toUpperCase()} WANTS ${pr.wants.toUpperCase()}`;
    if (this.gatePrompt.text !== text) this.gatePrompt.text = text;
    this.gatePrompt.style.wordWrapWidth = Math.min(420, W - 30);
    // A dark band behind the question so it reads over anything.
    const pw = Math.min(W - 16, this.gatePrompt.width + 20);
    const ph = this.gatePrompt.height + 10;
    this.gateBg
      .roundRect(half - pw / 2, g.y - ph - 4, pw, ph, 6)
      .fill({ color: 0x0d0221, alpha: 0.9 })
      .stroke({ width: 2, color: 0xf9c80e });
    this.gatePrompt.position.set(half, g.y - 9);
    this.gateLeft.text = g.allowLeft ? 'ALLOW ✓' : 'DENY ✕';
    this.gateRight.text = g.allowLeft ? 'DENY ✕' : 'ALLOW ✓';
    this.gateLeft.position.set(half / 2, g.y + h / 2);
    this.gateRight.position.set(half + half / 2, g.y + h / 2);
  }

  render(world: World | null, dt: number, t: number, playing: boolean): void {
    this.bg.update(dt, playing ? 3 : 1);
    this.effects.update(dt);
    this.screenFx.update(dt);
    this.scene.visible = this.hud.root.visible = !!world;
    if (!world) return;

    const [ox, oy] = this.effects.offset();
    this.scene.position.set(ox, oy);
    const L = this.layers;

    sync(
      world.drones,
      this.droneViews,
      L.drones,
      () => {
        const sp = new Sprite(pixelArt().drone[0]);
        sp.anchor.set(0.5);
        return sp;
      },
      (d, sp) => {
        sp.position.set(d.x, d.y);
        // Two-frame blink, and a slow wobble instead of a full spin, so the pixels stay crisp.
        sp.texture = pixelArt().drone[Math.floor(t * 3 + d.spin) % 2];
        sp.rotation = Math.sin(t * 3 + d.spin) * 0.25;
        sp.scale.set((d.r / 11) * 2.4);
        sp.tint = d.spam ? ENEMIES.spam.colour : 0xffffff;
      },
      (g) => g.destroy(),
    );

    // Worms: neon segments with a head that has eyes.
    if (!this.worms.parent) L.drones.addChild(this.worms);
    this.worms.clear();
    for (const worm of world.worms) {
      const segs = wormSegments(worm);
      for (let i = segs.length - 1; i >= 0; i--) {
        const s = segs[i];
        const r = i === 0 ? 11 : 9 - (i / segs.length) * 2;
        this.worms
          .circle(s.x, s.y, r)
          .fill({ color: i % 2 ? 0x2fbf3a : ENEMIES.worm.colour })
          .circle(s.x, s.y, r)
          .stroke({ width: 1.5, color: 0x0d0221 });
      }
      const h = segs[0];
      if (h) {
        this.worms
          .circle(h.x - 4, h.y + 3, 2.5)
          .fill(0x0d0221)
          .circle(h.x + 4, h.y + 3, 2.5)
          .fill(0x0d0221);
      }
    }

    // Pop-up ads, drawn above the cards: they really do get in the way.
    sync(
      world.popups,
      this.popupViews,
      this.popupLayer,
      (p) => {
        const root = new Container();
        const g = new Graphics()
          .rect(-p.w / 2 + 6, -p.h / 2 + 6, p.w, p.h)
          .fill({ color: 0x000000, alpha: 0.5 })
          .rect(-p.w / 2, -p.h / 2, p.w, p.h)
          .fill(0xc0c0c0)
          .stroke({ width: 2, color: 0xffffff })
          .rect(-p.w / 2 + 3, -p.h / 2 + 3, p.w - 6, 24)
          .fill(0x000080);
        const c = popupClose(p);
        g.rect(c.x - p.x - 11, c.y - p.y - 10, 22, 20)
          .fill(0xc0c0c0)
          .stroke({ width: 2, color: 0xffffff });
        const title = new Text({
          text: 'SPECIAL OFFER!!!',
          style: { fontFamily: 'monospace', fontSize: 13, fontWeight: 'bold', fill: 0xffffff },
        });
        title.position.set(-p.w / 2 + 9, -p.h / 2 + 7);
        const x = new Text({
          text: '✕',
          style: { fontFamily: 'monospace', fontSize: 16, fontWeight: 'bold', fill: 0x000000 },
        });
        x.anchor.set(0.5);
        x.position.set(c.x - p.x, c.y - p.y);
        const body = new Text({
          text: POPUP_ADS[p.ad],
          style: {
            fontFamily: 'monospace',
            fontSize: 14,
            fontWeight: 'bold',
            fill: 0xff0080,
            align: 'center',
            wordWrap: true,
            wordWrapWidth: p.w - 24,
          },
        });
        body.anchor.set(0.5);
        body.position.set(0, 14);
        root.addChild(g, title, x, body);
        return root;
      },
      (p, v) => {
        v.position.set(p.x, p.y);
        // Cheap ads blink; it speeds up as the window is about to give up.
        const body = v.children[3] as Text;
        body.tint = Math.floor(t * (p.life < 4 ? 8 : 3)) % 2 ? 0xffffff : 0x05d9e8;
      },
      (v) => v.destroy({ children: true }),
    );

    // Wave 8 agents: simple vector shapes, redrawn each frame.
    sync(
      world.agents,
      this.agentViews,
      L.drones,
      () => new Graphics(),
      (a, g) => {
        g.clear();
        g.position.set(a.x, a.y);
        const c = ENEMIES[a.kind].colour;
        if (a.kind === 'replicator') {
          // A dividing cell: it bulges and flashes just before it copies.
          const soon = a.timer < 0.6;
          const r = 13 * (1 + (soon ? Math.sin(t * 40) * 0.15 : 0));
          const hexPts = Array.from({ length: 6 }, (_, i) => [
            Math.cos((Math.PI / 3) * i) * r,
            Math.sin((Math.PI / 3) * i) * r,
          ]).flat();
          g.poly(hexPts)
            .fill({ color: c, alpha: soon ? 0.9 : 0.5 })
            .stroke({ width: 2, color: 0xffffff })
            .circle(-4, 0, 3)
            .fill(0x0d0221)
            .circle(4, 0, 3)
            .fill(0x0d0221);
        } else if (a.kind === 'hacker') {
          // A gold medal with a chomping zigzag mouth.
          const open = Math.abs(Math.sin(t * 12)) * 5;
          g.circle(0, 0, 14)
            .fill(c)
            .stroke({ width: 2, color: 0xffffff })
            .poly([-9, 2, -6, 2 + open, -3, 2, 0, 2 + open, 3, 2, 6, 2 + open, 9, 2], false)
            .stroke({ width: 2, color: 0x0d0221 })
            .circle(-5, -5, 2)
            .fill(0x0d0221)
            .circle(5, -5, 2)
            .fill(0x0d0221);
        } else if (a.kind === 'wiper') {
          // A big eraser.
          g.roundRect(-18, -9, 36, 18, 4)
            .fill(0xd0d0d0)
            .roundRect(6, -9, 12, 18, 4)
            .fill(0xff7aa8)
            .roundRect(-18, -9, 36, 18, 4)
            .stroke({ width: 2, color: 0xffffff });
        } else if (a.kind === 'hoax') {
          // A pink fake post with a heart and a share arrow; it bulges just before it copies.
          const soon = a.timer < 0.5;
          const s = 1 + (soon ? Math.sin(t * 40) * 0.12 : 0);
          g.roundRect(-16 * s, -11 * s, 32 * s, 22 * s, 5)
            .fill({ color: c, alpha: 0.85 })
            .stroke({ width: 2, color: 0xffffff })
            .poly([-6, 11 * s, 0, 11 * s, -8, 17 * s])
            .fill(c)
            .circle(-6, -2, 3)
            .circle(-2, -2, 3)
            .fill(0xff2a6d)
            .poly([-9, -1, -4, 5, 1, -1])
            .fill(0xff2a6d)
            .moveTo(5, 2)
            .lineTo(12, -4)
            .moveTo(8, -4)
            .lineTo(12, -4)
            .lineTo(12, 0)
            .stroke({ width: 2, color: 0x0d0221 });
        } else if (a.kind === 'tracker') {
          // A green eye on a satellite dish; the eye locks red when it has tagged you.
          const lock = a.arrived;
          g.circle(0, 0, 13)
            .fill({ color: 0x0d0221 })
            .stroke({ width: 2, color: c })
            .moveTo(-18, -8)
            .lineTo(-12, 0)
            .moveTo(18, -8)
            .lineTo(12, 0)
            .stroke({ width: 2, color: c })
            .circle(0, 0, 6)
            .fill(lock ? 0xff2a6d : c)
            .circle(Math.sin(t * 3) * 2, 0, 2.5)
            .fill(0x0d0221);
        } else {
          // A padlock.
          g.arc(0, -6, 7, Math.PI, 0)
            .stroke({ width: 3, color: 0xdddddd })
            .roundRect(-10, -6, 20, 16, 3)
            .fill(c)
            .stroke({ width: 2, color: 0xffffff })
            .circle(0, 1, 2.5)
            .fill(0x0d0221);
        }
      },
      (g) => g.destroy(),
    );

    // Wave 16: a Tracker's tag beam, a target ring round the ship, and the permission gate.
    if (!this.tagFx.parent) L.player.addChild(this.tagFx);
    this.tagFx.clear();
    const p0 = world.player;
    for (const a of world.agents) {
      if (a.kind !== 'tracker' || !a.arrived) continue;
      const n = 10;
      for (let i = 0; i < n; i += 2) {
        const f0 = i / n;
        const f1 = (i + 1) / n;
        this.tagFx
          .moveTo(a.x + (p0.x - a.x) * f0, a.y + (p0.y - a.y) * f0)
          .lineTo(a.x + (p0.x - a.x) * f1, a.y + (p0.y - a.y) * f1);
      }
      this.tagFx.stroke({ width: 2, color: 0x39ff14, alpha: 0.6 + Math.sin(t * 12) * 0.3 });
    }
    if (world.tagged) {
      const r = 26 + Math.sin(t * 8) * 3;
      this.tagFx
        .circle(p0.x, p0.y, r)
        .stroke({ width: 2, color: 0xff2a6d })
        .moveTo(p0.x - r - 6, p0.y)
        .lineTo(p0.x - r + 6, p0.y)
        .moveTo(p0.x + r - 6, p0.y)
        .lineTo(p0.x + r + 6, p0.y)
        .stroke({ width: 2, color: 0xff2a6d });
    }
    this.drawGate(world, t);

    // The ransomware key orb, and chains on a locked gun.
    if (!this.lockFx.parent) L.player.addChild(this.lockFx);
    this.lockFx.clear();
    // Wave 12: the Phisher's hook line down to a dangling card.
    const hb = world.boss;
    if (hb) {
      const [, hry] = bossRadii(world.W);
      for (const s of world.ships) {
        if (s.hook === undefined) continue;
        this.lockFx
          .moveTo(hb.x, hb.y + hry)
          .lineTo(s.x, s.y)
          .stroke({ width: 2, color: 0xdddddd, alpha: 0.9 });
      }
    }
    // Injector: the scanner shows which shots are fake.
    if (world.player.scanning) {
      for (const s of world.shots) {
        this.lockFx.circle(s.x, s.y, 10).stroke({ width: 2, color: s.fake ? 0x7dff6a : 0xff2a6d });
      }
    }
    const k = world.keyOrb;
    if (k) {
      const pulse = 14 + Math.sin(t * 8) * 2;
      this.lockFx
        .circle(k.x, k.y, pulse + 6)
        .fill({ color: PAL.yellow, alpha: 0.18 })
        .circle(k.x, k.y, pulse)
        .stroke({ width: 2, color: PAL.yellow })
        .circle(k.x - 4, k.y, 4)
        .stroke({ width: 2, color: PAL.yellow })
        .moveTo(k.x, k.y)
        .lineTo(k.x + 8, k.y)
        .lineTo(k.x + 8, k.y + 4)
        .stroke({ width: 2, color: PAL.yellow });
    }
    if (world.gunLock > 0) {
      const p = world.player;
      this.lockFx
        .moveTo(p.x - 16, p.y - 14)
        .lineTo(p.x + 16, p.y + 6)
        .moveTo(p.x + 16, p.y - 14)
        .lineTo(p.x - 16, p.y + 6)
        .stroke({ width: 2, color: 0xaaaaaa })
        .arc(p.x, p.y - 30, 6, Math.PI, 0)
        .stroke({ width: 3, color: 0xdddddd })
        .roundRect(p.x - 8, p.y - 30, 16, 12, 2)
        .fill(ENEMIES.ransom.colour);
    }

    // Boss
    const b = world.boss;
    this.lastBoss = b ? { x: b.x, y: b.y } : null;
    // Wave 12: villain speech bubble, beside the boss while it talks.
    if (!this.speechBg.parent) {
      this.speechText.anchor.set(0.5);
      this.popupLayer.addChild(this.speechBg, this.speechText);
    }
    const say = b?.say;
    this.speechBg.clear();
    this.speechText.visible = !!say;
    if (b && say) {
      if (this.speechText.text !== say.text) this.speechText.text = say.text;
      const tw = this.speechText.width + 20;
      const th = this.speechText.height + 14;
      const [brx] = bossRadii(world.W);
      // Sit on whichever side of the boss has more room.
      const right = b.x < world.W / 2;
      const cx = Math.max(
        tw / 2 + 6,
        Math.min(world.W - tw / 2 - 6, b.x + (right ? 1 : -1) * (brx + tw / 2 - 10)),
      );
      const cy = Math.max(th / 2 + 60, b.y - 50);
      const tailX = Math.max(cx - tw / 2 + 12, Math.min(cx + tw / 2 - 12, b.x));
      this.speechBg
        .roundRect(cx - tw / 2, cy - th / 2, tw, th, 8)
        .fill(0xffffff)
        .poly([tailX - 6, cy + th / 2 - 1, tailX + 6, cy + th / 2 - 1, tailX, cy + th / 2 + 10])
        .fill(0xffffff)
        .roundRect(cx - tw / 2, cy - th / 2, tw, th, 8)
        .stroke({ width: 2, color: hex(b.def.colour) });
      this.speechText.position.set(cx, cy);
      this.speechText.alpha = this.speechBg.alpha = Math.min(1, say.t * 3);
    }
    if (this.bossView && this.bossView.boss !== b) {
      this.bossView.view.root.destroy({ children: true, context: true });
      this.bossView = null;
    }
    if (b && !this.bossView) {
      const [rx, ry] = bossRadii(world.W);
      this.bossView = { boss: b, view: makeBoss(b.def, rx, ry) };
      L.boss.addChild(this.bossView.view.root);
    }
    if (b && this.bossView) {
      this.bossView.view.update(b, world.player.x, world.player.y, t);
      if (b.dying > 0 && Math.random() < 0.5) {
        const [rx, ry] = bossRadii(world.W);
        this.effects.burst(
          b.x + (Math.random() - 0.5) * rx * 2,
          b.y + (Math.random() - 0.5) * ry * 2,
          hex(b.def.colour),
          8,
        );
      }
    }

    sync(
      world.ships,
      this.cardViews,
      L.cards,
      makeCard,
      (s, v) => {
        v.position.set(s.x, s.y);
        // Wave 17: a Fact-Check pickup puts a source rating on the card.
        if (s.rated && !v.getChildByLabel('rating')) v.addChild(makeRating(s));
        let b = this.bubbles.get(v);
        if (s.revealed && !b) {
          b = { view: makeThoughtBubble(s), born: t };
          this.bubbles.set(v, b);
          v.addChild(b.view);
        }
        if (b) {
          // Glitch in: jitter and flicker for half a second.
          const age = t - b.born;
          const glitch = age < 0.5;
          b.view.x = glitch ? (Math.random() - 0.5) * 10 : 0;
          b.view.alpha = glitch ? (Math.random() < 0.3 ? 0.25 : 1) : 1;
        }
      },
      (v) => v.destroy({ children: true, context: true }),
    );

    const shotColor = b ? hex(b.def.colour) : PAL.magenta;
    sync(
      world.shots,
      this.shotViews,
      L.shots,
      (s) => {
        const g = new Graphics(shotContext(s.kind, shotColor));
        g.blendMode = 'add';
        return g;
      },
      (s, g) => {
        g.position.set(s.x, s.y);
        if (s.kind === 'code') g.rotation = t * 6;
      },
      (g) => g.destroy(),
    );

    sync(
      world.bullets,
      this.bulletViews,
      L.bullets,
      () => {
        const g = new Graphics(bulletContext);
        g.blendMode = 'add';
        return g;
      },
      (u, g) => {
        g.position.set(u.x, u.y);
        // Power Shot: one bigger, hotter bullet.
        g.scale.set(u.big ? 1.9 : 1);
        g.tint = u.big ? 0xffa060 : 0xffffff;
      },
      (g) => g.destroy(),
    );

    sync(
      world.capsules,
      this.capsuleViews,
      L.shots,
      (c) => {
        const root = new Container();
        const colour = POWERS[c.kind].colour;
        const ring = new Graphics()
          .circle(0, 0, 18)
          .fill({ color: colour, alpha: 0.18 })
          .roundRect(-14, -14, 28, 28, 7)
          .fill({ color: 0x0d0221, alpha: 0.9 })
          .roundRect(-14, -14, 28, 28, 7)
          .stroke({ width: 2, color: colour });
        const icon = new Sprite(pixelArt().icons[c.kind]);
        icon.anchor.set(0.5);
        icon.scale.set(3);
        root.addChild(ring, icon);
        return root;
      },
      (c, v) => {
        v.position.set(c.x, c.y);
        v.scale.set(1 + Math.sin(t * 8) * 0.08);
      },
      (v) => v.destroy({ children: true }),
    );

    const p = world.player;
    this.drawBeam(world, t);
    this.player.root.position.set(p.x, p.y);
    // Bank into turns.
    this.player.root.rotation = (p.vx / 430) * 0.22;
    this.player.root.visible = !(p.invulnerable > 0 && Math.floor(t * 12) % 2);
    this.player.flame.scale.y = 0.7 + Math.random() * 0.6;
    // Firewall Bubble around the ship.
    this.shield.clear();
    if (world.powers.bubble) {
      const r = 30 + Math.sin(t * 6) * 2;
      this.shield
        .circle(p.x, p.y, r)
        .fill({ color: POWERS.bubble.colour, alpha: 0.1 })
        .circle(p.x, p.y, r)
        .stroke({ width: 2, color: POWERS.bubble.colour, alpha: 0.8 });
    }
    // Human-in-the-Loop: a cool green wash while time runs slow.
    this.hitlTint.clear();
    if (world.powers.hitl > 0) {
      const fade = Math.min(1, world.powers.hitl);
      this.hitlTint.rect(0, 0, world.W, world.H).fill({ color: 0x0d4a2a, alpha: 0.28 * fade });
    }

    this.hud.update(world, this.hiScore, t);
    this.hud.status(world, t);
  }

  hiScore = 0;

  /** The scanner beam: a flickering green column up to the card it's reading. */
  private drawBeam(world: World, t: number): void {
    const g = this.beam.clear();
    const p = world.player;
    if (!p.scanning) return;
    const s = world.scanTarget;
    const top = s ? s.y + s.h + 24 : Math.max(0, p.y - FEEL.scan.range);
    const bottom = p.y - 22;
    const flicker = 0.75 + Math.random() * 0.25;
    g.rect(p.x - 12, top, 24, bottom - top).fill({ color: SCAN_GREEN, alpha: 0.12 * flicker });
    g.rect(p.x - 4, top, 8, bottom - top).fill({ color: SCAN_GREEN, alpha: 0.35 * flicker });
    g.rect(p.x - 1, top, 2, bottom - top).fill({ color: 0xffffff, alpha: 0.8 * flicker });
    if (s) {
      // A sweep line reading the card, top to bottom.
      const y = s.y + ((t * 2.5) % 1) * s.h;
      g.rect(s.x - s.w / 2, y, s.w, 2).fill({ color: SCAN_GREEN, alpha: 0.9 });
      g.roundRect(s.x - s.w / 2 - 3, s.y - 3, s.w + 6, s.h + 6, 8).stroke({
        width: 2,
        color: SCAN_GREEN,
        alpha: 0.6 * flicker,
      });
    }
  }

  /** Clean screen: no CRT curvature, scanlines, noise, colour split or shockwave. */
  setClean(clean: boolean): void {
    this.screenFx.setClean(clean);
  }

  /** Wave 18: colour-blind-safe meaning colours. */
  setColourBlind(on: boolean): void {
    setColourBlind(on);
  }

  /** Wave 18: low-end mode: no bloom, half the particles, 1x resolution. */
  setLowEnd(on: boolean): void {
    this.screenFx.setLowEnd(on);
    this.effects.particleScale = on ? 0.5 : 1;
    const res = on ? 1 : Math.min(2, window.devicePixelRatio || 1);
    if (this.app.renderer.resolution !== res) {
      this.app.renderer.resolution = res;
      this.app.resize();
    }
  }

  /** Screen shake on or off. Always off when the system asks for reduced motion. */
  setShake(on: boolean): void {
    this.effects.reducedMotion = !on || this.prefersReducedMotion;
  }

  /** Bigger card text. Returns the new card line height, for the game's card sizing. */
  setLargeText(on: boolean): number {
    CARD_TEXT_STYLE.fontSize = on ? 25 : 20;
    CARD_TEXT_STYLE.lineHeight = on ? 27 : 22;
    this.measureStyle.fontSize = CARD_TEXT_STYLE.fontSize;
    this.measureStyle.lineHeight = CARD_TEXT_STYLE.lineHeight;
    return CARD_TEXT_STYLE.lineHeight;
  }

  prefersReducedMotion = false;

  /** Removes every game object view, for a fresh run. */
  /** Hangar cosmetics: paint (ship glow and a light body tint) and flame colour. */
  setCosmetics(paint: number = PAL.cyan, trail: number = PAL.magenta): void {
    this.player.glow.tint = paint;
    this.player.flame.tint = trail;
    // Mix the paint halfway to white so the pixel art keeps its detail.
    const mix = (c: number, s: number) => Math.round(((c >> s) & 255) / 2 + 128) << s;
    this.player.body.tint =
      paint === PAL.cyan ? 0xffffff : mix(paint, 16) | mix(paint, 8) | mix(paint, 0);
  }

  reset(): void {
    for (const v of this.cardViews.values()) v.destroy({ children: true, context: true });
    for (const map of [this.droneViews, this.shotViews, this.bulletViews]) {
      for (const g of map.values()) g.destroy();
      map.clear();
    }
    this.cardViews.clear();
    for (const v of this.popupViews.values()) v.destroy({ children: true });
    this.popupViews.clear();
    this.worms.clear();
    for (const g of this.agentViews.values()) g.destroy();
    this.agentViews.clear();
    this.lockFx.clear();
    for (const v of this.capsuleViews.values()) v.destroy({ children: true });
    this.capsuleViews.clear();
    this.shield.clear();
    this.hitlTint.clear();
    if (this.bossView) this.bossView.view.root.destroy({ children: true, context: true });
    this.bossView = null;
    this.effects.clear();
  }
}

/** Wave 17: the Fact-Check source rating, a small tag above the card's top edge. */
function makeRating(s: MessageShip): Container {
  const ok = !s.msg.threat;
  const c = new Container({ label: 'rating' });
  const label = new Text({
    text: ok ? 'SOURCE ✓ RELIABLE' : 'SOURCE ✕ UNRELIABLE',
    style: { fontFamily: '"Press Start 2P", monospace', fontSize: 8, fill: 0x0d0221 },
  });
  label.anchor.set(0.5);
  const w = label.width + 14;
  const bg = new Graphics()
    .roundRect(-w / 2, -9, w, 18, 4)
    .fill(ok ? MEANING.good : MEANING.bad)
    .stroke({ width: 2, color: 0xffffff });
  c.addChild(bg, label);
  c.position.set(0, -12);
  return c;
}
