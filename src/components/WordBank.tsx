import { useState } from 'react';
import { Volume2, Play } from 'lucide-react';
import { VOCAB_ITEMS, type VocabId } from '../data/vocab';
import { audioEngine } from '../utils/audio';
import { VocabSticker } from './VocabSticker';

interface WordBankProps {
  onStartGame: () => void;
}

export function WordBank({ onStartGame }: WordBankProps) {
  const [activeId, setActiveId] = useState<VocabId | null>(null);
  const [hideMeanings, setHideMeanings] = useState(false);

  const handleSpeak = (id: VocabId, word: string, rate = 0.92) => {
    audioEngine.unlock();
    setActiveId(id);
    audioEngine.speakWord(word, rate, true);
    window.setTimeout(() => {
      setActiveId((curr) => (curr === id ? null : curr));
    }, 900);
  };

  return (
    <section className="w-full py-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17302A]">
            Christmas Word Bank
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#48655E]">
            Same 6 fixed illustrations used in the game. Tap any card to listen and repeat aloud.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setHideMeanings((v) => !v)}
            className="px-4 py-2 rounded-xl bg-white hover:bg-[#EDF3F7] text-[#17302A] text-sm font-semibold border border-[#D8E5EE] transition-colors cursor-pointer whitespace-nowrap"
          >
            {hideMeanings ? 'Show Chinese' : 'Hide Chinese'}
          </button>
          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C83232] hover:bg-[#A82525] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Practice in Game
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {VOCAB_ITEMS.map((item, idx) => {
          const isSpeaking = activeId === item.id;
          return (
            <article
              key={item.id}
              className={`flex flex-col rounded-3xl bg-white p-5 sm:p-6 border transition-all duration-150 ${
                isSpeaking
                  ? 'border-[#C83232] shadow-[0_14px_30px_-14px_rgba(200,50,50,0.28)]'
                  : 'border-[#DCE6EE] shadow-[0_10px_28px_-18px_rgba(23,48,42,0.16)]'
              }`}
            >
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleSpeak(item.id, item.word, 0.92)}
                  aria-label={`Hear ${item.word}`}
                  className="shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83232] rounded-2xl"
                >
                  <VocabSticker
                    item={item}
                    sizeClass="w-24 h-24"
                    imgPaddingClass="p-1.5"
                    shape="rounded"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono text-[#56716B] tabular-nums">
                    0{idx + 1} · ×{item.targetCount} per game
                  </div>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#17302A] leading-snug">
                    {item.word}
                  </h2>
                  <p className="text-xs font-mono text-[#5C7771] mt-0.5">
                    {item.ipa}
                  </p>
                  <p className="text-sm font-semibold text-[#1E6B4B] mt-1">
                    {hideMeanings ? '— —' : item.zh}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#EAF1F6] flex-1">
                <p className="text-xs text-[#6B828D] font-semibold">{item.syllables}</p>
                <p className="mt-1.5 text-sm text-[#17302A] leading-relaxed">
                  {item.example}
                </p>
                {!hideMeanings && (
                  <p className="mt-0.5 text-xs text-[#56716B] leading-relaxed">
                    {item.exampleZh}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSpeak(item.id, item.word, 0.94)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EDF5F1] hover:bg-[#DFEFE7] text-[#1E6B4B] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Listen
                </button>
                <button
                  type="button"
                  onClick={() => handleSpeak(item.id, item.word, 0.68)}
                  className="px-3 py-2 rounded-xl bg-[#F4F8FB] hover:bg-[#E7EFF5] text-[#48655E] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Slow
                </button>
                <button
                  type="button"
                  onClick={() => handleSpeak(item.id, item.example, 0.9)}
                  className="px-3 py-2 rounded-xl bg-[#F4F8FB] hover:bg-[#E7EFF5] text-[#48655E] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sentence
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
