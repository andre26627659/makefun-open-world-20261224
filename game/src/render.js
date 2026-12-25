// Embermere Vale — painter for the valley. Layered top-down with roofs,
// canopies, shadows and golden-hour light so a single still reads as a
// place: town, roads, river, lake, ruins and the route through them.

import { WORLD, ROADS, RIVER, LAKE, BRIDGE, BRIDGES, LANDMARKS } from './world.js';
import { clamp, shadowEllipse } from './util.js';

function inView(x, y, v, pad = 180) {
  return x > v.left - pad && x < v.right + pad && y > v.top - pad && y < v.bottom + pad;
}

export function drawGround(ctx, v, time) {
  const g = ctx.createLinearGradient(0, v.top, 0, v.bottom);
  g.addColorStop(0, '#7fae56');
  g.addColorStop(0.45, '#8fbc5e');
  g.addColorStop(1, '#a8c46a');
  ctx.fillStyle = g;
  ctx.fillRect(v.left - 60, v.top - 60, v.right - v.left + 120, v.bottom - v.top + 120);
  // Mown meadow patches and district tints.
  const patches = [
    [560, 1000, 640, 'rgba(46,94,52,0.35)'], [1780, 430, 560, 'rgba(122,84,58,0.30)'],
    [2820, 520, 480, 'rgba(70,110,120,0.28)'], [680, 2080, 560, 'rgba(214,178,84,0.30)'],
    [1650, 1760, 520, 'rgba(196,164,110,0.34)'], [1750, 1150, 760, 'rgba(255,236,160,0.13)'],
  ];
  for (const [x, y, r, c] of patches) {
    if (!inView(x, y, v, r)) continue;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  drawFields(ctx, v);
  drawCliffs(ctx, v);
}

function drawFields(ctx, v) {
  const fields = [
    [420, 1900, 420, 300, '#d9b84f'], [900, 2220, 380, 260, '#b7c95e'],
    [420, 2280, 340, 220, '#8fbc5e'], [2050, 2050, 460, 300, '#e3c96a'],
    [1150, 700, 420, 300, '#c9cf6d'],
  ];
  for (const [x, y, w, h, c] of fields) {
    if (!inView(x + w / 2, y + h / 2, v, 420)) continue;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.clip();
    ctx.strokeStyle = 'rgba(120,90,30,0.25)'; ctx.lineWidth = 7;
    for (let i = -h; i < w; i += 34) {
      ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + h * 0.5, y); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,70,35,0.5)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.stroke();
  }
}

function drawCliffs(ctx, v) {
  // Northern cliff band behind the Ember Spire and grotto.
  ctx.save();
  for (let x = 60; x < WORLD.w - 60; x += 118) {
    const y = 92 + Math.sin(x * 0.004) * 34;
    if (!inView(x, y, v, 220)) continue;
    ctx.fillStyle = '#8d7d6b';
    ctx.beginPath();
    ctx.moveTo(x - 78, y + 88); ctx.lineTo(x - 30, y - 66); ctx.lineTo(x + 28, y - 92);
    ctx.lineTo(x + 82, y + 88); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8947c';
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 66); ctx.lineTo(x + 28, y - 92); ctx.lineTo(x + 44, y + 30);
    ctx.lineTo(x - 6, y + 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 78); ctx.lineTo(x + 28, y - 92); ctx.lineTo(x + 40, y - 58);
    ctx.lineTo(x + 6, y - 50); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawWater(ctx, v, time) {
  // River
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = (width, style) => {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(RIVER[0][0], RIVER[0][1]);
    for (let i = 1; i < RIVER.length - 1; i++) {
      const mx = (RIVER[i][0] + RIVER[i + 1][0]) / 2, my = (RIVER[i][1] + RIVER[i + 1][1]) / 2;
      ctx.quadraticCurveTo(RIVER[i][0], RIVER[i][1], mx, my);
    }
    ctx.stroke();
  };
  trace(178, '#c9b183');       // sandy bank
  trace(156, '#3f8fae');       // deep water
  trace(118, '#57b6c9');       // shallows
  ctx.setLineDash([26, 42]);
  ctx.lineDashOffset = -time * 46;
  trace(7, 'rgba(255,255,255,0.55)');
  ctx.setLineDash([]);
  // Mirror Lake
  const lg = ctx.createRadialGradient(LAKE.x - 140, LAKE.y - 200, 60, LAKE.x, LAKE.y, LAKE.ry);
  lg.addColorStop(0, '#7fd0d8'); lg.addColorStop(0.55, '#4aa8c4'); lg.addColorStop(1, '#2f7fa8');
  ctx.fillStyle = '#c9b183';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const y = LAKE.y - 420 + i * 105 + Math.sin(time * 1.4 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(LAKE.x - 300 + (i % 3) * 90, y);
    ctx.quadraticCurveTo(LAKE.x, y - 16, LAKE.x + 300 - (i % 2) * 80, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRoads(ctx, v) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = (road, width, style, dash) => {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    ctx.moveTo(road[0][0], road[0][1]);
    for (let i = 1; i < road.length - 1; i++) {
      const mx = (road[i][0] + road[i + 1][0]) / 2, my = (road[i][1] + road[i + 1][1]) / 2;
      ctx.quadraticCurveTo(road[i][0], road[i][1], mx, my);
    }
    ctx.lineTo(road[road.length - 1][0], road[road.length - 1][1]);
    ctx.stroke();
  };
  for (const road of ROADS) trace(road, 86, '#b99a68');
  for (const road of ROADS) trace(road, 72, '#d9bd8a');
  for (const road of ROADS) trace(road, 5, 'rgba(255,246,220,0.75)', [22, 30]);
  ctx.setLineDash([]);
  // Town plaza
  ctx.fillStyle = '#e2cda2';
  ctx.beginPath(); ctx.arc(1650, 1760, 196, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b99a68'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(1650, 1760, 196, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,115,70,0.45)'; ctx.lineWidth = 3;
  for (const r of [150, 104, 60]) { ctx.beginPath(); ctx.arc(1650, 1760, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

export function drawRoute(ctx, from, to, time) {
  // The gold quest route: dashed line, marching chevrons, pulsing beacon.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,190,60,0.92)';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.setLineDash([4, 26]);
  ctx.lineDashOffset = -time * 90;
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 26 + Math.sin(time * 4) * 7;
  ctx.strokeStyle = 'rgba(255,190,60,0.95)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(to.x, to.y, pulse, 0, Math.PI * 2); ctx.stroke();
  const beam = ctx.createLinearGradient(to.x, to.y - 340, to.x, to.y);
  beam.addColorStop(0, 'rgba(255,200,80,0)');
  beam.addColorStop(1, 'rgba(255,200,80,0.42)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(to.x - 17, to.y); ctx.lineTo(to.x, to.y - 340); ctx.lineTo(to.x + 17, to.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffbe3c';
  ctx.beginPath(); ctx.arc(to.x, to.y - 52 - Math.sin(time * 3) * 6, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a00';
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('!', to.x, to.y - 46 - Math.sin(time * 3) * 6);
  ctx.restore();
}

export function drawBuilding(ctx, b, v) {
  if (!inView(b.x, b.y, v, 260)) return;
  const x = b.x - b.w / 2, y = b.y - b.h / 2;
  shadowEllipse(ctx, b.x + 16, b.y + b.h / 2 + 12, b.w * 0.58, 20, 0.26);
  ctx.fillStyle = b.wall;
  ctx.beginPath(); ctx.roundRect(x, y + 18, b.w, b.h - 18, 8); ctx.fill();
  // Roof with ridge and shingle lines
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 34); ctx.lineTo(b.x, y - 34); ctx.lineTo(x + b.w + 14, y + 34);
  ctx.lineTo(x + b.w - 8, y + 52); ctx.lineTo(x + 8, y + 52); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x, y - 34); ctx.lineTo(b.x, y + 50); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 4;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 14 + i * 10, y + 34 - i * 4);
    ctx.lineTo(b.x, y - 34 + i * 16);
    ctx.lineTo(x + b.w + 14 - i * 10, y + 34 - i * 4);
    ctx.stroke();
  }
  if (b.chimney) {
    ctx.fillStyle = '#9a7b63';
    ctx.fillRect(x + b.w * 0.68, y - 26, 20, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(x + b.w * 0.68 + 12, y - 38, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + b.w * 0.68 + 20, y - 54, 12, 0, Math.PI * 2); ctx.fill();
  }
  // Door, glowing windows, awning
  ctx.fillStyle = '#6d4c2f';
  ctx.beginPath(); ctx.roundRect(b.x - 15, y + b.h - 52, 30, 52, 12); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  for (const wx of [x + 20, x + b.w - 44]) {
    ctx.beginPath(); ctx.roundRect(wx, y + 62, 24, 28, 5); ctx.fill();
    ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 3; ctx.stroke();
  }
  if (b.awning) {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 56); ctx.lineTo(x + b.w - 8, y + 56);
    ctx.lineTo(x + b.w - 20, y + 78); ctx.lineTo(x + 20, y + 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 22 + i * ((b.w - 44) / 5), y + 57, (b.w - 44) / 10, 20);
  }
  if (b.label) {
    ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(40,28,16,0.85)';
    const w = ctx.measureText(b.label).width + 22;
    ctx.beginPath(); ctx.roundRect(b.x - w / 2, y - 66, w, 28, 14); ctx.fill();
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(b.label, b.x, y - 46);
  }
}

export function drawTree(ctx, t, v, time) {
  if (!inView(t.x, t.y, v, 140)) return;
  const sway = Math.sin(time * 1.3 + t.x * 0.01 + t.y * 0.013) * 2.2;
  shadowEllipse(ctx, t.x + 12, t.y + 16, 30 * t.s, 11 * t.s, 0.24);
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(t.x - 5 * t.s, t.y - 8, 10 * t.s, 26 * t.s);
  const palettes = {
    pine: ['#2e6b3e', '#35794a', '#41935a'],
    oak: ['#4d8a3d', '#5da34a', '#74bb5c'],
    ember: ['#a6532e', '#c96f3f', '#e08a3a'],
  };
  const cols = palettes[t.kind] || palettes.oak;
  if (t.kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const w = (56 - i * 13) * t.s, y = t.y - 6 - i * 30 * t.s;
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2 + sway * i * 0.4, y);
      ctx.lineTo(t.x + sway * (i + 1) * 0.4, y - 52 * t.s);
      ctx.lineTo(t.x + w / 2 + sway * i * 0.4, y);
      ctx.closePath(); ctx.fill();
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + t.tone * 3;
      const cx = t.x + Math.cos(a) * 22 * t.s + sway, cy = t.y - 34 * t.s + Math.sin(a) * 15 * t.s;
      ctx.fillStyle = cols[i % 3];
      ctx.beginPath(); ctx.arc(cx, cy, 27 * t.s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = cols[2];
    ctx.beginPath(); ctx.arc(t.x + sway, t.y - 48 * t.s, 24 * t.s, 0, Math.PI * 2); ctx.fill();
    if (t.kind === 'ember') {
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(t.x + Math.cos(i * 2.4 + t.tone * 5) * 30 * t.s, t.y - 40 * t.s + Math.sin(i * 2.4) * 18 * t.s, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function drawProps(ctx, props, v, time) {
  for (const f of props.flowers) {
    if (!inView(f.x, f.y, v, 40)) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2); ctx.fill();
  }
  for (const r of props.rocks) {
    if (!inView(r.x, r.y, v, 80)) continue;
    shadowEllipse(ctx, r.x + 6, r.y + r.s * 0.4, r.s * 0.8, r.s * 0.3, 0.2);
    ctx.fillStyle = r.tone > 0.5 ? '#9b948a' : '#857d72';
    ctx.beginPath();
    ctx.moveTo(r.x - r.s, r.y + r.s * 0.4);
    ctx.lineTo(r.x - r.s * 0.4, r.y - r.s * 0.7);
    ctx.lineTo(r.x + r.s * 0.5, r.y - r.s * 0.9);
    ctx.lineTo(r.x + r.s, r.y + r.s * 0.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(r.x - r.s * 0.4, r.y - r.s * 0.7);
    ctx.lineTo(r.x + r.s * 0.5, r.y - r.s * 0.9);
    ctx.lineTo(r.x + r.s * 0.2, r.y - r.s * 0.1);
    ctx.closePath(); ctx.fill();
  }
  for (const c of props.crystals) {
    if (!inView(c.x, c.y, v, 90)) continue;
    const glow = 0.55 + Math.sin(time * 2.4 + c.x * 0.02) * 0.2;
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = c.ember ? 'rgba(255,140,60,0.35)' : 'rgba(110,230,225,0.35)';
    ctx.beginPath(); ctx.arc(c.x, c.y - c.s * 0.4, c.s * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = c.ember ? '#ff8c42' : '#63d8d4';
    ctx.beginPath();
    ctx.moveTo(c.x - c.s * 0.42, c.y + c.s * 0.4);
    ctx.lineTo(c.x, c.y - c.s);
    ctx.lineTo(c.x + c.s * 0.42, c.y + c.s * 0.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - c.s); ctx.lineTo(c.x + c.s * 0.2, c.y + c.s * 0.4); ctx.lineTo(c.x - c.s * 0.08, c.y + c.s * 0.4);
    ctx.closePath(); ctx.fill();
  }
  for (const l of props.lamps) {
    if (!inView(l.x, l.y, v, 90)) continue;
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(l.x, l.y + 26); ctx.lineTo(l.x, l.y - 30); ctx.stroke();
    const g = ctx.createRadialGradient(l.x, l.y - 38, 2, l.x, l.y - 38, 44);
    g.addColorStop(0, 'rgba(255,205,110,0.85)'); g.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(l.x, l.y - 38, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffca6a';
    ctx.beginPath(); ctx.roundRect(l.x - 9, l.y - 50, 18, 24, 6); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3; ctx.stroke();
  }
  for (const s of props.stalls) {
    if (!inView(s.x, s.y, v, 160)) continue;
    shadowEllipse(ctx, s.x + 8, s.y + 42, 58, 14, 0.24);
    ctx.fillStyle = '#8a6a45';
    ctx.fillRect(s.x - 52, s.y, 104, 40);
    ctx.fillStyle = '#f3e2c2';
    ctx.fillRect(s.x - 52, s.y, 104, 12);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.moveTo(s.x - 62 + i * 21, s.y - 6);
      ctx.lineTo(s.x - 52 + i * 21, s.y - 46);
      ctx.lineTo(s.x - 42 + i * 21, s.y - 6);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(s.x - 36 + i * 18, s.y + 24, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(40,28,16,0.85)';
    ctx.beginPath(); ctx.roundRect(s.x - 42, s.y - 78, 84, 24, 12); ctx.fill();
    ctx.fillStyle = '#ffe9bd'; ctx.fillText(s.label, s.x, s.y - 61);
  }
  ctx.strokeStyle = '#4d8a5a'; ctx.lineWidth = 3;
  for (const r of props.reeds) {
    if (!inView(r.x, r.y, v, 60)) continue;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y);
    ctx.quadraticCurveTo(r.x + 4, r.y - r.s * 0.6, r.x + Math.sin(time * 2 + r.x) * 5, r.y - r.s);
    ctx.stroke();
  }
}

export function drawLandmarkProps(ctx, v, time, state) {
  // Fountain in Lantern Town plaza
  if (inView(1650, 1760, v, 320)) {
    shadowEllipse(ctx, 1662, 1796, 86, 22, 0.25);
    ctx.fillStyle = '#b8c4c9';
    ctx.beginPath(); ctx.arc(1650, 1760, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#57b6c9';
    ctx.beginPath(); ctx.arc(1650, 1760, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    for (const r of [46, 30]) { ctx.beginPath(); ctx.arc(1650, 1760, r + Math.sin(time * 3) * 3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#9fb2b9';
    ctx.fillRect(1638, 1686, 24, 66);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(1650, 1676, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(220,246,252,0.85)';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.4;
      for (let j = 1; j <= 4; j++) {
        const t = j / 4;
        const px2 = 1650 + Math.cos(a) * 54 * t;
        const py2 = 1686 + 66 * t * t - 18 * t;
        ctx.beginPath(); ctx.arc(px2, py2, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    label(ctx, 1650, 1642, '⛲ Lantern Fountain');
  }
  // Clock Tower
  if (inView(1650, 1545, v, 340)) {
    shadowEllipse(ctx, 1674, 1648, 74, 18, 0.28);
    ctx.fillStyle = '#e8d3ae';
    ctx.beginPath(); ctx.roundRect(1604, 1420, 92, 224, 10); ctx.fill();
    ctx.fillStyle = '#8c5a8e';
    ctx.beginPath();
    ctx.moveTo(1588, 1432); ctx.lineTo(1650, 1320); ctx.lineTo(1712, 1432); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(1650, 1312, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath(); ctx.arc(1650, 1496, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 6; ctx.stroke();
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1650, 1496); ctx.lineTo(1650 + Math.cos(time * 0.5) * 24, 1496 + Math.sin(time * 0.5) * 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1650, 1496); ctx.lineTo(1650 + Math.cos(time * 0.08 + 2) * 17, 1496 + Math.sin(time * 0.08 + 2) * 17); ctx.stroke();
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath(); ctx.roundRect(1632, 1588, 36, 56, 16); ctx.fill();
    label(ctx, 1650, 1296, '🕰 Clock Tower');
  }
  // Ember Spire ruins
  if (inView(1780, 400, v, 460)) {
    ctx.fillStyle = 'rgba(90,70,55,0.5)';
    ctx.beginPath(); ctx.ellipse(1780, 452, 240, 92, 0, 0, Math.PI * 2); ctx.fill();
    for (const [dx, h] of [[-150, 120], [-88, 190], [96, 160], [158, 104]]) {
      ctx.fillStyle = '#a08b74';
      ctx.fillRect(1780 + dx - 22, 452 - h, 44, h);
      ctx.fillStyle = '#b7a186';
      ctx.fillRect(1780 + dx - 28, 452 - h - 16, 56, 20);
      ctx.strokeStyle = 'rgba(70,55,40,0.5)'; ctx.lineWidth = 3;
      for (let y = 452 - h + 34; y < 440; y += 34) {
        ctx.beginPath(); ctx.moveTo(1780 + dx - 22, y); ctx.lineTo(1780 + dx + 22, y); ctx.stroke();
      }
    }
    // The spire itself, ember-lit
    shadowEllipse(ctx, 1806, 470, 96, 24, 0.3);
    const sg = ctx.createLinearGradient(1780, 120, 1780, 460);
    sg.addColorStop(0, '#6b4a3a'); sg.addColorStop(1, '#4a3428');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(1706, 460); ctx.lineTo(1762, 170); ctx.lineTo(1780, 108);
    ctx.lineTo(1800, 170); ctx.lineTo(1856, 460); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8c42';
    for (let i = 0; i < 5; i++) {
      const y = 190 + i * 52, w = 14 + i * 7;
      ctx.beginPath(); ctx.roundRect(1780 - w / 2, y, w, 22, 8); ctx.fill();
    }
    const flame = 26 + Math.sin(time * 6) * 6;
    const fg = ctx.createRadialGradient(1780, 96, 4, 1780, 96, 92);
    fg.addColorStop(0, 'rgba(255,190,90,0.95)'); fg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(1780, 96, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.moveTo(1780 - flame * 0.55, 122);
    ctx.quadraticCurveTo(1780 - flame, 78, 1780, 44 - flame * 0.4);
    ctx.quadraticCurveTo(1780 + flame, 78, 1780 + flame * 0.55, 122);
    ctx.closePath(); ctx.fill();
    label(ctx, 1780, 516, '🔥 Ember Spire Ruins');
  }
  // Windmill
  if (inView(660, 2080, v, 380)) {
    shadowEllipse(ctx, 686, 2166, 80, 20, 0.28);
    ctx.fillStyle = '#f3e2c2';
    ctx.beginPath();
    ctx.moveTo(612, 2150); ctx.lineTo(634, 1960); ctx.lineTo(688, 1960); ctx.lineTo(712, 2150);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a63d50';
    ctx.beginPath();
    ctx.moveTo(622, 1966); ctx.lineTo(662, 1902); ctx.lineTo(702, 1966); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(662, 1986);
    ctx.rotate(time * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff4dc';
      ctx.beginPath(); ctx.roundRect(8, -15, 118, 30, 12); ctx.fill();
      ctx.strokeStyle = '#b99a68'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath(); ctx.arc(662, 1986, 13, 0, Math.PI * 2); ctx.fill();
    label(ctx, 662, 1880, '🌾 Windmill Farm');
  }
  // Harbour beacon
  if (inView(3120, 1020, v, 420)) {
    const bx = 3120, base = 1080;
    shadowEllipse(ctx, bx + 24, base + 6, 66, 18, 0.28);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f6ead2' : '#c94f42';
      const w = 76 - i * 8, y = base - (i + 1) * 46;
      ctx.beginPath(); ctx.roundRect(bx - w / 2, y, w, 48, 7); ctx.fill();
    }
    ctx.fillStyle = '#4a3428';
    ctx.beginPath(); ctx.roundRect(bx - 32, base - 268, 64, 44, 8); ctx.fill();
    const lit = state.beaconLit;
    const lampY = base - 246;
    const bg = ctx.createRadialGradient(bx, lampY, 4, bx, lampY, lit ? 190 : 70);
    bg.addColorStop(0, lit ? 'rgba(255,215,120,0.95)' : 'rgba(255,215,120,0.45)');
    bg.addColorStop(1, 'rgba(255,215,120,0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(bx, lampY, lit ? 190 : 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(bx, lampY, 17, 0, Math.PI * 2); ctx.fill();
    if (lit) {
      ctx.save();
      ctx.translate(bx, lampY); ctx.rotate(time * 0.7);
      ctx.fillStyle = 'rgba(255,220,140,0.20)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(430, -58); ctx.lineTo(430, 58); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-430, -58); ctx.lineTo(-430, 58); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    label(ctx, bx, base - 298, '🗼 Harbour Beacon');
  }
  // Stone bridges (harbour road + cliff path)
  for (const br of BRIDGES) {
    if (!inView(br.x, br.y, v, 380)) continue;
    ctx.save();
    ctx.translate(br.x, br.y); ctx.rotate(br.angle);
    shadowEllipse(ctx, 8, 44, 168, 30, 0.25);
    ctx.fillStyle = '#a8a29a';
    ctx.beginPath(); ctx.roundRect(-br.w / 2, -br.h / 2, br.w, br.h, 18); ctx.fill();
    ctx.fillStyle = '#c4beb4';
    ctx.beginPath(); ctx.roundRect(-br.w / 2 + 8, -br.h / 2 + 10, br.w - 16, br.h - 20, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(90,84,76,0.55)'; ctx.lineWidth = 3;
    for (let x = -br.w / 2 + 34; x < br.w / 2 - 10; x += 42) {
      ctx.beginPath(); ctx.moveTo(x, -br.h / 2 + 12); ctx.lineTo(x, br.h / 2 - 12); ctx.stroke();
    }
    ctx.fillStyle = '#8d877d';
    ctx.fillRect(-br.w / 2, -br.h / 2 - 10, br.w, 14);
    ctx.fillRect(-br.w / 2, br.h / 2 - 4, br.w, 14);
    ctx.restore();
  }
  if (inView(BRIDGE.x, BRIDGE.y, v, 380)) label(ctx, BRIDGE.x, BRIDGE.y - 92, '🌉 Old Stone Bridge');
  // Harbour docks
  if (inView(2980, 1520, v, 420)) {
    ctx.fillStyle = '#8a6a45';
    for (const [x, y, w, h] of [[2920, 1470, 190, 34], [2920, 1600, 170, 34], [3000, 1380, 34, 150]]) {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(70,50,30,0.6)'; ctx.lineWidth = 3;
      for (let i = 18; i < Math.max(w, h); i += 30) {
        ctx.beginPath();
        if (w > h) { ctx.moveTo(x + i, y + 3); ctx.lineTo(x + i, y + h - 3); }
        else { ctx.moveTo(x + 3, y + i); ctx.lineTo(x + w - 3, y + i); }
        ctx.stroke();
      }
    }
    label(ctx, 2960, 1330, '⚓ Mirror Harbour');
  }
  // Grotto mouth
  if (inView(2820, 500, v, 380)) {
    shadowEllipse(ctx, 2846, 586, 120, 26, 0.28);
    ctx.fillStyle = '#6f7d84';
    ctx.beginPath();
    ctx.moveTo(2680, 580); ctx.lineTo(2740, 410); ctx.lineTo(2820, 360);
    ctx.lineTo(2910, 410); ctx.lineTo(2965, 580); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#26343c';
    ctx.beginPath();
    ctx.moveTo(2762, 580); ctx.lineTo(2786, 462); ctx.quadraticCurveTo(2822, 420, 2858, 462);
    ctx.lineTo(2882, 580); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(127,227,224,0.8)';
    ctx.beginPath(); ctx.arc(2822, 510, 15 + Math.sin(time * 3) * 3, 0, Math.PI * 2); ctx.fill();
    label(ctx, 2822, 330, '💎 Crystal Grotto');
  }
}

export function label(ctx, x, y, text) {
  ctx.save();
  ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = 'rgba(34,30,22,0.78)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 24, w, 34, 17); ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawCollectible(ctx, c, time) {
  const bob = Math.sin(time * 3.4 + c.x * 0.05) * 5;
  shadowEllipse(ctx, c.x, c.y + 14, 15, 6, 0.22);
  if (c.kind === 'coin') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98f1b'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#c98f1b';
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✦', c.x, c.y + bob + 5);
  } else {
    const g = ctx.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, 38);
    g.addColorStop(0, 'rgba(255,170,80,0.9)'); g.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 22 + bob); ctx.lineTo(c.x + 13, c.y + bob);
    ctx.lineTo(c.x, c.y + 22 + bob); ctx.lineTo(c.x - 13, c.y + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe3b3';
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, 5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSprite(ctx, s, time) {
  if (!s.alive) return;
  const bob = Math.sin(s.phase * 2) * 6;
  shadowEllipse(ctx, s.x, s.y + 24, 26, 9, 0.26);
  ctx.save();
  ctx.translate(s.x, s.y + bob);
  ctx.fillStyle = s.hurt > 0 ? '#ff8fa3' : '#6a4a8e';
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = s.hurt > 0 ? '#ffb3c1' : '#8662b3';
  ctx.beginPath(); ctx.arc(-6, -8, 18, 0, Math.PI * 2); ctx.fill();
  // Bramble thorns
  ctx.strokeStyle = '#3d2b52'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + s.phase * 0.3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
    ctx.lineTo(Math.cos(a) * 38, Math.sin(a) * 38);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-9, -4, 7, 0, Math.PI * 2); ctx.arc(10, -4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241832';
  ctx.beginPath(); ctx.arc(-9, -3, 3.4, 0, Math.PI * 2); ctx.arc(10, -3, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#241832'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 12, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
  if (s.hp < 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.roundRect(s.x - 26, s.y - 52 + bob, 52, 9, 5); ctx.fill();
    ctx.fillStyle = '#ff6b81';
    ctx.beginPath(); ctx.roundRect(s.x - 24, s.y - 50 + bob, 48 * (s.hp / 3), 5, 3); ctx.fill();
  }
}

export function drawCharacter(ctx, e, time, opts = {}) {
  const moving = opts.moving;
  const bob = moving ? Math.abs(Math.sin(e.phase)) * 5 : Math.sin(time * 2.2 + (e.phase || 0)) * 1.6;
  const face = e.face || 1;
  shadowEllipse(ctx, e.x, e.y + 30, 24, 9, 0.28);
  ctx.save();
  ctx.translate(e.x, e.y - bob);
  ctx.scale(face, 1);
  // Legs / boots
  const step = moving ? Math.sin(e.phase) * 11 : 0;
  ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-6 + step, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, 12); ctx.lineTo(7 - step, 30); ctx.stroke();
  // Coat
  ctx.fillStyle = e.coat || '#2a9d8f';
  ctx.beginPath();
  ctx.moveTo(-19, 18); ctx.quadraticCurveTo(-23, -22, -10, -34);
  ctx.lineTo(13, -34); ctx.quadraticCurveTo(23, -18, 19, 18);
  ctx.quadraticCurveTo(0, 26, -19, 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-3, -32, 6, 50);
  // Belt + satchel
  ctx.fillStyle = '#6d4c2f'; ctx.fillRect(-18, 6, 37, 8);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-4, 7, 9, 6);
  ctx.fillStyle = '#a67c52';
  ctx.beginPath(); ctx.roundRect(-27, -2, 17, 20, 5); ctx.fill();
  // Arms
  ctx.strokeStyle = e.coat || '#2a9d8f'; ctx.lineWidth = 10;
  const armSwing = moving ? Math.sin(e.phase) * 9 : 2;
  ctx.beginPath(); ctx.moveTo(-15, -24); ctx.lineTo(-24, -2 + armSwing); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -24); ctx.lineTo(25, -2 - armSwing); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(-24, -1 + armSwing, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(25, -1 - armSwing, 6, 0, Math.PI * 2); ctx.fill();
  // Head, hair, hat / hood
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(1, -50, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = e.hair || '#5a3a28';
  ctx.beginPath(); ctx.arc(0, -58, 19, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (opts.player) {
    ctx.fillStyle = '#e4572e'; // festival scarf
    ctx.beginPath(); ctx.roundRect(-15, -38, 34, 11, 6); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -32); ctx.quadraticCurveTo(-34, -20 + Math.sin(time * 6) * 4, -30, 2);
    ctx.lineTo(-16, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a9d8f'; // hood peak
    ctx.beginPath();
    ctx.moveTo(-20, -56); ctx.quadraticCurveTo(0, -86, 22, -56);
    ctx.quadraticCurveTo(2, -68, -20, -56); ctx.closePath(); ctx.fill();
  } else if (e.hat) {
    ctx.fillStyle = e.hat;
    ctx.beginPath(); ctx.ellipse(1, -64, 25, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-14, -84, 30, 22, 8); ctx.fill();
  }
  // Face
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(8, -50, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-4, -50, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(2, -42, 6, 0.15 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(255,140,140,0.55)';
  ctx.beginPath(); ctx.arc(13, -43, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (opts.name) label(ctx, e.x, e.y - 104, opts.name);
}

export function drawSwordSwing(ctx, player, time) {
  if (!player.swingUntil || time > player.swingUntil) return;
  const t = 1 - (player.swingUntil - time) / 0.22;
  ctx.save();
  ctx.translate(player.x, player.y - 18);
  ctx.rotate(player.aim + (t - 0.5) * 2.1);
  ctx.fillStyle = 'rgba(200,240,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.arc(0, 0, 92, -0.55, 0.55); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(96, 0); ctx.stroke();
  ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(28, 0); ctx.stroke();
  ctx.restore();
}

export function drawVehicle(ctx, veh, time, occupied) {
  shadowEllipse(ctx, veh.x, veh.y + 30, veh.kind === 'water' ? 62 : 42, 14, 0.28);
  ctx.save();
  ctx.translate(veh.x, veh.y);
  ctx.rotate(veh.angle);
  if (veh.kind === 'land') {
    // Ember scooter
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(34, 18, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-36, 18, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.arc(34, 18, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-36, 18, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = veh.color;
    ctx.beginPath();
    ctx.moveTo(-48, 12); ctx.quadraticCurveTo(-52, -14, -22, -16);
    ctx.lineTo(18, -12); ctx.quadraticCurveTo(48, -22, 52, 2);
    ctx.quadraticCurveTo(30, 16, -8, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a3b2e';
    ctx.beginPath(); ctx.roundRect(-34, -26, 44, 15, 8); ctx.fill(); // saddle
    ctx.strokeStyle = '#4a3428'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(38, -10); ctx.lineTo(50, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -42); ctx.lineTo(62, -42); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(56, -24, 9, 0, Math.PI * 2); ctx.fill();
    const hg = ctx.createRadialGradient(56, -24, 2, 90, -24, 70);
    hg.addColorStop(0, 'rgba(255,215,130,0.55)'); hg.addColorStop(1, 'rgba(255,215,130,0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.moveTo(56, -24); ctx.lineTo(150, -52); ctx.lineTo(150, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🔥', -6, 8);
  } else {
    // Mirror sailboat
    const bob = Math.sin(time * 2.2) * 3;
    ctx.translate(0, bob);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(-8, 30, 78, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#8a5a3b';
    ctx.beginPath();
    ctx.moveTo(-72, 8); ctx.quadraticCurveTo(-40, 34, 22, 32);
    ctx.quadraticCurveTo(66, 26, 84, -4); ctx.lineTo(52, -12);
    ctx.quadraticCurveTo(0, 2, -52, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a67c52';
    ctx.beginPath(); ctx.roundRect(-52, -14, 112, 16, 8); ctx.fill();
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(2, -118); ctx.stroke();
    const billow = Math.sin(time * 2.6) * 8;
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath();
    ctx.moveTo(8, -114);
    ctx.quadraticCurveTo(66 + billow, -74, 58, -18);
    ctx.lineTo(8, -18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d9bd8a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(-4, -108); ctx.quadraticCurveTo(-46 - billow, -76, -40, -20);
    ctx.lineTo(-4, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(2, -118); ctx.lineTo(34, -108); ctx.lineTo(2, -98); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (!occupied) label(ctx, veh.x, veh.y - (veh.kind === 'water' ? 152 : 78), veh.kind === 'water' ? '⛵ Sailboat · F' : '🛵 Ember Scooter · F');
}

export function drawFireflies(ctx, v, time) {
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const x = v.left + ((seed * 7.3 + time * (14 + (i % 5) * 4)) % Math.max(1, v.right - v.left));
    const y = v.top + ((seed * 3.1) % Math.max(1, v.bottom - v.top)) + Math.sin(time * 1.8 + i) * 16;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(time * 2 + i * 1.7));
    ctx.fillStyle = `rgba(255,225,140,${a})`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawLandmarkPins(ctx, v) {
  for (const lm of LANDMARKS) {
    if (!inView(lm.x, lm.y, v, 60)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(34,30,22,0.55)';
    ctx.beginPath(); ctx.arc(lm.x, lm.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.font = '16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(lm.icon, lm.x, lm.y + 6);
    ctx.restore();
  }
}

export { clamp };
