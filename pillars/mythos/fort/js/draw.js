/* One building by its name: "big_keep:3", "bakery:1", "home_111/100_0_0.0_house:2". No three.js here, so a background thread can use it too (site-worker.js) */
import { MODELS, PARTS } from "./models.js"; import { home } from "./homes.js";
export const model = (B, key) => { const [name, lv, part] = key.split(":"); if (name.startsWith("home_")) { const [, plan, face, own, style] = name.split("_"); return home(B, plan, +lv || 1, +face || 0, false, own ? own.split(".").map(Number) : [0, 0], style); } (part ? PARTS[name] : MODELS[name])(B, +lv || 1); };
