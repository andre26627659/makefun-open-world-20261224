// Embermere Vale — heads-up display: hearts, quest tracker with distance,
// minimap with the gold route, full valley map, dialogue and banners.
// Everything a screenshot needs to prove: task, route, landmarks, world.

import { WORLD, LANDMARKS, ROADS, RIVER, LAKE } from './world.js';
import { clamp, formatDistance, roundedRect } from './util.js';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.fillStyle = `rgba(26,32,28,${alpha})`;
  roundedRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, W, H, state) {
  const { player, quest, coins, shards, district, time } = state;
  // Title chip
  panel(ctx, 16, 14, 252, 52);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 23px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('🏮 Embermere Vale', 32, 48);
  // Hearts, stamina, purse
  panel(ctx, 16, 76, 252, 74);
  ctx.font = '24px system-ui, sans-serif';
  let hearts = '';
  for (let i = 0; i < 5; i++) hearts += i < player.hp ? '❤️' : '🤍';
  ctx.fillText(hearts, 30, 108);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundedRect(ctx, 30, 120, 150, 11, 6); ctx.fill();
  ctx.fillStyle = '#7fc97f';
  roundedRect(ctx, 30, 120, 150 * clamp(player.stamina, 0, 1), 11, 6); ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙${coins} 🔥${shards}`, 256, 132);
  ctx.textAlign = 'left';

  // Quest tracker, top centre
  const objective = quest.objective();
  if (objective) {
    const d = Math.hypot(player.x - objective.x, player.y - objective.y);
    const w = Math.min(560, W - 620);
    const x = (W - w) / 2;
    if (w > 300) {
      panel(ctx, x, 14, w, 104, 0.88);
      ctx.fillStyle = '#ffbe3c';
      ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`◆ QUEST ${quest.stage + 1}/5 · ${formatDistance(d)}`, x + 20, 42);
      ctx.fillStyle = '#fff4dc';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(objective.title, x + 20, 70);
      ctx.fillStyle = '#e8dcc0';
      ctx.font = '16px system-ui, sans-serif';
      wrapText(ctx, objective.text, x + 20, 92, w - 92, 19, 2);
      // Direction arrow
      const a = Math.atan2(objective.y - player.y, objective.x - player.x);
      ctx.save();
      ctx.translate(x + w - 38, 56); ctx.rotate(a);
      ctx.fillStyle = '#ffbe3c';
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(-12, -12); ctx.lineTo(-6, 0); ctx.lineTo(-12, 12);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else {
    panel(ctx, W / 2 - 260, 14, 520, 62, 0.88);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('🎉 Festival complete — free roam!', W / 2, 54);
  }

  drawMinimap(ctx, W, H, state);

  // District + controls, bottom corners
  panel(ctx, 16, H - 64, 252, 48, 0.72);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`📍 ${district}`, 32, H - 34);
  ctx.fillStyle = 'rgba(255,244,220,0.92)';
  ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'right';
  const mode = player.mode === 'scooter' ? '🛵 Scooter' : player.mode === 'boat' ? '⛵ Sailing' : '🥾 On foot';
  ctx.fillText(`${mode} · WASD · E talk · F ride · M map · Space sword`, W - 20, H - 24);

  // Interaction prompt
  if (state.prompt) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    const w = ctx.measureText(state.prompt).width + 44;
    panel(ctx, (W - w) / 2, H - 118, w, 46, 0.9);
    ctx.fillStyle = '#fff4dc'; ctx.textAlign = 'center';
    ctx.fillText(state.prompt, W / 2, H - 88);
  }

  // Quest banner
  if (quest.banner && time < quest.bannerUntil) {
    const w = Math.min(760, W - 120);
    panel(ctx, (W - w) / 2, H - 196, w, 62, 0.92);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
    wrapText(ctx, quest.banner, W / 2, H - 168, w - 48, 24, 2, true);
  }

  // Dialogue box
  if (state.dialogue) {
    const w = Math.min(720, W - 160), x = (W - w) / 2, y = H - 210;
    panel(ctx, x, y, w, 118, 0.94);
    ctx.fillStyle = '#ffbe3c';
    ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`${state.dialogue.name} · ${state.dialogue.role}`, x + 24, y + 38);
    ctx.fillStyle = '#fff4dc';
    ctx.font = '20px system-ui, sans-serif';
    wrapText(ctx, `“${state.dialogue.text}”`, x + 24, y + 72, w - 48, 26, 2);
    ctx.fillStyle = 'rgba(255,233,189,0.75)';
    ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('E ▸', x + w - 22, y + 104);
  }
}

export function wrapText(ctx, text, x, y, maxW, lineH, maxLines, centre = false) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => {
    if (centre) { ctx.textAlign = 'center'; ctx.fillText(l, x, y + i * lineH); }
    else ctx.fillText(l, x, y + i * lineH);
  });
  return Math.min(lines.length, maxLines);
}

function drawValley(ctx, x, y, w, h, state, detailed) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const px = (wx) => x + wx * sx, py = (wy) => y + wy * sy;
  ctx.save();
  roundedRect(ctx, x, y, w, h, detailed ? 20 : 14); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#6f9e4e'); g.addColorStop(1, '#9ab864');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // Forest + ruins tints
  ctx.fillStyle = 'rgba(38,84,46,0.55)';
  ctx.beginPath(); ctx.ellipse(px(560), py(1000), 620 * sx, 520 * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(140,96,64,0.5)';
  ctx.beginPath(); ctx.ellipse(px(1780), py(430), 540 * sx, 420 * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(222,186,92,0.5)';
  ctx.beginPath(); ctx.ellipse(px(680), py(2080), 520 * sx, 420 * sy, 0, 0, Math.PI * 2); ctx.fill();
  // Lake + river
  ctx.fillStyle = '#4aa8c4';
  ctx.beginPath(); ctx.ellipse(px(LAKE.x), py(LAKE.y), LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4aa8c4'; ctx.lineWidth = Math.max(3, 130 * sx); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px(RIVER[0][0]), py(RIVER[0][1]));
  for (const [rx, ry] of RIVER.slice(1)) ctx.lineTo(px(rx), py(ry));
  ctx.stroke();
  // Roads
  ctx.strokeStyle = '#e6cf9e'; ctx.lineWidth = Math.max(2, 62 * sx);
  for (const road of ROADS) {
    ctx.beginPath();
    ctx.moveTo(px(road[0][0]), py(road[0][1]));
    for (const [rx, ry] of road.slice(1)) ctx.lineTo(px(rx), py(ry));
    ctx.stroke();
  }
  // Town
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath(); ctx.arc(px(1650), py(1760), 300 * sx, 0, Math.PI * 2); ctx.fill();
  // Route to objective
  const objective = state.quest.objective();
  if (objective) {
    ctx.strokeStyle = '#ffbe3c'; ctx.lineWidth = detailed ? 5 : 3.5;
    ctx.setLineDash([2, detailed ? 13 : 8]);
    ctx.lineDashOffset = -state.time * 34;
    ctx.beginPath();
    ctx.moveTo(px(state.player.x), py(state.player.y));
    ctx.lineTo(px(objective.x), py(objective.y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffbe3c';
    ctx.beginPath(); ctx.arc(px(objective.x), py(objective.y), detailed ? 13 : 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a00';
    ctx.font = `bold ${detailed ? 17 : 12}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('!', px(objective.x), py(objective.y) + (detailed ? 6 : 4));
  }
  // Landmarks
  for (const lm of LANDMARKS) {
    ctx.fillStyle = lm.color;
    ctx.beginPath(); ctx.arc(px(lm.x), py(lm.y), detailed ? 8 : 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,26,18,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    if (detailed) {
      ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'left';
      const label = `${lm.icon} ${lm.name}`;
      const tw = ctx.measureText(label).width;
      const off = { tower: [-tw - 18, -34], town: [18, 28], market: [-tw - 14, -10], bridge: [-tw - 12, -40], harbour: [18, 20], beacon: [-tw - 18, -8], farm: [16, 22], spire: [16, -26], grotto: [16, 16] }[lm.id] || [14, 0];
      const lx = clamp(px(lm.x) + off[0], x + 8, x + w - tw - 14);
      const ly = clamp(py(lm.y) + off[1], y + 18, y + h - 14);
      ctx.fillStyle = 'rgba(26,32,28,0.78)';
      roundedRect(ctx, lx - 7, ly - 15, tw + 14, 27, 13); ctx.fill();
      ctx.fillStyle = '#ffe9bd';
      ctx.fillText(label, lx, ly + 4);
    }
  }
  // Player arrow
  ctx.save();
  ctx.translate(px(state.player.x), py(state.player.y));
  ctx.rotate(state.player.aim || -Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(detailed ? 17 : 11, 0); ctx.lineTo(detailed ? -11 : -8, detailed ? -10 : -7);
  ctx.lineTo(detailed ? -6 : -4, 0); ctx.lineTo(detailed ? -11 : -8, detailed ? 10 : 7);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,138,0.75)'; ctx.lineWidth = 3;
  roundedRect(ctx, x, y, w, h, detailed ? 20 : 14); ctx.stroke();
}

export function drawMinimap(ctx, W, H, state) {
  const w = 248, h = 180, x = W - w - 16, y = 14;
  panel(ctx, x - 8, y - 8, w + 16, h + 44, 0.85);
  drawValley(ctx, x, y, w, h, state, false);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🗺 Embermere Vale · M', x + 4, y + h + 28);
  ctx.textAlign = 'right';
  ctx.fillText('N ↑', x + w - 4, y + h + 28);
}

export function drawFullMap(ctx, W, H, state) {
  ctx.fillStyle = 'rgba(18,26,22,0.96)';
  ctx.fillRect(0, 0, W, H);
  const mapW = Math.min(W - 430, (H - 84) * (WORLD.w / WORLD.h));
  const mapH = mapW * (WORLD.h / WORLD.w);
  const x = 36, y = (H - mapH) / 2;
  drawValley(ctx, x, y, mapW, mapH, state, true);
  // Side panel: quest chain + legend
  const px = x + mapW + 28, pw = W - px - 32;
  panel(ctx, px, y, pw, mapH, 0.94);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('🗺 Map of the Vale', px + 22, y + 44);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '16px system-ui, sans-serif';
  wrapText(ctx, 'One valley, five errands. Cross it on foot, by ember scooter, or sail Mirror Lake.', px + 22, y + 74, pw - 44, 21, 3);
  let cy = y + 138;
  const titles = ['Shard of the Spire', 'Light the Harbour Beacon', 'Parcel for Pinewood', 'Crystal for the Grotto', 'Festival of Lanterns'];
  titles.forEach((t, i) => {
    const done = state.quest.finished || i < state.quest.stage;
    const active = !state.quest.finished && i === state.quest.stage;
    ctx.font = `${active ? 'bold ' : ''}19px system-ui, sans-serif`;
    ctx.fillStyle = done ? '#7fc97f' : active ? '#ffbe3c' : '#cbbfa5';
    ctx.fillText(`${done ? '✅' : active ? '◆' : '○'} ${i + 1}. ${t}`, px + 22, cy);
    cy += 30;
  });
  cy += 10;
  ctx.font = '16px system-ui, sans-serif'; ctx.fillStyle = '#e8dcc0';
  for (const line of ['🟡 Gold route = current quest · ⚪ Arrow = you', '🛵 Scooter at the fountain · ⛵ Boat at the harbour']) {
    ctx.fillText(line, px + 22, cy); cy += 26;
  }
  ctx.fillStyle = 'rgba(255,233,189,0.8)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('M / Esc — close map', px + 22, y + mapH - 22);
}

export function drawTitle(ctx, W, H, time) {
  ctx.fillStyle = 'rgba(16,26,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = Math.min(760, W - 80), h = 330, x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('🏮 Embermere Vale', W / 2, y + 82);
  ctx.fillStyle = '#fff4dc';
  ctx.font = '21px Georgia, serif';
  wrapText(ctx, 'An open-world valley of lanterns: one town, five errands, and a festival at dusk. Cross pinewood, ruins, river and lake — on foot, by scooter, or under sail.', W / 2, y + 126, w - 90, 28, 3, true);
  ctx.font = '18px system-ui, sans-serif'; ctx.fillStyle = '#e8dcc0';
  const lines = [
    '🥾 WASD / arrows — walk      🏃 Shift — sprint',
    '🛵 F — ride scooter / sailboat      💬 E — talk & use',
    '⚔️ Space / click — sword      🗺 M — valley map',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + 222 + i * 30));
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = `rgba(255,190,60,${pulse})`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press any key or click to begin', W / 2, y + h - 28);
}
