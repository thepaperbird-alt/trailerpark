import {ExternalLink, RefreshCw} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {FloatingPlayer} from './components/FloatingPlayer';
import {GenreFilterBar} from './components/GenreFilterBar';
import {HeroShowcase} from './components/HeroShowcase';
import {TopBar} from './components/TopBar';
import {TrailerCard} from './components/TrailerCard';
import type {NavSection, TrailerItem, TrailersResponse} from './types';

function getTodayLocalIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isReleasedOnDate(item: TrailerItem, todayIso: string): boolean {
  if (item.releaseDateIso) {
    return item.releaseDateIso <= todayIso;
  }
  if (item.isReleasedHint !== null) {
    return item.isReleasedHint;
  }
  if (item.releaseYear !== null) {
    return item.releaseYear < Number(todayIso.slice(0, 4));
  }
  return false;
}

function isUpcomingOnDate(item: TrailerItem, todayIso: string): boolean {
  if (item.releaseDateIso) {
    return item.releaseDateIso > todayIso;
  }
  if (item.isReleasedHint !== null) {
    return !item.isReleasedHint;
  }
  if (item.releaseYear !== null) {
    return item.releaseYear >= Number(todayIso.slice(0, 4));
  }
  return true;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-9 animate-pulse" aria-label="Loading official trailers">
      <div className="aspect-[16/9] rounded-xl bg-zinc-100 lg:aspect-auto lg:h-[420px]" />

      <div className="flex gap-2 border-y border-zinc-100 py-4">
        {Array.from({length: 7}).map((_, idx) => (
          <div key={idx} className="h-8 w-20 rounded-lg bg-zinc-100" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({length: 8}).map((_, idx) => (
          <div key={idx} className="space-y-2.5">
            <div className="aspect-[16/10] rounded-lg bg-zinc-100" />
            <div className="flex justify-between gap-4">
              <div className="h-3.5 w-36 rounded bg-zinc-100" />
              <div className="h-3.5 w-20 rounded bg-zinc-100" />
            </div>
            <div className="h-3 w-28 rounded bg-zinc-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState<TrailersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('released');
  const [selectionDayIso, setSelectionDayIso] = useState<string>(() => getTodayLocalIso());
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTrailer, setActiveTrailer] = useState<TrailerItem | null>(null);

  const loadTrailers = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setSelectionDayIso(getTodayLocalIso());

      const url = forceRefresh ? '/api/trailers?refresh=1' : '/api/trailers';
      const res = await fetch(url);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {error?: string} | null;
        throw new Error(body?.error || `Request failed (${res.status})`);
      }

      const payload = (await res.json()) as TrailersResponse;
      setData(payload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach IGN Movie Trailers right now.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadTrailers(false);
  }, [loadTrailers]);

  const handleSelectNav = (nav: NavSection) => {
    setSelectionDayIso(getTodayLocalIso());
    setActiveNav(nav);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const allTrailers = data?.trailers ?? [];

  const sectionScopedTrailers = useMemo(() => {
    if (activeNav === 'released') {
      return allTrailers
        .filter((t) => isReleasedOnDate(t, selectionDayIso))
        .sort((a, b) => {
          const dateA = a.releaseDateIso || '0000-00-00';
          const dateB = b.releaseDateIso || '0000-00-00';
          if (dateA !== dateB) return dateB.localeCompare(dateA);
          return b.viewCount - a.viewCount;
        });
    }
    if (activeNav === 'upcoming') {
      return allTrailers
        .filter((t) => isUpcomingOnDate(t, selectionDayIso))
        .sort((a, b) => {
          const dateA = a.releaseDateIso || '9999-12-31';
          const dateB = b.releaseDateIso || '9999-12-31';
          if (dateA !== dateB) return dateA.localeCompare(dateB);
          return b.viewCount - a.viewCount;
        });
    }
    if (activeNav === 'movies') {
      return allTrailers.filter((t) => t.format === 'Movie');
    }
    return allTrailers.filter((t) => t.format === 'Series');
  }, [allTrailers, activeNav, selectionDayIso]);

  const countsByGenre = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of sectionScopedTrailers) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [sectionScopedTrailers]);

  const availableGenres = useMemo(() => {
    return Object.entries(countsByGenre)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([genre]) => genre);
  }, [countsByGenre]);

  useEffect(() => {
    if (selectedGenre !== 'All' && !countsByGenre[selectedGenre]) {
      setSelectedGenre('All');
    }
  }, [selectedGenre, countsByGenre]);

  const visibleTrailers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionScopedTrailers.filter((item) => {
      if (selectedGenre !== 'All' && item.category !== selectedGenre) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.releaseDate.toLowerCase().includes(q) ||
        item.trailerType.toLowerCase().includes(q) ||
        item.cast.some((actor) => actor.toLowerCase().includes(q))
      );
    });
  }, [sectionScopedTrailers, selectedGenre, searchQuery]);

  const featuredHeroList = useMemo(() => {
    const pool = [...sectionScopedTrailers];
    const topPopular = pool
      .slice(0, 24)
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, 4);
    return topPopular.length > 0 ? topPopular : pool.slice(0, 4);
  }, [sectionScopedTrailers]);

  const showHero = selectedGenre === 'All' && searchQuery.trim() === '';

  const activeIndex = activeTrailer
    ? visibleTrailers.findIndex((t) => t.id === activeTrailer.id)
    : -1;

  const handlePrevTrailer = () => {
    if (activeIndex > 0) {
      setActiveTrailer(visibleTrailers[activeIndex - 1]);
    }
  };

  const handleNextTrailer = () => {
    if (activeIndex >= 0 && activeIndex < visibleTrailers.length - 1) {
      setActiveTrailer(visibleTrailers[activeIndex + 1]);
    }
  };

  const hasActiveFilter = selectedGenre !== 'All' || searchQuery.trim() !== '';

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <TopBar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-8">
        {loading ? (
          <LoadingSkeleton />
        ) : error && !data ? (
          <div className="mx-auto my-20 max-w-md rounded-xl border border-zinc-200 bg-zinc-50/70 p-8 text-center">
            <p className="text-sm font-semibold text-zinc-950">
              Unable to load trailers
            </p>
            <p className="mt-2 font-mono text-xs leading-relaxed text-zinc-500">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void loadTrailers(true)}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 font-mono text-xs text-white transition-colors hover:bg-zinc-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Full-width Featured Hero for current section */}
            {showHero && featuredHeroList.length > 0 && (
              <HeroShowcase
                key={activeNav}
                featured={featuredHeroList}
                onPlay={setActiveTrailer}
              />
            )}

            {/* Genre Filter Strip */}
            <GenreFilterBar
              genres={availableGenres}
              selectedGenre={selectedGenre}
              onSelectGenre={setSelectedGenre}
            />

            {/* Direct Official Trailers Grid */}
            <section aria-label="Official trailers">
              {visibleTrailers.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleTrailers.map((trailer) => (
                    <TrailerCard
                      key={trailer.id}
                      trailer={trailer}
                      onPlay={setActiveTrailer}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-6 py-14 text-center">
                  <p className="text-sm font-medium text-zinc-900">
                    No matching trailers
                  </p>
                  <p className="mt-1.5 font-mono text-xs text-zinc-500">
                    Try another search term or switch categories.
                  </p>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedGenre('All');
                      }}
                      className="mt-4 cursor-pointer rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 font-mono text-xs text-zinc-900 transition-colors hover:border-zinc-950"
                    >
                      Show all
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="mt-14 border-t border-zinc-200/80 bg-white">
        <div className="mx-auto flex max-w-[1380px] flex-col gap-3 px-4 py-6 font-mono text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span>Source:</span>
            <a
              href={data?.channelUrl || 'https://www.youtube.com/@IGNMovieTrailers'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-zinc-800 underline decoration-zinc-300 underline-offset-4 transition-colors hover:text-zinc-950 hover:decoration-zinc-950"
            >
              <span>youtube.com/@IGNMovieTrailers</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => void loadTrailers(true)}
            disabled={refreshing}
            className="inline-flex cursor-pointer items-center gap-1.5 self-start text-zinc-700 transition-colors hover:text-zinc-950 disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{refreshing ? 'Refreshing' : 'Refresh feed'}</span>
          </button>
        </div>
      </footer>

      {/* Floating YouTube Player */}
      {activeTrailer && (
        <FloatingPlayer
          trailer={activeTrailer}
          onClose={() => setActiveTrailer(null)}
          onPrev={handlePrevTrailer}
          onNext={handleNextTrailer}
          hasPrev={activeIndex > 0}
          hasNext={activeIndex >= 0 && activeIndex < visibleTrailers.length - 1}
        />
      )}
    </div>
  );
}
