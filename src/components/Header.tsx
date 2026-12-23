export type AppTab = 'play' | 'words' | 'leaderboard';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onPrimaryAction: () => void;
  primaryLabel: string;
}

export function Header({
  activeTab,
  onSelectTab,
  onPrimaryAction,
  primaryLabel,
}: HeaderProps) {
  const navItems: { id: AppTab; label: string }[] = [
    { id: 'play', label: 'Play' },
    { id: 'words', label: 'Word Bank' },
    { id: 'leaderboard', label: 'Leaderboard' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-[#D8E5EE]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('play')}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#17302A] hover:text-[#C83232] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C83232]"
        >
          Christmas Catch
        </button>

        {/* Zone 2: Clean single-line text navigation */}
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-5 sm:gap-7 text-sm sm:text-[15px] font-semibold"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C83232] ${
                  isActive
                    ? 'text-[#C83232]'
                    : 'text-[#48655E] hover:text-[#17302A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[19px] h-[2.5px] rounded-full bg-[#C83232]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden sm:flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#C83232] hover:bg-[#A82525] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83232]"
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
