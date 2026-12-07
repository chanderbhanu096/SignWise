import { test } from "node:test";
import assert from "node:assert/strict";
import { SCREEN_HASH, historyStep, screenFromHash } from "../src/route";

// The browser's Back button used to leave SignWise and drop the analysis, because
// the three views never wrote to the history. Each view now has an address.
test("each contract view has its own address and maps back to itself", () => {
  for (const [screen, hash] of Object.entries(SCREEN_HASH)) {
    assert.match(hash, /^#[a-z-]+$/);
    assert.equal(screenFromHash(hash), screen);
  }
  assert.equal(new Set(Object.values(SCREEN_HASH)).size, 3);
  assert.equal(screenFromHash("#clause-deposit"), null);
  assert.equal(screenFromHash(""), null);
});

test("opening a contract and switching views push history entries Back can return to", () => {
  assert.equal(historyStep("", SCREEN_HASH.overview), "push");
  assert.equal(historyStep(SCREEN_HASH.overview, SCREEN_HASH.original), "push");
  assert.equal(historyStep(SCREEN_HASH.original, SCREEN_HASH.decision), "push");
  assert.equal(historyStep(SCREEN_HASH.decision, SCREEN_HASH.decision), "none");
});

test("leaving the contract replaces the address, so Back cannot land on a view whose analysis is gone", () => {
  assert.equal(historyStep(SCREEN_HASH.decision, ""), "replace");
  // A stale address from somewhere else is replaced, not stacked.
  assert.equal(historyStep("#something-else", SCREEN_HASH.overview), "replace");
});
