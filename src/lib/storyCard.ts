import type { DoodleStroke, FrameColor } from '../types';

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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load.'));
    img.src = src;
  });
}

const MEMORY_THEME: Record<
  FrameColor,
  { bg1: string; bg2: string; bg3: string; frame: string; cover1: string; cover2: string; tape: string }
> = {
  cream: {
    bg1: '#FFE9EF',
    bg2: '#FFF8F2',
    bg3: '#EFEAFF',
    frame: '#FFFDF9',
    cover1: '#FFE5EC',
    cover2: '#ECE7FF',
    tape: 'rgba(247, 208, 221, 0.85)',
  },
  blush: {
    bg1: '#FFDCE7',
    bg2: '#FFF4F7',
    bg3: '#FFECE4',
    frame: '#FFF4F7',
    cover1: '#FFD4E0',
    cover2: '#FFF2EA',
    tape: 'rgba(245, 185, 205, 0.82)',
  },
  lavender: {
    bg1: '#E7DFFF',
    bg2: '#F8F5FF',
    bg3: '#FFE7F1',
    frame: '#F7F3FF',
    cover1: '#DFD6FF',
    cover2: '#FFE8F1',
    tape: 'rgba(206, 192, 248, 0.84)',
  },
  peach: {
    bg1: '#FFE5D3',
    bg2: '#FFF8F1',
    bg3: '#FFE6EF',
    frame: '#FFF7F0',
    cover1: '#FFE0CA',
    cover2: '#FFE4EC',
    tape: 'rgba(246, 204, 178, 0.85)',
  },
  mint: {
    bg1: '#D6F5E8',
    bg2: '#F3FCF8',
    bg3: '#F2EEFF',
    frame: '#F2FCF8',
    cover1: '#CCF1E2',
    cover2: '#EFEAFF',
    tape: 'rgba(176, 228, 207, 0.84)',
  },
};

export async function generateWyrStoryCard(opts: {
  category: string;
  optionA: string;
  optionB: string;
  myName: string;
  oppName: string;
  myChoice: 'A' | 'B';
  oppChoice: 'A' | 'B';
  matched: boolean;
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
  bg.addColorStop(0, '#FFE4EE');
  bg.addColorStop(0.5, '#FFF7F3');
  bg.addColorStop(1, '#ECE6FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Glowing pastel orbs
  const orbs = [
    { x: 160, y: 340, r: 240, c: 'rgba(255, 192, 214, 0.36)' },
    { x: 920, y: 500, r: 270, c: 'rgba(196, 180, 250, 0.35)' },
    { x: 240, y: 1500, r: 260, c: 'rgba(255, 220, 196, 0.36)' },
    { x: 860, y: 1380, r: 220, c: 'rgba(244, 190, 214, 0.28)' },
  ];
  for (const o of orbs) {
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fillStyle = o.c;
    ctx.fill();
  }

  drawHeaderBrand(ctx, W, true);

  // Main soft white card
  roundRectPath(ctx, 80, 360, W - 160, 1180, 68);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.shadowColor = 'rgba(176, 108, 134, 0.16)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(242, 210, 222, 0.9)';
  ctx.stroke();

  // Category pill
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  const catLabel = opts.category.toUpperCase();
  const catW = Math.max(220, ctx.measureText(catLabel).width + 72);
  roundRectPath(ctx, W / 2 - catW / 2, 430, catW, 56, 28);
  ctx.fillStyle = '#F3EEFF';
  ctx.fill();
  ctx.fillStyle = '#7A63C2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(catLabel, W / 2, 459);

  // Heading
  ctx.font = '700 66px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#34222E';
  ctx.fillText('Would You Rather…', W / 2, 558);

  // Verdict badge
  const verdictText = opts.matched ? "💕  IT'S A MATCH!" : '✨  OPPOSITES ATTRACT!';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  const vW = Math.max(460, ctx.measureText(verdictText).width + 96);
  const vGrad = ctx.createLinearGradient(W / 2 - vW / 2, 620, W / 2 + vW / 2, 696);
  if (opts.matched) {
    vGrad.addColorStop(0, '#E56B8A');
    vGrad.addColorStop(1, '#F28C82');
  } else {
    vGrad.addColorStop(0, '#9B89D9');
    vGrad.addColorStop(1, '#E56B8A');
  }
  roundRectPath(ctx, W / 2 - vW / 2, 622, vW, 74, 37);
  ctx.fillStyle = vGrad;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(verdictText, W / 2, 660);

  // Two Option Cards
  const options: { key: 'A' | 'B'; text: string; y: number }[] = [
    { key: 'A', text: opts.optionA, y: 760 },
    { key: 'B', text: opts.optionB, y: 1120 },
  ];

  const myShort = opts.myName.trim().split(' ')[0].slice(0, 14) || 'You';
  const oppShort = opts.oppName.trim().split(' ')[0].slice(0, 14) || 'Partner';

  for (const opt of options) {
    const mine = opts.myChoice === opt.key;
    const theirs = opts.oppChoice === opt.key;
    const cardX = 136;
    const cardW = W - 272;
    const cardH = 310;

    roundRectPath(ctx, cardX, opt.y, cardW, cardH, 42);
    if (mine && theirs) {
      ctx.fillStyle = '#FFF0F5';
      ctx.strokeStyle = '#E56B8A';
    } else if (mine) {
      ctx.fillStyle = '#FFF5F8';
      ctx.strokeStyle = '#ED96AC';
    } else if (theirs) {
      ctx.fillStyle = '#F4F0FF';
      ctx.strokeStyle = '#A896E2';
    } else {
      ctx.fillStyle = '#FFFCFD';
      ctx.strokeStyle = '#F2DCE3';
    }
    ctx.fill();
    ctx.lineWidth = mine || theirs ? 4 : 2.5;
    ctx.stroke();

    // Option letter badge (top-right)
    roundRectPath(ctx, cardX + cardW - 76, opt.y + 24, 52, 42, 21);
    ctx.fillStyle = '#FCEEF2';
    ctx.fill();
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#C94D6E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opt.key, cardX + cardW - 50, opt.y + 46);

    // Option text
    ctx.textAlign = 'left';
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#34222E';
    const lines = wrapText(ctx, opt.text, cardW - 140);
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, cardX + 42, opt.y + 92 + idx * 50);
    });

    // Picker pills
    let pillX = cardX + 42;
    const pillY = opt.y + cardH - 72;
    if (mine) {
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      const pw = Math.max(120, ctx.measureText(myShort).width + 52);
      roundRectPath(ctx, pillX, pillY, pw, 48, 24);
      ctx.fillStyle = '#E56B8A';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(myShort, pillX + pw / 2, pillY + 25);
      pillX += pw + 16;
    }
    if (theirs) {
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      const pw = Math.max(120, ctx.measureText(oppShort).width + 52);
      roundRectPath(ctx, pillX, pillY, pw, 48, 24);
      ctx.fillStyle = '#9B89D9';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(oppShort, pillX + pw / 2, pillY + 25);
    }
  }

  // Space name + cute subtitle
  ctx.textAlign = 'center';
  ctx.font = '600 46px "Caveat", cursive';
  ctx.fillStyle = '#6D4A5E';
  ctx.fillText(
    opts.matched ? 'Soulmates energy across the miles 💗' : 'Cute debate officially unlocked ✨',
    W / 2,
    1608
  );
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#9B7A8B';
  ctx.fillText(opts.spaceName, W / 2, 1666);

  drawFooterPill(ctx, W, true);
  return canvasToResult(canvas, 'closer-would-you-rather.png');
}

export async function generateMemoryStoryCard(opts: {
  caption: string;
  dateLabel: string;
  location: string;
  mood: string;
  frameColor: FrameColor;
  imageData: string;
  sticker: string;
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

  const theme = MEMORY_THEME[opts.frameColor] || MEMORY_THEME.cream;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.bg1);
  bg.addColorStop(0.5, theme.bg2);
  bg.addColorStop(1, theme.bg3);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft pastel orbs
  const orbs = [
    { x: 180, y: 320, r: 240, c: 'rgba(255, 255, 255, 0.45)' },
    { x: 920, y: 1460, r: 280, c: 'rgba(255, 255, 255, 0.4)' },
  ];
  for (const o of orbs) {
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fillStyle = o.c;
    ctx.fill();
  }

  drawHeaderBrand(ctx, W, true);

  // Slightly tilted Polaroid frame
  ctx.save();
  ctx.translate(W / 2, 955);
  ctx.rotate(-0.022);

  const pw = 860;
  const ph = 1020;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 34);
  ctx.fillStyle = theme.frame;
  ctx.shadowColor = 'rgba(130, 82, 102, 0.22)';
  ctx.shadowBlur = 55;
  ctx.shadowOffsetY = 26;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(240, 218, 226, 0.9)';
  ctx.stroke();

  // Washi tape strip
  ctx.save();
  ctx.translate(0, -ph / 2);
  ctx.rotate(0.038);
  roundRectPath(ctx, -125, -34, 250, 64, 10);
  ctx.fillStyle = theme.tape;
  ctx.fill();
  ctx.restore();

  // Photo box (780 x 610)
  const imgW = 780;
  const imgH = 610;
  const ix = -imgW / 2;
  const iy = -ph / 2 + 44;

  ctx.save();
  roundRectPath(ctx, ix, iy, imgW, imgH, 22);
  ctx.clip();

  let drewPhoto = false;
  if (opts.imageData) {
    try {
      const img = await loadImage(opts.imageData);
      const scale = Math.max(imgW / img.width, imgH / img.height);
      const sw = img.width * scale;
      const sh = img.height * scale;
      ctx.drawImage(img, ix + (imgW - sw) / 2, iy + (imgH - sh) / 2, sw, sh);
      drewPhoto = true;
    } catch {
      drewPhoto = false;
    }
  }

  if (!drewPhoto) {
    const coverGrad = ctx.createLinearGradient(ix, iy, ix + imgW, iy + imgH);
    coverGrad.addColorStop(0, theme.cover1);
    coverGrad.addColorStop(1, theme.cover2);
    ctx.fillStyle = coverGrad;
    ctx.fillRect(ix, iy, imgW, imgH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '180px sans-serif';
    ctx.fillText(opts.sticker || '💗', 0, iy + imgH / 2 - 36);

    if (opts.mood) {
      ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
      const mLabel = `✨  ${opts.mood}`;
      const mW = Math.max(200, ctx.measureText(mLabel).width + 64);
      roundRectPath(ctx, -mW / 2, iy + imgH / 2 + 100, mW, 56, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fill();
      ctx.fillStyle = '#6D5262';
      ctx.fillText(mLabel, 0, iy + imgH / 2 + 129);
    }
  }
  ctx.restore();

  // Caption (handwritten Caveat)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 58px "Caveat", cursive';
  ctx.fillStyle = '#34222E';
  const capLines = wrapText(ctx, opts.caption, imgW - 24).slice(0, 3);
  const capStartY = iy + imgH + (capLines.length === 1 ? 115 : capLines.length === 2 ? 86 : 64);
  capLines.forEach((ln, idx) => {
    ctx.fillText(ln, 0, capStartY + idx * 62);
  });

  // Bottom Polaroid metadata row
  const metaY = ph / 2 - 58;
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#8E7180';
  ctx.textAlign = 'left';
  ctx.fillText(opts.dateLabel, ix + 8, metaY);
  ctx.textAlign = 'right';
  ctx.fillText(`📍 ${opts.location}`, ix + imgW - 8, metaY);

  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#9B7A8B';
  ctx.fillText(`Saved in ${opts.spaceName}`, W / 2, 1612);

  drawFooterPill(ctx, W, true);
  return canvasToResult(canvas, 'closer-polaroid.png');
}
