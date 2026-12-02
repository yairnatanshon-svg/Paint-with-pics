import React, { useEffect } from 'react';
import { Brush, X } from 'lucide-react';
import { MemoryAsset, PaintedStamp } from '../types/studio';

interface MemoryLightboxProps {
  stamp: PaintedStamp | null;
  memory: MemoryAsset | null;
  layerName: string;
  onClose: () => void;
  onIsolateMemory: (memoryId: string) => void;
}

const SOURCE_LABELS: Record<MemoryAsset['source'], string> = {
  curated: 'אוסף השראה',
  personal: 'תמונה אישית',
  sampled: 'דגימה מהקנבס',
};

const STYLE_LABELS: Record<PaintedStamp['style'], string> = {
  polaroid: 'פולארויד',
  mosaic: 'פסיפס',
  filmstrip: 'סרט נע',
  velocity: 'מהירות',
};

export const MemoryLightbox: React.FC<MemoryLightboxProps> = ({
  stamp,
  memory,
  layerName,
  onClose,
  onIsolateMemory,
}) => {
  useEffect(() => {
    if (!stamp) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [stamp, onClose]);

  if (!stamp || !memory) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`התבוננות בזיכרון: ${memory.title}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl bg-[#141418] border border-[#27272A] rounded-[8px] overflow-hidden shadow-2xl"
      >
        {/* High-contrast close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור תצוגה"
          className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-black/75 text-[#F4F4F5] hover:bg-black flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Full-bleed photograph display */}
        <div className="bg-[#09090B] flex items-center justify-center max-h-[68vh] overflow-hidden">
          <img
            src={memory.url}
            alt={memory.title}
            referrerPolicy="no-referrer"
            className="max-h-[68vh] w-auto object-contain"
          />
        </div>

        {/* Clean unboxed editorial metadata bar */}
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#27272A]">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#F4F4F5] mb-1">
              {memory.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
              <span>{SOURCE_LABELS[memory.source]}</span>
              <span aria-hidden="true">·</span>
              <span>שכבה: {layerName}</span>
              <span aria-hidden="true">·</span>
              <span>סגנון: {STYLE_LABELS[stamp.style]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                פריים #{String(stamp.frameNumber).padStart(2, '0')} · {stamp.stampedAt}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onIsolateMemory(memory.id);
              onClose();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93B] hover:bg-[#F2BE54] rounded-[6px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Brush className="w-3.5 h-3.5" aria-hidden="true" />
            <span>צייר רק עם תמונה זו</span>
          </button>
        </div>
      </div>
    </div>
  );
};
