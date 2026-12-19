import {ExternalLink, Loader2, RefreshCw} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FloatingPlayer} from './components/FloatingPlayer';
import {GenreFilterBar} from './components/GenreFilterBar';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {TopBar} from './components/TopBar';
import {TrailerCard} from './components/TrailerCard';
import type {
  GamePlatformFilter,
  GameReleaseFilter,
  NavSection,
  TrailerItem,
  TrailersResponse,
} from './types';

const VALID_SECTIONS: NavSection[] = [
  'released',
  'upcoming',
  'movies',
  'series',
  'games',
  'products',
];

function getNavFromPathname(): NavSection {
  if (typeof window === 'undefined') return 'released';
  const segment = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if ((VALID_SECTIONS as string[]).includes(segment)) {
    return segment as NavSection;
  }
  return 'released';
}

function getTodayLocalIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/['’‘"`]/g, '')
    .replace(/\(?\b(19\d\d|20[0-3]\d)\b\)?/g, ' ')
    .replace(/\b(official|exclusive|trailer|teaser|movie|film|the|hd|4k|uhd|imax|dolby|new|final)\b/g, ' ')
    .replace(/\bseason\s*(\d+)\b/g, 's$1')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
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
    <div className="space-y-8 animate-pulse" aria-label="Loading official trailers">
      <div className="flex gap-2 border-y border-zinc-100 py-4">
        {Array.from({length: 7}).map((_, idx) => (
          <div key={idx} className="h-8 w-20 rounded-lg bg-zinc-100" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({length: 12}).map((_, idx) => (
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

const GAME_RELEASE_OPTIONS: {id: GameReleaseFilter; label: string}[] = [
  {id: 'all', label: 'All'},
  {id: 'released', label: 'Released'},
  {id: 'unreleased', label: 'Unreleased'},
];

const GAME_PLATFORM_OPTIONS: {id: GamePlatformFilter; label: string}[] = [
  {id: 'xbox', label: 'Xbox'},
  {id: 'all', label: 'All platforms'},
];

export default function App() {
  const [movieData, setMovieData] = useState<TrailersResponse | null>(null);
  const [movieLoading, setMovieLoading] = useState(true);
  const [movieError, setMovieError] = useState<string | null>(null);

  const [gameData, setGameData] = useState<TrailersResponse | null>(null);
  const [gameLoading, setGameLoading] = useState(false);
  const [gameError, setGameError] = useState<string | null>(null);

  const [productData, setProductData] = useState<TrailersResponse | null>(null);
  const [productLoading, setProductLoading] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);

  const [refreshing, setRefreshing] = useState(false);

  const [activeNav, setActiveNav] = useState<NavSection>(() => getNavFromPathname());
  const [selectionDayIso, setSelectionDayIso] = useState<string>(() => getTodayLocalIso());
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [gameReleaseFilter, setGameReleaseFilter] = useState<GameReleaseFilter>('all');
  const [gamePlatformFilter, setGamePlatformFilter] = useState<GamePlatformFilter>('xbox');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [ytSearchResults, setYtSearchResults] = useState<TrailerItem[]>([]);
  const [ytSearchLoading, setYtSearchLoading] = useState(false);
  const [ytSearchError, setYtSearchError] = useState<string | null>(null);
  const [ytSearchCompletedQuery, setYtSearchCompletedQuery] = useState<string>('');
  const searchAbortRef = useRef<AbortController | null>(null);
  const [activeTrailer, setActiveTrailer] = useState<TrailerItem | null>(null);

  // Sync browser back/forward navigation with section state
  useEffect(() => {
    const handlePopState = () => {
      setActiveNav(getNavFromPathname());
      setSelectedGenre('All');
      setSelectionDayIso(getTodayLocalIso());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const loadMovies = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setMovieLoading(true);
      }
      setMovieError(null);
      setSelectionDayIso(getTodayLocalIso());

      const url = forceRefresh ? '/api/trailers?refresh=1' : '/api/trailers';
      const res = await fetch(url);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {error?: string} | null;
        throw new Error(body?.error || `Request failed (${res.status})`);
      }

      const payload = (await res.json()) as TrailersResponse;
      setMovieData(payload);
    } catch (err) {
      setMovieError(
        err instanceof Error
          ? err.message
          : 'Could not reach IGN Movie Trailers right now.',
      );
    } finally {
      setMovieLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadGames = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setGameLoading(true);
      }
      setGameError(null);
      setSelectionDayIso(getTodayLocalIso());

      const url = forceRefresh ? '/api/games?refresh=1' : '/api/games';
      const res = await fetch(url);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {error?: string} | null;
        throw new Error(body?.error || `Request failed (${res.status})`);
      }

      const payload = (await res.json()) as TrailersResponse;
      setGameData(payload);
    } catch (err) {
      setGameError(
        err instanceof Error
          ? err.message
          : 'Could not reach IGN GameTrailers right now.',
      );
    } finally {
      setGameLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadProducts = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setProductLoading(true);
      }
      setProductError(null);
      setSelectionDayIso(getTodayLocalIso());

      const url = forceRefresh ? '/api/products?refresh=1' : '/api/products';
      const res = await fetch(url);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {error?: string} | null;
        throw new Error(body?.error || `Request failed (${res.status})`);
      }

      const payload = (await res.json()) as TrailersResponse;
      setProductData(payload);
    } catch (err) {
      setProductError(
        err instanceof Error
          ? err.message
          : 'Could not load product reveal trailers right now.',
      );
    } finally {
      setProductLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMovies(false);
  }, [loadMovies]);

  useEffect(() => {
    if (activeNav === 'games' && !gameData && !gameLoading && !gameError) {
      void loadGames(false);
    }
  }, [activeNav, gameData, gameLoading, gameError, loadGames]);

  useEffect(() => {
    if (activeNav === 'products' && !productData && !productLoading && !productError) {
      void loadProducts(false);
    }
  }, [activeNav, productData, productLoading, productError, loadProducts]);

  const handleSelectNav = (nav: NavSection) => {
    setSelectionDayIso(getTodayLocalIso());
    setActiveNav(nav);
    setSelectedGenre('All');
    const targetPath = nav === 'released' ? '/' : `/${nav}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const isGamesTab = activeNav === 'games';
  const isProductsTab = activeNav === 'products';
  const searchScope = isProductsTab ? 'products' : isGamesTab ? 'games' : 'film';

  const runYouTubeSearch = useCallback(async (rawQuery: string, scope: 'film' | 'games' | 'products') => {
    const trimmed = rawQuery.trim();
    searchAbortRef.current?.abort();

    if (trimmed.length < 2) {
      setYtSearchResults([]);
      setYtSearchError(null);
      setYtSearchLoading(false);
      setYtSearchCompletedQuery('');
      return;
    }

    const controller = new AbortController();
    searchAbortRef.current = controller;
    setYtSearchLoading(true);
    setYtSearchError(null);

    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(trimmed)}&scope=${encodeURIComponent(scope)}`,
        {signal: controller.signal},
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {error?: string} | null;
        throw new Error(body?.error || `YouTube search failed (${res.status})`);
      }
      const payload = (await res.json()) as TrailersResponse;
      if (controller.signal.aborted) return;
      setYtSearchResults(payload.trailers || []);
      setYtSearchCompletedQuery(trimmed);
    } catch (err) {
      if (controller.signal.aborted) return;
      setYtSearchResults([]);
      setYtSearchCompletedQuery(trimmed);
      setYtSearchError(
        err instanceof Error ? err.message : 'Unable to search YouTube right now.',
      );
    } finally {
      if (!controller.signal.aborted) {
        setYtSearchLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      searchAbortRef.current?.abort();
      setYtSearchResults([]);
      setYtSearchError(null);
      setYtSearchLoading(false);
      setYtSearchCompletedQuery('');
      return;
    }

    const timer = setTimeout(() => {
      void runYouTubeSearch(trimmed, searchScope);
    }, 450);

    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery, searchScope, runYouTubeSearch]);

  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
    };
  }, []);

  const activeFeedData = isProductsTab
    ? productData
    : isGamesTab
      ? gameData
      : movieData;
  const isLoading = isProductsTab
    ? productLoading && !productData
    : isGamesTab
      ? gameLoading && !gameData
      : movieLoading && !movieData;
  const activeError = isProductsTab
    ? productError
    : isGamesTab
      ? gameError
      : movieError;

  const sectionScopedTrailers = useMemo(() => {
    if (isProductsTab) {
      return productData?.trailers ?? [];
    }

    if (isGamesTab) {
      const games = gameData?.trailers ?? [];
      const platformScoped =
        gamePlatformFilter === 'xbox' ? games.filter((g) => g.isXbox) : games;

      if (gameReleaseFilter === 'released') {
        return platformScoped
          .filter((g) => isReleasedOnDate(g, selectionDayIso))
          .sort((a, b) => {
            const dateA = a.releaseDateIso || '0000-00-00';
            const dateB = b.releaseDateIso || '0000-00-00';
            if (dateA !== dateB) return dateB.localeCompare(dateA);
            return b.viewCount - a.viewCount;
          });
      }

      if (gameReleaseFilter === 'unreleased') {
        return platformScoped
          .filter((g) => isUpcomingOnDate(g, selectionDayIso))
          .sort((a, b) => {
            const dateA = a.releaseDateIso || '9999-12-31';
            const dateB = b.releaseDateIso || '9999-12-31';
            if (dateA !== dateB) return dateA.localeCompare(dateB);
            return b.viewCount - a.viewCount;
          });
      }

      return [...platformScoped].sort((a, b) => {
        if (Boolean(a.isXbox) !== Boolean(b.isXbox)) {
          return a.isXbox ? -1 : 1;
        }
        return 0;
      });
    }

    const allTrailers = movieData?.trailers ?? [];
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
  }, [
    isProductsTab,
    productData,
    isGamesTab,
    gameData,
    gamePlatformFilter,
    gameReleaseFilter,
    movieData,
    activeNav,
    selectionDayIso,
  ]);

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
        (item.brand && item.brand.toLowerCase().includes(q)) ||
        (item.platforms && item.platforms.some((p) => p.toLowerCase().includes(q))) ||
        item.cast.some((actor) => actor.toLowerCase().includes(q))
      );
    });
  }, [sectionScopedTrailers, selectedGenre, searchQuery]);

  const trimmedSearch = searchQuery.trim();

  const dedupedYtResults = useMemo(() => {
    if (trimmedSearch.length < 2 || ytSearchResults.length === 0) return [];
    const seenIds = new Set(visibleTrailers.map((t) => t.id));
    const seenKeys = new Set(visibleTrailers.map((t) => normalizeTitleKey(t.title)));
    return ytSearchResults.filter((item) => {
      if (seenIds.has(item.id)) return false;
      const key = normalizeTitleKey(item.title);
      if (key && seenKeys.has(key)) return false;
      seenIds.add(item.id);
      if (key) seenKeys.add(key);
      return true;
    });
  }, [trimmedSearch, ytSearchResults, visibleTrailers]);

  const allDisplayedTrailers = useMemo(() => {
    return dedupedYtResults.length > 0
      ? [...visibleTrailers, ...dedupedYtResults]
      : visibleTrailers;
  }, [visibleTrailers, dedupedYtResults]);

  const activeIndex = activeTrailer
    ? allDisplayedTrailers.findIndex((t) => t.id === activeTrailer.id)
    : -1;

  const handlePrevTrailer = () => {
    if (activeIndex > 0) {
      setActiveTrailer(allDisplayedTrailers[activeIndex - 1]);
    }
  };

  const handleNextTrailer = () => {
    if (activeIndex >= 0 && activeIndex < allDisplayedTrailers.length - 1) {
      setActiveTrailer(allDisplayedTrailers[activeIndex + 1]);
    }
  };

  const handleRefresh = () => {
    if (isProductsTab) {
      void loadProducts(true);
    } else if (isGamesTab) {
      void loadGames(true);
    } else {
      void loadMovies(true);
    }
  };

  const hasActiveFilter =
    selectedGenre !== 'All' ||
    trimmedSearch !== '' ||
    (isGamesTab && (gameReleaseFilter !== 'all' || gamePlatformFilter !== 'xbox'));

  const sourceUrl = isProductsTab || (!isGamesTab && !isProductsTab)
    ? null
    : gameData?.channelUrl || 'https://www.youtube.com/@GameTrailers';

  const sourceLabel = isProductsTab
    ? 'Official brand channels (Apple, Google, Nothing, DJI, Notion, Framer, OpenAI & more)'
    : isGamesTab
      ? 'youtube.com/@GameTrailers'
      : 'IGN, A24, Sony Pictures, MUBI, Netflix, Warner Bros., Universal, NEON, Apple TV, HBO Max & more';

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <TopBar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          if (searchQuery.trim().length >= 2) {
            void runYouTubeSearch(searchQuery, searchScope);
          }
        }}
      />

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        {isLoading ? (
          <LoadingSkeleton />
        ) : activeError && !activeFeedData ? (
          <div className="mx-auto my-20 max-w-md rounded-xl border border-zinc-200 bg-zinc-50/70 p-8 text-center">
            <p className="text-sm font-semibold text-zinc-950">
              Unable to load trailers
            </p>
            <p className="mt-2 font-mono text-xs leading-relaxed text-zinc-500">
              {activeError}
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 font-mono text-xs text-white transition-colors hover:bg-zinc-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <div className="space-y-7">
            {/* Games Release & Platform Controls */}
            {isGamesTab && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div
                  role="group"
                  aria-label="Game release status"
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50/80 p-1"
                >
                  {GAME_RELEASE_OPTIONS.map((opt) => {
                    const active = gameReleaseFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectionDayIso(getTodayLocalIso());
                          setGameReleaseFilter(opt.id);
                        }}
                        aria-pressed={active}
                        className={`h-7 cursor-pointer whitespace-nowrap rounded-md px-3 font-mono text-[11.5px] transition-colors ${
                          active
                            ? 'bg-white font-medium text-zinc-950 shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-950'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  role="group"
                  aria-label="Game platform focus"
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50/80 p-1"
                >
                  {GAME_PLATFORM_OPTIONS.map((opt) => {
                    const active = gamePlatformFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGamePlatformFilter(opt.id)}
                        aria-pressed={active}
                        className={`h-7 cursor-pointer whitespace-nowrap rounded-md px-3 font-mono text-[11.5px] transition-colors ${
                          active
                            ? 'bg-zinc-950 font-medium text-white'
                            : 'text-zinc-500 hover:text-zinc-950'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Genre / Category Filter Strip */}
            {availableGenres.length > 0 && (
              <GenreFilterBar
                genres={availableGenres}
                selectedGenre={selectedGenre}
                onSelectGenre={setSelectedGenre}
              />
            )}

            {/* Direct Official Trailers Grid */}
            <section
              aria-label={
                isProductsTab
                  ? 'Product reveal trailers'
                  : isGamesTab
                    ? 'Official game trailers'
                    : 'Official trailers'
              }
              className="space-y-10"
            >
              {visibleTrailers.length > 0 && (
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleTrailers.map((trailer) => (
                    <TrailerCard
                      key={trailer.id}
                      trailer={trailer}
                      onPlay={setActiveTrailer}
                    />
                  ))}
                </div>
              )}

              {/* Live YouTube Search Results when searching */}
              {trimmedSearch.length >= 2 && (ytSearchLoading || dedupedYtResults.length > 0 || ytSearchError) && (
                <div
                  className={
                    visibleTrailers.length > 0
                      ? 'space-y-5 border-t border-zinc-200/80 pt-8'
                      : 'space-y-5'
                  }
                >
                  <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    <span>
                      {ytSearchLoading
                        ? `Searching YouTube for "${trimmedSearch}"`
                        : `YouTube results · "${ytSearchCompletedQuery || trimmedSearch}"`}
                    </span>
                    {ytSearchLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" aria-hidden="true" />
                    )}
                  </div>

                  {ytSearchLoading && dedupedYtResults.length === 0 ? (
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4 animate-pulse">
                      {Array.from({length: 4}).map((_, idx) => (
                        <div key={idx} className="space-y-2.5">
                          <div className="aspect-[16/10] rounded-lg bg-zinc-100" />
                          <div className="h-3.5 w-32 rounded bg-zinc-100" />
                          <div className="h-3 w-24 rounded bg-zinc-100" />
                        </div>
                      ))}
                    </div>
                  ) : dedupedYtResults.length > 0 ? (
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                      {dedupedYtResults.map((trailer) => (
                        <TrailerCard
                          key={`yt-${trailer.id}`}
                          trailer={trailer}
                          onPlay={setActiveTrailer}
                        />
                      ))}
                    </div>
                  ) : ytSearchError ? (
                    <p className="font-mono text-xs text-zinc-500">{ytSearchError}</p>
                  ) : null}
                </div>
              )}

              {visibleTrailers.length === 0 &&
                !ytSearchLoading &&
                dedupedYtResults.length === 0 && (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-6 py-14 text-center">
                    <p className="text-sm font-medium text-zinc-900">
                      No matching trailers
                    </p>
                    <p className="mt-1.5 font-mono text-xs text-zinc-500">
                      {trimmedSearch.length >= 2
                        ? 'No trailers matched in the feed or on YouTube. Try another title.'
                        : 'Try another search term or switch filters.'}
                    </p>
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedGenre('All');
                          if (isGamesTab) {
                            setGameReleaseFilter('all');
                            setGamePlatformFilter('xbox');
                          }
                        }}
                        className="mt-4 cursor-pointer rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 font-mono text-xs text-zinc-900 transition-colors hover:border-zinc-950"
                      >
                        Reset filters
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
          <div className="flex flex-wrap items-center gap-2">
            <span>Source:</span>
            {sourceUrl ? (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-zinc-800 underline decoration-zinc-300 underline-offset-4 transition-colors hover:text-zinc-950 hover:decoration-zinc-950"
              >
                <span>{sourceLabel}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-zinc-700">{sourceLabel}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 text-zinc-700 transition-colors hover:text-zinc-950 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{refreshing ? 'Refreshing' : 'Refresh feed'}</span>
            </button>
          </div>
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
          hasNext={activeIndex >= 0 && activeIndex < allDisplayedTrailers.length - 1}
        />
      )}

      {/* Offline Status Indicator */}
      <OfflineIndicator />
    </div>
  );
}
