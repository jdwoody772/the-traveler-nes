'use strict';

const grainExit = {x: 198, y: 77};
const grainReturnY = 218;
const grainStone = {x: 93, y: 100, w: 62, h: 28};
const grainSacks = {x: 36, y: 95, w: 43, h: 21};
const grainCrates = [[45, 150], [165, 139], [190, 179]].map(([x, y], index) => ({
  x, y, w: 24, h: 15, brokenAt: null, hasNote: index === 1
}));
const grainNote = [
  'NOTE',
  'The Emperor says you must',
  'find a way to take away his',
  'sense of smell for with it',
  'he can track us all.'
];
let grainNoteOnFloor = null;

function drawGrainNote(x, y) {
  rect(x, y + 1, 9, 8, colors.ink);
  rect(x + 1, y, 7, 8, colors.gold);
  rect(x + 1, y, 5, 6, colors.cream);
  rect(x + 2, y + 2, 4, 1, colors.ochre);
  rect(x + 2, y + 4, 3, 1, colors.ochre);
  rect(x + 5, y + 6, 2, 2, colors.red);
}

function drawGrainStone() {
  const {x, y, w} = grainStone;
  rect(x, y + 11, w + 2, 17, colors.shadow);
  rect(x + 2, y + 6, w - 2, 19, colors.ink);
  rect(x + 5, y + 24, w - 10, 4, colors.ink);
  rect(x + 4, y + 10, w - 7, 15, colors.slate);
  rect(x + 9, y + 4, w - 18, 20, colors.wall);
  rect(x + 6, y + 8, w - 12, 11, colors.stone);
  rect(x + 9, y + 5, w - 18, 12, colors.stone);
  rect(x + 15, y + 4, w - 30, 1, colors.blueLight);
  rect(x + 17, y + 18, w - 34, 1, colors.blueLight);
  rect(x + 23, y + 10, 17, 4, colors.slate);
  rect(x + 28, y + 9, 7, 6, colors.ink);
  const turn = Math.floor(now / 160) % 6;
  rect(x + 16 + (turn % 3) * 13, y + (turn < 3 ? 7 : 16), 5, 1, colors.blueLight);
  rect(x + 29, y - 37, 5, 48, colors.ink);
  rect(x + 30, y - 37, 2, 46, colors.ochre);
  rect(x + 27, y - 24, 9, 4, colors.plank);
  rect(x + 27, y - 18, 9, 3, colors.edge);
  rect(x + 28, y + 6, 7, 3, colors.edge);
  rect(x + 6, y + 27, 48, 2, colors.plankLight);
  for (let i = 0; i < 14; i++) {
    rect(x + 3 + i * 17 % 60, y + 27 + i * 11 % 7, 1 + i % 2, 1, colors.ochre);
  }
}
function drawGrainSacks(sacks = grainSacks) {
  const {x, y} = sacks;
  rect(x, y + 14, 43, 8, colors.shadow);
  for (const [offset, height] of [[1, 14], [23, 17], [12, 18]]) {
    const top = y + 18 - height;
    rect(x + offset + 4, top, 8, 3, colors.ink);
    rect(x + offset + 2, top + 2, 12, height, colors.ink);
    rect(x + offset, top + 9, 16, height - 7, colors.ink);
    rect(x + offset + 3, top + 4, 10, height - 4, colors.ochre);
    rect(x + offset + 2, top + 9, 13, height - 9, colors.ochre);
    rect(x + offset + 4, top + 3, 8, 2, colors.gold);
    rect(x + offset + 3, top + 7, 5, 1, colors.gold);
    rect(x + offset + 11, top + 11, 3, height - 11, colors.plankLight);
  }
}
function drawBrokenGrainCrate(crate) {
  const elapsed = now - crate.brokenAt;
  if (elapsed >= 1340 || (elapsed >= 1000 && Math.floor(elapsed / 55) % 2)) return;
  const drift = Math.min(5, Math.floor(elapsed / 40));
  const y = crate.y + crate.h / 2;
  rect(crate.x + 5 - drift, y - drift, 6, 2, colors.ochre);
  rect(crate.x + 13, y + 5, 8, 2, colors.edge);
  rect(crate.x + 19 + drift, y + 2 - drift, 5, 2, colors.gold);
}
function drawMillGrain() {
  rect(0, 0, 256, 240, colors.ink);
  rect(14, 31, 228, 190, colors.shadow);
  rect(20, 34, 216, 54, colors.slate);
  for (let y = 38; y < 84; y += 8) {
    rect(20, y, 216, 1, colors.ink);
    for (let x = 23 + y % 15; x < 235; x += 21) rect(x, y + 1, 1, 7, colors.ink);
  }
  rect(20, 84, 216, 133, colors.plank);
  for (let y = 88; y < 216; y += 8) {
    rect(20, y, 216, 1, colors.edge);
    rect(20, y + 1, 216, 1, colors.plankLight);
    for (let x = 26 + y % 21; x < 234; x += 32) rect(x, y + 2, 1, 6, colors.edge);
  }
  for (const x of [35, 93, 157, 224]) {
    rect(x, 34, 5, 52, colors.edge);
    rect(x + 1, 35, 1, 49, colors.plankLight);
  }
  rect(147, 53, 25, 7, colors.ink);
  for (const x of [151, 159, 166]) rect(x, 55, 2, 3, colors.ochre);
  rect(grainExit.x - 21, 46, 42, 41, colors.ink);
  rect(grainExit.x - 17, 49, 34, 37, colors.stone);
  rect(grainExit.x - 12, 54, 24, 30, colors.ink);
  rect(grainExit.x - 12, 71, 24, 4, colors.shadow);
  rect(grainExit.x - 12, 77, 24, 4, colors.wall);
  rect(grainExit.x - 15, 83, 30, 3, colors.blueLight);
  rect(115, 211, 26, 8, colors.ink);
  rect(117, 212, 22, 3, colors.ochre);

  for (const crate of grainCrates) {
    if (crate.brokenAt !== null) drawBrokenGrainCrate(crate);
  }
  if (grainNoteOnFloor) {
    const {x, y} = grainNoteOnFloor;
    drawGrainNote(x - 4, y - 6);
    if (Math.floor(now / 180) % 3 === 0) rect(x + 5, y - 10, 2, 2, colors.cream);
  }
  const props = [[grainStone.y + grainStone.h, drawGrainStone], [grainSacks.y + grainSacks.h, drawGrainSacks],
    [player.y, drawTraveler]];
  for (const crate of grainCrates) {
    if (crate.brokenAt === null) props.push([crate.y + crate.h, () => drawMillEntryCrate(crate)]);
  }
  props.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
}

function blocksMillGrain(x, y) {
  if (y < 85 && Math.abs(x - grainExit.x) > 9) return true;
  return overlaps(grainStone, x, y) || overlaps(grainSacks, x, y) ||
    grainCrates.some(crate => crate.brokenAt === null && overlaps(crate, x, y));
}
function breakGrainCrate(crate) {
  crate.brokenAt = now;
  if (crate.hasNote) grainNoteOnFloor = {x: crate.x + crate.w / 2, y: crate.y + crate.h / 2};
  playSound([135, 82]);
  return true;
}
function strikeGrainCrate(x, y, height) {
  if (height >= 16) return false;
  const crate = grainCrates.find(box => box.brokenAt === null && x >= box.x - 6 &&
    x <= box.x + box.w + 6 && y >= box.y - 6 && y <= box.y + box.h + 6);
  return crate ? breakGrainCrate(crate) : false;
}

function grainNoteInReach() {
  return grainNoteOnFloor && near(grainNoteOnFloor.x, grainNoteOnFloor.y, 16, 13);
}
function openGrainNote(source) {
  state.readingNote = source;
  state.dialogue = grainNote;
  announce(grainNote.join(' '));
}
function closeGrainNote() {
  const fromFloor = state.readingNote === 'floor';
  state.readingNote = null;
  state.dialogue = null;
  if (!fromFloor) return;
  grainNoteOnFloor = null;
  state.hasNote = true;
  state.acquiredItem = 'note';
  state.acquiredAt = now;
  state.dialogue = ['NOTE OBTAINED', 'Read it again from your pack'];
  announce('Note obtained.');
  playSound([330, 440, 660]);
}
