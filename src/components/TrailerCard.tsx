import {Film, Play} from 'lucide-react';
import {useState} from 'react';
import type {TrailerItem} from '../types';

interface TrailerCardProps {
  trailer: TrailerItem;
  onPlay: (trailer: TrailerItem) => void;
  className?: string;
}

export function TrailerCard({trailer, onPlay, className = ''}: TrailerCardProps) {
  const [imgSrc, setImgSrc] = useState(trailer.thumbnailUrl);
  const [imgFailed, setImgFailed] = useState(false);

  const handleImageError = () => {
    if (imgSrc !== trailer.thumbnailFallbackUrl) {
      setImgSrc(trailer.thumbnailFallbackUrl);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <article className={`group flex flex-col ${className}`}>
      <button
        type="button"
        onClick={() => onPlay(trailer)}
        aria-label={`Play official trailer for ${trailer.title}`}
        className="w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950"
      >
        {/* Thumbnail Frame */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-100">
          {!imgFailed ? (
            <img
              src={imgSrc}
              alt={`${trailer.title} official trailer thumbnail`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={handleImageError}
              className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-100 p-4 text-center text-zinc-500">
              <Film className="h-5 w-5 text-zinc-400" aria-hidden="true" />
              <span className="line-clamp-2 font-mono text-[11px] text-zinc-600">
                {trailer.title}
              </span>
            </div>
          )}

          {/* Hover Play Affordance */}
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25"
          >
            <span className="flex h-11 w-11 scale-95 items-center justify-center rounded-full bg-white/95 text-zinc-950 opacity-0 shadow-md transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
              <Play className="ml-0.5 h-4 w-4 fill-zinc-950" />
            </span>
          </div>

          {/* Duration Stamp */}
          {trailer.duration && (
            <span className="pointer-events-none absolute right-2 bottom-2 rounded bg-zinc-950/80 px-1.5 py-0.5 font-mono text-[10px] leading-none text-white tabular-nums">
              {trailer.duration}
            </span>
          )}
        </div>

        {/* Bottom Metadata: Movie Title on bottom-left + Category & Release Date right next to it in small monospace */}
        <div className="mt-2.5 flex items-baseline justify-between gap-2.5">
          <h3 className="min-w-0 truncate text-[13.5px] font-medium tracking-[-0.01em] text-zinc-950 transition-colors group-hover:text-red-600">
            {trailer.title}
          </h3>
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-zinc-500 whitespace-nowrap tabular-nums">
            <span>{trailer.category}</span>
            <span aria-hidden="true" className="text-zinc-300">
              ·
            </span>
            <span>{trailer.releaseDate}</span>
          </div>
        </div>

        {/* Quiet secondary monospace caption */}
        <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-zinc-400 tabular-nums">
          {trailer.format === 'Game' && trailer.isXbox && (
            <>
              <span className="shrink-0 font-medium text-zinc-600">Xbox</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {trailer.format === 'Product' && trailer.brand ? (
            <span className="truncate font-medium text-zinc-600">{trailer.brand}</span>
          ) : (
            <>
              {(trailer.format === 'Movie' || trailer.format === 'Series') && trailer.brand && (
                <>
                  <span className="shrink-0 font-medium text-zinc-600">{trailer.brand}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="truncate">{trailer.trailerType}</span>
            </>
          )}
          {trailer.viewsText && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{trailer.viewsText}</span>
            </>
          )}
        </div>
      </button>
    </article>
  );
}
