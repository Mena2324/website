export type BuiltinSectionId = 'uni' | 'personal' | 'competitions' | 'classEvents' | 'motorbike' | 'archery';

export type SectionId = BuiltinSectionId | (string & {});

export type FilterSection = 'all' | 'uni' | 'personal' | 'competitions' | 'classEvents' | 'experience' | (string & {});

export type EntryState =
  | 'Starting'
  | 'In Progress'
  | 'Almost Finishing'
  | 'Completed'
  | 'On Hold'
  | "Didn't Continue"
  | 'Awarded'
  | 'Logged';

export type BandTheme = 'cream' | 'navy' | 'lavender' | 'cobalt';

export type SiteTheme = 'day' | 'night';

export type AppView = 'portfolio' | 'admin';

export interface OwnerProfile {
  jobTitle: string;
  phone: string;
  email: string;
  aboutMe: string;
}

export interface HeroFraming {
  heightPx: number;
  zoom: number;
  posX: number;
  posY: number;
  fit: 'cover' | 'contain';
  align: 'left' | 'center' | 'right';
  showHeroText: boolean;
  heroTitle: string;
  heroSubtitle: string;
}

export interface PosterFraming {
  zoom: number;
  posX: number;
  posY: number;
  fit: 'cover' | 'contain';
}

export interface CustomSection {
  id: string;
  title: string;
  subtitle: string;
  colorHex: string;
  layout: 'grid' | 'horizontal';
  stickerKey: BuiltinSectionId;
  customStickerDataUrl?: string;
  customStickerLabel?: string;
}

export interface FolioComment {
  id?: string;
  author: string;
  date: string;
  text: string;
  unread?: boolean;
  ownerReply?: string;
}

export type ResourceLinkKind = 'github' | 'docs' | 'demo' | 'dataset' | 'video' | 'link';

export interface FolioResourceLink {
  id: string;
  label: string;
  url: string;
  kind?: ResourceLinkKind;
}

export interface FolioMediaBranch {
  id: string;
  branchTitle: string;
  dateLabel: string;
  state?: EntryState;
  notes: string;
  certificateImage?: string;
  galleryImages?: string[];
  youtubeUrl?: string;
  resources?: FolioResourceLink[];
  rating?: number;
  rateNote?: string;
  skillsNeeded?: string[];
  skillsLearned?: string[];
  problem?: string;
  solution?: string;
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
  posterFraming?: PosterFraming;
  certificateImage?: string;
  galleryImages?: string[];
  branches?: FolioMediaBranch[];
  youtubeUrl: string;
  githubUrl?: string;
  resources?: FolioResourceLink[];
  describe: string;
  problem: string;
  solution: string;
  skillsNeeded?: string[];
  skillsLearned?: string[];
  comments: FolioComment[];
}

export interface NewEntryPayload {
  title: string;
  section: SectionId;
  period: string;
  state?: EntryState;
  poster: string;
  posterFraming?: PosterFraming;
  certificateImage?: string;
  galleryImages?: string[];
  branches?: FolioMediaBranch[];
  youtubeUrl: string;
  githubUrl?: string;
  resources?: FolioResourceLink[];
  describe: string;
  problem?: string;
  solution?: string;
  skillsNeeded?: string[];
  skillsLearned?: string[];
  rating?: number;
  rateNote?: string;
}

export interface PortfolioBackup {
  version: number;
  exportedAt: string;
  entries: FolioEntry[];
  skills: string[];
  neededSkillsPool?: string[];
  learnedSkillsPool?: string[];
  siteTheme: SiteTheme;
  heroImage: string;
  heroFraming: HeroFraming;
  customSections: CustomSection[];
  sectionColors: Partial<Record<BuiltinSectionId, string>>;
  profile: OwnerProfile;
}
