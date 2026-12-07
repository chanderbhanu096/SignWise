import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";

// The production server must send its security headers on every response, and
// the page must never be framed or load code from anywhere but its own origin.
test("production server sends security headers on every response", async () => {
  const { createApp } = await import("../server.ts");
  const server = createApp().listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    for (const path of ["/api/unknown", "/api/analyze"]) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      const csp = res.headers.get("content-security-policy") ?? "";
      assert.match(csp, /default-src 'self'/, path);
      assert.match(csp, /script-src 'self'(;|$)/, `${path}: no inline or remote scripts`);
      assert.match(csp, /frame-ancestors 'none'/, path);
      assert.doesNotMatch(csp, /googleapis|gstatic/, `${path}: fonts are self-hosted`);
      assert.equal(res.headers.get("x-frame-options"), "DENY");
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
      assert.equal(res.headers.get("referrer-policy"), "no-referrer");
      assert.equal(res.headers.get("x-powered-by"), null);
    }
    // API responses still opt out of caching.
    const api = await fetch(`http://127.0.0.1:${port}/api/analyze`);
    assert.equal(api.headers.get("cache-control"), "no-store");
  } finally {
    server.close();
  }
});

test("the stylesheet no longer loads fonts from Google", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /fonts\.googleapis|fonts\.gstatic/);
  // Breaking at any character splits German compounds mid-syllable ("KÜNDIGUNGSFRIS / T").
  assert.doesNotMatch(css, /overflow-wrap:\s*anywhere/);
});
