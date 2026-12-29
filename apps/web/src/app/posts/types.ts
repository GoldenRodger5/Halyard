export type RoomStatus = 'waiting' | 'scheduled' | 'published' | 'failed';
export type Verdict = '' | 'good' | 'change';

export interface RoomForecast {
  likely: number; low: number; high: number; reason: string | null; /** Worked out after the post went out. */ after: boolean;
  basis: { by?: 'like' | 'account' | 'single' | 'platform'; like?: number[]; usual?: number; jump?: { posts: number; of: number; least: number } | null };
}

export interface RoomPost {
  id: string; brand: string; platform: string; handle: string; status: RoomStatus; at: string;
  title: string | null; caption: string; media: string[]; group: string | null; wide: boolean; seconds: number | null;
  category: string; pinComment: string | null; pinned: boolean; url: string | null; problem: string | null;
  verdict: Verdict; note: string;
  /** `atLeast`: read from Instagram's public page, which shows fewer views than Instagram reports later. */
  views: number | null; atLeast: boolean; likes: number | null; firstDay: number | null; measuredAt: string | null; forecast: RoomForecast | null;
}

export interface RoomHint {
  id: string; brand: string | null; kind: 'word' | 'trend' | 'avoid' | 'idea'; foundOn: string;
  body: { phrase?: string; seen?: number; fits?: string; use?: string; why?: string; links?: string[]; idea?: string; opens?: string };
  used?: number; fitIds?: string[];
}

export interface RoomData { posts: RoomPost[]; hints: RoomHint[]; timeZone: string; now: string; syncedAt: string | null }
