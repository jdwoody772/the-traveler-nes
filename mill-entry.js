'use strict';

const millEntryDoorY = 154;
const millEntryGrateY = 77;
const millEntryLever = {x: 194, y: 111};
const millEntryCrates = [
  {x: 46, y: 105, w: 48, h: 15, height: 32},
  {x: 154, y: 183, w: 57, h: 15, height: 32}
];
const millEntrySpiders = createMillSpiders([[63, 176], [115, 128], [182, 93]]);
function createMillSpiders(positions) {
  return positions.map(([x, y], i) => ({
    x, y, hp: 10, direction: null, nextTurnIn: 180 + i * 190, defeatedAt: null
  }));
}
let millEntryGateOpenedAt = null;
let millEntryPotion = null;
const millEntryGateTravel = 360;

function millEntryGateOpen() {
  return millEntryGateOpenedAt !== null && now - millEntryGateOpenedAt >= millEntryGateTravel;
}
function blocksMillEntry(x, y) {
  if (y < 85 && (Math.abs(x - 128) > 9 || !millEntryGateOpen())) return true;
  return millEntryCrates.some(crate => overlaps(crate, x, y));
}
function millEntryPotionInReach() {
  return millEntryPotion && near(millEntryPotion.x, millEntryPotion.y, 11, 9);
}
function millEntryLeverInReach() {
  return millEntryGateOpenedAt === null && near(millEntryLever.x, millEntryLever.y, 17, 13);
}
function millEntryPrompt() {
  if (millEntryPotionInReach()) return 'Potion   A Pick up';
  if (millEntryLeverInReach()) return 'Gate Lever   A Pull';
  if (!millEntryGateOpen() && near(128, 88, 14, 8)) return 'Iron Grate';
  return '';
}
function millEntryAction() {
  if (millEntryPotionInReach()) {
    millEntryPotion = null;
    state.potion++;
    notify('Potion obtained');
    playSound([330, 440, 660]);
  } else if (millEntryLeverInReach()) {
    millEntryGateOpenedAt = now;
    notify('The iron grate rises.');
    playSound([130, 196, 294]);
  } else if (millEntryPrompt() === 'Iron Grate') {
    notify('There must be a lever nearby.');
  } else {
    attack();
  }
}

function drawMillEntryCrate({x, y, w, h}) {
  rect(x + 3, y + 3, w, h + 2, colors.shadow);
  rect(x, y - 11, w, h + 11, colors.ink);
  rect(x + 2, y - 9, w - 4, 8, colors.ochre);
  rect(x + 2, y - 9, w - 4, 1, colors.gold);
  rect(x + 2, y - 1, w - 4, h - 1, colors.plank);
  rect(x + 3, y + 5, w - 6, 2, colors.edge);
  rect(x + 3, y + h - 5, w - 6, 1, colors.plankLight);
  for (const strap of [x + 7, x + w - 10]) {
    rect(strap, y - 8, 3, h + 6, colors.plankLight);
    rect(strap, y + 2, 1, 1, colors.gold);
    rect(strap, y + h - 4, 1, 1, colors.ochre);
  }
}
function drawMillSpider(spider) {
  const {x, y, direction, defeatedAt} = spider;
  if (defeatedAt !== null) {
    const age = now - defeatedAt;
    if (age >= 810 || (age >= 300 && Math.floor((age - 300) / 85) % 2)) return;
    rect(x - 8, y - 2, 17, 3, colors.ink);
    rect(x - 5, y - 2, 11, 2, colors.redDark);
    return;
  }
  const stride = direction ? Math.floor(now / 86) % 2 : 0;
  rect(x - 8, y, 17, 3, colors.shadow);
  for (let i = 0; i < 4; i++) {
    const legY = y - 6 + i * 2;
    const reach = (i + stride) % 2;
    rect(x - 7 - reach, legY, 5 + reach, 1, colors.ink);
    rect(x + 3, legY, 5 + reach, 1, colors.ink);
    rect(x - 7 - reach, legY + 1, 2, 2, yardColors.pelt);
    rect(x + 6 + reach, legY + 1, 2, 2, yardColors.pelt);
  }
  rect(x - 4, y - 8, 9, 8, colors.ink);
  rect(x - 3, y - 7, 7, 5, yardColors.pelt);
  rect(x - 1, y - 6, 3, 2, colors.redDark);
  rect(x - 2, y - 2, 1, 1, colors.fire);
  rect(x + 2, y - 2, 1, 1, colors.fire);
}
function drawMillEntry() {
  rect(0, 0, 256, 240, colors.ink);
  rect(14, 31, 228, 190, colors.shadow);
  rect(20, 33, 216, 56, colors.slate);
  for (let y = 36; y < 86; y += 8) {
    rect(20, y, 216, 1, colors.ink);
    for (let x = 25 + y % 16; x < 235; x += 21) rect(x, y + 1, 1, 7, colors.ink);
  }
  rect(20, 84, 216, 134, colors.plank);
  for (let y = 88; y < 216; y += 8) {
    rect(20, y, 216, 1, colors.edge);
    rect(20, y + 1, 216, 1, colors.plankLight);
    for (let x = 26 + y % 22; x < 233; x += 32) rect(x, y + 2, 1, 6, colors.edge);
  }
  for (const x of [33, 70, 180, 220]) {
    rect(x, 33, 5, 53, colors.edge);
    rect(x + 1, 34, 1, 50, colors.plankLight);
  }
  for (const x of [76, 174]) {
    const flicker = Math.floor(now / 130 + x) % 3;
    rect(x, 58, 6, 11, colors.ink);
    rect(x + 1, 62, 4, 5, colors.stone);
    rect(x + 1, 57 - flicker, 4, 5 + flicker, colors.fire);
    rect(x + 2, 58, 2, 3, colors.gold);
  }
  rect(104, 43, 48, 44, colors.ink);
  rect(108, 47, 40, 38, colors.stone);
  rect(114, 52, 28, 33, colors.ink);
  rect(107, 83, 42, 4, colors.stone);
  rect(113, 83, 30, 2, colors.blueLight);
  const rise = millEntryGateOpenedAt === null ? 0 :
    Math.floor(24 * Math.min(1, (now - millEntryGateOpenedAt) / millEntryGateTravel));
  for (let x = 115; x < 141; x += 5) rect(x, 52, 2, 27 - rise, colors.stone);
  rect(113, 77 - rise, 30, 3, colors.blueLight);

  rect(16, 141, 20, 27, colors.ink);
  rect(20, 144, 12, 21, colors.edge);
  rect(23, 145, 6, 19, colors.shadow);
  rect(31, 143, 3, 23, colors.ochre);

  const {x, y} = millEntryLever;
  const grip = millEntryGateOpenedAt === null ? -4 : 3;
  rect(x - 7, y - 3, 14, 8, colors.ink);
  rect(x - 5, y - 2, 10, 5, colors.stone);
  rect(x + grip, y - 10, 2, 8, colors.ochre);
  rect(x + grip - 1, y - 11, 4, 3, colors.gold);

  if (millEntryPotion) drawMillItem('potion', millEntryPotion.x - 4, millEntryPotion.y - 7);
  const sprites = [
    ...millEntryCrates.map(crate => [crate.y + crate.h, () => drawMillEntryCrate(crate)]),
    ...millEntrySpiders.map(spider => [spider.y, () => drawMillSpider(spider)]),
    [player.y, drawTraveler]
  ];
  sprites.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
}

function hitMillSpider(spider, damage) {
  spider.hp = Math.max(0, spider.hp - damage);
  playSound([172, 91]);
  if (spider.hp > 0) return true;
  const first = state.room === 'millEntry' && millEntrySpiders.every(other => other.defeatedAt === null);
  spider.defeatedAt = now;
  if (first) millEntryPotion = {x: spider.x, y: spider.y};
  if (state.room === 'millVault') dropVaultSpiderLoot(spider);
  if (state.room === 'millSluice') dropSluiceSpiderLoot(spider);
  return true;
}
function strikeMillSpider(spiders, dx, dy, range, height) {
  if (height >= 14) return false;
  let target = null;
  let nearest = Infinity;
  for (const spider of spiders) {
    if (spider.defeatedAt !== null) continue;
    const x = spider.x - player.x, y = spider.y - player.y;
    const forward = x * dx + y * dy;
    if (forward < -3 || forward > range + 8 || Math.abs(x * dy - y * dx) > 14) continue;
    const distance = Math.hypot(x, y);
    if (distance < nearest) {
      target = spider;
      nearest = distance;
    }
  }
  return target ? hitMillSpider(target, state.equipped ? 11 : 10) : false;
}
function shootMillSpider(spiders, arrow) {
  if (arrow.height >= 14) return false;
  const spider = spiders.find(target => target.defeatedAt === null &&
    Math.abs(arrow.x - target.x) <= 8 && Math.abs(arrow.y - target.y - arrow.height / 2) <= 9);
  return spider ? hitMillSpider(spider, 11) : false;
}

function advanceMillSpiders(elapsed, spiders, blocked) {
  state.hurtFor = Math.max(0, state.hurtFor - elapsed);
  for (const spider of spiders) {
    if (spider.defeatedAt !== null) continue;
    spider.nextTurnIn -= elapsed;
    if (spider.nextTurnIn <= 0) {
      spider.direction = spider.direction ? null : Object.values(directions)[Math.floor(Math.random() * 4)];
      spider.nextTurnIn = (spider.direction ? 350 : 210) + Math.random() * 430;
    }
    if (spider.direction) {
      const x = spider.x + spider.direction.x * elapsed * 0.032;
      const y = spider.y + spider.direction.y * elapsed * 0.032;
      if (x >= 36 && x <= 224 && y >= 91 && y <= 208 && !blocked(x, y)) {
        spider.x = x;
        spider.y = y;
      } else {
        spider.direction = null;
        spider.nextTurnIn = 260;
      }
    }
    if (state.hurtFor || jumpHeight() >= 7 || !near(spider.x, spider.y, 10, 7)) continue;
    if (hurtInMill('The spiders drove you back.')) return;
  }
}

function hurtInMill(respawnMessage, damage = 3) {
  state.hp = Math.max(0, state.hp - damage);
  playSound([130, 90]);
  if (state.hp === 0) {
    state.hp = maxHp();
    enterRoom(state.room);
    state.hurtFor = 650;
    notify(respawnMessage);
    return true;
  }
  state.hurtFor = 900;
  announce('You took a hit. ' + state.hp + ' HP left.');
  return false;
}
