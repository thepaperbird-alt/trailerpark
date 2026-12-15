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
  ];
  if (!allowGameplay) {
    excludedPatterns.push(/\bgameplay\b/i);
  }
  return excludedPatterns.some((re) => re.test(rawTitle));
}

function getMovieTrailerPriorityScore(rawTitle: string): number {
  const lower = rawTitle.toLowerCase();
  if (/\bofficial trailer\b/.test(lower) && !/#\d|trailer\s+\d|teaser|final|returning|imax|dolby/.test(lower)) {
    return 100;
  }
  if (/\bofficial final trailer\b/.test(lower)) return 96;
  if (/\bofficial (red|green) band trailer\b/.test(lower)) return 94;
  if (/\bofficial trailer\s*(#\d+|\d+)\b/.test(lower)) return 92;
  if (/\bofficial (us|international|main|theatrical)\s+trailer\b/.test(lower)) return 90;
  if (/\bexclusive trailer\b/.test(lower)) return 86;
  if (/\bofficial\b.*\btrailer\b/.test(lower) && !/\bteaser\b/.test(lower)) return 84;
  if (/\bofficial teaser trailer\b/.test(lower)) return 76;
  if (/\bexclusive teaser trailer\b/.test(lower)) return 74;
  if (/\bteaser trailer\b/.test(lower)) return 70;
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
  cast: string[];
  format: MediaFormat;
}

function parseIgnMovieTitle(rawTitle: string): ParsedTitleInfo {
  const cleaned = rawTitle.replace(/\s+/g, ' ').trim();

  let movieTitle = cleaned;
  let trailerType = 'Official Trailer';
  let rest = '';

  const trailerPrefix =
    '(?:Official|Exclusive|Final|New|Full|US|UK|International|Red Band|Green Band|IMAX|Dolby|Teaser|First|Second|Main|Theatrical|Season\\s+\\d+|Part\\s+\\d+)';

  const dashSplit = cleaned.match(
    new RegExp(
      `^(.*?)\\s+[-–—|]\\s+(${trailerPrefix}[^()]*?\\bTrailer(?:\\s*#?\\d+)?|Trailer(?:\\s*#?\\d+)?)(.*)$`,
      'i',
    ),
  );

  const looseSplit =
    dashSplit ||
    cleaned.match(
      new RegExp(
        `^(.*?)\\s*(?:[-–—|:]\\s+|\\s+)(${trailerPrefix}(?:\\s+[A-Za-z0-9#]+){0,4}\\s+Trailer(?:\\s*#?\\d+)?|\\bTeaser Trailer(?:\\s*#?\\d+)?|\\bOfficial Trailer(?:\\s*#?\\d+)?|\\bExclusive Trailer(?:\\s*#?\\d+)?)(.*)$`,
        'i',
      ),
    );

  if (looseSplit && looseSplit[1].trim().length >= 2) {
    movieTitle = looseSplit[1].trim().replace(/[-–—:|]+$/, '').trim();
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

  trailerType = trailerType.replace(/^(?:[-–—|:\s])+/, '').replace(/(?:[-–—|:\s])+$/, '');
  if (!trailerType || trailerType.length > 42) {
    trailerType = /teaser/i.test(cleaned)
      ? 'Official Teaser Trailer'
      : /final/i.test(cleaned)
        ? 'Official Final Trailer'
        : 'Official Trailer';
  }

  const isSeries =
    /\b(season\s*\d+|series|miniseries|limited series|episode|holiday special|animated series|tv series|docuseries|volume\s*\d+)\b/i.test(
      cleaned,
    ) ||
    /\b(3 body problem|invincible|family guy|fraggle rock|stranger things|fallout|the boys|euphoria|house of the dragon|the last of us|bridgerton|pluribus|the pitt|tell me lies|the night manager)\b/i.test(
      movieTitle,
    );

  let releaseYear: number | null = null;
  const parenYear = cleaned.match(/\(?(202[4-9]|203[0-2])\)?/);
  if (parenYear) {
    releaseYear = Number.parseInt(parenYear[1], 10);
  }

  const castSegment = rest
    .replace(/^\s*\(?20[23]\d\)?\s*/, '')
    .replace(/^[-–—|:,\s]+/, '')
    .replace(
      /\b(Official|Exclusive|Trailer|Documentary|Movie|Film|4K|HD|IMAX|Netflix|HBO|Apple TV\+?|Prime Video|Disney\+?|Hulu|Paramount\+?|Peacock)\b/gi,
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

  const canonicalBase = movieTitle
    .toLowerCase()
    .replace(/\b(official|exclusive|trailer|teaser|movie|film|the)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '')
    .trim();

  return {
    title: movieTitle,
    canonicalKey: canonicalBase || movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, ''),
    trailerType,
    releaseYear,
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
  /\b(now playing|in theaters now|out now|available now|is available now|now available|streaming now|watch now|on demand now|on digital now|playing in theaters now|now streaming|playable now|play now|free-to-play now|download now|launches today|out today|available today)\b/i;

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

  // 3. Month Day without explicit year (e.g., "arrives on Jan. 21st", "launching on December 15")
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

  const isNowPlaying = NOW_RELEASED_RE.test(description);
  const isUpcomingHint = !isNowPlaying && UPCOMING_HINT_RE.test(`${rawTitle} ${description}`);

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

export function getMovieTrailersFeed(forceRefresh = false): Promise<TrailersResponse> {
  return getCachedFeed(
    movieCache,
    () =>
      fetchChannelTrailers({
        mode: 'movies',
        channelHandle: MOVIE_CHANNEL_HANDLE,
        channelUrl: MOVIE_CHANNEL_URL,
        videosUrl: MOVIE_CHANNEL_VIDEOS_URL,
        defaultChannelId: DEFAULT_MOVIE_CHANNEL_ID,
        fallbackName: 'IGN Movie Trailers',
        continuationPages: 6,
      }),
    forceRefresh,
  );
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
