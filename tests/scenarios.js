function clearChoice() {}
function updateHUD() {}
function sound() {}
function notice() {}
function resetBoard() {
  map = layout(game.zone);
}
function report(r) {
  result = r;
}
let result = 0;
function build(list) {
  for (const [x, y, t, mod = 0] of list) {
    if (map.pads.find((p) => p.x === x && p.y === y && p.lane === street(t)))
      area().units.push({ x, y, type: t, hp: 100, mod });
    else assert.fail("Invalid pad");
  }
}
for (let i = 0; i < 8; i++) {
  const cityMap = layout(i);
  for (const route of cityMap.routes) {
    assert.deepEqual(route.at(-1), [6, -2]);
    for (let n = 0, p; (p = point(route, n)); n++) {
      assert(!cityMap.pads.some((v) => !v.lane && dist(v, p) === 0));
    }
  }
}
assert(!reachable(5));
game.zone = 2;
assert(!reachable(5), "Visiting an unsecured neighbor must not unlock routes");
game.zone = 0;
assert(newCampaign(1).plans === 1);
begin();
for (let i = 0; i < 3000 && phase === "fight"; i++) simulate(0.04);
assert(result.lost && game.areas[0].status === -1);
for (let i = 0; i < 7; i++) retreat();
assert.equal(game.done, "lost");
game = newCampaign();
resetBoard();
for (let i = 1; i <= 10; i++) {
  for (const u of area().units) {
    const cost = Math.ceil(((1 - u.hp / 100) * equipment[u.type][1]) / 2);
    if (cost <= game.scrap) {
      game.scrap -= cost;
      u.hp = 100;
    }
  }
  for (const [x, y, t, mod] of [
    [-1, -1, 3, 1],
    [2, 1, 4, 1],
    [2, -1, 0, 2],
    [4, 0, 0, 2],
    [1, -3, 0, 1],
  ]) {
    let u = area().units.find((u) => u.x === x && u.y === y);
    if (!u && game.scrap >= equipment[t][1]) {
      build([[x, y, t]]);
      game.scrap -= equipment[t][1];
      u = area().units.at(-1);
    }
    if (u && !u.mod && game.scrap >= 65) {
      u.mod = mod;
      game.scrap -= 65;
    }
  }
  if (game.req >= 3) {
    game.perks.push([0, 3, 1, 4][game.perks.length]);
    game.req -= 3;
  }
  assert(game.scrap >= 0 && used() <= energy());
  begin();
  let t = 0;
  while (phase === "fight" && t++ < 6000) {
    simulate(0.04);
    if (bridge && t === 400) collapse();
  }
  assert.equal(result.wave, i, "Wave " + i + " failed");
  if (i === 2) assert(game.areas[2].status === -1);
  assert(game.ammo >= 0);
}
assert.equal(game.done, true);
