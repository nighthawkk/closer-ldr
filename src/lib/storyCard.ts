import type { DoodleStroke } from '../types';

export interface StoryCardResult {
  dataUrl: string;
  blob: Blob;
  filename: string;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function drawFooterPill(ctx: CanvasRenderingContext2D, width: number, darkText: boolean) {
  const label = 'closer-ldr-app.cloud.run';
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
  const tw = ctx.measureText(label).width;
  const pw = tw + 80;
  const ph = 74;
  const px = (width - pw) / 2;
  const py = 1740;

  roundRectPath(ctx, px, py, pw, ph, 37);
  ctx.fillStyle = darkText ? 'rgba(255, 255, 255, 0.82)' : 'rgba(255, 255, 255, 0.24)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darkText ? 'rgba(229, 107, 138, 0.22)' : 'rgba(255, 255, 255, 0.45)';
  ctx.stroke();

  ctx.fillStyle = darkText ? '#8E4A62' : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, width / 2, py + ph / 2 + 1);
}

function drawHeaderBrand(ctx: CanvasRenderingContext2D, width: number, darkText: boolean) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 44px "Fraunces", Georgia, serif';
  ctx.fillStyle = darkText ? '#34222E' : '#FFFFFF';
  ctx.fillText('Closer', width / 2, 165);

  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = darkText ? '#8A6B7B' : 'rgba(255, 255, 255, 0.88)';
  ctx.fillText('Together across the miles', width / 2, 218);
}

async function ensureFontsLoaded() {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }
}

function canvasToResult(canvas: HTMLCanvasElement, filename: string): Promise<StoryCardResult> {
  const dataUrl = canvas.toDataURL('image/png');
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('Could not export story card.'));
      resolve({ dataUrl, blob, filename });
    }, 'image/png');
  });
}

export async function generateLastHugStoryCard(opts: {
  days: number;
  hours: number;
  minutes: number;
  dateFormatted: string;
  note: string;
  cityA: string;
  cityB: string;
  spaceName: string;
}): Promise<StoryCardResult> {
  await ensureFontsLoaded();
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  // Soft pastel lavender-blush-cream background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFE8F0');
  bg.addColorStop(0.5, '#FFF8F3');
  bg.addColorStop(1, '#EEE9FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft glowing decorative circles
  const orbs = [
    { x: 180, y: 310, r: 220, c: 'rgba(255, 198, 216, 0.35)' },
    { x: 920, y: 580, r: 260, c: 'rgba(205, 192, 252, 0.32)' },
    { x: 220, y: 1520, r: 280, c: 'rgba(255, 224, 200, 0.34)' },
    { x: 880, y: 1420, r: 200, c: 'rgba(248, 200, 218, 0.28)' },
  ];
  for (const o of orbs) {
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fillStyle = o.c;
    ctx.fill();
  }

  drawHeaderBrand(ctx, W, true);

  // Center soft card
  roundRectPath(ctx, 84, 430, W - 168, 1020, 68);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.shadowColor = 'rgba(180, 112, 134, 0.16)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(244, 212, 223, 0.9)';
  ctx.stroke();

  // Badge
  roundRectPath(ctx, W / 2 - 190, 520, 380, 68, 34);
  ctx.fillStyle = '#F4F0FF';
  ctx.fill();
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#7A63C2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🫂  OUR LAST HUG', W / 2, 555);

  // Huge days figure
  ctx.font = '700 210px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#34222E';
  ctx.fillText(String(opts.days), W / 2, 755);

  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#C94D6E';
  ctx.fillText(opts.days === 1 ? 'DAY AGO' : 'DAYS AGO', W / 2, 875);

  // Hrs / Min pills
  const subY = 950;
  const subBoxes = [
    { val: String(opts.hours).padStart(2, '0'), lbl: 'HOURS' },
    { val: String(opts.minutes).padStart(2, '0'), lbl: 'MINUTES' },
  ];
  subBoxes.forEach((b, idx) => {
    const bx = W / 2 - 220 + idx * 240;
    roundRectPath(ctx, bx, subY, 200, 128, 32);
    ctx.fillStyle = '#FFF3F6';
    ctx.fill();
    ctx.font = '700 54px "Fraunces", Georgia, serif';
    ctx.fillStyle = '#34222E';
    ctx.fillText(b.val, bx + 100, subY + 52);
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#9B7A8B';
    ctx.fillText(b.lbl, bx + 100, subY + 96);
  });

  // Since date
  if (opts.dateFormatted) {
    ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#8C6D7E';
    ctx.fillText(`Since ${opts.dateFormatted}`, W / 2, 1145);
  }

  // Note quote
  if (opts.note) {
    ctx.font = '600 54px "Caveat", cursive';
    ctx.fillStyle = '#533948';
    const lines = wrapText(ctx, `“${opts.note}”`, W - 280);
    lines.forEach((ln, i) => {
      ctx.fillText(ln, W / 2, 1235 + i * 58);
    });
  }

  // City pair
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#7C6372';
  ctx.fillText(`${opts.cityA}   💗   ${opts.cityB}`, W / 2, 1555);
  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#A08292';
  ctx.fillText(opts.spaceName, W / 2, 1612);

  drawFooterPill(ctx, W, true);
  return canvasToResult(canvas, 'closer-last-hug.png');
}

export async function generateCountdownStoryCard(opts: {
  title: string;
  daysTogether: number;
  hasDate: boolean;
  days: number;
  hours: number;
  minutes: number;
  cityA: string;
  cityB: string;
}): Promise<StoryCardResult> {
  await ensureFontsLoaded();
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  // Rose-coral gradient background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#E56B8A');
  bg.addColorStop(0.55, '#EC7D88');
  bg.addColorStop(1, '#F5A08B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft white glow circles
  ctx.beginPath();
  ctx.arc(880, 320, 260, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(160, 1480, 310, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 232, 204, 0.2)';
  ctx.fill();

  drawHeaderBrand(ctx, W, false);

  // Days together badge
  roundRectPath(ctx, W / 2 - 220, 470, 440, 72, 36);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fill();
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`✨  ${opts.daysTogether} DAYS TOGETHER`, W / 2, 507);

  // Title
  ctx.font = '700 84px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#FFFFFF';
  const titleLines = wrapText(ctx, opts.title, W - 180);
  titleLines.forEach((ln, idx) => {
    ctx.fillText(ln, W / 2, 650 + idx * 96);
  });

  if (opts.hasDate) {
    // 3 frosted tiles
    const y = 860;
    const boxes = [
      { val: String(opts.days), lbl: opts.days === 1 ? 'DAY' : 'DAYS' },
      { val: String(opts.hours).padStart(2, '0'), lbl: 'HOURS' },
      { val: String(opts.minutes).padStart(2, '0'), lbl: 'MIN' },
    ];
    boxes.forEach((b, idx) => {
      const bx = 92 + idx * 308;
      roundRectPath(ctx, bx, y, 280, 260, 44);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.stroke();

      ctx.font = '700 108px "Fraunces", Georgia, serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(b.val, bx + 140, y + 115);
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillText(b.lbl, bx + 140, y + 195);
    });
  } else {
    roundRectPath(ctx, 110, 880, W - 220, 240, 48);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
    ctx.font = '600 66px "Caveat", cursive';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Next meetup soon, my love ✨', W / 2, 1000);
  }

  // Flight arc line
  const arcY = 1320;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.moveTo(190, arcY);
  ctx.quadraticCurveTo(W / 2, arcY - 120, W - 190, arcY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center plane circle
  ctx.beginPath();
  ctx.arc(W / 2, arcY - 60, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.font = '48px sans-serif';
  ctx.fillText('✈️', W / 2, arcY - 56);

  ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText(opts.cityA, 120, arcY + 75);
  ctx.textAlign = 'right';
  ctx.fillText(opts.cityB, W - 120, arcY + 75);
  ctx.textAlign = 'center';

  ctx.font = '600 50px "Caveat", cursive';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.fillText('Worth every single mile between us 💗', W / 2, 1555);

  drawFooterPill(ctx, W, false);
  return canvasToResult(canvas, 'closer-countdown.png');
}

export async function generateDoodleStoryCard(opts: {
  strokes: DoodleStroke[];
  spaceName: string;
}): Promise<StoryCardResult> {
  await ensureFontsLoaded();
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FCE4EC');
  bg.addColorStop(0.5, '#FFF8F4');
  bg.addColorStop(1, '#EBE6FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawHeaderBrand(ctx, W, true);

  // Cute slightly tilted Polaroid frame
  ctx.save();
  ctx.translate(W / 2, 955);
  ctx.rotate(-0.025);

  const pw = 860;
  const ph = 1040;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(130, 82, 102, 0.22)';
  ctx.shadowBlur = 55;
  ctx.shadowOffsetY = 26;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Washi tape strip
  ctx.save();
  ctx.translate(0, -ph / 2);
  ctx.rotate(0.035);
  roundRectPath(ctx, -120, -32, 240, 62, 10);
  ctx.fillStyle = 'rgba(247, 204, 218, 0.85)';
  ctx.fill();
  ctx.restore();

  // Inner square dot-grid canvas
  const side = 780;
  const sx = -side / 2;
  const sy = -ph / 2 + 44;
  roundRectPath(ctx, sx, sy, side, side, 22);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.strokeStyle = '#F2D6DE';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  roundRectPath(ctx, sx, sy, side, side, 22);
  ctx.clip();

  // Subtle dot grid
  ctx.fillStyle = '#F2DCE3';
  for (let gx = sx + 26; gx < sx + side; gx += 36) {
    for (let gy = sy + 26; gy < sy + side; gy += 36) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw strokes
  const scale = side / 600;
  for (const s of opts.strokes) {
    if (!s.points || s.points.length === 0) continue;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = Math.max(3, s.size * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + s.points[0].x * side, sy + s.points[0].y * side);
    if (s.points.length === 1) {
      ctx.lineTo(sx + s.points[0].x * side + 0.5, sy + s.points[0].y * side + 0.5);
    } else {
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(sx + s.points[i].x * side, sy + s.points[i].y * side);
      }
    }
    ctx.stroke();
  }

  if (opts.strokes.length === 0) {
    ctx.font = '600 52px "Caveat", cursive';
    ctx.fillStyle = '#C99BAF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Draw something sweet together 💕', 0, sy + side / 2);
  }
  ctx.restore();

  // Caption under Polaroid
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 56px "Caveat", cursive';
  ctx.fillStyle = '#34222E';
  ctx.fillText('Doodled live across the miles 💗', 0, sy + side + 76);

  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#9B7A8B';
  ctx.fillText(opts.spaceName, 0, sy + side + 132);

  ctx.restore();

  drawFooterPill(ctx, W, true);
  return canvasToResult(canvas, 'closer-doodle.png');
}
