export type SectionId = 'uni' | 'personal' | 'competitions' | 'motorbike' | 'archery';

export type FilterSection = 'all' | 'uni' | 'personal' | 'competitions' | 'experience';

export type EntryState = 'Completed' | 'In Progress' | 'Awarded' | 'Logged';

export type BandTheme = 'cream' | 'navy' | 'lavender' | 'cobalt';

export type AppView = 'portfolio' | 'admin';

export interface FolioComment {
  id?: string;
  author: string;
  date: string;
  text: string;
  unread?: boolean;
  ownerReply?: string;
}

export interface FolioEntry {
  id: string;
  section: SectionId;
  categoryLabel: string;
  title: string;
  period: string;
  year: string;
  state: EntryState;
  rating: number;
  rateNote: string;
  poster: string;
  youtubeUrl: string;
  describe: string;
  problem: string;
  solution: string;
  comments: FolioComment[];
}

export interface NewEntryPayload {
  title: string;
  section: SectionId;
  period: string;
  state?: EntryState;
  poster: string;
  youtubeUrl: string;
  describe: string;
  rateNote?: string;
}
