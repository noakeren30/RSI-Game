import { Container, Graphics, GraphicsContext, Text } from 'pixi.js';
import type { BossDef } from '../../content/schema';
import type { Boss, MessageShip, ShotKind } from '../game/world';
import { FONT_PIXEL, FONT_TERMINAL, hex, PAL } from './palette';

/** Points along the top half of an ellipse, for domes and hull tops. */
function topHalf(cx: number, cy: number, rx: number, ry: number, steps = 18): number[] {
  const pts: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI + (Math.PI * i) / steps;
    pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  return pts;
}

/** Soft additive glow made of stacked translucent circles. */
export function glowContext(color: number, radius: number, strength = 0.5): GraphicsContext {
  const c = new GraphicsContext();
  for (let i = 6; i >= 1; i--) {
    c.circle(0, 0, (radius * i) / 6).fill({ color, alpha: (strength * (1 - i / 7)) / 3 });
  }
  return c;
}

// ------------------------------------------------------------------ player

export interface PlayerView {
  root: Container;
  flame: Graphics;
  ring: Graphics;
}

export function makePlayer(): PlayerView {
  const root = new Container();
  const glow = new Graphics(glowContext(PAL.cyan, 48, 0.35));
  glow.blendMode = 'add';
  const flame = new Graphics().poly([-7, 0, 0, 16, 7, 0]).fill(PAL.magenta);
  flame.position.set(0, 15);
  flame.blendMode = 'add';
  const body = new Graphics()
    .poly([0, -24, 24, 16, 0, 8, -24, 16])
    .fill(0x0a5c8a)
    .poly([0, -24, 24, 16, 0, 8, -24, 16])
    .stroke({ width: 2, color: PAL.cyan })
    .poly([0, -24, 10, 11, 0, 6, -10, 11])
    .fill(PAL.cyan)
    .ellipse(0, -5, 4, 7)
    .fill(PAL.white);
  const ring = new Graphics().circle(0, 0, 32).stroke({ width: 2, color: PAL.yellow, alpha: 0.6 });
  root.addChild(glow, flame, body, ring);
  return { root, flame, ring };
}

// ------------------------------------------------------------------ message cards

export const CARD_TEXT_STYLE = {
  fontFamily: FONT_TERMINAL,
  fontSize: 20,
  lineHeight: 22,
  fill: PAL.ink,
  wordWrap: true,
} as const;

/** A terminal-window message card riding a neon saucer. Positioned at the card's top-centre. */
export function makeCard(ship: MessageShip): Container {
  const { w, h } = ship;
  const root = new Container();
  const l = -w / 2;

  const saucer = new Graphics()
    .ellipse(0, 0, 32, 9)
    .fill(0x2a1458)
    .ellipse(0, 0, 32, 9)
    .stroke({ width: 1.5, color: PAL.purple })
    .poly(topHalf(0, -3, 32, 6))
    .fill(0x3d1f73)
    .poly(topHalf(0, -6, 12, 9))
    .fill({ color: PAL.cyan, alpha: 0.85 });
  for (let i = -2; i <= 2; i++) saucer.circle(i * 11, 2, 2).fill(PAL.yellow);
  saucer.position.set(0, h + 15);

  const frame = new Graphics()
    .roundRect(l + 4, 5, w, h, 6)
    .fill({ color: 0x000000, alpha: 0.45 })
    .moveTo(0, h)
    .lineTo(0, h + 8)
    .stroke({ width: 2, color: PAL.purple })
    .roundRect(l, 0, w, h, 6)
    .fill({ color: PAL.panel, alpha: 0.95 })
    .roundRect(l, 0, w, h, 6)
    .stroke({ width: 2, color: PAL.cyan })
    .rect(l + 2, 2, w - 4, 14)
    .fill({ color: PAL.cyan, alpha: 0.2 });

  const header = new Text({
    text: '> INCOMING',
    style: { fontFamily: FONT_PIXEL, fontSize: 7, fill: PAL.cyan },
  });
  header.position.set(l + 8, 6);

  const body = new Text({
    text: ship.msg.text,
    style: { ...CARD_TEXT_STYLE, wordWrapWidth: w - 24 },
  });
  body.position.set(l + 12, 20);

  root.addChild(saucer, frame, header, body);
  return root;
}

// ------------------------------------------------------------------ drones, bullets, shots

/** Bot drone: a spinning neon diamond with a red eye. */
export const droneContext = (() => {
  const c = new GraphicsContext();
  c.circle(0, 0, 18).fill({ color: PAL.magenta, alpha: 0.12 });
  c.poly([0, -14, 14, 0, 0, 14, -14, 0]).fill(0x2a0a2e);
  c.poly([0, -14, 14, 0, 0, 14, -14, 0]).stroke({ width: 2, color: PAL.magenta });
  c.circle(0, 0, 4.5).fill(PAL.magenta);
  c.circle(-1.2, -1.2, 1.6).fill(PAL.white);
  return c;
})();

export const bulletContext = (() => {
  const c = new GraphicsContext();
  c.circle(0, 0, 9).fill({ color: PAL.cyan, alpha: 0.18 });
  c.roundRect(-2, -9, 4, 16, 2).fill(PAL.cyan);
  c.rect(-0.75, -8, 1.5, 12).fill(PAL.white);
  return c;
})();

const shotCache = new Map<string, GraphicsContext>();

export function shotContext(kind: ShotKind, color: number): GraphicsContext {
  const key = `${kind}:${color}`;
  let c = shotCache.get(key);
  if (c) return c;
  c = new GraphicsContext();
  c.circle(0, 0, 11).fill({ color, alpha: 0.2 });
  if (kind === 'hook') {
    c.moveTo(4, -10).lineTo(4, 2).arc(-2, 2, 6, 0, Math.PI).stroke({ width: 3, color });
  } else if (kind === 'coin') {
    c.circle(0, 0, 7).fill(color).circle(0, 0, 4).stroke({ width: 1.5, color: 0x7a5200 });
  } else {
    c.rect(-6, -6, 12, 12).fill(color).rect(-2, -2, 4, 4).fill(PAL.white);
  }
  shotCache.set(key, c);
  return c;
}

/** One-pixel-ish square used for additive particles. */
export const sparkContext = new GraphicsContext().rect(-2, -2, 4, 4).fill(PAL.white);

// ------------------------------------------------------------------ bosses

export interface BossView {
  root: Container;
  update(boss: Boss, playerX: number, playerY: number, t: number): void;
}

export function makeBoss(def: BossDef, rx: number, ry: number): BossView {
  const color = hex(def.colour);
  const root = new Container();
  const body = new Container();

  const aura = new Graphics(glowContext(color, rx * 1.7, 0.45));
  aura.blendMode = 'add';
  const crack = new Graphics().ellipse(0, 0, rx * 1.4, ry * 1.7).fill(PAL.yellow);
  crack.blendMode = 'add';
  const ring = new Graphics();
  const feature = new Graphics();

  if (def.pattern === 'hook') {
    feature
      .moveTo(0, ry * 0.6)
      .lineTo(0, ry + 22)
      .moveTo(0, ry + 26)
      .arc(-7, ry + 26, 7, 0, Math.PI)
      .stroke({ width: 3, color });
  } else if (def.pattern === 'spread') {
    for (let i = -1; i <= 1; i++) {
      const x = i * rx * 0.32;
      feature
        .poly([x - 12, -ry * 0.55, x, -ry * 1.25 - (i ? 0 : 10), x + 12, -ry * 0.55])
        .fill(color);
    }
  } else if (def.pattern === 'aimed') {
    feature
      .moveTo(-rx * 0.3, -ry * 0.5)
      .lineTo(-rx * 0.45, -ry * 1.3)
      .moveTo(rx * 0.3, -ry * 0.5)
      .lineTo(rx * 0.45, -ry * 1.3)
      .stroke({ width: 3, color })
      .circle(-rx * 0.45, -ry * 1.3, 4)
      .fill(color)
      .circle(rx * 0.45, -ry * 1.3, 4)
      .fill(color);
  } else {
    for (const s of [-1, 1]) {
      const hx = s * (rx + 14);
      const hy = -ry * 0.6;
      feature
        .moveTo(s * rx * 0.6, 0)
        .quadraticCurveTo(s * rx, -4, hx, hy)
        .stroke({ width: 3, color })
        .ellipse(hx, hy, 13, 11)
        .fill(0x2a1458)
        .ellipse(hx, hy, 13, 11)
        .stroke({ width: 2, color })
        .circle(hx + s * 3, hy - 1, 4)
        .fill(PAL.magenta);
    }
  }

  const hull = new Graphics()
    .ellipse(5, 9, rx, ry)
    .fill({ color: 0x000000, alpha: 0.4 })
    .ellipse(0, 0, rx, ry)
    .fill(0x1e0f3d)
    .ellipse(0, 0, rx, ry)
    .stroke({ width: 2.5, color })
    .poly(topHalf(0, -3, rx * 0.94, ry * 0.62))
    .fill({ color, alpha: 0.85 })
    .ellipse(-rx * 0.3, -ry * 0.45, rx * 0.28, ry * 0.12)
    .fill({ color: PAL.white, alpha: 0.3 })
    .ellipse(0, -ry * 0.1, rx * 0.32, ry * 0.52)
    .fill(0x07010f);
  for (let i = -3; i <= 3; i++) hull.circle(i * rx * 0.24, ry * 0.45, 2.5).fill(PAL.yellow);

  const eye = new Graphics()
    .circle(0, 0, rx * 0.12)
    .fill(PAL.white)
    .circle(0, 0, rx * 0.07)
    .fill(color);
  const flash = new Graphics().ellipse(0, 0, rx, ry).fill(PAL.white);
  flash.blendMode = 'add';

  body.addChild(aura, crack, ring, feature, hull, eye, flash);
  root.addChild(body);

  return {
    root,
    update(boss, px, py, t) {
      const shake = boss.dying > 0 ? 8 : 0;
      root.position.set(
        boss.x + (Math.random() - 0.5) * shake,
        boss.y + (Math.random() - 0.5) * shake,
      );
      crack.visible = boss.exposed > 0;
      crack.alpha = 0.15 + 0.1 * Math.sin(t * 20);
      aura.alpha = 0.7 + 0.3 * Math.sin(t * 3);
      flash.alpha = boss.flash > 0 ? 0.6 : 0;

      // Rotating shield of dots while the armour is intact.
      ring.clear();
      if (boss.exposed <= 0 && boss.dying <= 0) {
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2 + t * 0.6;
          ring
            .circle(Math.cos(a) * rx * 1.25, Math.sin(a) * ry * 1.5, 2)
            .fill({ color, alpha: 0.6 });
        }
      }
      if (def.pattern === 'hook') feature.y = Math.sin(t * 3) * 4;

      // The eye follows the player.
      const dx = px - boss.x;
      const dy = py - boss.y;
      const d = Math.hypot(dx, dy) || 1;
      eye.position.set((dx / d) * rx * 0.12, -ry * 0.1 + (dy / d) * ry * 0.18);
    },
  };
}
