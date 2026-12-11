/** Wave 13: the combo multiplier for correct card calls in a row. */
export const COMBO_STEPS: [number, 2 | 4 | 8][] = [
  [12, 8],
  [7, 4],
  [3, 2],
];

export function multiplier(combo: number): 1 | 2 | 4 | 8 {
  for (const [n, m] of COMBO_STEPS) if (combo >= n) return m;
  return 1;
}
