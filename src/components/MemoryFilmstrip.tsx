import React, { useRef, useState } from 'react';
import { Camera, Check, ImagePlus, X } from 'lucide-react';
import { MemoryAsset } from '../types/studio';

interface MemoryFilmstripProps {
  memories: MemoryAsset[];
  nextMemoryId: string | null;
  hasCanvasContent: boolean;
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onRemoveMemory: (id: string) => void;
  onSampleCanvas: () => void;
}

export const MemoryFilmstrip: React.FC<MemoryFilmstripProps> = ({
  memories,
  nextMemoryId,
  hasCanvasContent,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onUploadFiles,
  onRemoveMemory,
  onSampleCanvas,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const selectedCount = memories.filter((m) => m.selected).length;

  return (
    <section
      aria-label="סרט צילום הזיכרונות"
      className="h-[138px] shrink-0 bg-[#111114] border-t border-[#27272A] flex items-stretch select-none"
    >
      {/* Action Column */}
      <div className="w-[216px] shrink-0 px-4 py-3 border-l border-[#27272A] flex flex-col justify-between">
        <div className="flex flex-col gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#F4F4F5] bg-[#1E1E24] hover:bg-[#27272F] border border-[#32323A] rounded-[6px] transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
            <span>העלה תמונות אישיות</span>
          </button>

          <button
            type="button"
            onClick={onSampleCanvas}
            disabled={!hasCanvasContent}
            title="שומר את הקנבס הנוכחי ככרטיס זיכרון חדש בסרט הצילום"
            className="inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:text-[#F4F4F5] bg-transparent hover:bg-[#1A1A20] border border-[#27272A] rounded-[6px] transition-colors duration-150 cursor-pointer whitespace-nowrap disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Camera className="w-3.5 h-3.5 text-[#A1A1AA]" aria-hidden="true" />
            <span>דגום זיכרון מהקנבס</span>
          </button>
        </div>

        <div className="text-[11px] text-[#71717A] truncate">
          גרור קבצים או הדבק <span className="font-mono text-[#A1A1AA]">Ctrl+V</span>
        </div>
      </div>

      {/* Contact Sheet Strip */}
      <div className="flex-1 min-w-0 flex flex-col px-4 py-2.5">
        <div className="flex items-center justify-between gap-4 mb-2 text-xs">
          <div className="flex items-center gap-2 text-[#A1A1AA] min-w-0">
            <span className="text-[#F4F4F5] font-medium whitespace-nowrap">סרט הזיכרונות</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              {selectedCount} / {memories.length} פעילים במברשת
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#A1A1AA] shrink-0">
            <button
              type="button"
              onClick={onSelectAll}
              className="hover:text-[#F4F4F5] transition-colors cursor-pointer whitespace-nowrap"
            >
              בחר הכל
            </button>
            <span aria-hidden="true" className="text-[#3F3F46]">
              /
            </span>
            <button
              type="button"
              onClick={onDeselectAll}
              className="hover:text-[#F4F4F5] transition-colors cursor-pointer whitespace-nowrap"
            >
              נקה בחירה
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-center gap-2.5 overflow-x-auto darkroom-scroll pb-1">
          {memories.map((memory, idx) => {
            const isNext = memory.id === nextMemoryId && memory.selected;
            const hasFailed = failedIds[memory.id];

            return (
              <div
                key={memory.id}
                onClick={() => onToggleSelect(memory.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleSelect(memory.id);
                  }
                }}
                aria-pressed={memory.selected}
                title={`${memory.title} — לחץ להפעלה או הסרה מהמברשת`}
                className={`group relative shrink-0 w-[108px] h-[82px] rounded-[5px] overflow-hidden border transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:outline-offset-2 ${
                  memory.selected
                    ? isNext
                      ? 'border-[#E5A93B] ring-1 ring-[#E5A93B]/60 opacity-100'
                      : 'border-[#52525B] opacity-100 hover:border-[#A1A1AA]'
                    : 'border-[#27272A] opacity-40 hover:opacity-70 grayscale-[40%]'
                }`}
              >
                {hasFailed ? (
                  <div className="w-full h-full bg-[#18181D] flex flex-col items-center justify-center p-2 text-center">
                    <span className="text-[10px] text-[#A1A1AA] line-clamp-2">{memory.title}</span>
                  </div>
                ) : (
                  <img
                    src={memory.url}
                    alt={memory.title}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedIds((prev) => ({ ...prev, [memory.id]: true }))}
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Measured readability scrim at bottom of thumbnail */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-1.5 pt-4 pb-1 flex items-end justify-between gap-1">
                  <span className="text-[10px] font-medium text-[#F4F4F5] truncate">
                    {memory.title}
                  </span>
                  <span className="font-mono text-[9px] tabular-nums text-[#D4D4D8]/80 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                {/* Selection checkmark */}
                {memory.selected && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center ${
                      isNext ? 'bg-[#E5A93B] text-[#09090B]' : 'bg-black/70 text-[#F4F4F5]'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[2.75]" />
                  </span>
                )}

                {/* Remove button for personal / sampled memories */}
                {memory.source !== 'curated' && (
                  <button
                    type="button"
                    aria-label={`הסר את ${memory.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveMemory(memory.id);
                    }}
                    className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-black/75 text-[#D4D4D8] hover:text-white hover:bg-rose-600/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
