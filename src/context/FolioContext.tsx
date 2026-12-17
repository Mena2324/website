import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_POSTER_FALLBACK,
  DEFAULT_SKILLS,
  ENTRY_STATE_OPTIONS,
  HERO_BANNER_IMAGE,
  INITIAL_ENTRIES,
  SECTION_LABELS,
} from '../data/initialEntries';
import type {
  AppView,
  BuiltinSectionId,
  CustomSection,
  EntryState,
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
  addComment: (entryId: string, author: string, text: string) => void;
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

function normalizeRating(value: unknown, fallback = 4.5): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  const clamped = Math.min(5, Math.max(0.5, value));
  return Math.round(clamped * 2) / 2;
}

function normalizeSkillTags(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  list.forEach((raw) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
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
    if (!trimmed || seen.has(trimmed)) return;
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
    if (!raw || typeof raw !== 'object') return;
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
    if (!raw || typeof raw !== 'object') return;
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
  return normalizeSkillTags(raw);
}

function collectEntryLearnedSkills(baseSkills: string[], entries: FolioEntry[]): string[] {
  const raw: string[] = [...baseSkills];
  entries.forEach((entry) => {
    (entry.skillsLearned || []).forEach((s) => raw.push(s));
    (entry.branches || []).forEach((branch) => {
      (branch.skillsLearned || []).forEach((s) => raw.push(s));
    });
  });
  return normalizeSkillTags(raw);
}

function hydrateNeededSkillsPool(entries: FolioEntry[]): string[] {
  try {
    const saved = localStorage.getItem(NEEDED_SKILLS_POOL_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return normalizeSkillTags(parsed);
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
        return normalizeSkillTags(parsed);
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
        (['uni', 'personal', 'competitions', 'classEvents', 'motorbike', 'archery'] as BuiltinSectionId[]).forEach((key) => {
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

export function FolioProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<FolioEntry[]>(hydrateEntries);
  const [skills, setSkills] = useState<string[]>(hydrateSkills);
  const [neededSkillsPool, setNeededSkillsPool] = useState<string[]>(() => hydrateNeededSkillsPool(entries));
  const [learnedSkillsPool, setLearnedSkillsPool] = useState<string[]>(() =>
    hydrateLearnedSkillsPool(skills, entries),
  );
  const [siteTheme, setSiteThemeState] = useState<SiteTheme>(hydrateTheme);
  const [heroImage, setHeroImageState] = useState<string>(hydrateHeroImage);
  const [heroFraming, setHeroFraming] = useState<HeroFraming>(hydrateHeroFraming);
  const [customSections, setCustomSections] = useState<CustomSection[]>(hydrateCustomSections);
  const [sectionColors, setSectionColors] = useState<Partial<Record<BuiltinSectionId, string>>>(hydrateSectionColors);
  const [profile, setProfile] = useState<OwnerProfile>(hydrateProfile);
  const [isOwnerUnlocked, setIsOwnerUnlocked] = useState<boolean>(hydrateOwnerUnlocked);
  const [storageQuotaExceeded, setStorageQuotaExceeded] = useState<boolean>(false);
  const [activeView, setActiveViewState] = useState<AppView>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      return 'admin';
    }
    return 'portfolio';
  });

  useEffect(() => {
    try {
      localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
      setStorageQuotaExceeded(false);
    } catch {
      setStorageQuotaExceeded(true);
    }
  }, [entries]);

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
      localStorage.setItem(CUSTOM_SECTIONS_STORAGE_KEY, JSON.stringify(customSections));
    } catch {
      // Ignore storage error
    }
  }, [customSections]);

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
  }, [isOwnerUnlocked]);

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

  const setSiteTheme = useCallback((theme: SiteTheme) => {
    setSiteThemeState(theme);
  }, []);

  const setHeroImage = useCallback((url: string) => {
    const clean = url.trim();
    setHeroImageState(clean || HERO_BANNER_IMAGE);
  }, []);

  const resetHeroImage = useCallback(() => {
    setHeroImageState(HERO_BANNER_IMAGE);
  }, []);

  const updateHeroFraming = useCallback((updates: Partial<HeroFraming>) => {
    setHeroFraming((prev) => ({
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
    }));
  }, []);

  const resetHeroFraming = useCallback(() => {
    setHeroFraming(DEFAULT_HERO_FRAMING);
  }, []);

  const updateProfile = useCallback((updates: Partial<OwnerProfile>) => {
    setProfile((prev) => ({
      jobTitle: updates.jobTitle !== undefined ? updates.jobTitle.trim() : prev.jobTitle,
      phone: updates.phone !== undefined ? updates.phone.trim() : prev.phone,
      email: updates.email !== undefined ? updates.email.trim() : prev.email,
      aboutMe: updates.aboutMe !== undefined ? updates.aboutMe.trim() : prev.aboutMe,
    }));
  }, []);

  const addCustomSection = useCallback((payload: Omit<CustomSection, 'id'>): CustomSection => {
    const cleanTitle = payload.title.trim() || 'New Collection';
    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const created: CustomSection = {
      id: `sec-${slug || 'custom'}-${Date.now()}`,
      title: cleanTitle,
      subtitle: payload.subtitle.trim() || 'Custom Section',
      colorHex: payload.colorHex || '#1E293B',
      layout: payload.layout || 'grid',
      stickerKey: payload.stickerKey || 'personal',
      customStickerDataUrl: payload.customStickerDataUrl?.trim() || undefined,
      customStickerLabel: payload.customStickerLabel?.trim() || undefined,
    };
    setCustomSections((prev) => [...prev, created]);
    return created;
  }, []);

  const updateCustomSection = useCallback((id: string, updates: Partial<Omit<CustomSection, 'id'>>) => {
    setCustomSections((prev) =>
      prev.map((sec) => (sec.id === id ? { ...sec, ...updates } : sec)),
    );
    if (updates.title) {
      const nextLabel = updates.title.trim();
      if (nextLabel) {
        setEntries((prev) =>
          prev.map((entry) => (entry.section === id ? { ...entry, categoryLabel: nextLabel } : entry)),
        );
      }
    }
  }, []);

  const removeCustomSection = useCallback((id: string) => {
    setCustomSections((prev) => prev.filter((sec) => sec.id !== id));
  }, []);

  const updateSectionColor = useCallback((sectionId: BuiltinSectionId, hex: string) => {
    const clean = hex.trim();
    if (!clean) return;
    setSectionColors((prev) => ({ ...prev, [sectionId]: clean }));
  }, []);

  const resetSectionColors = useCallback(() => {
    setSectionColors({});
  }, []);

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
      setIsOwnerUnlocked(true);
      return true;
    }
    return false;
  }, []);

  const lockOwner = useCallback(() => {
    setIsOwnerUnlocked(false);
  }, []);

  const addNeededSkills = useCallback((skillsToAdd: string[]) => {
    const cleanBatch = normalizeSkillTags(skillsToAdd);
    if (cleanBatch.length === 0) return;
    setNeededSkillsPool((prev) => normalizeSkillTags([...prev, ...cleanBatch]));
  }, []);

  const removeNeededSkill = useCallback((skill: string) => {
    const key = skill.trim().toLowerCase();
    if (!key) return;
    setNeededSkillsPool((prev) => prev.filter((item) => item.trim().toLowerCase() !== key));
  }, []);

  const addLearnedSkills = useCallback((skillsToAdd: string[]) => {
    const cleanBatch = normalizeSkillTags(skillsToAdd);
    if (cleanBatch.length === 0) return;
    setLearnedSkillsPool((prev) => normalizeSkillTags([...prev, ...cleanBatch]));
  }, []);

  const removeLearnedSkill = useCallback((skill: string) => {
    const key = skill.trim().toLowerCase();
    if (!key) return;
    setLearnedSkillsPool((prev) => prev.filter((item) => item.trim().toLowerCase() !== key));
  }, []);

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
      setEntries((prev) => [newEntry, ...prev]);
      const branchNeeded = (newEntry.branches || []).flatMap((b) => b.skillsNeeded || []);
      const branchLearned = (newEntry.branches || []).flatMap((b) => b.skillsLearned || []);
      addNeededSkills([...(newEntry.skillsNeeded || []), ...branchNeeded]);
      addLearnedSkills([...(newEntry.skillsLearned || []), ...branchLearned]);
      return newEntry;
    },
    [getSectionLabel, addNeededSkills, addLearnedSkills],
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
      setEntries((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextSection = updates.section !== undefined ? updates.section : item.section;
          const nextPeriod =
            updates.period !== undefined && updates.period.trim() ? updates.period.trim() : item.period;
          const yearMatch = nextPeriod.match(/\d{4}/);
          return {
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
            describe: updates.describe !== undefined && updates.describe.trim() ? updates.describe.trim() : item.describe,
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
        }),
      );
    },
    [getSectionLabel],
  );

  const updateEntryPosterFraming = useCallback((id: string, updates: Partial<PosterFraming>) => {
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const base = normalizePosterFraming(item.posterFraming) || DEFAULT_POSTER_FRAMING;
        return {
          ...item,
          posterFraming: normalizePosterFraming({ ...base, ...updates }),
        };
      }),
    );
  }, []);

  const updateEntryState = useCallback((id: string, state: EntryState) => {
    setEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, state: normalizeEntryState(state, item.state) } : item)),
    );
  }, []);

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
      setEntries((prev) =>
        prev.map((item) => {
          if (item.id !== entryId) return item;
          return {
            ...item,
            branches: [...(item.branches || []), created],
          };
        }),
      );
      addNeededSkills(created.skillsNeeded || []);
      addLearnedSkills(created.skillsLearned || []);
    },
    [addNeededSkills, addLearnedSkills],
  );

  const updateEntryBranch = useCallback(
    (entryId: string, branchId: string, updates: Partial<Omit<FolioMediaBranch, 'id'>>) => {
      setEntries((prev) =>
        prev.map((item) => {
          if (item.id !== entryId) return item;
          return {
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
                      updates.certificateImage !== undefined
                        ? updates.certificateImage.trim()
                        : b.certificateImage,
                    galleryImages:
                      updates.galleryImages !== undefined
                        ? normalizeGalleryImages(updates.galleryImages)
                        : b.galleryImages || [],
                    youtubeUrl:
                      updates.youtubeUrl !== undefined ? updates.youtubeUrl.trim() : b.youtubeUrl,
                    resources:
                      updates.resources !== undefined
                        ? normalizeResources(updates.resources)
                        : b.resources || [],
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
        }),
      );
    },
    [],
  );

  const removeEntry = useCallback((id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const removeEntryBranch = useCallback((entryId: string, branchId: string) => {
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== entryId) return item;
        return {
          ...item,
          branches: (item.branches || []).filter((b) => b.id !== branchId),
        };
      }),
    );
  }, []);

  const addComment = useCallback((entryId: string, author: string, text: string) => {
    const cleanAuthor = author.trim();
    const cleanText = text.trim();
    if (!cleanAuthor || !cleanText) return;
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== entryId) return item;
        return {
          ...item,
          comments: [
            ...(item.comments || []),
            {
              id: `comment-${Date.now()}`,
              author: cleanAuthor,
              date: 'Just now',
              text: cleanText,
              unread: true,
            },
          ],
        };
      }),
    );
  }, []);

  const markCommentRead = useCallback((entryId: string, commentIdx: number) => {
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== entryId) return item;
        const nextComments = (item.comments || []).map((c, idx) =>
          idx === commentIdx ? { ...c, unread: false } : c,
        );
        return { ...item, comments: nextComments };
      }),
    );
  }, []);

  const markAllCommentsRead = useCallback(() => {
    setEntries((prev) =>
      prev.map((item) => ({
        ...item,
        comments: (item.comments || []).map((c) => ({ ...c, unread: false })),
      })),
    );
  }, []);

  const replyToComment = useCallback((entryId: string, commentIdx: number, replyText: string) => {
    const cleanReply = replyText.trim();
    if (!cleanReply) return;
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== entryId) return item;
        const nextComments = (item.comments || []).map((c, idx) =>
          idx === commentIdx ? { ...c, ownerReply: cleanReply, unread: false } : c,
        );
        return { ...item, comments: nextComments };
      }),
    );
  }, []);

  const addSkill = useCallback((skill: string): boolean => {
    const clean = skill.trim();
    if (!clean) return false;
    let added = false;
    setSkills((prev) => {
      if (prev.some((s) => s.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      added = true;
      return [...prev, clean];
    });
    return added;
  }, []);

  const updateSkill = useCallback((index: number, nextSkill: string): boolean => {
    const clean = nextSkill.trim();
    if (!clean) return false;
    setSkills((prev) => prev.map((s, idx) => (idx === index ? clean : s)));
    return true;
  }, []);

  const removeSkill = useCallback((index: number) => {
    setSkills((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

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
          id: typeof item.id === 'string' && item.id.trim() ? item.id : `restored-${Date.now()}-${idx}`,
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

      setEntries(restoredEntries);

      const restoredSkills = Array.isArray(data.skills) ? normalizeSkillTags(data.skills) : skills;
      if (Array.isArray(data.skills)) {
        setSkills(restoredSkills);
      }

      if (Array.isArray(data.neededSkillsPool)) {
        setNeededSkillsPool(normalizeSkillTags(data.neededSkillsPool));
      } else {
        setNeededSkillsPool(collectEntryNeededSkills(restoredEntries));
      }

      if (Array.isArray(data.learnedSkillsPool)) {
        setLearnedSkillsPool(normalizeSkillTags(data.learnedSkillsPool));
      } else {
        setLearnedSkillsPool(collectEntryLearnedSkills(restoredSkills, restoredEntries));
      }

      if (data.siteTheme === 'day' || data.siteTheme === 'night') {
        setSiteThemeState(data.siteTheme);
      }

      if (typeof data.heroImage === 'string' && data.heroImage.trim()) {
        setHeroImageState(data.heroImage.trim());
      }

      if (data.heroFraming && typeof data.heroFraming === 'object') {
        const hf = data.heroFraming as Record<string, unknown>;
        setHeroFraming({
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
        });
      }

      if (Array.isArray(data.customSections)) {
        setCustomSections(
          data.customSections
            .filter(
              (s): s is CustomSection =>
                Boolean(s && typeof s === 'object' && typeof (s as CustomSection).id === 'string' && typeof (s as CustomSection).title === 'string'),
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
            })),
        );
      }

      if (data.sectionColors && typeof data.sectionColors === 'object') {
        const sc = data.sectionColors as Record<string, unknown>;
        const nextColors: Partial<Record<BuiltinSectionId, string>> = {};
        (['uni', 'personal', 'competitions', 'classEvents', 'motorbike', 'archery'] as BuiltinSectionId[]).forEach((key) => {
          if (typeof sc[key] === 'string' && sc[key].trim()) {
            nextColors[key] = (sc[key] as string).trim();
          }
        });
        setSectionColors(nextColors);
      }

      if (data.profile && typeof data.profile === 'object') {
        const p = data.profile as Record<string, unknown>;
        setProfile({
          jobTitle:
            typeof p.jobTitle === 'string' && p.jobTitle.trim() ? p.jobTitle : DEFAULT_OWNER_PROFILE.jobTitle,
          phone: typeof p.phone === 'string' ? p.phone : DEFAULT_OWNER_PROFILE.phone,
          email: typeof p.email === 'string' && p.email.trim() ? p.email : DEFAULT_OWNER_PROFILE.email,
          aboutMe:
            typeof p.aboutMe === 'string' && p.aboutMe.trim() ? p.aboutMe : DEFAULT_OWNER_PROFILE.aboutMe,
        });
      }

      return {
        ok: true,
        message: `Restored ${restoredEntries.length} entries and all portfolio settings from backup.`,
        entriesCount: restoredEntries.length,
      };
    },
    [skills],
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
