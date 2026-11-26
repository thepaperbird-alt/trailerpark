interface GenreFilterBarProps {
  genres: string[];
  selectedGenre: string;
  onSelectGenre: (genre: string) => void;
}

export function GenreFilterBar({
  genres,
  selectedGenre,
  onSelectGenre,
}: GenreFilterBarProps) {
  const options = ['All', ...genres];

  return (
    <section
      aria-label="Filter trailers by genre"
      className="flex flex-col gap-3 border-y border-zinc-200/80 py-4 sm:flex-row sm:items-center sm:gap-5"
    >
      <span className="whitespace-nowrap shrink-0 font-mono text-[11px] text-zinc-500">
        Find by genre
      </span>

      <div
        role="group"
        aria-label="Genre categories"
        className="flex flex-1 items-center gap-2 overflow-x-auto pb-0.5 sm:pb-0 no-scrollbar"
      >
        {options.map((genre) => {
          const isActive = selectedGenre === genre;
          return (
            <button
              key={genre}
              type="button"
              onClick={() => onSelectGenre(genre)}
              aria-pressed={isActive}
              className={`inline-flex h-8 cursor-pointer items-center whitespace-nowrap shrink-0 rounded-lg border px-3 font-mono text-[11.5px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                isActive
                  ? 'border-zinc-950 bg-zinc-950 text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950'
              }`}
            >
              {genre}
            </button>
          );
        })}
      </div>
    </section>
  );
}
