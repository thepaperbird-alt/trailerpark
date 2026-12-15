import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {TrailerItem} from '../types';

interface FloatingPlayerProps {
  trailer: TrailerItem;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

const VALID_YT_ID = /^[A-Za-z0-9_-]{11}$/;

export function FloatingPlayer({
  trailer,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: FloatingPlayerProps) {
  const [isDocked, setIsDocked] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDocked) {
        onClose();
      } else if (event.key === 'ArrowLeft' && !isDocked && hasPrev && onPrev) {
        onPrev();
      } else if (event.key === 'ArrowRight' && !isDocked && hasNext && onNext) {
        onNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDocked, onClose, hasPrev, hasNext, onPrev, onNext]);

  // Prevent background body scroll only while centered lightbox is open
  useEffect(() => {
    if (isDocked) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isDocked]);

  const safeId = VALID_YT_ID.test(trailer.id) ? trailer.id : '';
  const embedSrc = safeId
    ? `https://www.youtube.com/embed/${safeId}?autoplay=1&rel=0&modestbranding=1`
    : '';

  return (
    <>
      {/* Modal Backdrop (hidden when docked to corner so user can keep browsing) */}
      {!isDocked && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-zinc-950/55 backdrop-blur-[2px] transition-opacity duration-200"
        />
      )}

      {/* Single persistent floating player shell so toggling dock mode never restarts video playback */}
      <div
        role="dialog"
        aria-modal={!isDocked}
        aria-label={`Playing ${trailer.title} official trailer`}
        className={
          isDocked
            ? 'fixed right-4 bottom-4 z-50 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl sm:right-6 sm:bottom-6 sm:w-[420px]'
            : 'fixed top-1/2 left-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl sm:w-[calc(100vw-3rem)]'
        }
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2.5">
              <h2 className="truncate text-sm font-semibold tracking-tight text-zinc-950">
                {trailer.title}
              </h2>
              <span className="hidden shrink-0 font-mono text-[11px] text-zinc-500 tabular-nums sm:inline">
                {trailer.category} · {trailer.releaseDate}
              </span>
            </div>
            {!isDocked && (
              <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">
                {trailer.trailerType}
                {trailer.viewsText ? ` · ${trailer.viewsText}` : ''}
                {trailer.publishedText ? ` · ${trailer.publishedText}` : ''}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setIsDocked((d) => !d)}
              title={isDocked ? 'Expand player' : 'Float in corner'}
              aria-label={isDocked ? 'Expand player' : 'Float player in corner'}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              {isDocked ? (
                <Maximize2 className="h-3.5 w-3.5" />
              ) : (
                <Minimize2 className="h-3.5 w-3.5" />
              )}
            </button>

            <a
              href={trailer.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open on YouTube"
              aria-label={`Open ${trailer.title} on YouTube`}
              className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              title="Close player"
              aria-label="Close player"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 16:9 YouTube Embed Frame */}
        <div className="relative aspect-video w-full bg-zinc-950">
          {embedSrc ? (
            <iframe
              key={safeId}
              src={embedSrc}
              title={`${trailer.title} - ${trailer.trailerType}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-xs text-zinc-400">
              Video unavailable
            </div>
          )}
        </div>

        {/* Footer Info & Prev/Next Controls (visible in full floating modal mode) */}
        {!isDocked && (
          <div className="flex flex-col gap-3 border-t border-zinc-200/80 bg-zinc-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-600 tabular-nums sm:hidden">
                <span>{trailer.category}</span>
                <span aria-hidden="true">·</span>
                <span>{trailer.releaseDate}</span>
              </div>
              {trailer.platforms && trailer.platforms.length > 0 ? (
                <p className="truncate font-mono text-[11px] text-zinc-500">
                  Platforms: {trailer.platforms.join(', ')}
                </p>
              ) : trailer.brand ? (
                <p className="truncate font-mono text-[11px] text-zinc-500">
                  {trailer.brand} · {trailer.rawTitle}
                </p>
              ) : trailer.cast.length > 0 ? (
                <p className="truncate font-mono text-[11px] text-zinc-500">
                  Cast: {trailer.cast.join(', ')}
                </p>
              ) : (
                <p className="truncate font-mono text-[11px] text-zinc-500">
                  {trailer.rawTitle}
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                disabled={!hasPrev}
                className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-zinc-200 bg-white px-2.5 font-mono text-[11px] text-zinc-700 transition-colors hover:border-zinc-950 hover:text-zinc-950 disabled:cursor-default disabled:border-zinc-100 disabled:text-zinc-300"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!hasNext}
                className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-zinc-200 bg-white px-2.5 font-mono text-[11px] text-zinc-700 transition-colors hover:border-zinc-950 hover:text-zinc-950 disabled:cursor-default disabled:border-zinc-100 disabled:text-zinc-300"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
