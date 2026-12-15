// The line diff behind DiffView (plain: usable on a server).

export type DiffLine = { type: "same" | "add" | "remove"; oldNo?: number; newNo?: number; text: string };

/** Longest-common-subsequence line diff. Both sides are capped, so a huge file can't freeze the page. */
export function diffLines(before: string, after: string, maxLines = 400): { lines: DiffLine[]; added: number; removed: number; truncated: boolean } {
  const a = before.split("\n");
  const b = after.split("\n");
  const truncated = a.length > maxLines || b.length > maxLines;
  const x = a.slice(0, maxLines);
  const y = b.slice(0, maxLines);
  const dp = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) dp[i][j] = x[i - 1] === y[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const lines: DiffLine[] = [];
  let i = x.length;
  let j = y.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && x[i - 1] === y[j - 1]) lines.push({ type: "same", oldNo: i--, newNo: j--, text: x[i] });
    else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) lines.push({ type: "add", newNo: j--, text: y[j] });
    else lines.push({ type: "remove", oldNo: i--, text: x[i] });
  }
  lines.reverse();
  return { lines, added: lines.filter((l) => l.type === "add").length, removed: lines.filter((l) => l.type === "remove").length, truncated };
}
