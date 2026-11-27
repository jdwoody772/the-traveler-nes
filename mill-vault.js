'use strict';

const vaultSouthY = 218;
const vaultGrate = {x: 104, y: 116, w: 48, h: 11};
const vaultWalls = [{x: 14, y: 116, w: 90, h: 11}, {x: 152, y: 116, w: 90, h: 11}];
const vaultChest = {x: 115, y: 92, w: 26, h: 13};
const vaultLevers = ['I', 'II', 'III'].map((mark, i) => ({x: 53 + i * 75, y: 157, mark}));
const vaultSequence = ['I', 'III', 'II'];
const vaultSpiders = createMillSpiders([[36, 180], [82, 174], [119, 149], [171, 195], [212, 153]]);
let vaultProgress = 0;
let vaultOpenedAt = null;
let vaultChestOpenedAt = null;
let vaultPotion = null;
let vaultGem = null;
const vaultGrateTravel = 360;

const helmetFront = [
  '....kkkkkk....',
  '..kksssssokk..',
  '.ksspspssopok.',
  '.kpspspspopok.',
  'kspspspspospok',
  'kpssssspsosspk',
  'koskkkkkkkkosk',
  'kopk......kpok',
  '.kok......kok.',
  '.kok......kok.',
  '..kk......kk..'
];
const helmetBack = [
  '....kkkkkk....',
  '..kksssssokk..',
  '.ksspspssopok.',
  '.kpspspspopok.',
  'kspspspspospok',
  'kpspspsosopspk',
  'kospspspsoposk',
  'kpospspspospok',
  '.kosoooooosok.',
  '.kkopspopookk.',
  '...kkkkkkkk...'
];
const helmetRight = [
  '...kkkkkk.....',
  '..kssspsskk...',
  '.kpspspssook..',
  'kpspspspsosok.',
  'kspspspspspok.',
  'kpspsopsokkkk.',
  'kospspsok.....',
  'kpsopsok......',
  '.kospsok......',
  '.kospok.......',
  '..kkkk........'
];
const helmetLeft = helmetRight.map(row => [...row].reverse().join(''));
const helmetSprites = {up: helmetBack, down: helmetFront, right: helmetRight, left: helmetLeft};
function drawVaultHelmet(x, y, facing = 'down') {
  const palette = {k: colors.ink, s: colors.gold, p: colors.cream, o: colors.ochre};
  helmetSprites[facing].forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = palette[row[i]];
      if (color) rect(x + i, y + j, 1, 1, color);
    }
  });
}

function vaultGrateOpen() {
  return vaultOpenedAt !== null && now - vaultOpenedAt >= vaultGrateTravel;
}
function blocksMillVault(x, y) {
  return (vaultWalls.some(wall => overlaps(wall, x, y)) ||
    (!vaultGrateOpen() && overlaps(vaultGrate, x, y)) || overlaps(vaultChest, x, y));
}

function nearbyVaultLever() {
  return vaultOpenedAt === null ? vaultLevers.find(lever => near(lever.x, lever.y, 14, 10)) : null;
}
function vaultPrompt() {
  if (vaultPotion && near(vaultPotion.x, vaultPotion.y, 11, 9)) return 'Potion   A Pick up';
  if (near(43, 198, 12, 9)) return 'Mill Engraving   A Read';
  const lever = nearbyVaultLever();
  if (lever) return 'Lever ' + lever.mark + '   A Pull';
  if (vaultGrateOpen() && vaultChestOpenedAt === null && near(128, 106, 20, 10)) return 'Treasure Chest   A Open';
  if (near(128, 129, 18, 7) && vaultOpenedAt === null) return 'Locked Grate';
  return '';
}
function pullVaultLever(mark) {
  if (mark !== vaultSequence[vaultProgress]) {
    vaultProgress = 0;
    notify('The levers reset.');
    playSound([171, 113]);
    return;
  }
  vaultProgress++;
  if (vaultProgress === vaultSequence.length) {
    vaultOpenedAt = now;
    notify('The vault grate rises.');
  } else {
    notify('Gears engaged ' + vaultProgress + '/3');
  }
  playSound([130, 196, 294]);
}
function vaultAction() {
  const prompt = vaultPrompt();
  if (prompt === 'Potion   A Pick up') {
    vaultPotion = null;
    state.potion++;
    notify('Potion obtained');
    playSound([330, 440, 660]);
  } else if (prompt === 'Mill Engraving   A Read') {
    state.dialogue = ['MILL ENGRAVING', 'I  →  III  →  II'];
    announce('Mill engraving. One, three, two.');
  } else if (prompt.startsWith('Lever ')) {
    pullVaultLever(nearbyVaultLever().mark);
  } else if (prompt === 'Treasure Chest   A Open') {
    vaultChestOpenedAt = now;
    state.hasHelmet = true;
    state.acquiredAt = now;
    state.acquiredItem = 'helmet';
    state.dialogue = ['STRAW HELMET OBTAINED', 'DEF +1 when equipped'];
    announce('Straw Helmet obtained. DEF plus one when equipped.');
    playSound([330, 440, 660]);
  } else if (prompt === 'Locked Grate') {
    notify('The levers control it.');
  } else {
    attack();
  }
}
function dropVaultSpiderLoot(spider) {
  const defeated = vaultSpiders.filter(target => target.defeatedAt !== null).length;
  if (defeated === 2) vaultPotion = {x: spider.x, y: spider.y};
  if (defeated === vaultSpiders.length) vaultGem = {x: spider.x, y: spider.y};
}
function collectVaultGem() {
  if (state.jump || !vaultGem || !near(vaultGem.x, vaultGem.y, 9, 7)) return;
  vaultGem = null;
  state.gems += 5;
  notify('Picked up 5 gems.');
  playSound([660, 880, 1100]);
}

function drawVaultChest() {
  const {x, y, w, h} = vaultChest;
  const lift = vaultChestOpenedAt === null ? 0 : Math.min(8, Math.floor((now - vaultChestOpenedAt) / 25) + 1);
  rect(x + 2, y + 6, w + 2, h - 2, colors.shadow);
  rect(x, y, w, h, colors.ink);
  rect(x + 2, y + 4, w - 4, h - 5, colors.plankLight);
  rect(x + 2, y + 4, w - 4, 2, colors.ochre);
  rect(x + 3, y + 5, 2, h - 7, colors.gold);
  rect(x + w - 5, y + 5, 2, h - 7, colors.gold);
  rect(x, y - 5 - lift, w, 9, colors.ink);
  rect(x + 2, y - 4 - lift, w - 4, 6, colors.ochre);
  rect(x + 2, y - 4 - lift, w - 4, 1, colors.gold);
  rect(x + 10, y + 1 - lift, 6, 5, colors.gold);
  rect(x + 12, y + 2 - lift, 2, 2, colors.ink);
}
function drawVaultLeverHandle({x, y, mark}) {
  const pulled = vaultSequence.slice(0, vaultProgress).includes(mark);
  const tip = pulled ? 5 : -5;
  rect(x - 2, y - 5, 5, 4, colors.ink);
  for (let i = 0; i < 6; i++) rect(x + Math.round(tip * i / 5), y - 5 - i, 2, 2, colors.stone);
  rect(x + tip - 1, y - 12, 4, 3, pulled ? colors.green : colors.gold);
}
function drawVaultBarrier() {
  for (const {x, y, w} of vaultWalls) {
    rect(x, y - 4, w, 16, colors.ink);
    rect(x + 1, y - 3, w - 2, 12, colors.slate);
    rect(x + 1, y - 3, w - 2, 1, colors.stone);
    for (let i = x + 7; i < x + w - 4; i += 15) rect(i, y - 2, 2, 11, colors.wall);
  }
  const rise = vaultOpenedAt === null ? 0 : Math.min(17, Math.floor(17 * (now - vaultOpenedAt) / vaultGrateTravel));
  for (let x = vaultGrate.x + 4; x < 150; x += 6) rect(x, 108, 2, 17 - rise, colors.stone);
  rect(104, 123 - rise, 48, 3, colors.blueLight);
  rect(102, 108, 4, 19, colors.ink);
  rect(150, 108, 4, 19, colors.ink);
  rect(103, 108, 50, 2, colors.stone);
}
function drawMillVault() {
  rect(0, 0, 256, 240, colors.ink);
  rect(14, 31, 228, 190, colors.shadow);
  rect(20, 34, 216, 45, colors.slate);
  for (let y = 37; y < 79; y += 8) {
    rect(20, y, 216, 1, colors.ink);
    for (let x = 23 + y % 16; x < 236; x += 21) rect(x, y + 1, 1, 7, colors.ink);
  }
  rect(20, 79, 216, 139, colors.plank);
  for (let y = 82; y < 218; y += 8) {
    rect(20, y, 216, 1, colors.edge);
    rect(20, y + 1, 216, 1, colors.plankLight);
    for (let x = 24 + y % 20; x < 232; x += 28) rect(x, y + 2, 1, 6, colors.edge);
  }
  rect(91, 49, 74, 58, colors.ink);
  rect(95, 52, 66, 54, colors.wall);
  rect(100, 56, 56, 48, colors.slate);
  rect(103, 82, 50, 24, colors.edge);
  rect(109, 85, 38, 19, colors.redDark);
  drawPressLantern(66, 64);
  drawPressLantern(181, 64);
  rect(115, 213, 26, 8, colors.ink);
  rect(118, 213, 20, 3, colors.ochre);
  rect(33, 193, 20, 9, colors.ink);
  rect(34, 194, 18, 7, colors.gold);
  rect(37, 196, 2, 3, colors.ochre);
  rect(41, 196, 3, 3, colors.ochre);
  rect(47, 196, 2, 3, colors.ochre);
  for (const {x, y, mark} of vaultLevers) {
    rect(x - 10, y - 5, 21, 10, colors.edge);
    rect(x - 8, y - 4, 17, 7, colors.plankLight);
    rect(x - 8, y + 2, 17, 1, colors.ochre);
    text(mark, x, y + 8, colors.gold, 7, 'center');
  }
  if (vaultPotion) drawMillItem('potion', vaultPotion.x - 4, vaultPotion.y - 7);
  if (vaultGem) drawGem(vaultGem.x, vaultGem.y - 3);
  const sprites = [
    [vaultChest.y + vaultChest.h, drawVaultChest], [vaultGrate.y + vaultGrate.h, drawVaultBarrier],
    ...vaultLevers.map(lever => [lever.y, () => drawVaultLeverHandle(lever)]),
    ...vaultSpiders.map(spider => [spider.y, () => drawMillSpider(spider)]),
    [player.y, drawTraveler]
  ];
  sprites.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
}
