import { useState } from 'react';
import type { VocabItem } from '../data/vocab';

interface VocabStickerProps {
  item: VocabItem;
  sizeClass?: string;
  imgPaddingClass?: string;
  shape?: 'circle' | 'rounded' | 'plain';
  className?: string;
  draggable?: boolean;
}

export function VocabSticker({
  item,
  sizeClass = 'w-16 h-16',
  imgPaddingClass = 'p-1',
  shape = 'circle',
  className = '',
  draggable = false,
}: VocabStickerProps) {
  const [failed, setFailed] = useState(false);

  const shapeClasses =
    shape === 'circle'
      ? 'rounded-full bg-white shadow-[0_6px_16px_rgba(23,48,42,0.12)] ring-2 ring-white'
      : shape === 'rounded'
      ? 'rounded-2xl bg-white shadow-[0_4px_12px_rgba(23,48,42,0.08)] ring-1 ring-[#DCE6EE]'
      : 'rounded-xl bg-white';

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden select-none shrink-0 ${sizeClass} ${shapeClasses} ${className}`}
    >
      {failed ? (
        <div
          className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-[#F4F8FB] to-[#E6EFF5] text-[#17302A]"
          aria-label={item.word}
        >
          <span className="text-2xl leading-none">{item.fallbackSymbol}</span>
        </div>
      ) : (
        <img
          src={item.imageUrl}
          alt={item.word}
          referrerPolicy="no-referrer"
          draggable={draggable}
          onError={() => setFailed(true)}
          className={`w-full h-full object-contain pointer-events-none select-none ${imgPaddingClass}`}
        />
      )}
    </div>
  );
}
