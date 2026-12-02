import React from 'react';
import { Download } from 'lucide-react';

interface TopBarProps {
  canUndo: boolean;
  canRedo: boolean;
  layersOpen: boolean;
  layerCount: number;
  hasContent: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onToggleLayers: () => void;
  onClearCanvas: () => void;
  onExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  canUndo,
  canRedo,
  layersOpen,
  layerCount,
  hasContent,
  onUndo,
  onRedo,
  onToggleLayers,
  onClearCanvas,
  onExport,
}) => {
  return (
    <header className="h-14 shrink-0 flex items-center justify-between gap-8 px-6 bg-[#09090B] border-b border-[#27272A]">
      {/* Zone 1: Single-line brand wordmark */}
      <span className="font-serif text-xl font-bold tracking-tight text-[#F4F4F5] whitespace-nowrap shrink-0">
        מכחול זיכרון
      </span>

      {/* Zone 2: Clean single-line studio actions */}
      <nav
        aria-label="פעולות קנבס"
        className="flex items-center gap-6 text-sm font-medium text-[#A1A1AA]"
      >
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="בטל פעולה (Ctrl+Z)"
          className="py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F4F4F5] disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:outline-offset-4"
        >
          בטל
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="בצע שוב (Ctrl+Y)"
          className="py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F4F4F5] disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:outline-offset-4"
        >
          בצע שוב
        </button>

        <button
          type="button"
          onClick={onToggleLayers}
          aria-pressed={layersOpen}
          className={`py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:outline-offset-4 ${
            layersOpen
              ? 'text-[#E5A93B] underline decoration-[#E5A93B]/70 underline-offset-8'
              : 'hover:text-[#F4F4F5]'
          }`}
        >
          שכבות זמן (<span className="font-mono tabular-nums">{layerCount}</span>)
        </button>

        <button
          type="button"
          onClick={onClearCanvas}
          disabled={!hasContent}
          className="py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F4F4F5] disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:outline-offset-4"
        >
          נקה קנבס
        </button>
      </nav>

      {/* Zone 3: Single primary CTA */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93B] hover:bg-[#F2BE54] active:scale-[0.98] rounded-[6px] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:outline-offset-2"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>ייצא יצירה</span>
        </button>
      </div>
    </header>
  );
};
