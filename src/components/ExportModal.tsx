import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../utils/canvasPainter';

export type ExportFormat = 'png' | 'jpeg';

interface ExportModalProps {
  open: boolean;
  previewUrl: string | null;
  format: ExportFormat;
  onFormatChange: (format: ExportFormat) => void;
  onDownload: () => void;
  onCopy: () => Promise<boolean>;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  previewUrl,
  format,
  onFormatChange,
  onDownload,
  onCopy,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !previewUrl) return null;

  const handleCopyClick = async () => {
    const ok = await onCopy();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ייצוא יצירה"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#141418] border border-[#27272A] rounded-[8px] overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#27272A]">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#F4F4F5]">ייצוא יצירה</h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5 font-mono tabular-nums">
              {CANVAS_WIDTH} × {CANVAS_HEIGHT} px
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלונית ייצוא"
            className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Rendered artwork preview */}
        <div className="bg-[#09090B] p-6 flex items-center justify-center">
          <img
            src={previewUrl}
            alt="תצוגה מקדימה של היצירה לייצוא"
            className="max-h-[48vh] w-auto rounded-[4px] border border-[#27272A] object-contain shadow-xl"
          />
        </div>

        {/* Format switcher & reliable download / copy controls */}
        <div className="px-6 py-4 border-t border-[#27272A] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 bg-[#0D0D10] p-1 rounded-[6px] border border-[#27272A]">
              <button
                type="button"
                onClick={() => onFormatChange('png')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                  format === 'png'
                    ? 'bg-[#222228] text-[#F4F4F5]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                }`}
              >
                PNG · איכות מלאה
              </button>
              <button
                type="button"
                onClick={() => onFormatChange('jpeg')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                  format === 'jpeg'
                    ? 'bg-[#222228] text-[#F4F4F5]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                }`}
              >
                JPG · קובץ קל
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyClick}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F4F4F5] bg-[#1E1E24] hover:bg-[#27272F] border border-[#32323A] rounded-[6px] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                    <span>הועתק ללוח</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#A1A1AA]" aria-hidden="true" />
                    <span>העתק תמונה</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onDownload}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93B] hover:bg-[#F2BE54] rounded-[6px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>הורד קובץ</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#71717A]">
            טיפ: ניתן גם ללחוץ לחיצה ימנית על התצוגה המקדימה למעלה ולבחור ״שמור תמונה בשם״.
          </p>
        </div>
      </div>
    </div>
  );
};
