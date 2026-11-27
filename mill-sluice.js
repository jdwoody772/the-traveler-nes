'use strict';

const sluiceWater = {left: 119, right: 137, top: 82, bottom: 218};
const sluiceWestY = 154;
const sluiceShortcut = {x: 199, y: 193, lip: 207};
const sluiceChest = {x: 177, y: 106, w: 35, h: 14};
const sluiceRaftLength = 30;
const sluiceRaftStart = sluiceWater.top - sluiceRaftLength;
let sluiceRaftY = 109;
let sluiceEnding = false;
const sluiceBossMaxHp = 70;
const sluiceBoss = {phase: 'dormant', x: 189, y: 140, hp: sluiceBossMaxHp, elapsed: 0};
const sluiceSpiders = [];
const sluicePotions = [];
const scentDescription = ['SCENT', 'Track creatures and discover', 'hidden trails by scent.'];

function resetMillSluice() {
  sluiceRaftY = 109;
  if (sluiceBoss.phase === 'defeated' || (sluiceBoss.phase === 'drowning' && sluiceBoss.drownedAfterVictory)) {
    sluiceBoss.phase = 'defeated';
    return;
  }
  Object.assign(sluiceBoss, {phase: 'dormant', x: 189, y: 140, hp: sluiceBossMaxHp, elapsed: 0,
    target: null, tell: null, wave: null, spiderCount: 0, spiderKills: 0});
  sluiceSpiders.length = 0;
  sluicePotions.length = 0;
}
function onSluiceWater(x) {
  return x >= sluiceWater.left && x < sluiceWater.right;
}
function onSluiceRaft(x, y) {
  return onSluiceWater(x) && y >= sluiceRaftY + 2 && y <= sluiceRaftY + sluiceRaftLength - 2;
}
function blocksMillSluice(x, y) {
  return overlaps(sluiceChest, x, y);
}
function sluiceControlsLocked() {
  return state.room === 'millSluice' && ['intro', 'sinking', 'drowning'].includes(sluiceBoss.phase);
}
function nearbySluicePotion() {
  return sluicePotions.findIndex(drop => near(drop.x, drop.y, 11, 9));
}
function sluicePrompt() {
  if (nearbySluicePotion() >= 0) return 'Potion   A Pick up';
  if (near(195, 119, 21, 13)) {
    if (sluiceBoss.phase === 'dormant') return 'Large Chest   A Open';
    if (sluiceBoss.phase === 'defeated' && !state.scentLearned) return 'Scent   A Learn';
  }
  if (near(sluiceShortcut.x, sluiceShortcut.y, 16, 15)) {
    return state.scentLearned ? 'Shortcut   Enter from the south' : 'Shortcut Door';
  }
  return '';
}
function sluiceAction() {
  const potion = nearbySluicePotion();
  if (potion >= 0) {
    sluicePotions.splice(potion, 1);
    state.potion++;
    notify('Potion obtained');
    playSound([330, 440, 660]);
  } else if (sluicePrompt() === 'Large Chest   A Open') {
    Object.assign(sluiceBoss, {phase: 'intro', elapsed: 0, blastX: player.x, blastY: player.y});
    state.attack = state.arrow = null;
    state.noticeUntil = 0;
    playSound([110, 58, 43]);
  } else if (sluicePrompt() === 'Scent   A Learn') {
    state.scentLearned = true;
    state.acquiredItem = 'scent';
    state.acquiredAt = now;
    state.dialogue = ['SCENT LEARNED', 'Track creatures and hidden trails'];
    announce('Scent learned. ' + scentDescription.slice(1).join(' ') + ' The shortcut is open.');
    playSound([330, 440, 660]);
  } else if (sluicePrompt() === 'Shortcut Door') {
    notify('The shortcut door is shut.');
  } else {
    attack();
  }
}
function showSluiceBossLine(...lines) {
  state.dialogue = ['GIANT WEREWOLF', ...lines];
  announce(state.dialogue.join(' '));
}
function advanceSluiceDialogue() {
  if (sluiceBoss.phase === 'introLine') {
    Object.assign(sluiceBoss, {phase: 'battle', elapsed: 0, nextMove: 0, nextWave: 1400, nextSpider: 1800});
    state.dialogue = null;
    return true;
  }
  if (sluiceBoss.phase !== 'lastWords') return false;
  if (sluiceBoss.line++ === 0) {
    showSluiceBossLine('If you are to return, you must', 'defeat the emperor. Take this.');
  } else {
    sluiceBoss.phase = 'sinking';
    sluiceBoss.elapsed = 0;
    state.dialogue = null;
  }
  return true;
}
function hitSluiceBoss(damage) {
  if (sluiceBoss.phase !== 'battle') return false;
  sluiceBoss.hp = Math.max(0, sluiceBoss.hp - damage);
  playSound([160, 95]);
  if (sluiceBoss.hp === 0) {
    Object.assign(sluiceBoss, {phase: 'lastWords', line: 0, tell: null, wave: null});
    sluiceSpiders.length = 0;
    if (onSluiceWater(player.x)) player.x = player.x < 128 ? 116 : 140;
    state.jump = null;
    showSluiceBossLine('You are stronger than I thought.');
  }
  return true;
}
function strikeSluiceEnemy(dx, dy, range, height) {
  if (sluiceBoss.phase !== 'battle') return false;
  if (height < 24) {
    const x = sluiceBoss.x - player.x, y = sluiceBoss.y - player.y;
    const forward = x * dx + y * dy;
    if (forward >= -5 && forward <= range + 13 && Math.abs(x * dy - y * dx) <= 19) {
      return hitSluiceBoss(state.equipped ? 11 : 10);
    }
  }
  return strikeMillSpider(sluiceSpiders, dx, dy, range, height);
}
function shootSluiceEnemy(arrow) {
  if (sluiceBoss.phase !== 'battle') return false;
  if (arrow.height < 24 && Math.abs(arrow.x - sluiceBoss.x) <= 13 &&
      Math.abs(arrow.y - sluiceBoss.y - arrow.height / 2) <= 14) return hitSluiceBoss(11);
  return shootMillSpider(sluiceSpiders, arrow);
}
function dropSluiceSpiderLoot(spider) {
  if (++sluiceBoss.spiderKills % 2 === 0) sluicePotions.push({x: spider.x, y: spider.y});
}
function advanceSluiceBattle(elapsed) {
  const boss = sluiceBoss;
  if (boss.elapsed >= boss.nextSpider) {
    boss.nextSpider = boss.elapsed + 3600;
    if (sluiceSpiders.filter(spider => spider.hp > 0).length < 3) {
      const left = boss.spiderCount++ % 2 === 0;
      sluiceSpiders.push(...createMillSpiders([left ? [45, 102] : [218, 186]]));
    }
  }
  if (boss.wave) {
    const wave = boss.wave;
    wave.x += wave.dx * elapsed * 0.123;
    wave.y += wave.dy * elapsed * 0.123;
    const x = player.x - wave.x, y = player.y - wave.y;
    if (Math.abs(x * wave.dx + y * wave.dy) <= 6 && Math.abs(x * wave.dy - y * wave.dx) <= 15 &&
        jumpHeight() < 7 && !state.hurtFor) {
      boss.wave = null;
      if (hurtInMill('The werewolf drove you back.', 5)) return;
    }
    if (wave.x < 13 || wave.x > 243 || wave.y < 77 || wave.y > 222) boss.wave = null;
  }
  if (boss.tell) {
    if (boss.elapsed >= boss.tell.until) {
      boss.wave = boss.tell;
      boss.tell = null;
      boss.nextWave = boss.elapsed + 2400 + Math.random() * 450;
      playSound([182, 106, 64]);
    }
  } else if (boss.elapsed >= boss.nextWave) {
    const x = player.x - boss.x, y = player.y - boss.y;
    const distance = Math.hypot(x, y);
    boss.tell = {x: boss.x, y: boss.y, dx: distance ? x / distance : -1,
      dy: distance ? y / distance : 0, until: boss.elapsed + 570};
    playSound([99, 140]);
  } else {
    if (boss.elapsed >= boss.nextMove) {
      boss.nextMove = boss.elapsed + 690 + Math.random() * 490;
      boss.target = {x: 165 + Math.random() * 54, y: 136 + Math.random() * 42};
    }
    const x = boss.target.x - boss.x, y = boss.target.y - boss.y;
    const distance = Math.hypot(x, y);
    if (distance) {
      const step = Math.min(distance, elapsed * 0.039);
      boss.x += x / distance * step;
      boss.y += y / distance * step;
    }
  }
  advanceMillSpiders(elapsed, sluiceSpiders, (x, y) => onSluiceWater(x) || blocksMillSluice(x, y));
}
function advanceMillSluice(elapsed) {
  const boss = sluiceBoss;
  boss.elapsed += elapsed;
  if (boss.phase === 'intro') {
    const travel = Math.min(1, boss.elapsed / 475);
    player.x = boss.blastX + (66 - boss.blastX) * travel;
    player.y = boss.blastY + (144 - boss.blastY) * travel;
    player.facing = 'right';
    if (boss.elapsed >= 1400) {
      boss.phase = 'introLine';
      showSluiceBossLine('You betrayed the clan', 'and you must die for this.');
    }
  } else if (boss.phase === 'sinking') {
    if (boss.elapsed >= 1150) {
      boss.phase = 'defeated';
      notify('The chest opens.');
      playSound([196, 294, 392]);
    }
  } else if (boss.phase === 'drowning') {
    if (boss.elapsed >= 750) {
      state.hp = maxHp();
      enterRoom('millSluice');
      notify('The current swept you away.');
    }
  } else {
    const riding = !state.jump && onSluiceRaft(player.x, player.y);
    const drift = elapsed * 0.041;
    sluiceRaftY += drift;
    const wrapped = sluiceRaftY > sluiceWater.bottom + 7;
    if (wrapped) sluiceRaftY = sluiceRaftStart;
    if (riding && !wrapped) player.y = Math.min(sluiceWater.bottom, player.y + drift);
    if (!state.jump && onSluiceWater(player.x) &&
        ((riding && wrapped) || player.y >= sluiceWater.bottom - 2 || !onSluiceRaft(player.x, player.y))) {
      state.arrow = state.attack = null;
      boss.drownedAfterVictory = boss.phase === 'defeated';
      boss.phase = 'drowning';
      boss.elapsed = 0;
      state.hp = 0;
      playSound([220, 134, 74]);
      return;
    }
    if (boss.phase === 'battle') advanceSluiceBattle(elapsed);
    else state.hurtFor = Math.max(0, state.hurtFor - elapsed);
  }
}

function drawScentIcon(x, y) {
  for (const offset of [0, 5]) {
    for (let i = 0; i < 9; i++) {
      const wave = [0, 0, 1, 1, 0, 0, -1, -1, 0][i];
      rect(x + i + wave, y - i + offset + 7, 2, 1, i % 3 ? colors.blueLight : colors.cream);
    }
  }
}
function drawSluiceRaft() {
  const {left, right, top, bottom} = sluiceWater;
  const y = Math.floor(sluiceRaftY);
  context.save();
  context.beginPath();
  context.rect(left, top, right - left, bottom - top);
  context.clip();
  rect(left, y, right - left, sluiceRaftLength, colors.ink);
  rect(left + 1, y + 1, right - left - 2, sluiceRaftLength - 2, colors.ochre);
  for (const x of [left + 4, left + 8, left + 12]) {
    rect(x, y + 2, 1, sluiceRaftLength - 4, colors.edge);
  }
  for (const strip of [y + 4, y + sluiceRaftLength - 6]) {
    rect(left + 1, strip, right - left - 2, 2, colors.gold);
  }
  context.restore();
}
function drawSluiceChest() {
  const {x, y, w, h} = sluiceChest;
  const open = sluiceBoss.phase === 'sinking' || sluiceBoss.phase === 'defeated';
  const lidY = y - 9 - (open ? 7 : 0);
  rect(x + 3, y + 4, w + 1, h + 1, colors.shadow);
  rect(x, lidY, w, 11, colors.ink);
  rect(x + 2, lidY + 2, w - 4, 7, colors.ochre);
  rect(x + 3, lidY + 2, w - 6, 1, colors.gold);
  rect(x, y, w, h, colors.ink);
  rect(x + 2, y + 3, w - 4, h - 5, colors.plankLight);
  for (const band of [x + 4, x + w - 7]) {
    rect(band, lidY + 2, 2, 7, colors.gold);
    rect(band, y + 3, 2, h - 5, colors.gold);
  }
  if (!open) {
    rect(x + 14, y - 1, 7, 7, colors.gold);
    rect(x + 16, y + 1, 3, 3, colors.ink);
  } else if (!state.scentLearned) {
    rect(x + 4, y - 5, w - 8, 5, Math.floor(now / 130) % 2 ? colors.gold : colors.cream);
    drawScentIcon(x + 12, y - 30 - Math.floor(now / 150) % 2);
  }
}
function drawSluiceHatch() {
  const {x, y} = sluiceShortcut;
  rect(x - 19, y - 10, 38, 24, colors.ink);
  rect(x - 17, y - 8, 34, 20, colors.stone);
  if (state.scentLearned) {
    rect(x - 14, y - 6, 28, 17, colors.ink);
    for (let i = 0; i < 4; i++) {
      rect(x - 8 - i, y - 3 + i * 4, 16 + i * 2, 1, colors.stone);
      rect(x - 8 - i, y - 2 + i * 4, 16 + i * 2, 1, colors.wall);
    }
  } else {
    rect(x - 14, y - 6, 28, 16, colors.plank);
    for (let i = -10; i <= 10; i += 5) rect(x + i, y - 6, 1, 16, colors.edge);
    rect(x - 14, y + 1, 28, 2, colors.stone);
    rect(x - 2, y, 4, 4, colors.gold);
  }
}
function drawSluiceBoss() {
  const boss = sluiceBoss;
  if (boss.phase === 'dormant' || boss.phase === 'defeated' || boss.phase === 'drowning' ||
      (boss.phase === 'intro' && boss.elapsed < 410)) return;
  const emerging = boss.phase === 'intro' ? Math.min(1, (boss.elapsed - 410) / 990) : 1;
  const sinking = boss.phase === 'sinking' ? Math.min(1, boss.elapsed / 1150) : 0;
  const ghost = emerging < 0.78 || boss.phase === 'sinking';
  const x = Math.round(boss.x);
  const feet = Math.round(boss.y);
  const y = feet - 43 + Math.round(33 * (1 - emerging + sinking));
  const dark = ghost ? '#283e59' : colors.ink;
  const fur = ghost ? '#7290b5' : '#635563';
  const light = ghost ? '#b0cae0' : '#9a7c77';
  rect(x - 22, feet - 1, 44, 5, colors.shadow);
  context.save();
  context.beginPath();
  context.rect(x - 33, 29, 66, feet - 26);
  context.clip();
  if (ghost) context.globalAlpha = sinking ? 1 - sinking : 0.3 + emerging * 0.65;
  const lean = boss.tell ? 3 : 0;
  rect(x - 17, y + 18, 34, 15, dark);
  rect(x - 12, y + 17, 24, 21, light);
  rect(x - 13, y + 28, 26, 11, fur);
  rect(x - 16, y + 32, 13, 11, dark);
  rect(x + 3, y + 32, 13, 11, dark);
  rect(x - 14, y + 34, 8, 7, fur);
  rect(x + 6, y + 34, 8, 7, fur);
  rect(x - 21 - lean, y + 20, 9 + lean, 14, dark);
  rect(x + 12, y + 19, 9, 15, dark);
  rect(x - 20 - lean, y + 22, 6 + lean, 9, light);
  rect(x + 14, y + 21, 6, 10, light);
  for (const claw of [-21 - lean, -17 - lean, 15, 19]) rect(x + claw, y + 32, 2, 3, colors.cream);
  rect(x - 11 - lean, y + 7, 21, 16, dark);
  rect(x - 10 - lean, y + 1, 5, 11, dark);
  rect(x + 4 - lean, y + 2, 5, 10, dark);
  rect(x - 9 - lean, y + 8, 17, 10, fur);
  rect(x - 8 - lean, y + 10, 13, 3, light);
  rect(x - 8 - lean, y + 12, 4, 1, ghost ? colors.cream : colors.fire);
  rect(x + 1 - lean, y + 12, 3, 1, ghost ? colors.cream : colors.fire);
  rect(x - 14 - lean, y + 15, 12, 7, dark);
  rect(x - 14 - lean, y + 15, 11, 3, light);
  rect(x - 11 - lean, y + 18, 2, 2, colors.cream);
  rect(x - 5 - lean, y + 18, 2, 2, colors.cream);
  context.restore();
  if (boss.phase === 'battle') {
    rect(x - 24, y - 9, 48, 5, colors.ink);
    rect(x - 22, y - 8, 44, 3, colors.edge);
    rect(x - 22, y - 8, Math.ceil(44 * boss.hp / sluiceBossMaxHp), 3, colors.fire);
  }
}
function drawSluiceSlash() {
  const wave = sluiceBoss.wave;
  if (!wave) return;
  for (let i = -13; i <= 13; i++) {
    const bend = Math.abs(i) * 0.44;
    const x = wave.x + wave.dy * i - wave.dx * bend;
    const y = wave.y - wave.dx * i - wave.dy * bend - 5;
    rect(x, y, 2, 2, colors.blueLight);
    if (Math.abs(i) < 9) rect(x + wave.dx, y + wave.dy, 2, 1, colors.cream);
  }
}
function drawMillSluice() {
  const boss = sluiceBoss;
  rect(0, 0, 256, 240, colors.ink);
  context.save();
  const shaking = boss.phase === 'intro' && boss.elapsed < 455;
  if (shaking) context.translate(Math.floor(boss.elapsed / 30) % 2 ? 2 : -2, 0);
  rect(14, 31, 228, 190, colors.shadow);
  rect(20, 34, 216, 48, colors.slate);
  for (let y = 38; y < 82; y += 8) {
    rect(20, y, 216, 1, colors.ink);
    for (let x = 22 + y % 17; x < 231; x += 22) rect(x, y + 1, 1, 7, colors.ink);
  }
  rect(20, 82, 216, 136, colors.plank);
  for (let y = 88; y < 218; y += 8) {
    rect(20, y, 216, 1, colors.edge);
    rect(20, y + 1, 216, 1, colors.plankLight);
    for (let x = 24 + y % 19; x < 230; x += 29) rect(x, y + 2, 1, 6, colors.edge);
  }
  drawPressLantern(58, 62);
  drawPressLantern(182, 62);
  rect(16, sluiceWestY - 13, 18, 26, colors.ink);
  rect(22, sluiceWestY - 10, 10, 20, colors.edge);
  rect(24, sluiceWestY - 10, 4, 19, colors.shadow);
  rect(31, sluiceWestY - 11, 2, 22, colors.ochre);
  const {left, right, top, bottom} = sluiceWater;
  rect(left - 3, 73, right - left + 6, 148, colors.ink);
  rect(left, top, right - left, bottom - top, colors.blue);
  const flow = Math.floor(now / 70) % 12;
  for (let y = top + flow; y < bottom - 3; y += 12) {
    rect(left + 2, y, 6, 1, colors.blueLight);
    rect(right - 8, y + 4, 6, 1, '#587685');
  }
  drawSluiceRaft();
  for (const x of [left - 3, right]) {
    rect(x, top, 3, bottom - top, colors.slate);
    rect(x, top + 2, 1, bottom - top - 2, colors.stone);
  }
  for (const edge of [top - 3, bottom - 1]) {
    rect(left - 3, edge, right - left + 6, 4, colors.ink);
    rect(left, edge + 1, right - left, 1, colors.stone);
  }
  drawSluiceHatch();
  for (const {x, y} of sluicePotions) drawMillItem('potion', x - 4, y - 7);
  const sprites = [
    [sluiceChest.y + sluiceChest.h, drawSluiceChest],
    [boss.y, drawSluiceBoss],
    ...sluiceSpiders.map(spider => [spider.y, () => drawMillSpider(spider)]),
    [player.y, () => {
      if (boss.phase !== 'drowning') drawTraveler();
      else {
        context.save();
        context.beginPath();
        context.rect(player.x - 15, player.y - 29, 30, 30);
        context.clip();
        context.globalAlpha = 1 - boss.elapsed / 750;
        context.translate(0, Math.floor(boss.elapsed / 28));
        drawTraveler();
        context.restore();
        rect(player.x - 5, player.y, 10, 1, colors.blueLight);
      }
    }]
  ];
  sprites.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
  drawSluiceSlash();
  if (shaking) {
    const spread = 5 + Math.floor(boss.elapsed / 15);
    for (const [dx, dy] of [[-1, 0], [-1, -1], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 1]]) {
      rect(195 + dx * spread, 105 + dy * Math.floor(spread * 0.65), 4, 2,
        boss.elapsed < 180 ? colors.cream : colors.gold);
    }
  }
  context.restore();
}
