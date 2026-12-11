/**
 * Wave 12: a 16×16 pixel-art NEUROTRON portrait for each boss intro, drawn on a canvas.
 * Shared face, with a different accessory per version.
 */
// prettier-ignore
const FACE = [
  '................',
  '................',
  '................',
  '.....CCCCCC.....',
  '...CCCCCCCCCC...',
  '..CCDDDDDDDDCC..',
  '.CCDDWWWWWWDDCC.',
  '.CDDWWKKKKWWDDC.',
  '.CDDWKKEEKKWDDC.',
  '.CDDWWKKKKWWDDC.',
  '.CCDDWWWWWWDDCC.',
  '..CCDDDDDDDDCC..',
  '...CCCCCCCCCC...',
  '....Y.Y.Y.Y.Y...',
  '................',
  '................',
];
// Accessory pixels drawn on top, per boss.
// prettier-ignore
const EXTRA: Record<string, [number, number, string][]> = {
  'neurotron-1': [[8,13,'C'],[8,14,'C'],[7,15,'C'],[6,15,'C'],[6,14,'C']], // fishing hook
  'neurotron-2': [[5,2,'Y'],[7,1,'Y'],[8,1,'Y'],[10,2,'Y'],[6,2,'Y'],[9,2,'Y']], // crown
  'neurotron-2-5': [[4,2,'C'],[11,2,'C'],[4,3,'C'],[11,3,'C'],[5,1,'C'],[6,1,'C'],[7,1,'C'],[8,1,'C'],[9,1,'C'],[10,1,'C'],[1,8,'Y'],[14,8,'Y']], // top hat and $ eyes
  'neurotron-2-7': [[2,4,'M'],[3,3,'M'],[13,4,'M'],[12,3,'M'],[1,5,'M'],[14,5,'M'],[7,1,'Y'],[8,1,'Y'],[7,2,'Y'],[8,2,'Y']], // hive antennae and a like-button
  'neurotron-3-5': [[5,1,'W'],[6,0,'W'],[7,0,'W'],[8,0,'W'],[9,1,'W'],[9,2,'W'],[8,3,'W'],[7,4,'W']], // a big question mark
  'neurotron-3': [[4,1,'C'],[4,2,'C'],[11,1,'C'],[11,2,'C'],[4,0,'W'],[11,0,'W']], // antennae
  'neurotron-4': [[3,2,'C'],[2,1,'C'],[12,2,'C'],[13,1,'C'],[1,6,'M'],[14,6,'M']], // horns
  'neurotron-omega': [[6,0,'W'],[7,0,'W'],[8,0,'W'],[9,0,'W'],[5,1,'W'],[10,1,'W'],[5,2,'W'],[10,2,'W'],[4,2,'W'],[11,2,'W']], // Ω
};

export function drawPortrait(cv: HTMLCanvasElement | null, id: string, colour: string): void {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const px = cv.width / 16;
  const pal: Record<string, string> = {
    C: colour,
    D: '#1e0f3d',
    W: '#ffffff',
    K: '#07010f',
    E: colour,
    Y: '#f9c80e',
    M: '#ff2a6d',
  };
  ctx.clearRect(0, 0, cv.width, cv.height);
  const put = (x: number, y: number, c: string) => {
    ctx.fillStyle = pal[c];
    ctx.fillRect(x * px, y * px, px, px);
  };
  FACE.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && put(x, y, c)));
  for (const [x, y, c] of EXTRA[id] ?? []) put(x, y, c);
  // Scanlines for the CRT look.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 0; y < cv.height; y += 4) ctx.fillRect(0, y, cv.width, 1);
}
