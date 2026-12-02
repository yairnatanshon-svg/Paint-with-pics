import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { CURATED_MEMORIES } from './data/curatedMemories';
import {
  BrushSettings,
  CanvasHistoryEntry,
  CanvasPaper,
  MemoryAsset,
  PaintedStamp,
  TimeLayer,
  ToolMode,
} from './types/studio';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  compositeLayersToBlob,
  compositeLayersToDataUrl,
} from './utils/canvasPainter';
import { TopBar } from './components/TopBar';
import { ToolSidebar } from './components/ToolSidebar';
import { StudioCanvas } from './components/StudioCanvas';
import { LayersPanel } from './components/LayersPanel';
import { MemoryFilmstrip } from './components/MemoryFilmstrip';
import { MemoryLightbox } from './components/MemoryLightbox';
import { ExportFormat, ExportModal } from './components/ExportModal';

const INITIAL_BRUSH: BrushSettings = {
  style: 'polaroid',
  size: 168,
  spacing: 65,
  scatter: 14,
  opacity: 100,
  order: 'sequential',
  filter: 'original',
  excavateSize: 110,
  excavateSoftness: 65,
};

const INITIAL_LAYERS: TimeLayer[] = [
  { id: 'layer-past', name: 'שכבת עבר', visible: true, opacity: 1 },
  { id: 'layer-present', name: 'שכבת הווה', visible: true, opacity: 1 },
];

const MAX_HISTORY = 30;

export default function App() {
  const [memories, setMemories] = useState<MemoryAsset[]>(CURATED_MEMORIES);
  const [tool, setTool] = useState<ToolMode>('brush');
  const [brush, setBrush] = useState<BrushSettings>(INITIAL_BRUSH);
  const [paper, setPaper] = useState<CanvasPaper>('darkroom');
  const [layers, setLayers] = useState<TimeLayer[]>(INITIAL_LAYERS);
  const [activeLayerId, setActiveLayerId] = useState<string>('layer-present');
  const [layersOpen, setLayersOpen] = useState<boolean>(false);

  const [stamps, setStamps] = useState<PaintedStamp[]>([]);
  const [history, setHistory] = useState<CanvasHistoryEntry[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [seqIndex, setSeqIndex] = useState<number>(0);

  const [inspectedStamp, setInspectedStamp] = useState<PaintedStamp | null>(null);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [exportPreviewUrl, setExportPreviewUrl] = useState<string | null>(null);
  const [exportBlob, setExportBlob] = useState<Blob | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const canvasMapRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const dragCounterRef = useRef<number>(0);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  // Preload all memory images into an HTMLImageElement map for 0ms canvas stamping
  useEffect(() => {
    memories.forEach((mem) => {
      if (imageCacheRef.current.has(mem.id)) return;
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const naturalRatio = img.naturalWidth / img.naturalHeight;
          setMemories((prev) =>
            prev.map((m) =>
              m.id === mem.id && Math.abs(m.aspectRatio - naturalRatio) > 0.02
                ? { ...m, aspectRatio: naturalRatio }
                : m
            )
          );
        }
      };
      img.src = mem.url;
      imageCacheRef.current.set(mem.id, img);
    });
  }, [memories]);

  const activeMemories = useMemo(
    () => memories.filter((m) => m.selected),
    [memories]
  );

  const nextMemory = useMemo(() => {
    if (activeMemories.length === 0) return null;
    return activeMemories[seqIndex % activeMemories.length];
  }, [activeMemories, seqIndex]);

  const activeLayerName = useMemo(
    () => layers.find((l) => l.id === activeLayerId)?.name ?? 'שכבה פעילה',
    [layers, activeLayerId]
  );

  const stampCountsByLayer = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of stamps) {
      counts[s.layerId] = (counts[s.layerId] ?? 0) + 1;
    }
    return counts;
  }, [stamps]);

  const addImageFiles = useCallback(
    (incoming: FileList | File[]) => {
      const files = Array.from(incoming).filter((f) => f.type.startsWith('image/'));
      if (files.length === 0) {
        notify('לא זוהו קובצי תמונה תקינים');
        return;
      }

      const newAssets: MemoryAsset[] = files.map((file, i) => {
        const objectUrl = URL.createObjectURL(file);
        const cleanTitle =
          file.name.replace(/\.[^/.]+$/, '').slice(0, 28) || `תמונה אישית ${i + 1}`;
        return {
          id: `personal-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          url: objectUrl,
          source: 'personal',
          createdAt: 'תמונה אישית',
          selected: true,
          aspectRatio: 4 / 3,
        };
      });

      setMemories((prev) => [...newAssets, ...prev]);
      setSeqIndex(0);
      setTool('brush');
      notify(
        newAssets.length === 1
          ? `נוספה התמונה "${newAssets[0].title}" למברשת`
          : `נוספו ${newAssets.length} תמונות אישיות לסרט הצילום`
      );
    },
    [notify]
  );

  // Global clipboard paste listener (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        addImageFiles(imageFiles);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addImageFiles]);

  const handleCommitStroke = useCallback(
    (entry: CanvasHistoryEntry, nextStamps: PaintedStamp[]) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyCursor + 1);
        const updated = [...sliced, entry];
        return updated.length > MAX_HISTORY
          ? updated.slice(updated.length - MAX_HISTORY)
          : updated;
      });
      setHistoryCursor((prev) => Math.min(prev + 1, MAX_HISTORY - 1));
      setStamps(nextStamps);
    },
    [historyCursor]
  );

  const handleUndo = useCallback(() => {
    if (historyCursor < 0) return;
    const entry = history[historyCursor];
    if (!entry) return;
    const canvas = canvasMapRef.current.get(entry.layerId);
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.putImageData(entry.before, 0, 0);
    }
    setStamps(entry.stampsBefore);
    setHistoryCursor((prev) => prev - 1);
  }, [history, historyCursor]);

  const handleRedo = useCallback(() => {
    if (historyCursor >= history.length - 1) return;
    const entry = history[historyCursor + 1];
    if (!entry) return;
    const canvas = canvasMapRef.current.get(entry.layerId);
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.putImageData(entry.after, 0, 0);
    }
    setStamps(entry.stampsAfter);
    setHistoryCursor((prev) => prev + 1);
  }, [history, historyCursor]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.key.toLowerCase() === 'b') setTool('brush');
      if (e.key.toLowerCase() === 'e') setTool('excavate');
      if (e.key.toLowerCase() === 'i') setTool('inspect');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  const handleClearCanvas = useCallback(() => {
    layers.forEach((layer) => {
      const canvas = canvasMapRef.current.get(layer.id);
      const ctx = canvas?.getContext('2d');
      ctx?.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    });
    setStamps([]);
    setHistory([]);
    setHistoryCursor(-1);
    notify('הקנבס נוקה');
  }, [layers, notify]);

  const prepareExportArtifact = useCallback(
    async (format: ExportFormat) => {
      const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const blob = await compositeLayersToBlob(
        layers,
        canvasMapRef.current,
        paper,
        mimeType,
        0.94
      );
      if (!blob) {
        notify('אירעה שגיאה בהכנת הקובץ לייצוא — נסה שוב');
        return null;
      }
      const nextUrl = URL.createObjectURL(blob);
      setExportBlob(blob);
      setExportPreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      return { blob, url: nextUrl };
    },
    [layers, paper, notify]
  );

  const handleExport = useCallback(async () => {
    const result = await prepareExportArtifact(exportFormat);
    if (!result) return;
    setExportOpen(true);
  }, [exportFormat, prepareExportArtifact]);

  const handleExportFormatChange = useCallback(
    async (nextFormat: ExportFormat) => {
      setExportFormat(nextFormat);
      await prepareExportArtifact(nextFormat);
    },
    [prepareExportArtifact]
  );

  const handleDownloadExport = useCallback(() => {
    if (!exportPreviewUrl) return;
    const ext = exportFormat === 'jpeg' ? 'jpg' : 'png';
    const link = document.createElement('a');
    link.href = exportPreviewUrl;
    link.download = `memory-brush-${Date.now()}.${ext}`;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify(`היצירה יורדת כקובץ ${ext.toUpperCase()}`);
  }, [exportPreviewUrl, exportFormat, notify]);

  const handleCopyExport = useCallback(async () => {
    try {
      const pngBlob =
        exportFormat === 'png' && exportBlob
          ? exportBlob
          : await compositeLayersToBlob(layers, canvasMapRef.current, paper, 'image/png');
      if (!pngBlob || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
        notify('העתקה ישירה אינה נתמכת בדפדפן זה — השתמש בהורדה או בלחיצה ימנית');
        return false;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      notify('התמונה הועתקה ללוח');
      return true;
    } catch {
      notify('לא ניתן להעתיק ללוח כאן — השתמש בכפתור ההורדה או בלחיצה ימנית על התמונה');
      return false;
    }
  }, [exportFormat, exportBlob, layers, paper, notify]);

  const handleCloseExport = useCallback(() => {
    setExportOpen(false);
    setExportBlob(null);
    setExportPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const handleSampleCanvas = useCallback(() => {
    const dataUrl = compositeLayersToDataUrl(layers, canvasMapRef.current, paper);
    if (!dataUrl) return;
    const sampledCount = memories.filter((m) => m.source === 'sampled').length + 1;
    const newAsset: MemoryAsset = {
      id: `sampled-${Date.now()}`,
      title: `דגימת קנבס #${sampledCount}`,
      url: dataUrl,
      source: 'sampled',
      createdAt: 'דגימה מהקנבס',
      selected: true,
      aspectRatio: CANVAS_WIDTH / CANVAS_HEIGHT,
    };
    setMemories((prev) => [newAsset, ...prev]);
    setSeqIndex(0);
    setTool('brush');
    notify('הקנבס נדגם והתווסף כזיכרון חדש בסרט הצילום');
  }, [layers, paper, memories, notify]);

  const handleAddLayer = useCallback(() => {
    const num = layers.length + 1;
    const newLayer: TimeLayer = {
      id: `layer-${Date.now()}`,
      name: `שכבת זמן ${num}`,
      visible: true,
      opacity: 1,
    };
    setLayers((prev) => [...prev, newLayer]);
    setActiveLayerId(newLayer.id);
    notify(`נוספה ${newLayer.name}`);
  }, [layers.length, notify]);

  const handleMoveLayer = useCallback((id: string, direction: 'up' | 'down') => {
    setLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      // In stack array, higher index = visually higher on top
      const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  }, []);

  const handleDeleteLayer = useCallback(
    (id: string) => {
      if (layers.length <= 1) return;
      setLayers((prev) => {
        const remaining = prev.filter((l) => l.id !== id);
        if (activeLayerId === id && remaining.length > 0) {
          setActiveLayerId(remaining[remaining.length - 1].id);
        }
        return remaining;
      });
      setStamps((prev) => prev.filter((s) => s.layerId !== id));
      canvasMapRef.current.delete(id);
    },
    [layers.length, activeLayerId]
  );

  const handleRemoveMemory = useCallback((id: string) => {
    setMemories((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.source === 'personal' && target.url.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((m) => m.id !== id);
    });
    imageCacheRef.current.delete(id);
  }, []);

  const handleIsolateMemory = useCallback(
    (memoryId: string) => {
      setMemories((prev) => prev.map((m) => ({ ...m, selected: m.id === memoryId })));
      setSeqIndex(0);
      setTool('brush');
      notify('המברשת הוגדרה לצייר עם תמונה זו בלבד');
    },
    [notify]
  );

  const inspectedMemory = useMemo(
    () =>
      inspectedStamp
        ? memories.find((m) => m.id === inspectedStamp.memoryId) ?? null
        : null,
    [inspectedStamp, memories]
  );

  const inspectedLayerName = useMemo(
    () =>
      inspectedStamp
        ? layers.find((l) => l.id === inspectedStamp.layerId)?.name ?? 'שכבת זמן'
        : '',
    [inspectedStamp, layers]
  );

  return (
    <div
      className="h-screen w-screen flex flex-col bg-[#09090B] text-[#F4F4F5] overflow-hidden"
      onDragEnter={(e) => {
        e.preventDefault();
        dragCounterRef.current += 1;
        setIsDraggingFiles(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
        if (dragCounterRef.current === 0) {
          setIsDraggingFiles(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragCounterRef.current = 0;
        setIsDraggingFiles(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          addImageFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* 3-Zone Top Navigation Bar */}
      <TopBar
        canUndo={historyCursor >= 0}
        canRedo={historyCursor < history.length - 1}
        layersOpen={layersOpen}
        layerCount={layers.length}
        hasContent={stamps.length > 0 || historyCursor >= 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onToggleLayers={() => setLayersOpen((o) => !o)}
        onClearCanvas={handleClearCanvas}
        onExport={handleExport}
      />

      {/* Main Studio Workspace */}
      <main className="flex-1 min-h-0 flex overflow-hidden">
        {/* RTL Start Side: Brush & Tool Dock */}
        <ToolSidebar
          tool={tool}
          brush={brush}
          paper={paper}
          activeLayerName={activeLayerName}
          totalStamps={stamps.length}
          onToolChange={setTool}
          onBrushChange={(patch) => setBrush((prev) => ({ ...prev, ...patch }))}
          onPaperChange={setPaper}
        />

        {/* Center Focal Anchor: Multi-Layer Photographic Canvas */}
        <StudioCanvas
          tool={tool}
          brush={brush}
          paper={paper}
          layers={layers}
          activeLayerId={activeLayerId}
          activeMemories={activeMemories}
          nextMemory={nextMemory}
          seqIndex={seqIndex}
          imageCache={imageCacheRef.current}
          canvasMapRef={canvasMapRef}
          stamps={stamps}
          onCommitStroke={handleCommitStroke}
          onAdvanceMemoryIndex={() => setSeqIndex((i) => i + 1)}
          onInspectStamp={(stamp) => setInspectedStamp(stamp)}
          onNotify={notify}
        />

        {/* Optional Time Layers Drawer */}
        <LayersPanel
          open={layersOpen}
          layers={layers}
          activeLayerId={activeLayerId}
          stampCounts={stampCountsByLayer}
          onClose={() => setLayersOpen(false)}
          onSelectLayer={setActiveLayerId}
          onAddLayer={handleAddLayer}
          onToggleVisibility={(id) =>
            setLayers((prev) =>
              prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l))
            )
          }
          onChangeOpacity={(id, opacity) =>
            setLayers((prev) =>
              prev.map((l) => (l.id === id ? { ...l, opacity } : l))
            )
          }
          onMoveLayer={handleMoveLayer}
          onDeleteLayer={handleDeleteLayer}
          onRenameLayer={(id, name) =>
            setLayers((prev) =>
              prev.map((l) => (l.id === id ? { ...l, name } : l))
            )
          }
        />
      </main>

      {/* Bottom 35mm Memory Filmstrip Tray */}
      <MemoryFilmstrip
        memories={memories}
        nextMemoryId={nextMemory?.id ?? null}
        hasCanvasContent={stamps.length > 0}
        onToggleSelect={(id) =>
          setMemories((prev) =>
            prev.map((m) => (m.id === id ? { ...m, selected: !m.selected } : m))
          )
        }
        onSelectAll={() =>
          setMemories((prev) => prev.map((m) => ({ ...m, selected: true })))
        }
        onDeselectAll={() =>
          setMemories((prev) => prev.map((m) => ({ ...m, selected: false })))
        }
        onUploadFiles={addImageFiles}
        onRemoveMemory={handleRemoveMemory}
        onSampleCanvas={handleSampleCanvas}
      />

      {/* Fullscreen Lightbox for Inspecting Painted Stamps */}
      <MemoryLightbox
        stamp={inspectedStamp}
        memory={inspectedMemory}
        layerName={inspectedLayerName}
        onClose={() => setInspectedStamp(null)}
        onIsolateMemory={handleIsolateMemory}
      />

      {/* Reliable Export Modal (PNG/JPG Blob Download + Copy + Right-Click Fallback) */}
      <ExportModal
        open={exportOpen}
        previewUrl={exportPreviewUrl}
        format={exportFormat}
        onFormatChange={handleExportFormatChange}
        onDownload={handleDownloadExport}
        onCopy={handleCopyExport}
        onClose={handleCloseExport}
      />

      {/* Drag & Drop Full-Studio Overlay */}
      {isDraggingFiles && (
        <div className="fixed inset-0 z-50 bg-[#09090B]/85 backdrop-blur-xs flex items-center justify-center p-8 pointer-events-none">
          <div className="w-full max-w-lg border-2 border-dashed border-[#E5A93B] rounded-[10px] bg-[#141418]/90 px-10 py-14 text-center flex flex-col items-center gap-3">
            <ImagePlus className="w-10 h-10 text-[#E5A93B]" aria-hidden="true" />
            <p className="font-serif text-2xl text-[#F4F4F5]">שחרר כאן את התמונות שלך</p>
            <p className="text-sm text-[#A1A1AA]">
              התמונות ייטענו מיד לסרט הצילום של המברשת בפרטיות מלאה בדפדפן
            </p>
          </div>
        </div>
      )}

      {/* Quiet Darkroom Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[154px] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-[6px] bg-[#1D1D23] border border-[#32323A] text-xs font-medium text-[#F4F4F5] shadow-xl pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
