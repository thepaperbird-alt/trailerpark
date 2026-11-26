export type MediaFormat = 'Movie' | 'Series';

export type NavSection = 'released' | 'upcoming' | 'movies' | 'series';

export interface TrailerItem {
  id: string;
  title: string;
  rawTitle: string;
  trailerType: string;
  category: string;
  format: MediaFormat;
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
