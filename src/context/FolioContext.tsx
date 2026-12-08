import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_POSTER_FALLBACK, DEFAULT_SKILLS, INITIAL_ENTRIES, SECTION_LABELS } from '../data/initialEntries';
import type { AppView, FolioEntry, NewEntryPayload } from '../types/folio';

const ENTRIES_STORAGE_KEY = 'atelier_folio_entries_v2';
const SKILLS_STORAGE_KEY = 'atelier_folio_skills_v1';
const OWNER_UNLOCK_KEY = 'atelier_folio_owner_unlocked_v2';
export const OWNER_PIN = '2149';

interface FolioContextValue {
  entries: FolioEntry[];
  skills: string[];
  isOwnerUnlocked: boolean;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  unlockOwner: (pin: string) => boolean;
  lockOwner: () => void;
  addEntry: (payload: NewEntryPayload, sourceLabel?: string) => FolioEntry;
  updateEntryMedia: (id: string, updates: { poster: string; youtubeUrl: string; describe?: string }) => void;
  addComment: (entryId: string, author: string, text: string) => void;
  markCommentRead: (entryId: string, commentIdx: number) => void;
  markAllCommentsRead: () => void;
  replyToComment: (entryId: string, commentIdx: number, replyText: string) => void;
  addSkill: (skill: string) => boolean;
  updateSkill: (index: number, nextSkill: string) => boolean;
  removeSkill: (index: number) => void;
}

const FolioContext = createContext<FolioContextValue | null>(null);

function hydrateEntries(): FolioEntry[] {
  try {
    const saved = localStorage.getItem(ENTRIES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => ({
          ...item,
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

function hydrateOwnerUnlocked(): boolean {
  try {
    return localStorage.getItem(OWNER_UNLOCK_KEY) === 'true';
  } catch {
    return false;
  }
}

export function FolioProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<FolioEntry[]>(hydrateEntries);
  const [skills, setSkills] = useState<string[]>(hydrateSkills);
  const [isOwnerUnlocked, setIsOwnerUnlocked] = useState<boolean>(hydrateOwnerUnlocked);
  const [activeView, setActiveViewState] = useState<AppView>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      return 'admin';
    }
    return 'portfolio';
  });

  useEffect(() => {
    try {
      localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore quota errors on private browsing
    }
  }, [entries]);

  useEffect(() => {
    try {
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(skills));
    } catch {
      // Ignore quota errors
    }
  }, [skills]);

  useEffect(() => {
    try {
      localStorage.setItem(OWNER_UNLOCK_KEY, String(isOwnerUnlocked));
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

  const addEntry = useCallback((payload: NewEntryPayload, sourceLabel = 'Owner Media Studio'): FolioEntry => {
    const cleanPeriod = payload.period.trim() || 'Dec 2026';
    const yearMatch = cleanPeriod.match(/\d{4}/);
    const newEntry: FolioEntry = {
      id: `entry-${Date.now()}`,
      section: payload.section,
      categoryLabel: SECTION_LABELS[payload.section] || 'Project',
      title: payload.title.trim() || 'New Poster & Video Entry',
      period: cleanPeriod,
      year: yearMatch ? yearMatch[0] : '2026',
      state: payload.state || 'Completed',
      rating: 4.5,
      rateNote: payload.rateNote || `Added via ${sourceLabel}.`,
      poster: payload.poster.trim() || DEFAULT_POSTER_FALLBACK,
      youtubeUrl: payload.youtubeUrl.trim(),
      describe: payload.describe.trim() || 'Poster and unlisted YouTube demonstration added by owner.',
      problem: 'Initial prototype setup documented in video.',
      solution: 'Verified solution and uploaded poster.',
      comments: [],
    };
    setEntries((prev) => [newEntry, ...prev]);
    return newEntry;
  }, []);

  const updateEntryMedia = useCallback(
    (id: string, updates: { poster: string; youtubeUrl: string; describe?: string }) => {
      setEntries((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            poster: updates.poster.trim() || DEFAULT_POSTER_FALLBACK,
            youtubeUrl: updates.youtubeUrl.trim(),
            describe: updates.describe !== undefined && updates.describe.trim() ? updates.describe.trim() : item.describe,
          };
        }),
      );
    },
    [],
  );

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

  return (
    <FolioContext.Provider
      value={{
        entries,
        skills,
        isOwnerUnlocked,
        activeView,
        setActiveView,
        unlockOwner,
        lockOwner,
        addEntry,
        updateEntryMedia,
        addComment,
        markCommentRead,
        markAllCommentsRead,
        replyToComment,
        addSkill,
        updateSkill,
        removeSkill,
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
