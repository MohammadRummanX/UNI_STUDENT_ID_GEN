import { jsPDF } from 'jspdf';
import type { PdfLayoutMode, StudentCardData } from '../types/studentId';
import { encodeCode128B, generateQrMatrix } from './codes';
import { createGenericCrestDataUrl, formatCardDate } from './enrollment';

// CR-80 ID-1 standard card dimensions in millimeters
export const CR80_LONG_MM = 85.6;
export const CR80_SHORT_MM = 53.98;

// 406 DPI canvas dimensions
const LONG_PX = 1370;
const SHORT_PX = 864;

const BRONZE = '#B5945B';
const INK = '#181315';
const MUTED = '#5D5356';
const HAIRLINE = '#DDD6D0';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image asset: ${src.slice(0, 64)}`));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        let clipped = words.slice(i).join(' ');
        while (ctx.measureText(clipped).width > maxWidth && clipped.length > 3) {
          clipped = `${clipped.slice(0, -4)}…`;
        }
        lines.push(clipped);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom: number,
  offsetYPercent: number
): void {
  const iw = img.naturalWidth || img.width || 360;
  const ih = img.naturalHeight || img.height || 440;
  const targetRatio = dw / dh;
  const sourceRatio = iw / ih;

  let sw = iw;
  let sh = ih;
  if (sourceRatio > targetRatio) {
    sw = ih * targetRatio;
  } else {
    sh = iw / targetRatio;
  }

  const safeZoom = Math.max(1, Math.min(2, zoom || 1));
  sw /= safeZoom;
  sh /= safeZoom;

  const sx = Math.max(0, (iw - sw) / 2);
  const maxOffsetY = (ih - sh) / 2;
  const normalizedShift = Math.max(-1, Math.min(1, (offsetYPercent || 0) / 30));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) / 2 - normalizedShift * maxOffsetY));

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const iw = img.naturalWidth || img.width || 120;
  const ih = img.naturalHeight || img.height || 120;
  const scale = Math.min(dw / iw, dh / ih);
  const w = iw * scale;
  const h = ih * scale;
  ctx.drawImage(img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
}

function applyScannedCardEdge(cardCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const pad = 12;
  const out = document.createElement('canvas');
  out.width = cardCanvas.width + pad * 2;
  out.height = cardCanvas.height + pad * 2;
  const ctx = out.getContext('2d');
  if (!ctx) return cardCanvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, out.width, out.height);

  const r = 36;
  ctx.save();
  ctx.shadowColor = 'rgba(24, 19, 21, 0.12)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, pad, pad, cardCanvas.width, cardCanvas.height, r);
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardCanvas.width, cardCanvas.height, r);
  ctx.clip();
  ctx.drawImage(cardCanvas, pad, pad);
  ctx.restore();

  ctx.strokeStyle = '#CFC7BF';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, pad, pad, cardCanvas.width, cardCanvas.height, r);
  ctx.stroke();

  return out;
}

function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  studentId: string,
  boxX: number,
  boxY: number,
  boxW: number,
  targetQrPx: number
): number {
  const qrMatrix = generateQrMatrix(studentId || '24100421');
  const qrQuiet = 2;
  const totalMods = qrMatrix.length + qrQuiet * 2;
  const modPx = Math.max(3, Math.floor(targetQrPx / totalMods));
  const qrSize = totalMods * modPx;
  const pad = 12;
  const panelW = qrSize + pad * 2;
  const panelH = qrSize + pad * 2 + 26;
  const panelX = boxX + Math.round((boxW - panelW) / 2);

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, panelX, boxY, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  const ox = panelX + pad;
  const oy = boxY + pad;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(ox, oy, qrSize, qrSize);

  ctx.fillStyle = '#000000';
  for (let r = 0; r < qrMatrix.length; r++) {
    for (let c = 0; c < qrMatrix[r].length; c++) {
      if (qrMatrix[r][c]) {
        ctx.fillRect(ox + (c + qrQuiet) * modPx, oy + (r + qrQuiet) * modPx, modPx, modPx);
      }
    }
  }

  ctx.fillStyle = MUTED;
  ctx.textAlign = 'center';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('STUDENT ID QR', panelX + panelW / 2, oy + qrSize + 8);
  ctx.textAlign = 'left';

  return panelH;
}

function drawBarcodeOnCanvas(
  ctx: CanvasRenderingContext2D,
  studentId: string,
  centerX: number,
  topY: number,
  maxW: number,
  barH: number,
  labelSize: number
): void {
  const barcode = encodeCode128B(studentId || '24100421', 10);
  const modPx = Math.max(2, Math.floor(maxW / barcode.totalModules));
  const totalW = barcode.totalModules * modPx;
  const startX = Math.round(centerX - totalW / 2);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(startX, topY, totalW, barH);
  ctx.fillStyle = '#000000';
  for (const bar of barcode.bars) {
    ctx.fillRect(startX + bar.x * modPx, topY, bar.width * modPx, barH);
  }

  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = `600 ${labelSize}px "JetBrains Mono", monospace`;
  ctx.fillText(barcode.text, centerX, topY + barH + 10);
  ctx.textAlign = 'left';
}

export async function renderFrontCardCanvas(
  data: StudentCardData,
  options: { scannedEdge?: boolean } = {}
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const { university, design } = data;
  const isPortrait = design.orientation === 'portrait';
  const W = isPortrait ? SHORT_PX : LONG_PX;
  const H = isPortrait ? LONG_PX : SHORT_PX;
  const accent = design.accentColor || '#6F0D32';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context');

  const logoSrc = university.logoDataUrl || createGenericCrestDataUrl(university.shortName, accent);
  const [logoImg, studentImg] = await Promise.all([
    loadImage(logoSrc).catch(() => null),
    data.photoDataUrl ? loadImage(data.photoDataUrl).catch(() => null) : Promise.resolve(null),
  ]);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'top';

  const uniName = (university.name || 'University Name').toUpperCase();
  const uniSub = `${university.shortName ? `${university.shortName.toUpperCase()} · ` : ''}OFFICIAL STUDENT ID`;

  if (isPortrait) {
    // PORTRAIT FRONT
    if (design.template === 'minimal') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 26, H);
    } else if (design.template === 'classic') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, W, 20);
    }

    if (logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.04;
      drawContainImage(ctx, logoImg, W / 2 - 220, 600, 440, 440);
      ctx.restore();
    }

    // Header
    const headerH = 186;
    const padL = design.template === 'minimal' ? 68 : 50;
    if (design.template === 'modern') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, W, headerH);
      if (logoImg) {
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, padL, 38, 110, 110, 14);
        ctx.fill();
        drawContainImage(ctx, logoImg, padL + 8, 46, 94, 94);
      }
    } else if (logoImg) {
      drawContainImage(ctx, logoImg, padL, 42, 108, 108);
    }

    const textX = padL + 130;
    const textMaxW = W - textX - 46;
    ctx.fillStyle = design.template === 'modern' ? '#FFFFFF' : accent;
    ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    const uniLines = wrapTextLines(ctx, uniName, textMaxW, 2);
    let hy = uniLines.length > 1 ? 44 : 58;
    for (const line of uniLines) {
      ctx.fillText(line, textX, hy);
      hy += 38;
    }

    ctx.fillStyle = design.template === 'modern' ? 'rgba(255,255,255,0.85)' : MUTED;
    ctx.font = '600 18px "DM Sans", sans-serif';
    ctx.fillText(uniSub, textX, hy + 4);

    if (design.template === 'classic') {
      ctx.fillStyle = BRONZE;
      ctx.fillRect(padL, headerH - 4, W - padL - 50, 4);
    } else if (design.template === 'minimal') {
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(padL, headerH - 2, W - padL - 50, 2);
    }

    // Portrait Photo centered
    const photoW = 356;
    const photoH = 422;
    const contentLeft = design.template === 'minimal' ? 68 : 50;
    const contentW = W - contentLeft - 50;
    const photoX = contentLeft + Math.round((contentW - photoW) / 2);
    const photoY = 224;

    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
    ctx.clip();
    ctx.fillStyle = '#F2EFEA';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    if (studentImg) {
      drawCoverPhoto(ctx, studentImg, photoX, photoY, photoW, photoH, data.photoZoom, data.photoOffsetY);
    }
    ctx.restore();
    ctx.strokeStyle = '#CFC6BE';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
    ctx.stroke();

    // Name & Program centered
    const centerX = contentLeft + contentW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
    const nameLines = wrapTextLines(ctx, data.fullName || 'Student Full Name', contentW, 2);
    let ny = photoY + photoH + 38;
    for (const line of nameLines) {
      ctx.fillText(line, centerX, ny);
      ny += 48;
    }

    ny += 8;
    ctx.fillStyle = '#2A2225';
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    const progLines = wrapTextLines(ctx, data.program || 'Degree Program', contentW, 2);
    for (const line of progLines) {
      ctx.fillText(line, centerX, ny);
      ny += 32;
    }
    if (data.school) {
      ctx.fillStyle = MUTED;
      ctx.font = '500 19px "DM Sans", sans-serif';
      ctx.fillText(wrapTextLines(ctx, data.school, contentW, 1)[0], centerX, ny + 4);
    }
    ctx.textAlign = 'left';

    // Grid bottom
    const gridY = 986;
    ctx.strokeStyle = HAIRLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(contentLeft, gridY);
    ctx.lineTo(W - 50, gridY);
    ctx.stroke();

    const col1 = contentLeft;
    const col2 = contentLeft + contentW / 2 + 12;

    ctx.fillStyle = MUTED;
    ctx.font = '600 17px "DM Sans", sans-serif';
    ctx.fillText('STUDENT ID', col1, gridY + 24);
    ctx.fillText(data.bloodGroup ? 'BLOOD / TERM' : 'ACTIVE TERM', col2, gridY + 24);

    ctx.fillStyle = INK;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(data.studentId || '—', col1, gridY + 50);
    ctx.fillStyle = accent;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(`${data.bloodGroup ? `${data.bloodGroup} · ` : ''}${data.academicTerm || '—'}`, col2, gridY + 50);

    ctx.fillStyle = MUTED;
    ctx.font = '600 17px "DM Sans", sans-serif';
    ctx.fillText('ISSUE DATE', col1, gridY + 114);
    ctx.fillText('EXPIRATION', col2, gridY + 114);

    ctx.fillStyle = INK;
    ctx.font = '600 23px "JetBrains Mono", monospace';
    ctx.fillText(formatCardDate(data.issueDate), col1, gridY + 140);
    ctx.fillStyle = accent;
    ctx.font = '700 23px "JetBrains Mono", monospace';
    ctx.fillText(formatCardDate(data.expirationDate), col2, gridY + 140);

    // Footer
    const footerY = H - 76;
    if (design.template === 'minimal') {
      ctx.fillStyle = '#F7F4F1';
      ctx.fillRect(26, footerY, W - 26, 76);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(26, footerY, W - 26, 2);
      ctx.fillStyle = '#3B3235';
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(0, footerY, W, 76);
      ctx.fillStyle = '#FFFFFF';
    }
    ctx.font = '500 19px "DM Sans", sans-serif';
    ctx.fillText(
      wrapTextLines(ctx, university.website || university.email || 'Official Student ID', contentW - 150, 1)[0],
      contentLeft,
      footerY + 25
    );
    ctx.textAlign = 'right';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText(data.academicYear || 'ACTIVE', W - 50, footerY + 25);
    ctx.textAlign = 'left';

    return options.scannedEdge ? applyScannedCardEdge(canvas) : canvas;
  }

  // LANDSCAPE FRONT
  if (design.template === 'minimal') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 28, H);
  } else if (design.template === 'classic') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, 18);
  }

  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.045;
    drawContainImage(ctx, logoImg, W - 520, 210, 450, 450);
    ctx.restore();
  }

  const headerBottom = 184;
  const leftPad = design.template === 'minimal' ? 74 : 54;
  if (design.template === 'modern') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, headerBottom);
    if (logoImg) {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, leftPad, 34, 118, 118, 14);
      ctx.fill();
      drawContainImage(ctx, logoImg, leftPad + 10, 44, 98, 98);
    }
  } else if (logoImg) {
    drawContainImage(ctx, logoImg, leftPad, 38, 118, 118);
  }

  const hTextX = leftPad + 140;
  ctx.fillStyle = design.template === 'modern' ? '#FFFFFF' : accent;
  ctx.font = '800 37px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(wrapTextLines(ctx, uniName, W - hTextX - 280, 1)[0], hTextX, 50);

  ctx.fillStyle = design.template === 'modern' ? 'rgba(255,255,255,0.85)' : MUTED;
  ctx.font = '600 20px "DM Sans", sans-serif';
  ctx.fillText(uniSub, hTextX, 102);

  ctx.textAlign = 'right';
  ctx.fillStyle = design.template === 'modern' ? 'rgba(255,255,255,0.8)' : MUTED;
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.fillText('ACTIVE TERM', W - 56, 54);
  ctx.fillStyle = design.template === 'modern' ? '#FFFFFF' : accent;
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText((data.academicTerm || 'Fall 2026').toUpperCase(), W - 56, 84);
  ctx.textAlign = 'left';

  if (design.template === 'classic') {
    ctx.fillStyle = BRONZE;
    ctx.fillRect(leftPad, headerBottom - 4, W - leftPad - 54, 4);
  } else if (design.template === 'minimal') {
    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(leftPad, headerBottom - 2, W - leftPad - 54, 2);
  }

  const photoX = leftPad;
  const photoY = 218;
  const photoW = 326;
  const photoH = 392;

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
  ctx.clip();
  ctx.fillStyle = '#F2EFEA';
  ctx.fillRect(photoX, photoY, photoW, photoH);
  if (studentImg) {
    drawCoverPhoto(ctx, studentImg, photoX, photoY, photoW, photoH, data.photoZoom, data.photoOffsetY);
  }
  ctx.restore();

  ctx.strokeStyle = '#CFC6BE';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
  ctx.stroke();

  const metaBoxY = photoY + photoH + 22;
  ctx.fillStyle = '#F7F4F1';
  drawRoundedRect(ctx, photoX, metaBoxY, photoW, 114, 12);
  ctx.fill();
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.fillText('STUDENT ID', photoX + 20, metaBoxY + 18);
  if (data.bloodGroup) ctx.fillText('BLOOD', photoX + 226, metaBoxY + 18);

  ctx.fillStyle = INK;
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(data.studentId || '—', photoX + 20, metaBoxY + 50);

  if (data.bloodGroup) {
    ctx.fillStyle = accent;
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.fillText(data.bloodGroup, photoX + 226, metaBoxY + 50);
  }

  const infoX = leftPad + 370;
  const infoMaxW = W - infoX - 56;

  ctx.fillStyle = MUTED;
  ctx.font = '600 19px "DM Sans", sans-serif';
  ctx.fillText('STUDENT FULL NAME', infoX, 222);

  ctx.fillStyle = INK;
  ctx.font = '800 45px "Plus Jakarta Sans", sans-serif';
  const nameLines = wrapTextLines(ctx, data.fullName || 'Student Full Name', infoMaxW, 2);
  let cursorY = 254;
  for (const line of nameLines) {
    ctx.fillText(line, infoX, cursorY);
    cursorY += 52;
  }

  cursorY += 16;
  ctx.fillStyle = MUTED;
  ctx.font = '600 19px "DM Sans", sans-serif';
  ctx.fillText('PROGRAM & DEPARTMENT', infoX, cursorY);
  cursorY += 28;

  ctx.fillStyle = '#2A2225';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  const progLines = wrapTextLines(ctx, data.program || 'Degree Program', infoMaxW, 2);
  for (const line of progLines) {
    ctx.fillText(line, infoX, cursorY);
    cursorY += 34;
  }

  if (data.school) {
    ctx.fillStyle = MUTED;
    ctx.font = '500 21px "DM Sans", sans-serif';
    ctx.fillText(wrapTextLines(ctx, data.school, infoMaxW, 1)[0], infoX, cursorY + 4);
  }

  const gridY = 548;
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(infoX, gridY);
  ctx.lineTo(W - 56, gridY);
  ctx.stroke();

  const col1X = infoX;
  const col2X = infoX + 430;

  ctx.fillStyle = MUTED;
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.fillText('ACADEMIC YEAR', col1X, gridY + 22);
  ctx.fillText('TERM', col2X, gridY + 22);

  ctx.fillStyle = INK;
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText(data.academicYear || '—', col1X, gridY + 50);
  ctx.fillText(data.academicTerm || '—', col2X, gridY + 50);

  ctx.fillStyle = MUTED;
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.fillText('ISSUE DATE', col1X, gridY + 106);
  ctx.fillText('EXPIRATION DATE', col2X, gridY + 106);

  ctx.fillStyle = INK;
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText(formatCardDate(data.issueDate), col1X, gridY + 134);

  ctx.fillStyle = accent;
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(formatCardDate(data.expirationDate), col2X, gridY + 134);

  // Footer
  const footerY = H - 74;
  if (design.template === 'minimal') {
    ctx.fillStyle = '#F7F4F1';
    ctx.fillRect(28, footerY, W - 28, 74);
    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(28, footerY, W - 28, 2);
    ctx.fillStyle = '#3B3235';
  } else {
    ctx.fillStyle = accent;
    ctx.fillRect(0, footerY, W, 74);
    ctx.fillStyle = '#FFFFFF';
  }

  ctx.font = '500 21px "DM Sans", sans-serif';
  ctx.fillText(
    university.website || university.email || university.name,
    leftPad,
    footerY + 24
  );
  ctx.textAlign = 'right';
  ctx.font = '600 21px "DM Sans", sans-serif';
  ctx.fillText('PROOF OF CURRENT ENROLLMENT', W - 56, footerY + 24);
  ctx.textAlign = 'left';

  return options.scannedEdge ? applyScannedCardEdge(canvas) : canvas;
}

export async function renderBackCardCanvas(
  data: StudentCardData,
  options: { scannedEdge?: boolean } = {}
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const { university, design } = data;
  const isPortrait = design.orientation === 'portrait';
  const W = isPortrait ? SHORT_PX : LONG_PX;
  const H = isPortrait ? LONG_PX : SHORT_PX;
  const accent = design.accentColor || '#6F0D32';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context');

  const logoSrc = university.logoDataUrl || createGenericCrestDataUrl(university.shortName, accent);
  const logoImg = await loadImage(logoSrc).catch(() => null);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'top';

  const contactLine = [university.phone, university.email, university.website]
    .filter((v) => v && v.trim())
    .join(' · ');

  if (isPortrait) {
    // PORTRAIT BACK
    if (design.template === 'minimal') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 26, H);
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, W, 20);
      ctx.fillRect(0, H - 20, W, 20);
    }

    const leftPad = design.template === 'minimal' ? 68 : 50;
    const contentW = W - leftPad - 50;

    if (logoImg) {
      drawContainImage(ctx, logoImg, leftPad, 52, 86, 86);
    }
    ctx.fillStyle = accent;
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(wrapTextLines(ctx, university.name || 'University Name', contentW - 106, 1)[0], leftPad + 104, 58);

    ctx.fillStyle = MUTED;
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(`ID ${data.studentId || '—'}`, leftPad + 104, 94);

    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(leftPad, 160, contentW, 2);

    // Notice
    let y = 186;
    ctx.fillStyle = '#2A2225';
    ctx.font = '500 20px "DM Sans", sans-serif';
    const notice = `This card certifies that the holder is a currently enrolled student of ${
      university.name || 'this institution'
    } for the indicated term. If found, please return to the Student Services or Registrar office.`;
    for (const line of wrapTextLines(ctx, notice, contentW, 4)) {
      ctx.fillText(line, leftPad, y);
      y += 28;
    }

    // Address & Contact
    y += 18;
    ctx.fillStyle = MUTED;
    ctx.font = '700 17px "DM Sans", sans-serif';
    ctx.fillText('CAMPUS ADDRESS & CONTACT', leftPad, y);
    y += 26;

    if (university.address) {
      ctx.fillStyle = INK;
      ctx.font = '500 19px "DM Sans", sans-serif';
      for (const line of wrapTextLines(ctx, university.address, contentW, 2)) {
        ctx.fillText(line, leftPad, y);
        y += 26;
      }
    }
    if (contactLine) {
      ctx.fillStyle = accent;
      ctx.font = '500 17px "JetBrains Mono", monospace';
      for (const line of wrapTextLines(ctx, contactLine, contentW, 2)) {
        ctx.fillText(line, leftPad, y + 2);
        y += 24;
      }
    }

    // Summary Box
    const sumY = 532;
    ctx.fillStyle = '#F7F4F1';
    drawRoundedRect(ctx, leftPad, sumY, contentW, 146, 12);
    ctx.fill();
    ctx.strokeStyle = HAIRLINE;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = MUTED;
    ctx.font = '600 16px "DM Sans", sans-serif';
    ctx.fillText('TERM / YEAR', leftPad + 22, sumY + 18);
    ctx.fillText('VALID THRU', leftPad + contentW / 2 + 10, sumY + 18);

    ctx.fillStyle = INK;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(data.academicTerm || '—', leftPad + 22, sumY + 44);
    ctx.fillStyle = accent;
    ctx.fillText(formatCardDate(data.expirationDate), leftPad + contentW / 2 + 10, sumY + 44);

    ctx.strokeStyle = HAIRLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leftPad + 18, sumY + 86);
    ctx.lineTo(leftPad + contentW - 18, sumY + 86);
    ctx.stroke();

    ctx.fillStyle = MUTED;
    ctx.font = '500 17px "DM Sans", sans-serif';
    ctx.fillText(
      `Issued: ${formatCardDate(data.issueDate)} · Emergency: ${data.emergencyPhone || '—'}`,
      leftPad + 22,
      sumY + 104
    );

    if (design.showQrCode) {
      drawQrOnCanvas(ctx, data.studentId, leftPad, 728, contentW, 210);
    }

    if (design.showBarcode) {
      const bTop = design.showQrCode ? 1028 : 820;
      ctx.strokeStyle = HAIRLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftPad, bTop - 20);
      ctx.lineTo(W - 50, bTop - 20);
      ctx.stroke();
      drawBarcodeOnCanvas(ctx, data.studentId, leftPad + contentW / 2, bTop, contentW - 40, 84, 21);
    }

    ctx.strokeStyle = '#9E9396';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leftPad + 110, H - 102);
    ctx.lineTo(W - 160, H - 102);
    ctx.stroke();

    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    ctx.font = '600 17px "DM Sans", sans-serif';
    ctx.fillText(
      `Authorized Registrar, ${university.shortName || 'University'}`,
      leftPad + contentW / 2,
      H - 88
    );
    ctx.textAlign = 'left';

    return options.scannedEdge ? applyScannedCardEdge(canvas) : canvas;
  }

  // LANDSCAPE BACK
  if (design.template === 'minimal') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 28, H);
  } else {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H - 18, W, 18);
  }

  const leftPad = design.template === 'minimal' ? 74 : 56;
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.04;
    drawContainImage(ctx, logoImg, 260, 210, 420, 420);
    ctx.restore();
    drawContainImage(ctx, logoImg, leftPad, 40, 96, 96);
  }

  ctx.fillStyle = accent;
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    wrapTextLines(ctx, uniNameForBack(university.name), 640, 1)[0],
    leftPad + 116,
    52
  );
  if (university.shortName) {
    ctx.fillStyle = MUTED;
    ctx.font = '600 17px "DM Sans", sans-serif';
    ctx.fillText(`${university.shortName.toUpperCase()} · CREDENTIAL VERIFICATION`, leftPad + 116, 92);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OFFICIAL STUDENT CARD', W - 56, 54);
  ctx.fillStyle = MUTED;
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(`ID ${data.studentId || '—'}`, W - 56, 88);
  ctx.textAlign = 'left';

  ctx.fillStyle = BRONZE;
  ctx.fillRect(leftPad, 160, W - leftPad - 56, 4);

  const leftW = 805;
  ctx.fillStyle = '#2A2225';
  ctx.font = '500 21px "DM Sans", sans-serif';
  const notice = `This card certifies that the bearer is a currently enrolled student at ${
    university.name || 'the university'
  } for the stated academic period. It remains institutional property and must be returned if found.`;
  let y = 194;
  for (const line of wrapTextLines(ctx, notice, leftW, 3)) {
    ctx.fillText(line, leftPad, y);
    y += 30;
  }

  y += 18;
  ctx.fillStyle = MUTED;
  ctx.font = '700 17px "DM Sans", sans-serif';
  ctx.fillText('INSTITUTION ADDRESS & CONTACT', leftPad, y);
  y += 26;

  if (university.address) {
    ctx.fillStyle = INK;
    ctx.font = '500 20px "DM Sans", sans-serif';
    for (const line of wrapTextLines(ctx, university.address, leftW, 2)) {
      ctx.fillText(line, leftPad, y);
      y += 28;
    }
  }
  if (contactLine) {
    ctx.fillStyle = accent;
    ctx.font = '500 19px "JetBrains Mono", monospace';
    ctx.fillText(wrapTextLines(ctx, contactLine, leftW, 1)[0], leftPad, y + 2);
  }

  const summaryY = 468;
  ctx.fillStyle = '#F7F4F1';
  drawRoundedRect(ctx, leftPad, summaryY, leftW, 146, 12);
  ctx.fill();
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  const sCol1 = leftPad + 24;
  const sCol2 = leftPad + 305;
  const sCol3 = leftPad + 575;

  ctx.fillStyle = MUTED;
  ctx.font = '600 16px "DM Sans", sans-serif';
  ctx.fillText('ENROLLMENT TERM', sCol1, summaryY + 18);
  ctx.fillText('ISSUE DATE', sCol2, summaryY + 18);
  ctx.fillText('EXPIRATION DATE', sCol3, summaryY + 18);

  ctx.fillStyle = INK;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`${data.academicTerm || '—'}`, sCol1, summaryY + 44);
  ctx.fillText(formatCardDate(data.issueDate), sCol2, summaryY + 44);
  ctx.fillStyle = accent;
  ctx.fillText(formatCardDate(data.expirationDate), sCol3, summaryY + 44);

  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftPad + 20, summaryY + 86);
  ctx.lineTo(leftPad + leftW - 20, summaryY + 86);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = '500 18px "DM Sans", sans-serif';
  ctx.fillText(
    `DOB: ${formatCardDate(data.dateOfBirth)}   ·   Emergency: ${data.emergencyPhone || '—'}`,
    sCol1,
    summaryY + 104
  );

  // Right column
  const rightX = 934;
  const panelW = W - rightX - 56;
  if (design.showQrCode) {
    drawQrOnCanvas(ctx, data.studentId, rightX, 194, panelW, 240);
  } else {
    ctx.strokeStyle = HAIRLINE;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, rightX + 20, 210, panelW - 40, 230, 12);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    ctx.font = '600 18px "DM Sans", sans-serif';
    ctx.fillText(
      `${university.shortName || 'OFFICIAL'} · ${data.academicYear || 'CURRENT'}`,
      rightX + panelW / 2,
      316
    );
    ctx.textAlign = 'left';
  }

  const sigY = 532;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rightX + 54, sigY + 18);
  ctx.bezierCurveTo(rightX + 95, sigY - 22, rightX + 125, sigY + 34, rightX + 165, sigY + 6);
  ctx.bezierCurveTo(rightX + 195, sigY - 12, rightX + 230, sigY + 26, rightX + 290, sigY + 4);
  ctx.stroke();

  ctx.strokeStyle = '#9E9396';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rightX + 34, sigY + 38);
  ctx.lineTo(rightX + panelW - 34, sigY + 38);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.textAlign = 'center';
  ctx.font = '600 17px "DM Sans", sans-serif';
  ctx.fillText(
    `Registrar, ${university.shortName || university.name || 'University'}`,
    rightX + panelW / 2,
    sigY + 50
  );
  ctx.textAlign = 'left';

  if (design.showBarcode) {
    const barcodeTop = 656;
    ctx.strokeStyle = HAIRLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftPad, barcodeTop - 16);
    ctx.lineTo(W - 56, barcodeTop - 16);
    ctx.stroke();
    drawBarcodeOnCanvas(ctx, data.studentId, W / 2, barcodeTop, 820, 84, 22);
  }

  return options.scannedEdge ? applyScannedCardEdge(canvas) : canvas;
}

function uniNameForBack(name: string): string {
  return (name || 'University Name').toUpperCase();
}

export async function generateStudentIdPdfBlob(
  data: StudentCardData,
  layout: PdfLayoutMode = 'a4-sheet'
): Promise<Blob> {
  const isSheet = layout === 'a4-sheet';
  const isPortrait = data.design.orientation === 'portrait';
  const cardW = isPortrait ? CR80_SHORT_MM : CR80_LONG_MM;
  const cardH = isPortrait ? CR80_LONG_MM : CR80_SHORT_MM;

  const [frontCanvas, backCanvas] = await Promise.all([
    renderFrontCardCanvas(data, { scannedEdge: isSheet }),
    renderBackCardCanvas(data, { scannedEdge: isSheet }),
  ]);

  const frontDataUrl = frontCanvas.toDataURL('image/png', 1.0);
  const backDataUrl = backCanvas.toDataURL('image/png', 1.0);

  if (layout === 'two-page-card') {
    const doc = new jsPDF({
      orientation: isPortrait ? 'portrait' : 'landscape',
      unit: 'mm',
      format: [cardW, cardH],
    });
    doc.addImage(frontDataUrl, 'PNG', 0, 0, cardW, cardH, undefined, 'FAST');
    doc.addPage([cardW, cardH], isPortrait ? 'portrait' : 'landscape');
    doc.addImage(backDataUrl, 'PNG', 0, 0, cardW, cardH, undefined, 'FAST');
    return doc.output('blob');
  }

  // A4 paper containing ONLY the scanned Front and Back sides — no text, no lines, no markings
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const baseW = isPortrait ? SHORT_PX : LONG_PX;
  const padMm = (12 / baseW) * cardW;
  const imgW = cardW + padMm * 2;
  const imgH = cardH + padMm * 2;
  const pageWidth = 210;
  const pageHeight = 297;

  if (isPortrait) {
    // Side-by-side centered on A4 paper
    const gapMm = 20;
    const totalW = imgW * 2 + gapMm;
    const startX = (pageWidth - totalW) / 2;
    const centerY = (pageHeight - imgH) / 2;
    doc.addImage(frontDataUrl, 'PNG', startX, centerY, imgW, imgH, undefined, 'FAST');
    doc.addImage(backDataUrl, 'PNG', startX + imgW + gapMm, centerY, imgW, imgH, undefined, 'FAST');
  } else {
    // Stacked vertically centered on A4 paper
    const gapMm = 20;
    const totalH = imgH * 2 + gapMm;
    const centerX = (pageWidth - imgW) / 2;
    const frontY = (pageHeight - totalH) / 2;
    const backY = frontY + imgH + gapMm;
    doc.addImage(frontDataUrl, 'PNG', centerX, frontY, imgW, imgH, undefined, 'FAST');
    doc.addImage(backDataUrl, 'PNG', centerX, backY, imgW, imgH, undefined, 'FAST');
  }

  return doc.output('blob');
}

export function buildPdfFilename(data: StudentCardData): string {
  const safeUni = (data.university.shortName || data.university.name || 'uni')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const safeId = (data.studentId || 'student').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeName = (data.fullName || 'card')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${safeUni || 'id'}-${safeId}-${safeName || 'card'}.pdf`;
}
