// The top-up amounts the slider steps through (plain: a server can show or check them too).

/**
 * Amounts the slider steps through, in dollars: fine at the low end, coarser as amounts grow ($5 to $100,
 * then $25 to $500, $50 to $1,000 ... $500 to $10,000). A linear range would put every small amount a pixel apart.
 */
const BANDS: [upTo: number, step: number][] = [[100, 5], [500, 25], [1_000, 50], [2_500, 100], [5_000, 250], [10_000, 500]];
export const TOPUP_AMOUNTS = BANDS.reduce<number[]>((all, [upTo, step]) => {
  for (let a = all[all.length - 1] + step; a <= upTo; a += step) all.push(a);
  return all;
}, [0]);
