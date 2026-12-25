// Embermere Vale — living things and rides: named villagers who wander
// their districts and talk, bramble sprites that guard the wilds, the
// ember scooter for the roads and a sailboat for Mirror Lake.

import { mulberry32, clamp, dist } from './util.js';

export const NPC_DEFS = [
  { name: 'Elder Mira', role: 'Festival keeper', x: 1600, y: 1700, home: [1650, 1760], r: 150, coat: '#8c5a8e', hat: '#f2d492',
    lines: ['The festival needs five errands done before dusk, traveller.', 'Follow the gold route on your map — it never lies.', 'The scooter by the fountain is yours. Mind the bramble sprites!'] },
  { name: 'Bram', role: 'Woodcutter', x: 560, y: 1040, home: [540, 1010], r: 130, coat: '#5d7a4a', hat: '#6d4c2f',
    lines: ['Pinewood is quiet, except the sprites.', 'A parcel from the market? You are a friend of the forest now.'] },
  { name: 'Sella', role: 'Harbour master', x: 2920, y: 1460, home: [2920, 1500], r: 150, coat: '#4f7d8c', hat: '#ffd166',
    lines: ['Take the sailboat if the lake calls. Press F at the dock.', 'Light our beacon and every boat in the vale will thank you.'] },
  { name: 'Tomas', role: 'Miller', x: 700, y: 2020, home: [680, 2080], r: 160, coat: '#d18a3a', hat: '#f3e2c2',
    lines: ['Windmill flour, best in the vale.', 'The farm lane south of Pinewood is a lovely ride.'] },
  { name: 'Pip', role: 'Kite seller', x: 1500, y: 1860, home: [1460, 1900], r: 120, coat: '#ef476f', hat: '#118ab2',
    lines: ['Kites! Maps! Festival ribbons!', 'I saw a crystal sing once. North-east, past the beacon.'] },
  { name: 'Wren', role: 'Crystal singer', x: 2790, y: 580, home: [2820, 600], r: 120, coat: '#2a9d8f', hat: '#7fe3e0',
    lines: ['Listen — the grotto hums in harmony.', 'Take one crystal for the festival. It wants to be heard.'] },
  { name: 'Odde', role: 'Baker', x: 1800, y: 1680, home: [1830, 1700], r: 110, coat: '#b5523c', hat: '#ffffff',
    lines: ['Ember buns, still warm!', 'You look like someone who crosses valleys before breakfast.'] },
  { name: 'Fenn', role: 'Ferryman', x: 2620, y: 1480, home: [2620, 1460], r: 110, coat: '#6d4c2f', hat: '#4f7d8c',
    lines: ['Bridge east, beacon north, grotto beyond.', 'River is too deep to wade. Roads and boats, friend.'] },
];

export function buildNpcs() {
  const rnd = mulberry32(4242);
  return NPC_DEFS.map((d) => ({
    ...d, tx: d.x, ty: d.y, wait: rnd() * 3, face: 1, phase: rnd() * 6.28, line: 0,
  }));
}

export function updateNpc(npc, dt, rnd) {
  npc.wait -= dt;
  const d = dist(npc.x, npc.y, npc.tx, npc.ty);
  if (d < 8) {
    if (npc.wait <= 0) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * npc.r;
      npc.tx = npc.home[0] + Math.cos(a) * r;
      npc.ty = npc.home[1] + Math.sin(a) * r * 0.8;
      npc.wait = 1 + rnd() * 3;
    }
    return;
  }
  const sp = 46 * dt;
  npc.face = npc.tx >= npc.x ? 1 : -1;
  npc.x += ((npc.tx - npc.x) / d) * sp;
  npc.y += ((npc.ty - npc.y) / d) * sp;
  npc.phase += dt * 7;
}

export function buildSprites() {
  const spots = [
    [1700, 900], [1780, 560], [900, 1200], [640, 1250], [2300, 700],
    [2650, 760], [2050, 1900], [1100, 2100], [2950, 950], [1500, 1150],
  ];
  return spots.map(([x, y], i) => ({
    x, y, homeX: x, homeY: y, hp: 3, phase: i * 1.7, vx: 0, vy: 0, hurt: 0, alive: true, respawn: 0,
  }));
}

export function updateSprite(s, player, dt, now) {
  if (!s.alive) {
    if (now > s.respawn) { s.alive = true; s.hp = 3; s.x = s.homeX; s.y = s.homeY; }
    return;
  }
  s.phase += dt * 5;
  s.hurt = Math.max(0, s.hurt - dt);
  const d = dist(s.x, s.y, player.x, player.y);
  let tx = s.homeX + Math.cos(s.phase * 0.4) * 90;
  let ty = s.homeY + Math.sin(s.phase * 0.33) * 70;
  let speed = 38;
  if (d < 300 && player.mode === 'foot') { tx = player.x; ty = player.y; speed = 104; }
  const dd = dist(s.x, s.y, tx, ty) || 1;
  s.vx = ((tx - s.x) / dd) * speed;
  s.vy = ((ty - s.y) / dd) * speed;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
}

export function buildVehicles() {
  return [
    { id: 'scooter', name: 'Ember Scooter', kind: 'land', x: 1745, y: 1835, angle: -0.5, speed: 0, color: '#e4572e' },
    { id: 'boat', name: 'Mirror Sailboat', kind: 'water', x: 3060, y: 1540, angle: 2.6, speed: 0, color: '#f3e2c2' },
  ];
}

export function clampToWorld(e, w, h, pad = 46) {
  e.x = clamp(e.x, pad, w - pad);
  e.y = clamp(e.y, pad, h - pad);
}
