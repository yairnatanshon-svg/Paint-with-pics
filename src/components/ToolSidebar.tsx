import React from 'react';
import { Brush, Eraser, Search } from 'lucide-react';
import {
  BrushSettings,
  BrushStyle,
  CanvasPaper,
  FilmFilter,
  OrderMode,
  ToolMode,
} from '../types/studio';
import { PAPER_COLORS } from '../utils/canvasPainter';

interface ToolSidebarProps {
  tool: ToolMode;
  brush: BrushSettings;
  paper: CanvasPaper;
  activeLayerName: string;
  totalStamps: number;
  onToolChange: (tool: ToolMode) => void;
  onBrushChange: (patch: Partial<BrushSettings>) => void;
  onPaperChange: (paper: CanvasPaper) => void;
}

const BRUSH_STYLES: { id: BrushStyle; label: string; hint: string }[] = [
  { id: 'polaroid', label: 'פולארויד', hint: 'מסגרת נייר חמה ומספור אנלוגי' },
  { id: 'mosaic', label: 'פסיפס', hint: 'אריחים צפופים שיוצרים מרקם רציף' },
  { id: 'filmstrip', label: 'סרט נע', hint: 'פריים 35 מ״מ מיושר לכיוון התנועה' },
  { id: 'velocity', label: 'מהירות', hint: 'איטי יוצר גדול · מהיר מפזר קטן' },
];

const FILM_FILTERS: { id: FilmFilter; label: string }[] = [
  { id: 'original', label: 'מקורי' },
  { id: 'warm', label: 'פילם חם' },
  { id: 'noir', label: 'שחור-לבן' },
  { id: 'sepia', label: 'ספיה' },
];

const ORDER_MODES: { id: OrderMode; label: string }[] = [
  { id: 'sequential', label: 'כרונולוגי' },
  { id: 'random', label: 'אקראי' },
];

export const ToolSidebar: React.FC<ToolSidebarProps> = ({
  tool,
  brush,
  paper,
  activeLayerName,
  totalStamps,
  onToolChange,
  onBrushChange,
  onPaperChange,
}) => {
  return (
    <aside className="w-[272px] shrink-0 bg-[#141418] border-l border-[#27272A] flex flex-col overflow-y-auto darkroom-scroll select-none">
      {/* Primary Studio Tool Switcher */}
      <div className="p-4">
        <div className="text-xs font-medium text-[#A1A1AA] mb-2.5">כלי עבודה</div>
        <div className="grid grid-cols-3 gap-1.5 bg-[#0D0D10] p-1 rounded-[8px] border border-[#27272A]/80">
          <button
            type="button"
            onClick={() => onToolChange('brush')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              tool === 'brush'
                ? 'bg-[#222228] text-[#E5A93B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            <Brush className="w-4 h-4" aria-hidden="true" />
            <span>מברשת</span>
          </button>

          <button
            type="button"
            onClick={() => onToolChange('excavate')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              tool === 'excavate'
                ? 'bg-[#222228] text-[#E5A93B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            <Eraser className="w-4 h-4" aria-hidden="true" />
            <span>גירוד</span>
          </button>

          <button
            type="button"
            onClick={() => onToolChange('inspect')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              tool === 'inspect'
                ? 'bg-[#222228] text-[#E5A93B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>התבוננות</span>
          </button>
        </div>
      </div>

      {/* Contextual Controls based on active tool */}
      {tool === 'brush' && (
        <>
          {/* Brush Style Selection */}
          <div className="px-4 py-4 border-t border-[#27272A]">
            <div className="text-xs font-medium text-[#A1A1AA] mb-2.5">אופי המשיכה</div>
            <div className="grid grid-cols-2 gap-1.5">
              {BRUSH_STYLES.map((item) => {
                const active = brush.style === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onBrushChange({ style: item.id })}
                    className={`py-2 px-3 rounded-[6px] text-xs font-medium text-right transition-colors duration-150 cursor-pointer whitespace-nowrap border ${
                      active
                        ? 'bg-[#E5A93B]/12 border-[#E5A93B]/60 text-[#F4F4F5]'
                        : 'bg-[#0D0D10] border-[#27272A] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-[#3F3F46]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[12px] leading-relaxed text-[#71717A]">
              {BRUSH_STYLES.find((s) => s.id === brush.style)?.hint}
            </p>
          </div>

          {/* Sliders */}
          <div className="px-4 py-4 border-t border-[#27272A] space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="slider-size" className="text-[#D4D4D8]">
                  גודל תמונה
                </label>
                <span className="font-mono tabular-nums text-[#A1A1AA]">{brush.size}px</span>
              </div>
              <input
                id="slider-size"
                type="range"
                min={64}
                max={320}
                step={4}
                value={brush.size}
                onChange={(e) => onBrushChange({ size: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="slider-spacing" className="text-[#D4D4D8]">
                  ריווח בשובל
                </label>
                <span className="font-mono tabular-nums text-[#A1A1AA]">{brush.spacing}%</span>
              </div>
              <input
                id="slider-spacing"
                type="range"
                min={25}
                max={160}
                step={5}
                value={brush.spacing}
                onChange={(e) => onBrushChange({ spacing: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="slider-scatter" className="text-[#D4D4D8]">
                  זווית ופיזור
                </label>
                <span className="font-mono tabular-nums text-[#A1A1AA]">{brush.scatter}°</span>
              </div>
              <input
                id="slider-scatter"
                type="range"
                min={0}
                max={45}
                step={1}
                value={brush.scatter}
                onChange={(e) => onBrushChange({ scatter: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="slider-opacity" className="text-[#D4D4D8]">
                  שקיפות
                </label>
                <span className="font-mono tabular-nums text-[#A1A1AA]">{brush.opacity}%</span>
              </div>
              <input
                id="slider-opacity"
                type="range"
                min={20}
                max={100}
                step={5}
                value={brush.opacity}
                onChange={(e) => onBrushChange({ opacity: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>
          </div>

          {/* Order & Film Filter */}
          <div className="px-4 py-4 border-t border-[#27272A] space-y-4">
            <div>
              <div className="text-xs font-medium text-[#A1A1AA] mb-2">סדר הופעה</div>
              <div className="grid grid-cols-2 gap-1 bg-[#0D0D10] p-1 rounded-[6px] border border-[#27272A]/80">
                {ORDER_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onBrushChange({ order: m.id })}
                    className={`py-1.5 text-xs font-medium rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      brush.order === m.id
                        ? 'bg-[#222228] text-[#F4F4F5]'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#A1A1AA] mb-2">פילטר פילם</div>
              <div className="grid grid-cols-2 gap-1.5">
                {FILM_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onBrushChange({ filter: f.id })}
                    className={`py-1.5 px-2.5 text-xs font-medium rounded-[5px] transition-colors duration-150 cursor-pointer whitespace-nowrap border ${
                      brush.filter === f.id
                        ? 'bg-[#222228] border-[#E5A93B]/60 text-[#F4F4F5]'
                        : 'bg-[#0D0D10] border-[#27272A] text-[#A1A1AA] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {tool === 'excavate' && (
        <div className="px-4 py-4 border-t border-[#27272A] space-y-4">
          <p className="text-[13px] leading-relaxed text-[#A1A1AA]">
            גרד בעדינות על השכבה הפעילה (<span className="text-[#F4F4F5] font-medium">{activeLayerName}</span>) כדי לקלף אותה ולחשוף זיכרונות משכבות הזמן שמתחת.
          </p>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="slider-excavate-size" className="text-[#D4D4D8]">
                קוטר גירוד
              </label>
              <span className="font-mono tabular-nums text-[#A1A1AA]">
                {brush.excavateSize}px
              </span>
            </div>
            <input
              id="slider-excavate-size"
              type="range"
              min={30}
              max={260}
              step={5}
              value={brush.excavateSize}
              onChange={(e) => onBrushChange({ excavateSize: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="slider-excavate-soft" className="text-[#D4D4D8]">
                רכות שוליים
              </label>
              <span className="font-mono tabular-nums text-[#A1A1AA]">
                {brush.excavateSoftness}%
              </span>
            </div>
            <input
              id="slider-excavate-soft"
              type="range"
              min={10}
              max={95}
              step={5}
              value={brush.excavateSoftness}
              onChange={(e) => onBrushChange({ excavateSoftness: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>
        </div>
      )}

      {tool === 'inspect' && (
        <div className="px-4 py-4 border-t border-[#27272A] space-y-3">
          <p className="text-[13px] leading-relaxed text-[#A1A1AA]">
            לחץ על כל תמונה שצוירה על הקנבס כדי לפתוח אותה בהגדלה, לראות מאיזו שכבת זמן היא הגיעה או לבודד אותה לציור.
          </p>
          <div className="text-xs text-[#71717A] flex items-center gap-2 pt-1">
            <span>זיכרונות על הקנבס</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#F4F4F5]">{totalStamps}</span>
          </div>
        </div>
      )}

      {/* Paper / Surface Selector at bottom of sidebar */}
      <div className="mt-auto px-4 py-4 border-t border-[#27272A]">
        <div className="text-xs font-medium text-[#A1A1AA] mb-2.5">מצע הקנבס</div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['darkroom', 'archival', 'gallery'] as CanvasPaper[]).map((key) => {
            const active = paper === key;
            const info = PAPER_COLORS[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onPaperChange(key)}
                className={`flex flex-col items-center gap-1.5 py-2 px-1.5 rounded-[6px] text-[11px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'border-[#E5A93B] bg-[#222228] text-[#F4F4F5]'
                    : 'border-[#27272A] bg-[#0D0D10] text-[#A1A1AA] hover:text-[#F4F4F5]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-4 h-4 rounded-full border border-white/20"
                  style={{ backgroundColor: info.dot }}
                />
                <span>{info.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
