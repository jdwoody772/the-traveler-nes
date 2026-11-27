'use strict';

const storageWestY = 181;
const storageStairs = {x: 111, y: 123, w: 34, h: 29, lip: 155};
const storageSacks = {x: 39, y: 91, w: 43, h: 21};
const storageShelf = {x: 164, y: 85, w: 53, h: 22};
const storageCrateRewards = [5, 5, 'star', null, null, null, null, null, null, null];
for (let i = storageCrateRewards.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [storageCrateRewards[i], storageCrateRewards[j]] = [storageCrateRewards[j], storageCrateRewards[i]];
}
const storageCrates = [[92, 97], [124, 97], [36, 133], [66, 149], [164, 132],
  [197, 140], [48, 196], [87, 195], [154, 191], [195, 191]].map(([x, y], i) => ({
  x, y, w: 23, h: 15, brokenAt: null, reward: storageCrateRewards[i]
}));
const storageDrops = [];
let storageStairsOpen = false;

function blocksMillStorage(x, y) {
  return overlaps(storageSacks, x, y) || overlaps(storageShelf, x, y) ||
    storageCrates.some(crate => crate.brokenAt === null && overlaps(crate, x, y)) ||
    (storageStairsOpen && overlaps(storageStairs, x, y));
}
function strikeStorageCrate(x, y, height) {
  if (height >= 16) return false;
  const crate = storageCrates.find(box => box.brokenAt === null && x >= box.x - 6 &&
    x <= box.x + box.w + 6 && y >= box.y - 6 && y <= box.y + box.h + 6);
  if (!crate) return false;
  crate.brokenAt = now;
  if (crate.reward !== null) storageDrops.push({x: crate.x + crate.w / 2, y: crate.y + crate.h, reward: crate.reward});
  playSound([135, 82]);
  if (storageCrates.every(box => box.brokenAt !== null)) {
    storageStairsOpen = true;
    if (overlaps(storageStairs, player.x, player.y)) {
      player.y = storageStairs.lip + 6;
      state.jump = null;
    }
    notify('A stairway opens!');
    playSound([392, 523, 659, 784, 1047]);
  }
  return true;
}
function collectStorageDrops() {
  if (state.jump) return;
  const index = storageDrops.findIndex(drop => near(drop.x, drop.y, 9, 8));
  if (index < 0) return;
  const [drop] = storageDrops.splice(index, 1);
  if (drop.reward === 'star') {
    state.lifeStars++;
    state.hp += hpPerStar();
    state.acquiredItem = 'life-star';
    state.acquiredAt = now;
    state.dialogue = ['MAX LIFE +1 STAR', 'Your second life star is permanent'];
    announce('Maximum life increased by one star.');
    playSound([392, 523, 659, 784]);
  } else {
    state.gems += drop.reward;
    notify('Picked up ' + drop.reward + ' gems.');
    playSound([660, 880, 1100]);
  }
}
function drawStorageStairs() {
  const {x, y, w, h} = storageStairs;
  rect(x - 2, y - 2, w + 4, h + 4, colors.ink);
  rect(x, y, w, h, colors.slate);
  rect(x + 2, y + 2, w - 4, h - 4, colors.ink);
  for (let i = 0; i < 5; i++) {
    const stepY = y + 6 + i * 4;
    rect(x + 7 - i, stepY, w - 14 + i * 2, 3, i <= 1 ? colors.slate : colors.wall);
    rect(x + 7 - i, stepY, w - 14 + i * 2, 1, i <= 1 ? colors.wall : colors.stone);
  }
  rect(x + 3, y + h - 1, w - 6, 2, colors.ochre);
}
function drawStorageShelf() {
  const {x, y, w} = storageShelf;
  rect(x, y - 10, w, 34, colors.ink);
  rect(x + 2, y - 8, w - 4, 29, colors.edge);
  for (const offset of [3, 18, 31, 42]) {
    rect(x + offset, y - 3, 6, 9, colors.stone);
    rect(x + offset + 1, y - 5, 3, 2, colors.blueLight);
    rect(x + offset, y + 9, 7, 7, colors.ochre);
    rect(x + offset + 1, y + 9, 4, 1, colors.gold);
  }
  rect(x + 2, y + 5, w - 4, 2, colors.plankLight);
  rect(x + 2, y + 16, w - 4, 3, colors.plankLight);
}
function drawMillStorage() {
  rect(0, 0, 256, 240, colors.ink);
  rect(14, 31, 228, 190, colors.shadow);
  rect(20, 34, 216, 47, colors.slate);
  for (let y = 38; y < 81; y += 8) {
    rect(20, y, 216, 1, colors.ink);
    for (let x = 23 + y % 17; x < 236; x += 21) rect(x, y + 1, 1, 7, colors.ink);
  }
  rect(20, 81, 216, 137, colors.plank);
  for (let y = 84; y < 218; y += 8) {
    rect(20, y, 216, 1, colors.edge);
    rect(20, y + 1, 216, 1, colors.plankLight);
    for (let x = 24 + y % 20; x < 231; x += 30) rect(x, y + 2, 1, 6, colors.edge);
  }
  for (const x of [26, 116, 223]) {
    rect(x, 34, 5, 46, colors.edge);
    rect(x + 1, 34, 1, 45, colors.plankLight);
  }
  drawPressLantern(70, 57);
  drawPressLantern(178, 57);
  rect(16, storageWestY - 13, 18, 26, colors.ink);
  rect(20, storageWestY - 10, 11, 20, colors.edge);
  rect(23, storageWestY - 9, 6, 18, colors.shadow);
  rect(30, storageWestY - 10, 3, 21, colors.ochre);
  if (storageStairsOpen) drawStorageStairs();
  for (const crate of storageCrates) {
    if (crate.brokenAt !== null) drawBrokenGrainCrate(crate);
  }
  const actors = [[player.y, drawTraveler], [storageShelf.y + storageShelf.h, drawStorageShelf],
    [storageSacks.y + storageSacks.h, () => drawGrainSacks(storageSacks)]];
  for (const crate of storageCrates) {
    if (crate.brokenAt === null) actors.push([crate.y + crate.h, () => drawMillEntryCrate(crate)]);
  }
  for (const {x, y, reward} of storageDrops) {
    actors.push([y, () => {
      if (reward === 'star') drawLifeStar(x, y - 10);
      else drawGem(x, y - 5);
    }]);
  }
  actors.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
}
