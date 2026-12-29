export type RoomStatus = 'waiting' | 'scheduled' | 'published' | 'failed';
export type Verdict = '' | 'good' | 'change';

export interface RoomForecast { low: number; high: number; by: 'category' | 'account' | 'platform'; posts: number; best: number; /** Worked out after the post went out. */ after: boolean }

export interface RoomPost {
  id: string; brand: string; platform: string; handle: string; status: RoomStatus; at: string;
  title: string | null; caption: string; media: string[]; group: string | null; wide: boolean; seconds: number | null;
  category: string; pinComment: string | null; pinned: boolean; url: string | null; problem: string | null;
  verdict: Verdict; note: string;
  views: number | null; likes: number | null; firstDay: number | null; measuredAt: string | null; forecast: RoomForecast | null;
}

export interface RoomHint {
  id: string; brand: string | null; kind: 'word' | 'trend' | 'avoid' | 'idea'; foundOn: string;
  body: { phrase?: string; seen?: number; fits?: string; use?: string; why?: string; links?: string[]; idea?: string; opens?: string };
  used?: number; fitIds?: string[];
}

export interface RoomData { posts: RoomPost[]; hints: RoomHint[]; timeZone: string; now: string; syncedAt: string | null }
