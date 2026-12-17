import { Moon, Sun } from 'lucide-react';

export type ActiveSection =
  | 'stack'
  | 'wire'
  | 'signals'
  | 'capital'
  | 'operations';

interface TopBarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function TopBar({
  activeSection,
  onSelectSection,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const navItems: { id: ActiveSection; label: string }[] = [
    { id: 'stack', label: 'Four-Layer Stack' },
    { id: 'wire', label: 'Live Wire & 8-K' },
    { id: 'signals', label: 'Signals & Projects' },
    { id: 'capital', label: 'Capital & Backers' },
    { id: 'operations', label: 'Day-to-Day AI' },
  ];

  const renderNavLinks = (mobile = false) =>
    navItems.map((item) => {
      const isActive = activeSection === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelectSection(item.id)}
          className={`relative h-full inline-flex items-center font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm ${
            mobile ? 'text-xs px-0.5' : 'text-xs sm:text-sm'
          } ${
            isActive
              ? 'text-[#141413] dark:text-[#F4F3EF]'
              : 'text-[#66645E] dark:text-[#9E9B93] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
          }`}
        >
          {item.label}
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-[#141413] dark:bg-[#F4F3EF]"
            />
          )}
        </button>
      );
    });

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#F8F7F4]/95 dark:bg-[#0E0E0D]/95 backdrop-blur-md border-b border-[#E4E2DC] dark:border-[#262522]">
      {/* Row 1: Wordmark + Desktop Nav (md+) + Theme Toggle */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection('stack')}
          className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#141413] dark:text-[#F4F3EF] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm"
        >
          CapStack Atlas
        </button>

        {/* Zone 2 (Desktop md+): Clean single-line text navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex h-full items-center gap-6 lg:gap-8 overflow-x-auto no-scrollbar"
        >
          {renderNavLinks(false)}
        </nav>

        {/* Zone 3: Single display utility action (Read-only interface) */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#141413] dark:text-[#F4F3EF] bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#141413] dark:hover:border-[#9E9B93] transition-colors rounded-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Row 2 (Mobile < md only): Full-width swipeable navigation bar */}
      <nav
        aria-label="Mobile primary navigation"
        className="md:hidden h-11 px-4 border-t border-[#ECEAE4] dark:border-[#22211E] flex items-center gap-5 overflow-x-auto no-scrollbar"
      >
        {renderNavLinks(true)}
      </nav>
    </header>
  );
}
