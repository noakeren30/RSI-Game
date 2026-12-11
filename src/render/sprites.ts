import { Container, Graphics, GraphicsContext, Sprite, Text } from 'pixi.js';
import type { BossDef } from '../../content/schema';
import type { Boss, MessageShip, ShotKind } from '../game/world';
import { FONT_PIXEL, FONT_TERMINAL, hex, PAL } from './palette';
import { pixelArt, PIXEL_SCALE } from './pixelart';
import { CHANNELS, channelOf } from '../game/channels';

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
  glow: Graphics;
  body: Sprite;
}

export function makePlayer(): PlayerView {
  const root = new Container();
  const glow = new Graphics(glowContext(0xffffff, 48, 0.35));
  glow.tint = PAL.cyan;
  glow.blendMode = 'add';
  const flame = new Graphics().poly([-7, 0, 0, 16, 7, 0]).fill(0xffffff);
  flame.tint = PAL.magenta;
  flame.position.set(0, 15);
  flame.blendMode = 'add';
  const body = new Sprite(pixelArt().ship);
  body.anchor.set(0.5, 0.55);
  body.scale.set(PIXEL_SCALE);
  root.addChild(glow, flame, body);
  return { root, flame, glow, body };
}

// ------------------------------------------------------------------ message cards

/** Card text style. Settings → Large text bumps the size; renderer.setLargeText() edits this. */
export const CARD_TEXT_STYLE = {
  fontFamily: FONT_TERMINAL,
  fontSize: 20,
  lineHeight: 22,
  fill: PAL.ink,
  wordWrap: true,
};

/** A terminal-window message card riding a neon saucer. Positioned at the card's top-centre. */
export function makeCard(ship: MessageShip): Container {
  const { w, h } = ship;
  const root = new Container();
  const kind = channelOf(ship.msg);
  const ch = CHANNELS[kind];
  const l = -w / 2;

  const saucer = new Sprite(pixelArt().saucer);
  saucer.anchor.set(0.5);
  saucer.scale.set(PIXEL_SCALE);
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
    .stroke({ width: 2, color: ch.colour })
    .rect(l + 2, 2, w - 4, 14)
    .fill({ color: ch.colour, alpha: 0.2 });

  // Wave 10: the channel, and for threads who it's from and which message this is.
  const m = ship.msg;
  const tag = m.thread ? `${ch.label} · ${m.from} · ${m.step}` : ch.label;
  const header = new Text({
    text: `> ${tag}`,
    style: { fontFamily: FONT_PIXEL, fontSize: 7, fill: ch.colour },
  });
  header.position.set(l + 8, 6);
  // A little icon at the right of the header.
  const icon = new Graphics();
  const ix = l + w - 14;
  if (kind === 'voice') {
    for (let i = 0; i < 7; i++) {
      const bh = 2 + ((i * 37) % 9);
      icon.rect(ix - 24 + i * 4, 9 - bh / 2, 2, bh).fill(ch.colour);
    }
  } else if (kind === 'video') {
    icon.poly([ix - 4, 4, ix - 4, 14, ix + 4, 9]).fill(ch.colour);
  } else if (kind === 'email') {
    icon
      .rect(ix - 6, 5, 12, 8)
      .stroke({ width: 1, color: ch.colour })
      .moveTo(ix - 6, 5)
      .lineTo(ix, 10)
      .lineTo(ix + 6, 5)
      .stroke({ width: 1, color: ch.colour });
  } else if (kind === 'agent') {
    icon
      .rect(ix - 5, 5, 10, 8)
      .stroke({ width: 1, color: ch.colour })
      .rect(ix - 3, 8, 3, 1)
      .fill(ch.colour);
  } else {
    icon
      .roundRect(ix - 6, 4, 12, 8, 3)
      .fill(ch.colour)
      .poly([ix - 3, 12, ix - 5, 15, ix, 12])
      .fill(ch.colour);
  }

  const body = new Text({
    text: ship.msg.text,
    style: {
      ...CARD_TEXT_STYLE,
      wordWrapWidth: w - 24,
      ...(kind === 'agent' ? { fill: 0xb8ffb0 } : {}),
    },
  });
  body.position.set(l + 12, 20);

  root.addChild(saucer, frame, header, icon, body);
  return root;
}

// ------------------------------------------------------------------ drones, bullets, shots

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
      // Wave 12: playing dead dims it; the Deepfaker's fake face glows friendly green.
      body.alpha = boss.fakeDead > 0 ? 0.45 : 1;
      eye.tint = boss.face ? 0x7dff6a : 0xffffff;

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

// ------------------------------------------------------------------ scanner

export const SCAN_GREEN = 0x7dff6a;

/**
 * NEUROTRON's revealed hidden reasoning: a glitchy "THOUGHT BUBBLE" that hangs under
 * a scanned card's saucer. Positioned relative to the card's top-centre.
 */
export function makeThoughtBubble(ship: MessageShip): Container {
  const w = ship.w - 16;
  const l = -w / 2;
  const root = new Container();
  const header = new Text({
    text: '◉ THOUGHT BUBBLE',
    style: { fontFamily: FONT_PIXEL, fontSize: 7, fill: SCAN_GREEN },
  });
  header.position.set(l + 8, 6);
  const body = new Text({
    text: ship.msg.scan,
    style: {
      fontFamily: FONT_TERMINAL,
      fontSize: CARD_TEXT_STYLE.fontSize - 2,
      lineHeight: CARD_TEXT_STYLE.lineHeight - 2,
      fill: 0xd8ffd0,
      wordWrap: true,
      wordWrapWidth: w - 20,
    },
  });
  body.position.set(l + 10, 18);
  const h = Math.ceil(body.height) + 26;
  const frame = new Graphics()
    // Thought dots up to the saucer.
    .circle(-6, -14, 3)
    .fill({ color: SCAN_GREEN, alpha: 0.8 })
    .circle(2, -6, 4)
    .fill({ color: SCAN_GREEN, alpha: 0.8 })
    .roundRect(l, 0, w, h, 10)
    .fill({ color: 0x06210f, alpha: 0.94 })
    .roundRect(l, 0, w, h, 10)
    .stroke({ width: 2, color: SCAN_GREEN });
  root.addChild(frame, header, body);
  root.position.set(0, ship.h + 42);
  return root;
}
