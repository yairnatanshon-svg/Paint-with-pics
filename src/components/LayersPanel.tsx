import React from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { TimeLayer } from '../types/studio';

interface LayersPanelProps {
  open: boolean;
  layers: TimeLayer[];
  activeLayerId: string;
  stampCounts: Record<string, number>;
  onClose: () => void;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onToggleVisibility: (id: string) => void;
  onChangeOpacity: (id: string, opacity: number) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onDeleteLayer: (id: string) => void;
  onRenameLayer: (id: string, name: string) => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  open,
  layers,
  activeLayerId,
  stampCounts,
  onClose,
  onSelectLayer,
  onAddLayer,
  onToggleVisibility,
  onChangeOpacity,
  onMoveLayer,
  onDeleteLayer,
  onRenameLayer,
}) => {
  if (!open) return null;

  // Display top-most layer first in UI (standard visual stacking order)
  const displayLayers = [...layers].reverse();

  return (
    <aside
      aria-label="שכבות זמן"
      className="w-[288px] shrink-0 bg-[#141418] border-r border-[#27272A] flex flex-col select-none"
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#27272A]">
        <h2 className="font-serif text-base font-medium text-[#F4F4F5]">שכבות זמן</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onAddLayer}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#F4F4F5] bg-[#222228] hover:bg-[#2C2C34] rounded-[5px] transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
            <span>שכבה חדשה</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלונית שכבות"
            className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="px-4 py-3 text-xs leading-relaxed text-[#71717A] border-b border-[#27272A]">
        צייר על שכבת העבר ואז מעליה על שכבת ההווה — והשתמש בכלי <span className="text-[#D4D4D8]">גירוד</span> כדי לחשוף הצצות מתחת.
      </p>

      <div className="flex-1 overflow-y-auto darkroom-scroll divide-y divide-[#27272A]">
        {displayLayers.map((layer, revIdx) => {
          const isActive = layer.id === activeLayerId;
          const isTopmost = revIdx === 0;
          const isBottommost = revIdx === displayLayers.length - 1;
          const count = stampCounts[layer.id] ?? 0;

          return (
            <div
              key={layer.id}
              onClick={() => onSelectLayer(layer.id)}
              className={`px-4 py-3.5 transition-colors duration-150 cursor-pointer ${
                isActive ? 'bg-[#1D1D23]' : 'hover:bg-[#19191F]'
              }`}
            >
              <div className="flex items-center gap-2 mb-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVisibility(layer.id);
                  }}
                  aria-label={layer.visible ? 'הסתר שכבה' : 'הצג שכבה'}
                  className={`p-1 rounded transition-colors cursor-pointer ${
                    layer.visible
                      ? 'text-[#D4D4D8] hover:text-[#F4F4F5]'
                      : 'text-[#52525B] hover:text-[#A1A1AA]'
                  }`}
                >
                  {layer.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>

                <input
                  type="text"
                  value={layer.name}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onRenameLayer(layer.id, e.target.value)}
                  aria-label="שם שכבה"
                  className={`flex-1 min-w-0 bg-transparent text-sm font-medium focus:outline-none focus:bg-[#0D0D10] px-1.5 py-0.5 rounded ${
                    isActive ? 'text-[#E5A93B]' : 'text-[#F4F4F5]'
                  }`}
                />

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={isTopmost}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveLayer(layer.id, 'up');
                    }}
                    aria-label="העלה שכבה"
                    className="p-1 text-[#71717A] hover:text-[#F4F4F5] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBottommost}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveLayer(layer.id, 'down');
                    }}
                    aria-label="הורד שכבה"
                    className="p-1 text-[#71717A] hover:text-[#F4F4F5] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={layers.length <= 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteLayer(layer.id);
                    }}
                    aria-label="מחק שכבה"
                    className="p-1 text-[#71717A] hover:text-rose-400 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pr-7">
                <span className="text-[11px] text-[#71717A] whitespace-nowrap">
                  <span className="font-mono tabular-nums">{count}</span> תמונות
                </span>

                <div
                  className="flex items-center gap-2 flex-1 max-w-[130px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={layer.opacity}
                    onChange={(e) => onChangeOpacity(layer.id, Number(e.target.value))}
                    aria-label={`שקיפות שכבה ${layer.name}`}
                    className="studio-slider"
                  />
                  <span className="font-mono tabular-nums text-[11px] text-[#A1A1AA] w-8 text-left">
                    {Math.round(layer.opacity * 100)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
