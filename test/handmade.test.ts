import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const css = () => readFile(new URL("../src/handmade.css", import.meta.url), "utf8");

// The hand-drawn lines are inline SVGs in data: URLs. One missing space between
// two attributes made the browser drop the whole picture without any error,
// which is how the signature swash vanished in the first build.
test("every hand-drawn SVG in the handmade layer is well-formed", async () => {
  const urls = [...(await css()).matchAll(/url\("data:image\/svg\+xml,([^"]+)"\)/g)].map((m) => decodeURIComponent(m[1]));
  assert.ok(urls.length >= 8, `expected the hand-drawn shapes, found ${urls.length}`);
  for (const svg of urls) {
    assert.match(svg, /^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg'[^>]*>.*<\/svg>$/);
    assert.doesNotMatch(svg, /=''|=[^' ]|='[^']*'[a-z]/i, `attributes must be separated by a space: ${svg.slice(0, 80)}`);
  }
});

test("the handmade layer uses only the app's existing colour tokens and hexes", async () => {
  const text = await css();
  const allowed = new Set(["#0f5f6b", "#12262b", "#b0c1c1", "#8e0a0a", "#8a5300", "#e89a9a"]);
  const hexes = new Set([...text.replace(/%23/g, "#").matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()));
  for (const hex of hexes) assert.ok(allowed.has(hex), `${hex} is not one of the app's colours`);
  assert.doesNotMatch(text, /fonts\.googleapis|fonts\.gstatic/);
});

test("each design branch picks one of the three handmade levels", async () => {
  const { HAND } = await import("../src/design.ts");
  assert.ok(["subtle", "medium", "full"].includes(HAND));
});
