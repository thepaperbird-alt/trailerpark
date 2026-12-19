import {Search, X} from 'lucide-react';
import type {MouseEvent} from 'react';
import type {NavSection} from '../types';

interface TopBarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: () => void;
}

const NAV_ITEMS: {id: NavSection; label: string; href: string}[] = [
  {id: 'released', label: 'Released', href: '/released'},
  {id: 'upcoming', label: 'Upcoming', href: '/upcoming'},
  {id: 'movies', label: 'Movies', href: '/movies'},
  {id: 'series', label: 'Series', href: '/series'},
  {id: 'games', label: 'Games', href: '/games'},
  {id: 'products', label: 'Products', href: '/products'},
];

const SITE_LOGO_SRC =
  '/assets/aistudio/ce9c4b66-4a9a-41f5-ba23-0ad99c95b949_3da2bd09.webp';

export function TopBar({
  activeNav,
  onSelectNav,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
}: TopBarProps) {
  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, nav: NavSection) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    onSelectNav(nav);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Site logo + brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
              return;
            }
            e.preventDefault();
            onSelectNav('released');
            onSearchChange('');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950"
        >
          <img
            src={SITE_LOGO_SRC}
            alt="TrailerPark logo"
            width={34}
            height={34}
            className="h-8.5 w-8.5 shrink-0 object-contain"
          />
          <span className="flex flex-col items-start">
            <span className="text-[15px] font-semibold leading-tight tracking-tight text-zinc-950">
              TrailerPark
            </span>
            <span className="font-mono text-[10px] leading-tight lowercase tracking-wide text-zinc-400">
              mahesh ravi
            </span>
          </span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary sections"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative whitespace-nowrap shrink-0 py-5 font-mono text-xs tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                  isActive
                    ? 'font-medium text-zinc-950'
                    : 'text-zinc-500 hover:text-zinc-950'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-zinc-950"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary search utility */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit?.();
          }}
          className="relative w-full max-w-[240px] shrink-0 sm:max-w-[270px]"
        >
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search movie, studio, cast..."
            aria-label="Search official trailers and YouTube"
            className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50/70 pr-8 pl-8.5 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-zinc-400 hover:text-zinc-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile sections"
        className="flex items-center gap-5 overflow-x-auto border-t border-zinc-100 px-4 md:hidden no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative whitespace-nowrap shrink-0 py-2.5 font-mono text-xs transition-colors ${
                isActive ? 'font-medium text-zinc-950' : 'text-zinc-500'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-zinc-950"
                />
              )}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
