import React, { useEffect, useRef, useState } from 'react';
import {
  BrushSettings,
  CanvasHistoryEntry,
  CanvasPaper,
  MemoryAsset,
  PaintedStamp,
  TimeLayer,
  ToolMode,
} from '../types/studio';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PAPER_COLORS,
  drawExcavateSegment,
  drawMemoryStamp,
  hitTestPaintedStamp,
} from '../utils/canvasPainter';

interface StudioCanvasProps {
  tool: ToolMode;
  brush: BrushSettings;
  paper: CanvasPaper;
  layers: TimeLayer[];
  activeLayerId: string;
  activeMemories: MemoryAsset[];
  nextMemory: MemoryAsset | null;
  seqIndex: number;
  imageCache: Map<string, HTMLImageElement>;
  canvasMapRef: React.MutableRefObject<Map<string, HTMLCanvasElement>>;
  stamps: PaintedStamp[];
  onCommitStroke: (entry: CanvasHistoryEntry, nextStamps: PaintedStamp[]) => void;
  onAdvanceMemoryIndex: () => void;
  onInspectStamp: (stamp: PaintedStamp) => void;
  onNotify: (message: string) => void;
}

interface CursorVisualState {
  visible: boolean;
  clientX: number;
  clientY: number;
  scaleRatio: number;
  hoveringStamp: boolean;
}

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  tool,
  brush,
  paper,
  layers,
  activeLayerId,
  activeMemories,
  nextMemory,
  seqIndex,
  imageCache,
  canvasMapRef,
  stamps,
  onCommitStroke,
  onAdvanceMemoryIndex,
  onInspectStamp,
  onNotify,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasMutatedRef = useRef(false);
  const beforeImageDataRef = useRef<ImageData | null>(null);
  const stampsBeforeRef = useRef<PaintedStamp[]>([]);
  const workingStampsRef = useRef<PaintedStamp[]>(stamps);
  const lastPointRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastStampPointRef = useRef<{ x: number; y: number } | null>(null);
  const localSeqIndexRef = useRef(seqIndex);
  const frameCounterRef = useRef(stamps.length + 1);

  useEffect(() => {
    localSeqIndexRef.current = seqIndex;
  }, [seqIndex]);

  const [cursor, setCursor] = useState<CursorVisualState>({
    visible: false,
    clientX: 0,
    clientY: 0,
    scaleRatio: 1,
    hoveringStamp: false,
  });

  useEffect(() => {
    workingStampsRef.current = stamps;
    frameCounterRef.current = Math.max(frameCounterRef.current, stamps.length + 1);
  }, [stamps]);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0, scaleRatio: 1 };
    }
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
      scaleRatio: rect.width / CANVAS_WIDTH,
    };
  };

  const pickMemoryForStamp = (): MemoryAsset | null => {
    if (activeMemories.length === 0) return null;
    if (brush.order === 'random') {
      const idx = Math.floor(Math.random() * activeMemories.length);
      return activeMemories[idx];
    }
    const idx = localSeqIndexRef.current % activeMemories.length;
    localSeqIndexRef.current += 1;
    onAdvanceMemoryIndex();
    return activeMemories[idx];
  };

  const stampAtPoint = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tangentAngle: number,
    speedPxPerMs: number
  ) => {
    const memory = pickMemoryForStamp();
    if (!memory) return;
    const img = imageCache.get(memory.id);
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const scatterRad = (brush.scatter * Math.PI) / 180;
    let width = brush.size;
    let height = brush.size / Math.max(0.55, Math.min(1.85, memory.aspectRatio || 4 / 3));
    let rotation = (Math.random() * 2 - 1) * scatterRad;
    let drawX = x;
    let drawY = y;

    if (brush.style === 'filmstrip') {
      rotation = tangentAngle + (Math.random() * 2 - 1) * (scatterRad * 0.14);
    } else if (brush.style === 'mosaic') {
      rotation = (Math.random() * 2 - 1) * (scatterRad * 0.45);
    } else if (brush.style === 'velocity') {
      // Slow hand -> larger clear print; fast sweep -> smaller scattered snapshots
      const normalizedSpeed = Math.min(1, speedPxPerMs / 1.8);
      const velocityScale = 1.38 - normalizedSpeed * 0.78;
      width = Math.max(48, brush.size * velocityScale);
      height = width / Math.max(0.55, Math.min(1.85, memory.aspectRatio || 4 / 3));
      const drift = normalizedSpeed * brush.size * 0.42;
      drawX += (Math.random() * 2 - 1) * drift;
      drawY += (Math.random() * 2 - 1) * drift;
      rotation = (Math.random() * 2 - 1) * (scatterRad * (0.4 + normalizedSpeed * 1.1));
    }

    const frameNumber = frameCounterRef.current;
    frameCounterRef.current += 1;

    drawMemoryStamp(ctx, img, {
      x: drawX,
      y: drawY,
      width,
      height,
      rotation,
      opacity: brush.opacity / 100,
      style: brush.style,
      filter: brush.filter,
      frameNumber,
    });

    const now = new Date();
    const timeLabel = now.toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const newStamp: PaintedStamp = {
      id: `stamp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      layerId: activeLayerId,
      memoryId: memory.id,
      x: drawX,
      y: drawY,
      width,
      height,
      rotation,
      style: brush.style,
      filter: brush.filter,
      stampedAt: timeLabel,
      frameNumber,
    };

    workingStampsRef.current = [...workingStampsRef.current, newStamp];
    hasMutatedRef.current = true;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);

    if (tool === 'inspect') {
      const hit = hitTestPaintedStamp(stamps, layers, x, y);
      if (hit) {
        onInspectStamp(hit);
      } else {
        onNotify('לחץ ישירות על אחת התמונות שעל הקנבס כדי להתבונן בה');
      }
      return;
    }

    const activeLayer = layers.find((l) => l.id === activeLayerId);
    if (!activeLayer || !activeLayer.visible) {
      onNotify('השכבה הפעילה מוסתרת — הפעל את נראות השכבה כדי לצייר');
      return;
    }

    if (tool === 'brush' && activeMemories.length === 0) {
      onNotify('בחר לפחות תמונת זיכרון אחת בסרט הצילום למטה כדי לצייר');
      return;
    }

    const layerCanvas = canvasMapRef.current.get(activeLayerId);
    const ctx = layerCanvas?.getContext('2d', { willReadFrequently: true });
    if (!ctx || !layerCanvas) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    hasMutatedRef.current = false;
    beforeImageDataRef.current = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    stampsBeforeRef.current = [...stamps];
    workingStampsRef.current = [...stamps];

    const now = performance.now();
    lastPointRef.current = { x, y, time: now };
    lastStampPointRef.current = { x, y };

    if (tool === 'brush') {
      stampAtPoint(ctx, x, y, 0, 0.25);
    } else if (tool === 'excavate') {
      drawExcavateSegment(
        ctx,
        { x, y },
        { x, y },
        brush.excavateSize / 2,
        brush.excavateSoftness / 100
      );
      hasMutatedRef.current = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { x, y, scaleRatio } = toCanvasCoords(e.clientX, e.clientY);

    setCursor({
      visible: true,
      clientX: e.clientX,
      clientY: e.clientY,
      scaleRatio,
      hoveringStamp: tool === 'inspect' && hitTestPaintedStamp(stamps, layers, x, y) !== null,
    });

    if (!isDrawingRef.current) return;

    const layerCanvas = canvasMapRef.current.get(activeLayerId);
    const ctx = layerCanvas?.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const now = performance.now();
    const prev = lastPointRef.current ?? { x, y, time: now };

    if (tool === 'excavate') {
      drawExcavateSegment(
        ctx,
        { x: prev.x, y: prev.y },
        { x, y },
        brush.excavateSize / 2,
        brush.excavateSoftness / 100
      );
      hasMutatedRef.current = true;
      lastPointRef.current = { x, y, time: now };
      return;
    }

    if (tool === 'brush') {
      const lastStamp = lastStampPointRef.current ?? { x: prev.x, y: prev.y };
      const dist = Math.hypot(x - lastStamp.x, y - lastStamp.y);

      // Spacing factor adapts cleanly per brush style
      const baseSpacingFactor =
        brush.style === 'mosaic'
          ? 0.42
          : brush.style === 'filmstrip'
            ? 0.94
            : 0.72;
      const spacingPx = Math.max(18, brush.size * (brush.spacing / 100) * baseSpacingFactor);

      if (dist >= spacingPx) {
        const dt = Math.max(1, now - prev.time);
        const speed = Math.hypot(x - prev.x, y - prev.y) / dt;
        const angle = Math.atan2(y - lastStamp.y, x - lastStamp.x);

        // Interpolate if the user moved fast so trails remain smooth and continuous
        const steps = Math.min(6, Math.floor(dist / spacingPx));
        for (let s = 1; s <= steps; s++) {
          const ratio = (s * spacingPx) / dist;
          const sx = lastStamp.x + (x - lastStamp.x) * ratio;
          const sy = lastStamp.y + (y - lastStamp.y) * ratio;
          stampAtPoint(ctx, sx, sy, angle, speed);
          lastStampPointRef.current = { x: sx, y: sy };
        }
      }

      lastPointRef.current = { x, y, time: now };
    }
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const layerCanvas = canvasMapRef.current.get(activeLayerId);
    const ctx = layerCanvas?.getContext('2d', { willReadFrequently: true });

    if (hasMutatedRef.current && ctx && beforeImageDataRef.current) {
      const after = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      onCommitStroke(
        {
          layerId: activeLayerId,
          before: beforeImageDataRef.current,
          after,
          stampsBefore: stampsBeforeRef.current,
          stampsAfter: workingStampsRef.current,
        },
        workingStampsRef.current
      );
    }

    beforeImageDataRef.current = null;
    lastPointRef.current = null;
    lastStampPointRef.current = null;
    hasMutatedRef.current = false;
  };

  const paperTheme = PAPER_COLORS[paper];
  const isLightPaper = paper !== 'darkroom';

  const previewWidth = Math.max(24, brush.size * cursor.scaleRatio);
  const previewHeight =
    previewWidth / Math.max(0.55, Math.min(1.85, nextMemory?.aspectRatio || 4 / 3));
  const excavateDiameter = Math.max(18, brush.excavateSize * cursor.scaleRatio);

  return (
    <div className="relative flex-1 flex items-center justify-center bg-[#0D0D10] p-4 sm:p-6 lg:p-8 overflow-hidden select-none">
      {/* Subtle darkroom tabletop radial depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.03) 0%, rgba(9,9,11,0.45) 75%)',
        }}
      />

      {/* Responsive 16:10 photographic print canvas */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        onPointerLeave={() => {
          setCursor((prev) => ({ ...prev, visible: false }));
          finishStroke();
        }}
        className={`relative w-full max-w-[1160px] aspect-[16/10] max-h-full rounded-[4px] overflow-hidden border transition-colors duration-200 touch-none ${
          isLightPaper
            ? 'border-black/15 shadow-[0_24px_70px_rgba(0,0,0,0.6)]'
            : 'border-[#27272A] shadow-[0_24px_70px_rgba(0,0,0,0.75)]'
        } ${
          tool === 'inspect'
            ? cursor.hoveringStamp
              ? 'cursor-zoom-in'
              : 'cursor-default'
            : 'cursor-none'
        }`}
        style={{ backgroundColor: paperTheme.bg }}
      >
        {/* Stacked independent Time Layer canvases */}
        {layers.map((layer) => (
          <canvas
            key={layer.id}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            ref={(el) => {
              if (el) {
                canvasMapRef.current.set(layer.id, el);
              } else {
                canvasMapRef.current.delete(layer.id);
              }
            }}
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              opacity: layer.visible ? layer.opacity : 0,
              transition: 'opacity 160ms ease',
            }}
          />
        ))}

        {/* Clean empty-canvas invitation — disappears completely once first photo is painted */}
        {stamps.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8">
            <p
              className={`font-serif text-2xl sm:text-3xl tracking-tight mb-2 ${
                isLightPaper ? 'text-zinc-800/80' : 'text-zinc-200/80'
              }`}
              style={{ textWrap: 'balance' }}
            >
              משוך את המברשת כדי לצייר עם הזיכרונות שלך
            </p>
            <p
              className={`text-sm max-w-md ${
                isLightPaper ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              כל משיכה פורשת שובל של תמונות מסרט הצילום למטה · אפשר לגרור תמונות אישיות מהמחשב בכל רגע
            </p>
          </div>
        )}
      </div>

      {/* Live Brush / Excavation Reticle Overlay (fixed to pointer, compositor-only transform) */}
      {cursor.visible && tool === 'brush' && nextMemory && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-40 will-change-transform"
          style={{
            transform: `translate3d(${cursor.clientX}px, ${cursor.clientY}px, 0) translate(-50%, -50%)`,
          }}
        >
          <div
            className={`relative overflow-hidden transition-opacity duration-150 ${
              brush.style === 'polaroid'
                ? 'bg-[#F5F2EA]/80 p-[4px] pb-[14px] rounded-[2px] border border-white/40'
                : brush.style === 'filmstrip'
                  ? 'bg-[#121215]/85 py-[6px] px-[3px] border border-[#E5A93B]/60'
                  : 'rounded-[3px] border border-[#E5A93B]/70'
            }`}
            style={{
              width: `${previewWidth}px`,
              height: `${previewHeight + (brush.style === 'polaroid' ? 14 : 0)}px`,
              opacity: 0.45,
            }}
          >
            <img
              src={nextMemory.url}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {cursor.visible && tool === 'excavate' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-40 rounded-full border border-[#E5A93B] bg-[#E5A93B]/10 will-change-transform"
          style={{
            width: `${excavateDiameter}px`,
            height: `${excavateDiameter}px`,
            transform: `translate3d(${cursor.clientX}px, ${cursor.clientY}px, 0) translate(-50%, -50%)`,
          }}
        />
      )}
    </div>
  );
};
