// Every pixel of the bakery, painted on canvas: no image assets, no network.
// The renderer only reads world state; it never changes it.
import { FIELD, FONT, FONT_UI, ITEMS, PALETTE } from './config.js';
import { HOTSPOTS, SCREEN_LOST, SCREEN_TITLE, SCREEN_WIN } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const [r1, g1, b1] = p(c1);
  const [r2, g2, b2] = p(c2);
  return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export function drawItemIcon(ctx, item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const u = s / 64; // unit scale
  switch (item) {
    case 'moonflour': {
      ctx.fillStyle = '#f5eeda';
      rr(ctx, -16 * u, -10 * u, 32 * u, 34 * u, 8 * u); ctx.fill();
      ctx.fillStyle = '#d9c49a';
      ctx.fillRect(-16 * u, -10 * u, 32 * u, 8 * u);
      ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(-10 * u, -10 * u); ctx.lineTo(10 * u, -10 * u); ctx.stroke();
      break;
    }
    case 'starsugar': {
      ctx.fillStyle = '#cfe4ff';
      rr(ctx, -14 * u, -12 * u, 28 * u, 36 * u, 6 * u); ctx.fill();
      ctx.fillStyle = '#7a5233'; ctx.fillRect(-14 * u, -12 * u, 28 * u, 8 * u);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath(); ctx.arc(([-8, 4, -3, 7][i]) * u, ([-2, 4, 12, 16][i]) * u, 2 * u, 0, 6.29); ctx.fill();
      }
      break;
    }
    case 'emberyeast': {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 * u);
      g.addColorStop(0, '#ffd94d'); g.addColorStop(0.6, '#ff8a3c'); g.addColorStop(1, 'rgba(200,60,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 22 * u, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath(); ctx.arc(-4 * u, 4 * u, 8 * u, 0, 6.29); ctx.arc(6 * u, -2 * u, 6 * u, 0, 6.29); ctx.fill();
      break;
    }
    case 'matches': {
      ctx.fillStyle = '#d94f3d';
      rr(ctx, -16 * u, -8 * u, 32 * u, 26 * u, 3 * u); ctx.fill();
      ctx.fillStyle = '#f2e3c2';
      for (let i = 0; i < 3; i += 1) ctx.fillRect((-12 + i * 10) * u, -16 * u, 4 * u, 12 * u);
      ctx.fillStyle = '#ffd94d';
      for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.arc((-10 + i * 10) * u, -16 * u, 3 * u, 0, 6.29); ctx.fill(); }
      break;
    }
    case 'pantrykey': {
      ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-8 * u, 0, 8 * u, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20 * u, 0); ctx.moveTo(14 * u, 0); ctx.lineTo(14 * u, 8 * u); ctx.moveTo(20 * u, 0); ctx.lineTo(20 * u, 8 * u); ctx.stroke();
      break;
    }
    case 'dough': {
      ctx.fillStyle = '#e8d3a8';
      ctx.beginPath(); ctx.ellipse(0, 2 * u, 20 * u, 14 * u, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#d9c49a';
      ctx.beginPath(); ctx.ellipse(-4 * u, -2 * u, 10 * u, 6 * u, 0, 0, 6.29); ctx.fill();
      break;
    }
    case 'dawnloaf': {
      ctx.fillStyle = '#c98a3c';
      ctx.beginPath(); ctx.ellipse(0, 0, 22 * u, 13 * u, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#8a5a22'; ctx.lineWidth = 2 * u;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath(); ctx.moveTo((i * 10 - 4) * u, -8 * u); ctx.lineTo((i * 10 + 4) * u, 6 * u); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-6 * u, -5 * u, 8 * u, 3 * u, -0.4, 0, 6.29); ctx.fill();
      break;
    }
    default: break;
  }
  ctx.restore();
}

function drawWindow(ctx, w) {
  const s = w.sunrise;
  // Arch frame
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(200, 360); ctx.lineTo(200, 140);
  ctx.arc(330, 140, 130, Math.PI, 0);
  ctx.lineTo(460, 360); ctx.closePath();
  ctx.clip();
  // Sky: night blue melting into dawn gold
  const sky = ctx.createLinearGradient(0, 10, 0, 360);
  sky.addColorStop(0, mixColor(PALETTE.nightSkyTop, PALETTE.dawnSkyTop, s));
  sky.addColorStop(1, mixColor(PALETTE.nightSky, PALETTE.dawnSky, s));
  ctx.fillStyle = sky;
  ctx.fillRect(200, 10, 260, 350);
  // Stars fade as dawn comes
  if (s < 0.85) {
    ctx.fillStyle = '#ffffff';
    for (const st of w.stars) {
      ctx.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(w.time * 0.8 + st.tw))) * (1 - s);
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Moon, sinking as the sun rises
  const moonY = lerp(150, 420, s);
  const mg = ctx.createRadialGradient(375, moonY, 6, 375, moonY, 70);
  mg.addColorStop(0, 'rgba(245,238,218,0.9)');
  mg.addColorStop(1, 'rgba(245,238,218,0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(375, moonY, 70, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath(); ctx.arc(375, moonY, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(200,190,160,0.6)';
  ctx.beginPath(); ctx.arc(365, moonY - 8, 6, 0, 6.29); ctx.arc(384, moonY + 6, 4, 0, 6.29); ctx.fill();
  // Sun rising
  if (s > 0.25) {
    const sunY = lerp(360, 150, (s - 0.25) / 0.75);
    const sg = ctx.createRadialGradient(300, sunY, 6, 300, sunY, 80);
    sg.addColorStop(0, 'rgba(255,220,120,0.95)');
    sg.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(300, sunY, 80, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(300, sunY, 26, 0, 6.29); ctx.fill();
  }
  // Rooftops silhouette
  ctx.fillStyle = mixColor('#0a0f24', '#7a4a30', s);
  ctx.beginPath();
  ctx.moveTo(200, 360); ctx.lineTo(200, 300); ctx.lineTo(250, 300); ctx.lineTo(250, 275);
  ctx.lineTo(300, 300); ctx.lineTo(350, 300); ctx.lineTo(350, 280); ctx.lineTo(410, 310);
  ctx.lineTo(460, 290); ctx.lineTo(460, 360); ctx.closePath(); ctx.fill();
  // Window cross bars
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(330, 10); ctx.lineTo(330, 360); ctx.moveTo(200, 210); ctx.lineTo(460, 210); ctx.stroke();
  ctx.restore();
  // Frame edge
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(200, 360); ctx.lineTo(200, 140);
  ctx.arc(330, 140, 130, Math.PI, 0);
  ctx.lineTo(460, 360); ctx.stroke();
  // Moonbeam on the floor (fades at dawn)
  if (s < 0.9) {
    ctx.save();
    ctx.globalAlpha = 0.10 * (1 - s);
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.moveTo(240, 360); ctx.lineTo(420, 360); ctx.lineTo(560, 640); ctx.lineTo(300, 640);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Dust motes in the beam
  ctx.fillStyle = 'rgba(255,244,200,0.7)';
  for (const m of w.motes) {
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(w.time + m.ph));
    ctx.beginPath(); ctx.arc(m.x, m.y, m.s, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOven(ctx, w) {
  const lit = w.flags.ovenLit;
  // Chimney
  ctx.fillStyle = PALETTE.ovenBrickDark;
  ctx.fillRect(1075, 60, 60, 70);
  ctx.fillStyle = PALETTE.ovenBrick;
  ctx.fillRect(1068, 52, 74, 16);
  // Body with brick courses
  ctx.fillStyle = PALETTE.ovenBrick;
  rr(ctx, 955, 120, 285, 350, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let y = 140; y < 460; y += 26) {
    ctx.beginPath(); ctx.moveTo(960, y); ctx.lineTo(1235, y); ctx.stroke();
  }
  for (let y = 140; y < 460; y += 26) {
    for (let x = 975 + ((y / 26) % 2) * 22; x < 1230; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
    }
  }
  // Arched mouth
  ctx.fillStyle = PALETTE.ovenMouth;
  ctx.beginPath();
  ctx.moveTo(1040, 420); ctx.lineTo(1040, 340);
  ctx.arc(1100, 340, 60, Math.PI, 0);
  ctx.lineTo(1160, 420); ctx.closePath(); ctx.fill();
  // Fire
  if (lit) {
    const fl = 1 + 0.12 * Math.sin(w.flame * 9) + 0.06 * Math.sin(w.flame * 23);
    const fg = ctx.createRadialGradient(1100, 400, 4, 1100, 400, 90);
    fg.addColorStop(0, 'rgba(255,180,60,0.85)');
    fg.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(1100, 395, 90, 0, 6.29); ctx.fill();
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(1055, 418);
    ctx.quadraticCurveTo(1070, 360 * fl, 1090, 385);
    ctx.quadraticCurveTo(1100, 350 * fl, 1112, 385);
    ctx.quadraticCurveTo(1130, 365 * fl, 1145, 418);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.moveTo(1075, 418);
    ctx.quadraticCurveTo(1088, 385, 1100, 398);
    ctx.quadraticCurveTo(1112, 385, 1125, 418);
    ctx.closePath(); ctx.fill();
    // Loaf baking inside
    if (w.flags.baking) {
      ctx.fillStyle = '#c98a3c';
      ctx.beginPath(); ctx.ellipse(1100, 408, 24, 10, 0, 0, 6.29); ctx.fill();
    }
  } else if (w.flags.loafBaked) {
    // warm embers after the bake
    ctx.fillStyle = 'rgba(255,120,40,0.5)';
    ctx.beginPath(); ctx.ellipse(1100, 410, 30, 8, 0, 0, 6.29); ctx.fill();
  }
  // Baking progress ring above the mouth
  if (w.flags.baking) {
    const p = w.flags.bakeProgress;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(1100, 300, 26, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(1100, 300, 26, -Math.PI / 2, -Math.PI / 2 + p * 6.29); ctx.stroke();
  }
}

function drawCounter(ctx, w) {
  // Top and front
  ctx.fillStyle = PALETTE.counter;
  rr(ctx, 380, 400, 520, 34, 8); ctx.fill();
  ctx.fillStyle = PALETTE.counterDark;
  ctx.fillRect(395, 434, 490, 110);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(395, 434); ctx.lineTo(885, 434); ctx.stroke();
  for (let x = 470; x < 885; x += 105) {
    ctx.beginPath(); ctx.moveTo(x, 434); ctx.lineTo(x, 544); ctx.stroke();
  }
  // Drawer under the counter
  ctx.fillStyle = '#8a5a33';
  rr(ctx, 735, 490, 95, 50, 6); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(782, 515, 6, 0, 6.29); ctx.fill();
  // Recipe book, open
  ctx.save();
  ctx.translate(505, 392);
  ctx.fillStyle = '#f7ecd2';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-52, -8); ctx.lineTo(-52, 14); ctx.lineTo(0, 18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52, -8); ctx.lineTo(52, 14); ctx.lineTo(0, 18); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(58,42,26,0.55)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath(); ctx.moveTo(-46, -2 + i * 6); ctx.lineTo(-8, -4 + i * 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -4 + i * 6); ctx.lineTo(46, -2 + i * 6); ctx.stroke();
  }
  ctx.restore();
  // Mixing bowl: a dark body, a light rim, a dark inside — a bowl, not a plate.
  ctx.fillStyle = '#5a7a98';
  ctx.beginPath(); ctx.ellipse(640, 394, 46, 17, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#a8c4d8';
  ctx.beginPath(); ctx.ellipse(640, 390, 46, 11, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3f5a72';
  ctx.beginPath(); ctx.ellipse(640, 390, 36, 7, 0, 0, 6.29); ctx.fill();
  if (w.flags.bowlHasDough) {
    ctx.fillStyle = '#e8d3a8';
    ctx.beginPath(); ctx.ellipse(640, 388, 32, 8, 0, 0, 6.29); ctx.fill();
  }
  // Dawn Loaf resting on the counter after the bake
  if (w.flags.loafBaked && !w.flags.won) drawItemIcon(ctx, 'dawnloaf', 700, 385, 56);
}

function drawNadia(ctx, w) {
  const n = w.nadia;
  const bob = n.walking ? Math.abs(Math.sin(n.bob)) * 3 : Math.sin(w.time * 1.5) * 1;
  ctx.save();
  ctx.translate(n.x, n.y - bob);
  ctx.scale(n.facing, 1);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, bob, 26, 7, 0, 0, 6.29); ctx.fill();
  // Dress
  ctx.fillStyle = PALETTE.nadiaDress;
  ctx.beginPath();
  ctx.moveTo(-8, -62); ctx.lineTo(8, -62);
  ctx.lineTo(20, 0); ctx.lineTo(-20, 0);
  ctx.closePath(); ctx.fill();
  // Apron
  ctx.fillStyle = PALETTE.nadiaApron;
  ctx.beginPath();
  ctx.moveTo(-6, -58); ctx.lineTo(6, -58);
  ctx.lineTo(12, -6); ctx.lineTo(-12, -6);
  ctx.closePath(); ctx.fill();
  // Arms
  ctx.strokeStyle = '#e8c39a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, -56); ctx.lineTo(-14, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -56); ctx.lineTo(14, -34); ctx.stroke();
  // Head
  ctx.fillStyle = '#f0c9a0';
  ctx.beginPath(); ctx.arc(0, -74, 13, 0, 6.29); ctx.fill();
  // Hair + bun
  ctx.fillStyle = PALETTE.nadiaHair;
  ctx.beginPath(); ctx.arc(0, -78, 13, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -88, 6, 0, 6.29); ctx.fill();
  // Flour smudge on her cheek
  ctx.fillStyle = 'rgba(245,238,218,0.9)';
  ctx.beginPath(); ctx.arc(7, -71, 3, 0, 6.29); ctx.fill();
  // Eyes
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath(); ctx.arc(-4, -75, 1.6, 0, 6.29); ctx.arc(5, -75, 1.6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawGhost(ctx, w) {
  const happy = w.flags.won;
  const bobY = Math.sin(w.ghostBob * 2) * 5;
  const x = 945;
  const y = 490 + bobY;
  ctx.save();
  ctx.globalAlpha = 0.92;
  // Glow
  const g = ctx.createRadialGradient(x, y, 4, x, y, 70);
  g.addColorStop(0, 'rgba(220,230,255,0.35)');
  g.addColorStop(1, 'rgba(220,230,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 70, 0, 6.29); ctx.fill();
  // Body with a wavy hem
  ctx.fillStyle = PALETTE.ghost;
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 42);
  ctx.quadraticCurveTo(x - 30, y - 10, x - 18, y - 30);
  ctx.arc(x, y - 30, 18, Math.PI, 0);
  ctx.quadraticCurveTo(x + 30, y - 10, x + 26, y + 42);
  for (let i = 0; i < 3; i += 1) {
    ctx.quadraticCurveTo(x + 26 - 17 * (i + 0.5), y + 50, x + 26 - 17 * (i + 1), y + 42);
  }
  ctx.closePath(); ctx.fill();
  // Eyes
  ctx.fillStyle = '#1c2440';
  ctx.beginPath(); ctx.arc(x - 8, y - 28, 3.5, 0, 6.29); ctx.arc(x + 8, y - 28, 3.5, 0, 6.29); ctx.fill();
  if (happy) {
    // Smile + rosy cheeks
    ctx.strokeStyle = '#1c2440'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 22, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,150,150,0.7)';
    ctx.beginPath(); ctx.arc(x - 14, y - 18, 4, 0, 6.29); ctx.arc(x + 14, y - 18, 4, 0, 6.29); ctx.fill();
  } else {
    ctx.strokeStyle = '#1c2440'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 4, y - 14); ctx.lineTo(x + 4, y - 14); ctx.stroke();
  }
  ctx.restore();
}

function drawCat(ctx, w) {
  const x = 575;
  const y = 512; // high on the rug, clear of the dialogue bar
  ctx.save();
  // Curled body
  ctx.fillStyle = PALETTE.cat;
  ctx.beginPath(); ctx.ellipse(x, y, 46, 20, 0, 0, 6.29); ctx.fill();
  // Head tucked on the body
  ctx.beginPath(); ctx.arc(x + 32, y - 8, 15, 0, 6.29); ctx.fill();
  // Ears
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 18); ctx.lineTo(x + 24, y - 30); ctx.lineTo(x + 30, y - 19); ctx.closePath();
  ctx.moveTo(x + 34, y - 20); ctx.lineTo(x + 40, y - 30); ctx.lineTo(x + 44, y - 18); ctx.closePath();
  ctx.fill();
  // Tail curled around
  ctx.strokeStyle = PALETTE.cat; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x - 8, y + 2, 26, 0.3, 2.4); ctx.stroke();
  // Stripes + closed eye
  ctx.strokeStyle = 'rgba(120,60,20,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath(); ctx.moveTo(x - 30 + i * 12, y - 16); ctx.lineTo(x - 26 + i * 12, y - 6); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x + 26, y - 10); ctx.quadraticCurveTo(x + 30, y - 7, x + 34, y - 10); ctx.stroke();
  ctx.restore();
}

function drawRoom(ctx, w) {
  // Wall
  const wall = ctx.createLinearGradient(0, 0, 0, 480);
  wall.addColorStop(0, PALETTE.wall);
  wall.addColorStop(1, PALETTE.wallDark);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, FIELD.width, 480);
  // Beams
  ctx.fillStyle = PALETTE.beam;
  ctx.fillRect(0, 0, FIELD.width, 18);
  for (const bx of [180, 620, 1060]) ctx.fillRect(bx, 18, 26, 462);
  // Hanging lamp
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(640, 18); ctx.lineTo(640, 52); ctx.stroke();
  const lg = ctx.createRadialGradient(640, 78, 4, 640, 78, 150);
  lg.addColorStop(0, 'rgba(255,210,120,0.5)');
  lg.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(640, 78, 150, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.moveTo(612, 58); ctx.lineTo(668, 58); ctx.lineTo(652, 92); ctx.lineTo(628, 92); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(640, 80, 9, 0, 6.29); ctx.fill();
  // Floor planks
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, 480, FIELD.width, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
  for (let y = 505; y < 640; y += 26) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke();
  }
  for (let y = 480; y < 640; y += 26) {
    for (let x = ((y / 26) % 2) * 90 + 40; x < FIELD.width; x += 180) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
    }
  }
  drawWindow(ctx, w);
  // Pantry door
  ctx.fillStyle = '#6e4a2c';
  rr(ctx, 60, 150, 110, 320, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let y = 190; y < 460; y += 55) {
    ctx.beginPath(); ctx.moveTo(66, y); ctx.lineTo(164, y); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(150, 310, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath(); ctx.arc(138, 310, 3, 0, 6.29); ctx.fill();
  // Key hook by the window (key hangs until taken)
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(530, 150); ctx.lineTo(530, 168); ctx.stroke();
  ctx.beginPath(); ctx.arc(530, 172, 6, Math.PI, 0); ctx.stroke();
  if (!w.has('pantrykey')) drawItemIcon(ctx, 'pantrykey', 530, 190, 40);
  // Flour sacks
  for (const [sx, sy, tilt] of [[225, 430, -0.08], [285, 438, 0.1]]) {
    ctx.save();
    ctx.translate(sx, sy); ctx.rotate(tilt);
    ctx.fillStyle = '#cbb28a';
    rr(ctx, -32, -34, 64, 62, 14); ctx.fill();
    ctx.fillStyle = '#a98f66';
    ctx.fillRect(-32, -34, 64, 10);
    ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-32, -24); ctx.lineTo(32, -24); ctx.stroke();
    ctx.fillStyle = '#8a6a4f';
    ctx.font = 'bold 15px ' + FONT_UI;
    ctx.textAlign = 'center';
    ctx.fillText('FLOUR', 0, 8);
    ctx.restore();
  }
  drawOven(ctx, w);
  drawCounter(ctx, w);
  // Rug
  ctx.fillStyle = PALETTE.rugEdge;
  ctx.beginPath(); ctx.ellipse(640, 575, 270, 52, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.rug;
  ctx.beginPath(); ctx.ellipse(640, 575, 240, 42, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(242,227,194,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(640, 575, 200, 32, 0, 0, 6.29); ctx.stroke();
  drawCat(ctx, w);
  drawGhost(ctx, w);
  drawNadia(ctx, w);
  // Particles (sparkles, steam)
  for (const p of w.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDialogue(ctx, w) {
  if (!w.dialogue.text) return;
  const x = 40;
  const y = 540;
  const dw = FIELD.width - 80;
  const dh = 96;
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.45)';
  rr(ctx, x - 4, y - 4, dw + 8, dh + 8, 14); ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, x, y, dw, dh, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark; ctx.lineWidth = 2;
  rr(ctx, x, y, dw, dh, 12); ctx.stroke();
  ctx.fillStyle = '#7a4a20';
  ctx.font = 'bold 17px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(w.dialogue.speaker, x + 20, y + 26);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '18px ' + FONT;
  const lines = wrapText(ctx, w.dialogue.text, dw - 40);
  lines.forEach((line, i) => ctx.fillText(line, x + 20, y + 52 + i * 22));
  ctx.restore();
}

function drawInventory(ctx, w) {
  const y = 646;
  ctx.fillStyle = PALETTE.strip;
  ctx.fillRect(0, y, FIELD.width, 74);
  ctx.fillStyle = 'rgba(242,201,76,0.25)';
  ctx.fillRect(0, y, FIELD.width, 2);
  ctx.fillStyle = '#c9b18a';
  ctx.font = 'bold 13px ' + FONT_UI;
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 24, y + 22);
  ctx.font = '12px ' + FONT_UI;
  ctx.fillText('Click a hotspot to use it.', 24, y + 42);
  ctx.fillText('Click an item, then a hotspot.', 24, y + 60);
  const slots = 7;
  const size = 52;
  const gap = 10;
  const startX = 420;
  for (let i = 0; i < slots; i += 1) {
    const sx = startX + i * (size + gap);
    const sy = y + 11;
    ctx.fillStyle = PALETTE.stripSlot;
    rr(ctx, sx, sy, size, size, 8); ctx.fill();
    ctx.strokeStyle = w.selected && w.inventory[i] === w.selected ? PALETTE.gold : 'rgba(0,0,0,0.4)';
    ctx.lineWidth = w.selected && w.inventory[i] === w.selected ? 3 : 1.5;
    rr(ctx, sx, sy, size, size, 8); ctx.stroke();
    const item = w.inventory[i];
    if (item) {
      drawItemIcon(ctx, item, sx + size / 2, sy + size / 2 - 6, 36);
      ctx.fillStyle = '#e8dcc2';
      ctx.font = '9px ' + FONT_UI;
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[item].name, sx + size / 2, sy + size - 5);
    }
  }
}

function drawHud(ctx, w) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px ' + FONT_UI;
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  rr(ctx, 14, 14, 210, 34, 9); ctx.fill();
  const mm = Math.floor(w.timeLeft / 60);
  const ss = String(Math.floor(w.timeLeft % 60)).padStart(2, '0');
  ctx.fillStyle = w.timeLeft < 60 ? '#ff9a7a' : '#f2e3c2';
  ctx.fillText(`Sunrise in ${mm}:${ss}`, 26, 37);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  rr(ctx, FIELD.width - 174, 14, 160, 34, 9); ctx.fill();
  ctx.fillStyle = '#f2e3c2';
  ctx.fillText(`Score ${w.flags.won ? w.score() : 0}`, FIELD.width - 26, 37);
  ctx.restore();
}

function drawHover(ctx, w) {
  if (!w.hover || w.screen !== 'play') return;
  const h = HOTSPOTS.find((x) => x.id === w.hover);
  if (!h) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(242,201,76,0.9)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#f2c94c';
  ctx.shadowBlur = 14;
  rr(ctx, h.rect.x - 4, h.rect.y - 4, h.rect.w + 8, h.rect.h + 8, 12);
  ctx.stroke();
  ctx.restore();
  // Label by the cursor
  ctx.save();
  ctx.font = 'bold 15px ' + FONT_UI;
  const label = h.label;
  const tw = ctx.measureText(label).width + 20;
  let lx = Math.min(w.mouse.x + 14, FIELD.width - tw - 8);
  let ly = Math.max(w.mouse.y - 34, 8);
  ctx.fillStyle = 'rgba(20,12,6,0.8)';
  rr(ctx, lx, ly, tw, 26, 7); ctx.fill();
  ctx.fillStyle = '#f2e3c2';
  ctx.textAlign = 'left';
  ctx.fillText(label, lx + 10, ly + 18);
  ctx.restore();
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(10,6,20,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c94c';
  ctx.font = 'bold 54px ' + FONT;
  ctx.fillText('Nadia and the', FIELD.width / 2, 250);
  ctx.fillText('Midnight Bakery', FIELD.width / 2, 312);
  ctx.fillStyle = '#f2e3c2';
  ctx.font = 'italic 22px ' + FONT;
  ctx.fillText('A point-and-click adventure — bake the Dawn Loaf before sunrise.', FIELD.width / 2, 360);
  ctx.font = '18px ' + FONT_UI;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Click anywhere to begin  ·  Click to walk, click things to use them', FIELD.width / 2, 420);
}

function drawEnd(ctx, w) {
  const won = w.screen === SCREEN_WIN;
  ctx.fillStyle = won ? 'rgba(255,180,80,0.42)' : 'rgba(10,6,20,0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Parchment panel so the words read over the busy room.
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.4)';
  rr(ctx, 256, 196, 768, 268, 16); ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, 260, 200, 760, 260, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark; ctx.lineWidth = 2;
  rr(ctx, 260, 200, 760, 260, 14); ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7a4a10' : '#3a2a1a';
  ctx.font = 'bold 46px ' + FONT;
  ctx.fillText(won ? 'The town wakes up!' : 'The sun rose without us...', FIELD.width / 2, 285);
  ctx.fillStyle = won ? '#5a3a12' : '#3a2a1a';
  ctx.font = '20px ' + FONT;
  if (won) {
    ctx.fillText('Mr. Wisp tastes the morning. Windows open, kettles sing,', FIELD.width / 2, 335);
    ctx.fillText('and the whole town wakes to the smell of your Dawn Loaf.', FIELD.width / 2, 363);
    ctx.font = 'bold 22px ' + FONT_UI;
    ctx.fillStyle = '#7a4a10';
    const left = Math.floor(w.timeLeft);
    ctx.fillText(`Score ${w.score()}  ·  ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} of night to spare`, FIELD.width / 2, 408);
  } else {
    ctx.fillText('The Dawn Loaf was never baked. But tomorrow is another night —', FIELD.width / 2, 335);
    ctx.fillText('and Nadia does not give up that easily.', FIELD.width / 2, 363);
  }
  ctx.font = '18px ' + FONT_UI;
  ctx.fillStyle = won ? '#7a4a10' : '#7a4a20';
  ctx.fillText('Press R to bake again', FIELD.width / 2, 442);
}

export function render(ctx, w) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawRoom(ctx, w);
  drawHover(ctx, w);
  if (w.screen === 'play' || w.screen === SCREEN_TITLE) {
    drawDialogue(ctx, w);
    drawInventory(ctx, w);
    drawHud(ctx, w);
    if (w.showTitle) drawTitle(ctx, w);
  }
  if (w.screen === SCREEN_WIN || w.screen === SCREEN_LOST) {
    drawDialogue(ctx, w);
    drawInventory(ctx, w);
    drawEnd(ctx, w);
  }
}
