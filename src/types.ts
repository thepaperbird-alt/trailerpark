export type MediaFormat = 'Movie' | 'Series' | 'Game' | 'Product';

export type NavSection = 'released' | 'upcoming' | 'movies' | 'series' | 'games' | 'products';

export type GameReleaseFilter = 'all' | 'released' | 'unreleased';

export type GamePlatformFilter = 'xbox' | 'all';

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
