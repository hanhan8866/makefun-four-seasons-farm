// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Vector art only: grass, soil beds, crops at every stage, the watering can in
// hand, the seed and harvest inventory and the season calendar.
import { BEDS, CROPS, DAYS_PER_SEASON, FIELD, FONT, PALETTE, SEASONS, SEED_CARDS } from './config.js';
import { STAGE_GROWING, STAGE_READY, STAGE_SEED, STAGE_SPROUT, STAGE_WILTED } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 660, top: 170, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = '';
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const coinsLabel = cachedLabel('COINS ');
  const earnedLabel = cachedLabel('EARNED ');
  const seasonLabel = cachedLabel('');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    if (!fonts.has(size + String(bold))) fonts.set(size + String(bold), `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(size + String(bold));
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawGrass(state) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.grass);
    grad.addColorStop(1, PALETTE.grassDark);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Grass speckles, fixed by index so screenshots are stable.
    context.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 137.5) % FIELD.width;
      const y = (i * 89.3) % FIELD.height;
      context.fillRect(x, y, 3, 3);
    }
    void state;
  }

  function drawTopBar(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 64);
    context.textBaseline = 'top';
    text(coinsLabel(state.coins), 24, 18, 26, PALETTE.coin, 'left', true);
    text(earnedLabel(state.earned), 190, 22, 20, PALETTE.text, 'left', false);
    const season = Math.min(state.season, SEASONS.length - 1);
    const day = state.yearOver ? DAYS_PER_SEASON : state.day;
    text(seasonLabel(`${SEASONS[season]} · DAY ${day}/${DAYS_PER_SEASON}`), FIELD.width / 2, 16, 28, PALETTE.text, 'center', true);
    text(`YEAR 1 / 1`, FIELD.width - 24, 20, 22, PALETTE.muted, 'right', false);
  }

  /** The season calendar: a strip along the bottom, one segment per season with its
      15 day ticks — filled days in gold, the current season highlighted. */
  function drawCalendar(state) {
    const calX = BEDS.x;
    const calW = BEDS.cols * BEDS.w + (BEDS.cols - 1) * BEDS.gapX;
    const calY = 652;
    const segW = calW / 4;
    context.textBaseline = 'top';
    for (let s = 0; s < 4; s += 1) {
      const done = s < state.season;
      const current = s === Math.min(state.season, 3) && !state.yearOver;
      context.fillStyle = current ? '#5d8a44' : done ? '#3d6b2f' : '#2c4a22';
      roundRect(calX + s * segW + 2, calY, segW - 6, 44, 6);
      context.fill();
      text(SEASONS[s].toUpperCase(), calX + s * segW + segW / 2, calY + 5, 13, current ? PALETTE.text : PALETTE.muted, 'center', true);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const filled = done || (current && d < state.day) || state.yearOver;
        context.fillStyle = filled ? PALETTE.coin : 'rgba(255,255,255,0.25)';
        context.fillRect(calX + s * segW + 10 + d * ((segW - 24) / DAYS_PER_SEASON), calY + 26, 6, 8);
      }
    }
  }

  function drawSeedPanel(state) {
    const px = 16;
    context.fillStyle = PALETTE.panel;
    roundRect(px, 88, 216, 560, 10);
    context.fill();
    context.textBaseline = 'top';
    text('SEEDS  [1/2/3]', px + 16, 104, 20, PALETTE.text, 'left', true);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const y = SEED_CARDS.y + i * (SEED_CARDS.h + SEED_CARDS.gap);
      const selected = state.selected === i;
      const afford = state.coins >= crop.price && state.seeds[i] > 0;
      context.fillStyle = selected ? '#3d6b2f' : '#2c4a22';
      roundRect(SEED_CARDS.x, y, SEED_CARDS.w, SEED_CARDS.h, 8);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.coin;
        context.lineWidth = 2;
        context.stroke();
      }
      context.fillStyle = crop.flower;
      context.beginPath();
      context.arc(SEED_CARDS.x + 26, y + 26, 12, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(SEED_CARDS.x + 26, y + 26, 5, 0, Math.PI * 2);
      context.fill();
      text(crop.name, SEED_CARDS.x + 48, y + 10, 19, PALETTE.text, 'left', true);
      text(`$${crop.price} · x${state.seeds[i]}`, SEED_CARDS.x + 48, y + 38, 16, afford ? PALETTE.muted : PALETTE.wilt, 'left', false);
      text(`grows ${crop.grow}s · sells $${crop.value}`, SEED_CARDS.x + 48, y + 56, 13, PALETTE.muted, 'left', false);
    }
    const hy = SEED_CARDS.y + 3 * (SEED_CARDS.h + SEED_CARDS.gap) + 8;
    text('HARVEST', px + 16, hy, 20, PALETTE.text, 'left', true);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const y = hy + 30 + i * 30;
      context.fillStyle = crop.flower;
      context.beginPath();
      context.arc(px + 26, y + 8, 8, 0, Math.PI * 2);
      context.fill();
      text(`${crop.name}: ${state.harvested[i]}`, px + 44, y, 17, PALETTE.text, 'left', false);
    }
    const total = state.harvested[0] + state.harvested[1] + state.harvested[2];
    text(`Total harvested: ${total}`, px + 16, hy + 30 + 3 * 30 + 8, 17, PALETTE.muted, 'left', false);
    text('Click a bed to plant,', px + 16, hy + 30 + 3 * 30 + 40, 15, PALETTE.muted, 'left', false);
    text('water, harvest or weed.', px + 16, hy + 30 + 3 * 30 + 60, 15, PALETTE.muted, 'left', false);
    text('Click a seed card again', px + 16, hy + 30 + 3 * 30 + 84, 15, PALETTE.muted, 'left', false);
    text('to buy one more seed.', px + 16, hy + 30 + 3 * 30 + 104, 15, PALETTE.muted, 'left', false);
  }

  function drawCrop(bed, cx, cy) {
    const crop = CROPS[bed.crop];
    const f = Math.min(1, bed.age / crop.grow);
    if (bed.wilted) {
      context.strokeStyle = PALETTE.wilt;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, cy + 40);
      context.quadraticCurveTo(cx - 14, cy + 10, cx - 22, cy - 6);
      context.stroke();
      context.beginPath();
      context.moveTo(cx, cy + 40);
      context.quadraticCurveTo(cx + 12, cy + 14, cx + 18, cy + 2);
      context.stroke();
      return;
    }
    if (f < 0.25) {
      // Seeds: three dots in the soil.
      context.fillStyle = '#e8dcc0';
      for (const [dx, dy] of [[-14, 18], [0, 26], [14, 16]]) {
        context.beginPath();
        context.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    const h = 14 + f * 46;
    context.strokeStyle = crop.leaf;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx, cy + 44);
    context.lineTo(cx, cy + 44 - h);
    context.stroke();
    // Leaves.
    context.fillStyle = crop.leaf;
    for (const [dx, dy, s] of [[-14, -h * 0.4, 1], [14, -h * 0.6, 0.85]]) {
      context.beginPath();
      context.ellipse(cx + dx, cy + 44 + dy, 13 * s, 6 * s, dx > 0 ? 0.6 : -0.6, 0, Math.PI * 2);
      context.fill();
    }
    if (f >= 0.55) {
      // Flower / fruit on top.
      const topY = cy + 44 - h;
      context.fillStyle = crop.flower;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        context.beginPath();
        context.arc(cx + Math.cos(a) * 10, topY + Math.sin(a) * 10, 7, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(cx, topY, 6, 0, Math.PI * 2);
      context.fill();
      if (f >= 1) {
        // Ready: golden glow ring.
        context.strokeStyle = PALETTE.coin;
        context.lineWidth = 3;
        context.beginPath();
        context.arc(cx, cy + 10, 52, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  function drawWeed(cx, cy) {
    context.strokeStyle = PALETTE.weed;
    context.lineWidth = 4;
    for (const [dx, lean] of [[-16, -10], [-5, 4], [6, -6], [16, 8]]) {
      context.beginPath();
      context.moveTo(cx + dx, cy + 40);
      context.quadraticCurveTo(cx + dx + lean, cy + 10, cx + dx + lean * 2, cy - 14);
      context.stroke();
    }
  }

  function drawBeds(state, world) {
    for (let index = 0; index < state.beds.length; index += 1) {
      const bed = state.beds[index];
      const r = world.bedRect(index);
      const wet = bed.water > 0;
      context.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(r.x, r.y, r.w, r.h, 10);
      context.fill();
      // Furrows.
      context.strokeStyle = 'rgba(0,0,0,0.18)';
      context.lineWidth = 3;
      for (let fy = 1; fy <= 3; fy += 1) {
        context.beginPath();
        context.moveTo(r.x + 12, r.y + (r.h / 4) * fy);
        context.lineTo(r.x + r.w - 12, r.y + (r.h / 4) * fy);
        context.stroke();
      }
      if (bed.weed) drawWeed(r.x + r.w / 2, r.y + r.h / 2 - 10);
      else if (bed.crop >= 0) drawCrop(bed, r.x + r.w / 2, r.y + r.h / 2 - 20);
      if (wet && bed.crop >= 0) {
        // Water drops on a wet bed.
        context.fillStyle = PALETTE.water;
        for (const [dx, dy] of [[-40, -30], [30, -44], [52, 20], [-52, 30]]) {
          context.beginPath();
          context.arc(r.x + r.w / 2 + dx, r.y + r.h / 2 + dy, 4, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  }

  function drawCan(state) {
    const { x, y } = state.can;
    context.save();
    context.translate(x, y);
    context.rotate(-0.15);
    // Spout with drops when just watered.
    context.strokeStyle = '#9aa7b5';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(-18, -6);
    context.lineTo(-40, 6);
    context.stroke();
    context.fillStyle = '#7e8b9a';
    context.beginPath();
    context.arc(-42, 8, 5, 0, Math.PI * 2);
    context.fill();
    // Body.
    context.fillStyle = '#5b7d8c';
    roundRect(-20, -16, 44, 34, 8);
    context.fill();
    context.fillStyle = '#3f5a68';
    context.fillRect(-20, -16, 44, 8);
    // Handle.
    context.strokeStyle = '#5b7d8c';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(28, 2, 12, -Math.PI / 2, Math.PI / 2);
    context.stroke();
    if (state.drops > 0) {
      context.fillStyle = PALETTE.water;
      for (const [dx, dy] of [[-46, 18], [-38, 28], [-52, 30]]) {
        context.beginPath();
        context.arc(dx, dy, 3.5, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();
    text('WATERING CAN', x + 30, y + 26, 13, PALETTE.muted, 'left', false);
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center', false);
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.coin, 'center', true);
  }

  const TITLE_LINES = [
    'Plant seeds, water the beds, harvest before winter.',
    'Sunpetal is quick, Moonberry pays more, Emberoot pays',
    'best but sleeps through winter. Weeds choke growth — pull them.',
    'Watered beds grow much faster. A dry bed wilts in 25 seconds.',
    '',
  ];
  const PAUSED_LINES = ['The garden will wait for you.'];
  const OVER_LINES = ['', '', '', ''];

  /** Paint one frame: the garden, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, world) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawGrass(state);
    drawBeds(state, world);
    drawTopBar(state);
    drawSeedPanel(state);
    drawCalendar(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('FOUR SEASONS FARM', TITLE_LINES, 'Press Space or click to start the year');
      return;
    }
    drawCan(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      const total = state.harvested[0] + state.harvested[1] + state.harvested[2];
      OVER_LINES[0] = finalLabel(state.earned);
      OVER_LINES[1] = `COINS ${state.coins}  ·  HARVESTED ${total}  ·  SPENT $${state.spent}`;
      OVER_LINES[2] = `SUNPETAL ${state.harvested[0]}  ·  MOONBERRY ${state.harvested[1]}  ·  EMBEROOT ${state.harvested[2]}`;
      OVER_LINES[3] = bestLabel(best);
      drawPanel('The year is done', OVER_LINES, 'Press Space or click to farm again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
