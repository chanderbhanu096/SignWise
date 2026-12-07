// The three views of one contract each get an address, so the browser's Back
// button (and a phone's swipe-back) moves between them instead of leaving the
// app and throwing the analysis away. The ids are English on purpose: an address
// someone shares should not change with the interface language.

export type DocScreen = "overview" | "original" | "decision";

export const SCREEN_HASH: Record<DocScreen, string> = {
  overview: "#overview",
  original: "#contract",
  decision: "#before-signing",
};

export function screenFromHash(hash: string): DocScreen | null {
  for (const [screen, h] of Object.entries(SCREEN_HASH) as [DocScreen, string][]) {
    if (h === hash) return screen;
  }
  return null;
}

/**
 * How the address bar should follow a screen change.
 * - Into a contract view, or from one view to another: push, so Back returns.
 * - Out of the contract (new contract, cancelled analysis) or an address left
 *   over from a reload with nothing loaded: replace, so Back cannot land on a
 *   view whose analysis is gone.
 */
export function historyStep(currentHash: string, targetHash: string): "push" | "replace" | "none" {
  if (currentHash === targetHash) return "none";
  if (!targetHash) return "replace";
  return currentHash === "" || screenFromHash(currentHash) ? "push" : "replace";
}
