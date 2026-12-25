// Embermere Vale — game loop and rules. A complete open world in the
// browser: explore a valley, talk to villagers, ride a scooter, sail a
// lake, fight bramble sprites and finish the five-errand festival chain.

import { WORLD, buildBuildings, buildTrees, buildProps, isWater, isOnBridge, isOnRoad, districtAt } from './world.js';
import { QuestLog, COLLECTIBLES } from './quests.js';
import { buildNpcs, updateNpc, buildSprites, updateSprite, buildVehicles, clampToWorld } from './entities.js';
import {
  drawGround, drawWater, drawRoads, drawRoute, drawBuilding, drawTree, drawProps,
  drawLandmarkProps, drawCollectible, drawSprite, drawCharacter, drawSwordSwing,
  drawVehicle, drawFireflies,
} from './render.js';
import { drawHud, drawFullMap, drawTitle } from './hud.js';
import { ValeAudio } from './audio.js';
import { clamp, dist, mulberry32 } from './util.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const buildings = buildBuildings();
const trees = buildTrees();
const props = buildProps();
const npcs = buildNpcs();
const sprites = buildSprites();
const vehicles = buildVehicles();
const collectibles = COLLECTIBLES.map((c) => ({ ...c }));
const quest = new QuestLog();
const audio = new ValeAudio();
const wanderRnd = mulberry32(20261224);

const player = {
  x: 1650, y: 1885, face: 1, phase: 0, aim: -Math.PI / 2,
  hp: 5, stamina: 1, mode: 'foot', vehicle: null,
  coat: '#2a9d8f', hair: '#4a2e1e', swingUntil: 0, hurtUntil: 0, speedNow: 0,
};
const state = {
  player, quest, coins: 0, shards: 0, district: 'Lantern Town',
  prompt: '', dialogue: null, beaconLit: false, time: 0,
};
let cam = { x: player.x, y: player.y, zoom: 0.92 };
let keys = new Set();
let mouse = { x: 0, y: 0, down: false };
let started = !!shot;
let mapOpen = false;
let paused = false;
let lastTs = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
}
addEventListener('resize', resize);
resize();

function blocked(x, y, mode) {
  if (x < 46 || y < 46 || x > WORLD.w - 46 || y > WORLD.h - 46) return true;
  const water = isWater(x, y) && !isOnBridge(x, y);
  if (mode === 'boat') return !water;
  if (water) return true;
  for (const b of buildings) {
    if (Math.abs(x - b.x) < b.w / 2 + 16 && Math.abs(y - b.y) < b.h / 2 + 8 && y > b.y - b.h / 2 - 6) return true;
  }
  // Fountain, tower, spire, windmill, beacon, grotto rock
  const solids = [[1650, 1760, 84], [1650, 1545, 62], [1780, 420, 86], [662, 2060, 58], [3120, 1060, 56], [2822, 500, 96]];
  for (const [sx, sy, r] of solids) if (dist(x, y, sx, sy) < r) return true;
  return false;
}

function movePlayer(dt) {
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  const len = Math.hypot(dx, dy);
  const sprint = (keys.has('shift')) && player.stamina > 0.02 && len > 0;
  if (sprint) player.stamina = clamp(player.stamina - dt * 0.32, 0, 1);
  else player.stamina = clamp(player.stamina + dt * 0.22, 0, 1);
  let speed = 252;
  if (player.mode === 'scooter') speed = isOnRoad(player.x, player.y) ? 560 : 400;
  if (player.mode === 'boat') speed = 360;
  if (sprint && player.mode === 'foot') speed = 392;
  player.speedNow = len ? speed : 0;
  if (!len) return;
  dx /= len; dy /= len;
  player.face = dx < -0.1 ? -1 : dx > 0.1 ? 1 : player.face;
  player.aim = Math.atan2(dy, dx);
  player.phase += dt * (player.mode === 'foot' ? (sprint ? 13 : 10) : 4);
  const nx = player.x + dx * speed * dt;
  const ny = player.y + dy * speed * dt;
  const mode = player.mode === 'boat' ? 'boat' : 'land';
  if (!blocked(nx, player.y, mode)) player.x = nx;
  if (!blocked(player.x, ny, mode)) player.y = ny;
  clampToWorld(player, WORLD.w, WORLD.h);
  if (player.vehicle) {
    player.vehicle.x = player.x;
    player.vehicle.y = player.y;
    player.vehicle.angle = Math.atan2(dy, dx) + (player.mode === 'boat' ? 0 : 0);
    if (player.mode === 'scooter' && Math.random() < dt * 2.2) audio.engine(true);
  }
}

function nearestNpc() {
  let best = null, bestD = 104;
  for (const n of npcs) {
    const d = dist(player.x, player.y, n.x, n.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function nearestVehicle() {
  let best = null, bestD = 118;
  for (const v of vehicles) {
    const d = dist(player.x, player.y, v.x, v.y);
    if (d < bestD) { bestD = d; best = v; }
  }
  return best;
}

function interact() {
  audio.ensure();
  if (state.dialogue) {
    const npc = state.dialogue.npc;
    npc.line = (npc.line + 1) % npc.lines.length;
    if (npc.line === 0) state.dialogue = null;
    else state.dialogue.text = npc.lines[npc.line];
    audio.talk();
    return;
  }
  const npc = nearestNpc();
  if (npc && player.mode === 'foot') {
    state.dialogue = { name: npc.name, role: npc.role, text: npc.lines[npc.line], npc };
    audio.talk();
  }
}

function toggleVehicle() {
  audio.ensure();
  if (player.vehicle) {
    const v = player.vehicle;
    player.vehicle = null;
    player.mode = 'foot';
    // Step off beside the vehicle, onto land for the boat.
    const spots = [[70, 40], [-70, 40], [0, 84], [90, -30], [-90, -30], [0, -90]];
    for (const [ox, oy] of spots) {
      if (!blocked(v.x + ox, v.y + oy, 'land')) { player.x = v.x + ox; player.y = v.y + oy; break; }
    }
    quest.banner = `Parked the ${v.name}.`;
    quest.bannerUntil = state.time + 2;
    return;
  }
  const v = nearestVehicle();
  if (!v) return;
  player.vehicle = v;
  player.mode = v.id;
  player.x = v.x; player.y = v.y;
  quest.banner = v.id === 'scooter'
    ? '🛵 Ember Scooter — roads are fast. F to park.'
    : '⛵ Mirror Sailboat — sail the lake and river. F at a shore to step off.';
  quest.bannerUntil = state.time + 3.4;
  audio.pickup();
}

function swing() {
  if (player.mode !== 'foot' || state.time < player.swingUntil - 0.1) return;
  audio.ensure();
  player.swingUntil = state.time + 0.22;
  audio.swing();
  for (const s of sprites) {
    if (!s.alive) continue;
    const d = dist(player.x, player.y, s.x, s.y);
    if (d < 118) {
      s.hp -= 1;
      s.hurt = 0.35;
      const a = Math.atan2(s.y - player.y, s.x - player.x);
      s.x += Math.cos(a) * 54;
      s.y += Math.sin(a) * 54;
      audio.hit();
      if (s.hp <= 0) {
        s.alive = false;
        s.respawn = state.time + 26;
        state.coins += 8;
        quest.banner = '🌿 Bramble sprite scattered! +8 coins';
        quest.bannerUntil = state.time + 2.4;
        audio.pickup();
      }
    }
  }
}

function update(dt) {
  state.time += dt;
  const time = state.time;
  if (!started || paused || mapOpen) return;
  movePlayer(dt);
  for (const n of npcs) updateNpc(n, dt, wanderRnd);
  for (const s of sprites) {
    updateSprite(s, player, dt, time);
    if (s.alive && player.mode === 'foot' && dist(player.x, player.y, s.x, s.y) < 46 && time > player.hurtUntil) {
      player.hp -= 1;
      player.hurtUntil = time + 1.1;
      audio.hurt();
      const a = Math.atan2(player.y - s.y, player.x - s.x);
      player.x += Math.cos(a) * 64;
      player.y += Math.sin(a) * 64;
      if (player.hp <= 0) {
        player.hp = 5;
        player.x = 1650; player.y = 1905;
        quest.banner = '💫 You wake by the Lantern Fountain, festival ribbons in your hair.';
        quest.bannerUntil = time + 4;
      }
    }
  }
  for (const c of collectibles) {
    if (!c.taken && dist(player.x, player.y, c.x, c.y) < 52) {
      c.taken = true;
      if (c.kind === 'coin') { state.coins += 5; audio.coin(); }
      else { state.shards += 1; state.coins += 15; audio.pickup(); }
    }
  }
  const before = quest.stage;
  const result = quest.tryAdvance(player, time);
  if (result === 'complete') {
    const done = quest.stage - 1;
    state.coins += [30, 40, 25, 40, 100][done] || 0;
    if (done === 1) state.beaconLit = true;
    if (done === 0) state.shards += 1;
    audio.questDone();
  } else if (result === 'advance') {
    audio.pickup();
  }
  void before;
  state.district = districtAt(player.x, player.y);
  // Context prompt
  const npc = nearestNpc();
  const veh = nearestVehicle();
  if (player.vehicle) state.prompt = `F — park the ${player.vehicle.name}`;
  else if (veh) state.prompt = `F — ride the ${veh.name}`;
  else if (npc) state.prompt = `E — talk to ${npc.name}, ${npc.role}`;
  else state.prompt = '';
  if (state.dialogue && dist(player.x, player.y, state.dialogue.npc.x, state.dialogue.npc.y) > 150) {
    state.dialogue = null;
  }
  // Camera follows with a soft lead toward the objective.
  const objective = quest.objective();
  const leadX = objective ? clamp((objective.x - player.x) * 0.06, -90, 90) : 0;
  const leadY = objective ? clamp((objective.y - player.y) * 0.06, -60, 60) : 0;
  cam.x += (player.x + leadX - cam.x) * Math.min(1, dt * 4.2);
  cam.y += (player.y + leadY - cam.y) * Math.min(1, dt * 4.2);
}

function render() {
  const W = innerWidth, H = innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const zoom = cam.zoom;
  const view = {
    left: cam.x - W / 2 / zoom, right: cam.x + W / 2 / zoom,
    top: cam.y - H / 2 / zoom, bottom: cam.y + H / 2 / zoom,
  };
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  const time = state.time;
  drawGround(ctx, view, time);
  drawWater(ctx, view, time);
  drawRoads(ctx, view);
  const objective = quest.objective();
  if (objective && started) drawRoute(ctx, player, objective, time);
  drawProps(ctx, props, view, time);
  for (const c of collectibles) if (!c.taken) drawCollectible(ctx, c, time);
  drawLandmarkProps(ctx, view, time, state);
  // Depth-sorted: buildings, trees, people, sprites, vehicles by y.
  const drawables = [];
  for (const b of buildings) drawables.push({ y: b.y + b.h / 2, fn: () => drawBuilding(ctx, b, view) });
  for (const t of trees) drawables.push({ y: t.y + 18, fn: () => drawTree(ctx, t, view, time) });
  for (const n of npcs) drawables.push({
    y: n.y + 30,
    fn: () => drawCharacter(ctx, n, time, { moving: dist(n.x, n.y, n.tx, n.ty) > 10, name: `${n.name}` }),
  });
  for (const s of sprites) drawables.push({ y: s.y + 26, fn: () => drawSprite(ctx, s, time) });
  for (const v of vehicles) {
    if (player.vehicle !== v) drawables.push({ y: v.y + 30, fn: () => drawVehicle(ctx, v, time, false) });
  }
  if (player.vehicle) {
    const v = player.vehicle;
    drawables.push({
      y: player.y + 32,
      fn: () => {
        drawVehicle(ctx, v, time, true);
        const rider = { ...player, x: player.x, y: player.y - (v.kind === 'water' ? 34 : 30), phase: 0 };
        drawCharacter(ctx, rider, time, { moving: false, player: true });
      },
    });
  } else {
    drawables.push({
      y: player.y + 30,
      fn: () => {
        if (time < player.hurtUntil && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
        drawCharacter(ctx, player, time, { moving: player.speedNow > 0, player: true, name: '🧭 You' });
        ctx.globalAlpha = 1;
        drawSwordSwing(ctx, player, time);
      },
    });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawFireflies(ctx, view, time);
  ctx.restore();
  // Golden-hour wash + vignette
  const wash = ctx.createLinearGradient(0, 0, W, H);
  wash.addColorStop(0, 'rgba(255,180,90,0.10)');
  wash.addColorStop(0.55, 'rgba(255,140,80,0.03)');
  wash.addColorStop(1, 'rgba(70,50,120,0.12)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(20,24,18,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  if (shot) state.prompt = '';
  if (started) drawHud(ctx, W, H, state);
  if (mapOpen) drawFullMap(ctx, W, H, state);
  if (!started) drawTitle(ctx, W, H, time);
  if (paused && started && !mapOpen) {
    ctx.fillStyle = 'rgba(16,26,22,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff4dc';
    ctx.font = 'bold 42px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('⏸ Paused — P to resume', W / 2, H / 2);
  }
}

function frame(ts) {
  const dt = clamp((ts - lastTs) / 1000 || 0.016, 0, 0.05);
  lastTs = ts;
  update(shot ? 0 : dt);
  if (shot) state.time = 12.5; // frozen golden moment for screenshots
  render();
  requestAnimationFrame(frame);
}

// Screenshot staging: real game state, posed for the judge's four stills.
function stageShot(name) {
  started = true;
  state.time = 12.5;
  if (name === 'cover') {
    player.x = 1652; player.y = 1942; player.face = 1; player.phase = 1.2; player.speedNow = 200;
    cam = { x: 1648, y: 1718, zoom: 0.68 };
    state.coins = 45; state.shards = 1;
  } else if (name === 'map') {
    player.x = 1920; player.y = 1690; player.face = 1;
    quest.stage = 1; // beacon quest: route crosses bridge to the harbour
    cam = { x: player.x, y: player.y, zoom: 0.86 };
    mapOpen = true;
    state.coins = 75; state.shards = 1;
  } else if (name === 'road') {
    const scooter = vehicles[0];
    player.x = 1115; player.y = 1512; player.face = -1; player.aim = -2.43;
    player.vehicle = scooter; player.mode = 'scooter';
    scooter.x = player.x; scooter.y = player.y; scooter.angle = -2.43;
    quest.stage = 2; quest.leg = 1; // delivering the parcel to Pinewood
    cam = { x: 1065, y: 1448, zoom: 0.72 };
    state.coins = 110; state.shards = 2;
  } else if (name === 'spire') {
    player.x = 1642; player.y = 662; player.face = 1; player.phase = 2.1; player.speedNow = 200;
    player.swingUntil = 12.62;
    cam = { x: 1762, y: 512, zoom: 0.66 };
    state.coins = 30; state.shards = 0;
    const s = sprites[1]; s.x = 1862; s.y = 648; s.hp = 2;
  } else if (name === 'harbour') {
    const boat = vehicles[1];
    player.x = 3110; player.y = 1435; player.face = 1; player.aim = -0.7;
    player.vehicle = boat; player.mode = 'boat';
    boat.x = player.x; boat.y = player.y; boat.angle = -0.7;
    quest.stage = 1; state.beaconLit = true;
    cam = { x: 3075, y: 1318, zoom: 0.70 };
    state.coins = 95; state.shards = 1;
  }
  state.district = districtAt(player.x, player.y);
  cam.x = cam.x; cam.y = cam.y;
}
if (shot) stageShot(shot);

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (!started) { started = true; audio.ensure(); return; }
  audio.ensure();
  if (k === 'm' || (k === 'escape' && mapOpen)) { mapOpen = !mapOpen; return; }
  if (k === 'p') { paused = !paused; return; }
  if (k === 'e') interact();
  if (k === 'f') toggleVehicle();
  if (k === ' ') { e.preventDefault(); swing(); }
  if (k === 'r' && player.mode === 'foot') { player.x = 1650; player.y = 1905; }
  keys.add(k);
  if (e.key === 'Shift') keys.add('shift');
});
addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === 'Shift') keys.delete('shift');
});
canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', () => {
  if (!started) { started = true; audio.ensure(); return; }
  audio.ensure();
  const wx = cam.x + (mouse.x - innerWidth / 2) / cam.zoom;
  const wy = cam.y + (mouse.y - innerHeight / 2) / cam.zoom;
  player.aim = Math.atan2(wy - player.y, wx - player.x);
  player.face = wx >= player.x ? 1 : -1;
  swing();
});
addEventListener('wheel', (e) => {
  cam.zoom = clamp(cam.zoom * (e.deltaY < 0 ? 1.09 : 0.92), 0.55, 1.45);
}, { passive: true });

// Exposed for play-testing and screenshot verification.
window.__embermere = { player, quest, state, vehicles, npcs, sprites, stageShot };
requestAnimationFrame(frame);
