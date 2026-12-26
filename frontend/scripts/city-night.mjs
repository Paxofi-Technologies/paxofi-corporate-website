// Writes public/art/city-night.svg, the footer picture, from lib/art.ts.
// Run after changing the city:  node --import tsx scripts/city-night.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { cityNightSvg } from "../lib/art.ts";

const dir = new URL("../public/art/", import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL("city-night.svg", dir), cityNightSvg());
