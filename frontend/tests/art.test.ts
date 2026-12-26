import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ART_DEFS, ART_NAMES, cityNightSvg, delay, drawing } from "../lib/art.ts";

const css = readFileSync(new URL("../app/site.css", import.meta.url), "utf8");

test("illustrations carry no style attributes, which the Content-Security-Policy blocks", () => {
  for (const name of ART_NAMES) {
    const { body, viewBox } = drawing(name);
    assert.doesNotMatch(body, /\sstyle=|NaN|undefined|<script/, name);
    assert.match(viewBox, /^-?\d+ -?\d+ \d+ \d+$/, name);
  }
});

test("every shared gradient and start-time class an illustration uses exists", () => {
  for (const name of ART_NAMES) {
    const { body } = drawing(name);
    for (const [, id] of body.matchAll(/(?:url\(|href=")#([\w-]+)/g)) assert.ok(ART_DEFS.includes(`id="${id}"`), `${name}: #${id}`);
    for (const [, step] of body.matchAll(/\b(d[mp]\d+)\b/g)) assert.ok(css.includes(`.${step} {`), `${name}: .${step}`);
  }
  assert.deepEqual([delay(0), delay(-1), delay(1.2)], ["d0", "dm5", "dp6"]);
});

test("the footer picture is up to date (node --import tsx scripts/city-night.mjs)", () => {
  assert.equal(readFileSync(new URL("../public/art/city-night.svg", import.meta.url), "utf8"), cityNightSvg());
});
