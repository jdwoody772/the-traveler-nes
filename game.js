'use strict';

const consoleSurface = document.querySelector('.console');
for (const type of ['contextmenu', 'selectstart']) {
  consoleSurface.addEventListener(type, event => event.preventDefault());
}

const canvas = document.querySelector('#game');
const context = canvas.getContext('2d');
const status = document.querySelector('#status');
const soundButton = document.querySelector('#sound');
const lockButton = document.querySelector('#screen-lock');
lockButton.addEventListener('click', () => {
  const locked = document.documentElement.classList.toggle('screen-locked');
  lockButton.setAttribute('aria-pressed', String(locked));
});
for (const type of ['touchmove', 'wheel']) {
  document.addEventListener(type, event => {
    if (event.cancelable && document.documentElement.classList.contains('screen-locked')) event.preventDefault();
  }, {passive: false});
}
const colors = {
  ink: '#181421', shadow: '#2a2029', edge: '#412b2b',
  plank: '#684331', plankLight: '#815239', ochre: '#b27447',
  gold: '#e0ad65', cream: '#f8dda2', wall: '#4b4558',
  stone: '#656177', slate: '#333344', blue: '#334d72',
  blueLight: '#6c98ad', red: '#a93844', redDark: '#62263b',
  fire: '#f26a3b', green: '#76b58b'
};
const directions = {
  up: {x: 0, y: -1}, down: {x: 0, y: 1},
  left: {x: -1, y: 0}, right: {x: 1, y: 0}
};
const chest = {x: 28, y: 183, w: 30, h: 18, height: 18};
const crate = {x: 190, y: 173, w: 21, h: 18, height: 16};
const dagger = {x: 151, y: 109};
const furniture = [
  {x: 31, y: 119, w: 39, h: 13, height: 24},
  {x: 186, y: 119, w: 39, h: 13, height: 24},
  {x: 40, y: 146, w: 16, h: 12, height: 8},
  {x: 199, y: 145, w: 16, h: 12, height: 8},
  {x: 105, y: 75, w: 46, h: 12, height: 24}, chest
];
const yardFence = [
  {x: 12, y: 122, w: 96, h: 5, height: 32},
  {x: 148, y: 122, w: 48, h: 5, height: 32},
  {x: 196, y: 122, w: 36, h: 5, height: 9},
  {x: 232, y: 122, w: 12, h: 5, height: 32},
  {x: 12, y: 203, w: 96, h: 5, height: 32},
  {x: 148, y: 203, w: 96, h: 5, height: 32}
];
const yardGates = [122, 203].map(y => ({x: 108, y, w: 40, h: 5, height: 32}));
const gateSwitch = {x: 164, y: 145};
const fallenWolves = [
  {x: 83, y: 155, flipped: false}, {x: 172, y: 183, flipped: true}, {x: 99, y: 186, flipped: true}
];
const woodpile = {x: 189, y: 93, w: 32, h: 8, height: 14};
const yardObjects = [...yardFence, woodpile];
const closedYardObjects = [...yardObjects, ...yardGates];
const ditchWolf = {x: 139, y: 125, maxHp: 32};
const ditchCart = {x: 151, y: 114, w: 44, h: 18, height: 32};
const ditchPlank = {x: 197, y: 152};
const ditchRiver = {top: 171, bottom: 198, bridgeLeft: 115, bridgeRight: 141};
const wolfLines = [
  ['WEREWOLF', 'You would have been here with me', 'if you wouldn’t have betrayed us.'],
  ['TRAVELER', 'What do you mean? Who are you?'],
  ['WEREWOLF', 'Don’t lie to me,', 'you know what happened.'],
  ['TRAVELER', 'Tell me who you are…', 'tell me who I am.'],
  ['WEREWOLF', 'They really messed you up,', 'didn’t they…']
];
const player = {x: 126, y: 157, facing: 'down', step: 0, platform: null};
const state = {
  gems: 0, daggerPickedUp: false, hasDagger: false, storedDagger: false, equipped: false,
  crateBroken: false, gemOnFloor: false, brokenAt: 0,
  room: 'inn', gateOpen: false, yardGemsFound: false, dismissedWolf: null,
  yardThoughtAt: null, mode: 'title', dialogue: null, attack: null, jump: null,
  acquiredAt: null, acquiredItem: null, chestOpenedAt: null,
  scentLearned: false, hasHelmet: false, helmetEquipped: false, hasNote: false, storedNote: false, readingNote: null, chestCursor: 0,
  potion: 0, bow: false, bowEquipped: false, shield: false, shieldEquipped: false, arrow: null,
  shopStage: null, shopChoice: 0, shopCursor: 0, shopNotice: '',
  lifeStars: 1, hp: 10, armorPickedUp: false, armorSold: false, armorEquipped: false, hasPlank: false, bridgeBuilt: false, packCursor: 0,
  wolfHp: ditchWolf.maxHp, wolfGreeted: false, wolfLine: null, wolfFinalWordsPending: false, wolfSwipe: null, wolfRest: 0,
  wolfGrowlIn: 1000, ghostAt: null, hurtFor: 0, riverThoughtAt: null,
  notice: '', noticeUntil: 0
};
let now = 0;
let roomEnteredAt = null;
let roomChangedAt = null;
let previousFrame = null;
let soundEnabled = true;
let audioContext;

function rect(x, y, w, h, color) {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), w, h);
}
function text(value, x, y, color = colors.cream, size = 8, align = 'left') {
  context.font = 'bold ' + size + 'px monospace';
  context.textBaseline = 'top';
  context.textAlign = align;
  context.fillStyle = color;
  context.fillText(value, x, y);
}
function announce(message) {
  status.textContent = message;
}
function notify(message, duration = 1500) {
  state.notice = message;
  state.noticeUntil = now + duration;
  announce(message);
}
function playSound(notes) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!soundEnabled || !Audio) return;
  audioContext ??= new Audio();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  notes.forEach((frequency, index) => {
    const start = audioContext.currentTime + index * 0.065;
    const voice = audioContext.createOscillator();
    const level = audioContext.createGain();
    voice.type = index % 2 ? 'triangle' : 'square';
    voice.frequency.value = frequency;
    level.gain.setValueAtTime(0.065, start);
    level.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    voice.connect(level);
    level.connect(audioContext.destination);
    voice.start(start);
    voice.stop(start + 0.15);
  });
}
soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
});

function drawWindow(x) {
  const y = 46;
  rect(x, y, 28, 30, colors.ink);
  rect(x + 3, y + 2, 22, 24, colors.blue);
  rect(x + 5, y + 3, 3, 18, colors.blueLight);
  rect(x + 11, y + 5, 3, 11, colors.blueLight);
  rect(x + 15, y + 14, 6, 3, colors.blueLight);
  rect(x + 13, y + 2, 3, 24, colors.edge);
  rect(x + 3, y + 13, 22, 3, colors.edge);
  rect(x - 2, y + 25, 32, 4, colors.ochre);
  rect(x - 2, y + 29, 32, 2, colors.ink);
}

function drawFireplace() {
  rect(100, 42, 56, 47, colors.ink);
  rect(103, 46, 50, 38, colors.wall);
  for (let y = 49; y <= 78; y += 8) {
    rect(104, y, 48, 1, colors.ink);
    rect(y % 16 === 1 ? 112 : 143, y, 1, 7, colors.ink);
  }
  rect(99, 46, 58, 6, colors.edge);
  rect(100, 44, 56, 3, colors.ochre);
  rect(114, 61, 28, 23, colors.ink);
  rect(118, 57, 20, 9, colors.ink);
  rect(116, 78, 23, 3, colors.ochre);
  const flicker = Math.floor(now / 165) % 3;
  rect(118, 72, 19, 6, colors.red);
  rect(121, 68 - flicker, 5, 10 + flicker, colors.fire);
  rect(129, 65 + flicker, 4, 13 - flicker, colors.fire);
  rect(124, 73, 8, 5, colors.gold);
  rect(106, 84, 44, 4, colors.stone);
  rect(104, 88, 48, 2, colors.shadow);
}
function drawTable(x, y) {
  rect(x + 2, y + 8, 39, 18, colors.shadow);
  rect(x + 3, y + 13, 4, 13, colors.edge);
  rect(x + 32, y + 13, 4, 13, colors.edge);
  rect(x, y, 39, 16, colors.ink);
  rect(x + 2, y + 2, 35, 10, colors.ochre);
  rect(x + 2, y + 2, 35, 2, colors.gold);
  rect(x + 2, y + 12, 35, 2, colors.plank);
  rect(x + 9, y + 4, 5, 5, colors.cream);
  rect(x + 11, y + 2, 2, 3, colors.fire);
  rect(x + 24, y + 5, 6, 4, colors.wall);
  rect(x + 25, y + 5, 4, 1, colors.blueLight);
}
function drawStool(x, y) {
  rect(x + 2, y, 14, 12, colors.shadow);
  rect(x, y, 16, 6, colors.ochre);
  rect(x + 1, y, 14, 2, colors.gold);
  rect(x + 2, y + 7, 2, 5, colors.edge);
  rect(x + 12, y + 7, 2, 5, colors.edge);
}
function drawChest() {
  const {x, y} = chest;
  rect(x + 1, y + 2, 32, 18, colors.shadow);
  rect(x, y - 4, 30, 21, colors.ink);
  const opening = state.chestOpenedAt === null ? 0 : Math.min(5, Math.floor((now - state.chestOpenedAt) / 27) + 1);
  rect(x + 2, y - 3 - opening, 26, 7, colors.ochre);
  if (opening) rect(x + 3, y + 4 - opening, 24, opening + 2, colors.ink);
  rect(x + 2, y + 6, 26, 9, colors.plankLight);
  for (const band of [4, 24]) {
    rect(x + band, y - 3 - opening, 2, 7, colors.gold);
    rect(x + band, y + 6, 2, 9, colors.gold);
  }
  if (!opening) {
    rect(x + 12, y + 3, 6, 6, colors.gold);
    rect(x + 14, y + 5, 2, 2, colors.ink);
  }
}
function drawCrate() {
  const {x, y} = crate;
  if (state.crateBroken) {
    const elapsed = now - state.brokenAt;
    if (elapsed >= 1350 || (elapsed >= 1000 && Math.floor(elapsed / 60) % 2)) return;
    rect(x - 2, y + 13, 8, 2, colors.edge);
    rect(x + 7, y + 15, 9, 2, colors.ochre);
    rect(x + 19, y + 11, 5, 2, colors.gold);
    if (elapsed < 260) {
      const spread = Math.floor(elapsed / 30);
      rect(x + 2 - spread, y + 8 - spread, 3, 2, colors.gold);
      rect(x + 16 + spread, y + 8 - spread, 3, 2, colors.ochre);
    }
    return;
  }
  rect(x + 2, y + 2, 22, 18, colors.shadow);
  rect(x, y - 3, 21, 21, colors.ink);
  rect(x + 2, y - 1, 17, 17, colors.ochre);
  rect(x + 3, y + 1, 15, 2, colors.gold);
  rect(x + 3, y + 6, 15, 1, colors.edge);
  rect(x + 3, y + 11, 15, 1, colors.edge);
  for (let i = 2; i < 15; i++) rect(x + i, y + i, 3, 2, colors.plank);
}
function drawDagger(x, y) {
  for (let i = 0; i < 7; i++) rect(x + i, y - i, 2, 2, colors.blueLight);
  rect(x + 6, y - 6, 2, 1, colors.cream);
  rect(x - 2, y - 1, 5, 2, colors.gold);
  rect(x - 2, y + 1, 2, 3, colors.edge);
}
function drawGem(x, y) {
  rect(x - 2, y - 4, 5, 7, colors.ink);
  rect(x - 3, y - 2, 7, 3, colors.ink);
  rect(x - 1, y - 3, 3, 5, colors.green);
  rect(x - 2, y - 1, 5, 2, colors.green);
  rect(x, y - 2, 1, 2, colors.cream);
}

function drawRoom() {
  rect(0, 0, 256, 240, colors.ink);
  rect(9, 32, 238, 188, colors.shadow);
  rect(15, 37, 226, 50, colors.wall);
  for (let y = 39; y < 84; y += 9) {
    rect(15, y, 226, 1, colors.slate);
    for (let x = 25 + y % 18; x < 239; x += 19) rect(x, y, 1, 9, colors.slate);
  }
  rect(14, 81, 228, 7, colors.edge);
  rect(16, 88, 224, 128, colors.plank);
  for (let y = 89; y < 216; y += 8) {
    rect(16, y, 224, 1, colors.edge);
    rect(16, y + 1, 224, 1, colors.plankLight);
    for (let x = 26 + y % 24; x < 238; x += 29) rect(x, y, 1, 8, colors.edge);
  }
  for (const x of [12, 82, 167, 238]) {
    rect(x, 35, 6, 47, colors.edge);
    rect(x + 1, 36, 2, 45, colors.ochre);
  }
  drawWindow(40);
  drawWindow(187);
  drawFireplace();
  rect(85, 110, 86, 74, colors.shadow);
  rect(87, 111, 82, 70, colors.gold);
  rect(90, 114, 76, 64, colors.redDark);
  rect(95, 119, 66, 54, colors.red);
  for (let i = 0; i < 23; i++) {
    const wide = 1 + Math.min(i, 22 - i);
    rect(128 - wide, 133 + i, wide * 2, 1, colors.gold);
  }
  rect(126, 142, 4, 5, colors.redDark);
  for (let y = 119; y < 174; y += 7) {
    rect(91, y, 2, 2, colors.gold);
    rect(163, y, 2, 2, colors.gold);
  }
  rect(22, 214, 92, 5, colors.edge);
  rect(141, 214, 93, 5, colors.edge);
  rect(114, 209, 27, 11, colors.ink);
  rect(117, 211, 21, 6, colors.ochre);
  rect(119, 213, 17, 2, colors.gold);
  rect(122, 98, 15, 3, colors.redDark);
  rect(125, 96, 9, 5, colors.redDark);
  rect(137, 101, 3, 2, colors.redDark);
  if (!state.daggerPickedUp) drawDagger(dagger.x, dagger.y);
  if (state.gemOnFloor) drawGem(crate.x + 10, crate.y + 9);

  // Sort furnishings against the traveler's feet for clean foreground overlap.
  const roomSprites = [
    [131, () => drawTable(31, 106)], [131, () => drawTable(186, 106)],
    [158, () => drawStool(40, 146)], [157, () => drawStool(199, 145)],
    [chest.y + chest.h, drawChest], [crate.y + crate.h, drawCrate],
    [player.platform ? player.platform.y + player.platform.h + 1 : player.y, drawTraveler]
  ];
  roomSprites.sort(([a], [b]) => a - b);
  roomSprites.forEach(([, draw]) => draw());
}
function drawTraveler() {
  if (state.hurtFor > 0 && Math.floor(state.hurtFor / 75) % 2) return;
  const left = Math.round(player.x) - 8;
  const feet = Math.round(player.y) - jumpHeight();
  const top = feet - 21;
  const side = player.facing === 'left' || player.facing === 'right';
  const look = player.facing === 'left' ? -1 : 1;
  const stride = player.step > 0 ? (Math.floor(player.step / 5) % 2 ? 1 : -1) : 0;
  rect(left - 1, player.y + 1, 18, 3, colors.shadow);
  rect(left + 2, top + 1, 12, 13, colors.ink);
  rect(left + 4, top, 8, 2, colors.ink);
  rect(left + 4, top + 3, 8, 4, colors.blue);
  rect(left + 6, top + 2, 6, 1, colors.blueLight);
  if (player.facing === 'up') {
    rect(left + 4, top + 7, 8, 5, colors.blue);
  } else if (side) {
    const faceX = look < 0 ? left + 3 : left + 9;
    rect(faceX, top + 6, 5, 5, colors.gold);
    rect(faceX + (look < 0 ? 1 : 3), top + 7, 1, 1, colors.ink);
  } else {
    rect(left + 4, top + 7, 8, 5, colors.gold);
    const blink = now % 2900 > 2815;
    rect(left + 6, top + (blink ? 9 : 8), 1, blink ? 1 : 2, colors.ink);
    rect(left + 9, top + (blink ? 9 : 8), 1, blink ? 1 : 2, colors.ink);
  }
  if (state.helmetEquipped) drawVaultHelmet(left + 1, top - 1, player.facing);
  rect(left + 2, top + 12, 12, 6, colors.ink);
  rect(left + 4, top + 12, 8, 5, colors.blue);
  rect(left + 5, top + 12, 6, 2, colors.red);
  if (state.armorEquipped) drawStrawArmor(left + 3, top + 12, 2);

  rect(left + 4, feet - 4 + stride, 3, 4, colors.ink);
  rect(left + 9, feet - 4 - stride, 3, 4, colors.ink);
  rect(left + 4, feet - 2 + stride, 3, 2, colors.ochre);
  rect(left + 9, feet - 2 - stride, 3, 2, colors.ochre);
  if (state.acquiredAt !== null) {
    rect(left + 12, top - 4, 3, 14, colors.blue);
    rect(left + 12, top - 5, 3, 3, colors.gold);
    if (state.dialogue[0] === 'DAGGER OBTAINED') drawDagger(left + 12, top - 7);
    else if (state.acquiredItem) drawMillItem(state.acquiredItem, left + 10, top - 15);
    else drawStrawArmor(left + 8, top - 15, 3);
  }
  if (state.shieldEquipped) drawMillItem('shield', left + (look < 0 ? 0 : 9), top + 11);
  if (state.attack) {
    const {x, y} = directions[state.attack.facing];
    if (state.bowEquipped) {
      drawMillItem('bow', player.x + x * 9 + (x < 0 ? -6 : 0), feet - 13 + y * 5);
      return;
    }
    const reach = now < state.attack.until - 65 ? 11 : 7;
    const px = player.x + x * reach + (x ? 0 : 6);
    const py = feet - 8 + y * (y < 0 ? 7 : reach);
    const handX = player.x + (x < 0 ? -5 : 5);
    rect(Math.min(handX, px), Math.min(feet - 8, py), Math.abs(px - handX) + 3,
      Math.abs(py - (feet - 8)) + 3, colors.blue);
    rect(px, py, 3, 3, colors.gold);
    if (state.equipped) {
      rect(px + (x < 0 ? -1 : 0), py + (y < 0 ? -1 : 0), x ? 2 : 5, y ? 2 : 5, colors.gold);
      for (let i = 2; i < 10; i++) {
        rect(px + x * i + (x > 0 ? 2 : 0), py + y * i + (y > 0 ? 2 : 0), 2, 2,
          i > 7 ? colors.cream : colors.blueLight);
      }
    }
  }
}
const yardColors = {
  grassDark: '#1d3030', grass: '#293c36', grassLight: '#3b5140',
  dirtDark: '#38353a', dirt: '#535052', grit: '#65605d',
  roof: '#303949', roofEdge: '#465366', pelt: '#504850', fur: '#7d6b69',
  wet: '#587685', blood: '#87393d', bloodDark: '#592b36'
};

function drawYardInn() {
  rect(53, 63, 150, 34, colors.shadow);
  rect(60, 55, 136, 37, colors.edge);
  for (let y = 58; y < 91; y += 6) {
    rect(60, y, 136, 4, colors.plank);
    rect(60, y, 136, 1, colors.plankLight);
  }
  // Stepped slate roof with offset tile seams.
  for (let row = 0; row < 5; row++) {
    const left = 74 - row * 5;
    const y = 28 + row * 6;
    const width = 256 - left * 2;
    rect(left, y, width, 6, yardColors.roof);
    rect(left, y + 4, width, 1, yardColors.roofEdge);
    for (let x = left + 7; x < 256 - left - 4; x += 12) {
      rect(x, y, 1, 4, colors.slate);
    }
  }
  rect(50, 57, 156, 5, colors.ink);
  rect(52, 57, 152, 1, yardColors.roofEdge);
  for (const x of [77, 161]) {
    rect(x, 66, 18, 15, colors.ink);
    rect(x + 2, 68, 14, 10, colors.gold);
    rect(x + 3, 69, 12, 7, '#b27751');
    rect(x + 8, 68, 2, 10, colors.edge);
    rect(x + 2, 73, 14, 1, colors.edge);
  }
  rect(115, 65, 26, 28, colors.ink);
  rect(117, 67, 22, 23, colors.plankLight);
  rect(121, 70, 14, 19, colors.shadow);
  rect(113, 90, 30, 4, colors.ochre);
  rect(116, 90, 24, 1, colors.gold);
  rect(148, 68, 5, 8, colors.ink);
  rect(149, 70, 3, 4, Math.floor(now / 280) % 2 ? colors.gold : colors.fire);
}

function drawYardFence(fence) {
  const {x, y, w, height} = fence;
  const low = height === 9;
  rect(x, y + 1, w, 5, colors.ink);
  if (!low) rect(x, y - 7, w, 4, colors.edge);
  rect(x, y - (low ? 3 : 1), w, 3, colors.plankLight);
  for (let post = x + 1; post < x + w; post += 11) {
    rect(post, y - (low ? 5 : 11), 3, low ? 8 : 15, low ? yardColors.grit : colors.plank);
    if (!low) rect(post, y - 11, 2, 1, colors.ochre);
  }
  if (low) {
    // Only the lower rail has a hitbox; the snapped top rail is scenery.
    const left = x + 1;
    const right = x + w - 3;
    const top = y - 7;
    rect(left, top, 11, 4, colors.edge);
    rect(left, top, 10, 1, colors.plankLight);
    rect(left + 10, top + 1, 4, 3, colors.plank);
    rect(left + 12, top + 1, 3, 1, colors.ochre);
    rect(right - 9, top, 11, 4, colors.edge);
    rect(right - 8, top, 10, 1, colors.plankLight);
    rect(right - 12, top + 1, 4, 3, colors.plank);
    rect(right - 13, top + 1, 3, 1, colors.ochre);
    for (const post of [left, right]) {
      rect(post, y - 11, 3, 15, colors.plank);
      rect(post, y - 11, 2, 1, colors.ochre);
    }
  }
}

function drawYardGate({x, y, w}, open = state.gateOpen) {
  if (!open) {
    rect(x, y - 9, w, 14, colors.ink);
    for (let bar = x + 4; bar < x + w - 1; bar += 5) {
      rect(bar, y - 8, 2, 12, yardColors.roofEdge);
    }
    rect(x + 1, y - 3, w - 2, 2, colors.stone);
    rect(x + w / 2 - 2, y - 3, 4, 4, colors.ochre);
  }
  for (const post of [x - 2, x + w - 1]) {
    rect(post, y - 12, 4, 18, colors.ink);
    rect(post + 1, y - 11, 2, 14, colors.stone);
  }
}

function drawFallenWolf({x, y, flipped}) {
  context.save();
  context.translate(x, y);
  if (flipped) context.scale(-1, 1);
  rect(-17, 0, 35, 4, yardColors.grassDark);
  rect(-11, 1, 19, 4, yardColors.bloodDark);
  rect(-4, 2, 15, 2, yardColors.blood);
  rect(-13, -8, 22, 9, colors.ink);
  rect(-11, -7, 17, 7, yardColors.pelt);
  rect(-10, -6, 13, 3, yardColors.fur);
  rect(-17, -4, 6, 3, yardColors.pelt);
  rect(-19, -7, 4, 3, yardColors.fur);
  rect(-9, -3, 4, 6, colors.slate);
  rect(1, -2, 9, 5, colors.slate);
  rect(7, -9, 8, 8, yardColors.pelt);
  rect(8, -12, 3, 5, yardColors.fur);
  rect(12, -10, 2, 3, yardColors.fur);
  rect(13, -5, 6, 4, yardColors.fur);
  rect(17, -4, 3, 2, colors.ink);
  rect(11, -6, 2, 1, colors.ink);
  context.restore();
}

function drawYard() {
  rect(0, 0, 256, 240, colors.ink);
  rect(10, 27, 236, 193, yardColors.grassDark);
  for (let y = 44; y < 220; y += 8) {
    const edge = 13 + (y * 7) % 5;
    const bend = Math.round(Math.sin(y / 22) * 5);
    rect(edge, y, 256 - edge * 2, 8, yardColors.grass);
    rect(102 + bend, y, 53, 8, yardColors.dirtDark);
    rect(105 + bend, y, 47, 8, yardColors.dirt);
  }
  for (let i = 0; i < 107; i++) {
    const x = 15 + (i * 67) % 226;
    const y = 63 + (i * 43) % 155;
    if (x > 108 && x < 149) {
      rect(x, y, 2 + i % 3, 1, yardColors.grit);
    } else {
      rect(x, y, 3 + i % 4, 1, yardColors.grassLight);
      if (i % 3 === 0) rect(x + 1, y - 2, 1, 2, yardColors.grassLight);
    }
  }

  for (let i = 0; i < 22; i++) {
    const x = 127 + Math.round(Math.sin(i * 0.62) * 5);
    const y = 96 + i * 5.8;
    rect(x - 1, y, 3 + i % 4, 2 + i % 3, yardColors.blood);
    if (i % 4 === 0) rect(x - 2, y + 1, 1, 2, yardColors.bloodDark);
  }
  drawYardInn();
  const foreground = [
    ...yardFence.map(fence => [fence.y + 4, () => drawYardFence(fence)]),
    ...yardGates.map(gate => [gate.y + 4, () => drawYardGate(gate)]),
    ...fallenWolves.map(wolf => [wolf.y + 2, () => drawFallenWolf(wolf)]),
    [woodpile.y + 6, () => {
      for (const offset of [0, 6]) {
        rect(woodpile.x, woodpile.y - offset - 2, 32, 6, colors.edge);
        rect(woodpile.x + 1, woodpile.y - offset - 2, 28, 2, colors.plankLight);
        rect(woodpile.x + 26, woodpile.y - offset - 1, 5, 4, colors.ochre);
        rect(woodpile.x + 28, woodpile.y - offset, 1, 2, colors.plank);
      }
    }],
    [gateSwitch.y + 4, () => {
      const {x, y} = gateSwitch;
      rect(x - 6, y - 3, 13, 9, colors.ink);
      rect(x - 5, y - 2, 11, 5, colors.stone);
      rect(x - 2, y - 6, 5, 6, colors.edge);
      rect(x + (state.gateOpen ? 1 : -2), y - 8, 2, 7, colors.gold);
      rect(x + (state.gateOpen ? 3 : -4), y - 9, 3, 3, colors.gold);
    }],
    [player.y + (jumpHeight() > 9 ? 11 : 0), drawTraveler]
  ];
  foreground.sort(([a], [b]) => a - b);
  foreground.forEach(([, draw]) => draw());
  if (!state.yardGemsFound && Math.floor(now / 220) % 3 !== 0) {
    const {x, y} = fallenWolves[0];
    rect(x + 13, y - 16, 1, 7, colors.cream);
    rect(x + 10, y - 13, 7, 1, colors.cream);
    rect(x + 13, y - 13, 1, 1, colors.gold);
  }
  const rain = Math.floor(now / 76);
  for (let i = 0; i < 48; i++) {
    const x = 11 + ((i * 37 - rain + 234) % 234 + 234) % 234;
    const y = 28 + (i * 41 + rain * 6) % 187;
    rect(x, y, 1, 3, yardColors.wet);
    if (i % 5 === 0) rect(x - 1, y + 3, 1, 1, yardColors.wet);
  }
}

function drawStrawArmor(x, y, scale) {
  const rows = [' 111 ', '11211', '12221', ' 131 ', ' 111 '];
  const colorsByPixel = [null, colors.ochre, colors.gold, colors.edge];
  rows.forEach((row, j) => {
    [...row].forEach((pixel, i) => {
      if (pixel !== ' ') rect(x + i * scale, y + j * scale, scale, scale, colorsByPixel[pixel]);
    });
  });
}
function drawPlank(x, y) {
  rect(x, y, 24, 8, colors.ink);
  rect(x + 1, y + 1, 22, 5, colors.ochre);
  rect(x + 1, y + 1, 22, 1, colors.gold);
  rect(x + 3, y + 3, 8, 1, colors.plank);
  rect(x + 14, y + 4, 7, 1, colors.plank);
}
function drawDitchCart() {
  const {x, y} = ditchCart;
  rect(x - 4, y + 10, 54, 9, yardColors.grassDark);
  rect(x - 6, y - 3, 16, 4, colors.edge);
  rect(x, y - 15, 42, 26, colors.ink);
  rect(x + 3, y - 13, 36, 20, colors.plank);
  rect(x + 4, y - 13, 32, 6, colors.ochre);
  rect(x + 4, y - 13, 32, 2, colors.gold);
  for (const row of [-6, 0, 6]) {
    rect(x + 3, y + row, 36, 1, colors.edge);
  }
  rect(x + 6, y - 12, 3, 19, colors.edge);
  rect(x + 31, y - 12, 3, 19, colors.edge);
  rect(x + 37, y - 3, 18, 14, colors.ink);
  rect(x + 38, y, 15, 9, colors.edge);
  rect(x + 25, y + 1, 18, 14, colors.ink);
  rect(x + 28, y - 1, 12, 18, colors.ink);
  rect(x + 29, y + 1, 10, 14, colors.ochre);
  rect(x + 27, y + 3, 14, 10, colors.ochre);
  rect(x + 30, y + 3, 8, 10, colors.edge);
  rect(x + 33, y + 2, 2, 12, colors.plankLight);
  rect(x + 28, y + 7, 12, 2, colors.plankLight);
  rect(x + 32, y + 6, 4, 4, colors.gold);
  if (!state.armorPickedUp && Math.floor(now / 190) % 3 !== 0) {
    rect(x + 23, y - 19, 1, 7, colors.cream);
    rect(x + 20, y - 16, 7, 1, colors.cream);
  }
}
function drawPinnedWolf() {
  const {x, y, maxHp} = ditchWolf;
  if (state.wolfHp <= 0 && state.wolfLine === null && !state.wolfFinalWordsPending) {
    drawFallenWolf({x: x - 2, y: y + 2, flipped: true});
    return;
  }
  const lift = state.wolfHp > 0 ? Math.round(Math.sin(now / 470)) : 0;
  rect(x - 14, y - 1, 32, 5, yardColors.grassDark);
  rect(x - 7, y - 12, 25, 12, colors.ink);
  rect(x - 5, y - 10, 24, 9, yardColors.pelt);
  rect(x - 3, y - 11, 13, 4, yardColors.fur);
  rect(x + 1, y - 2, 11, 4, yardColors.pelt);
  rect(x - 14, y - 13 - lift, 12, 12, colors.ink);
  rect(x - 13, y - 17 - lift, 4, 7, colors.ink);
  rect(x - 8, y - 16 - lift, 4, 6, colors.ink);
  rect(x - 12, y - 12 - lift, 8, 6, yardColors.fur);
  rect(x - 17, y - 7 - lift, 11, 4, colors.ink);
  rect(x - 15, y - 7 - lift, 8, 2, yardColors.fur);
  rect(x - 11, y - 10 - lift, 2, 1, state.wolfSwipe ? colors.fire : colors.gold);
  if (state.wolfSwipe) {
    const {x: dx, y: dy} = directions[state.wolfSwipe.direction];
    rect(x + dx * 7 - 2, y + dy * 5 - 6, 6, 4, yardColors.fur);
    if (state.wolfSwipe.remaining <= 0) {
      for (let i = -1; i <= 1; i++) {
        rect(x + dx * (19 - Math.abs(i) * 3) + dy * i * 4,
          y - 5 + dy * (14 - Math.abs(i) * 3) + dx * i * 4, 3, 2, colors.cream);
      }
    }
  }
  if (state.wolfHp > 0 || state.wolfFinalWordsPending) {
    rect(x - 18, y - 26, 29, 6, colors.ink);
    rect(x - 16, y - 24, 25, 2, colors.edge);
    rect(x - 16, y - 24, Math.ceil(25 * state.wolfHp / maxHp), 2, colors.fire);
  }
}
function drawDitch() {
  rect(0, 0, 256, 240, colors.ink);
  rect(12, 27, 232, 193, yardColors.grassDark);
  for (let y = 27; y < 220; y += 8) {
    const bend = Math.round(Math.sin(y / 25) * 7);
    rect(18 + y % 5, y, 217 - y % 7, Math.min(8, 220 - y), yardColors.grass);
    rect(97 + bend, y, 62, Math.min(8, 220 - y), yardColors.dirtDark);
    rect(101 + bend, y, 54, Math.min(8, 220 - y), yardColors.dirt);
  }
  for (let i = 0; i < 114; i++) {
    const x = 16 + i * 41 % 222;
    const y = 29 + i * 57 % 188;
    const onPath = x > 102 && x < 153;
    rect(x, y, 2 + i % 5, 1, onPath ? yardColors.grit : yardColors.grassLight);
    if (!onPath && i % 5 === 0) {
      rect(x, y, 6, 3, yardColors.grassDark);
      rect(x + 1, y - 1, 4, 2, yardColors.grit);
    }
  }
  for (let i = 0; i < 13; i++) {
    const x = 126 + i + Math.round(Math.sin(i) * 3);
    rect(x, 34 + i * 7, 3 + i % 3, 3, i % 3 ? yardColors.blood : yardColors.bloodDark);
  }
  const {top, bottom, bridgeLeft, bridgeRight} = ditchRiver;
  rect(12, top - 3, 232, 3, colors.edge);
  rect(12, top, 232, bottom - top, colors.blue);
  rect(12, bottom, 232, 3, yardColors.grit);
  const current = Math.floor(now / 92);
  for (let i = 0; i < 29; i++) {
    const x = 13 + (i * 39 + current * (i % 3 + 1)) % 218;
    rect(x, top + 2 + i * 13 % 24, 3 + i % 9, 1, i % 3 ? yardColors.wet : colors.blueLight);
  }
  if (state.bridgeBuilt) {
    rect(bridgeLeft - 2, top - 4, bridgeRight - bridgeLeft + 4, bottom - top + 8, colors.ink);
    rect(bridgeLeft, top - 3, bridgeRight - bridgeLeft, bottom - top + 6, colors.ochre);
    for (const x of [bridgeLeft + 2, 128, bridgeRight - 3]) {
      rect(x, top - 3, 1, bottom - top + 6, colors.plank);
    }
    rect(bridgeLeft + 3, top + 2, 3, 6, colors.plankLight);
    rect(bridgeRight - 7, top + 17, 3, 7, colors.plankLight);
  }
  if (!state.hasPlank && !state.bridgeBuilt) drawPlank(ditchPlank.x - 12, ditchPlank.y - 4);
  const sprites = [[ditchWolf.y, drawPinnedWolf], [ditchCart.y + ditchCart.h, drawDitchCart], [player.y, drawTraveler]];
  sprites.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
  if (state.ghostAt !== null && now - state.ghostAt < 1600) {
    const progress = (now - state.ghostAt) / 1600;
    const x = ditchWolf.x - 12 + 4 * Math.sin(progress * Math.PI);
    const y = ditchWolf.y - 17 - progress * 47;
    context.save();
    context.globalAlpha = Math.min(1, progress * 9) * (1 - progress);
    rect(x + 1, y - 4, 3, 6, colors.blueLight);
    rect(x + 9, y - 4, 3, 6, colors.blueLight);
    rect(x, y, 13, 7, colors.blueLight);
    rect(x + 3, y + 7, 9, 7, colors.blueLight);
    rect(x + 5, y + 14, 6, 4, colors.blueLight);
    rect(x + 3, y + 3, 2, 1, colors.ink);
    rect(x + 9, y + 3, 2, 1, colors.ink);
    context.restore();
  }
  const rain = Math.floor(now / 76);
  for (let i = 0; i < 46; i++) {
    const x = 13 + ((i * 41 - rain) % 228 + 228) % 228;
    rect(x, 28 + (i * 53 + rain * 5) % 190, 1, 3, yardColors.wet);
  }
}

const lifeStarRows = [1, 3, 9, 7, 5, 7, 9, 3, 1];
function drawLifeStar(x, y, fill = 1) {
  const filled = Math.ceil(9 * Math.max(0, Math.min(1, fill)));
  lifeStarRows.forEach((width, row) => rect(x - (width - 1) / 2, y + row, width, 1,
    row >= 9 - filled ? colors.gold : colors.wall));
}
function drawHud() {
  rect(0, 0, 256, 27, colors.ink);
  rect(0, 26, 256, 1, colors.ochre);
  const titles = {
    inn: 'THE INN', yard: 'THE INN YARD', ditch: 'THE DITCH',
    millApproach: 'MILL APPROACH', millShop: 'MILL SHOP', millEntry: 'MILL ENTRANCE', millGrain: 'GRAIN ROOM', millPress: 'PRESS ROOM', millVault: 'MILL VAULT', millStorage: 'MILL STORAGE', millSluice: 'SLUICE ROOM'
  };
  text(titles[state.room], 13, 8, colors.cream, 10);
  drawGem(196, 13);
  text(String(state.gems).padStart(2, '0'), 205, 8, colors.cream, 10);
  for (let i = 0; i < state.lifeStars; i++) {
    const fill = (state.hp - i * hpPerStar()) / hpPerStar();
    drawLifeStar(235 + i * 11, 8, fill);
  }
  if (state.room !== 'inn' && state.room !== 'yard') text(String(state.hp), 241, 19, colors.cream, 6, 'right');
}
function panel(title, lines, footer, height = 92) {
  rect(29, 71, 198, height, colors.ink);
  rect(30, 72, 196, height - 2, colors.gold);
  rect(32, 74, 192, height - 6, colors.slate);
  text(title, 128, 81, colors.gold, 11, 'center');
  lines.forEach((line, index) => text(line, 128, 103 + index * 13, colors.cream, 9, 'center'));
  text(footer, 128, 55 + height, colors.blueLight, 8, 'center');
}
function drawOverlay() {
  if (state.mode === 'end') {
    const reveal = Math.max(0, Math.min(1, (now - roomChangedAt) / 650));
    context.save();
    context.globalAlpha = reveal;
    rect(0, 0, 256, 240, '#ffffff');
    context.globalAlpha = Math.max(0, (reveal - 0.35) / 0.65);
    text('…the journey continues soon…', 128, 109, colors.ink, 10, 'center');
    text('A Return to the sluice room', 128, 141, colors.edge, 8, 'center');
    context.restore();
  } else if (state.readingNote) {
    panel(grainNote[0], grainNote.slice(1), 'A / B Close', 109);
  } else if (state.dialogue === scentDescription) {
    panel(scentDescription[0], scentDescription.slice(1), 'A / B Close');
  } else if (state.mode === 'shop' && !state.dialogue) {
    drawMillMenu();
  } else if (state.mode === 'inventory') {
    drawPack();
  } else if (state.mode === 'chest') {
    drawStorageChestMenu();
  } else if (state.mode === 'pause') {
    panel('PAUSED', [], 'START / ENTER Resume');
  } else if (state.dialogue) {
    if (state.acquiredAt !== null) {
      const detail = state.acquiredItem ? state.dialogue[1] :
        state.dialogue[0] === 'STRAW ARMOR OBTAINED' ? 'DEF +1 when equipped' : null;
      const height = detail ? 36 : 28;
      rect(18, 43, 220, height, colors.ink);
      rect(19, 44, 218, height - 2, colors.slate);
      text(state.dialogue[0], 128, 48, colors.gold, 10, 'center');
      if (detail) text(detail, 128, 60, colors.cream, 8, 'center');
      if (now - state.acquiredAt >= 950) text('A Continue', 128, 60 + (detail ? 9 : 0), colors.cream, 8, 'center');
    } else {
      panel(state.dialogue[0], state.dialogue.slice(1), 'A Continue');
    }
  } else {
    const inYard = state.room === 'yard';
    const inDitch = state.room === 'ditch';
    const thoughtAt = inDitch ? (state.bridgeBuilt ? null : state.riverThoughtAt) :
      inYard ? (state.gateOpen ? null : state.yardThoughtAt) : state.room === 'inn' ? roomEnteredAt : null;
    const elapsed = thoughtAt === null ? -1 : now - thoughtAt - (inDitch ? 0 : 1000);
    if (elapsed >= 0 && elapsed < 4000) {
      context.save();
      context.globalAlpha = Math.min(1, elapsed / 500, (4000 - elapsed) / 500);
      const thought = inDitch ? ['The crossing is washed out.', 'I need to find a way across.'] :
        [inYard ? 'I have to find a way to get to that switch' : 'Where am I? What is this place?'];
      thought.forEach((line, index) => {
        text(line, 128, 35 + index * 10, colors.ink, 8, 'center');
        text(line, 128, 34 + index * 10, colors.cream, 8, 'center');
      });
      context.restore();
    }
    const prompt = now < state.noticeUntil ? state.notice : interactionPrompt();
    if (prompt) {
      rect(12, 220, 232, 16, colors.slate);
      text(prompt, 128, 224, colors.cream, 9, 'center');
    }
  }
}

function hpPerStar() {
  return 10 + Number(state.helmetEquipped) + Number(state.armorEquipped) + Number(state.shieldEquipped);
}
function maxHp() {
  return state.lifeStars * hpPerStar();
}
function packItems() {
  const items = [];
  if (state.hasDagger) items.push({id: 'dagger', label: 'Dagger', equipped: state.equipped, detail: 'STR +1'});
  if (state.armorPickedUp && !state.armorSold) items.push({id: 'armor', label: 'Straw Armor', equipped: state.armorEquipped, detail: 'DEF +1'});
  if (state.hasHelmet) items.push({id: 'helmet', label: 'Straw Helmet', equipped: state.helmetEquipped, detail: 'DEF +1'});
  if (state.hasPlank) items.push({id: 'plank', label: 'Wooden Plank', detail: 'Use at the washout'});
  if (state.potion) items.push({...millStock[0], label: 'Potion ×' + state.potion});
  if (state.bow) items.push({...millStock[1], equipped: state.bowEquipped});
  if (state.hasNote) items.push({id: 'note', label: 'Note', detail: 'The Emperor’s orders'});
  if (state.scentLearned) items.push({id: 'scent', label: 'Scent', detail: 'Werewolf Skill'});
  if (state.shield) items.push({...millStock[2], equipped: state.shieldEquipped});
  return items;
}
function drawPack() {
  const items = packItems();
  const selected = items[state.packCursor];
  const action = selected?.id === 'potion' ? 'A Use   ' : selected?.id === 'note' || selected?.id === 'scent' ? 'A Read   ' :
    selected && selected.id !== 'plank' ? 'A Equip   ' : '';
  const height = Math.max(92, 54 + items.length * 12);
  panel('PACK', [], 'D-PAD Move   ' + action + 'B Back', height);
  if (!items.length) text('EMPTY', 128, 105, colors.cream, 9, 'center');
  items.forEach((item, i) => {
    const y = 98 + i * 12;
    if (i === state.packCursor) rect(38, y - 1, 180, 11, colors.blue);
    if (item.id === 'dagger') drawDagger(43, y + 7);
    if (item.id === 'armor') drawStrawArmor(43, y, 1);
    if (item.id === 'plank') {
      context.save();
      context.translate(43, y + 2);
      context.scale(0.35, 0.5);
      drawPlank(0, 0);
      context.restore();
    }
    if (item.cost || ['note', 'helmet', 'scent'].includes(item.id)) drawMillItem(item.id, 43, y);
    const equipped = item.equipped ? ' [E]' : '';
    text(item.label + equipped, 59, y, colors.cream, 8);
    text(item.detail, 213, y + 1, colors.gold, 7, 'right');
  });
  text('GEMS ' + state.gems + '   STR ' + (state.equipped || state.bowEquipped ? 11 : 10) +
    '   DEF ' + hpPerStar(), 128, 44 + height, colors.cream, 8, 'center');
}
function selectPackItem(direction) {
  const count = packItems().length;
  if (!count) return;
  const delta = direction === 'up' || direction === 'left' ? -1 : 1;
  state.packCursor = (state.packCursor + count + delta) % count;
  announce(packItems()[state.packCursor].label);
}
function equipPackItem() {
  const item = packItems()[state.packCursor];
  if (!item || item.id === 'plank') return;
  if (item.id === 'scent') {
    state.dialogue = scentDescription;
    announce(scentDescription.join(' '));
    return;
  }
  if (item.id === 'note') {
    openGrainNote('pack');
    return;
  }
  if (item.id === 'potion') {
    if (state.hp >= maxHp()) {
      announce('Health is already full.');
      playSound([140]);
      return;
    }
    state.hp = Math.min(maxHp(), state.hp + hpPerStar());
    state.potion--;
    state.packCursor = Math.min(state.packCursor, Math.max(0, packItems().length - 1));
    announce('Potion used. ' + state.hp + ' HP.');
    playSound([392, 523, 659]);
    return;
  }
  if (item.id === 'armor' || item.id === 'shield' || item.id === 'helmet') {
    const slot = item.id + 'Equipped';
    state[slot] = !item.equipped;
    state.hp = Math.min(maxHp(), Math.max(1, state.hp + (item.equipped ? -state.lifeStars : state.lifeStars)));
  } else if (item.id === 'bow') {
    state.bowEquipped = !item.equipped;
    if (state.bowEquipped) state.equipped = false;
  } else {
    state.equipped = !item.equipped;
    if (state.equipped) state.bowEquipped = false;
  }
  announce(item.label + (item.equipped ? ' unequipped' : ' equipped'));
  playSound([400, 600]);
}
function storageChestItems() {
  const items = [];
  if (state.hasDagger || state.storedDagger) items.push({label: 'Dagger', pack: 'hasDagger', chest: 'storedDagger'});
  if (state.hasNote || state.storedNote) items.push({label: 'Note', pack: 'hasNote', chest: 'storedNote'});
  return items;
}
function drawStorageChestMenu() {
  const items = storageChestItems();
  panel('STORAGE CHEST', [], items.length ? 'D-PAD Move   A Store / Take   B Back' : 'B Back');
  if (!items.length) text('EMPTY', 128, 108, colors.cream, 9, 'center');
  items.forEach((item, i) => {
    const y = 101 + i * 15;
    if (i === state.chestCursor) rect(38, y - 2, 180, 13, colors.blue);
    text(item.label, 45, y, colors.cream, 9);
    text(state[item.chest] ? 'CHEST' : 'PACK', 209, y, colors.gold, 8, 'right');
  });
}
function transferChestItem() {
  const item = storageChestItems()[state.chestCursor];
  if (!item) return;
  state[item.chest] = state[item.pack];
  state[item.pack] = !state[item.pack];
  if (item.pack === 'hasDagger') state.equipped = false;
  announce(item.label + (state[item.chest] ? ' stored in chest' : ' taken from chest'));
  playSound([330, 495]);
}
function ditchInteraction() {
  if (!state.hasPlank && !state.bridgeBuilt && near(ditchPlank.x, ditchPlank.y, 13, 9)) return 'plank';
  if (!state.armorPickedUp && near(183, 123, 22, 15)) return 'armor';
  if (!state.bridgeBuilt && near(128, ditchRiver.top - 6, 15, 6)) return 'washout';
  return null;
}
function ditchPrompt() {
  const interaction = ditchInteraction();
  if (interaction === 'armor') return 'Overturned Cart   A Search';
  if (interaction === 'plank') return 'Wooden Plank   A Pick up';
  if (interaction === 'washout') return state.hasPlank ? 'Wooden Plank   A Lay' : 'Washed-out crossing';
  return '';
}
function ditchAction() {
  const interaction = ditchInteraction();
  if (interaction === 'armor') {
    state.armorPickedUp = true;
    state.acquiredAt = now;
    state.dialogue = ['STRAW ARMOR OBTAINED', 'Woven straw tied with cord.', 'DEF +1 when equipped in the pack.'];
    announce(state.dialogue.join('. '));
    playSound([330, 440, 660]);
  } else if (interaction === 'plank') {
    state.hasPlank = true;
    notify('Wooden Plank obtained');
    playSound([330, 440, 660]);
  } else if (interaction === 'washout') {
    if (state.hasPlank) {
      state.hasPlank = false;
      state.bridgeBuilt = true;
      notify('Crossing repaired');
      playSound([196, 294, 392]);
    } else {
      notify('A plank could bridge this');
      state.riverThoughtAt ??= now;
    }
  } else {
    attack();
  }
}
function showWolfLine() {
  state.dialogue = wolfLines[state.wolfLine];
  announce(state.dialogue.join(' '));
}
function advanceDitchWolf(elapsed) {
  state.hurtFor = Math.max(0, state.hurtFor - elapsed);
  if (state.wolfHp <= 0) return;

  const dx = player.x - ditchWolf.x;
  const dy = player.y - ditchWolf.y;
  state.wolfGrowlIn -= elapsed;
  if (state.wolfGrowlIn <= 0) {
    playSound([79, 57]);
    state.wolfGrowlIn = 4800;
  }
  if (!state.wolfGreeted && Math.hypot(dx, dy) <= 31) {
    state.wolfGreeted = true;
    state.dialogue = ['WEREWOLF', 'You came back.'];
    announce('Werewolf. You came back.');
    return;
  }
  const swipe = state.wolfSwipe;
  if (swipe) {
    const previous = swipe.remaining;
    swipe.remaining -= elapsed;
    if (previous > 0 && swipe.remaining <= 0) {
      const vector = directions[swipe.direction];
      const forward = dx * vector.x + dy * vector.y;
      const sideways = dx * vector.y - dy * vector.x;
      playSound([114, 88]);
      if (!state.hurtFor && jumpHeight() < 7 && forward >= 0 && forward <= 20 && Math.abs(sideways) <= 10) {
        state.hp = Math.max(0, state.hp - 3);
        if (state.hp === 0) {
          state.hp = maxHp();
          state.wolfHp = ditchWolf.maxHp;
          enterRoom('ditch');
          notify('The werewolf drove you back.');
        } else {
          state.hurtFor = 650;
          announce('The werewolf hit you. ' + state.hp + ' HP left.');
        }
      }
    }
    if (swipe.remaining <= -180) {
      state.wolfSwipe = null;
      state.wolfRest = 540;
    }
    return;
  }
  state.wolfRest -= elapsed;
  if (state.wolfRest <= 0 && Math.abs(dx) <= 19 && Math.abs(dy) <= 15) {
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    state.wolfSwipe = {direction, remaining: 420};
  }
}

function near(x, y, radiusX, radiusY) {
  return Math.abs(player.x - x) <= radiusX && Math.abs(player.y - y) <= radiusY;
}
function nearbyWolf() {
  return fallenWolves.find(wolf => near(wolf.x, wolf.y, 20, 10)) ?? null;
}
function yardPrompt() {
  const wolf = nearbyWolf();
  if (wolf && wolf !== state.dismissedWolf) return 'Dead Werewolf   A Continue';
  if (!state.gateOpen && near(gateSwitch.x, gateSwitch.y, 13, 10)) return 'Gate switch   A Pull';
  if (!state.gateOpen && near(214, 110, 16, 9)) return 'Low fence   B Jump';
  if (near(128, 95, 12, 6)) return 'Walk into the inn';
  if (!state.gateOpen && near(128, 119, 17, 8)) return 'The gates are locked';
  return '';
}
function interactionPrompt() {
  if (state.jump) return '';
  if (state.room === 'yard') return yardPrompt();
  if (state.room === 'ditch') return ditchPrompt();
  if (state.room === 'millEntry') return millEntryPrompt();
  if (state.room === 'millVault') return vaultPrompt();
  if (state.room === 'millSluice') return sluiceControlsLocked() ? '' : sluicePrompt();
  if (state.room === 'millStorage') {
    return storageStairsOpen && near(128, storageStairs.lip, 20, 14) ? 'Descend from the south' : '';
  }
  if (state.room === 'millGrain') return grainNoteInReach() ? 'Note   A Read' : '';
  if (state.room === 'millApproach' || state.room === 'millShop') return millPrompt();
  if (!state.daggerPickedUp && near(dagger.x, dagger.y, 13, 11)) return 'Dagger   A Pick up';
  if (near(43, 191, 23, 16)) return 'Storage Chest   A Open';
  if (near(128, 211, 12, 9)) return 'Walk through the inn door';
  if (!state.crateBroken && near(200, 181, 29, 23)) return 'Wooden Crate   A Strike';
  return '';
}
function jumpHeight() {
  if (!state.jump) return player.platform?.height ?? 0;
  const progress = Math.min(1, (now - state.jump.started) / 450);
  return (1 - progress) * state.jump.height + 88 * progress * (1 - progress);
}
function overlaps(object, x, y) {
  return x + 4 > object.x && x - 4 < object.x + object.w &&
    y > object.y && y - 3 < object.y + object.h;
}
function platforms() {
  if (state.room !== 'inn') return [];
  return state.crateBroken ? furniture.slice(2, 4) : [...furniture.slice(2, 4), crate];
}
function blocksMovement(x, y) {
  const inYard = state.room === 'yard';
  const inDitch = state.room === 'ditch';
  const atMill = state.room === 'millApproach' || state.room === 'millShop';
  if (state.room === 'millSluice') {
    return x < 22 || x > 233 || y < 84 || y > sluiceWater.bottom ||
      (onSluiceWater(x) && y < sluiceWater.top + 2) || blocksMillSluice(x, y);
  }
  if (state.room === 'millStorage') {
    return x < 22 || x > 233 || y < 83 || y > 218 || blocksMillStorage(x, y);
  }
  if (state.room === 'millVault') {
    return x < 22 || x > 233 || y < 78 || y > vaultSouthY || blocksMillVault(x, y);
  }
  if (state.room === 'millPress') {
    return x < 22 || x > 233 || y < pressNorthY || y > pressSouthY || blocksMillPress(x, y);
  }
  if (state.room === 'millGrain') {
    return x < 22 || x > 233 || y < grainExit.y || y > grainReturnY || blocksMillGrain(x, y);
  }
  if (state.room === 'millEntry') {
    return x < 22 || x > 233 || y < millEntryGrateY || y > 218 || blocksMillEntry(x, y);
  }
  const top = inDitch || state.room === 'millApproach' ? 30 :
    state.room === 'millShop' ? 96 : inYard && Math.abs(x - 128) > 9 ? 95 : 91;
  if (x < 22 || x > 233 || y < top || y > (inYard || inDitch || atMill ? 220 : 215)) return true;
  if (atMill) return blocksMillMovement(state.room, x, y);
  const height = jumpHeight();
  if (inDitch) {
    const river = ditchRiver;
    if (y >= river.top && y < river.bottom &&
        (!state.bridgeBuilt || x < river.bridgeLeft || x >= river.bridgeRight)) return true;
    if (state.wolfHp > 0 && height < 14 && Math.abs(x - ditchWolf.x) < 9 && Math.abs(y - ditchWolf.y) < 6) return true;
    return height < ditchCart.height && overlaps(ditchCart, x, y);
  }
  const objects = inYard ? (state.gateOpen ? yardObjects : closedYardObjects) :
    (state.crateBroken ? furniture : [...furniture, crate]);
  return objects.some(object => height < object.height && overlaps(object, x, y));
}
function enterRoom(room) {
  const previous = state.room;
  const fromDitch = previous === 'ditch';
  state.room = room;
  state.jump = null;
  state.wolfSwipe = null;
  state.wolfRest = 0;
  state.wolfGrowlIn = 1000;
  state.hurtFor = 0;
  state.attack = null;
  state.arrow = null;
  state.noticeUntil = 0;
  state.dismissedWolf = null;
  player.x = 128;
  player.y = room === 'ditch' ? 37 : room === 'yard' && !fromDitch ? 96 : 211;
  player.facing = room === 'inn' || (room === 'yard' && fromDitch) ? 'up' : 'down';
  player.platform = null;
  player.step = 0;
  roomChangedAt = now;
  if (room === 'yard') {
    state.yardThoughtAt ??= now;
    announce(state.gateOpen ? 'Back in the inn yard.' : 'Inn Yard. There are two locked gates.');
  } else if (room === 'ditch') {
    if (previous === 'millApproach') {
      player.y = 211;
      player.facing = 'up';
    }
    announce('The Ditch.');
  } else if (room === 'millApproach') {
    player.y = 38;
    if (previous === 'millShop') {
      player.x = millShopDoor.x;
      player.y = 123;
      player.facing = 'down';
    } else if (previous === 'millEntry') {
      player.x = 222;
      player.y = millEntryDoorY;
      player.facing = 'left';
    }
    announce('Mill Approach.');
  } else if (room === 'millShop') {
    player.y = 211;
    player.facing = 'up';
    announce('Mill Shop.');
  } else if (room === 'millEntry') {
    player.x = previous === 'millGrain' ? 128 : 33;
    player.y = previous === 'millGrain' ? 92 : millEntryDoorY;
    player.facing = previous === 'millGrain' ? 'down' : 'right';
    announce('Mill Entrance.');
  } else if (room === 'millGrain') {
    player.x = previous === 'millPress' ? grainExit.x : 128;
    player.y = previous === 'millPress' ? 93 : 207;
    player.facing = previous === 'millPress' ? 'down' : 'up';
    announce('Grain Room.');
  } else if (room === 'millPress') {
    player.x = previous === 'millStorage' ? 220 : 128;
    player.y = previous === 'millStorage' ? pressEastY : previous === 'millVault' ? 93 : 207;
    player.facing = previous === 'millStorage' ? 'left' : previous === 'millVault' ? 'down' : 'up';
    pressElapsed = 0;
    pressHit = false;
    announce('Press Room.');
  } else if (room === 'millVault') {
    player.y = 207;
    player.facing = 'up';
    announce('Mill Vault.');
  } else if (room === 'millSluice') {
    player.x = 33;
    player.y = sluiceWestY;
    player.facing = 'right';
    resetMillSluice();
    announce('Sluice Room.');
  } else if (room === 'millStorage') {
    player.x = previous === 'millSluice' ? 128 : 33;
    player.y = previous === 'millSluice' ? storageStairs.lip + 14 : storageWestY;
    player.facing = previous === 'millSluice' ? 'down' : 'right';
    announce('Mill Storage.');
  } else {
    announce('Back inside the inn.');
  }
}
function useYardDoor(direction) {
  if (direction === 'up' && player.y <= 92) {
    enterRoom('inn');
  } else if (direction === 'down' && state.gateOpen && player.y >= 219) {
    enterRoom('ditch');
  }
}
function useDitchPath(direction, doorway) {
  if (!state.bridgeBuilt && near(128, ditchRiver.top - 9, 27, 9)) state.riverThoughtAt ??= now;
  if (!doorway || state.jump) return;
  if (direction === 'up' && player.y <= 31) {
    enterRoom('yard');
  } else if (direction === 'down' && state.bridgeBuilt && player.y >= 219) {
    enterRoom('millApproach');
  }
}
function useMillPath(direction, doorway) {
  if (state.jump) return;
  if (state.room === 'millShop') {
    if (doorway && direction === 'down' && player.y >= 219) enterRoom('millApproach');
    return;
  }
  if (doorway && direction === 'up' && player.y <= 31) {
    enterRoom('ditch');
  } else if (direction === 'up' && near(millShopDoor.x, millShopDoor.y, 9, 1)) {
    enterRoom('millShop');
  } else if (direction === 'right' && player.x >= 232 && Math.abs(player.y - 154) <= 9) {
    enterRoom('millEntry');
  }
}
function useMillEntryPath(direction, doorway) {
  if (state.jump) return;
  if (direction === 'left' && player.x <= 23 && Math.abs(player.y - millEntryDoorY) <= 9) {
    enterRoom('millApproach');
  } else if (doorway && direction === 'up' && player.y <= millEntryGrateY && millEntryGateOpen()) {
    enterRoom('millGrain');
  }
}
function useMillGrainPath(direction, doorway) {
  if (state.jump) return;
  if (doorway && direction === 'down' && player.y >= grainReturnY) {
    enterRoom('millEntry');
  } else if (direction === 'up' && player.y <= grainExit.y && Math.abs(player.x - grainExit.x) <= 9) {
    enterRoom('millPress');
  }
}
function useMillPressPath(direction, doorway) {
  if (state.jump) return;
  if (doorway && direction === 'down' && player.y >= pressSouthY) {
    enterRoom('millGrain');
    return;
  }
  if (doorway && direction === 'up' && player.y <= pressNorthY) {
    enterRoom('millVault');
    return;
  }
  if (direction === 'right' && player.x >= 232 && Math.abs(player.y - pressEastY) <= 9) {
    enterRoom('millStorage');
  }
}
function useMillStoragePath(direction, doorway, previousY) {
  if (state.jump) return;
  if (direction === 'left' && player.x <= 23 && Math.abs(player.y - storageWestY) <= 9) {
    enterRoom('millPress');
  } else if (storageStairsOpen && doorway && direction === 'up' &&
      previousY >= storageStairs.lip && player.y <= storageStairs.lip) {
    enterRoom('millSluice');
  }
}
function useMillSluicePath(direction, previousY) {
  if (state.jump) return;
  if (direction === 'left' && player.x <= 23 && Math.abs(player.y - sluiceWestY) <= 9) {
    enterRoom('millStorage');
  } else if (state.scentLearned && direction === 'up' && Math.abs(player.x - sluiceShortcut.x) <= 9 &&
      previousY >= sluiceShortcut.lip && player.y <= sluiceShortcut.lip) {
    state.mode = 'end';
    state.arrow = null;
    roomChangedAt = now;
    announce('The journey continues soon.');
    playSound([294, 392, 587]);
  }
}
function step(direction, distance) {
  if (state.wolfFinalWordsPending || sluiceControlsLocked()) return;
  const vector = directions[direction];
  if (!state.jump) player.facing = direction;
  const inSluice = state.room === 'millSluice';
  if (inSluice && state.jump && !state.jump.fromSluiceRaft && onSluiceWater(player.x) && vector.x) distance *= 0.28;
  const nextX = player.x + vector.x * distance;
  const atMill = state.room === 'millApproach' || state.room === 'millShop';
  const inMillEntry = state.room === 'millEntry';
  const inMillGrain = state.room === 'millGrain';
  const inMillPress = state.room === 'millPress';
  const inMillVault = state.room === 'millVault';
  const inMillStorage = state.room === 'millStorage';
  const atMillDoor = Math.abs(player.y - millEntryDoorY) <= 9;
  const eastExit = (state.room === 'millApproach' && atMillDoor) || (inMillPress && Math.abs(player.y - pressEastY) <= 9);
  const westExit = (inMillEntry && atMillDoor) || (inMillStorage && Math.abs(player.y - storageWestY) <= 9) ||
    (inSluice && Math.abs(player.y - sluiceWestY) <= 9);
  const x = eastExit ? Math.min(233, nextX) : westExit ? Math.max(22, nextX) : nextX;
  const previousY = player.y;
  const nextY = previousY + vector.y * distance;
  const doorway = Math.abs(x - 128) <= 9;
  const inYard = state.room === 'yard';
  const inDitch = state.room === 'ditch';
  const minY = inMillEntry ? millEntryGrateY : inDitch || state.room === 'millApproach' ? 30 : 91;
  const maxY = inMillEntry ? 218 : inYard || inDitch || atMill ? 220 : 215;
  const atStorageStairs = inMillStorage && storageStairsOpen && !state.jump && doorway &&
    direction === 'up' && previousY >= storageStairs.lip && nextY <= storageStairs.lip;
  const y = inSluice ? Math.max(84, Math.min(sluiceWater.bottom, nextY)) :
    atStorageStairs ? storageStairs.lip : inMillVault ? Math.max(78, Math.min(vaultSouthY, nextY)) :
    inMillPress ? Math.max(pressNorthY, Math.min(pressSouthY, nextY)) :
    inMillGrain ? Math.max(grainExit.y, Math.min(grainReturnY, nextY)) :
    doorway ? Math.max(minY, Math.min(maxY, nextY)) : nextY;
  if (blocksMovement(x, y)) return;
  player.x = x;
  player.y = y;
  player.step += distance;
  if (player.platform && !overlaps(player.platform, x, y)) player.platform = null;
  if (inSluice) {
    useMillSluicePath(direction, previousY);
    return;
  }
  if (inMillStorage) {
    useMillStoragePath(direction, doorway, previousY);
    return;
  }
  if (inMillVault) {
    if (!state.jump && doorway && direction === 'down' && player.y >= vaultSouthY) enterRoom('millPress');
    return;
  }
  if (inMillPress) {
    useMillPressPath(direction, doorway);
    return;
  }
  if (inMillGrain) {
    useMillGrainPath(direction, doorway);
    return;
  }
  if (inMillEntry) {
    useMillEntryPath(direction, doorway);
    return;
  }
  if (atMill) {
    useMillPath(direction, doorway);
    return;
  }
  if (inDitch) {
    useDitchPath(direction, doorway);
    return;
  }
  if (inYard) {
    if (state.dismissedWolf && nearbyWolf() !== state.dismissedWolf) state.dismissedWolf = null;
    if (doorway && !state.jump) useYardDoor(direction);
    return;
  }
  if (doorway && direction === 'down' && player.y >= 214 && !state.jump) {
    enterRoom('yard');
    return;
  }
  if (state.gemOnFloor && !state.jump && near(crate.x + 10, crate.y + 9, 10, 9)) {
    state.gemOnFloor = false;
    state.gems += 5;
    notify('Picked up 5 gems.');
    playSound([660, 880, 1100]);
  }
}
function nearDitchWolf(x, y) {
  return Math.abs(x - ditchWolf.x) <= 10 && Math.abs(y - ditchWolf.y) <= 10;
}
function hitDitchWolf(damage) {
  if (!state.wolfHp) return false;
  state.wolfHp = Math.max(0, state.wolfHp - damage);
  playSound([160, 95]);
  if (state.wolfHp === 0) {
    state.wolfSwipe = null;
    state.wolfFinalWordsPending = true;
    if (state.jump) state.jump.direction = null;
    setTimeout(() => {
      state.wolfFinalWordsPending = false;
      state.wolfLine = 0;
      showWolfLine();
    }, 750);
  }
  return true;
}
function strikeInnCrate(x, y, height) {
  if (state.crateBroken || height >= crate.height || x < crate.x - 5 || x > crate.x + crate.w + 5 ||
      y < crate.y - 5 || y > crate.y + crate.h + 5) return false;
  state.crateBroken = true;
  state.brokenAt = now;
  state.gemOnFloor = true;
  playSound([135, 82]);
  return true;
}
function attack() {
  if (!state.jump) player.facing = activeDirection() ?? player.facing;
  const {x, y} = directions[player.facing];
  const range = state.equipped ? 24 : 15;
  if (state.bowEquipped && state.arrow) return;
  state.attack = {until: now + 160, facing: player.facing};
  if (state.bowEquipped) {
    state.arrow = {startX: player.x, startY: player.y, x: player.x + x * 5, y: player.y + y * 5,
      dx: x, dy: y, height: jumpHeight(), distance: 5, range: 158};
    playSound([430, 235]);
    return;
  }
  if (state.room === 'ditch' && jumpHeight() < 17) {
    const dx = ditchWolf.x - player.x, dy = ditchWolf.y - player.y;
    const forward = dx * x + dy * y;
    if (forward >= 0 && forward <= range + 5 && Math.abs(dx * y - dy * x) <= 12 &&
        hitDitchWolf(state.equipped ? 11 : 10)) return;
  }
  if (state.room === 'millSluice' && strikeSluiceEnemy(x, y, range, jumpHeight())) return;
  if (state.room === 'millEntry' && strikeMillSpider(millEntrySpiders, x, y, range, jumpHeight())) return;
  if (state.room === 'millPress' && strikeMillSpider(pressSpiders, x, y, range, jumpHeight())) return;
  if (state.room === 'millVault' && strikeMillSpider(vaultSpiders, x, y, range, jumpHeight())) return;
  if (state.room === 'millApproach' && cutMillGrassInStrike(x, y, range, jumpHeight())) return;
  const strikeMillCrate = state.room === 'millGrain' ? strikeGrainCrate :
    state.room === 'millStorage' ? strikeStorageCrate : null;
  if (strikeMillCrate) {
    for (let i = 0; i <= range; i++) {
      if (strikeMillCrate(player.x + x * i, player.y + y * i, jumpHeight())) return;
    }
  }
  if (state.room === 'inn' && !state.crateBroken) {
    for (let i = 1; i <= range; i++) {
      if (strikeInnCrate(player.x + x * i, player.y + y * i, jumpHeight())) return;
    }
  }
  playSound([state.equipped ? 360 : 155]);
}
function yardAction() {
  const wolf = nearbyWolf();
  if (wolf && wolf !== state.dismissedWolf) {
    state.dismissedWolf = wolf;
    if (wolf === fallenWolves[0] && !state.yardGemsFound) {
      state.yardGemsFound = true;
      state.gems += 5;
      state.dialogue = ['FOUND 5 GEMS', ''];
      announce('Found 5 gems.');
      playSound([660, 880, 1100]);
    }
  } else if (!state.gateOpen && near(gateSwitch.x, gateSwitch.y, 13, 10)) {
    state.gateOpen = true;
    notify('Both gates opened');
    playSound([130, 196, 294]);
  } else {
    attack();
  }
}
function action(key) {
  if (state.wolfFinalWordsPending || sluiceControlsLocked()) return;
  if (state.mode === 'title' || state.mode === 'end') {
    if (key === 'a' || key === 'start') {
      if (state.mode === 'end') {
        heldKeys.clear();
        setThumbDirection(null);
        player.x = sluiceShortcut.x;
        player.y = sluiceShortcut.lip + 6;
        player.facing = 'down';
      } else {
        roomEnteredAt = now;
      }
      state.mode = 'play';
      playSound([196, 294, 392]);
    }
    return;
  }
  if (state.readingNote) {
    if (key === 'a' || key === 'b') closeGrainNote();
    return;
  }
  if (state.dialogue === scentDescription && key === 'b') {
    state.dialogue = null;
    return;
  }
  if (state.dialogue) {
    if (key !== 'a') return;
    if (state.room === 'millSluice' && advanceSluiceDialogue()) return;
    if (state.wolfLine !== null) {
      state.wolfLine++;
      if (state.wolfLine < wolfLines.length) showWolfLine();
      else {
        state.wolfLine = null;
        state.dialogue = null;
        state.ghostAt = now;
        announce('The werewolf’s ghost rises and fades.');
        playSound([392, 294, 196]);
      }
      return;
    }
    if (state.acquiredAt !== null && now - state.acquiredAt < 950) return;
    state.acquiredAt = null;
    state.acquiredItem = null;
    if (state.dialogue[0] === 'DAGGER OBTAINED') {
      state.dialogue = ['INVENTORY', '(Press SELECT to view', 'inventory and add equipment)'];
      announce(state.dialogue.slice(1).join(' '));
    } else {
      state.dialogue = null;
    }
    return;
  }
  if (key === 'start' && !state.jump && (state.mode === 'play' || state.mode === 'pause')) {
    state.mode = state.mode === 'play' ? 'pause' : 'play';
    return;
  }
  if (state.mode === 'pause') return;
  if (state.mode === 'shop') {
    useMillMenu(key);
    return;
  }
  if (key === 'select' && (state.mode === 'play' || state.mode === 'inventory')) {
    if (state.jump) return;
    state.mode = state.mode === 'play' ? 'inventory' : 'play';
    state.packCursor = 0;
    return;
  }
  if (state.mode !== 'play') {
    if (key === 'b') {
      state.chestOpenedAt = null;
      state.mode = 'play';
    } else if (key === 'a' && state.mode === 'inventory') {
      equipPackItem();
    } else if (key === 'a' && state.mode === 'chest') {
      transferChestItem();
    }
    return;
  }
  if (key === 'b' && !state.jump) {
    const direction = activeDirection();
    if (direction) player.facing = direction;
    state.jump = {started: now, direction, x: player.x, y: player.y,
      height: jumpHeight(), platform: player.platform,
      fromSluiceRaft: state.room === 'millSluice' && onSluiceRaft(player.x, player.y)};
    player.platform = null;
    playSound([260, 390]);
  }
  if (key !== 'a') return;
  if (state.room === 'millGrain' && !state.jump && grainNoteInReach()) {
    openGrainNote('floor');
    return;
  }
  if (state.attack && now < state.attack.until) return;
  if (state.jump) {
    attack();
  } else if (state.room === 'yard') {
    yardAction();
  } else if (state.room === 'ditch') {
    ditchAction();
  } else if (state.room === 'millApproach' || state.room === 'millShop') {
    millAction();
  } else if (state.room === 'millEntry') {
    millEntryAction();
  } else if (state.room === 'millVault') {
    vaultAction();
  } else if (state.room === 'millSluice') {
    sluiceAction();
  } else if (state.room === 'millGrain' || state.room === 'millPress' || state.room === 'millStorage') {
    attack();
  } else if (!state.daggerPickedUp && near(dagger.x, dagger.y, 13, 11)) {
    state.hasDagger = true;
    state.daggerPickedUp = true;
    state.acquiredAt = now;
    state.dialogue = ['DAGGER OBTAINED'];
    announce('Dagger obtained. Press Select to equip it.');
    playSound([330, 440, 660]);
  } else if (near(43, 191, 23, 16)) {
    state.chestOpenedAt = now;
    state.chestCursor = 0;
    state.mode = 'chest';
    announce('Storage chest. Press A to store or take the highlighted item.');
    playSound([260, 330]);
  } else {
    attack();
  }
}

const dpad = document.querySelector('.dpad');
const dpadTouch = document.querySelector('.dpad-touch');
const directionButtons = new Map(
  Array.from(dpad.querySelectorAll('button'), button => [button.dataset.dir, button])
);
const keyDirections = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'};
const keyActions = {KeyZ: 'a', KeyX: 'b', ShiftLeft: 'select', ShiftRight: 'select', Enter: 'start'};
const heldKeys = new Set();
let thumbPointer = null;
let thumbDirection = null;
function activeDirection() {
  if (thumbDirection) return thumbDirection;
  for (const code of Array.from(heldKeys).reverse()) {
    if (keyDirections[code]) return keyDirections[code];
  }
  return null;
}
function stopJumpTravelOnDirectionChange() {
  if (state.jump && state.jump.direction !== activeDirection()) state.jump.direction = null;
}
function selectMenuDirection(direction) {
  if (state.dialogue) return;
  if (state.mode === 'inventory') selectPackItem(direction);
  if (state.mode === 'shop') selectMillOption(direction);
  if (state.mode === 'chest' && storageChestItems().length === 2) {
    state.chestCursor = 1 - state.chestCursor;
    announce(storageChestItems()[state.chestCursor].label);
  }
}
function setThumbDirection(direction) {
  directionButtons.get(thumbDirection)?.removeAttribute('data-held');
  if (direction && direction !== thumbDirection) selectMenuDirection(direction);
  thumbDirection = direction;
  directionButtons.get(direction)?.setAttribute('data-held', '');
  stopJumpTravelOnDirectionChange();
}
function directionAtThumb(event, fallback) {
  const touchBounds = dpadTouch.getBoundingClientRect();
  if (event.clientX < touchBounds.left || event.clientX > touchBounds.right ||
      event.clientY < touchBounds.top || event.clientY > touchBounds.bottom) return null;
  const bounds = dpad.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  if (Math.max(Math.abs(x), Math.abs(y)) <= 0.08) return fallback;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
}
dpadTouch.addEventListener('pointerdown', event => {
  if (thumbPointer !== null || event.button !== 0) return;
  const direction = event.target.closest('button[data-dir]')?.dataset.dir ?? directionAtThumb(event, null);
  if (!direction) return;
  event.preventDefault();
  thumbPointer = event.pointerId;
  dpadTouch.setPointerCapture(event.pointerId);
  setThumbDirection(direction);
});
dpadTouch.addEventListener('pointermove', event => {
  if (event.pointerId === thumbPointer) setThumbDirection(directionAtThumb(event, thumbDirection));
});
for (const eventType of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  dpadTouch.addEventListener(eventType, event => {
    if (event.pointerId !== thumbPointer) return;
    thumbPointer = null;
    setThumbDirection(null);
  });
}
for (const [direction, button] of directionButtons) {
  button.addEventListener('click', event => {
    if (event.detail !== 0) return;
    if (state.mode === 'play' && !state.dialogue && !state.jump) step(direction, 3);
    else selectMenuDirection(direction);
  });
}
document.querySelectorAll('[data-action]').forEach(button => {
  const key = button.dataset.action;
  const usePointer = key === 'a' || key === 'b';
  if (usePointer) {
    // A second touch may not produce a click while the first finger holds the D-pad.
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      action(key);
    });
  }
  button.addEventListener('click', event => {
    if (!usePointer || event.detail === 0) action(key);
  });
});
window.addEventListener('keydown', event => {
  if (event.code === 'Enter' && event.target.closest?.('button')) return;
  if (!keyDirections[event.code] && !keyActions[event.code]) return;
  event.preventDefault();
  if (keyDirections[event.code]) {
    heldKeys.add(event.code);
    if (!event.repeat) selectMenuDirection(keyDirections[event.code]);
    stopJumpTravelOnDirectionChange();
  } else if (!event.repeat) action(keyActions[event.code]);
});
window.addEventListener('keyup', event => {
  heldKeys.delete(event.code);
  stopJumpTravelOnDirectionChange();
});
window.addEventListener('blur', () => {
  heldKeys.clear();
  thumbPointer = null;
  setThumbDirection(null);
});

function frame(timestamp) {
  const lastHeight = jumpHeight();
  now = timestamp;
  const elapsed = previousFrame === null ? 0 : Math.min(32, now - previousFrame);
  previousFrame = now;
  if (state.attack && now >= state.attack.until) state.attack = null;
  if (state.mode === 'play' && !state.dialogue) {
    if (state.jump && lastHeight >= jumpHeight()) {
      const surface = platforms().find(object =>
        lastHeight >= object.height && jumpHeight() <= object.height &&
        player.x >= object.x && player.x <= object.x + object.w &&
        player.y > object.y && player.y < object.y + object.h);
      if (surface) {
        player.platform = surface;
        player.y = surface.y + surface.h / 2;
        state.jump = null;
      } else if (now - state.jump.started >= 450) {
        const landing = state.jump;
        state.jump = null;
        if (blocksMovement(player.x, player.y)) {
          player.x = landing.x;
          player.y = landing.y;
          player.platform = landing.platform;
        }
      }
    }
    const direction = state.jump ? state.jump.direction : activeDirection();
    if (direction) step(direction, elapsed * (state.jump ? 0.11 : 0.073));
    else player.step = 0;
    advanceMillArrow(elapsed);
    if (state.room === 'millApproach') collectMillGrassGems();
    if (state.room === 'millStorage' && state.mode === 'play') collectStorageDrops();
    if (state.room === 'ditch' && !state.wolfFinalWordsPending) advanceDitchWolf(elapsed);
    else if (state.room === 'millEntry' && state.mode === 'play') advanceMillSpiders(elapsed, millEntrySpiders, blocksMillEntry);
    else if (state.room === 'millPress' && state.mode === 'play') advanceMillPress(elapsed);
    else if (state.room === 'millSluice' && state.mode === 'play' && !state.dialogue) advanceMillSluice(elapsed);
    else if (state.room === 'millVault' && state.mode === 'play') {
      advanceMillSpiders(elapsed, vaultSpiders, blocksMillVault);
      collectVaultGem();
    } else state.hurtFor = 0;
  }
  if (state.room === 'yard') drawYard();
  else if (state.room === 'ditch') drawDitch();
  else if (state.room === 'millApproach') drawMillApproach();
  else if (state.room === 'millShop') drawMillShop();
  else if (state.room === 'millEntry') drawMillEntry();
  else if (state.room === 'millGrain') drawMillGrain();
  else if (state.room === 'millPress') drawMillPress();
  else if (state.room === 'millVault') drawMillVault();
  else if (state.room === 'millStorage') drawMillStorage();
  else if (state.room === 'millSluice') drawMillSluice();
  else drawRoom();
  drawMillArrow();
  if (state.mode === 'title') {
    rect(0, 0, 256, 240, 'rgba(24,20,33,.72)');
    rect(20, 65, 216, 92, colors.ink);
    rect(23, 69, 210, 1, colors.gold);
    text('THE TRAVELER', 129, 76, colors.redDark, 24, 'center');
    text('THE TRAVELER', 128, 74, colors.gold, 24, 'center');
    text('THE INN', 128, 109, colors.cream, 12, 'center');
    text('PRESS A TO START', 128, 133, Math.floor(now / 520) % 2 ? colors.gold : colors.cream, 9, 'center');
    rect(23, 151, 210, 1, colors.gold);
  } else {
    drawHud();
    drawOverlay();
    if (state.mode === 'play' && roomChangedAt !== null && now - roomChangedAt < 200) {
      context.save();
      context.globalAlpha = 1 - (now - roomChangedAt) / 200;
      rect(0, 0, 256, 240, colors.ink);
      context.restore();
    }
  }
  requestAnimationFrame(frame);
}

const testStart = new URLSearchParams(window.location.search).get('start');
const millTestRooms = {'mill-entry': 'millEntry', 'mill-grain': 'millGrain', 'mill-press': 'millPress', 'mill-vault': 'millVault', 'mill-storage': 'millStorage', 'mill-sluice': 'millSluice'};
if (Object.hasOwn(millTestRooms, testStart)) {
  state.mode = 'play';
  state.gateOpen = true;
  state.bridgeBuilt = true;
  state.bow = state.bowEquipped = true;
  state.armorPickedUp = state.armorEquipped = true;
  state.hp = maxHp();
  if (testStart !== 'mill-entry') millEntryGateOpenedAt = -millEntryGateTravel;
  enterRoom(millTestRooms[testStart]);
}

requestAnimationFrame(frame);
