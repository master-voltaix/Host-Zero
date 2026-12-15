"use strict";
let saved;
const localStorage = {
  setItem(key, value) {
    saved = value;
  },
  getItem() {
    return saved;
  },
};
function notify() {}
const cues = [];
function cue(name, pos) {
  cues.push({ name, pos });
}
const p = (x, y) => ({ x, y });
const step = (seconds) => {
  for (let i = 0; i < Math.round(seconds * 25); i++) tick(0.04);
};
function reset() {
  g = newGame();
  reconnect();
}
const team = g.units[1];
spawn(7, p(team.x - 120, team.y));
const target = g.zombies[0];
for (let i = 0; i < 28; i++) {
  g.time += 0.04;
  act(team, 0.04);
}
assert.equal(target.max - target.hp, 78);
assert.deepEqual(
  cues.map((c) => c.pos.member),
  [0, 1, 2, 3]
);
assert(cues.every((c) => c.name === "rifle"));
assert.equal(new Set(effects.map((e) => e.x)).size, 4);
assert(team.shots.every((shot, i) => !i || shot.at > team.shots[i - 1].at));
reset();
const areaStart = areaSize;
assert.equal(network.length, 1);
assert(allowed(1, p(386, 20)));
const post = build(0, p(374.7, 51.25));
assert.equal(g.expansion, 0);
assert(areaSize > areaStart);
assert(!allowed(1, p(555, 50)));
const guard = build(1, p(555, 50));
assert.equal(guard.x, 555);
assert.equal(used, 2);
assert(allowed(1, guard));
assert(allowed(0, p(-400, 0)));
assert(allowed(1, p(LIMIT + 1, 0)));
g.units.splice(g.units.indexOf(post), 1);
reconnect();
assert(!guard.active);
assert.equal(areaSize, areaStart);
reset();
const squad = g.units[1];
order(squad, p(-437, -156));
step(3);
assert.equal(g.time, 0);
start();
step(8);
assert(g.sites.some((s) => s.taken));
assert(areaSize > areaStart);
assert.equal(g.science, 1);
assert(!allowed(1, p(-547, -113)));
save();
assert.deepEqual(load(), JSON.parse(saved));
reset();
const nest = g.sites.find((s) => s.x === 518);
order(g.units[1], nest);
start();
step(14);
assert(nest.hp <= 0);
assert.equal(g.expansion, 2);
reset();
for (let i = 0; i < 7; i++) {
  const a = (i / 7) * 2 * Math.PI;
  build(i === 5 ? 3 : 1, p(Math.cos(a) * 188, Math.sin(a) * 188));
}
start();
step(49);
assert(g.kills > 0);
const before = g.zombies[0];
assert(before);
step(1.1);
assert.equal(g.round, 2);
assert.equal(g.phase, "live");
assert.equal(g.expansion, 2);
assert(g.zombies.length > 0);
assert(g.spawn < 1.6);
// Jump forward to verify escalation beyond the old ten-wave ending.
g.round = 15;
g.time = 749.96;
g.spawn = 0;
step(0.12);
assert.equal(g.round, 16);
assert.equal(g.phase, "live");
assert(g.spawn < 0.3);
hq().hp = 0;
step(0.04);
assert.equal(g.phase, "over");
reset();
start();
step(270);
assert.equal(g.phase, "over");
console.log("Territory, placement, outposts, squads, capture, endless escalation, saving and defeat passed");
