import { CanvasSource, Texture } from 'pixi.js';
import { PAL } from './palette';

/**
 * Pixel-art sprites drawn as character maps, turned into crisp (nearest-neighbour)
 * GPU textures at start-up. "." is transparent; other characters map to PIXEL_COLOURS.
 */
const PIXEL_COLOURS: Record<string, number> = {
  W: PAL.white,
  C: PAL.cyan,
  D: 0x0a5c8a,
  M: PAL.magenta,
  P: PAL.purple,
  Q: 0x3d1f73,
  Y: PAL.yellow,
  K: 0x2a0a2e,
  G: 0x7dff6a,
  O: 0xff6c11,
  R: 0xff1f4f,
};

// prettier-ignore
const SHIP = [
  '......W......',
  '.....WCW.....',
  '.....CWC.....',
  '....CCWCC....',
  '....CDWDC....',
  '...CCDWDCC...',
  '...CDDDDDC...',
  '..CCDDMDDCC..',
  '..CDDMMMDDC..',
  '.CCDDDMDDDCC.',
  '.CDDDDDDDDDC.',
  'CCDD.CDC.DDCC',
  'CD...CDC...DC',
  'C....M.M....C',
];

// prettier-ignore
const SAUCER = [
  '......CCCCCCCC......',
  '.....CWCCCCCCCCC....',
  '...PPPPPPPPPPPPPP...',
  '.PPYYPPYYPPYYPPYYPP.',
  'PPPPPPPPPPPPPPPPPPPP',
  '.QQQQQQQQQQQQQQQQQQ.',
  '...QQ..........QQ...',
];

// prettier-ignore
const DRONE_OPEN = [
  '.....M.....',
  '....MKM....',
  '...MKKKM...',
  '..MKKRKKM..',
  '.MKKRRRKKM.',
  'MKKRRWRRKKM',
  '.MKKRRRKKM.',
  '..MKKRKKM..',
  '...MKKKM...',
  '....MKM....',
  '.....M.....',
];

// prettier-ignore
const DRONE_SQUINT = [
  '.....M.....',
  '....MKM....',
  '...MKKKM...',
  '..MKKKKKM..',
  '.MKKKRKKKM.',
  'MKKKRWRKKKM',
  '.MKKKRKKKM.',
  '..MKKKKKM..',
  '...MKKKM...',
  '....MKM....',
  '.....M.....',
];

// Power-up icons, 7x7. Colours: W white, Y yellow, M magenta, C cyan, G green, O orange.
// prettier-ignore
const ICONS: Record<string, string[]> = {
  rapid: ['.Y...Y.', 'YYY.YYY', '.Y...Y.', '.Y...Y.', '.Y...Y.', '.Y...Y.', '.Y...Y.'],
  power: ['..OOO..', '.OOWOO.', 'OOWWWOO', 'OWWWWWO', 'OOWWWOO', '.OOWOO.', '..OOO..'],
  bubble: ['..CCC..', '.C...C.', 'C..W..C', 'C.WWW.C', 'C..W..C', '.C...C.', '..CCC..'],
  hitl: ['GGGGGGG', '.G...G.', '..G.G..', '...G...', '..GWG..', '.GWWWG.', 'GGGGGGG'],
  patch: ['..MMM..', '..MWM..', 'MMMWMMM', 'MWWWWWM', 'MMMWMMM', '..MWM..', '..MMM..'],
  factcheck: ['.GGG...', 'G...G..', 'G.W.G..', 'G...G..', '.GGG...', '....GG.', '.....GG'],
  killswitch: ['...W...', '.W.W.W.', 'W..W..W', 'W..W..W', 'W.....W', '.W...W.', '..WWW..'],
};

function toTexture(rows: string[]): Texture {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const colour = PIXEL_COLOURS[ch];
      if (colour === undefined) return;
      ctx.fillStyle = `#${colour.toString(16).padStart(6, '0')}`;
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return new Texture({ source: new CanvasSource({ resource: canvas, scaleMode: 'nearest' }) });
}

let cache: {
  ship: Texture;
  saucer: Texture;
  drone: [Texture, Texture];
  icons: Record<string, Texture>;
} | null = null;

/** Builds the textures once, on first use (needs a DOM). */
export function pixelArt() {
  cache ??= {
    ship: toTexture(SHIP),
    saucer: toTexture(SAUCER),
    drone: [toTexture(DRONE_OPEN), toTexture(DRONE_SQUINT)],
    icons: Object.fromEntries(Object.entries(ICONS).map(([k, rows]) => [k, toTexture(rows)])),
  };
  return cache;
}

/** Each art pixel is drawn this many screen pixels wide. */
export const PIXEL_SCALE = 3;
