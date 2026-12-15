const assert = require("node:assert/strict");
const fs = require("node:fs"),
  vm = require("node:vm");
const code = ["campaign.js", "battle.js"].map((p) => fs.readFileSync(p, "utf8")).join("\n");
// Exercise the same scripts used by index.html, with a headless HUD.
const context = vm.createContext({ assert, console });
vm.runInContext(code, context);
vm.runInContext(fs.readFileSync("tests/scenarios.js", "utf8"), context);
