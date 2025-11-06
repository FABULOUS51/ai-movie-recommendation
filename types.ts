
export interface Movie {
  id: string;
  title: string;
  year: number;
  description: string;
  genre: string;
  posterUrl?: string;
}

export enum View {
  BROWSE = 'BROWSE',
  AI_RECOMMENDER = 'AI_RECOMMENDER',
  WATCHED = 'WATCHED',
  SEARCH = 'SEARCH',
}
