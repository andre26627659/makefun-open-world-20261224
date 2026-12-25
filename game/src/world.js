// Embermere Vale — the valley itself: districts, roads, river, lake,
// landmarks, buildings and every prop the renderer paints. One dense,
// readable world: a lantern town, pinewood, windmill farm, ember ruins,
// crystal grotto and a mirror lake with a harbour, joined by a road loop.

import { mulberry32, distToPolyline, dist } from './util.js';

export const WORLD = { w: 3600, h: 2600 };

export const LANDMARKS = [
  { id: 'town',    name: 'Lantern Town',   x: 1650, y: 1760, icon: '🏮', color: '#ffb84d' },
  { id: 'tower',   name: 'Clock Tower',    x: 1650, y: 1545, icon: '🕰', color: '#f2d492' },
  { id: 'spire',   name: 'Ember Spire',    x: 1780, y: 400,  icon: '🔥', color: '#ff7a45' },
  { id: 'cabin',   name: 'Pinewood Cabin', x: 520,  y: 980,  icon: '🌲', color: '#7fc97f' },
  { id: 'farm',    name: 'Windmill Farm',  x: 660,  y: 2080, icon: '🌾', color: '#e8c95a' },
  { id: 'grotto',  name: 'Crystal Grotto', x: 2820, y: 500,  icon: '💎', color: '#7fe3e0' },
  { id: 'harbour', name: 'Mirror Harbour', x: 2920, y: 1500, icon: '⚓', color: '#6fb7ff' },
  { id: 'beacon',  name: 'Harbour Beacon', x: 3120, y: 1020, icon: '🗼', color: '#ffd166' },
  { id: 'bridge',  name: 'Old Stone Bridge', x: 2805, y: 1440, icon: '🌉', color: '#cfd8dc' },
  { id: 'market',  name: 'Market Square',  x: 1460, y: 1900, icon: '🧺', color: '#ff9ecb' },
];

export const DISTRICTS = [
  { name: 'Ember Ruins',   x: 1780, y: 430,  r: 430 },
  { name: 'Pinewood',      x: 560,  y: 1000, r: 520 },
  { name: 'Crystal Grotto', x: 2820, y: 520, r: 400 },
  { name: 'Mirror Lake',   x: 3300, y: 1580, r: 560 },
  { name: 'Lantern Town',  x: 1650, y: 1760, r: 480 },
  { name: 'Windmill Farm', x: 680,  y: 2080, r: 460 },
  { name: 'Sunmeadow',     x: 1750, y: 1150, r: 900 },
];

export const RIVER = [
  [2420, -40], [2380, 320], [2520, 640], [2700, 920], [2860, 1180],
  [2780, 1560], [2620, 1920], [2680, 2280], [2620, 2660],
];
export const LAKE = { x: 3300, y: 1580, rx: 380, ry: 540 };
export const BRIDGE = { x: 2805, y: 1440, w: 320, h: 92, angle: -0.06 };
export const BRIDGES = [BRIDGE, { x: 2440, y: 450, w: 300, h: 88, angle: 0.17 }];

export const ROADS = [
  // Town to Ember Spire (the north road)
  [[1650, 1760], [1620, 1400], [1680, 1050], [1720, 720], [1780, 430]],
  // Town to Pinewood Cabin
  [[1650, 1760], [1250, 1620], [900, 1320], [640, 1080], [530, 990]],
  // Town to Windmill Farm
  [[1650, 1820], [1250, 1960], [920, 2040], [680, 2080]],
  // Town over the bridge to the harbour
  [[1720, 1760], [2050, 1620], [2350, 1460], [2805, 1440], [2920, 1500]],
  // Harbour up to the beacon and grotto
  [[2920, 1500], [2928, 1330], [2995, 1180], [3120, 1040], [3000, 760], [2840, 520]],
  // Spire east to the grotto (cliff path)
  [[1780, 420], [2150, 400], [2500, 460], [2800, 510]],
  // Cabin south to the farm (forest lane)
  [[540, 1020], [520, 1450], [580, 1850], [660, 2060]],
  // Town ring road
  [[1380, 1560], [1650, 1500], [1930, 1580], [1960, 1880], [1650, 1980], [1360, 1900], [1380, 1560]],
];

const ROOFS = ['#b5523c', '#c96f3f', '#8c5a8e', '#4f7d8c', '#a63d50', '#d18a3a', '#5d7a4a'];
const WALLS = ['#f3e2c2', '#eed9b8', '#e8d3ae', '#f6ead2', '#e2cfae'];

function nearRoadOrWater(x, y, pad) {
  if (distToPolyline(x, y, RIVER) < 95 + pad) return true;
  const lakeD = ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((y - LAKE.y) / (LAKE.ry + pad)) ** 2;
  if (lakeD < 1) return true;
  for (const road of ROADS) if (distToPolyline(x, y, road) < 52 + pad) return true;
  return false;
}

export function buildBuildings() {
  const rnd = mulberry32(4102);
  const buildings = [];
  const add = (x, y, w, h, label, roof) => buildings.push({
    x, y, w, h, label: label || '',
    roof: roof || ROOFS[Math.floor(rnd() * ROOFS.length)],
    wall: WALLS[Math.floor(rnd() * WALLS.length)],
    chimney: rnd() > 0.45, awning: rnd() > 0.6,
  });
  // Lantern Town: two streets of houses around the fountain plaza.
  add(1480, 1620, 150, 110, 'Ember Inn', '#b5523c');
  add(1830, 1620, 140, 105, 'Bakery', '#d18a3a');
  add(1470, 1905, 135, 100, 'Parcel Post', '#4f7d8c');
  add(1845, 1910, 145, 105, 'Lantern Shop', '#8c5a8e');
  add(1335, 1755, 120, 95, '', '#a63d50');
  add(1975, 1760, 120, 95, '', '#5d7a4a');
  add(1560, 2050, 130, 95, '', '#c96f3f');
  add(1760, 2050, 130, 95, '', '#b5523c');
  for (let i = 0; i < 10; i++) {
    const x = 1280 + rnd() * 760, y = 1480 + rnd() * 620;
    if (dist(x, y, 1650, 1760) < 210 || nearRoadOrWater(x, y, 30)) continue;
    add(x, y, 95 + rnd() * 45, 78 + rnd() * 34);
  }
  // Pinewood cabin, farm barn + cottage, harbour sheds, grotto hut.
  add(520, 980, 150, 110, 'Woodcutter Cabin', '#6d4c2f');
  add(660, 2080, 170, 120, 'Windmill Barn', '#a63d50');
  add(880, 2190, 120, 92, '', '#d18a3a');
  add(2905, 1390, 140, 100, 'Harbour Office', '#4f7d8c');
  add(2880, 1640, 125, 92, 'Fish Market', '#5d7a4a');
  add(2820, 640, 115, 88, 'Grotto Hut', '#8c5a8e');
  return buildings;
}

export function buildTrees() {
  const rnd = mulberry32(90210);
  const trees = [];
  const scatter = (cx, cy, r, n, kind) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.82;
      if (x < 60 || y < 60 || x > WORLD.w - 60 || y > WORLD.h - 60) continue;
      if (nearRoadOrWater(x, y, 6)) continue;
      if (dist(x, y, 1650, 1760) < 330) continue; // keep the town clear
      trees.push({ x, y, s: 0.75 + rnd() * 0.7, kind, tone: rnd() });
    }
  };
  scatter(560, 1000, 620, 210, 'pine');       // Pinewood
  scatter(1750, 1150, 1050, 130, 'oak');     // Sunmeadow
  scatter(680, 2080, 520, 55, 'oak');        // farm orchard
  scatter(2820, 520, 460, 60, 'pine');       // grotto pines
  scatter(1780, 430, 520, 45, 'ember');      // ember trees at the ruins
  scatter(3120, 900, 420, 40, 'oak');        // lakeshore
  return trees;
}

export function buildProps() {
  const rnd = mulberry32(777);
  const flowers = [], rocks = [], crystals = [], lamps = [], stalls = [], reeds = [];
  for (let i = 0; i < 420; i++) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    if (nearRoadOrWater(x, y, -18)) continue;
    flowers.push({ x, y, c: ['#ff9ecb', '#ffd166', '#ffffff', '#c39bff'][i % 4], s: 2 + rnd() * 2.5 });
  }
  for (let i = 0; i < 90; i++) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    if (nearRoadOrWater(x, y, 0)) continue;
    rocks.push({ x, y, s: 10 + rnd() * 26, tone: rnd() });
  }
  for (let i = 0; i < 26; i++) { // crystal grotto cluster
    const a = rnd() * Math.PI * 2, d = 40 + rnd() * 300;
    crystals.push({ x: 2820 + Math.cos(a) * d, y: 500 + Math.sin(a) * d * 0.8, s: 14 + rnd() * 30, tone: rnd() });
  }
  for (let i = 0; i < 14; i++) crystals.push({ x: 1600 + rnd() * 380, y: 260 + rnd() * 320, s: 10 + rnd() * 20, tone: rnd(), ember: true });
  for (const road of ROADS) { // lanterns along every road
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const steps = Math.floor(dist(ax, ay, bx, by) / 230);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        lamps.push({ x: ax + (bx - ax) * t + 44, y: ay + (by - ay) * t - 30 });
      }
    }
  }
  const stallColors = ['#e4572e', '#2a9d8f', '#e9c46a', '#9b5de5', '#ef476f', '#118ab2'];
  for (let i = 0; i < 6; i++) {
    stalls.push({ x: 1395 + (i % 3) * 130, y: 1835 + Math.floor(i / 3) * 118, c: stallColors[i], label: ['Fruit', 'Lanterns', 'Bread', 'Maps', 'Flowers', 'Kites'][i] });
  }
  for (let i = 0; i < 70; i++) { // reeds on the lake shore
    const a = rnd() * Math.PI * 2;
    reeds.push({ x: LAKE.x + Math.cos(a) * LAKE.rx * (0.94 + rnd() * 0.08), y: LAKE.y + Math.sin(a) * LAKE.ry * (0.94 + rnd() * 0.08), s: 14 + rnd() * 16 });
  }
  return { flowers, rocks, crystals, lamps, stalls, reeds };
}

export function isWater(x, y) {
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (lakeD < 1) return true;
  return distToPolyline(x, y, RIVER) < 78;
}

export function isOnBridge(x, y) {
  for (const b of BRIDGES) {
    const dx = x - b.x, dy = y - b.y;
    const cos = Math.cos(-b.angle), sin = Math.sin(-b.angle);
    const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
    if (Math.abs(lx) < b.w / 2 && Math.abs(ly) < b.h / 2) return true;
  }
  return false;
}

export function isOnRoad(x, y) {
  for (const road of ROADS) if (distToPolyline(x, y, road) < 40) return true;
  return false;
}

export function districtAt(x, y) {
  // Inside several districts, the smallest (most specific) one wins;
  // outside all of them, the nearest edge wins.
  let inside = null;
  for (const d of DISTRICTS) {
    if (dist(x, y, d.x, d.y) < d.r && (!inside || d.r < inside.r)) inside = d;
  }
  if (inside) return inside.name;
  let best = DISTRICTS[DISTRICTS.length - 1], bestD = Infinity;
  for (const d of DISTRICTS) {
    const dd = dist(x, y, d.x, d.y) - d.r;
    if (dd < bestD) { bestD = dd; best = d; }
  }
  return best.name;
}
