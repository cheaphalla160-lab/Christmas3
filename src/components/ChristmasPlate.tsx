import type { RefObject } from 'react';
import { Check, Volume2 } from 'lucide-react';
import { VOCAB_ITEMS, TARGET_PER_ITEM, type VocabId } from '../data/vocab';
import { VocabSticker } from './VocabSticker';

interface ChristmasPlateProps {
  counts: Record<VocabId, number>;
  showWords: boolean;
  onSpeakItem: (id: VocabId) => void;
  highlightId?: VocabId | null;
  recentlyAddedKey?: string | null;
  registerSlotRef?: (id: VocabId, el: HTMLDivElement | null) => void;
  plateRef?: RefObject<HTMLDivElement | null>;
  draggingVocabId?: VocabId | null;
  isOverPlate?: boolean;
  hoverSlotId?: VocabId | null;
  compact?: boolean;
  interactive?: boolean;
}

export function ChristmasPlate({
  counts,
  showWords,
  onSpeakItem,
  highlightId = null,
  recentlyAddedKey = null,
  registerSlotRef,
  plateRef,
  draggingVocabId = null,
  isOverPlate = false,
  hoverSlotId = null,
  compact = false,
  interactive = true,
}: ChristmasPlateProps) {
  const isDraggingFull =
    draggingVocabId !== null && counts[draggingVocabId] >= TARGET_PER_ITEM;
  const isDraggingActive = draggingVocabId !== null;

  return (
    <div className="relative w-full">
      {/* Subtle drop prompt floating cleanly above the plate rim while dragging */}
      {isDraggingActive && (
        <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-30">
          <span
            className={`px-3 py-1 rounded-xl text-xs font-display font-semibold shadow-sm whitespace-nowrap transition-colors ${
              isDraggingFull
                ? 'bg-[#C83232] text-white'
                : isOverPlate
                ? 'bg-[#1E6B4B] text-white'
                : 'bg-[#FFFDF7] text-[#6F5317] border border-[#E7C986]'
            }`}
          >
            {isDraggingFull
              ? 'Already 3/3 — release outside'
              : isOverPlate
              ? 'Release to place on plate!'
              : 'Drop onto your plate'}
          </span>
        </div>
      )}

      {/* Subtle porcelain rim accent framing the festive plate */}
      <div
        ref={plateRef}
        className={`plate-porcelain relative mx-auto rounded-[2.25rem] border-[3px] transition-all duration-150 ${
          isDraggingActive && isDraggingFull && isOverPlate
            ? 'border-[#C83232] ring-4 ring-[#C83232]/20 scale-[1.01]'
            : isDraggingActive && isOverPlate
            ? 'border-[#1E6B4B] ring-4 ring-[#1E6B4B]/20 scale-[1.015]'
            : isDraggingActive && !isDraggingFull
            ? 'border-[#D9941E] ring-4 ring-[#D9941E]/15'
            : 'border-[#E7C986]'
        } ${compact ? 'px-3 py-3 sm:px-5 sm:py-4' : 'px-3 py-3.5 sm:px-5 sm:py-4'}`}
      >
        {/* Inner delicate hairline plate ring */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[6px] rounded-[1.85rem] border transition-colors ${
            isDraggingActive && !isDraggingFull
              ? 'border-dashed border-[#D9941E]/70'
              : 'border-[#DFECF4]'
          }`}
        />

        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {VOCAB_ITEMS.map((item) => {
            const count = counts[item.id];
            const isComplete = count >= TARGET_PER_ITEM;
            const isTargetHint = highlightId === item.id;
            const isMatchingDrag =
              draggingVocabId === item.id && !isComplete && showWords;
            const isHoveredSlot = hoverSlotId === item.id && draggingVocabId !== null;

            return (
              <button
                key={item.id}
                type="button"
                disabled={!interactive}
                onClick={() => onSpeakItem(item.id)}
                ref={(el) => registerSlotRef?.(item.id, el as HTMLDivElement | null)}
                title={`Listen to "${item.word}"`}
                className={`group relative flex flex-col items-center rounded-2xl px-2 py-2 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83232] ${
                  interactive ? 'cursor-pointer hover:bg-[#F2F7FB]' : 'cursor-default'
                } ${
                  isHoveredSlot && draggingVocabId === item.id && !isComplete
                    ? 'bg-[#E5F6EC] ring-2 ring-[#1E6B4B] scale-[1.03]'
                    : isMatchingDrag
                    ? 'bg-[#FFF8E6] ring-2 ring-[#D9941E]'
                    : isComplete
                    ? 'bg-[#EDF7F2] ring-1 ring-[#1E6B4B]/25'
                    : isTargetHint
                    ? 'bg-[#FFF8E8] ring-2 ring-[#D9941E]'
                    : 'bg-white/65 ring-1 ring-[#E2ECF2]'
                }`}
              >
                {/* 3 fixed-image slots inside the plate */}
                <div className="flex items-center justify-center gap-1 min-h-[42px] sm:min-h-[46px]">
                  {[0, 1, 2].map((slotIdx) => {
                    const filled = slotIdx < count;
                    const slotKey = `${item.id}-${slotIdx}`;
                    const isFresh = recentlyAddedKey === slotKey;

                    return (
                      <div
                        key={slotIdx}
                        className={`relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all ${
                          filled
                            ? isFresh
                              ? 'animate-sticker-pop'
                              : ''
                            : 'border border-dashed border-[#B9CEDC] bg-[#F7FAFC]/80'
                        }`}
                      >
                        {filled ? (
                          <VocabSticker
                            item={item}
                            sizeClass="w-9 h-9 sm:w-10 sm:h-10"
                            imgPaddingClass="p-0.5"
                            shape="circle"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="text-[11px] font-mono text-[#9CB3C2] tabular-nums"
                          >
                            {slotIdx + 1}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Label & count row */}
                <div className="mt-1.5 w-full flex flex-col items-center gap-0.5">
                  <div className="flex items-center justify-center gap-1 w-full">
                    {showWords ? (
                      <span
                        className={`font-display text-[12px] sm:text-[13px] font-semibold leading-tight truncate ${
                          isComplete ? 'text-[#1E6B4B]' : 'text-[#17302A]'
                        }`}
                      >
                        {item.word}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#48655E]">
                        <Volume2 className="w-3 h-3" />
                        Tap to hear
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-1 text-[11px] font-mono tabular-nums font-medium">
                    {isComplete ? (
                      <span className="inline-flex items-center gap-0.5 text-[#1E6B4B]">
                        <Check className="w-3 h-3 stroke-[2.75]" />
                        3/3
                      </span>
                    ) : (
                      <span className="text-[#56716B]">
                        {count}/{TARGET_PER_ITEM}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
