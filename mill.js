'use strict';

const millShopDoor = {x: 188, y: 115};
const millCounter = [
  {x: 93, y: 117, w: 87, h: 10, height: 32},
  {x: 166, y: 126, w: 14, h: 19, height: 32}
];
const millVillageGate = {x: 23, y: 144, w: 9, h: 21, height: 32};
const millServiceGate = {x: 168, y: 193, w: 43, h: 8, height: 32};
const millGrassGemIndices = new Set([1, 4, 8, 12, 15, 18]);
const millGrass = Array.from({length: 20}, (_, i) => ({
  x: 37 + (i % 5) * 16, y: 65 + Math.floor(i / 5) * 16,
  cutAt: null, dropsGem: millGrassGemIndices.has(i), gemOnGround: false
}));
const millStock = [
  {id: 'potion', label: 'Potion', cost: 3, detail: 'Restores one life star'},
  {id: 'bow', label: 'Grass Bow', cost: 10, detail: 'STR +1'},
  {id: 'shield', label: 'Grass Shield', cost: 10, detail: 'DEF +1'}
];

const millResale = {
  dagger: {cost:5, owned:'hasDagger', equipped:'equipped'},
  armor: {cost:8, sold:'armorSold', equipped:'armorEquipped'},
  helmet: {cost:10, owned:'hasHelmet', equipped:'helmetEquipped'},
  note: {cost:3, owned:'hasNote'},
  plank: {cost:3, owned:'hasPlank'},
  potion: {cost:millStock[0].cost, owned:'potion'},
  bow: {cost:millStock[1].cost, owned:'bow', equipped:'bowEquipped'},
  shield: {cost:millStock[2].cost, owned:'shield', equipped:'shieldEquipped'}
};
const resalePrice = price => Math.floor(price / 2);
function millSaleItems() {
  return packItems().filter(item => millResale[item.id]);
}
function sellMillItem() {
  const item = millSaleItems()[state.shopCursor];
  if (!item) return;
  const {cost, owned, sold, equipped} = millResale[item.id];
  if (item.id === 'potion') state.potion--;
  else if (owned) state[owned] = false;
  else state[sold] = true;
  if (equipped) state[equipped] = false;
  state.hp = Math.min(state.hp, maxHp());
  state.gems += resalePrice(cost);
  state.shopCursor = Math.max(0, Math.min(state.shopCursor, millSaleItems().length - 1));
  state.shopNotice = (item.id === 'potion' ? 'Potion' : item.label) + ' sold.';
  announce(state.shopNotice);
  playSound([300, 370]);
}

function drawMillItem(id, x, y) {
  if (id === 'potion') {
    rect(x + 2, y, 4, 2, colors.ochre);
    rect(x + 2, y + 2, 4, 3, colors.blueLight);
    rect(x, y + 4, 8, 6, colors.ink);
    rect(x + 1, y + 5, 6, 4, colors.red);
    rect(x + 2, y + 5, 1, 2, colors.cream);
  } else if (id === 'bow') {
    rect(x + 2, y, 3, 1, colors.ochre);
    rect(x + 4, y + 1, 2, 2, colors.gold);
    rect(x + 5, y + 3, 2, 4, colors.gold);
    rect(x + 4, y + 7, 2, 2, colors.gold);
    rect(x + 2, y + 9, 3, 1, colors.ochre);
    rect(x + 2, y + 1, 1, 8, colors.green);
  } else if (id === 'shield') {
    rect(x, y, 9, 7, colors.ink);
    rect(x + 1, y + 1, 7, 6, colors.green);
    rect(x + 1, y + 7, 7, 1, colors.ochre);
    rect(x + 2, y + 8, 5, 1, colors.gold);
    rect(x + 3, y + 9, 3, 1, colors.ochre);
    rect(x + 4, y + 2, 1, 6, colors.gold);
  } else if (id === 'note') {
    drawGrainNote(x, y);
  } else if (id === 'helmet') {
    drawVaultHelmet(x - 1, y);
  } else if (id === 'life-star') {
    drawLifeStar(x + 4, y);
  } else if (id === 'scent') {
    drawScentIcon(x, y);
  }
}

function drawMillGrass() {
  for (const tile of millGrass) {
    const {x, y, cutAt} = tile;
    rect(x - 5, y + 3, 12, 4, yardColors.grassDark);
    if (cutAt === null) {
      const sway = Math.floor(now / 210 + x) % 2;
      rect(x - 5, y - 2 + sway, 2, 6, colors.green);
      rect(x - 2, y - 5, 2, 10, yardColors.grassLight);
      rect(x, y - 6 + sway, 2, 11, colors.green);
      rect(x + 2, y - 2, 2, 7, yardColors.grassLight);
      rect(x + 4, y - 4 - sway, 2, 8, colors.green);
    } else {
      rect(x - 3, y + 2, 2, 3, colors.green);
      rect(x + 2, y + 1, 2, 4, yardColors.grassLight);
      const spread = Math.floor((now - cutAt) / 35);
      if (spread < 7) {
        rect(x - 2 - spread, y - 2 - spread, 2, 1, colors.green);
        rect(x + spread, y - 4 - spread, 2, 1, colors.gold);
      }
      if (tile.gemOnGround) drawGem(x, y);
    }
  }
}

function drawMillStorefront() {
  rect(157, 73, 66, 46, colors.ink);
  rect(160, 74, 60, 41, colors.edge);
  for (let y = 78; y < 114; y += 6) {
    rect(161, y, 58, 4, colors.plankLight);
    rect(161, y, 58, 1, colors.ochre);
  }
  for (let row = 0; row < 6; row++) {
    const x = 173 - row * 4;
    rect(x, 51 + row * 4, 380 - 2 * x, 4, yardColors.roof);
    rect(x, 54 + row * 4, 380 - 2 * x, 1, yardColors.roofEdge);
  }
  rect(151, 75, 78, 4, colors.ink);
  rect(153, 75, 74, 1, yardColors.roofEdge);
  for (const x of [165, 202]) {
    rect(x, 84, 14, 15, colors.ink);
    rect(x + 2, 86, 10, 10, colors.gold);
    rect(x + 6, 86, 2, 10, colors.ochre);
    rect(x + 1, 96, 12, 2, colors.edge);
  }
  rect(178, 98, 20, 18, colors.ink);
  rect(181, 100, 14, 15, colors.shadow);
  rect(176, 115, 24, 4, colors.ochre);
  rect(178, 115, 20, 1, colors.gold);
  rect(199, 102, 4, 6, colors.ink);
  rect(200, 103, 2, 3, Math.floor(now / 190) % 3 === 0 ? colors.fire : colors.gold);
}

function drawMillApproach() {
  rect(0, 0, 256, 240, colors.ink);
  rect(12, 27, 232, 193, yardColors.grassDark);
  rect(18, 29, 219, 187, yardColors.grass);
  rect(112, 27, 32, 132, yardColors.dirtDark);
  rect(116, 27, 24, 129, yardColors.dirt);
  rect(19, 144, 225, 25, yardColors.dirtDark);
  rect(20, 148, 224, 17, yardColors.dirt);
  rect(176, 115, 24, 32, yardColors.dirtDark);
  rect(180, 117, 16, 34, yardColors.dirt);
  rect(178, 165, 23, 32, yardColors.dirtDark);
  rect(181, 168, 17, 25, yardColors.dirt);
  for (let i = 0; i < 110; i++) {
    const x = 19 + i * 79 % 215;
    const y = 29 + i * 53 % 183;
    const path = (x >= 113 && x <= 142 && y < 166) || (y > 146 && y < 166) ||
      (x >= 178 && x < 201 && y > 112 && y < 199);
    rect(x, y, 2 + i % 4, 1, path ? yardColors.grit : yardColors.grassLight);
  }
  rect(29, 55, 79, 67, yardColors.grassDark);
  rect(31, 57, 75, 62, '#344632');
  for (let y = 72; y <= 120; y += 16) rect(32, y, 72, 1, yardColors.grass);
  drawMillGrass();
  drawMillStorefront();
  rect(22, 142, 9, 26, colors.ink);
  for (let y = 144; y < 166; y += 4) rect(24, y, 6, 2, colors.stone);
  rect(23, 141, 8, 3, colors.ochre);
  rect(23, 166, 8, 3, colors.ochre);
  drawYardGate(millServiceGate, false);
  rect(216, 144, 14, 2, colors.ink);
  rect(221, 147, 3, 10, colors.edge);
  rect(214, 143, 16, 4, colors.ochre);
  rect(225, 141, 2, 8, colors.gold);
  rect(228, 143, 2, 4, colors.gold);
  drawTraveler();
  const rain = Math.floor(now / 76);
  for (let i = 0; i < 38; i++) {
    rect(13 + ((i * 41 - rain) % 228 + 228) % 228, 28 + (i * 53 + rain * 5) % 190, 1, 3, yardColors.wet);
  }
}

function drawMillTrophy() {
  const x = 121, y = 48;
  rect(x - 14, y - 8, 33, 50, colors.ink);
  rect(x - 12, y - 6, 29, 45, colors.edge);
  rect(x, y - 6, 5, 3, colors.ochre);
  rect(x + 1, y - 4, 2, 9, colors.gold);
  rect(x - 3, y + 1, 11, 3, colors.gold);
  rect(x - 4, y + 3, 4, 10, yardColors.fur);
  rect(x + 5, y + 3, 4, 10, yardColors.fur);
  rect(x - 5, y + 11, 15, 12, colors.ink);
  rect(x - 3, y + 11, 11, 12, yardColors.fur);
  rect(x - 8, y + 16, 4, 15, yardColors.pelt);
  rect(x + 9, y + 16, 4, 15, yardColors.pelt);
  rect(x - 4, y + 21, 13, 9, yardColors.pelt);
  rect(x - 3, y + 28, 3, 6, yardColors.fur);
  rect(x + 5, y + 28, 3, 6, yardColors.fur);
  rect(x, y + 22, 5, 4, yardColors.fur);
  rect(x - 2, y + 26, 2, 1, colors.ink);
  rect(x + 5, y + 26, 2, 1, colors.ink);
}

const millShopkeeperSprite = [
  '......kkkkkkk......',
  '....kkbbrrbbbkk....',
  '...kkbrrrbbbbbbk...',
  '...kbrrbbbbbbcbk...',
  '...kbbbbbbcshsbk...',
  '...kbbbcshhhscbk...',
  '...kbcshhhhscbk....',
  '..kcbcsshhssbck....',
  '..kcscksHskscck....',
  '..kcssssHssscsk....',
  '...kcssshcssck.....',
  '...kbcsssssbbk.....',
  '....kbhsshbbk......',
  '.....kbbbbbkk......',
  '....kkkccckkkk.....',
  '...ktaaksktaatk....',
  '..kttaatkttaatkk...',
  '.ktttaattttaatttk..',
  '.kTTtaatTTtaatTTk..',
  '.kttkaaaaaaakaTTk..',
  '.kkkkaaaaaaakkkkk..'
];
const millShopkeeperColors = {
  k: '#211b25', t: '#395b54', T: '#65937c', b: '#53352f', r: '#8a5b43',
  c: '#a15c46', s: '#d59464', h: '#e8b17b', H: '#f1c48c', a: '#a77552'
};

function drawMillShopkeeper() {
  millShopkeeperSprite.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = millShopkeeperColors[row[x]];
      if (color) rect(119 + x, 92 + y, 1, 1, color);
    }
  });
}

function drawMillShop() {
  rect(0, 0, 256, 240, colors.ink);
  rect(12, 27, 232, 193, colors.shadow);
  rect(17, 34, 222, 62, colors.edge);
  for (let y = 35; y < 95; y += 8) {
    rect(17, y, 222, 6, colors.plank);
    rect(17, y, 222, 1, colors.plankLight);
  }
  rect(17, 95, 222, 122, colors.plank);
  for (let y = 97; y < 216; y += 8) {
    rect(17, y, 222, 1, colors.edge);
    rect(17, y + 1, 222, 1, colors.plankLight);
    for (let x = 23 + y % 17; x < 237; x += 27) rect(x, y, 1, 8, colors.edge);
  }
  drawMillTrophy();
  for (const x of [36, 169]) {
    rect(x - 2, 54, 51, 36, colors.ink);
    rect(x, 57, 47, 30, colors.plankLight);
    rect(x, 72, 47, 3, colors.gold);
    rect(x, 86, 47, 2, colors.ochre);
    drawMillItem('potion', x + 7, 62);
    drawMillItem(x === 36 ? 'shield' : 'bow', x + 26, 62);
    drawMillItem('potion', x + 22, 76);
    rect(x + 5, 78, 7, 8, colors.blue);
  }
  rect(95, 146, 66, 50, colors.edge);
  rect(97, 148, 62, 46, colors.ochre);
  rect(99, 150, 58, 42, colors.redDark);
  rect(101, 152, 54, 38, colors.red);
  rect(126, 155, 3, 29, colors.ochre);
  rect(113, 168, 29, 3, colors.ochre);
  rect(115, 211, 26, 8, colors.ink);
  rect(117, 211, 22, 4, colors.ochre);
  const behindCounter = player.y < 129;
  if (behindCounter) drawTraveler();
  drawMillShopkeeper();
  rect(92, 111, 89, 18, colors.ink);
  rect(94, 112, 85, 10, colors.ochre);
  rect(94, 112, 85, 2, colors.gold);
  rect(94, 122, 85, 5, colors.edge);
  rect(165, 123, 16, 23, colors.ink);
  rect(167, 123, 12, 17, colors.ochre);
  rect(177, 124, 2, 15, colors.gold);
  drawMillItem('potion', 105, 108);
  drawMillItem('shield', 153, 108);
  if (!behindCounter) drawTraveler();
}

function blocksMillMovement(room, x, y) {
  if (room === 'millShop') return millCounter.some(object => overlaps(object, x, y));
  const atShopDoor = Math.abs(x - millShopDoor.x) <= 9 && y >= millShopDoor.y - 1;
  if (x + 4 > 158 && x - 4 < 222 && y > 54 && y < 117 && !atShopDoor) return true;
  return [millVillageGate, millServiceGate].some(object => overlaps(object, x, y));
}

function millPrompt() {
  if (state.room === 'millShop') {
    return near(128, 135, 23, 8) ? 'Shopkeeper   A Talk' : '';
  }
  if (near(28, 154, 14, 12)) return 'Village Gate';
  if (near(189, 194, 27, 10)) return 'Service Gate';
  if (near(millShopDoor.x, 124, 12, 7)) return 'Mill Shop';
  if (near(221, 154, 16, 9)) return 'Road to the mill';
  return '';
}

function millAction() {
  const prompt = millPrompt();
  if (prompt === 'Shopkeeper   A Talk') {
    state.mode = 'shop';
    state.shopStage = 'hello';
    announce('Shopkeeper. Hello!');
    playSound([260, 390]);
  } else if (prompt === 'Village Gate') {
    notify('The village gate is locked');
  } else if (prompt === 'Service Gate') {
    notify('Latched from the mill side');
  } else {
    attack();
  }
}

function drawMillMenu() {
  if (state.shopStage === 'buy' || state.shopStage === 'sell') {
    const selling = state.shopStage === 'sell';
    const items = selling ? millSaleItems() : millStock;
    const verb = selling ? 'Sell' : 'Buy';
    const height = Math.max(110, 67 + items.length * 12);
    panel(verb.toUpperCase() + '   ' + state.gems + ' GEMS', [], 'D-PAD Move   A ' + verb + '   B Back', height);
    items.forEach((item, i) => {
      const y = 98 + i * 12;
      if (i === state.shopCursor) rect(39, y - 1, 178, 11, colors.blue);
      if (item.id === 'dagger') drawDagger(48, y + 6);
      else if (item.id === 'armor') drawStrawArmor(46, y, 1);
      else if (item.id === 'plank') rect(46, y + 4, 9, 3, colors.plankLight);
      else drawMillItem(item.id, 46, y);
      const price = selling ? resalePrice(millResale[item.id].cost) : item.cost;
      text(item.label, 62, y + 1, colors.cream, 8);
      text(price + ' gems', 209, y + 1, colors.gold, 8, 'right');
    });
    const notice = state.shopNotice || (items.length ? '' : 'You have nothing to sell.');
    if (notice) text(notice, 128, 101 + items.length * 12, colors.gold, 7, 'center');
    return;
  }
  if (state.shopStage === 'choice') {
    panel('SHOPKEEPER', ['What can I get for you?'], 'D-PAD Move   A Select   B Back');
    rect(state.shopChoice ? 134 : 77, 120, 45, 14, colors.blue);
    text('BUY', 99, 123, colors.cream, 9, 'center');
    text('SELL', 156, 123, colors.cream, 9, 'center');
    return;
  }
  panel('SHOPKEEPER', ['Hello!'], 'A Continue   B Back');
}

function selectMillOption(direction) {
  if (state.shopStage === 'choice') {
    state.shopChoice = Number(direction === 'right' || direction === 'down');
    announce(state.shopChoice ? 'Sell' : 'Buy');
  } else if (state.shopStage === 'buy' || state.shopStage === 'sell') {
    const items = state.shopStage === 'sell' ? millSaleItems() : millStock;
    if (!items.length) return;
    const delta = direction === 'up' || direction === 'left' ? -1 : 1;
    state.shopCursor = (state.shopCursor + items.length + delta) % items.length;
    state.shopNotice = '';
    announce(items[state.shopCursor].label);
  }
}

function useMillMenu(key) {
  if (key === 'b') {
    if (state.shopStage === 'buy' || state.shopStage === 'sell') state.shopStage = 'choice';
    else state.mode = 'play';
  } else if (key === 'a') {
    if (state.shopStage === 'hello') {
      state.shopStage = 'choice';
      state.shopChoice = 0;
      announce('What can I get for you? Buy or Sell.');
    } else if (state.shopStage === 'choice') {
      state.shopStage = state.shopChoice ? 'sell' : 'buy';
      state.shopCursor = 0;
      state.shopNotice = '';
      announce(state.shopChoice ? 'Sell items from your pack.' : 'Buy. Potion, Grass Bow, Grass Shield.');
    } else if (state.shopStage === 'sell') {
      sellMillItem();
    } else {
      buyMillItem();
    }
  }
}
function buyMillItem() {
  const item = millStock[state.shopCursor];
  if (state[item.id] && item.id !== 'potion') {
    state.shopNotice = 'You already own this.';
    announce(state.shopNotice);
    return;
  }
  if (state.gems < item.cost) {
    state.shopNotice = 'Not enough gems.';
    announce(state.shopNotice);
    return;
  }
  state.gems -= item.cost;
  if (item.id === 'potion') state.potion++;
  else state[item.id] = true;
  state.acquiredItem = item.id;
  state.acquiredAt = now;
  state.dialogue = [item.label.toUpperCase() + ' BOUGHT', item.detail];
  state.shopNotice = '';
  announce(item.label + ' bought.');
  playSound([330, 440, 660]);
}
function cutMillGrass(tile) {
  if (!tile) return false;
  tile.cutAt = now;
  tile.gemOnGround = tile.dropsGem;
  playSound([191, 135]);
  return true;
}

function cutMillGrassInStrike(dx, dy, range, height) {
  if (height >= 11) return false;
  // Cover the visible swing as well as the ground line in front of the traveler.
  const handLine = dx ? player.y - 8 - height : player.x + 6;
  const groundLine = dx ? player.y : player.x;
  let target = null;
  let bestScore = Infinity;
  for (const tile of millGrass) {
    if (tile.cutAt !== null) continue;
    const forward = (tile.x - player.x) * dx + (tile.y - player.y) * dy;
    if (forward < -3 || forward > range + 7) continue;
    const side = dx ? tile.y : tile.x;
    const handGap = Math.abs(side - handLine);
    const groundGap = Math.abs(side - groundLine);
    if (Math.min(handGap, groundGap) > 9) continue;
    const score = handGap + groundGap * 0.04 + Math.max(0, forward) * 0.1;
    if (score < bestScore) {
      target = tile;
      bestScore = score;
    }
  }
  return cutMillGrass(target);
}

function cutMillGrassWithArrow(arrow) {
  if (state.room !== 'millApproach' || arrow.height >= 11) return false;
  const tipY = arrow.y - arrow.height - 8;
  let target = null;
  let bestScore = Infinity;
  for (const tile of millGrass) {
    if (tile.cutAt !== null || Math.abs(tile.x - arrow.x) > 7) continue;
    const forward = (tile.x - arrow.startX) * arrow.dx + (tile.y - arrow.startY) * arrow.dy;
    if (forward < -3) continue;
    const tipGap = Math.abs(tile.y - tipY);
    if (Math.min(tipGap, Math.abs(tile.y - arrow.y)) > 8) continue;
    const score = tipGap + Math.abs(tile.x - arrow.x);
    if (score < bestScore) {
      target = tile;
      bestScore = score;
    }
  }
  return cutMillGrass(target);
}
function collectMillGrassGems() {
  if (state.jump) return;
  for (const tile of millGrass) {
    if (!tile.gemOnGround || !near(tile.x, tile.y, 7, 6)) continue;
    tile.gemOnGround = false;
    state.gems++;
    notify('Picked up a gem.');
    playSound([660, 880, 1100]);
  }
}
function drawMillArrow() {
  const arrow = state.arrow;
  if (!arrow) return;
  const {x, y, dx, dy, height} = arrow;
  const top = y - height - 8;
  rect(Math.min(x, x - dx * 7), Math.min(top, top - dy * 7), Math.abs(dx) * 7 + 1, Math.abs(dy) * 7 + 1, colors.ochre);
  rect(x - 1, top - 1, 3, 3, colors.blueLight);
  rect(x + dx, top + dy, 2, 2, colors.cream);
}
function advanceMillArrow(elapsed) {
  const arrow = state.arrow;
  if (!arrow) return;
  const steps = Math.min(arrow.range, arrow.distance + elapsed * 0.49);
  const next = Math.floor(steps);
  for (let i = Math.floor(arrow.distance) + 1; i <= next; i++) {
    arrow.x = arrow.startX + i * arrow.dx;
    arrow.y = arrow.startY + i * arrow.dy;
    if (arrow.x < 12 || arrow.x > 244 || arrow.y < 27 || arrow.y > 220 ||
        cutMillGrassWithArrow(arrow) ||
        (state.room === 'millGrain' && (strikeGrainCrate(arrow.x, arrow.y, arrow.height) ||
          blocksMillGrain(arrow.x, arrow.y))) ||
        (state.room === 'millSluice' && (blocksMillSluice(arrow.x, arrow.y) || shootSluiceEnemy(arrow))) ||
        (state.room === 'millStorage' && (strikeStorageCrate(arrow.x, arrow.y, arrow.height) ||
          blocksMillStorage(arrow.x, arrow.y))) ||
        (state.room === 'millVault' && (blocksMillVault(arrow.x, arrow.y) || shootMillSpider(vaultSpiders, arrow))) ||
        (state.room === 'millPress' && (blocksMillPress(arrow.x, arrow.y) || shootMillSpider(pressSpiders, arrow))) ||
        (state.room === 'millEntry' && (blocksMillEntry(arrow.x, arrow.y) || shootMillSpider(millEntrySpiders, arrow))) ||
        (state.room === 'inn' && strikeInnCrate(arrow.x, arrow.y, arrow.height)) ||
        (state.room === 'ditch' && arrow.height < 17 && nearDitchWolf(arrow.x, arrow.y) && hitDitchWolf(11))) {
      state.arrow = null;
      return;
    }
  }
  arrow.distance = steps;
  if (steps >= arrow.range) state.arrow = null;
}
