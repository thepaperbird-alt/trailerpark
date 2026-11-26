import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type {MediaFormat, TrailerItem, TrailersResponse} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHANNEL_HANDLE = '@IGNMovieTrailers';
const CHANNEL_URL = `https://www.youtube.com/${CHANNEL_HANDLE}`;
const CHANNEL_VIDEOS_URL = `${CHANNEL_URL}/videos`;
const DEFAULT_CHANNEL_ID = 'UCWJ5MfdQZ6jXbF5gYuSAf5Q';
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

const cache: CacheState = {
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

function isNonTrailerVideo(rawTitle: string): boolean {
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
    /\bgameplay\b/i,
  ];
  return excludedPatterns.some((re) => re.test(rawTitle));
}

function getTrailerPriorityScore(rawTitle: string): number {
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

interface ParsedTitleInfo {
  movieTitle: string;
  canonicalKey: string;
  trailerType: string;
  releaseYear: number | null;
  cast: string[];
  format: MediaFormat;
}

function parseIgnTitle(rawTitle: string): ParsedTitleInfo {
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
    movieTitle,
    canonicalKey: canonicalBase || movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, ''),
    trailerType,
    releaseYear,
    cast,
    format: isSeries ? 'Series' : 'Movie',
  };
}

interface ExtractedReleaseInfo {
  releaseDate: string;
  releaseDateIso: string | null;
  releaseYear: number | null;
  isReleasedHint: boolean | null;
}

const RELEASE_CONTEXT_RE =
  /\b(in theaters|opens|arrives|premieres|debuts|releases|will release|releasing|streaming|streams|available|hits theaters|comes to|coming to|on digital|on demand|vod|blu-ray|4k uhd|dvd|exclusively on|only in|netflix|hbo|max|prime video|apple tv|disney|hulu|peacock|paramount|shudder|mubi|returning to theaters|select theaters|nationwide|everywhere)\b/i;

const NOW_RELEASED_RE =
  /\b(now playing|in theaters now|out now|available now|streaming now|watch now|on demand now|on digital now|playing in theaters now|now streaming|now available)\b/i;

const UPCOMING_HINT_RE =
  /\b(upcoming|coming soon|coming to theaters|in theaters soon|arriving soon|premieres soon|soon in theaters)\b/i;

function parseDateFromText(
  text: string,
  fallbackYear: number | null,
  publishedDate: Date | null,
): {label: string; iso: string; year: number} | null {
  const monthPat =
    '(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\\.?';

  // 1. Month Day, Year (e.g., "December 18th 2026", "February 5, 2027", "Oct 16, 2026")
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

  // 3. Month Day without explicit year (e.g., "in theaters on December 18.")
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
        // If trailer published in Oct-Dec and release month is Jan-May, assume next year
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

  // 5. Season + Year (e.g., "Summer 2027", "Fall 2026")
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

  return null;
}

function extractReleaseInfo(
  description: string,
  titleReleaseYear: number | null,
  publishedAt: string | null,
): ExtractedReleaseInfo {
  const pubDate = publishedAt ? new Date(publishedAt) : null;
  const validPubDate = pubDate && !Number.isNaN(pubDate.getTime()) ? pubDate : null;

  const isNowPlaying = NOW_RELEASED_RE.test(description);
  const isUpcomingHint = !isNowPlaying && UPCOMING_HINT_RE.test(description);

  if (description) {
    // Split into sentences and inspect release-related sentences first (from last sentence backwards, where IGN usually puts the release date)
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

    // Fallback: scan full description for a full Month Day, Year date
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

  // If description explicitly says "Now playing / Streaming now / Available now" without a specific date, use publish date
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
      releaseDate: `${MONTH_NAMES[month]} ${year}`,
      releaseDateIso: isNowPlaying ? toIsoDate(year, month, validPubDate.getUTCDate()) : null,
      releaseYear: year,
      isReleasedHint: isNowPlaying ? true : isUpcomingHint ? false : null,
    };
  }

  return {
    releaseDate: String(currentYear),
    releaseDateIso: null,
    releaseYear: currentYear,
    isReleasedHint: isNowPlaying ? true : isUpcomingHint ? false : null,
  };
}

function classifyGenre(movieTitle: string, rawTitle: string, description: string): string {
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

async function fetchRssMetadata(channelId: string): Promise<Map<string, VideoDetailMeta>> {
  const map = new Map<string, VideoDetailMeta>();
  if (!/^UC[A-Za-z0-9_-]{18,32}$/.test(channelId)) return map;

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
    if (!res.ok) return map;

    const xml = await res.text();
    const entries = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g);
    for (const match of entries) {
      const block = match[1];
      const id = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
      if (!id || !YOUTUBE_VIDEO_ID_RE.test(id)) continue;
      const publishedAt = block.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() || null;
      const rawDesc = block.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] || '';
      const description = decodeXmlEntities(rawDesc).replace(/\s+/g, ' ').trim();
      map.set(id, {publishedAt, description});
    }
  } catch {
    // Optional enrichment layer
  }

  return map;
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
  let cursor = 0;

  async function worker() {
    while (cursor < missingIds.length) {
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

async function fetchLiveIgnTrailers(): Promise<TrailersResponse> {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const pageRes = await fetch(CHANNEL_VIDEOS_URL, {headers, signal: controller.signal});
  clearTimeout(timeout);

  if (!pageRes.ok) {
    throw new Error(`YouTube channel request returned HTTP ${pageRes.status}`);
  }

  const html = await pageRes.text();
  const apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || '';
  const clientVersion = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] || '2.20261123.08.00';
  const dataMatch = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
  if (!dataMatch) {
    throw new Error('Could not parse YouTube channel catalog payload.');
  }

  const ytData = JSON.parse(dataMatch[1]);
  const channelId: string =
    ytData?.metadata?.channelMetadataRenderer?.externalId || DEFAULT_CHANNEL_ID;
  const channelName: string =
    ytData?.metadata?.channelMetadataRenderer?.title || 'IGN Movie Trailers';

  const tabs: any[] = ytData?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
  const videosTab =
    tabs.find((t) => t?.tabRenderer?.selected && t?.tabRenderer?.content?.richGridRenderer) ||
    tabs.find((t) => t?.tabRenderer?.content?.richGridRenderer);
  const initialContents: unknown[] = videosTab?.tabRenderer?.content?.richGridRenderer?.contents || [];

  const rawVideos: RawVideo[] = [];
  let continuationToken = extractItemsFromContainerList(initialContents, rawVideos);

  const rssPromise = fetchRssMetadata(channelId);

  // Fetch up to 6 continuation pages (~210 recent uploads) so both Released and Upcoming catalogs are rich
  const MAX_CONTINUATION_PAGES = 6;
  for (let page = 0; page < MAX_CONTINUATION_PAGES && continuationToken && apiKey; page++) {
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

  // First pass: filter to official trailers and deduplicate to 1 per movie before fetching descriptions
  interface DedupEntry {
    raw: RawVideo;
    parsed: ParsedTitleInfo;
    priorityScore: number;
    viewCount: number;
    orderIndex: number;
  }

  const bestByMovie = new Map<string, DedupEntry>();
  const seenIds = new Set<string>();

  for (const raw of rawVideos) {
    if (seenIds.has(raw.id)) continue;
    seenIds.add(raw.id);

    if (isNonTrailerVideo(raw.rawTitle)) continue;

    const parsed = parseIgnTitle(raw.rawTitle);
    if (!parsed.movieTitle || parsed.movieTitle.length < 2) continue;

    const priorityScore = getTrailerPriorityScore(raw.rawTitle);
    const viewCount = parseViewCount(raw.viewsText);
    const existing = bestByMovie.get(parsed.canonicalKey);

    if (!existing) {
      bestByMovie.set(parsed.canonicalKey, {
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
        bestByMovie.set(parsed.canonicalKey, {
          raw,
          parsed,
          priorityScore,
          viewCount,
          orderIndex: Math.min(existing.orderIndex, raw.orderIndex),
        });
      }
    }
  }

  const deduped = Array.from(bestByMovie.values()).sort((a, b) => a.orderIndex - b.orderIndex);

  // Merge RSS metadata and enrich all deduplicated official trailers with exact descriptions & release dates
  const detailMap = await rssPromise;
  await enrichVideoDetails(
    deduped.map((entry) => entry.raw.id),
    apiKey,
    clientVersion,
    detailMap,
  );

  const trailers: TrailerItem[] = deduped.map(({raw, parsed, viewCount}) => {
    const detail = detailMap.get(raw.id);
    const description = detail?.description || '';
    const publishedAt = detail?.publishedAt || null;
    const category = classifyGenre(parsed.movieTitle, raw.rawTitle, description);
    const release = extractReleaseInfo(description, parsed.releaseYear, publishedAt);

    return {
      id: raw.id,
      title: parsed.movieTitle,
      rawTitle: raw.rawTitle,
      trailerType: parsed.trailerType,
      category,
      format: parsed.format,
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
    channelHandle: CHANNEL_HANDLE,
    channelUrl: CHANNEL_URL,
    fetchedAt: new Date().toISOString(),
    totalScanned: rawVideos.length,
    totalOfficialTrailers: trailers.length,
    genres,
    trailers,
  };
}

async function getTrailers(forceRefresh: boolean): Promise<TrailersResponse> {
  const now = Date.now();
  const isFresh = cache.data !== null && now - cache.fetchedAtMs < CACHE_TTL_MS;
  const withinCooldown = cache.data !== null && now - cache.fetchedAtMs < REFRESH_COOLDOWN_MS;

  if (!forceRefresh && isFresh && cache.data) {
    return cache.data;
  }
  if (forceRefresh && withinCooldown && cache.data) {
    return cache.data;
  }

  if (!cache.inFlight) {
    cache.inFlight = fetchLiveIgnTrailers()
      .then((result) => {
        cache.data = result;
        cache.fetchedAtMs = Date.now();
        return result;
      })
      .finally(() => {
        cache.inFlight = null;
      });
  }

  try {
    return await cache.inFlight;
  } catch (err) {
    if (cache.data) {
      return cache.data;
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');

  app.get('/api/trailers', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const data = await getTrailers(forceRefresh);
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json(data);
    } catch (error) {
      console.error('Failed to fetch IGN Movie Trailers:', error);
      res.status(502).json({
        error: 'Unable to load trailers from IGN Movie Trailers right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TrailerPark running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
