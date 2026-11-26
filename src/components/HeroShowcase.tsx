import {Film, Play} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {TrailerItem} from '../types';

interface HeroShowcaseProps {
  featured: TrailerItem[];
  onPlay: (trailer: TrailerItem) => void;
}

export function HeroShowcase({featured, onPlay}: HeroShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState<Record<string, number>>({});

  const safeIndex = activeIndex < featured.length ? activeIndex : 0;
  const activeHero = featured[safeIndex];

  useEffect(() => {
    if (featured.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featured.length);
    }, 8500);
    return () => window.clearInterval(timer);
  }, [featured.length, isPaused]);

  if (!activeHero) return null;

  const failStage = heroImgFailed[activeHero.id] || 0;
  const heroSrc =
    failStage === 0 ? activeHero.thumbnailUrl : activeHero.thumbnailFallbackUrl;

  return (
    <section aria-label="Featured trailers">
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="group relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-900 lg:aspect-auto lg:h-[420px]"
      >
        {failStage < 2 ? (
          <img
            key={activeHero.id}
            src={heroSrc}
            alt={`${activeHero.title} official trailer`}
            referrerPolicy="no-referrer"
            onError={() =>
              setHeroImgFailed((prev) => ({
                ...prev,
                [activeHero.id]: (prev[activeHero.id] || 0) + 1,
              }))
            }
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-400">
            <Film className="h-10 w-10" aria-hidden="true" />
          </div>
        )}

        {/* Measured readability scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10"
        />

        {/* Top-left slide selector dots */}
        {featured.length > 1 && (
          <div
            role="tablist"
            aria-label="Featured trailer slides"
            className="absolute top-4 left-5 z-10 flex items-center gap-2"
          >
            {featured.map((item, idx) => {
              const selected = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show featured trailer: ${item.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  className={`h-2 cursor-pointer rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    selected
                      ? 'w-6 bg-white'
                      : 'w-2 bg-white/45 hover:bg-white/80'
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* Clickable full-stage play trigger */}
        <button
          type="button"
          onClick={() => onPlay(activeHero)}
          aria-label={`Play official trailer for ${activeHero.title}`}
          className="absolute inset-0 flex cursor-pointer items-end justify-between gap-4 p-5 text-left sm:p-7 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
        >
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-white/80 tabular-nums">
              <span>{activeHero.releaseDate}</span>
              <span aria-hidden="true">·</span>
              <span>{activeHero.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeHero.trailerType}</span>
            </div>

            <h1 className="mt-1.5 text-balance text-2xl font-semibold tracking-tight text-white sm:text-[34px] sm:leading-[1.15]">
              {activeHero.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-white/70 tabular-nums">
              {activeHero.viewsText && <span>{activeHero.viewsText}</span>}
              {activeHero.duration && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeHero.duration}</span>
                </>
              )}
              {activeHero.cast.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    {activeHero.cast.slice(0, 3).join(', ')}
                  </span>
                </>
              )}
            </div>
          </div>

          <span
            aria-hidden="true"
            className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-white text-zinc-950 shadow-lg transition-all duration-200 group-hover:scale-105 group-hover:bg-red-600 group-hover:text-white sm:h-14 sm:w-14"
          >
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </button>
      </div>
    </section>
  );
}
