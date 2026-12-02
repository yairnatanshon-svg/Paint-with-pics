import {
  BrushStyle,
  CanvasPaper,
  FilmFilter,
  PaintedStamp,
  TimeLayer,
} from '../types/studio';

export const CANVAS_WIDTH = 1600;
export const CANVAS_HEIGHT = 1000;

export const PAPER_COLORS: Record<CanvasPaper, { bg: string; label: string; dot: string }> = {
  darkroom: { bg: '#0C0C0E', label: 'חדר חושך', dot: '#18181B' },
  archival: { bg: '#F2EFE8', label: 'נייר ארכיון', dot: '#E6E0D3' },
  gallery: { bg: '#FAFAFA', label: 'גלריה לבנה', dot: '#FFFFFF' },
};

export function getCanvasFilterString(filter: FilmFilter): string {
  switch (filter) {
    case 'warm':
      return 'sepia(0.24) saturate(1.18) contrast(1.06) brightness(1.02)';
    case 'noir':
      return 'grayscale(1) contrast(1.22) brightness(0.96)';
    case 'sepia':
      return 'sepia(0.68) contrast(0.95) brightness(0.98) saturate(0.85)';
    case 'original':
    default:
      return 'none';
  }
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = dw / Math.max(1, dh);

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawRoundedRect(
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

export interface DrawStampParams {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  style: BrushStyle;
  filter: FilmFilter;
  frameNumber: number;
}

export function drawMemoryStamp(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  params: DrawStampParams
) {
  const { x, y, width, height, rotation, opacity, style, filter, frameNumber } = params;

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity));
  ctx.translate(x, y);
  ctx.rotate(rotation);

  const halfW = width / 2;
  const halfH = height / 2;
  const filterStr = getCanvasFilterString(filter);

  if (style === 'polaroid') {
    const padSide = Math.max(6, width * 0.065);
    const padTop = Math.max(6, width * 0.065);
    const padBottom = Math.max(18, width * 0.22);

    const cardW = width;
    const cardH = height + padBottom - padTop;
    const cardX = -cardW / 2;
    const cardY = -cardH / 2;

    // Soft cast shadow for tactile layered paper look
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.44)';
    ctx.shadowBlur = Math.max(10, width * 0.14);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(3, width * 0.04);
    ctx.fillStyle = '#F5F2EA';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 3);
    ctx.fill();
    ctx.restore();

    // Crisp hairline edge
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.09)';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 3);
    ctx.stroke();

    // Inner photograph
    const photoX = cardX + padSide;
    const photoY = cardY + padTop;
    const photoW = cardW - padSide * 2;
    const photoH = cardH - padTop - padBottom;

    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    ctx.filter = filterStr;
    drawImageCover(ctx, img, photoX, photoY, photoW, photoH);
    ctx.restore();

    // Delicate inner inset stroke
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 0.75;
    ctx.strokeRect(photoX, photoY, photoW, photoH);

    // Subtle analog frame stamp on bottom archival margin
    if (width >= 72) {
      ctx.save();
      ctx.fillStyle = 'rgba(63, 63, 70, 0.65)';
      const fontSize = Math.max(8, Math.min(11, Math.round(width * 0.072)));
      ctx.font = `500 ${fontSize}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const label = `#${String(frameNumber).padStart(2, '0')}`;
      ctx.fillText(label, photoX + 1, cardY + cardH - padBottom * 0.48);
      ctx.restore();
    }
  } else if (style === 'filmstrip') {
    const railH = Math.max(10, height * 0.14);
    const frameW = width;
    const frameH = height + railH * 2;
    const fx = -frameW / 2;
    const fy = -frameH / 2;

    // Dark 35mm celluloid base
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#121215';
    ctx.fillRect(fx, fy, frameW, frameH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(fx, fy, frameW, frameH);

    // Sprocket perforations along top and bottom film rails
    const holeCount = Math.max(4, Math.floor(frameW / 24));
    const holeW = Math.max(4, (frameW / holeCount) * 0.42);
    const holeH = Math.max(4, railH * 0.52);
    ctx.fillStyle = 'rgba(244, 244, 245, 0.16)';
    for (let i = 0; i < holeCount; i++) {
      const hx = fx + (i + 0.5) * (frameW / holeCount) - holeW / 2;
      drawRoundedRect(ctx, hx, fy + (railH - holeH) / 2, holeW, holeH, 1.5);
      ctx.fill();
      drawRoundedRect(ctx, hx, fy + frameH - railH + (railH - holeH) / 2, holeW, holeH, 1.5);
      ctx.fill();
    }

    // Photo cell
    const padX = Math.max(4, width * 0.04);
    const photoX = fx + padX;
    const photoY = fy + railH;
    const photoW = frameW - padX * 2;
    const photoH = height;

    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    ctx.filter = filterStr;
    drawImageCover(ctx, img, photoX, photoY, photoW, photoH);
    ctx.restore();

    // Safelight amber frame number along bottom rail edge
    if (width >= 88) {
      ctx.save();
      ctx.fillStyle = 'rgba(229, 169, 59, 0.78)';
      ctx.font = `500 ${Math.max(7, Math.round(railH * 0.52))}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${frameNumber}A`, fx + frameW - 6, fy + frameH - railH / 2);
      ctx.restore();
    }
  } else if (style === 'mosaic') {
    // Borderless tightly-packed photographic tile
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    drawRoundedRect(ctx, -halfW, -halfH, width, height, 4);
    ctx.fillStyle = '#09090B';
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, -halfW, -halfH, width, height, 4);
    ctx.clip();
    ctx.filter = filterStr;
    drawImageCover(ctx, img, -halfW, -halfH, width, height);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 0.75;
    drawRoundedRect(ctx, -halfW, -halfH, width, height, 4);
    ctx.stroke();
  } else {
    // Velocity painterly print: thin darkroom gallery border
    const border = Math.max(3, width * 0.032);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = Math.max(12, width * 0.16);
    ctx.shadowOffsetY = Math.max(3, width * 0.045);
    ctx.fillStyle = '#FAF8F5';
    drawRoundedRect(ctx, -halfW, -halfH, width, height, 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(-halfW + border, -halfH + border, width - border * 2, height - border * 2);
    ctx.clip();
    ctx.filter = filterStr;
    drawImageCover(
      ctx,
      img,
      -halfW + border,
      -halfH + border,
      width - border * 2,
      height - border * 2
    );
    ctx.restore();
  }

  ctx.restore();
}

export function drawExcavateSegment(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  radius: number,
  softness: number
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const step = Math.max(4, radius * 0.22);
  const steps = Math.max(1, Math.ceil(dist / step));

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';

  const innerStop = Math.max(0.05, Math.min(0.92, 1 - softness));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = from.x + dx * t;
    const cy = from.y + dy * t;

    const grad = ctx.createRadialGradient(cx, cy, radius * innerStop, cx, cy, radius);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function hitTestPaintedStamp(
  stamps: PaintedStamp[],
  layers: TimeLayer[],
  x: number,
  y: number
): PaintedStamp | null {
  const visibleLayerOrder = [...layers]
    .filter((l) => l.visible && l.opacity > 0.02)
    .reverse();

  for (const layer of visibleLayerOrder) {
    for (let i = stamps.length - 1; i >= 0; i--) {
      const stamp = stamps[i];
      if (stamp.layerId !== layer.id) continue;

      const dx = x - stamp.x;
      const dy = y - stamp.y;
      const cos = Math.cos(-stamp.rotation);
      const sin = Math.sin(-stamp.rotation);
      const localX = dx * cos - dy * sin;
      const localY = dx * sin + dy * cos;

      const extraH = stamp.style === 'polaroid' ? stamp.width * 0.16 : 0;
      const halfW = stamp.width / 2;
      const halfH = (stamp.height + extraH) / 2;

      if (Math.abs(localX) <= halfW && Math.abs(localY) <= halfH) {
        return stamp;
      }
    }
  }

  return null;
}

export function compositeLayersToCanvas(
  layers: TimeLayer[],
  canvasMap: Map<string, HTMLCanvasElement>,
  paper: CanvasPaper
): HTMLCanvasElement | null {
  const out = document.createElement('canvas');
  out.width = CANVAS_WIDTH;
  out.height = CANVAS_HEIGHT;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = PAPER_COLORS[paper].bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (const layer of layers) {
    if (!layer.visible || layer.opacity <= 0) continue;
    const layerCanvas = canvasMap.get(layer.id);
    if (!layerCanvas) continue;
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.drawImage(layerCanvas, 0, 0);
    ctx.restore();
  }

  return out;
}

export function compositeLayersToBlob(
  layers: TimeLayer[],
  canvasMap: Map<string, HTMLCanvasElement>,
  paper: CanvasPaper,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.94
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      const out = compositeLayersToCanvas(layers, canvasMap, paper);
      if (!out) {
        resolve(null);
        return;
      }
      out.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

export function compositeLayersToDataUrl(
  layers: TimeLayer[],
  canvasMap: Map<string, HTMLCanvasElement>,
  paper: CanvasPaper,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.94
): string | null {
  try {
    const out = compositeLayersToCanvas(layers, canvasMap, paper);
    if (!out) return null;
    return out.toDataURL(mimeType, quality);
  } catch {
    return null;
  }
}
