import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type FieldValue,
} from 'firebase/firestore';
import {
  DEFAULT_POSTER_FALLBACK,
  DEFAULT_SKILLS,
  ENTRY_STATE_OPTIONS,
  HERO_BANNER_IMAGE,
  INITIAL_ENTRIES,
  SECTION_LABELS,
} from '../data/initialEntries';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogleAccount,
  signOutFirebase,
} from '../firebase';
import type {
  AppView,
  BuiltinSectionId,
  CustomSection,
  EntryState,
  FolioComment,
  FolioEntry,
  FolioMediaBranch,
  FolioResourceLink,
  HeroFraming,
  NewEntryPayload,
  OwnerProfile,
  PortfolioBackup,
  PosterFraming,
  ResourceLinkKind,
  SectionId,
  SiteTheme,
} from '../types/folio';
import { compressDataUrlIfNeeded } from '../utils/imageUpload';

const ENTRIES_STORAGE_KEY = 'atelier_folio_entries_v2';
const SKILLS_STORAGE_KEY = 'atelier_folio_skills_v1';
const NEEDED_SKILLS_POOL_KEY = 'atelier_folio_needed_skills_v1';
const LEARNED_SKILLS_POOL_KEY = 'atelier_folio_learned_skills_v1';
const OWNER_UNLOCK_KEY = 'atelier_folio_owner_unlocked_v2';
const THEME_STORAGE_KEY = 'atelier_folio_theme_v1';
const HERO_IMAGE_STORAGE_KEY = 'atelier_folio_hero_image_v1';
const HERO_FRAMING_STORAGE_KEY = 'atelier_folio_hero_framing_v1';
const CUSTOM_SECTIONS_STORAGE_KEY = 'atelier_folio_custom_sections_v1';
const SECTION_COLORS_STORAGE_KEY = 'atelier_folio_section_colors_v1';
const PROFILE_STORAGE_KEY = 'atelier_folio_profile_v1';

const BUILTIN_SECTION_IDS: BuiltinSectionId[] = [
  'uni',
  'personal',
  'competitions',
  'classEvents',
  'motorbike',
  'archery',
];

export const DEFAULT_BUILTIN_SECTION_COLORS: Record<BuiltinSectionId, string> = {
  uni: '#00105B',
  personal: '#C9B5E0',
  competitions: '#005A9C',
  classEvents: '#4338CA',
  motorbike: '#8B1E2B',
  archery: '#0F5E4D',
};

export const DEFAULT_HERO_FRAMING: HeroFraming = {
  heightPx: 460,
  zoom: 1,
  posX: 50,
  posY: 25,
  fit: 'contain',
  align: 'center',
  showHeroText: false,
  heroTitle: 'MENATALLA ZAKY',
  heroSubtitle: 'Robotics · Embedded Systems · Creative Engineering',
};

export const DEFAULT_POSTER_FRAMING: PosterFraming = {
  zoom: 1,
  posX: 50,
  posY: 50,
  fit: 'cover',
};

export const DEFAULT_OWNER_PROFILE: OwnerProfile = {
  jobTitle: 'Mechatronics & Embedded Systems Engineer',
  phone: '+20 100 000 0000',
  email: 'menazaki012@gmail.com',
  aboutMe:
    'B.Eng. Mechatronics & Embedded Systems — Faculty of Engineering. A living archive of autonomous robotics, FPGA signal processing, late-night prototypes, competitions, and life outside the lab.',
};

export const OWNER_PIN = '2149';

export interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}

interface FolioContextValue {
  entries: FolioEntry[];
  skills: string[];
  neededSkillsPool: string[];
  learnedSkillsPool: string[];
  siteTheme: SiteTheme;
  heroImage: string;
  heroFraming: HeroFraming;
  customSections: CustomSection[];
  sectionColors: Partial<Record<BuiltinSectionId, string>>;
  profile: OwnerProfile;
  isOwnerUnlocked: boolean;
  authReady: boolean;
  authUser: AuthUserSummary | null;
  isCloudAdmin: boolean;
  cloudInitialized: boolean;
  cloudSyncBusy: boolean;
  cloudSyncError: string | null;
  signInOwnerWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  publishLocalStateToCloud: () => Promise<{ ok: boolean; message: string }>;
  subscribeEntryComments: (entryId: string) => () => void;
  loadAllCommentsForAdmin: () => Promise<void>;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  setSiteTheme: (theme: SiteTheme) => void;
  setHeroImage: (url: string) => void;
  resetHeroImage: () => void;
  updateHeroFraming: (updates: Partial<HeroFraming>) => void;
  resetHeroFraming: () => void;
  updateProfile: (updates: Partial<OwnerProfile>) => void;
  addCustomSection: (payload: Omit<CustomSection, 'id'>) => CustomSection;
  updateCustomSection: (id: string, updates: Partial<Omit<CustomSection, 'id'>>) => void;
  removeCustomSection: (id: string) => void;
  updateSectionColor: (sectionId: BuiltinSectionId, hex: string) => void;
  resetSectionColors: () => void;
  getSectionLabel: (sectionId: string) => string;
  unlockOwner: (pin: string) => boolean;
  lockOwner: () => void;
  addEntry: (payload: NewEntryPayload, sourceLabel?: string) => FolioEntry;
  updateEntryMedia: (
    id: string,
    updates: {
      title?: string;
      period?: string;
      section?: SectionId;
      state?: EntryState;
      poster: string;
      posterFraming?: PosterFraming;
      certificateImage?: string;
      galleryImages?: string[];
      youtubeUrl: string;
      githubUrl?: string;
      resources?: FolioResourceLink[];
      describe?: string;
      problem?: string;
      solution?: string;
      skillsNeeded?: string[];
      skillsLearned?: string[];
      rating?: number;
      rateNote?: string;
    },
  ) => void;
  updateEntryPosterFraming: (id: string, updates: Partial<PosterFraming>) => void;
  updateEntryState: (id: string, state: EntryState) => void;
  removeEntry: (id: string) => void;
  addEntryBranch: (entryId: string, branch: Omit<FolioMediaBranch, 'id'>) => void;
  updateEntryBranch: (
    entryId: string,
    branchId: string,
    updates: Partial<Omit<FolioMediaBranch, 'id'>>,
  ) => void;
  removeEntryBranch: (entryId: string, branchId: string) => void;
  addComment: (entryId: string, author: string, text: string) => Promise<void>;
  markCommentRead: (entryId: string, commentIdx: number) => void;
  markAllCommentsRead: () => void;
  replyToComment: (entryId: string, commentIdx: number, replyText: string) => void;
  addSkill: (skill: string) => boolean;
  updateSkill: (index: number, nextSkill: string) => boolean;
  removeSkill: (index: number) => void;
  addNeededSkills: (skillsToAdd: string[]) => void;
  removeNeededSkill: (skill: string) => void;
  addLearnedSkills: (skillsToAdd: string[]) => void;
  removeLearnedSkill: (skill: string) => void;
  storageQuotaExceeded: boolean;
  exportPortfolioBackup: () => PortfolioBackup;
  importPortfolioBackup: (rawData: unknown) => { ok: boolean; message: string; entriesCount?: number };
}

const FolioContext = createContext<FolioContextValue | null>(null);

function sanitizeFirestoreId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function normalizeRating(value: unknown, fallback = 4.5): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  const clamped = Math.min(5, Math.max(0.5, value));
  return Math.round(clamped * 2) / 2;
}

function normalizeSkillTags(list: unknown, maxItems = 30): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  list.forEach((raw) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim().slice(0, 80);
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key) && result.length < maxItems) {
      seen.add(key);
      result.push(trimmed);
    }
  });
  return result;
}

function normalizeGalleryImages(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  list.forEach((raw) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed) || result.length >= 20) return;
    seen.add(trimmed);
    result.push(trimmed);
  });
  return result;
}

const VALID_RESOURCE_KINDS = new Set<ResourceLinkKind>(['github', 'docs', 'demo', 'dataset', 'video', 'link']);

function normalizeResources(list: unknown): FolioResourceLink[] {
  if (!Array.isArray(list)) return [];
  const result: FolioResourceLink[] = [];
  list.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object' || result.length >= 20) return;
    const item = raw as Record<string, unknown>;
    const rawUrl = typeof item.url === 'string' ? item.url.trim() : '';
    if (!rawUrl) return;
    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const label =
      typeof item.label === 'string' && item.label.trim() ? item.label.trim() : 'Resource Link';
    const kind =
      typeof item.kind === 'string' && VALID_RESOURCE_KINDS.has(item.kind as ResourceLinkKind)
        ? (item.kind as ResourceLinkKind)
        : 'link';
    const id =
      typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `res-${Date.now()}-${idx}`;
    result.push({ id, label, url, kind });
  });
  return result;
}

const VALID_ENTRY_STATES = new Set<EntryState>(ENTRY_STATE_OPTIONS);

function normalizeEntryState(value: unknown, fallback: EntryState = 'Completed'): EntryState {
  if (typeof value === 'string' && VALID_ENTRY_STATES.has(value as EntryState)) {
    return value as EntryState;
  }
  return fallback;
}

function normalizeBranches(list: unknown): FolioMediaBranch[] {
  if (!Array.isArray(list)) return [];
  const result: FolioMediaBranch[] = [];
  list.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object' || result.length >= 30) return;
    const b = raw as Record<string, unknown>;
    result.push({
      id: typeof b.id === 'string' && b.id.trim() ? b.id.trim() : `branch-${Date.now()}-${idx}`,
      branchTitle: typeof b.branchTitle === 'string' && b.branchTitle.trim() ? b.branchTitle.trim() : 'Project Update',
      dateLabel: typeof b.dateLabel === 'string' && b.dateLabel.trim() ? b.dateLabel.trim() : 'Update',
      state: normalizeEntryState(b.state, 'Completed'),
      notes: typeof b.notes === 'string' ? b.notes : '',
      certificateImage: typeof b.certificateImage === 'string' ? b.certificateImage : '',
      galleryImages: normalizeGalleryImages(b.galleryImages),
      youtubeUrl: typeof b.youtubeUrl === 'string' ? b.youtubeUrl : '',
      resources: normalizeResources(b.resources),
      rating: typeof b.rating === 'number' ? normalizeRating(b.rating, 4.5) : undefined,
      rateNote: typeof b.rateNote === 'string' ? b.rateNote.trim() : '',
      skillsNeeded: normalizeSkillTags(b.skillsNeeded),
      skillsLearned: normalizeSkillTags(b.skillsLearned),
      problem: typeof b.problem === 'string' ? b.problem.trim() : '',
      solution: typeof b.solution === 'string' ? b.solution.trim() : '',
    });
  });
  return result;
}

function normalizePosterFraming(value: unknown): PosterFraming | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const f = value as Record<string, unknown>;
  const zoom =
    typeof f.zoom === 'number' && !Number.isNaN(f.zoom)
      ? Math.round(Math.min(2.5, Math.max(0.5, f.zoom)) * 100) / 100
      : DEFAULT_POSTER_FRAMING.zoom;
  const posX =
    typeof f.posX === 'number' && !Number.isNaN(f.posX)
      ? Math.round(Math.min(100, Math.max(0, f.posX)))
      : DEFAULT_POSTER_FRAMING.posX;
  const posY =
    typeof f.posY === 'number' && !Number.isNaN(f.posY)
      ? Math.round(Math.min(100, Math.max(0, f.posY)))
      : DEFAULT_POSTER_FRAMING.posY;
  const fit = f.fit === 'contain' ? 'contain' : 'cover';
  return { zoom, posX, posY, fit };
}

function hydrateEntries(): FolioEntry[] {
  try {
    const saved = localStorage.getItem(ENTRIES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => ({
          ...item,
          state: normalizeEntryState(item.state, 'Completed'),
          posterFraming: normalizePosterFraming(item.posterFraming),
          certificateImage: typeof item.certificateImage === 'string' ? item.certificateImage : '',
          galleryImages: normalizeGalleryImages(item.galleryImages),
          branches: normalizeBranches(item.branches),
          githubUrl: typeof item.githubUrl === 'string' ? item.githubUrl : '',
          resources: normalizeResources(item.resources),
          skillsNeeded: normalizeSkillTags(item.skillsNeeded),
          skillsLearned: normalizeSkillTags(item.skillsLearned),
          comments: Array.isArray(item.comments) ? item.comments : [],
        }));
      }
    }
  } catch {
    // Fallback to initial entries when storage is unavailable
  }
  return INITIAL_ENTRIES;
}

function hydrateSkills(): string[] {
  try {
    const saved = localStorage.getItem(SKILLS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
      }
    }
  } catch {
    // Fallback to default skills
  }
  return DEFAULT_SKILLS;
}

function collectEntryNeededSkills(entries: FolioEntry[]): string[] {
  const raw: string[] = [];
  entries.forEach((entry) => {
    (entry.skillsNeeded || []).forEach((s) => raw.push(s));
    (entry.branches || []).forEach((branch) => {
      (branch.skillsNeeded || []).forEach((s) => raw.push(s));
    });
  });
  return normalizeSkillTags(raw, 100);
}

function collectEntryLearnedSkills(baseSkills: string[], entries: FolioEntry[]): string[] {
  const raw: string[] = [...baseSkills];
  entries.forEach((entry) => {
    (entry.skillsLearned || []).forEach((s) => raw.push(s));
    (entry.branches || []).forEach((branch) => {
      (branch.skillsLearned || []).forEach((s) => raw.push(s));
    });
  });
  return normalizeSkillTags(raw, 100);
}

function hydrateNeededSkillsPool(entries: FolioEntry[]): string[] {
  try {
    const saved = localStorage.getItem(NEEDED_SKILLS_POOL_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return normalizeSkillTags(parsed, 100);
      }
    }
  } catch {
    // Fallback to seeding from entries
  }
  return collectEntryNeededSkills(entries);
}

function hydrateLearnedSkillsPool(baseSkills: string[], entries: FolioEntry[]): string[] {
  try {
    const saved = localStorage.getItem(LEARNED_SKILLS_POOL_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return normalizeSkillTags(parsed, 100);
      }
    }
  } catch {
    // Fallback to seeding from skills & entries
  }
  return collectEntryLearnedSkills(baseSkills, entries);
}

function hydrateOwnerUnlocked(): boolean {
  try {
    localStorage.removeItem(OWNER_UNLOCK_KEY);
  } catch {
    // Ignore storage error
  }
  return false;
}

function hydrateTheme(): SiteTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'night' || saved === 'day') {
      return saved;
    }
  } catch {
    // Ignore storage error
  }
  return 'day';
}

function hydrateHeroImage(): string {
  try {
    const saved = localStorage.getItem(HERO_IMAGE_STORAGE_KEY);
    if (saved && saved.trim().length > 0) {
      return saved;
    }
  } catch {
    // Ignore storage error
  }
  return HERO_BANNER_IMAGE;
}

function hydrateCustomSections(): CustomSection[] {
  try {
    const saved = localStorage.getItem(CUSTOM_SECTIONS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (s): s is CustomSection =>
              Boolean(s && typeof s.id === 'string' && typeof s.title === 'string' && typeof s.colorHex === 'string'),
          )
          .map((s) => ({
            ...s,
            customStickerDataUrl:
              typeof s.customStickerDataUrl === 'string' && s.customStickerDataUrl.trim()
                ? s.customStickerDataUrl
                : undefined,
            customStickerLabel:
              typeof s.customStickerLabel === 'string' && s.customStickerLabel.trim()
                ? s.customStickerLabel.trim()
                : undefined,
          }));
      }
    }
  } catch {
    // Ignore storage error
  }
  return [];
}

function hydrateSectionColors(): Partial<Record<BuiltinSectionId, string>> {
  try {
    const saved = localStorage.getItem(SECTION_COLORS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const next: Partial<Record<BuiltinSectionId, string>> = {};
        BUILTIN_SECTION_IDS.forEach((key) => {
          if (typeof parsed[key] === 'string' && parsed[key].trim()) {
            next[key] = parsed[key].trim();
          }
        });
        return next;
      }
    }
  } catch {
    // Ignore storage error
  }
  return {};
}

function hydrateProfile(): OwnerProfile {
  try {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          jobTitle:
            typeof parsed.jobTitle === 'string' && parsed.jobTitle.trim()
              ? parsed.jobTitle
              : DEFAULT_OWNER_PROFILE.jobTitle,
          phone: typeof parsed.phone === 'string' ? parsed.phone : DEFAULT_OWNER_PROFILE.phone,
          email:
            typeof parsed.email === 'string' && parsed.email.trim()
              ? parsed.email
              : DEFAULT_OWNER_PROFILE.email,
          aboutMe:
            typeof parsed.aboutMe === 'string' && parsed.aboutMe.trim()
              ? parsed.aboutMe
              : DEFAULT_OWNER_PROFILE.aboutMe,
        };
      }
    }
  } catch {
    // Ignore storage error
  }
  return DEFAULT_OWNER_PROFILE;
}

function hydrateHeroFraming(): HeroFraming {
  try {
    const saved = localStorage.getItem(HERO_FRAMING_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          heightPx:
            typeof parsed.heightPx === 'number'
              ? Math.min(720, Math.max(220, parsed.heightPx))
              : DEFAULT_HERO_FRAMING.heightPx,
          zoom:
            typeof parsed.zoom === 'number'
              ? Math.min(2.8, Math.max(0.6, parsed.zoom))
              : DEFAULT_HERO_FRAMING.zoom,
          posX:
            typeof parsed.posX === 'number'
              ? Math.min(100, Math.max(0, parsed.posX))
              : DEFAULT_HERO_FRAMING.posX,
          posY:
            typeof parsed.posY === 'number'
              ? Math.min(100, Math.max(0, parsed.posY))
              : DEFAULT_HERO_FRAMING.posY,
          fit: parsed.fit === 'cover' ? 'cover' : 'contain',
          align:
            parsed.align === 'left' || parsed.align === 'right' || parsed.align === 'center'
              ? parsed.align
              : DEFAULT_HERO_FRAMING.align,
          showHeroText: Boolean(parsed.showHeroText),
          heroTitle:
            typeof parsed.heroTitle === 'string' ? parsed.heroTitle : DEFAULT_HERO_FRAMING.heroTitle,
          heroSubtitle:
            typeof parsed.heroSubtitle === 'string'
              ? parsed.heroSubtitle
              : DEFAULT_HERO_FRAMING.heroSubtitle,
        };
      }
    }
  } catch {
    // Ignore storage error
  }
  return DEFAULT_HERO_FRAMING;
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(val as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    });
    return out as T;
  }
  return val;
}

async function buildEntryFirestorePayload(
  entry: FolioEntry,
  isCreate: boolean,
): Promise<Record<string, unknown>> {
  const safeId = sanitizeFirestoreId(entry.id, 'entry');
  const poster = await compressDataUrlIfNeeded(entry.poster || DEFAULT_POSTER_FALLBACK, 330_000);
  const certificateImage = entry.certificateImage
    ? await compressDataUrlIfNeeded(entry.certificateImage, 330_000)
    : '';
  const galleryImages: string[] = [];
  for (const imgUrl of (entry.galleryImages || []).slice(0, 20)) {
    galleryImages.push(await compressDataUrlIfNeeded(imgUrl, 260_000));
  }

  const branches: FolioMediaBranch[] = [];
  for (const b of (entry.branches || []).slice(0, 30)) {
    const bCert = b.certificateImage ? await compressDataUrlIfNeeded(b.certificateImage, 220_000) : '';
    const bGallery: string[] = [];
    for (const bg of (b.galleryImages || []).slice(0, 8)) {
      bGallery.push(await compressDataUrlIfNeeded(bg, 160_000));
    }
    branches.push(
      stripUndefinedDeep({
        ...b,
        certificateImage: bCert,
        galleryImages: bGallery,
        resources: normalizeResources(b.resources),
        skillsNeeded: normalizeSkillTags(b.skillsNeeded),
        skillsLearned: normalizeSkillTags(b.skillsLearned),
      }),
    );
  }

  const payload: Record<string, unknown> = {
    section: (entry.section || 'personal').slice(0, 128),
    categoryLabel: (entry.categoryLabel || 'Project').slice(0, 100),
    title: (entry.title || 'Untitled Entry').slice(0, 180),
    period: (entry.period || 'Dec 2026').slice(0, 80),
    year: (entry.year || '2026').slice(0, 16),
    state: normalizeEntryState(entry.state, 'Completed'),
    rating: normalizeRating(entry.rating, 4.5),
    rateNote: (entry.rateNote || '').slice(0, 400),
    poster: poster.slice(0, 350_000),
    posterFraming: normalizePosterFraming(entry.posterFraming) || DEFAULT_POSTER_FRAMING,
    certificateImage: certificateImage.slice(0, 350_000),
    galleryImages,
    branches,
    youtubeUrl: (entry.youtubeUrl || '').slice(0, 300),
    githubUrl: (entry.githubUrl || '').slice(0, 300),
    resources: normalizeResources(entry.resources),
    describe: (entry.describe || '').slice(0, 4000),
    problem: (entry.problem || '').slice(0, 2000),
    solution: (entry.solution || '').slice(0, 2000),
    skillsNeeded: normalizeSkillTags(entry.skillsNeeded, 30),
    skillsLearned: normalizeSkillTags(entry.skillsLearned, 30),
    updatedAt: serverTimestamp() as FieldValue,
  };

  if (isCreate) {
    payload.id = safeId;
    payload.createdAt = serverTimestamp() as FieldValue;
  }

  return payload;
}

export function FolioProvider({ children }: { children: React.ReactNode }) {
  const [localEntries, setLocalEntries] = useState<FolioEntry[]>(hydrateEntries);
  const [cloudEntries, setCloudEntries] = useState<FolioEntry[] | null>(null);
  const [cloudCommentsByEntry, setCloudCommentsByEntry] = useState<Record<string, FolioComment[]>>({});
  const [cloudConfigLoaded, setCloudConfigLoaded] = useState(false);
  const [cloudHasEntries, setCloudHasEntries] = useState(false);

  const [skills, setSkills] = useState<string[]>(hydrateSkills);
  const [neededSkillsPool, setNeededSkillsPool] = useState<string[]>(() => hydrateNeededSkillsPool(localEntries));
  const [learnedSkillsPool, setLearnedSkillsPool] = useState<string[]>(() =>
    hydrateLearnedSkillsPool(skills, localEntries),
  );
  const [siteTheme, setSiteThemeState] = useState<SiteTheme>(hydrateTheme);
  const [heroImage, setHeroImageState] = useState<string>(hydrateHeroImage);
  const [heroFraming, setHeroFraming] = useState<HeroFraming>(hydrateHeroFraming);
  const [localCustomSections, setLocalCustomSections] = useState<CustomSection[]>(hydrateCustomSections);
  const [cloudCustomSections, setCloudCustomSections] = useState<CustomSection[] | null>(null);
  const [sectionColors, setSectionColors] = useState<Partial<Record<BuiltinSectionId, string>>>(hydrateSectionColors);
  const [profile, setProfile] = useState<OwnerProfile>(hydrateProfile);

  const [pinUnlocked, setPinUnlocked] = useState<boolean>(hydrateOwnerUnlocked);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [cloudSyncBusy, setCloudSyncBusy] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [storageQuotaExceeded, setStorageQuotaExceeded] = useState<boolean>(false);

  const [activeView, setActiveViewState] = useState<AppView>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      return 'admin';
    }
    return 'portfolio';
  });

  const isCloudAdmin = Boolean(
    authUser && authUser.emailVerified && authUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );
  const isOwnerUnlocked = isCloudAdmin || pinUnlocked;
  const cloudInitialized = cloudConfigLoaded || cloudHasEntries;

  const customSections = useMemo(
    () => (cloudInitialized && cloudCustomSections ? cloudCustomSections : localCustomSections),
    [cloudInitialized, cloudCustomSections, localCustomSections],
  );

  const entries = useMemo(() => {
    const base = cloudInitialized && cloudEntries ? cloudEntries : localEntries;
    return base.map((entry) => {
      const cloudComments = cloudCommentsByEntry[entry.id];
      if (!cloudComments) return entry;
      return {
        ...entry,
        comments: cloudComments,
      };
    });
  }, [cloudInitialized, cloudEntries, localEntries, cloudCommentsByEntry]);

  // Refs for debounced Firestore config & framing sync
  const configDebounceRef = useRef<number | null>(null);
  const framingDebounceMapRef = useRef<Record<string, number>>({});
  const cloudEntryIdsRef = useRef<Set<string>>(new Set());

  const latestConfigRef = useRef({
    siteTheme,
    heroImage,
    heroFraming,
    sectionColors,
    skills,
    neededSkillsPool,
    learnedSkillsPool,
    profile,
  });

  useEffect(() => {
    latestConfigRef.current = {
      siteTheme,
      heroImage,
      heroFraming,
      sectionColors,
      skills,
      neededSkillsPool,
      learnedSkillsPool,
      profile,
    };
  }, [siteTheme, heroImage, heroFraming, sectionColors, skills, neededSkillsPool, learnedSkillsPool, profile]);

  const flushPublicConfigToCloud = useCallback(async () => {
    if (!isCloudAdmin) return;
    const snap = latestConfigRef.current;
    const path = 'portfolioConfig/public';
    try {
      const compressedHero = await compressDataUrlIfNeeded(snap.heroImage || HERO_BANNER_IMAGE, 420_000);
      const cleanColors: Record<string, string> = {};
      BUILTIN_SECTION_IDS.forEach((id) => {
        const val = snap.sectionColors[id];
        if (typeof val === 'string' && val.trim()) {
          cleanColors[id] = val.trim();
        }
      });

      await setDoc(doc(db, 'portfolioConfig', 'public'), {
        siteTheme: snap.siteTheme,
        heroImage: compressedHero.slice(0, 450_000),
        heroFraming: {
          heightPx: snap.heroFraming.heightPx,
          zoom: snap.heroFraming.zoom,
          posX: snap.heroFraming.posX,
          posY: snap.heroFraming.posY,
          fit: snap.heroFraming.fit,
          align: snap.heroFraming.align,
          showHeroText: Boolean(snap.heroFraming.showHeroText),
          heroTitle: (snap.heroFraming.heroTitle || '').slice(0, 140),
          heroSubtitle: (snap.heroFraming.heroSubtitle || '').slice(0, 240),
        },
        sectionColors: cleanColors,
        skills: normalizeSkillTags(snap.skills, 50),
        neededSkillsPool: normalizeSkillTags(snap.neededSkillsPool, 100),
        learnedSkillsPool: normalizeSkillTags(snap.learnedSkillsPool, 100),
        jobTitle: (snap.profile.jobTitle || '').slice(0, 140),
        aboutMe: (snap.profile.aboutMe || '').slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
      setCloudSyncError(null);
    } catch (error) {
      setCloudSyncError(error instanceof Error ? error.message : 'Failed to sync settings to cloud.');
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [isCloudAdmin]);

  const schedulePublicConfigSync = useCallback(() => {
    if (!isCloudAdmin || !cloudInitialized) return;
    if (configDebounceRef.current) {
      window.clearTimeout(configDebounceRef.current);
    }
    configDebounceRef.current = window.setTimeout(() => {
      configDebounceRef.current = null;
      void flushPublicConfigToCloud();
    }, 1000);
  }, [isCloudAdmin, cloudInitialized, flushPublicConfigToCloud]);

  const flushOwnerPrivateToCloud = useCallback(
    async (nextEmail: string, nextPhone: string) => {
      if (!isCloudAdmin) return;
      const path = 'portfolioConfig/ownerPrivate';
      try {
        await setDoc(doc(db, 'portfolioConfig', 'ownerPrivate'), {
          email: nextEmail.slice(0, 160),
          phone: nextPhone.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [isCloudAdmin],
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user: User | null) => {
      if (user) {
        setAuthUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          emailVerified: user.emailVerified,
        });
      } else {
        setAuthUser(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load isolated private contact info only when verified admin signs in
  useEffect(() => {
    if (!authReady || !isCloudAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'portfolioConfig', 'ownerPrivate'));
        if (!cancelled && snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          setProfile((prev) => ({
            ...prev,
            email: typeof data.email === 'string' && data.email.trim() ? data.email : prev.email,
            phone: typeof data.phone === 'string' ? data.phone : prev.phone,
          }));
        }
      } catch {
        // Ignore if not yet initialized
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, isCloudAdmin]);

  // Live Firestore subscriptions (public portfolio config, custom sections, entries)
  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, 'portfolioConfig', 'public'),
      (snapshot) => {
        if (!snapshot.exists()) {
          setCloudConfigLoaded(false);
          return;
        }
        const d = snapshot.data() as Record<string, unknown>;
        setCloudConfigLoaded(true);
        if (d.siteTheme === 'day' || d.siteTheme === 'night') {
          setSiteThemeState(d.siteTheme);
        }
        if (typeof d.heroImage === 'string' && d.heroImage.trim()) {
          setHeroImageState(d.heroImage);
        }
        if (d.heroFraming && typeof d.heroFraming === 'object') {
          const hf = d.heroFraming as Record<string, unknown>;
          setHeroFraming({
            heightPx:
              typeof hf.heightPx === 'number'
                ? Math.min(720, Math.max(220, hf.heightPx))
                : DEFAULT_HERO_FRAMING.heightPx,
            zoom:
              typeof hf.zoom === 'number'
                ? Math.min(2.8, Math.max(0.6, hf.zoom))
                : DEFAULT_HERO_FRAMING.zoom,
            posX:
              typeof hf.posX === 'number' ? Math.min(100, Math.max(0, hf.posX)) : DEFAULT_HERO_FRAMING.posX,
            posY:
              typeof hf.posY === 'number' ? Math.min(100, Math.max(0, hf.posY)) : DEFAULT_HERO_FRAMING.posY,
            fit: hf.fit === 'cover' ? 'cover' : 'contain',
            align: hf.align === 'left' || hf.align === 'right' || hf.align === 'center' ? hf.align : 'center',
            showHeroText: Boolean(hf.showHeroText),
            heroTitle: typeof hf.heroTitle === 'string' ? hf.heroTitle : DEFAULT_HERO_FRAMING.heroTitle,
            heroSubtitle:
              typeof hf.heroSubtitle === 'string' ? hf.heroSubtitle : DEFAULT_HERO_FRAMING.heroSubtitle,
          });
        }
        if (d.sectionColors && typeof d.sectionColors === 'object') {
          const sc = d.sectionColors as Record<string, unknown>;
          const nextColors: Partial<Record<BuiltinSectionId, string>> = {};
          BUILTIN_SECTION_IDS.forEach((key) => {
            if (typeof sc[key] === 'string' && sc[key].trim()) {
              nextColors[key] = (sc[key] as string).trim();
            }
          });
          setSectionColors(nextColors);
        }
        if (Array.isArray(d.skills)) {
          setSkills(normalizeSkillTags(d.skills, 50));
        }
        if (Array.isArray(d.neededSkillsPool)) {
          setNeededSkillsPool(normalizeSkillTags(d.neededSkillsPool, 100));
        }
        if (Array.isArray(d.learnedSkillsPool)) {
          setLearnedSkillsPool(normalizeSkillTags(d.learnedSkillsPool, 100));
        }
        setProfile((prev) => ({
          ...prev,
          jobTitle:
            typeof d.jobTitle === 'string' && d.jobTitle.trim() ? d.jobTitle : DEFAULT_OWNER_PROFILE.jobTitle,
          aboutMe: typeof d.aboutMe === 'string' && d.aboutMe.trim() ? d.aboutMe : DEFAULT_OWNER_PROFILE.aboutMe,
        }));
      },
      (error) => {
        setCloudSyncError(error.message);
      },
    );

    const sectionsQuery = query(collection(db, 'customSections'), limit(50));
    const unsubSections = onSnapshot(
      sectionsQuery,
      (snapshot) => {
        const list: CustomSection[] = snapshot.docs.map((docSnap) => {
          const s = docSnap.data() as Record<string, unknown>;
          return {
            id: typeof s.id === 'string' ? s.id : docSnap.id,
            title: typeof s.title === 'string' ? s.title : 'Custom Section',
            subtitle: typeof s.subtitle === 'string' ? s.subtitle : 'Custom Section',
            colorHex: typeof s.colorHex === 'string' ? s.colorHex : '#1E293B',
            layout: s.layout === 'horizontal' ? 'horizontal' : 'grid',
            stickerKey:
              typeof s.stickerKey === 'string' && BUILTIN_SECTION_IDS.includes(s.stickerKey as BuiltinSectionId)
                ? (s.stickerKey as BuiltinSectionId)
                : 'personal',
            customStickerDataUrl:
              typeof s.customStickerDataUrl === 'string' && s.customStickerDataUrl.trim()
                ? s.customStickerDataUrl
                : undefined,
            customStickerLabel:
              typeof s.customStickerLabel === 'string' && s.customStickerLabel.trim()
                ? s.customStickerLabel.trim()
                : undefined,
          };
        });
        setCloudCustomSections(list);
      },
      (error) => {
        setCloudSyncError(error.message);
      },
    );

    const entriesQuery = query(collection(db, 'entries'), limit(100));
    const unsubEntries = onSnapshot(
      entriesQuery,
      (snapshot) => {
        const ids = new Set<string>();
        const list: FolioEntry[] = snapshot.docs.map((docSnap) => {
          const item = docSnap.data() as Record<string, unknown>;
          const id = typeof item.id === 'string' && item.id.trim() ? item.id : docSnap.id;
          ids.add(id);
          return {
            id,
            section: typeof item.section === 'string' ? item.section : 'personal',
            categoryLabel: typeof item.categoryLabel === 'string' ? item.categoryLabel : 'Project',
            title: typeof item.title === 'string' ? item.title : 'Untitled Entry',
            period: typeof item.period === 'string' ? item.period : 'Dec 2026',
            year: typeof item.year === 'string' ? item.year : '2026',
            state: normalizeEntryState(item.state, 'Completed'),
            rating: normalizeRating(item.rating, 4.5),
            rateNote: typeof item.rateNote === 'string' ? item.rateNote : '',
            poster: typeof item.poster === 'string' && item.poster.trim() ? item.poster : DEFAULT_POSTER_FALLBACK,
            posterFraming: normalizePosterFraming(item.posterFraming),
            certificateImage: typeof item.certificateImage === 'string' ? item.certificateImage : '',
            galleryImages: normalizeGalleryImages(item.galleryImages),
            branches: normalizeBranches(item.branches),
            youtubeUrl: typeof item.youtubeUrl === 'string' ? item.youtubeUrl : '',
            githubUrl: typeof item.githubUrl === 'string' ? item.githubUrl : '',
            resources: normalizeResources(item.resources),
            describe: typeof item.describe === 'string' ? item.describe : '',
            problem: typeof item.problem === 'string' ? item.problem : '',
            solution: typeof item.solution === 'string' ? item.solution : '',
            skillsNeeded: normalizeSkillTags(item.skillsNeeded),
            skillsLearned: normalizeSkillTags(item.skillsLearned),
            comments: [],
          };
        });
        cloudEntryIdsRef.current = ids;
        setCloudHasEntries(list.length > 0);
        setCloudEntries(list);
      },
      (error) => {
        setCloudSyncError(error.message);
      },
    );

    return () => {
      unsubConfig();
      unsubSections();
      unsubEntries();
    };
  }, []);

  // LocalStorage mirror for offline resilience / un-seeded preview
  useEffect(() => {
    try {
      localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(localEntries));
      setStorageQuotaExceeded(false);
    } catch {
      setStorageQuotaExceeded(true);
    }
  }, [localEntries]);

  useEffect(() => {
    try {
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(skills));
    } catch {
      setStorageQuotaExceeded(true);
    }
  }, [skills]);

  useEffect(() => {
    try {
      localStorage.setItem(NEEDED_SKILLS_POOL_KEY, JSON.stringify(neededSkillsPool));
    } catch {
      // Ignore storage error
    }
  }, [neededSkillsPool]);

  useEffect(() => {
    try {
      localStorage.setItem(LEARNED_SKILLS_POOL_KEY, JSON.stringify(learnedSkillsPool));
    } catch {
      // Ignore storage error
    }
  }, [learnedSkillsPool]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, siteTheme);
    } catch {
      // Ignore storage error
    }
  }, [siteTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(HERO_IMAGE_STORAGE_KEY, heroImage);
    } catch {
      setStorageQuotaExceeded(true);
    }
  }, [heroImage]);

  useEffect(() => {
    try {
      localStorage.setItem(HERO_FRAMING_STORAGE_KEY, JSON.stringify(heroFraming));
    } catch {
      // Ignore storage error
    }
  }, [heroFraming]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_SECTIONS_STORAGE_KEY, JSON.stringify(localCustomSections));
    } catch {
      // Ignore storage error
    }
  }, [localCustomSections]);

  useEffect(() => {
    try {
      localStorage.setItem(SECTION_COLORS_STORAGE_KEY, JSON.stringify(sectionColors));
    } catch {
      // Ignore storage error
    }
  }, [sectionColors]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage error
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.removeItem(OWNER_UNLOCK_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [pinUnlocked]);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#admin') {
        setActiveViewState('admin');
      } else if (window.location.hash === '' || window.location.hash === '#portfolio') {
        setActiveViewState('portfolio');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActiveView = useCallback((view: AppView) => {
    setActiveViewState(view);
    if (typeof window !== 'undefined') {
      if (view === 'admin') {
        window.history.replaceState(null, '', '#admin');
      } else {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const signInOwnerWithGoogle = useCallback(async () => {
    setCloudSyncError(null);
    await signInWithGoogleAccount();
  }, []);

  const signOutGoogle = useCallback(async () => {
    setPinUnlocked(false);
    await signOutFirebase();
  }, []);

  const subscribeEntryComments = useCallback((entryId: string) => {
    if (!cloudEntryIdsRef.current.has(entryId)) {
      return () => {};
    }
    const commentsPath = `entries/${entryId}/comments`;
    const q = query(collection(db, 'entries', entryId, 'comments'), orderBy('createdAt', 'asc'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: FolioComment[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            author: typeof d.author === 'string' ? d.author : 'Visitor',
            date: typeof d.date === 'string' ? d.date : 'Recently',
            text: typeof d.text === 'string' ? d.text : '',
            unread: d.unread !== false,
            ownerReply: typeof d.ownerReply === 'string' ? d.ownerReply : undefined,
          };
        });
        setCloudCommentsByEntry((prev) => ({
          ...prev,
          [entryId]: list,
        }));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, commentsPath);
      },
    );
    return unsubscribe;
  }, []);

  const loadAllCommentsForAdmin = useCallback(async () => {
    if (!isCloudAdmin || !cloudInitialized) return;
    const ids = Array.from(cloudEntryIdsRef.current).slice(0, 50);
    const nextMap: Record<string, FolioComment[]> = {};
    for (const entryId of ids) {
      try {
        const q = query(collection(db, 'entries', entryId, 'comments'), orderBy('createdAt', 'asc'), limit(50));
        const snap = await getDocs(q);
        nextMap[entryId] = snap.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            author: typeof d.author === 'string' ? d.author : 'Visitor',
            date: typeof d.date === 'string' ? d.date : 'Recently',
            text: typeof d.text === 'string' ? d.text : '',
            unread: d.unread !== false,
            ownerReply: typeof d.ownerReply === 'string' ? d.ownerReply : undefined,
          };
        });
      } catch {
        // Ignore single entry fetch errors
      }
    }
    setCloudCommentsByEntry((prev) => ({ ...prev, ...nextMap }));
  }, [isCloudAdmin, cloudInitialized]);

  const publishCustomSectionToCloud = useCallback(
    async (sec: CustomSection, isCreate: boolean) => {
      if (!isCloudAdmin) return;
      const safeId = sanitizeFirestoreId(sec.id, 'sec');
      const path = `customSections/${safeId}`;
      try {
        const customSticker = sec.customStickerDataUrl
          ? await compressDataUrlIfNeeded(sec.customStickerDataUrl, 190_000)
          : undefined;
        const payload: Record<string, unknown> = {
          title: (sec.title || 'Custom Section').slice(0, 100),
          subtitle: (sec.subtitle || 'Custom Section').slice(0, 140),
          colorHex: /^#[0-9a-fA-F]{6}$/.test(sec.colorHex) ? sec.colorHex : '#1E293B',
          layout: sec.layout === 'horizontal' ? 'horizontal' : 'grid',
          stickerKey: BUILTIN_SECTION_IDS.includes(sec.stickerKey) ? sec.stickerKey : 'personal',
          updatedAt: serverTimestamp(),
        };
        if (customSticker) {
          payload.customStickerDataUrl = customSticker.slice(0, 200_000);
        }
        if (sec.customStickerLabel?.trim()) {
          payload.customStickerLabel = sec.customStickerLabel.trim().slice(0, 80);
        }
        if (isCreate) {
          payload.id = safeId;
          payload.createdAt = serverTimestamp();
          await setDoc(doc(db, 'customSections', safeId), payload);
        } else {
          await updateDoc(doc(db, 'customSections', safeId), payload);
        }
      } catch (error) {
        setCloudSyncError(error instanceof Error ? error.message : 'Failed to sync section to cloud.');
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [isCloudAdmin],
  );

  const syncSingleEntryToCloud = useCallback(
    async (entry: FolioEntry, forceCreate = false) => {
      if (!isCloudAdmin) return;
      const safeId = sanitizeFirestoreId(entry.id, 'entry');
      const path = `entries/${safeId}`;
      const existsInCloud = !forceCreate && cloudEntryIdsRef.current.has(safeId);
      try {
        const payload = await buildEntryFirestorePayload(entry, !existsInCloud);
        if (existsInCloud) {
          await updateDoc(doc(db, 'entries', safeId), payload);
        } else {
          await setDoc(doc(db, 'entries', safeId), payload);
          cloudEntryIdsRef.current.add(safeId);
        }
        setCloudSyncError(null);
      } catch (error) {
        setCloudSyncError(error instanceof Error ? error.message : 'Failed to sync entry to cloud.');
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [isCloudAdmin],
  );

  const publishLocalStateToCloud = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!isCloudAdmin) {
      return {
        ok: false,
        message: `Sign in with Google (${ADMIN_EMAIL}) first to publish to the cloud.`,
      };
    }
    setCloudSyncBusy(true);
    setCloudSyncError(null);
    try {
      await flushPublicConfigToCloud();
      await flushOwnerPrivateToCloud(profile.email, profile.phone);

      for (const sec of localCustomSections) {
        await publishCustomSectionToCloud(sec, true);
      }

      const entriesToPush = localEntries;
      for (const entry of entriesToPush) {
        const safeId = sanitizeFirestoreId(entry.id, 'entry');
        const payload = await buildEntryFirestorePayload(entry, true);
        await setDoc(doc(db, 'entries', safeId), payload);
        cloudEntryIdsRef.current.add(safeId);
      }

      setCloudConfigLoaded(true);
      setCloudHasEntries(entriesToPush.length > 0);
      return {
        ok: true,
        message: `Synced ${entriesToPush.length} entries, ${localCustomSections.length} custom sections, and settings to Firebase!`,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to publish portfolio to cloud.';
      setCloudSyncError(msg);
      return { ok: false, message: msg };
    } finally {
      setCloudSyncBusy(false);
    }
  }, [
    isCloudAdmin,
    flushPublicConfigToCloud,
    flushOwnerPrivateToCloud,
    profile.email,
    profile.phone,
    localCustomSections,
    localEntries,
    publishCustomSectionToCloud,
  ]);

  const setSiteTheme = useCallback(
    (theme: SiteTheme) => {
      setSiteThemeState(theme);
      latestConfigRef.current.siteTheme = theme;
      schedulePublicConfigSync();
    },
    [schedulePublicConfigSync],
  );

  const setHeroImage = useCallback(
    (url: string) => {
      const clean = url.trim() || HERO_BANNER_IMAGE;
      setHeroImageState(clean);
      latestConfigRef.current.heroImage = clean;
      schedulePublicConfigSync();
    },
    [schedulePublicConfigSync],
  );

  const resetHeroImage = useCallback(() => {
    setHeroImageState(HERO_BANNER_IMAGE);
    latestConfigRef.current.heroImage = HERO_BANNER_IMAGE;
    schedulePublicConfigSync();
  }, [schedulePublicConfigSync]);

  const updateHeroFraming = useCallback(
    (updates: Partial<HeroFraming>) => {
      setHeroFraming((prev) => {
        const next: HeroFraming = {
          heightPx:
            updates.heightPx !== undefined ? Math.min(720, Math.max(220, updates.heightPx)) : prev.heightPx,
          zoom: updates.zoom !== undefined ? Math.min(2.8, Math.max(0.6, updates.zoom)) : prev.zoom,
          posX: updates.posX !== undefined ? Math.min(100, Math.max(0, updates.posX)) : prev.posX,
          posY: updates.posY !== undefined ? Math.min(100, Math.max(0, updates.posY)) : prev.posY,
          fit: updates.fit !== undefined ? updates.fit : prev.fit,
          align: updates.align !== undefined ? updates.align : prev.align,
          showHeroText: updates.showHeroText !== undefined ? updates.showHeroText : prev.showHeroText,
          heroTitle: updates.heroTitle !== undefined ? updates.heroTitle : prev.heroTitle,
          heroSubtitle: updates.heroSubtitle !== undefined ? updates.heroSubtitle : prev.heroSubtitle,
        };
        latestConfigRef.current.heroFraming = next;
        schedulePublicConfigSync();
        return next;
      });
    },
    [schedulePublicConfigSync],
  );

  const resetHeroFraming = useCallback(() => {
    setHeroFraming(DEFAULT_HERO_FRAMING);
    latestConfigRef.current.heroFraming = DEFAULT_HERO_FRAMING;
    schedulePublicConfigSync();
  }, [schedulePublicConfigSync]);

  const updateProfile = useCallback(
    (updates: Partial<OwnerProfile>) => {
      setProfile((prev) => {
        const next: OwnerProfile = {
          jobTitle: updates.jobTitle !== undefined ? updates.jobTitle.trim() : prev.jobTitle,
          phone: updates.phone !== undefined ? updates.phone.trim() : prev.phone,
          email: updates.email !== undefined ? updates.email.trim() : prev.email,
          aboutMe: updates.aboutMe !== undefined ? updates.aboutMe.trim() : prev.aboutMe,
        };
        latestConfigRef.current.profile = next;
        schedulePublicConfigSync();
        if (isCloudAdmin && (updates.email !== undefined || updates.phone !== undefined)) {
          void flushOwnerPrivateToCloud(next.email, next.phone);
        }
        return next;
      });
    },
    [schedulePublicConfigSync, isCloudAdmin, flushOwnerPrivateToCloud],
  );

  const addCustomSection = useCallback(
    (payload: Omit<CustomSection, 'id'>): CustomSection => {
      const cleanTitle = payload.title.trim() || 'New Collection';
      const slug = cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const created: CustomSection = {
        id: sanitizeFirestoreId(`sec-${slug || 'custom'}-${Date.now()}`, 'sec'),
        title: cleanTitle,
        subtitle: payload.subtitle.trim() || 'Custom Section',
        colorHex: payload.colorHex || '#1E293B',
        layout: payload.layout || 'grid',
        stickerKey: payload.stickerKey || 'personal',
        customStickerDataUrl: payload.customStickerDataUrl?.trim() || undefined,
        customStickerLabel: payload.customStickerLabel?.trim() || undefined,
      };
      setLocalCustomSections((prev) => [...prev, created]);
      if (isCloudAdmin) {
        if (!cloudInitialized) {
          void flushPublicConfigToCloud();
        }
        void publishCustomSectionToCloud(created, true);
      }
      return created;
    },
    [isCloudAdmin, cloudInitialized, flushPublicConfigToCloud, publishCustomSectionToCloud],
  );

  const updateCustomSection = useCallback(
    (id: string, updates: Partial<Omit<CustomSection, 'id'>>) => {
      let updatedItem: CustomSection | null = null;
      const applyUpdate = (list: CustomSection[]) =>
        list.map((sec) => {
          if (sec.id !== id) return sec;
          updatedItem = { ...sec, ...updates };
          return updatedItem;
        });

      setLocalCustomSections(applyUpdate);
      setCloudCustomSections((prev) => (prev ? applyUpdate(prev) : prev));

      if (updates.title) {
        const nextLabel = updates.title.trim();
        if (nextLabel) {
          setLocalEntries((prev) =>
            prev.map((entry) => (entry.section === id ? { ...entry, categoryLabel: nextLabel } : entry)),
          );
          setCloudEntries((prev) =>
            prev ? prev.map((entry) => (entry.section === id ? { ...entry, categoryLabel: nextLabel } : entry)) : prev,
          );
        }
      }

      if (isCloudAdmin && updatedItem) {
        void publishCustomSectionToCloud(updatedItem, false);
      }
    },
    [isCloudAdmin, publishCustomSectionToCloud],
  );

  const removeCustomSection = useCallback(
    (id: string) => {
      setLocalCustomSections((prev) => prev.filter((sec) => sec.id !== id));
      setCloudCustomSections((prev) => (prev ? prev.filter((sec) => sec.id !== id) : prev));
      if (isCloudAdmin) {
        const safeId = sanitizeFirestoreId(id, 'sec');
        void deleteDoc(doc(db, 'customSections', safeId)).catch((error) => {
          handleFirestoreError(error, OperationType.DELETE, `customSections/${safeId}`);
        });
      }
    },
    [isCloudAdmin],
  );

  const updateSectionColor = useCallback(
    (sectionId: BuiltinSectionId, hex: string) => {
      const clean = hex.trim();
      if (!clean) return;
      setSectionColors((prev) => {
        const next = { ...prev, [sectionId]: clean };
        latestConfigRef.current.sectionColors = next;
        schedulePublicConfigSync();
        return next;
      });
    },
    [schedulePublicConfigSync],
  );

  const resetSectionColors = useCallback(() => {
    setSectionColors({});
    latestConfigRef.current.sectionColors = {};
    schedulePublicConfigSync();
  }, [schedulePublicConfigSync]);

  const getSectionLabel = useCallback(
    (sectionId: string): string => {
      if (sectionId in SECTION_LABELS) {
        return SECTION_LABELS[sectionId as BuiltinSectionId];
      }
      const found = customSections.find((s) => s.id === sectionId);
      return found ? found.title : 'Project';
    },
    [customSections],
  );

  const unlockOwner = useCallback((pin: string): boolean => {
    if (pin.trim() === OWNER_PIN) {
      setPinUnlocked(true);
      return true;
    }
    return false;
  }, []);

  const lockOwner = useCallback(() => {
    setPinUnlocked(false);
    if (isCloudAdmin) {
      void signOutFirebase();
    }
  }, [isCloudAdmin]);

  const addNeededSkills = useCallback(
    (skillsToAdd: string[]) => {
      const cleanBatch = normalizeSkillTags(skillsToAdd, 100);
      if (cleanBatch.length === 0) return;
      setNeededSkillsPool((prev) => {
        const next = normalizeSkillTags([...prev, ...cleanBatch], 100);
        latestConfigRef.current.neededSkillsPool = next;
        schedulePublicConfigSync();
        return next;
      });
    },
    [schedulePublicConfigSync],
  );

  const removeNeededSkill = useCallback(
    (skill: string) => {
      const key = skill.trim().toLowerCase();
      if (!key) return;
      setNeededSkillsPool((prev) => {
        const next = prev.filter((item) => item.trim().toLowerCase() !== key);
        latestConfigRef.current.neededSkillsPool = next;
        schedulePublicConfigSync();
        return next;
      });
    },
    [schedulePublicConfigSync],
  );

  const addLearnedSkills = useCallback(
    (skillsToAdd: string[]) => {
      const cleanBatch = normalizeSkillTags(skillsToAdd, 100);
      if (cleanBatch.length === 0) return;
      setLearnedSkillsPool((prev) => {
        const next = normalizeSkillTags([...prev, ...cleanBatch], 100);
        latestConfigRef.current.learnedSkillsPool = next;
        schedulePublicConfigSync();
        return next;
      });
    },
    [schedulePublicConfigSync],
  );

  const removeLearnedSkill = useCallback(
    (skill: string) => {
      const key = skill.trim().toLowerCase();
      if (!key) return;
      setLearnedSkillsPool((prev) => {
        const next = prev.filter((item) => item.trim().toLowerCase() !== key);
        latestConfigRef.current.learnedSkillsPool = next;
        schedulePublicConfigSync();
        return next;
      });
    },
    [schedulePublicConfigSync],
  );

  const addEntry = useCallback(
    (payload: NewEntryPayload, sourceLabel = 'Owner Media Studio'): FolioEntry => {
      const cleanPeriod = payload.period.trim() || 'Dec 2026';
      const yearMatch = cleanPeriod.match(/\d{4}/);
      const newEntry: FolioEntry = {
        id: `entry-${Date.now()}`,
        section: payload.section,
        categoryLabel: getSectionLabel(payload.section),
        title: payload.title.trim() || 'New Poster & Video Entry',
        period: cleanPeriod,
        year: yearMatch ? yearMatch[0] : '2026',
        state: payload.state || 'Completed',
        rating: normalizeRating(payload.rating, 4.5),
        rateNote: payload.rateNote !== undefined ? payload.rateNote.trim() : `Added via ${sourceLabel}.`,
        poster: payload.poster.trim() || DEFAULT_POSTER_FALLBACK,
        posterFraming: normalizePosterFraming(payload.posterFraming),
        certificateImage: payload.certificateImage?.trim() || '',
        galleryImages: normalizeGalleryImages(payload.galleryImages),
        branches: normalizeBranches(payload.branches),
        youtubeUrl: payload.youtubeUrl.trim(),
        githubUrl: payload.githubUrl?.trim() || '',
        resources: normalizeResources(payload.resources),
        describe: payload.describe.trim() || 'Poster and unlisted YouTube demonstration added by owner.',
        problem: payload.problem?.trim() || '',
        solution: payload.solution?.trim() || '',
        skillsNeeded: normalizeSkillTags(payload.skillsNeeded),
        skillsLearned: normalizeSkillTags(payload.skillsLearned),
        comments: [],
      };
      setLocalEntries((prev) => [newEntry, ...prev]);
      setCloudEntries((prev) => (prev ? [newEntry, ...prev] : prev));

      const branchNeeded = (newEntry.branches || []).flatMap((b) => b.skillsNeeded || []);
      const branchLearned = (newEntry.branches || []).flatMap((b) => b.skillsLearned || []);
      addNeededSkills([...(newEntry.skillsNeeded || []), ...branchNeeded]);
      addLearnedSkills([...(newEntry.skillsLearned || []), ...branchLearned]);

      if (isCloudAdmin) {
        if (!cloudInitialized) {
          void flushPublicConfigToCloud();
        }
        void syncSingleEntryToCloud(newEntry, true);
      }

      return newEntry;
    },
    [
      getSectionLabel,
      addNeededSkills,
      addLearnedSkills,
      isCloudAdmin,
      cloudInitialized,
      flushPublicConfigToCloud,
      syncSingleEntryToCloud,
    ],
  );

  const updateEntryMedia = useCallback(
    (
      id: string,
      updates: {
        title?: string;
        period?: string;
        section?: SectionId;
        state?: EntryState;
        poster: string;
        posterFraming?: PosterFraming;
        certificateImage?: string;
        galleryImages?: string[];
        youtubeUrl: string;
        githubUrl?: string;
        resources?: FolioResourceLink[];
        describe?: string;
        problem?: string;
        solution?: string;
        skillsNeeded?: string[];
        skillsLearned?: string[];
        rating?: number;
        rateNote?: string;
      },
    ) => {
      let modified: FolioEntry | null = null;
      const applyUpdate = (list: FolioEntry[]) =>
        list.map((item) => {
          if (item.id !== id) return item;
          const nextSection = updates.section !== undefined ? updates.section : item.section;
          const nextPeriod =
            updates.period !== undefined && updates.period.trim() ? updates.period.trim() : item.period;
          const yearMatch = nextPeriod.match(/\d{4}/);
          modified = {
            ...item,
            title: updates.title !== undefined && updates.title.trim() ? updates.title.trim() : item.title,
            period: nextPeriod,
            year: updates.period !== undefined && yearMatch ? yearMatch[0] : item.year,
            section: nextSection,
            categoryLabel: updates.section !== undefined ? getSectionLabel(nextSection) : item.categoryLabel,
            state: updates.state !== undefined ? normalizeEntryState(updates.state, item.state) : item.state,
            poster: updates.poster.trim() || DEFAULT_POSTER_FALLBACK,
            posterFraming:
              updates.posterFraming !== undefined
                ? normalizePosterFraming(updates.posterFraming)
                : item.posterFraming,
            certificateImage:
              updates.certificateImage !== undefined
                ? updates.certificateImage.trim()
                : item.certificateImage || '',
            galleryImages:
              updates.galleryImages !== undefined
                ? normalizeGalleryImages(updates.galleryImages)
                : item.galleryImages || [],
            youtubeUrl: updates.youtubeUrl.trim(),
            githubUrl:
              updates.githubUrl !== undefined ? updates.githubUrl.trim() : item.githubUrl || '',
            resources:
              updates.resources !== undefined
                ? normalizeResources(updates.resources)
                : item.resources || [],
            describe:
              updates.describe !== undefined && updates.describe.trim() ? updates.describe.trim() : item.describe,
            problem: updates.problem !== undefined ? updates.problem.trim() : item.problem,
            solution: updates.solution !== undefined ? updates.solution.trim() : item.solution,
            skillsNeeded:
              updates.skillsNeeded !== undefined
                ? normalizeSkillTags(updates.skillsNeeded)
                : item.skillsNeeded || [],
            skillsLearned:
              updates.skillsLearned !== undefined
                ? normalizeSkillTags(updates.skillsLearned)
                : item.skillsLearned || [],
            rating: updates.rating !== undefined ? normalizeRating(updates.rating, item.rating) : item.rating,
            rateNote: updates.rateNote !== undefined ? updates.rateNote.trim() : item.rateNote,
          };
          return modified;
        });

      setLocalEntries(applyUpdate);
      setCloudEntries((prev) => (prev ? applyUpdate(prev) : prev));

      if (isCloudAdmin && modified) {
        void syncSingleEntryToCloud(modified);
      }
    },
    [getSectionLabel, isCloudAdmin, syncSingleEntryToCloud],
  );

  const updateEntryPosterFraming = useCallback(
    (id: string, updates: Partial<PosterFraming>) => {
      let modified: FolioEntry | null = null;
      const applyUpdate = (list: FolioEntry[]) =>
        list.map((item) => {
          if (item.id !== id) return item;
          const base = normalizePosterFraming(item.posterFraming) || DEFAULT_POSTER_FRAMING;
          modified = {
            ...item,
            posterFraming: normalizePosterFraming({ ...base, ...updates }),
          };
          return modified;
        });

      setLocalEntries(applyUpdate);
      setCloudEntries((prev) => (prev ? applyUpdate(prev) : prev));

      if (isCloudAdmin && modified) {
        const snapshot = modified as FolioEntry;
        if (framingDebounceMapRef.current[id]) {
          window.clearTimeout(framingDebounceMapRef.current[id]);
        }
        framingDebounceMapRef.current[id] = window.setTimeout(() => {
          delete framingDebounceMapRef.current[id];
          const safeId = sanitizeFirestoreId(id, 'entry');
          if (cloudEntryIdsRef.current.has(safeId)) {
            void updateDoc(doc(db, 'entries', safeId), {
              posterFraming: snapshot.posterFraming || DEFAULT_POSTER_FRAMING,
              updatedAt: serverTimestamp(),
            }).catch((error) => {
              handleFirestoreError(error, OperationType.UPDATE, `entries/${safeId}`);
            });
          } else {
            void syncSingleEntryToCloud(snapshot);
          }
        }, 1000);
      }
    },
    [isCloudAdmin, syncSingleEntryToCloud],
  );

  const updateEntryState = useCallback(
    (id: string, state: EntryState) => {
      let modified: FolioEntry | null = null;
      const applyUpdate = (list: FolioEntry[]) =>
        list.map((item) => {
          if (item.id !== id) return item;
          modified = { ...item, state: normalizeEntryState(state, item.state) };
          return modified;
        });

      setLocalEntries(applyUpdate);
      setCloudEntries((prev) => (prev ? applyUpdate(prev) : prev));

      if (isCloudAdmin && modified) {
        const snapshot = modified as FolioEntry;
        const safeId = sanitizeFirestoreId(id, 'entry');
        if (cloudEntryIdsRef.current.has(safeId)) {
          void updateDoc(doc(db, 'entries', safeId), {
            state: snapshot.state,
            updatedAt: serverTimestamp(),
          }).catch((error) => {
            handleFirestoreError(error, OperationType.UPDATE, `entries/${safeId}`);
          });
        } else {
          void syncSingleEntryToCloud(snapshot);
        }
      }
    },
    [isCloudAdmin, syncSingleEntryToCloud],
  );

  const addEntryBranch = useCallback(
    (entryId: string, branch: Omit<FolioMediaBranch, 'id'>) => {
      const cleanTitle = branch.branchTitle.trim() || 'Project Update';
      const created: FolioMediaBranch = {
        id: `branch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        branchTitle: cleanTitle,
        dateLabel: branch.dateLabel.trim() || 'Update',
        state: normalizeEntryState(branch.state, 'Completed'),
        notes: branch.notes.trim(),
        certificateImage: branch.certificateImage?.trim() || '',
        galleryImages: normalizeGalleryImages(branch.galleryImages),
        youtubeUrl: branch.youtubeUrl?.trim() || '',
        resources: normalizeResources(branch.resources),
        rating: typeof branch.rating === 'number' ? normalizeRating(branch.rating, 4.5) : undefined,
        rateNote: branch.rateNote?.trim() || '',
        skillsNeeded: normalizeSkillTags(branch.skillsNeeded),
        skillsLearned: normalizeSkillTags(branch.skillsLearned),
        problem: branch.problem?.trim() || '',
        solution: branch.solution?.trim() || '',
      };

      let modified: FolioEntry | null = null;
      const applyUpdate = (list: FolioEntry[]) =>
        list.map((item) => {
          if (item.id !== entryId) return item;
          modified = {
            ...item,
            branches: [...(item.branches || []), created],
          };
          return modified;
        });

      setLocalEntries(applyUpdate);
      setCloudEntries((prev) => (prev ? applyUpdate(prev) : prev));
      addNeededSkills(created.skillsNeeded || []);
      addLearnedSkills(created.skillsLearned || []);

      if (isCloudAdmin && modified) {
        void syncSingleEntryToCloud(modified);
      }
    },
    [addNeededSkills, addLearnedSkills, isCloudAdmin, syncSingleEntryToCloud],
  );

  const updateEntryBranch = useCallback(
    (entryId: string, branchId: string, updates: Partial<Omit<FolioMediaBranch, 'id'>>) => {
      let modified: FolioEntry | null = null;
      const applyUpdate = (list: FolioEntry[]) =>
        list.map((item) => {
          if (item.id !== entryId) return item;
          modified = {
            ...item,
            branches: (item.branches || []).map((b) =>
              b.id === branchId
                ? {
                    ...b,
                    branchTitle:
                      updates.branchTitle !== undefined ? updates.branchTitle.trim() || b.branchTitle : b.branchTitle,
                    dateLabel: updates.dateLabel !== undefined ? updates.dateLabel.trim() : b.dateLabel,
                    state:
                      updates.state !== undefined
                        ? normalizeEntryState(updates.state, b.state || 'Completed')
                        : b.state || 'Completed',
                    notes: updates.notes !== undefined ? updates.notes.trim() : b.notes,
                    certificateImage:
                      updates.certificateImage !== undefined ? updates.certificateImage.trim() : b.certificateImage,
                    galleryImages:
                      updates.galleryImages !== undefined
                        ? normalizeGalleryImages(updates.galleryImages)
                        : b.galleryImages || [],
                    youtubeUrl: updates.youtubeUrl !== undefined ? updates.youtubeUrl.trim() : b.youtubeUrl,
                    resources:
                      updates.resources !== undefined ? normalizeResources(updates.resources) : b.resources || [],
                    rating:
                      'rating' in updates
                        ? typeof updates.rating === 'number'
                          ? normalizeRating(updates.rating, 4.5)
                          : undefined
                        : b.rating,
                    rateNote: updates.rateNote !== undefined ? updates.rateNote.trim() : b.rateNote || '',
                    skillsNeeded:
                      updates.skillsNeeded !== undefined
                        ? normalizeSkillTags(updates.skillsNeeded)
                        : b.skillsNeeded || [],
                    skillsLearned:
                      updates.skillsLearned !== undefined
                        ? normalizeSkillTags(updates.skillsLearned)
                        : b.skillsLearned || [],
                    problem: updates.problem !== undefined ? updates.problem.trim() : b.problem || '',
                    solution: updates.solution !== undefined ? updates.solution.trim() : b.solution || '',
                  }
                : b,
            ),
          };
          return modified;
        });

      setLocalEntries(applyUpdate);
      setCloudEntries((prev) => (prev ? applyUpdate(prev) : prev));

      if (isCloudAdmin && modified) {
        void syncSingleEntryToCloud(modified);
      }
    },
    [isCloudAdmin, syncSingleEntryToCloud],
  );

  const removeEntry = useCallback(
    (id: string) => {
      setLocalEntries((prev) => prev.filter((item) => item.id !== id));
      setCloudEntries((prev) => (prev ? prev.filter((item) => item.id !== id) : prev));
      if (isCloudAdmin) {
        const safeId = sanitizeFirestoreId(id, 'entry');
        void deleteDoc(doc(db, 'entries', safeId)).catch((error) => {
          handleFirestoreError(error, OperationType.DELETE, `entries/${safeId}`);
        });
      }
    },
    [isCloudAdmin],
  );

  const removeEntryBranch = useCallback(
    (entryId: string, branchId: string) => {
      let modified: FolioEntry | null = null;
      const applyUpdate = (list: FolioEntry[]) =>
        list.map((item) => {
          if (item.id !== entryId) return item;
          modified = {
            ...item,
            branches: (item.branches || []).filter((b) => b.id !== branchId),
          };
          return modified;
        });

      setLocalEntries(applyUpdate);
      setCloudEntries((prev) => (prev ? applyUpdate(prev) : prev));

      if (isCloudAdmin && modified) {
        void syncSingleEntryToCloud(modified);
      }
    },
    [isCloudAdmin, syncSingleEntryToCloud],
  );

  const addComment = useCallback(
    async (entryId: string, author: string, text: string) => {
      const cleanAuthor = author.trim().slice(0, 80);
      const cleanText = text.trim().slice(0, 1200);
      if (!cleanAuthor || !cleanText) return;

      const commentId = sanitizeFirestoreId(`comment-${Date.now()}`, 'comment');

      if (authUser && authUser.emailVerified && cloudEntryIdsRef.current.has(entryId)) {
        const path = `entries/${entryId}/comments/${commentId}`;
        try {
          await setDoc(doc(db, 'entries', entryId, 'comments', commentId), {
            id: commentId,
            author: cleanAuthor,
            authorUid: authUser.uid,
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            text: cleanText,
            unread: true,
            createdAt: serverTimestamp(),
          });
          return;
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      setLocalEntries((prev) =>
        prev.map((item) => {
          if (item.id !== entryId) return item;
          return {
            ...item,
            comments: [
              ...(item.comments || []),
              {
                id: commentId,
                author: cleanAuthor,
                date: 'Just now',
                text: cleanText,
                unread: true,
              },
            ],
          };
        }),
      );
    },
    [authUser],
  );

  const markCommentRead = useCallback(
    (entryId: string, commentIdx: number) => {
      const cloudList = cloudCommentsByEntry[entryId];
      if (isCloudAdmin && cloudList && cloudList[commentIdx]?.id) {
        const cid = cloudList[commentIdx].id as string;
        setCloudCommentsByEntry((prev) => ({
          ...prev,
          [entryId]: (prev[entryId] || []).map((c, idx) => (idx === commentIdx ? { ...c, unread: false } : c)),
        }));
        void updateDoc(doc(db, 'entries', entryId, 'comments', cid), {
          unread: false,
          updatedAt: serverTimestamp(),
        }).catch((error) => {
          handleFirestoreError(error, OperationType.UPDATE, `entries/${entryId}/comments/${cid}`);
        });
        return;
      }

      setLocalEntries((prev) =>
        prev.map((item) => {
          if (item.id !== entryId) return item;
          const nextComments = (item.comments || []).map((c, idx) =>
            idx === commentIdx ? { ...c, unread: false } : c,
          );
          return { ...item, comments: nextComments };
        }),
      );
    },
    [cloudCommentsByEntry, isCloudAdmin],
  );

  const markAllCommentsRead = useCallback(() => {
    if (isCloudAdmin && Object.keys(cloudCommentsByEntry).length > 0) {
      const batch = writeBatch(db);
      let count = 0;
      Object.entries(cloudCommentsByEntry).forEach(([entryId, list]) => {
        list.forEach((c) => {
          if (c.id && c.unread !== false && count < 450) {
            batch.update(doc(db, 'entries', entryId, 'comments', c.id), {
              unread: false,
              updatedAt: serverTimestamp(),
            });
            count += 1;
          }
        });
      });
      setCloudCommentsByEntry((prev) => {
        const next: Record<string, FolioComment[]> = {};
        Object.entries(prev).forEach(([k, v]) => {
          next[k] = v.map((c) => ({ ...c, unread: false }));
        });
        return next;
      });
      if (count > 0) {
        void batch.commit().catch((error) => {
          handleFirestoreError(error, OperationType.UPDATE, 'entries/*/comments');
        });
      }
    }

    setLocalEntries((prev) =>
      prev.map((item) => ({
        ...item,
        comments: (item.comments || []).map((c) => ({ ...c, unread: false })),
      })),
    );
  }, [isCloudAdmin, cloudCommentsByEntry]);

  const replyToComment = useCallback(
    (entryId: string, commentIdx: number, replyText: string) => {
      const cleanReply = replyText.trim().slice(0, 1200);
      if (!cleanReply) return;

      const cloudList = cloudCommentsByEntry[entryId];
      if (isCloudAdmin && cloudList && cloudList[commentIdx]?.id) {
        const cid = cloudList[commentIdx].id as string;
        setCloudCommentsByEntry((prev) => ({
          ...prev,
          [entryId]: (prev[entryId] || []).map((c, idx) =>
            idx === commentIdx ? { ...c, ownerReply: cleanReply, unread: false } : c,
          ),
        }));
        void updateDoc(doc(db, 'entries', entryId, 'comments', cid), {
          ownerReply: cleanReply,
          unread: false,
          updatedAt: serverTimestamp(),
        }).catch((error) => {
          handleFirestoreError(error, OperationType.UPDATE, `entries/${entryId}/comments/${cid}`);
        });
        return;
      }

      setLocalEntries((prev) =>
        prev.map((item) => {
          if (item.id !== entryId) return item;
          const nextComments = (item.comments || []).map((c, idx) =>
            idx === commentIdx ? { ...c, ownerReply: cleanReply, unread: false } : c,
          );
          return { ...item, comments: nextComments };
        }),
      );
    },
    [cloudCommentsByEntry, isCloudAdmin],
  );

  const addSkill = useCallback(
    (skill: string): boolean => {
      const clean = skill.trim().slice(0, 80);
      if (!clean) return false;
      let added = false;
      setSkills((prev) => {
        if (prev.some((s) => s.toLowerCase() === clean.toLowerCase()) || prev.length >= 50) {
          return prev;
        }
        added = true;
        const next = [...prev, clean];
        latestConfigRef.current.skills = next;
        schedulePublicConfigSync();
        return next;
      });
      return added;
    },
    [schedulePublicConfigSync],
  );

  const updateSkill = useCallback(
    (index: number, nextSkill: string): boolean => {
      const clean = nextSkill.trim().slice(0, 80);
      if (!clean) return false;
      setSkills((prev) => {
        const next = prev.map((s, idx) => (idx === index ? clean : s));
        latestConfigRef.current.skills = next;
        schedulePublicConfigSync();
        return next;
      });
      return true;
    },
    [schedulePublicConfigSync],
  );

  const removeSkill = useCallback(
    (index: number) => {
      setSkills((prev) => {
        const next = prev.filter((_, idx) => idx !== index);
        latestConfigRef.current.skills = next;
        schedulePublicConfigSync();
        return next;
      });
    },
    [schedulePublicConfigSync],
  );

  const exportPortfolioBackup = useCallback((): PortfolioBackup => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      entries,
      skills,
      neededSkillsPool,
      learnedSkillsPool,
      siteTheme,
      heroImage,
      heroFraming,
      customSections,
      sectionColors,
      profile,
    };
  }, [
    entries,
    skills,
    neededSkillsPool,
    learnedSkillsPool,
    siteTheme,
    heroImage,
    heroFraming,
    customSections,
    sectionColors,
    profile,
  ]);

  const importPortfolioBackup = useCallback(
    (rawData: unknown): { ok: boolean; message: string; entriesCount?: number } => {
      if (!rawData || (typeof rawData !== 'object' && !Array.isArray(rawData))) {
        return { ok: false, message: 'Invalid backup format. Expected a JSON portfolio backup.' };
      }

      const data = Array.isArray(rawData)
        ? ({ entries: rawData } as Record<string, unknown>)
        : (rawData as Record<string, unknown>);

      if (!Array.isArray(data.entries)) {
        return { ok: false, message: 'Backup file does not contain an entries list.' };
      }

      const restoredEntries: FolioEntry[] = data.entries
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          id:
            typeof item.id === 'string' && item.id.trim()
              ? sanitizeFirestoreId(item.id, 'restored')
              : `restored-${Date.now()}-${idx}`,
          section: typeof item.section === 'string' && item.section.trim() ? item.section : 'personal',
          categoryLabel:
            typeof item.categoryLabel === 'string' && item.categoryLabel.trim() ? item.categoryLabel : 'Project',
          title: typeof item.title === 'string' && item.title.trim() ? item.title : 'Untitled Entry',
          period: typeof item.period === 'string' ? item.period : 'Dec 2026',
          year: typeof item.year === 'string' ? item.year : '2026',
          state: normalizeEntryState(item.state, 'Completed'),
          rating: typeof item.rating === 'number' ? item.rating : 4.5,
          rateNote: typeof item.rateNote === 'string' ? item.rateNote : '',
          poster: typeof item.poster === 'string' && item.poster.trim() ? item.poster : DEFAULT_POSTER_FALLBACK,
          posterFraming: normalizePosterFraming(item.posterFraming),
          certificateImage: typeof item.certificateImage === 'string' ? item.certificateImage : '',
          galleryImages: normalizeGalleryImages(item.galleryImages),
          branches: normalizeBranches(item.branches),
          youtubeUrl: typeof item.youtubeUrl === 'string' ? item.youtubeUrl : '',
          githubUrl: typeof item.githubUrl === 'string' ? item.githubUrl : '',
          resources: normalizeResources(item.resources),
          describe: typeof item.describe === 'string' ? item.describe : '',
          problem: typeof item.problem === 'string' ? item.problem : '',
          solution: typeof item.solution === 'string' ? item.solution : '',
          skillsNeeded: normalizeSkillTags(item.skillsNeeded),
          skillsLearned: normalizeSkillTags(item.skillsLearned),
          comments: Array.isArray(item.comments) ? item.comments : [],
        }));

      if (restoredEntries.length === 0) {
        return { ok: false, message: 'No valid project entries were found inside this backup file.' };
      }

      setLocalEntries(restoredEntries);

      const restoredSkills = Array.isArray(data.skills) ? normalizeSkillTags(data.skills, 50) : skills;
      if (Array.isArray(data.skills)) {
        setSkills(restoredSkills);
        latestConfigRef.current.skills = restoredSkills;
      }

      const restoredNeeded = Array.isArray(data.neededSkillsPool)
        ? normalizeSkillTags(data.neededSkillsPool, 100)
        : collectEntryNeededSkills(restoredEntries);
      setNeededSkillsPool(restoredNeeded);
      latestConfigRef.current.neededSkillsPool = restoredNeeded;

      const restoredLearned = Array.isArray(data.learnedSkillsPool)
        ? normalizeSkillTags(data.learnedSkillsPool, 100)
        : collectEntryLearnedSkills(restoredSkills, restoredEntries);
      setLearnedSkillsPool(restoredLearned);
      latestConfigRef.current.learnedSkillsPool = restoredLearned;

      if (data.siteTheme === 'day' || data.siteTheme === 'night') {
        setSiteThemeState(data.siteTheme);
        latestConfigRef.current.siteTheme = data.siteTheme;
      }

      if (typeof data.heroImage === 'string' && data.heroImage.trim()) {
        setHeroImageState(data.heroImage.trim());
        latestConfigRef.current.heroImage = data.heroImage.trim();
      }

      if (data.heroFraming && typeof data.heroFraming === 'object') {
        const hf = data.heroFraming as Record<string, unknown>;
        const nextFraming: HeroFraming = {
          heightPx:
            typeof hf.heightPx === 'number'
              ? Math.min(720, Math.max(220, hf.heightPx))
              : DEFAULT_HERO_FRAMING.heightPx,
          zoom: typeof hf.zoom === 'number' ? Math.min(2.8, Math.max(0.6, hf.zoom)) : DEFAULT_HERO_FRAMING.zoom,
          posX: typeof hf.posX === 'number' ? Math.min(100, Math.max(0, hf.posX)) : DEFAULT_HERO_FRAMING.posX,
          posY: typeof hf.posY === 'number' ? Math.min(100, Math.max(0, hf.posY)) : DEFAULT_HERO_FRAMING.posY,
          fit: hf.fit === 'cover' ? 'cover' : 'contain',
          align: hf.align === 'left' || hf.align === 'right' || hf.align === 'center' ? hf.align : 'center',
          showHeroText: Boolean(hf.showHeroText),
          heroTitle: typeof hf.heroTitle === 'string' ? hf.heroTitle : DEFAULT_HERO_FRAMING.heroTitle,
          heroSubtitle: typeof hf.heroSubtitle === 'string' ? hf.heroSubtitle : DEFAULT_HERO_FRAMING.heroSubtitle,
        };
        setHeroFraming(nextFraming);
        latestConfigRef.current.heroFraming = nextFraming;
      }

      let restoredSections: CustomSection[] = localCustomSections;
      if (Array.isArray(data.customSections)) {
        restoredSections = data.customSections
          .filter(
            (s): s is CustomSection =>
              Boolean(
                s &&
                  typeof s === 'object' &&
                  typeof (s as CustomSection).id === 'string' &&
                  typeof (s as CustomSection).title === 'string',
              ),
          )
          .map((s) => ({
            ...s,
            id: sanitizeFirestoreId(s.id, 'sec'),
            customStickerDataUrl:
              typeof s.customStickerDataUrl === 'string' && s.customStickerDataUrl.trim()
                ? s.customStickerDataUrl
                : undefined,
            customStickerLabel:
              typeof s.customStickerLabel === 'string' && s.customStickerLabel.trim()
                ? s.customStickerLabel.trim()
                : undefined,
          }));
        setLocalCustomSections(restoredSections);
      }

      if (data.sectionColors && typeof data.sectionColors === 'object') {
        const sc = data.sectionColors as Record<string, unknown>;
        const nextColors: Partial<Record<BuiltinSectionId, string>> = {};
        BUILTIN_SECTION_IDS.forEach((key) => {
          if (typeof sc[key] === 'string' && sc[key].trim()) {
            nextColors[key] = (sc[key] as string).trim();
          }
        });
        setSectionColors(nextColors);
        latestConfigRef.current.sectionColors = nextColors;
      }

      let nextProfile = profile;
      if (data.profile && typeof data.profile === 'object') {
        const p = data.profile as Record<string, unknown>;
        nextProfile = {
          jobTitle:
            typeof p.jobTitle === 'string' && p.jobTitle.trim() ? p.jobTitle : DEFAULT_OWNER_PROFILE.jobTitle,
          phone: typeof p.phone === 'string' ? p.phone : DEFAULT_OWNER_PROFILE.phone,
          email: typeof p.email === 'string' && p.email.trim() ? p.email : DEFAULT_OWNER_PROFILE.email,
          aboutMe: typeof p.aboutMe === 'string' && p.aboutMe.trim() ? p.aboutMe : DEFAULT_OWNER_PROFILE.aboutMe,
        };
        setProfile(nextProfile);
        latestConfigRef.current.profile = nextProfile;
      }

      if (isCloudAdmin) {
        void (async () => {
          setCloudSyncBusy(true);
          try {
            await flushPublicConfigToCloud();
            await flushOwnerPrivateToCloud(nextProfile.email, nextProfile.phone);
            for (const sec of restoredSections) {
              await publishCustomSectionToCloud(sec, true);
            }
            for (const entry of restoredEntries) {
              await syncSingleEntryToCloud(entry, true);
            }
            setCloudConfigLoaded(true);
            setCloudHasEntries(true);
          } finally {
            setCloudSyncBusy(false);
          }
        })();
      }

      return {
        ok: true,
        message: isCloudAdmin
          ? `Restored ${restoredEntries.length} entries and started syncing everything to Firebase!`
          : `Restored ${restoredEntries.length} entries and all portfolio settings from backup.`,
        entriesCount: restoredEntries.length,
      };
    },
    [
      skills,
      localCustomSections,
      profile,
      isCloudAdmin,
      flushPublicConfigToCloud,
      flushOwnerPrivateToCloud,
      publishCustomSectionToCloud,
      syncSingleEntryToCloud,
    ],
  );

  return (
    <FolioContext.Provider
      value={{
        entries,
        skills,
        neededSkillsPool,
        learnedSkillsPool,
        siteTheme,
        heroImage,
        heroFraming,
        customSections,
        sectionColors,
        profile,
        isOwnerUnlocked,
        authReady,
        authUser,
        isCloudAdmin,
        cloudInitialized,
        cloudSyncBusy,
        cloudSyncError,
        signInOwnerWithGoogle,
        signOutGoogle,
        publishLocalStateToCloud,
        subscribeEntryComments,
        loadAllCommentsForAdmin,
        activeView,
        setActiveView,
        setSiteTheme,
        setHeroImage,
        resetHeroImage,
        updateHeroFraming,
        resetHeroFraming,
        updateProfile,
        addCustomSection,
        updateCustomSection,
        removeCustomSection,
        updateSectionColor,
        resetSectionColors,
        getSectionLabel,
        unlockOwner,
        lockOwner,
        addEntry,
        updateEntryMedia,
        updateEntryPosterFraming,
        updateEntryState,
        removeEntry,
        addEntryBranch,
        updateEntryBranch,
        removeEntryBranch,
        addComment,
        markCommentRead,
        markAllCommentsRead,
        replyToComment,
        addSkill,
        updateSkill,
        removeSkill,
        addNeededSkills,
        removeNeededSkill,
        addLearnedSkills,
        removeLearnedSkill,
        storageQuotaExceeded,
        exportPortfolioBackup,
        importPortfolioBackup,
      }}
    >
      {children}
    </FolioContext.Provider>
  );
}

export function useFolio() {
  const ctx = useContext(FolioContext);
  if (!ctx) {
    throw new Error('useFolio must be used within FolioProvider');
  }
  return ctx;
}
