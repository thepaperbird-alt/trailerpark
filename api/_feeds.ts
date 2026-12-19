export type MediaFormat = 'Movie' | 'Series' | 'Game' | 'Product';

export interface TrailerItem {
  id: string;
  title: string;
  rawTitle: string;
  trailerType: string;
  category: string;
  format: MediaFormat;
  brand?: string;
  platforms?: string[];
  isXbox?: boolean;
  releaseDate: string;
  releaseDateIso: string | null;
  releaseYear: number | null;
  isReleasedHint: boolean | null;
  cast: string[];
  thumbnailUrl: string;
  thumbnailFallbackUrl: string;
  duration: string;
  viewsText: string;
  viewCount: number;
  publishedText: string;
  publishedAt: string | null;
  description: string;
  youtubeUrl: string;
}

export interface TrailersResponse {
  channelName: string;
  channelHandle: string;
  channelUrl: string;
  fetchedAt: string;
  totalScanned: number;
  totalOfficialTrailers: number;
  genres: string[];
  trailers: TrailerItem[];
}

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg',
};


const MOVIE_CHANNEL_HANDLE = '@IGNMovieTrailers';
const MOVIE_CHANNEL_URL = `https://www.youtube.com/${MOVIE_CHANNEL_HANDLE}`;
const MOVIE_CHANNEL_VIDEOS_URL = `${MOVIE_CHANNEL_URL}/videos`;
const DEFAULT_MOVIE_CHANNEL_ID = 'UCWJ5MfdQZ6jXbF5gYuSAf5Q';

const GAME_CHANNEL_HANDLE = '@GameTrailers';
const GAME_CHANNEL_URL = `https://www.youtube.com/${GAME_CHANNEL_HANDLE}`;
const GAME_CHANNEL_VIDEOS_URL = `${GAME_CHANNEL_URL}/videos`;
const DEFAULT_GAME_CHANNEL_ID = 'UCJx5KP-pCUmL9eZUv-mIcNw';

interface FilmChannelSource {
  handle: string;
  channelId: string;
  brand: string;
  isOfficialStudio: boolean;
  continuationPages: number;
  defaultFormat?: MediaFormat;
}

const FILM_SOURCES: FilmChannelSource[] = [
  // Aggregators (broad release coverage)
  {handle: '@IGNMovieTrailers', channelId: DEFAULT_MOVIE_CHANNEL_ID, brand: 'IGN', isOfficialStudio: false, continuationPages: 3},
  {handle: '@RottenTomatoesTRAILERS', channelId: 'UCi8e0iOVk1fEOogdfu4YgfA', brand: 'Rotten Tomatoes', isOfficialStudio: false, continuationPages: 2},

  // Production Houses & Film Studios
  {handle: '@A24', channelId: 'UCuPivVjnfNo4mb3Oog_frZg', brand: 'A24', isOfficialStudio: true, continuationPages: 1},
  {handle: '@SonyPictures', channelId: 'UCz97F7dMxBNOfGYu3rx8aCw', brand: 'Sony Pictures', isOfficialStudio: true, continuationPages: 1},
  {handle: '@SonyPicturesClassics', channelId: 'UCruD_lL-5fmllpKMSL-yCyQ', brand: 'Sony Classics', isOfficialStudio: true, continuationPages: 0},
  {handle: '@WarnerBros', channelId: 'UCjmJDM5pRKbUlVIzDYYWb6g', brand: 'Warner Bros.', isOfficialStudio: true, continuationPages: 1},
  {handle: '@UniversalPictures', channelId: 'UCq0OueAsdxH6b8nyAspwViw', brand: 'Universal', isOfficialStudio: true, continuationPages: 1},
  {handle: '@paramountpictures', channelId: 'UCF9imwPMSGz4Vq1NiTWCC7g', brand: 'Paramount', isOfficialStudio: true, continuationPages: 1},
  {handle: '@LionsgateMovies', channelId: 'UCJ6nMHaJPZvsJ-HmUmj1SeA', brand: 'Lionsgate', isOfficialStudio: true, continuationPages: 0},
  {handle: '@FocusFeatures', channelId: 'UCU4SM3j_9TNWaSu8KdGV50g', brand: 'Focus Features', isOfficialStudio: true, continuationPages: 0},
  {handle: '@SearchlightPictures', channelId: 'UCor9rW6PgxSQ9vUPWQdnaYQ', brand: 'Searchlight', isOfficialStudio: true, continuationPages: 0},
  {handle: '@neonrated', channelId: 'UCpy5dRhZd-JbZP4NsrnLt1w', brand: 'NEON', isOfficialStudio: true, continuationPages: 1},
  {handle: '@20thCenturyStudios', channelId: 'UC2-BeLxzUBSs0uSrmzWhJuQ', brand: '20th Century', isOfficialStudio: true, continuationPages: 0},
  {handle: '@AmazonMGMStudios', channelId: 'UCf5CjDJvsFvtVIhkfmKAwAA', brand: 'Amazon MGM', isOfficialStudio: true, continuationPages: 0},
  {handle: '@BleeckerStreetFilms', channelId: 'UCdjxo9lt-SpImaZLb4gs6ng', brand: 'Bleecker Street', isOfficialStudio: true, continuationPages: 0},
  {handle: '@marvel', channelId: 'UCvC4D8onUfXzvjTOM-dBfEA', brand: 'Marvel', isOfficialStudio: true, continuationPages: 0},

  // OTT & Streaming Channels
  {handle: '@Netflix', channelId: 'UCWOA1ZGywLbqmigxE4Qlvuw', brand: 'Netflix', isOfficialStudio: true, continuationPages: 1},
  {handle: '@mubi', channelId: 'UCb6-VM5UQ4Czj_d3m9EPGfg', brand: 'MUBI', isOfficialStudio: true, continuationPages: 1},
  {handle: '@AppleTV', channelId: 'UC1Myj674wRVXB9I4c6Hm5zA', brand: 'Apple TV', isOfficialStudio: true, continuationPages: 1},
  {handle: '@HBOMax', channelId: 'UCx-KWLTKlB83hDI6UKECtJQ', brand: 'HBO Max', isOfficialStudio: true, continuationPages: 1},
  {handle: '@HBO', channelId: 'UCVTQuK2CaWaTgSsoNkn5AiQ', brand: 'HBO', isOfficialStudio: true, continuationPages: 0, defaultFormat: 'Series'},
  {handle: '@PrimeVideo', channelId: 'UCQJWtTnAHhEG5w4uN0udnUQ', brand: 'Prime Video', isOfficialStudio: true, continuationPages: 1},
  {handle: '@hulu', channelId: 'UCE5mQnNl8Q4H2qcv4ikaXeA', brand: 'Hulu', isOfficialStudio: true, continuationPages: 0},
  {handle: '@Peacock', channelId: 'UCPgMAS8woHJ_o_OZdTR7kcQ', brand: 'Peacock', isOfficialStudio: true, continuationPages: 0},
  {handle: '@paramountplus', channelId: 'UCrRttZIypNTA1Mrfwo745Sg', brand: 'Paramount+', isOfficialStudio: true, continuationPages: 0},
  {handle: '@disneyplus', channelId: 'UCIrgJInjLS2BhlHOMDW7v0g', brand: 'Disney+', isOfficialStudio: true, continuationPages: 0},
  {handle: '@Shudder', channelId: 'UCcCCIrXmIJOYamxWqeJzI2Q', brand: 'Shudder', isOfficialStudio: true, continuationPages: 0},
  {handle: '@FXNetworks', channelId: 'UC2dIDJBf9W88PxGm-uHZPaQ', brand: 'FX', isOfficialStudio: true, continuationPages: 0, defaultFormat: 'Series'},
];

const KNOWN_OFFICIAL_FILM_CHANNELS = new RegExp(
  '\\b(' +
    [
      'A24',
      'Sony Pictures',
      'Warner Bros',
      'Universal Pictures',
      'Paramount Pictures',
      'Lionsgate',
      'Focus Features',
      'Searchlight',
      'NEON',
      '20th Century Studios',
      'Amazon MGM',
      'Bleecker Street',
      'Marvel Entertainment',
      'Netflix',
      'MUBI',
      'Apple TV',
      'HBO Max',
      'HBO',
      'Prime Video',
      'Hulu',
      'Peacock',
      'Paramount\\+',
      'Paramount Plus',
      'Disney\\+',
      'Disney Plus',
      'Shudder',
      'FX Networks',
      'IGN',
      'Rotten Tomatoes',
      'StudioCanal',
      'IFC Films',
      'Magnolia Pictures',
      'Criterion',
      'Star Studios',
      'Dharma',
      'Yash Raj',
      'Red Chillies',
      'T-Series',
      'Netflix India',
      'SonyLIV',
      'JioCinema',
      'JioHotstar',
      'Disney\\+ Hotstar',
      'ZEE5',
      'Walt Disney Studios',
      'Pixar',
      'DreamWorks',
      'Illumination',
      'DC',
      'Star Wars',
      'Showtime',
      'Starz',
      'AMC',
      'BBC',
      'Film4',
      'Neon Rated',
      'One Media',
      'Movieclips Trailers',
      'KinoCheck',
      'Crunchyroll',
    ].join('|') +
    ')\\b',
  'i',
);

const STUDIO_SUFFIX_PATTERNS = [
  'A24',
  'Sony Pictures(?: Entertainment| Classics)?',
  'Warner Bros\\.?\\s*(?:Pictures)?',
  'Universal Pictures',
  'Paramount Pictures',
  'Paramount\\+',
  'Paramount Plus',
  'Lionsgate(?: Movies)?',
  'Focus Features',
  'Searchlight(?: Pictures)?',
  'NEON',
  '20th Century Studios',
  'Amazon MGM Studios',
  'Bleecker Street(?: Films)?',
  'Marvel(?: Entertainment| Studios)?',
  'Netflix(?: India| Film)?',
  'MUBI',
  'Apple TV\\+?',
  'HBO Max',
  'HBO',
  'Max',
  'Prime Video',
  'Amazon Prime Video',
  'Hulu',
  'Peacock',
  'Disney\\+',
  'Disney Plus',
  'Shudder',
  'FX(?: Networks)?',
  'IGN',
  'Rotten Tomatoes(?: Trailers)?',
  'StudioCanal(?: UK)?',
  'IFC Films',
  'Criterion(?: Collection)?',
  'Showtime',
  'Starz',
  'AMC\\+?',
  'Crunchyroll',
  'Official Trailer',
];

const YOUTUBE_VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_COOLDOWN_MS = 15 * 1000; // 15 seconds

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const MONTH_NAMES = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

interface RawVideo {
  id: string;
  rawTitle: string;
  viewsText: string;
  publishedText: string;
  duration: string;
  orderIndex: number;
}

interface VideoDetailMeta {
  publishedAt: string | null;
  description: string;
}

interface CacheState {
  data: TrailersResponse | null;
  fetchedAtMs: number;
  inFlight: Promise<TrailersResponse> | null;
}

const movieCache: CacheState = {
  data: null,
  fetchedAtMs: 0,
  inFlight: null,
};

const gameCache: CacheState = {
  data: null,
  fetchedAtMs: 0,
  inFlight: null,
};

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(year: number, month: number, day: number): string {
  const clampedDay = Math.max(1, Math.min(31, day));
  const clampedMonth = Math.max(1, Math.min(12, month));
  return `${year}-${pad2(clampedMonth)}-${pad2(clampedDay)}`;
}

function parseViewCount(viewsText: string): number {
  if (!viewsText) return 0;
  const cleaned = viewsText.toLowerCase().replace(/views?/g, '').replace(/,/g, '').trim();
  const match = cleaned.match(/^([\d.]+)\s*([kmb])?$/);
  if (!match) return 0;
  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num)) return 0;
  const unit = match[2];
  if (unit === 'b') return Math.round(num * 1_000_000_000);
  if (unit === 'm') return Math.round(num * 1_000_000);
  if (unit === 'k') return Math.round(num * 1_000);
  return Math.round(num);
}

function formatCompactViews(viewsText: string, count: number): string {
  if (viewsText) {
    const clean = viewsText.replace(/\s*views?/i, '').trim();
    if (clean) return `${clean} views`;
  }
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M views`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K views`;
  return count > 0 ? `${count} views` : '';
}

function normalizePublishedText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\bStreamed\s+/i, '')
    .replace(/\bPremiered\s+/i, '')
    .replace(/\bhours?\s+ago\b/i, 'h ago')
    .replace(/\bdays?\s+ago\b/i, 'd ago')
    .replace(/\bweeks?\s+ago\b/i, 'w ago')
    .replace(/\bmonths?\s+ago\b/i, 'mo ago')
    .replace(/\byears?\s+ago\b/i, 'y ago')
    .trim();
}

function isNonTrailerVideo(rawTitle: string, allowGameplay = false): boolean {
  const lower = rawTitle.toLowerCase();
  if (!/\btrailer\b/.test(lower)) return true;

  const excludedPatterns = [
    /\bbehind the scenes\b/i,
    /\bfeaturette\b/i,
    /\bclip\b/i,
    /\binterview\b/i,
    /\bbreakdown\b/i,
    /\breaction\b/i,
    /\breview\b/i,
    /\btv spot\b/i,
    /\bsneak peek\b/i,
    /\bdeleted scene\b/i,
    /\bopening scene\b/i,
    /\bending explained\b/i,
    /\bhonest trailer\b/i,
    /\btrailer reaction\b/i,
    /\btrailer analysis\b/i,
    /\btrailer breakdown\b/i,
    /\btrailer tomorrow\b/i,
    /\btrailer coming\b/i,
    /\btrailer countdown\b/i,
    /\btrailer announcement\b/i,
    /\b\d+\s*-?\s*hour\s+loop\b/i,
    /\bofficial trailer\b.*\bloop\b/i,
    /\bmaking of\b/i,
    /\bcast\s+(talks|discusses|answers|plays|quiz|reacts)\b/i,
    /\bq&a\b/i,
    /\bspoiler\b/i,
    /\bdeveloper diary\b/i,
    /\bdev diary\b/i,
    /\bdeep dive\b/i,
    /\bwalkthrough\b/i,
    /\bfirst \d+ minutes\b/i,
    /\bep\.\s*\d+\b/i,
    /\bnotebook magazine\b/i,
    /\bissue\s+\d+\b/i,
    /\bpodcast\b/i,
    /\bgameday\b/i,
    /\bfan[- ]made\b/i,
    /\bconcept trailer\b/i,
    /\bfake trailer\b/i,
    /\bparody trailer\b/i,
    /\bmashed up\b/i,
    /\bmashup\b/i,
    /\bexplained\b/i,
  ];
  if (!allowGameplay) {
    excludedPatterns.push(/\bgameplay\b/i);
  }
  return excludedPatterns.some((re) => re.test(rawTitle));
}

function getMovieTrailerPriorityScore(rawTitle: string): number {
  const lower = rawTitle.toLowerCase();
  // Deprioritize accessibility variants & alternate aspect-ratio/loop uploads when main trailer exists
  if (/\b(american sign language|asl|audio description|described video|sign language)\b/.test(lower)) {
    return 45;
  }
  if (/\b(1\.43:1|screenx|4dx|d-box|retro|throwback)\b/.test(lower)) {
    return 72;
  }
  if (/\bofficial trailer\b/.test(lower) && !/#\d|trailer\s+\d|teaser|final|returning|imax|dolby|new trailer/.test(lower)) {
    return 100;
  }
  if (/\bofficial final trailer\b|\bfinal trailer\b/.test(lower)) return 96;
  if (/\bofficial (red|green) band trailer\b|\bred band trailer\b/.test(lower)) return 94;
  if (/\bofficial trailer\s*(#\d+|\d+)\b|\bofficial new trailer\b/.test(lower)) return 92;
  if (/\bofficial (us|uk|international|main|theatrical)\s+trailer\b/.test(lower)) return 90;
  if (/\bexclusive trailer\b/.test(lower)) return 86;
  if (/\bofficial\b.*\btrailer\b/.test(lower) && !/\bteaser\b/.test(lower)) return 84;
  if (/\bofficial teaser trailer\b/.test(lower)) return 76;
  if (/\bexclusive teaser trailer\b/.test(lower)) return 74;
  if (/\bteaser trailer\b/.test(lower)) return 70;
  if (/\bnew trailer\b/.test(lower)) return 68;
  return 60;
}

function getGameTrailerPriorityScore(rawTitle: string): number {
  const lower = rawTitle.toLowerCase();
  if (/\bofficial launch trailer\b/.test(lower)) return 100;
  if (/\bofficial release date trailer\b/.test(lower)) return 98;
  if (/\bofficial reveal trailer\b/.test(lower)) return 96;
  if (/\bofficial gameplay trailer\b/.test(lower)) return 94;
  if (/\bofficial story trailer\b/.test(lower)) return 92;
  if (/\bofficial announcement trailer\b/.test(lower)) return 90;
  if (/\bofficial trailer\b/.test(lower)) return 88;
  if (/\bofficial cinematic trailer\b/.test(lower)) return 84;
  if (/\bofficial overview trailer\b/.test(lower)) return 80;
  if (/\b(dlc|expansion|update|season|character|skin|bundle|battle pass|collab|cosmetic)\b/.test(lower)) {
    return 62;
  }
  if (/\bteaser trailer\b/.test(lower)) return 74;
  return 78;
}

interface ParsedTitleInfo {
  title: string;
  canonicalKey: string;
  trailerType: string;
  releaseYear: number | null;
  releaseHintText: string;
  cast: string[];
  format: MediaFormat;
}

const KEEP_UPPER_WORDS = new Set([
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'FBI',
  'CIA',
  'USA',
  'UK',
  'NYC',
  'LA',
  'TV',
  'VR',
  'AI',
  'DC',
  'MCU',
  'POV',
  'SOS',
  'NFL',
  'NBA',
  'UFC',
  'F1',
  '3D',
  '4K',
  'HD',
  'IMAX',
  'HBO',
  'MUBI',
  'A24',
  'FX',
  'FXP',
  'NASA',
  'SWAT',
  'XXL',
  'DNA',
  'DJ',
  'VIP',
  'RIP',
  'OK',
  'NO',
  'DR',
  'MR',
  'MRS',
  'MS',
  'ST',
  'VS',
]);

const SMALL_TITLE_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'of', 'on', 'or', 'over', 'the', 'to', 'with', 'vs', 'x']);

function smartTitleCase(title: string): string {
  const letters = title.replace(/[^A-Za-z]/g, '');
  if (letters.length < 4) return title;
  const upperCount = title.replace(/[^A-Z]/g, '').length;
  // Only normalize if title is overwhelmingly uppercase (e.g. "JUMANJI: OPEN WORLD", "BEHEMOTH!")
  if (upperCount / letters.length < 0.8) return title;

  const words = title.split(/\s+/);
  return words
    .map((word, idx) => {
      const bare = word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
      const upperBare = bare.toUpperCase();
      if (KEEP_UPPER_WORDS.has(upperBare)) return word;
      if (bare.includes('-')) {
        return word
          .split('-')
          .map((part) => {
            const pBare = part.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
            if (KEEP_UPPER_WORDS.has(pBare)) return part;
            return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
          })
          .join('-');
      }
      const lowerWord = word.toLowerCase();
      if (idx > 0 && idx < words.length - 1 && SMALL_TITLE_WORDS.has(bare.toLowerCase())) {
        return lowerWord;
      }
      const leadMatch = word.match(/^([^A-Za-z0-9]*)(.*)$/);
      if (!leadMatch) return lowerWord;
      const [, lead, tail] = leadMatch;
      return lead + tail.charAt(0).toUpperCase() + tail.slice(1).toLowerCase();
    })
    .join(' ');
}

function normalizeFilmCanonicalKey(movieTitle: string): string {
  return movieTitle
    .toLowerCase()
    .replace(/['’‘"`]/g, '')
    .replace(/\(?\b(19\d\d|20[0-3]\d)\b\)?/g, ' ')
    .replace(/\b(official|exclusive|trailer|teaser|movie|film|the|hd|4k|uhd|imax|dolby|new|final)\b/g, ' ')
    .replace(/\bseason\s*(\d+)\b/g, 's$1')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

const STUDIO_SUFFIX_RE = new RegExp(`\\s*[|｜–—-]\\s*(?:${STUDIO_SUFFIX_PATTERNS.join('|')})\\s*$`, 'i');

function parseIgnMovieTitle(rawTitle: string, defaultFormat?: MediaFormat): ParsedTitleInfo {
  let cleaned = rawTitle
    .replace(/\s+/g, ' ')
    .replace(/^[“"']+|[”"']+$/g, '')
    .replace(/^\s*(?:\(|\[)\s*(?:official|new|final|exclusive)?\s*(?:teaser\s+)?trailer\s*(?:\)|\])\s*[-–—:|｜]?\s*/i, '')
    .trim();

  // Strip trailing studio/channel suffix like "| A24", "| Netflix", "| Sony Pictures" (may repeat)
  for (let i = 0; i < 2; i++) {
    cleaned = cleaned.replace(STUDIO_SUFFIX_RE, '').trim();
  }

  let movieTitle = cleaned;
  let trailerType = 'Official Trailer';
  let rest = '';

  const trailerPrefix =
    '(?:Official|Exclusive|Final|New|Full|US|UK|International|Red Band|Green Band|IMAX|Dolby|Teaser|First|Second|Main|Theatrical|Season\\s+\\d+|Part\\s+\\d+)';

  const dashSplit = cleaned.match(
    new RegExp(
      `^(.*?)\\s+[-–—|｜]\\s+(${trailerPrefix}[^()|｜]*?\\bTrailer(?:\\s*#?\\d+)?|Trailer(?:\\s*#?\\d+)?)(.*)$`,
      'i',
    ),
  );

  const looseSplit =
    dashSplit ||
    cleaned.match(
      new RegExp(
        `^(.*?)\\s*(?:[-–—|｜:]\\s+|\\s+)(${trailerPrefix}(?:\\s+[A-Za-z0-9#]+){0,4}\\s+Trailer(?:\\s*#?\\d+)?|\\bTeaser Trailer(?:\\s*#?\\d+)?|\\bOfficial Trailer(?:\\s*#?\\d+)?|\\bExclusive Trailer(?:\\s*#?\\d+)?|\\bFinal Trailer(?:\\s*#?\\d+)?|\\bNew Trailer(?:\\s*#?\\d+)?)(.*)$`,
        'i',
      ),
    );

  if (looseSplit && looseSplit[1].trim().length >= 2) {
    movieTitle = looseSplit[1].trim().replace(/[-–—:|｜]+$/, '').trim();
    trailerType = looseSplit[2].trim().replace(/\s+/g, ' ');
    rest = looseSplit[3] || '';
  } else {
    const dashIdx = cleaned.indexOf(' - ');
    if (dashIdx > 1) {
      movieTitle = cleaned.slice(0, dashIdx).trim();
      rest = cleaned.slice(dashIdx + 3).trim();
      const tMatch = rest.match(/^(.*?\bTrailer(?:\s*#?\d+)?)/i);
      if (tMatch) {
        trailerType = tMatch[1].trim();
        rest = rest.slice(tMatch[0].length);
      }
    }
  }

  // Clean trailing format tags from title like "(4K)" or "[HD]" or "HD"
  movieTitle = movieTitle
    .replace(/\s*(?:\(|\[)?(?:4K|HD|UHD|IMAX(?:\s+[\d.:]+)?|Official|20\d{2})(?:\)|\])?\s*$/gi, '')
    .replace(/^[“"']+|[”"']+$/g, '')
    .replace(/[-–—:|｜]+$/, '')
    .trim();

  // Also strip "| Official Trailer | HD" remnants inside trailerType
  trailerType = trailerType
    .replace(/\b(4K|HD|UHD)\b/gi, '')
    .replace(/^(?:[-–—|｜:\s])+/, '')
    .replace(/(?:[-–—|｜:\s])+$/, '')
    .replace(/\s+/g, ' ');
  if (!trailerType || trailerType.length > 42) {
    trailerType = /teaser/i.test(cleaned)
      ? 'Official Teaser Trailer'
      : /final/i.test(cleaned)
        ? 'Official Final Trailer'
        : 'Official Trailer';
  }

  // Detect release hints sitting in the rest of the title (e.g. "| In Theaters August 20", "| Now Streaming")
  const releaseHintText = rest
    .replace(/\s*[|｜]\s*(?:A24|Netflix|MUBI|Sony Pictures|Warner Bros\.?|Universal|Paramount|HBO Max|HBO|Apple TV\+?|Prime Video|Hulu|Peacock|Shudder|FX|IGN|Searchlight(?: Pictures)?)\s*$/i, '')
    .replace(/^\s*(?:\[?(?:HD|4K|UHD|IMAX[^\]]*)\]?\s*[-–—|｜]?\s*)+/i, '')
    .trim();

  const isSeries =
    /\b(season\s*\d+|series|miniseries|limited series|all episodes|new episode|episode\s*\d+|holiday special|animated series|tv series|docuseries|volume\s*\d+)\b/i.test(
      cleaned,
    ) ||
    /\b(3 body problem|invincible|family guy|fraggle rock|stranger things|fallout|the boys|euphoria|house of the dragon|the last of us|bridgerton|pluribus|the pitt|tell me lies|the night manager|the curse|free bert)\b/i.test(
      movieTitle,
    ) ||
    (defaultFormat === 'Series' && !/\b(movie|film|in theaters|only in theaters|theatrical)\b/i.test(cleaned));

  let releaseYear: number | null = null;
  const parenYear = cleaned.match(/\(?(19\d{2}|20[0-3]\d)\)?/);
  if (parenYear) {
    releaseYear = Number.parseInt(parenYear[1], 10);
  }

  const castSegment = rest
    .replace(/^\s*\(?(?:19|20)\d\d\)?\s*/, '')
    .replace(/^[-–—|｜:,\s]+/, '')
    .replace(
      /\b(Official|Exclusive|Trailer|Documentary|Movie|Film|4K|HD|UHD|IMAX|Netflix|HBO|Max|Apple TV\+?|Prime Video|Disney\+?|Hulu|Paramount\+?|Peacock|MUBI|A24|Now Playing|Now Streaming|Coming Soon|In Theaters|Only In Theaters|Select Theaters|Everywhere|Christmas Day|All Episodes|Streaming)\b/gi,
      '',
    )
    .trim();

  const cast: string[] = [];
  if (castSegment) {
    const parts = castSegment
      .split(/,|&|\band\b/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3 && s.length <= 34 && /^[A-Za-zÀ-ÖØ-öø-ÿ.'’\-\s]+$/.test(s));
    for (const p of parts) {
      if (p.split(/\s+/).length >= 2 && cast.length < 4) {
        cast.push(p);
      }
    }
  }

  const displayTitle = smartTitleCase(movieTitle);
  const canonicalKey = normalizeFilmCanonicalKey(movieTitle);

  return {
    title: displayTitle,
    canonicalKey: canonicalKey || movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, ''),
    trailerType,
    releaseYear,
    releaseHintText,
    cast,
    format: isSeries ? 'Series' : 'Movie',
  };
}

function parseIgnGameTitle(rawTitle: string): ParsedTitleInfo {
  // Strip event suffixes like "| The Game Awards 2026", "| Upload VR Showcase 2026", "| Xbox Games Showcase"
  const withoutEvent = rawTitle
    .replace(/\s*\|\s*(The Game Awards|Upload VR Showcase|Summer Game Fest|Xbox Games Showcase|Xbox Partner Preview|IGN Fan Fest|State of Play|Nintendo Direct|Tokyo Game Show|Gamescom|ID@Xbox|PC Gaming Show|Future Games Show)[^|]*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  let gameTitle = withoutEvent;
  let trailerType = 'Official Trailer';

  const dashMatch = withoutEvent.match(/^(.*?)\s+[-–—]\s+(.*?\bTrailer(?:\s*#?\d+)?)(.*)$/i);
  if (dashMatch && dashMatch[1].trim().length >= 2) {
    gameTitle = dashMatch[1].trim();
    trailerType = dashMatch[2].trim();
  } else {
    const colonMatch = withoutEvent.match(
      /^(.*?)\s*:\s*((?:Official|Exclusive|Launch|Reveal|Gameplay|Story|Announcement|Release Date|Cinematic|Teaser|Expansion|DLC|Season)[^|]*?\bTrailer(?:\s*#?\d+)?)(.*)$/i,
    );
    if (colonMatch && colonMatch[1].trim().length >= 2) {
      gameTitle = colonMatch[1].trim();
      trailerType = colonMatch[2].trim();
    } else {
      const looseMatch = withoutEvent.match(
        /^(.*?)\s+((?:Official|Exclusive|Launch|Reveal|Gameplay|Story|Announcement|Release Date|Cinematic|Teaser)\s+[^|]*?\bTrailer(?:\s*#?\d+)?)(.*)$/i,
      );
      if (looseMatch && looseMatch[1].trim().length >= 2) {
        gameTitle = looseMatch[1].trim();
        trailerType = looseMatch[2].trim();
      }
    }
  }

  gameTitle = gameTitle.replace(/[-–—:|]+$/, '').trim();
  trailerType = trailerType.replace(/^(?:[-–—|:\s])+/, '').replace(/(?:[-–—|:\s])+$/, '');
  if (!trailerType || trailerType.length > 44) {
    if (/launch trailer/i.test(rawTitle)) trailerType = 'Official Launch Trailer';
    else if (/release date trailer/i.test(rawTitle)) trailerType = 'Official Release Date Trailer';
    else if (/reveal trailer/i.test(rawTitle)) trailerType = 'Official Reveal Trailer';
    else if (/gameplay trailer/i.test(rawTitle)) trailerType = 'Official Gameplay Trailer';
    else if (/announcement trailer/i.test(rawTitle)) trailerType = 'Official Announcement Trailer';
    else if (/story trailer/i.test(rawTitle)) trailerType = 'Official Story Trailer';
    else trailerType = 'Official Trailer';
  }

  // Extract explicit year if present in the game title (ignore event years like "The Game Awards 2026")
  let releaseYear: number | null = null;
  const yearMatch = withoutEvent.match(/\(?(202[4-9]|203[0-2])\)?/);
  if (yearMatch) {
    releaseYear = Number.parseInt(yearMatch[1], 10);
  }

  // Canonical deduplication key: collapse same game across multiple trailers/updates
  // (e.g., "Fortnite Reload" and "Fortnite" -> "fortnite"; "Black Desert" trailers -> "blackdesert")
  let dedupTitle = gameTitle
    .replace(/\s*[-–—]\s*(Update|Expansion|DLC|Season\s+\d+|Chapter\s+\d+).*$/i, '')
    .trim();

  // Collapse known live-service sub-modes into base game so one trailer per game is shown
  if (/^fortnite\b/i.test(dedupTitle)) dedupTitle = 'Fortnite';
  else if (/^call of duty\b/i.test(dedupTitle)) {
    const codMatch = dedupTitle.match(/^(call of duty(?::\s*[^:]+)?)/i);
    if (codMatch) dedupTitle = codMatch[1];
  } else if (/^minecraft\b/i.test(dedupTitle)) dedupTitle = 'Minecraft';
  else if (/^roblox\b/i.test(dedupTitle)) dedupTitle = 'Roblox';
  else if (/^genshin impact\b/i.test(dedupTitle)) dedupTitle = 'Genshin Impact';
  else if (/^zenless zone zero\b/i.test(dedupTitle)) dedupTitle = 'Zenless Zone Zero';
  else if (/^honkai:? star rail\b/i.test(dedupTitle)) dedupTitle = 'Honkai: Star Rail';
  else if (/^overwatch\s*2?\b/i.test(dedupTitle)) dedupTitle = 'Overwatch 2';
  else if (/^destiny\s*2\b/i.test(dedupTitle)) dedupTitle = 'Destiny 2';
  else if (/^marvel rivals\b/i.test(dedupTitle)) dedupTitle = 'Marvel Rivals';
  else if (/^apex legends\b/i.test(dedupTitle)) dedupTitle = 'Apex Legends';
  else if (/^dead by daylight\b/i.test(dedupTitle)) dedupTitle = 'Dead by Daylight';
  else if (/^sea of thieves\b/i.test(dedupTitle)) dedupTitle = 'Sea of Thieves';
  else if (/^world of warcraft\b/i.test(dedupTitle)) dedupTitle = 'World of Warcraft';
  else if (/^warframe\b/i.test(dedupTitle)) dedupTitle = 'Warframe';
  else if (/^rainbow six siege\b/i.test(dedupTitle)) dedupTitle = 'Rainbow Six Siege';

  const canonicalBase = dedupTitle
    .toLowerCase()
    .replace(/\b(official|exclusive|trailer|teaser|the|edition|remastered|remake)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '')
    .trim();

  return {
    title: gameTitle,
    canonicalKey: canonicalBase || gameTitle.toLowerCase().replace(/[^a-z0-9]+/g, ''),
    trailerType,
    releaseYear,
    releaseHintText: '',
    cast: [],
    format: 'Game',
  };
}

interface ExtractedReleaseInfo {
  releaseDate: string;
  releaseDateIso: string | null;
  releaseYear: number | null;
  isReleasedHint: boolean | null;
}

const RELEASE_CONTEXT_RE =
  /\b(in theaters|opens|arrives|premieres|debuts|releases|will release|releasing|set for release|launches|launching|launch|streaming|streams|available|hits theaters|comes to|coming to|coming in|on digital|on demand|vod|blu-ray|4k uhd|dvd|exclusively on|only in|netflix|hbo|max|prime video|apple tv|disney|hulu|peacock|paramount|shudder|mubi|returning to theaters|select theaters|nationwide|everywhere|xbox|playstation|ps5|ps4|nintendo switch|steam|pc|epic games|early access|game pass)\b/i;

const NOW_RELEASED_RE =
  /\b(now playing|in theaters now|out now|available now|is available now|now available|streaming now|all episodes now streaming|watch now|on demand now|on digital now|playing in theaters now|now streaming|playable now|play now|free-to-play now|download now|launches today|out today|available today)\b/i;

const UPCOMING_HINT_RE =
  /\b(upcoming|coming soon|coming to|in theaters soon|arriving soon|premieres soon|soon in theaters|wishlist now|pre-order|preorder|in development|revealing|revealed|announcement trailer|reveal trailer)\b/i;

function parseDateFromText(
  text: string,
  fallbackYear: number | null,
  publishedDate: Date | null,
): {label: string; iso: string; year: number} | null {
  const monthPat =
    '(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\\.?';

  // 1. Month Day, Year (e.g., "December 18th 2026", "February 5, 2027", "Jan. 21, 2027")
  const fullRe = new RegExp(`\\b${monthPat}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,|\\s+of)?\\s+(202[4-9]|203[0-2])\\b`, 'i');
  const fullMatch = text.match(fullRe);
  if (fullMatch) {
    const month = MONTH_MAP[fullMatch[1].toLowerCase()];
    const day = Number.parseInt(fullMatch[2], 10);
    const year = Number.parseInt(fullMatch[3], 10);
    if (month && day >= 1 && day <= 31) {
      return {
        label: `${MONTH_NAMES[month]} ${day}, ${year}`,
        iso: toIsoDate(year, month, day),
        year,
      };
    }
  }

  // 2. Day Month Year (e.g., "18 December 2026")
  const dmyRe = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${monthPat}\\s+(202[4-9]|203[0-2])\\b`, 'i');
  const dmyMatch = text.match(dmyRe);
  if (dmyMatch) {
    const day = Number.parseInt(dmyMatch[1], 10);
    const month = MONTH_MAP[dmyMatch[2].toLowerCase()];
    const year = Number.parseInt(dmyMatch[3], 10);
    if (month && day >= 1 && day <= 31) {
      return {
        label: `${MONTH_NAMES[month]} ${day}, ${year}`,
        iso: toIsoDate(year, month, day),
        year,
      };
    }
  }

  // 3. Month Day without explicit year (e.g., "arrives on Jan. 21st", "In Theaters August 20")
  const mdRe = new RegExp(`\\b${monthPat}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i');
  const mdMatch = text.match(mdRe);
  if (mdMatch) {
    const month = MONTH_MAP[mdMatch[1].toLowerCase()];
    const day = Number.parseInt(mdMatch[2], 10);
    if (month && day >= 1 && day <= 31) {
      let year = fallbackYear;
      if (!year && publishedDate) {
        const pubYear = publishedDate.getUTCFullYear();
        const pubMonth = publishedDate.getUTCMonth() + 1;
        year = pubMonth >= 9 && month <= 6 ? pubYear + 1 : pubYear;
      }
      if (!year) year = new Date().getUTCFullYear();
      return {
        label: `${MONTH_NAMES[month]} ${day}, ${year}`,
        iso: toIsoDate(year, month, day),
        year,
      };
    }
  }

  // 3b. Christmas / Holiday phrasing in release title ("This Christmas", "Christmas Day")
  if (/\b(christmas day|this christmas)\b/i.test(text)) {
    const baseYear = fallbackYear || (publishedDate ? publishedDate.getUTCFullYear() : new Date().getUTCFullYear());
    return {
      label: `Dec 25, ${baseYear}`,
      iso: toIsoDate(baseYear, 12, 25),
      year: baseYear,
    };
  }

  // 4. Month + Year (e.g., "December 2026", "March 2027")
  const myRe = new RegExp(`\\b${monthPat}\\s+(202[4-9]|203[0-2])\\b`, 'i');
  const myMatch = text.match(myRe);
  if (myMatch) {
    const month = MONTH_MAP[myMatch[1].toLowerCase()];
    const year = Number.parseInt(myMatch[2], 10);
    if (month) {
      return {
        label: `${MONTH_NAMES[month]} ${year}`,
        iso: toIsoDate(year, month, 15),
        year,
      };
    }
  }

  // 4b. "In Theaters December" (month only without year)
  const inMonthRe = new RegExp(`\\b(?:in theaters|select theaters|only in theaters|streaming|premieres|arrives|releasing)\\s+(?:in\\s+)?${monthPat}\\b`, 'i');
  const inMonthMatch = text.match(inMonthRe);
  if (inMonthMatch) {
    const month = MONTH_MAP[inMonthMatch[1].toLowerCase()];
    if (month) {
      let year = fallbackYear;
      if (!year && publishedDate) {
        const pubYear = publishedDate.getUTCFullYear();
        const pubMonth = publishedDate.getUTCMonth() + 1;
        year = pubMonth >= 9 && month <= 6 ? pubYear + 1 : pubYear;
      }
      if (!year) year = new Date().getUTCFullYear();
      return {
        label: `${MONTH_NAMES[month]} ${year}`,
        iso: toIsoDate(year, month, 15),
        year,
      };
    }
  }

  // 5. Season + Year (e.g., "Summer 2027", "Fall 2027")
  const seasonMatch = text.match(/\b(Spring|Summer|Fall|Autumn|Winter)\s+(202[4-9]|203[0-2])\b/i);
  if (seasonMatch) {
    const seasonRaw = seasonMatch[1].toLowerCase();
    const year = Number.parseInt(seasonMatch[2], 10);
    const labelSeason = seasonRaw === 'autumn' ? 'Fall' : seasonRaw.charAt(0).toUpperCase() + seasonRaw.slice(1);
    const month =
      seasonRaw === 'spring'
        ? 4
        : seasonRaw === 'summer'
          ? 7
          : seasonRaw === 'fall' || seasonRaw === 'autumn'
            ? 10
            : 12;
    return {
      label: `${labelSeason} ${year}`,
      iso: toIsoDate(year, month, 15),
      year,
    };
  }

  // 6. Quarter + Year (e.g., "Q1 2027", "Q3 2027")
  const quarterMatch = text.match(/\bQ([1-4])\s+(202[5-9]|203[0-2])\b/i);
  if (quarterMatch) {
    const q = Number.parseInt(quarterMatch[1], 10);
    const year = Number.parseInt(quarterMatch[2], 10);
    const month = q * 3 - 1;
    return {
      label: `Q${q} ${year}`,
      iso: toIsoDate(year, month, 15),
      year,
    };
  }

  // 7. Standalone future year in release context (e.g., "coming to Xbox Series X/S, and Steam in 2027")
  const inYearMatch = text.match(/\b(?:in|for|releasing|launching|coming|arriving|planned for)\s+(202[6-9]|203[0-2])\b/i);
  if (inYearMatch) {
    const year = Number.parseInt(inYearMatch[1], 10);
    return {
      label: String(year),
      iso: toIsoDate(year, 6, 15),
      year,
    };
  }

  return null;
}

function extractReleaseInfo(
  description: string,
  titleReleaseYear: number | null,
  publishedAt: string | null,
  rawTitle = '',
): ExtractedReleaseInfo {
  const pubDate = publishedAt ? new Date(publishedAt) : null;
  const validPubDate = pubDate && !Number.isNaN(pubDate.getTime()) ? pubDate : null;

  const combinedText = `${rawTitle} ${description}`;
  const isNowPlaying = NOW_RELEASED_RE.test(combinedText);
  const isUpcomingHint = !isNowPlaying && UPCOMING_HINT_RE.test(combinedText);

  if (description) {
    const sentences = description
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const releaseSentences = sentences.filter((s) => RELEASE_CONTEXT_RE.test(s)).reverse();

    for (const sentence of releaseSentences) {
      const parsed = parseDateFromText(sentence, titleReleaseYear, validPubDate);
      if (parsed) {
        return {
          releaseDate: parsed.label,
          releaseDateIso: parsed.iso,
          releaseYear: parsed.year,
          isReleasedHint: isNowPlaying ? true : null,
        };
      }
    }

    const fallbackParsed = parseDateFromText(description, titleReleaseYear, validPubDate);
    if (fallbackParsed) {
      return {
        releaseDate: fallbackParsed.label,
        releaseDateIso: fallbackParsed.iso,
        releaseYear: fallbackParsed.year,
        isReleasedHint: isNowPlaying ? true : null,
      };
    }
  }

  // Also check explicit release date phrasing inside the video title itself
  if (rawTitle) {
    const titleDate = parseDateFromText(rawTitle, titleReleaseYear, validPubDate);
    if (titleDate) {
      return {
        releaseDate: titleDate.label,
        releaseDateIso: titleDate.iso,
        releaseYear: titleDate.year,
        isReleasedHint: isNowPlaying ? true : null,
      };
    }
  }

  if (isNowPlaying && validPubDate) {
    const year = validPubDate.getUTCFullYear();
    const month = validPubDate.getUTCMonth() + 1;
    const day = validPubDate.getUTCDate();
    return {
      releaseDate: `${MONTH_NAMES[month]} ${day}, ${year}`,
      releaseDateIso: toIsoDate(year, month, day),
      releaseYear: year,
      isReleasedHint: true,
    };
  }

  if (/\blaunch trailer\b/i.test(rawTitle) && !isUpcomingHint && validPubDate) {
    const year = validPubDate.getUTCFullYear();
    const month = validPubDate.getUTCMonth() + 1;
    const day = validPubDate.getUTCDate();
    return {
      releaseDate: `${MONTH_NAMES[month]} ${day}, ${year}`,
      releaseDateIso: toIsoDate(year, month, day),
      releaseYear: year,
      isReleasedHint: true,
    };
  }

  const currentYear = new Date().getUTCFullYear();

  if (titleReleaseYear) {
    let iso: string | null = null;
    if (titleReleaseYear < currentYear) {
      iso = toIsoDate(titleReleaseYear, 6, 15);
    } else if (titleReleaseYear > currentYear) {
      iso = toIsoDate(titleReleaseYear, 1, 15);
    }
    return {
      releaseDate: String(titleReleaseYear),
      releaseDateIso: iso,
      releaseYear: titleReleaseYear,
      isReleasedHint: isNowPlaying ? true : isUpcomingHint ? false : null,
    };
  }

  if (validPubDate) {
    const year = validPubDate.getUTCFullYear();
    const month = validPubDate.getUTCMonth() + 1;
    return {
      releaseDate: isUpcomingHint ? 'TBA' : `${MONTH_NAMES[month]} ${year}`,
      releaseDateIso: isNowPlaying ? toIsoDate(year, month, validPubDate.getUTCDate()) : null,
      releaseYear: isUpcomingHint ? null : year,
      isReleasedHint: isNowPlaying ? true : isUpcomingHint ? false : null,
    };
  }

  return {
    releaseDate: isUpcomingHint ? 'TBA' : String(currentYear),
    releaseDateIso: null,
    releaseYear: isUpcomingHint ? null : currentYear,
    isReleasedHint: isNowPlaying ? true : isUpcomingHint ? false : null,
  };
}

function classifyMovieGenre(movieTitle: string, rawTitle: string, description: string): string {
  const titleLower = movieTitle.toLowerCase();
  const haystack = `${movieTitle} ${rawTitle} ${description}`.toLowerCase();

  if (/\b(avengers|doomsday|fists on a plane|lords of war|karoshi|john wick|mission:? impossible|fast & furious|mortal kombat|gladiator|warrior kid)\b/.test(titleLower)) {
    return 'Action';
  }
  if (/\b(dune|3 body problem|project hail mary|artificial|tron|avatar|star wars|star trek|cyberpunk|blade runner|iron boy)\b/.test(titleLower)) {
    return 'Sci-Fi';
  }
  if (/\b(documentary|docuseries|arcade dreams|true story of the|behind the making)\b/.test(haystack)) {
    return 'Documentary';
  }
  if (/\b(k-pop|musical|concert film|symphony|pop star|rockstar)\b/.test(haystack)) {
    return 'Music';
  }
  if (
    /\b(anime|animated|animation|pixar|dreamworks|illumination|ice age|invincible|family guy|fraggle rock|gatto|made in abyss|giant ojosama|dive in wonderland|ray gunn|toy story|shrek|minion|spider-verse|zootopia|frozen|moana|spongebob|looney tunes)\b/.test(
      haystack,
    )
  ) {
    return 'Animation';
  }
  if (
    /\b(horror|werwulf|werewolf|crawlers|vampire|zombie|haunted|exorcist|conjuring|scream|slasher|terrifier|insidious|paranormal|evil dead|bloodthirsty|macabre|devotion, damnation)\b/.test(
      haystack,
    )
  ) {
    return 'Horror';
  }
  if (
    /\b(sci-fi|science fiction|alien|space|galaxy|astronaut|android|robot|dystopian|imperium|futuristic|interstellar|time travel|matrix)\b/.test(
      haystack,
    )
  ) {
    return 'Sci-Fi';
  }
  if (
    /\b(fantasy|children of blood and bone|fool night|dragon|wizard|sorcerer|kingdom|mythical|magic|enchanted|sword and sorcery|narnia|lord of the rings|rings of power|witcher|odyssey|medieval)\b/.test(
      haystack,
    )
  ) {
    return 'Fantasy';
  }
  if (
    /\b(comedy|comedic|hilarious|drag|rom-com|romantic comedy|parody|satire|stand-up|sitcom|buddy comedy|gallerist|comeback king|zach galifianakis|jack black|will ferrell|seth rogen)\b/.test(
      haystack,
    )
  ) {
    return 'Comedy';
  }
  if (
    /\b(superhero|marvel|dc studios|batman|superman|spider-man|deadpool|wolverine|action|martial arts|mercenary|combat|warfare|soldier|bounty hunter|iko uwais)\b/.test(
      haystack,
    )
  ) {
    return 'Action';
  }
  if (
    /\b(thriller|the patient|criminal|thomas crown affair|remain|killing castro|heist|assassin|espionage|spy|mystery|detective|murder|conspiracy|kidnap|fugitive|noir|suspense|cartel|cia|fbi|hitman)\b/.test(
      haystack,
    )
  ) {
    return 'Thriller';
  }
  return 'Drama';
}

function classifyGameGenre(gameTitle: string, rawTitle: string, description: string): string {
  const titleLower = gameTitle.toLowerCase();
  const haystack = `${gameTitle} ${rawTitle} ${description}`.toLowerCase();

  if (/\b(racing|forza|gran turismo|need for speed|f1\b|rally|motorsport|kart|drift|rocket league)\b/.test(haystack)) {
    return 'Racing';
  }
  if (/\b(fighting game|street fighter|tekken|mortal kombat|tokon|brawler|beat 'em up|smash bros|guilty gear)\b/.test(haystack)) {
    return 'Fighting';
  }
  if (/\b(halo|call of duty|battlefield|doom:|doom eternal|apex legends|fortnite|valorant|counter-strike|destiny 2|gears of war|overwatch|rainbow six)\b/.test(titleLower)) {
    return 'Shooter';
  }
  if (/\b(black desert|tales of|final fantasy|dragon quest|digimon|persona|elder scrolls|fable|diablo|path of exile|monster hunter|palworld|soulframe|duskbloods|baldur|witcher|genshin impact|honkai|zenless|aniimo)\b/.test(titleLower)) {
    return 'RPG';
  }
  if (/\b(first-person shooter|third-person shooter|tactical shooter|hero shooter|extraction shooter|looter shooter|arena shooter|fps game|shooter)\b/.test(haystack)) {
    return 'Shooter';
  }
  if (/\b(survival horror|horror|resident evil|silent hill|evil dead|dead by daylight|outlast|amnesia|alan wake|phasmophobia|zombie|undead)\b/.test(haystack)) {
    return 'Horror';
  }
  if (/\b(rpg|role-playing|action rpg|jrpg|turn-based rpg|mmorpg|soulslike|souls-like|fromsoftware)\b/.test(haystack)) {
    return 'RPG';
  }
  if (/\b(strategy|tactics|tactical|4x|rts|grand strategy|humankind|civilization|age of empires|xcom|city builder|tower defense|deckbuilder|card game)\b/.test(haystack)) {
    return 'Strategy';
  }
  if (/\b(sports|baseball|football|basketball|soccer|fifa|fc 2|nba 2k|madden|nfl|tennis|padel|golf|hockey|wwe|ufc|skate)\b/.test(haystack)) {
    return 'Sports';
  }
  if (/\b(simulation|simulator|sim\b|farming|tycoon|management|sandbox|crafting|cozy|life sim)\b/.test(haystack)) {
    return 'Simulation';
  }
  if (/\b(puzzle|detective|ace attorney|mystery|visual novel|point-and-click|platformer|metroidvania|roguelike|roguelite)\b/.test(haystack)) {
    return 'Adventure';
  }
  if (/\b(action|hack-and-slash|mech|armored core|combat|stealth|assassin|marvel|batman|spider-man|star wars)\b/.test(haystack)) {
    return 'Action';
  }
  return 'Adventure';
}

function detectGamePlatforms(gameTitle: string, rawTitle: string, description: string): {platforms: string[]; isXbox: boolean} {
  const text = `${gameTitle} ${rawTitle} ${description}`;
  const lower = text.toLowerCase();
  const platforms: string[] = [];

  const isXboxExplicit =
    /\b(xbox|xbox series x|xbox series s|xbox series x\|s|xbox series x\/s|xbox one|xbox game pass|pc game pass|game pass|id@xbox|xbox play anywhere)\b/i.test(
      lower,
    ) ||
    /\b(halo|forza|gears of war|fable|starfield|sea of thieves|state of decay|avowed|south of midnight|clockwork revolution|perfect dark|call of duty|fortnite|rocket league|minecraft|palworld|overwatch|destiny 2|marvel rivals|apex legends|dead by daylight|black desert|street fighter 6|monster hunter wilds|resident evil|armored core|path of exile 2|diablo|elder scrolls)\b/i.test(
      gameTitle.toLowerCase(),
    );

  // Exclude VR-only titles from Xbox unless Xbox is explicitly named
  const isVrOnly =
    /\b(upload vr|meta quest|ps vr2|psvr2|steamvr|pico|quest 3|vr headset)\b/i.test(lower) &&
    !/\bxbox\b/i.test(lower);

  const isXbox = isXboxExplicit && !isVrOnly;

  if (isXbox) platforms.push('Xbox');
  if (/\b(game pass)\b/i.test(lower)) platforms.push('Game Pass');
  if (/\b(playstation|ps5|ps4|ps vr2)\b/i.test(lower)) platforms.push('PlayStation');
  if (/\b(nintendo switch|switch 2)\b/i.test(lower)) platforms.push('Switch');
  if (/\b(pc|steam|epic games|windows)\b/i.test(lower)) platforms.push('PC');

  return {platforms, isXbox};
}

function extractItemsFromContainerList(items: unknown[], out: RawVideo[]): string | null {
  let nextToken: string | null = null;

  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Record<string, any>;

    if (item.continuationItemRenderer) {
      const token = item.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
      if (typeof token === 'string' && token.length > 0) {
        nextToken = token;
      }
      continue;
    }

    const richContent = item.richItemRenderer?.content;
    if (!richContent || typeof richContent !== 'object') continue;

    if (richContent.lockupViewModel) {
      const lockup = richContent.lockupViewModel;
      const id = typeof lockup.contentId === 'string' ? lockup.contentId.trim() : '';
      const rawTitle = lockup.metadata?.lockupMetadataViewModel?.title?.content || '';
      if (!YOUTUBE_VIDEO_ID_RE.test(id) || !rawTitle) continue;

      const metaRows =
        lockup.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
      const parts = metaRows[0]?.metadataParts || [];
      const viewsText = parts[0]?.text?.content || '';
      const publishedText = parts[1]?.text?.content || '';

      let duration = '';
      const overlays = lockup.contentImage?.thumbnailViewModel?.overlays || [];
      for (const ov of overlays) {
        const badgeText =
          ov?.thumbnailBottomOverlayViewModel?.badges?.[0]?.thumbnailBadgeViewModel?.text;
        if (typeof badgeText === 'string' && /^\d+:\d{2}(:\d{2})?$/.test(badgeText.trim())) {
          duration = badgeText.trim();
          break;
        }
      }

      out.push({
        id,
        rawTitle,
        viewsText,
        publishedText,
        duration,
        orderIndex: out.length,
      });
      continue;
    }

    if (richContent.videoRenderer) {
      const v = richContent.videoRenderer;
      const id = typeof v.videoId === 'string' ? v.videoId.trim() : '';
      const rawTitle = v.title?.runs?.[0]?.text || v.title?.simpleText || '';
      if (!YOUTUBE_VIDEO_ID_RE.test(id) || !rawTitle) continue;

      const viewsText = v.viewCountText?.simpleText || v.shortViewCountText?.simpleText || '';
      const publishedText = v.publishedTimeText?.simpleText || '';
      const duration = v.lengthText?.simpleText || '';

      out.push({
        id,
        rawTitle,
        viewsText,
        publishedText,
        duration,
        orderIndex: out.length,
      });
    }
  }

  return nextToken;
}

interface RssFeedResult {
  metaMap: Map<string, VideoDetailMeta>;
  videos: RawVideo[];
}

function formatRelativeFromIso(iso: string | null): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
  if (diffDays === 0) return 'today';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

async function fetchRssFeed(channelId: string): Promise<RssFeedResult> {
  const metaMap = new Map<string, VideoDetailMeta>();
  const videos: RawVideo[] = [];
  if (!/^UC[A-Za-z0-9_-]{18,32}$/.test(channelId)) return {metaMap, videos};

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TrailerPark/1.0)',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return {metaMap, videos};

    const xml = await res.text();
    const entries = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g);
    for (const match of entries) {
      const block = match[1];
      const id = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
      if (!id || !YOUTUBE_VIDEO_ID_RE.test(id)) continue;
      const rawTitle = decodeXmlEntities(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '').trim();
      const publishedAt = block.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() || null;
      const rawDesc = block.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] || '';
      const viewsRaw = block.match(/<media:statistics[^>]*views="(\d+)"/)?.[1] || '';
      const description = decodeXmlEntities(rawDesc).replace(/\s+/g, ' ').trim();
      metaMap.set(id, {publishedAt, description});
      if (rawTitle) {
        videos.push({
          id,
          rawTitle,
          viewsText: viewsRaw,
          publishedText: formatRelativeFromIso(publishedAt),
          duration: '',
          orderIndex: videos.length,
        });
      }
    }
  } catch {
    // Non-fatal
  }

  return {metaMap, videos};
}

async function enrichVideoDetails(
  videoIds: string[],
  apiKey: string,
  clientVersion: string,
  existingMap: Map<string, VideoDetailMeta>,
): Promise<void> {
  if (!apiKey || videoIds.length === 0) return;

  const missingIds = videoIds.filter((id) => YOUTUBE_VIDEO_ID_RE.test(id) && !existingMap.has(id));
  if (missingIds.length === 0) return;

  const CONCURRENCY = 16;
  const deadline = Date.now() + 5500;
  let cursor = 0;

  async function worker() {
    while (cursor < missingIds.length && Date.now() < deadline) {
      const idx = cursor++;
      const videoId = missingIds[idx];
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const res = await fetch(
          `https://www.youtube.com/youtubei/v1/next?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
              'Accept-Language': 'en-US,en;q=0.9',
            },
            body: JSON.stringify({
              context: {
                client: {
                  clientName: 'WEB',
                  clientVersion,
                  hl: 'en',
                  gl: 'US',
                },
              },
              videoId,
            }),
            signal: controller.signal,
          },
        );
        clearTimeout(timer);
        if (!res.ok) continue;

        const json = (await res.json()) as Record<string, any>;
        const contents: any[] =
          json?.contents?.twoColumnWatchNextResults?.results?.results?.contents || [];
        const secondary = contents.find((c) => c?.videoSecondaryInfoRenderer)?.videoSecondaryInfoRenderer;
        const primary = contents.find((c) => c?.videoPrimaryInfoRenderer)?.videoPrimaryInfoRenderer;

        const rawDesc: string = secondary?.attributedDescription?.content || '';
        const dateText: string = primary?.dateText?.simpleText || '';

        let publishedAt: string | null = null;
        if (dateText) {
          const cleanDateText = dateText.replace(/^(Premiered|Streamed live on)\s+/i, '').trim();
          const parsed = new Date(cleanDateText);
          if (!Number.isNaN(parsed.getTime())) {
            publishedAt = parsed.toISOString();
          }
        }

        existingMap.set(videoId, {
          publishedAt,
          description: rawDesc.replace(/\s+/g, ' ').trim(),
        });
      } catch {
        // Skip individual timeout gracefully
      }
    }
  }

  const workers = Array.from({length: Math.min(CONCURRENCY, missingIds.length)}, () => worker());
  await Promise.all(workers);
}

interface ChannelFetchConfig {
  mode: 'movies' | 'games';
  channelHandle: string;
  channelUrl: string;
  videosUrl: string;
  defaultChannelId: string;
  fallbackName: string;
  continuationPages: number;
}

async function fetchChannelTrailers(config: ChannelFetchConfig): Promise<TrailersResponse> {
  const headers = YT_HEADERS;
  const rssPromise = fetchRssFeed(config.defaultChannelId);

  let apiKey = '';
  let clientVersion = '2.20261123.08.00';
  let channelName = config.fallbackName;
  const rawVideos: RawVideo[] = [];
  let continuationToken: string | null = null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const pageRes = await fetch(config.videosUrl, {headers, signal: controller.signal});
    clearTimeout(timeout);

    if (pageRes.ok) {
      const html = await pageRes.text();
      apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || '';
      clientVersion = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] || clientVersion;
      const dataMatch = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
      if (dataMatch) {
        const ytData = JSON.parse(dataMatch[1]);
        channelName = ytData?.metadata?.channelMetadataRenderer?.title || channelName;
        const tabs: any[] = ytData?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
        const videosTab =
          tabs.find((t) => t?.tabRenderer?.selected && t?.tabRenderer?.content?.richGridRenderer) ||
          tabs.find((t) => t?.tabRenderer?.content?.richGridRenderer);
        const initialContents: unknown[] =
          videosTab?.tabRenderer?.content?.richGridRenderer?.contents || [];
        continuationToken = extractItemsFromContainerList(initialContents, rawVideos);
      }
    }
  } catch {
    // Fall back to official YouTube Atom RSS feed below
  }

  for (let page = 0; page < config.continuationPages && continuationToken && apiKey; page++) {
    try {
      const pageController = new AbortController();
      const pageTimer = setTimeout(() => pageController.abort(), 8000);
      const contRes = await fetch(
        `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': headers['User-Agent'],
            'Accept-Language': headers['Accept-Language'],
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: 'WEB',
                clientVersion,
                hl: 'en',
                gl: 'US',
              },
            },
            continuation: continuationToken,
          }),
          signal: pageController.signal,
        },
      );
      clearTimeout(pageTimer);
      if (!contRes.ok) break;
      const contJson = (await contRes.json()) as Record<string, any>;
      const contItems: unknown[] =
        contJson?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems || [];
      if (contItems.length === 0) break;
      continuationToken = extractItemsFromContainerList(contItems, rawVideos);
    } catch {
      break;
    }
  }

  const rssResult = await rssPromise;
  if (rawVideos.length === 0 && rssResult.videos.length > 0) {
    rawVideos.push(...rssResult.videos);
  }
  if (rawVideos.length === 0) {
    throw new Error(`Could not load videos from ${config.channelHandle}.`);
  }

  interface DedupEntry {
    raw: RawVideo;
    parsed: ParsedTitleInfo;
    priorityScore: number;
    viewCount: number;
    orderIndex: number;
  }

  const bestByTitle = new Map<string, DedupEntry>();
  const seenIds = new Set<string>();
  const isGames = config.mode === 'games';

  for (const raw of rawVideos) {
    if (seenIds.has(raw.id)) continue;
    seenIds.add(raw.id);

    if (isNonTrailerVideo(raw.rawTitle, isGames)) continue;

    // For games, skip VR-showcase flood items early so we enrich more console/Xbox titles cleanly
    if (isGames && /\b(upload vr|steamvr|ps vr2|quest 3|\bvr\b)\b/i.test(raw.rawTitle) && !/\bxbox\b/i.test(raw.rawTitle)) {
      continue;
    }

    const parsed = isGames ? parseIgnGameTitle(raw.rawTitle) : parseIgnMovieTitle(raw.rawTitle);
    if (!parsed.title || parsed.title.length < 2) continue;

    const priorityScore = isGames
      ? getGameTrailerPriorityScore(raw.rawTitle)
      : getMovieTrailerPriorityScore(raw.rawTitle);
    const viewCount = parseViewCount(raw.viewsText);
    const existing = bestByTitle.get(parsed.canonicalKey);

    if (!existing) {
      bestByTitle.set(parsed.canonicalKey, {
        raw,
        parsed,
        priorityScore,
        viewCount,
        orderIndex: raw.orderIndex,
      });
    } else {
      const shouldReplace =
        priorityScore > existing.priorityScore ||
        (priorityScore === existing.priorityScore && viewCount > existing.viewCount);
      if (shouldReplace) {
        bestByTitle.set(parsed.canonicalKey, {
          raw,
          parsed,
          priorityScore,
          viewCount,
          orderIndex: Math.min(existing.orderIndex, raw.orderIndex),
        });
      }
    }
  }

  // Cap enrichment at 130 deduplicated entries so response stays snappy
  const deduped = Array.from(bestByTitle.values())
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .slice(0, 130);

  const detailMap = rssResult.metaMap;
  if (apiKey) {
    await enrichVideoDetails(
      deduped.map((entry) => entry.raw.id),
      apiKey,
      clientVersion,
      detailMap,
    );
  }

  const trailers: TrailerItem[] = deduped.map(({raw, parsed, viewCount}) => {
    const detail = detailMap.get(raw.id);
    const description = detail?.description || '';
    const publishedAt = detail?.publishedAt || null;
    const category = isGames
      ? classifyGameGenre(parsed.title, raw.rawTitle, description)
      : classifyMovieGenre(parsed.title, raw.rawTitle, description);
    const release = extractReleaseInfo(description, parsed.releaseYear, publishedAt, raw.rawTitle);
    const platformInfo = isGames ? detectGamePlatforms(parsed.title, raw.rawTitle, description) : null;

    return {
      id: raw.id,
      title: parsed.title,
      rawTitle: raw.rawTitle,
      trailerType: parsed.trailerType,
      category,
      format: parsed.format,
      ...(platformInfo ? {platforms: platformInfo.platforms, isXbox: platformInfo.isXbox} : {}),
      releaseDate: release.releaseDate,
      releaseDateIso: release.releaseDateIso,
      releaseYear: release.releaseYear,
      isReleasedHint: release.isReleasedHint,
      cast: parsed.cast,
      thumbnailUrl: `https://i.ytimg.com/vi/${raw.id}/hq720.jpg`,
      thumbnailFallbackUrl: `https://i.ytimg.com/vi/${raw.id}/hqdefault.jpg`,
      duration: raw.duration || '2:00',
      viewsText: formatCompactViews(raw.viewsText, viewCount),
      viewCount,
      publishedText: normalizePublishedText(raw.publishedText),
      publishedAt,
      description: description.slice(0, 320),
      youtubeUrl: `https://www.youtube.com/watch?v=${raw.id}`,
    };
  });

  const genreCounts = new Map<string, number>();
  for (const t of trailers) {
    genreCounts.set(t.category, (genreCounts.get(t.category) || 0) + 1);
  }
  const genres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([genre]) => genre);

  return {
    channelName,
    channelHandle: config.channelHandle,
    channelUrl: config.channelUrl,
    fetchedAt: new Date().toISOString(),
    totalScanned: rawVideos.length,
    totalOfficialTrailers: trailers.length,
    genres,
    trailers,
  };
}

const productCache: CacheState = {
  data: null,
  fetchedAtMs: 0,
  inFlight: null,
};

interface ProductChannelSource {
  handle: string;
  channelId: string;
  brand: string;
  defaultCategory: string;
}

const PRODUCT_CHANNELS: ProductChannelSource[] = [
  {handle: '@Apple', channelId: 'UCE_M8A5yxnLfW0KghEeajjw', brand: 'Apple', defaultCategory: 'Gadgets'},
  {handle: '@madebygoogle', channelId: 'UCIG1k8umaCIIrujZPzZPIMA', brand: 'Google', defaultCategory: 'Gadgets'},
  {handle: '@NothingTechnology', channelId: 'UCuVQmkiETvqmLviDcBtQw4A', brand: 'Nothing', defaultCategory: 'Gadgets'},
  {handle: '@Samsung', channelId: 'UCWwgaK7x0_FR1goeSRazfsQ', brand: 'Samsung', defaultCategory: 'Gadgets'},
  {handle: '@DJI', channelId: 'UCsNGtpqGsyw0U6qEG-WHadA', brand: 'DJI', defaultCategory: 'Cameras'},
  {handle: '@Insta360', channelId: 'UC3qWcF49rv8VMZO7Vg6kj5w', brand: 'Insta360', defaultCategory: 'Cameras'},
  {handle: '@Razer', channelId: 'UCOsLfEqAwim8MFOhPddwwFw', brand: 'Razer', defaultCategory: 'Gadgets'},
  {handle: '@Garmin', channelId: 'UC6vopISsINRLQ8seRlI_LtA', brand: 'Garmin', defaultCategory: 'Gadgets'},
  {handle: '@FrameworkComputer', channelId: 'UCDiKw3GnFIwyNJBzhCoRI-Q', brand: 'Framework', defaultCategory: 'Gadgets'},
  {handle: '@Notion', channelId: 'UCoSvlWS5XcwaSzIcbuJ-Ysg', brand: 'Notion', defaultCategory: 'Apps'},
  {handle: '@Framer', channelId: 'UCW5gUZ7lKGrAbLOkHv2xfbw', brand: 'Framer', defaultCategory: 'Software'},
  {handle: '@Figma', channelId: 'UCQsVmhSa4X-G3lHlUtejzLA', brand: 'Figma', defaultCategory: 'Software'},
  {handle: '@RaycastApp', channelId: 'UCPvOHaaP9E6FqSqG1NMV_Hw', brand: 'Raycast', defaultCategory: 'Apps'},
  {handle: '@OpenAI', channelId: 'UCXZCJLdBC09xxGZ6gcdrc6A', brand: 'OpenAI', defaultCategory: 'AI'},
  {handle: '@Canva', channelId: 'UCEDLeLo3HNQZiJOTR2svg2A', brand: 'Canva', defaultCategory: 'Software'},
  {handle: '@TheBrowserCompany', channelId: 'UCT5qXmLacW_a4DE-3EgeOiQ', brand: 'Browser Co.', defaultCategory: 'Apps'},
];

function parseDurationSeconds(duration: string): number {
  if (!duration) return 0;
  const parts = duration.split(':').map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function estimateAgeDays(publishedText: string): number {
  const lower = publishedText.toLowerCase();
  const numMatch = lower.match(/(\d+)/);
  const n = numMatch ? Number.parseInt(numMatch[1], 10) : 30;
  if (/min|second|just/.test(lower)) return 0;
  if (/hour|h ago/.test(lower)) return 0.5;
  if (/day|d ago/.test(lower)) return n;
  if (/week|w ago/.test(lower)) return n * 7;
  if (/month|mo ago/.test(lower)) return n * 30;
  if (/year|y ago/.test(lower)) return n * 365;
  return 180;
}

function formatDateFromAgeDays(ageDays: number): {label: string; iso: string; year: number} {
  const dt = new Date(Date.now() - Math.round(ageDays) * 86_400_000);
  const year = dt.getUTCFullYear();
  const month = dt.getUTCMonth() + 1;
  const day = dt.getUTCDate();
  return {
    label: `${MONTH_NAMES[month]} ${year}`,
    iso: toIsoDate(year, month, day),
    year,
  };
}

function isExcludedProductVideo(rawTitle: string): boolean {
  const trimmed = rawTitle.trim();
  const excluded = [
    /^(how|why|what|customizing|building|build\s+decision|client\s+delegation|you\s*&\s*dot)\b/i,
    /^made\s+with\b/i,
    /^breaking\s+world\s+records\b/i,
    /^meet\s+the\s+(artist|team|makers|creator|creators|founder|founders|designer|designers)\b/i,
    /\b(quick tip|how to|tutorial|getting started|explained|walkthrough|guide|tips|tricks|basics|case study)\b/i,
    /\b(reacts|reaction|review|unboxing|teardown|battery life test|vs\.?|versus)\b/i,
    /\b(podcast|ep\.?\s*\d+|episode\s*\d+|interview|q&a|ama|webinar|livestream|keynote|full event)\b/i,
    /\b(day in the life|behind the scenes|making of|design story|our team|breaks down|first impressions|real story|customer story|voices of)\b/i,
    /\b(best of 20\d\d|holiday|holidays|merry living|gift|gifts|fan event|awards|accessibility|audio description|purpose|workforce|community|tv plus|wednesdays|art store)\b/i,
    /\b(soundtrack|part\s*[234]|chapter\s*\d+|recap|recreated in real life|retro tech|toasting up|7am est|coming soon on)\b/i,
    /\b(manage ai credits|switch from|what are good|what is a good|what are practical|designed for luxury)\b/i,
  ];
  return excluded.some((re) => re.test(trimmed));
}

function getProductRevealScore(rawTitle: string, durationSec: number): number {
  const lower = rawTitle.toLowerCase();
  let score = 40;
  if (/^(introducing|meet|the new|the all-new|announcing|welcome to)\b/i.test(rawTitle.trim())) score += 50;
  else if (/\b(introducing|meet|reveal|launch|trailer|official|first look|new)\b/i.test(lower)) score += 28;
  if (/\b(iphone|macbook|ipad|airpods|apple watch|pixel|fitbit|ear \(|headphone|phone \(|galaxy|smarttag|ssd|mavic|osmo|inspire|insta360|raiju|chroma|descent|tacx|framework|notion|framer|figma|raycast|gpt-|claude|cora|dia\b)\b/i.test(lower)) {
    score += 24;
  }
  if (durationSec >= 25 && durationSec <= 160) score += 12;
  else if (durationSec > 160 && durationSec <= 270) score += 4;
  return score;
}

function parseProductTitleAndKey(
  rawTitle: string,
  brand: string,
): {title: string; canonicalKey: string} {
  let cleaned = rawTitle
    .replace(/\s+/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .trim();

  // Direct canonical extraction for well-known product lines that have multiple promo clips
  const gptMatch = cleaned.match(/\b(GPT-[\d.]+(?:\s+[A-Z][a-z]+)?)\b/);
  if (gptMatch && brand === 'OpenAI') {
    const t = gptMatch[1].trim();
    return {title: t, canonicalKey: `openai:${t.toLowerCase().replace(/[^a-z0-9]+/g, '')}`};
  }
  const instaMatch = cleaned.match(/\b(Insta360\s+(?:X\d|GO\s+\w+|Ace\s+Pro\s*\d*|Flow\s*\d*\s*\w*|Link\s*\d*))\b/i);
  if (instaMatch && brand === 'Insta360') {
    const t = instaMatch[1].trim();
    return {title: t, canonicalKey: `insta360:${t.toLowerCase().replace(/[^a-z0-9]+/g, '')}`};
  }
  const djiMatch = cleaned.match(/\b(DJI\s+(?:Mavic|Osmo|Inspire|Avata|Mini|Air|Mic|Neo|Flip|Ronin|RS)\s+[A-Za-z0-9]+(?:\s+(?:Pro|Plus|Max|Ultra|Mini))?)\b/i);
  if (djiMatch && brand === 'DJI') {
    const t = djiMatch[1].trim();
    return {title: t, canonicalKey: `dji:${t.toLowerCase().replace(/[^a-z0-9]+/g, '')}`};
  }

  // Strip trailing "| Brand" or "- Brand"
  const brandEsc = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  cleaned = cleaned
    .replace(new RegExp(`\\s*[|｜–—-]\\s*${brandEsc}(?:\\s+Official)?$`, 'i'), '')
    .replace(/\s*[|｜–—-]\s*(Official Video|Official Trailer|Official Reveal|Official Launch)$/i, '')
    .trim();

  // If title has "Tagline | Product Name", pick the product side
  if (cleaned.includes(' | ')) {
    const [left, right] = cleaned.split(' | ').map((s) => s.trim());
    const rightLooksLikeProduct =
      right &&
      right.length >= 4 &&
      right.length <= 48 &&
      !/^(official|design story|quick tip|getting started|november|december|january)/i.test(right) &&
      (new RegExp(brandEsc, 'i').test(right) || /\b(pro|max|ultra|mini|air|drop|ssd|mavic|osmo|inspire|go|x\d|pixel|galaxy|raiju|bespoke)\b/i.test(right));
    if (rightLooksLikeProduct) {
      cleaned = right;
    } else if (left) {
      cleaned = left;
    }
  }

  // Strip common reveal prefixes
  cleaned = cleaned
    .replace(/^(?:Introducing|Meet|The all-new|The new|Announcing|Say hello to|Welcome to|Now available:|Now available\s+[-–—]\s+|Begin your .*? with|Take the .*? with|Finally,.*?:|Your website can do more\s*[-–—]\s*|A New Way to Experience)\s+/i, '')
    .trim();

  // Trim verbose marketing subtitles after ": " or " – "
  const subSplit = cleaned.match(/^([^:–—|]{3,48}?)(?::\s+|\s+[–—-]\s+)(.+)$/);
  if (subSplit) {
    const left = subSplit[1].trim();
    const right = subSplit[2].trim();
    if (
      left.length >= 4 &&
      (right.split(/\s+/).length >= 3 || /\b(a |an |the |your |new |longest |brighter |daily |coaching|vibe)/i.test(right))
    ) {
      cleaned = left;
    }
  }

  let productTitle = cleaned.replace(/^the\s+/i, '').trim();
  if (/^smartthings\s+pet\s+care/i.test(productTitle)) {
    productTitle = 'SmartThings Pet Care';
  } else if (/^framer\s+automations/i.test(productTitle)) {
    productTitle = 'Framer Automations';
  } else if (/^framer['’]?s?\s+agent/i.test(productTitle) || /put framer['’]?s?\s+agent/i.test(rawTitle.toLowerCase())) {
    productTitle = 'Framer Agent';
  } else if (/^figma\s+prototyping/i.test(productTitle)) {
    productTitle = 'Figma Prototyping';
  } else if (/dia\s+for\s+windows/i.test(rawTitle)) {
    productTitle = 'Dia for Windows';
  } else if (/figma\s+canvas.*chatgpt/i.test(rawTitle)) {
    productTitle = 'Figma for ChatGPT';
  }

  if (productTitle.length > 52) {
    productTitle = `${productTitle.slice(0, 49).trim()}...`;
  }

  const canonicalKey = `${brand.toLowerCase()}:${productTitle
    .toLowerCase()
    .replace(/\b(the|new|allnew|official|pro\s+camera|longest\s+battery|introducing|meet|at\s+work|made\s+this)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '')
    .trim()}`;

  return {
    title: productTitle || rawTitle,
    canonicalKey,
  };
}

function classifyProductCategory(
  productTitle: string,
  rawTitle: string,
  defaultCategory: string,
): string {
  const titleLower = productTitle.toLowerCase();
  const haystack = `${productTitle} ${rawTitle}`.toLowerCase();

  if (/\b(ear\b|earbuds|airpods|headphone|headphones|speaker|mic\b|audio|synth|op-xy)\b/.test(titleLower)) {
    return 'Audio';
  }
  if (/\b(iphone|pixel|galaxy|phone|watch|fitbit|ring|smarttag|ssd|keyboard|laptop|desktop|tablet|ipad|macbook|controller|raiju|garmin|descent|tacx|trainer|glasses|vision|headset)\b/.test(titleLower)) {
    return 'Gadgets';
  }
  if (/\b(mavic|osmo|inspire|avata|drone|insta360|gopro|camera|image sensor|lytia|action cam)\b/.test(titleLower)) {
    return 'Cameras';
  }
  if (/\b(gpt-|claude|gemini|ai\b|agent|assistant|cora|notetaker|copilot|model)\b/.test(haystack)) {
    return 'AI';
  }
  if (/\b(browser|dia\b|raycast|notion|widgets|smartthings|app\b|notes)\b/.test(haystack)) {
    return 'Apps';
  }
  if (/\b(framer|figma|canva|chroma|rgb|automations|connectors|prototyping|code layers|software|os\b|update|drop)\b/.test(haystack)) {
    return 'Software';
  }
  if (/\b(mavic|osmo|inspire|avata|drone|insta360|gopro|camera)\b/.test(haystack)) {
    return 'Cameras';
  }
  if (/\b(iphone|pixel|galaxy|watch|fitbit|smarttag|ssd|keyboard|laptop|desktop)\b/.test(haystack)) {
    return 'Gadgets';
  }
  return defaultCategory;
}

async function fetchProductTrailers(): Promise<TrailersResponse> {
  const headers = YT_HEADERS;

  interface ProductCandidate {
    item: TrailerItem;
    score: number;
    ageDays: number;
  }

  let totalScanned = 0;
  const bestByProduct = new Map<string, ProductCandidate>();
  const seenVideoIds = new Set<string>();

  await Promise.all(
    PRODUCT_CHANNELS.map(async (source) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 9000);
        const rawVideos: RawVideo[] = [];
        try {
          const res = await fetch(`https://www.youtube.com/${source.handle}/videos`, {
            headers,
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (res.ok) {
            const html = await res.text();
            const dataMatch = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
            if (dataMatch) {
              const ytData = JSON.parse(dataMatch[1]);
              const tabs: any[] = ytData?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
              const videosTab =
                tabs.find((t) => t?.tabRenderer?.selected && t?.tabRenderer?.content?.richGridRenderer) ||
                tabs.find((t) => t?.tabRenderer?.content?.richGridRenderer);
              const contents: unknown[] =
                videosTab?.tabRenderer?.content?.richGridRenderer?.contents || [];
              extractItemsFromContainerList(contents, rawVideos);
            }
          }
        } catch {
          clearTimeout(timer);
        }

        let fromRss = false;
        if (rawVideos.length === 0 && source.channelId) {
          const rss = await fetchRssFeed(source.channelId);
          rawVideos.push(...rss.videos);
          fromRss = true;
        }
        totalScanned += rawVideos.length;

        let keptFromChannel = 0;

        for (const raw of rawVideos) {
          if (seenVideoIds.has(raw.id)) continue;
          seenVideoIds.add(raw.id);

          // Short product reveal trailers only: 20s to 4m30s (RSS entries lack duration, so allow them if title passes)
          const durationSec = parseDurationSeconds(raw.duration);
          if (!fromRss && (durationSec < 20 || durationSec > 270)) continue;

          if (isExcludedProductVideo(raw.rawTitle)) continue;

          const {title, canonicalKey} = parseProductTitleAndKey(raw.rawTitle, source.brand);
          if (!title || title.length < 3) continue;

          const score = getProductRevealScore(raw.rawTitle, durationSec);
          const viewCount = parseViewCount(raw.viewsText);
          const ageDays = estimateAgeDays(raw.publishedText);
          const dateInfo = formatDateFromAgeDays(ageDays);
          const category = classifyProductCategory(title, raw.rawTitle, source.defaultCategory);

          const item: TrailerItem = {
            id: raw.id,
            title,
            rawTitle: raw.rawTitle,
            trailerType: 'Product Reveal',
            category,
            format: 'Product',
            brand: source.brand,
            releaseDate: dateInfo.label,
            releaseDateIso: dateInfo.iso,
            releaseYear: dateInfo.year,
            isReleasedHint: true,
            cast: [],
            thumbnailUrl: `https://i.ytimg.com/vi/${raw.id}/hq720.jpg`,
            thumbnailFallbackUrl: `https://i.ytimg.com/vi/${raw.id}/hqdefault.jpg`,
            duration: raw.duration,
            viewsText: formatCompactViews(raw.viewsText, viewCount),
            viewCount,
            publishedText: normalizePublishedText(raw.publishedText),
            publishedAt: null,
            description: '',
            youtubeUrl: `https://www.youtube.com/watch?v=${raw.id}`,
          };

          const existing = bestByProduct.get(canonicalKey);
          if (!existing) {
            // Limit per single brand to keep the feed varied across gadgets, apps, and software
            if (keptFromChannel >= 6) continue;
            bestByProduct.set(canonicalKey, {item, score, ageDays});
            keptFromChannel++;
          } else {
            const shouldReplace =
              score > existing.score ||
              (score === existing.score && viewCount > existing.item.viewCount);
            if (shouldReplace) {
              bestByProduct.set(canonicalKey, {
                item,
                score,
                ageDays: Math.min(existing.ageDays, ageDays),
              });
            }
          }
        }
      } catch {
        // Individual channel fetch failure does not fail the aggregate Products feed
      }
    }),
  );

  // Order newest first, with reveal quality breaking ties
  const trailers = Array.from(bestByProduct.values())
    .sort((a, b) => {
      if (Math.abs(a.ageDays - b.ageDays) >= 2) return a.ageDays - b.ageDays;
      return b.score - a.score || b.item.viewCount - a.item.viewCount;
    })
    .map((entry) => entry.item);

  const categoryCounts = new Map<string, number>();
  for (const t of trailers) {
    categoryCounts.set(t.category, (categoryCounts.get(t.category) || 0) + 1);
  }
  const genres = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([cat]) => cat);

  return {
    channelName: 'Official Product Channels',
    channelHandle: 'Official Brand Channels',
    channelUrl: 'https://www.youtube.com',
    fetchedAt: new Date().toISOString(),
    totalScanned,
    totalOfficialTrailers: trailers.length,
    genres,
    trailers,
  };
}

async function getCachedFeed(
  state: CacheState,
  fetcher: () => Promise<TrailersResponse>,
  forceRefresh: boolean,
): Promise<TrailersResponse> {
  const now = Date.now();
  const isFresh = state.data !== null && now - state.fetchedAtMs < CACHE_TTL_MS;
  const withinCooldown = state.data !== null && now - state.fetchedAtMs < REFRESH_COOLDOWN_MS;

  if (!forceRefresh && isFresh && state.data) {
    return state.data;
  }
  if (forceRefresh && withinCooldown && state.data) {
    return state.data;
  }

  if (!state.inFlight) {
    state.inFlight = fetcher()
      .then((result) => {
        state.data = result;
        state.fetchedAtMs = Date.now();
        return result;
      })
      .finally(() => {
        state.inFlight = null;
      });
  }

  try {
    return await state.inFlight;
  } catch (err) {
    if (state.data) {
      return state.data;
    }
    throw err;
  }
}

async function fetchSingleFilmSource(
  source: FilmChannelSource,
): Promise<{
  source: FilmChannelSource;
  rawVideos: RawVideo[];
  metaMap: Map<string, VideoDetailMeta>;
  apiKey: string;
  clientVersion: string;
  fromRss: boolean;
}> {
  const rawVideos: RawVideo[] = [];
  let apiKey = '';
  let clientVersion = '2.20261123.08.00';
  let continuationToken: string | null = null;
  let fromRss = false;
  const metaMap = new Map<string, VideoDetailMeta>();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const pageRes = await fetch(`https://www.youtube.com/${source.handle}/videos`, {
      headers: YT_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (pageRes.ok) {
      const html = await pageRes.text();
      apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || '';
      clientVersion = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] || clientVersion;
      const dataMatch = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
      if (dataMatch) {
        const ytData = JSON.parse(dataMatch[1]);
        const tabs: any[] = ytData?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
        const videosTab =
          tabs.find((t) => t?.tabRenderer?.selected && t?.tabRenderer?.content?.richGridRenderer) ||
          tabs.find((t) => t?.tabRenderer?.content?.richGridRenderer);
        const initialContents: unknown[] =
          videosTab?.tabRenderer?.content?.richGridRenderer?.contents || [];
        continuationToken = extractItemsFromContainerList(initialContents, rawVideos);
      }
    }
  } catch {
    // Fall through to RSS fallback below
  }

  for (let page = 0; page < source.continuationPages && continuationToken && apiKey; page++) {
    try {
      const pageController = new AbortController();
      const pageTimer = setTimeout(() => pageController.abort(), 6000);
      const contRes = await fetch(
        `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': YT_HEADERS['User-Agent'],
            'Accept-Language': YT_HEADERS['Accept-Language'],
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: 'WEB',
                clientVersion,
                hl: 'en',
                gl: 'US',
              },
            },
            continuation: continuationToken,
          }),
          signal: pageController.signal,
        },
      );
      clearTimeout(pageTimer);
      if (!contRes.ok) break;
      const contJson = (await contRes.json()) as Record<string, any>;
      const contItems: unknown[] =
        contJson?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems || [];
      if (contItems.length === 0) break;
      continuationToken = extractItemsFromContainerList(contItems, rawVideos);
    } catch {
      break;
    }
  }

  // Always fall back to official RSS if HTML scraping yielded nothing (e.g. cloud IP throttling)
  if (rawVideos.length === 0 && source.channelId) {
    const rss = await fetchRssFeed(source.channelId);
    rawVideos.push(...rss.videos);
    for (const [k, v] of rss.metaMap.entries()) {
      metaMap.set(k, v);
    }
    fromRss = true;
  }

  return {source, rawVideos, metaMap, apiKey, clientVersion, fromRss};
}

async function fetchMultiSourceFilmTrailers(): Promise<TrailersResponse> {
  const sourceResults: Awaited<ReturnType<typeof fetchSingleFilmSource>>[] = [];
  const CONCURRENCY = 10;
  let cursor = 0;

  async function worker() {
    while (cursor < FILM_SOURCES.length) {
      const idx = cursor++;
      const res = await fetchSingleFilmSource(FILM_SOURCES[idx]);
      sourceResults.push(res);
    }
  }

  await Promise.all(Array.from({length: Math.min(CONCURRENCY, FILM_SOURCES.length)}, () => worker()));

  // Also grab RSS metadata for top channels in parallel (provides exact publishedAt & descriptions cheaply!)
  const detailMap = new Map<string, VideoDetailMeta>();
  let sharedApiKey = '';
  let sharedClientVersion = '2.20261123.08.00';
  let totalScanned = 0;

  for (const r of sourceResults) {
    totalScanned += r.rawVideos.length;
    if (!sharedApiKey && r.apiKey) {
      sharedApiKey = r.apiKey;
      sharedClientVersion = r.clientVersion;
    }
    for (const [id, meta] of r.metaMap.entries()) {
      if (!detailMap.has(id)) detailMap.set(id, meta);
    }
  }

  if (totalScanned === 0) {
    throw new Error('Could not load film or series trailers from YouTube channels.');
  }

  interface MultiDedupEntry {
    raw: RawVideo;
    parsed: ParsedTitleInfo;
    brand: string;
    score: number;
    viewCount: number;
    ageDays: number;
    isOfficialStudio: boolean;
  }

  const bestByTitle = new Map<string, MultiDedupEntry>();
  const seenIds = new Set<string>();

  for (const r of sourceResults) {
    for (const raw of r.rawVideos) {
      if (seenIds.has(raw.id)) continue;
      seenIds.add(raw.id);

      if (isNonTrailerVideo(raw.rawTitle, false)) continue;

      const durationSec = parseDurationSeconds(raw.duration);
      // Skip micro teasers (<30s) and long non-trailers / loops (>4m30s) when duration is known
      if (!r.fromRss && durationSec > 0 && (durationSec < 30 || durationSec > 270)) {
        continue;
      }

      const parsed = parseIgnMovieTitle(raw.rawTitle, r.source.defaultFormat);
      if (!parsed.title || parsed.title.length < 2) continue;

      const baseScore = getMovieTrailerPriorityScore(raw.rawTitle);
      // Prefer official studio/OTT upload slightly when both have the exact same trailer type
      const score = baseScore + (r.source.isOfficialStudio ? 4 : 0);
      const viewCount = parseViewCount(raw.viewsText);
      const ageDays = estimateAgeDays(raw.publishedText);

      const existing = bestByTitle.get(parsed.canonicalKey);
      if (!existing) {
        bestByTitle.set(parsed.canonicalKey, {
          raw,
          parsed,
          brand: r.source.brand,
          score,
          viewCount,
          ageDays,
          isOfficialStudio: r.source.isOfficialStudio,
        });
      } else {
        const shouldReplace =
          score > existing.score ||
          (score === existing.score &&
            (r.source.isOfficialStudio !== existing.isOfficialStudio
              ? r.source.isOfficialStudio
              : viewCount > existing.viewCount));
        if (shouldReplace) {
          bestByTitle.set(parsed.canonicalKey, {
            raw,
            parsed,
            brand: r.source.brand,
            score,
            viewCount,
            ageDays: Math.min(existing.ageDays, ageDays),
            isOfficialStudio: r.source.isOfficialStudio,
          });
        }
      }
    }
  }

  // Sort freshest uploads first, keep top 280 unique titles across all 28 channels
  const deduped = Array.from(bestByTitle.values())
    .sort((a, b) => {
      if (Math.abs(a.ageDays - b.ageDays) >= 2) return a.ageDays - b.ageDays;
      return b.score - a.score || b.viewCount - a.viewCount;
    })
    .slice(0, 280);

  // Enrich missing release dates quickly (prioritize items without a date in title/RSS)
  if (sharedApiKey) {
    const needsEnrich = deduped
      .filter((entry) => !detailMap.has(entry.raw.id))
      .sort((a, b) => {
        const aHasTitleDate = parseDateFromText(a.raw.rawTitle, a.parsed.releaseYear, null) ? 1 : 0;
        const bHasTitleDate = parseDateFromText(b.raw.rawTitle, b.parsed.releaseYear, null) ? 1 : 0;
        if (aHasTitleDate !== bHasTitleDate) return aHasTitleDate - bHasTitleDate;
        return a.ageDays - b.ageDays;
      })
      .slice(0, 120)
      .map((entry) => entry.raw.id);

    await enrichVideoDetails(needsEnrich, sharedApiKey, sharedClientVersion, detailMap);
  }

  const trailers: TrailerItem[] = deduped.map(({raw, parsed, brand, viewCount, ageDays}) => {
    const detail = detailMap.get(raw.id);
    const description = detail?.description || '';
    const publishedAt = detail?.publishedAt || new Date(Date.now() - Math.round(ageDays) * 86_400_000).toISOString();
    const category = classifyMovieGenre(parsed.title, raw.rawTitle, description);
    const release = extractReleaseInfo(description, parsed.releaseYear, publishedAt, raw.rawTitle);

    return {
      id: raw.id,
      title: parsed.title,
      rawTitle: raw.rawTitle,
      trailerType: parsed.trailerType,
      category,
      format: parsed.format,
      brand,
      releaseDate: release.releaseDate,
      releaseDateIso: release.releaseDateIso,
      releaseYear: release.releaseYear,
      isReleasedHint: release.isReleasedHint,
      cast: parsed.cast,
      thumbnailUrl: `https://i.ytimg.com/vi/${raw.id}/hq720.jpg`,
      thumbnailFallbackUrl: `https://i.ytimg.com/vi/${raw.id}/hqdefault.jpg`,
      duration: raw.duration || '',
      viewsText: formatCompactViews(raw.viewsText, viewCount),
      viewCount,
      publishedText: normalizePublishedText(raw.publishedText),
      publishedAt: detail?.publishedAt || null,
      description: description.slice(0, 320),
      youtubeUrl: `https://www.youtube.com/watch?v=${raw.id}`,
    };
  });

  const genreCounts = new Map<string, number>();
  for (const t of trailers) {
    genreCounts.set(t.category, (genreCounts.get(t.category) || 0) + 1);
  }
  const genres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([genre]) => genre);

  return {
    channelName: 'Official Studios, OTT & IGN',
    channelHandle: 'Studios · OTT · IGN',
    channelUrl: MOVIE_CHANNEL_URL,
    fetchedAt: new Date().toISOString(),
    totalScanned,
    totalOfficialTrailers: trailers.length,
    genres,
    trailers,
  };
}

export type SearchScope = 'film' | 'games' | 'products';

const searchCache = new Map<string, {data: TrailersResponse; fetchedAtMs: number}>();
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const SEARCH_CACHE_MAX_ENTRIES = 60;

export async function searchYouTubeTrailers(
  rawQuery: string,
  scope: SearchScope = 'film',
): Promise<TrailersResponse> {
  const cleanedQuery = rawQuery
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);

  if (cleanedQuery.length < 2) {
    throw new Error('Search query must be at least 2 characters.');
  }

  const cacheKey = `${scope}:${cleanedQuery.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAtMs < SEARCH_CACHE_TTL_MS) {
    return cached.data;
  }

  const suffix = /\btrailer\b/i.test(cleanedQuery)
    ? ''
    : scope === 'games'
      ? ' official game trailer'
      : scope === 'products'
        ? ' official reveal trailer'
        : ' official trailer';
  const searchTerm = `${cleanedQuery}${suffix}`;

  // Fixed official YouTube search endpoint filtered strictly to Videos (sp=EgIQAQ==)
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}&sp=EgIQAQ%253D%253D`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);
  let html = '';
  try {
    const res = await fetch(searchUrl, {
      headers: YT_HEADERS,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`YouTube search returned status ${res.status}`);
    }
    html = await res.text();
  } finally {
    clearTimeout(timer);
  }

  const dataMatch = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
  if (!dataMatch) {
    throw new Error('Could not parse YouTube search results.');
  }

  const ytData = JSON.parse(dataMatch[1]);
  const sections: any[] =
    ytData?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];

  interface SearchCandidate {
    item: TrailerItem;
    canonicalKey: string;
    score: number;
  }

  const bestByKey = new Map<string, SearchCandidate>();
  const seenIds = new Set<string>();
  const queryLower = cleanedQuery.toLowerCase();
  const queryTokens = queryLower.split(/\s+/).filter((t) => t.length >= 2);
  let totalScanned = 0;

  for (const sec of sections) {
    const contents: any[] = sec?.itemSectionRenderer?.contents || [];
    for (const c of contents) {
      const v = c?.videoRenderer;
      if (!v) continue;
      totalScanned++;

      const id = typeof v.videoId === 'string' ? v.videoId.trim() : '';
      if (!YOUTUBE_VIDEO_ID_RE.test(id) || seenIds.has(id)) continue;
      seenIds.add(id);

      const rawTitle: string = v.title?.runs?.map((r: any) => r?.text || '').join('') || v.title?.simpleText || '';
      if (!rawTitle) continue;

      const channel: string = v.ownerText?.runs?.[0]?.text || '';
      const verified = Boolean(
        v.ownerBadges?.some((b: any) => /VERIFIED/.test(b?.metadataBadgeRenderer?.style || '')),
      );
      const duration: string = v.lengthText?.simpleText || '';
      const durationSec = parseDurationSeconds(duration);
      const viewsText: string = v.shortViewCountText?.simpleText || v.viewCountText?.simpleText || '';
      const publishedText: string = v.publishedTimeText?.simpleText || '';
      const description: string =
        v.detailedMetadataSnippets?.[0]?.snippetText?.runs?.map((r: any) => r?.text || '').join('') || '';

      const maxDur = scope === 'games' ? 360 : 270;
      if (durationSec > 0 && (durationSec < 25 || durationSec > maxDur)) continue;

      if (scope === 'products') {
        if (isExcludedProductVideo(rawTitle)) continue;
      } else {
        if (isNonTrailerVideo(rawTitle, scope === 'games')) continue;
      }

      const parsed =
        scope === 'games'
          ? parseIgnGameTitle(rawTitle)
          : scope === 'products'
            ? (() => {
                const p = parseProductTitleAndKey(rawTitle, channel || 'Product');
                return {
                  title: p.title,
                  canonicalKey: p.canonicalKey,
                  trailerType: 'Product Reveal',
                  releaseYear: null,
                  releaseHintText: '',
                  cast: [],
                  format: 'Product' as MediaFormat,
                };
              })()
            : parseIgnMovieTitle(rawTitle);

      if (!parsed.title || parsed.title.length < 2) continue;

      const viewCount = parseViewCount(viewsText);
      const ageDays = estimateAgeDays(publishedText);
      const publishedAtIso = publishedText
        ? new Date(Date.now() - Math.round(ageDays) * 86_400_000).toISOString()
        : null;

      let score =
        scope === 'games'
          ? getGameTrailerPriorityScore(rawTitle)
          : scope === 'products'
            ? getProductRevealScore(rawTitle, durationSec)
            : getMovieTrailerPriorityScore(rawTitle);

      if (verified) score += 16;
      if (scope === 'film' && KNOWN_OFFICIAL_FILM_CHANNELS.test(channel)) score += 22;
      if (/fan|concept|parody|react|clip|preview|scene/i.test(channel)) score -= 35;

      const haystackLower = `${parsed.title} ${rawTitle} ${channel}`.toLowerCase();
      const matchedTokens = queryTokens.filter((t) => haystackLower.includes(t)).length;
      if (queryTokens.length > 0 && matchedTokens === 0) continue;
      score += matchedTokens * 8;
      if (parsed.title.toLowerCase().includes(queryLower)) score += 18;
      if (viewCount >= 1_000_000) score += 10;
      else if (viewCount >= 100_000) score += 5;

      const category =
        scope === 'games'
          ? classifyGameGenre(parsed.title, rawTitle, description)
          : scope === 'products'
            ? classifyProductCategory(parsed.title, rawTitle, 'Gadgets')
            : classifyMovieGenre(parsed.title, rawTitle, description);

      let release = extractReleaseInfo(description, parsed.releaseYear, publishedAtIso, rawTitle);
      if (parsed.releaseYear && parsed.releaseYear < 2024) {
        release = {
          releaseDate: String(parsed.releaseYear),
          releaseDateIso: toIsoDate(parsed.releaseYear, 6, 15),
          releaseYear: parsed.releaseYear,
          isReleasedHint: true,
        };
      } else if (scope === 'products' && ageDays >= 1) {
        const dt = formatDateFromAgeDays(ageDays);
        release = {
          releaseDate: dt.label,
          releaseDateIso: dt.iso,
          releaseYear: dt.year,
          isReleasedHint: true,
        };
      }

      const platformInfo =
        scope === 'games' ? detectGamePlatforms(parsed.title, rawTitle, description) : null;

      const item: TrailerItem = {
        id,
        title: parsed.title,
        rawTitle,
        trailerType: parsed.trailerType,
        category,
        format: parsed.format,
        brand: channel || undefined,
        ...(platformInfo ? {platforms: platformInfo.platforms, isXbox: platformInfo.isXbox} : {}),
        releaseDate: release.releaseDate,
        releaseDateIso: release.releaseDateIso,
        releaseYear: release.releaseYear,
        isReleasedHint: release.isReleasedHint,
        cast: parsed.cast,
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hq720.jpg`,
        thumbnailFallbackUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        duration: duration || '',
        viewsText: formatCompactViews(viewsText, viewCount),
        viewCount,
        publishedText: normalizePublishedText(publishedText),
        publishedAt: publishedAtIso,
        description: description.slice(0, 320),
        youtubeUrl: `https://www.youtube.com/watch?v=${id}`,
      };

      const existing = bestByKey.get(parsed.canonicalKey);
      if (!existing || score > existing.score || (score === existing.score && viewCount > existing.item.viewCount)) {
        bestByKey.set(parsed.canonicalKey, {
          item,
          canonicalKey: parsed.canonicalKey,
          score,
        });
      }
    }
  }

  const trailers = Array.from(bestByKey.values())
    .sort((a, b) => b.score - a.score || b.item.viewCount - a.item.viewCount)
    .slice(0, 12)
    .map((entry) => entry.item);

  const genreCounts = new Map<string, number>();
  for (const t of trailers) {
    genreCounts.set(t.category, (genreCounts.get(t.category) || 0) + 1);
  }
  const genres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([g]) => g);

  const result: TrailersResponse = {
    channelName: `YouTube Search: ${cleanedQuery}`,
    channelHandle: 'YouTube',
    channelUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}`,
    fetchedAt: new Date().toISOString(),
    totalScanned,
    totalOfficialTrailers: trailers.length,
    genres,
    trailers,
  };

  if (searchCache.size >= SEARCH_CACHE_MAX_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) searchCache.delete(oldestKey);
  }
  searchCache.set(cacheKey, {data: result, fetchedAtMs: Date.now()});

  return result;
}

export function getMovieTrailersFeed(forceRefresh = false): Promise<TrailersResponse> {
  return getCachedFeed(movieCache, fetchMultiSourceFilmTrailers, forceRefresh);
}

export function getGameTrailersFeed(forceRefresh = false): Promise<TrailersResponse> {
  return getCachedFeed(
    gameCache,
    () =>
      fetchChannelTrailers({
        mode: 'games',
        channelHandle: GAME_CHANNEL_HANDLE,
        channelUrl: GAME_CHANNEL_URL,
        videosUrl: GAME_CHANNEL_VIDEOS_URL,
        defaultChannelId: DEFAULT_GAME_CHANNEL_ID,
        fallbackName: 'IGN GameTrailers',
        continuationPages: 7,
      }),
    forceRefresh,
  );
}

export function getProductTrailersFeed(forceRefresh = false): Promise<TrailersResponse> {
  return getCachedFeed(productCache, fetchProductTrailers, forceRefresh);
}
