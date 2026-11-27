'use strict';

const pressNorthY = 77;
const pressSouthY = 218;
const pressEastY = 181;
const pressBelts = [
  {x: 20, y: 139, w: 84, h: 24, direction: 1},
  {x: 152, y: 139, w: 84, h: 24, direction: -1}
];
const pressSpiders = createMillSpiders([[66, 183], [167, 101]]);
const pressCycleMs = 2400;
const pressWarningMs = 900;
const pressStrikeMs = 1450;
const pressLiftMs = 1790;
let pressElapsed = 0;
let pressHit = false;

function pressPhase() {
  if (pressElapsed >= pressLiftMs) return 'lifting';
  if (pressElapsed >= pressStrikeMs) return 'down';
  if (pressElapsed >= pressWarningMs) return 'warning';
  return 'up';
}
function blocksMillPress(x, y) {
  if (y < 85 && Math.abs(x - 128) > 9) return true;
  return pressBelts.some(belt => overlaps(belt, x, y));
}
function advanceMillPress(elapsed) {
  const previous = pressPhase();
  pressElapsed = (pressElapsed + elapsed) % pressCycleMs;
  const phase = pressPhase();
  if (phase !== 'down') pressHit = false;
  if (phase === 'warning' && previous !== phase) playSound([285, 225]);
  if (phase === 'down' && previous !== phase) playSound([93, 51]);

  advanceMillSpiders(elapsed, pressSpiders, blocksMillPress);
  if (phase === 'down' && !pressHit && !state.hurtFor && player.x + 4 > 104 && player.x - 4 < 152 &&
      player.y >= 135 && player.y <= 165) {
    pressHit = true;
    hurtInMill('The press drove you back.');
  }
}

function drawPressLantern(x, y) {
  rect(x + 3, y - 3, 3, 4, colors.ink);
  rect(x, y, 9, 11, colors.ink);
  rect(x + 1, y + 1, 7, 8, colors.ochre);
  rect(x + 2, y + 2, 5, 6, Math.floor(now / 170) % 2 ? colors.gold : colors.fire);
  rect(x + 4, y + 2, 1, 6, colors.edge);
}
function drawPressBelt({x, y, w, direction}) {
  rect(x, y + 7, w, 18, colors.shadow);
  rect(x, y - 13, w, 34, colors.ink);
  rect(x + 2, y - 11, w - 4, 20, colors.slate);
  rect(x + 2, y - 11, w - 4, 2, colors.stone);
  const roll = Math.floor(now / 65) % 8;
  const offset = direction > 0 ? roll : (8 - roll) % 8;
  for (let u = x + 3 + offset; u < x + w - 3; u += 8) {
    rect(u, y - 9, 1, 17, colors.stone);
    rect(u, y - 8, 1, 3, colors.blueLight);
  }
  rect(x + 2, y + 11, w - 4, 8, colors.edge);
  rect(x + 2, y + 11, w - 4, 1, colors.ochre);
  for (const spindle of [x + 6, x + w - 13]) {
    rect(spindle, y + 13, 7, 5, colors.ink);
    rect(spindle + 2, y + 14, 3, 3, colors.stone);
  }
  rect(x + 16, y + 21, 5, 5, colors.edge);
  rect(x + w - 21, y + 21, 5, 5, colors.edge);
}
function drawPressHead() {
  const phase = pressPhase();
  let y = 108;
  if (phase === 'warning') {
    y += Math.floor(11 * (pressElapsed - pressWarningMs) / (pressStrikeMs - pressWarningMs));
  } else if (phase === 'down') {
    y = 146;
  } else if (phase === 'lifting') {
    y += Math.floor(38 * (1 - (pressElapsed - pressLiftMs) / (pressCycleMs - pressLiftMs)));
  }
  rect(120, 90, 16, y - 87, colors.ink);
  rect(124, 91, 8, y - 88, colors.wall);
  rect(125, 92, 2, y - 90, colors.blueLight);
  rect(103, y, 50, 13, colors.ink);
  rect(105, y + 2, 46, 8, colors.wall);
  rect(105, y + 2, 46, 2, phase === 'warning' ? colors.fire : colors.stone);
  for (let x = 107; x < 149; x += 8) rect(x, y + 9, 4, 6, colors.stone);
  if (phase === 'down' && pressElapsed - pressStrikeMs < 125) {
    rect(101, 159, 4, 1, colors.gold);
    rect(152, 159, 4, 1, colors.gold);
  }
}
function drawMillPress() {
  rect(0, 0, 256, 240, colors.ink);
  rect(14, 31, 228, 190, colors.shadow);
  rect(20, 34, 216, 53, colors.slate);
  for (let y = 37; y < 85; y += 8) {
    rect(20, y, 216, 1, colors.ink);
    for (let x = 23 + y % 16; x < 236; x += 21) rect(x, y + 1, 1, 7, colors.ink);
  }
  rect(20, 86, 216, 132, colors.plank);
  for (let y = 90; y < 218; y += 8) {
    rect(20, y, 216, 1, colors.edge);
    rect(20, y + 1, 216, 1, colors.plankLight);
    for (let x = 24 + y % 20; x < 232; x += 28) rect(x, y + 2, 1, 6, colors.edge);
  }
  rect(107, 45, 42, 43, colors.ink);
  rect(110, 48, 36, 39, colors.stone);
  rect(115, 54, 26, 32, colors.ink);
  rect(114, 83, 28, 3, colors.blueLight);
  drawPressLantern(70, 59);
  drawPressLantern(177, 59);
  rect(115, 213, 26, 8, colors.ink);
  rect(118, 213, 20, 3, colors.ochre);
  rect(225, pressEastY - 11, 14, 26, colors.ink);
  rect(228, pressEastY - 9, 8, 22, colors.edge);
  rect(231, pressEastY - 8, 5, 20, colors.shadow);
  rect(227, pressEastY - 11, 2, 25, colors.ochre);
  rect(228, pressEastY + 10, 8, 2, colors.gold);

  rect(103, 134, 50, 34, colors.ink);
  rect(105, 136, 46, 30, colors.slate);
  rect(108, 139, 40, 23, colors.wall);
  rect(111, 142, 34, 18, colors.slate);
  for (const [x, y] of [[107, 138], [147, 138], [107, 161], [147, 161]]) {
    rect(x, y, 2, 2, colors.stone);
  }
  rect(95, 88, 66, 9, colors.ink);
  rect(97, 89, 62, 2, colors.ochre);
  rect(97, 92, 62, 3, colors.edge);
  rect(114, 89, 4, 4, pressPhase() === 'warning' ? colors.fire : colors.green);
  rect(138, 89, 4, 4, pressPhase() === 'warning' ? colors.fire : colors.green);

  const sprites = [
    ...pressSpiders.map(spider => [spider.y, () => drawMillSpider(spider)]),
    [player.y, drawTraveler],
    ...pressBelts.map(belt => [belt.y + belt.h, () => drawPressBelt(belt)]),
    [163, drawPressHead]
  ];
  sprites.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
}
