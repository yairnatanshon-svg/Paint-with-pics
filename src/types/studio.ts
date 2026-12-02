export type ToolMode = 'brush' | 'excavate' | 'inspect';

export type BrushStyle = 'polaroid' | 'mosaic' | 'filmstrip' | 'velocity';

export type OrderMode = 'sequential' | 'random';

export type FilmFilter = 'original' | 'warm' | 'noir' | 'sepia';

export type CanvasPaper = 'darkroom' | 'archival' | 'gallery';

export type MemorySource = 'curated' | 'personal' | 'sampled';

export interface MemoryAsset {
  id: string;
  title: string;
  url: string;
  source: MemorySource;
  createdAt: string;
  selected: boolean;
  aspectRatio: number;
}

export interface TimeLayer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
}

export interface PaintedStamp {
  id: string;
  layerId: string;
  memoryId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  style: BrushStyle;
  filter: FilmFilter;
  stampedAt: string;
  frameNumber: number;
}

export interface BrushSettings {
  style: BrushStyle;
  size: number;
  spacing: number;
  scatter: number;
  opacity: number;
  order: OrderMode;
  filter: FilmFilter;
  excavateSize: number;
  excavateSoftness: number;
}

export interface CanvasHistoryEntry {
  layerId: string;
  before: ImageData;
  after: ImageData;
  stampsBefore: PaintedStamp[];
  stampsAfter: PaintedStamp[];
}
