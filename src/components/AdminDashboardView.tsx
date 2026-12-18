import React, { useMemo, useRef, useState } from 'react';
import { DEFAULT_BUILTIN_SECTION_COLORS, OWNER_PIN, useFolio } from '../context/FolioContext';
import {
  DEFAULT_POSTER_FALLBACK,
  ENTRY_STATE_OPTIONS,
  getStateBadgeClass,
  HERO_BANNER_IMAGE,
  PIXEL_ART_COMPANIONS,
  parseYouTubeId,
} from '../data/initialEntries';
import type {
  BuiltinSectionId,
  EntryState,
  FolioComment,
  FolioEntry,
  FolioResourceLink,
  PosterFraming,
  SectionId,
} from '../types/folio';
import { buildBandPaletteFromHex } from '../utils/scrollColor';
import { downloadPortfolioBackup, readJsonBackupFile } from '../utils/backupFile';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import {
  type BranchDraft,
  BranchFieldsEditor,
  branchToDraft,
  createEmptyBranchDraft,
  draftToBranchPayload,
  hasBranchDraftContent,
} from './BranchFieldsEditor';
import { GalleryImagesEditor } from './GalleryImagesEditor';
import { HeroAtmosphereBackdrop } from './HeroAtmosphereBackdrop';
import { LOCAL_STICKER_FALLBACKS, PixelSprite } from './PixelSprite';
import {
  DEFAULT_CARD_POSTER_FRAMING,
  getPosterImageClass,
  getPosterImageStyle,
  PosterZoomEditor,
} from './PosterZoomEditor';
import { ResilientImage } from './ResilientImage';
import { ResourceLinksEditor } from './ResourceLinksEditor';
import { downloadStickerImage, SectionStickerCreator } from './SectionStickerCreator';
import { SkillTagBoxInput } from './SkillTagBoxInput';
import { StarRatingInput } from './StarRating';
import {
  applyAppUpdate,
  checkForAppUpdate,
  getSwUpdateState,
  subscribeSwUpdateState,
} from '../pwa/swUpdates';

const SECTION_COLOR_SWATCHES = [
  { label: 'Deep Teal', hex: '#0F766E' },
  { label: 'Cosmic Violet', hex: '#5B21B6' },
  { label: 'Slate Night', hex: '#1E293B' },
  { label: 'Berry Plum', hex: '#9D174D' },
  { label: 'Warm Terracotta', hex: '#9A3412' },
  { label: 'Soft Lavender', hex: '#C9B5E0' },
  { label: 'Cobalt Blue', hex: '#005A9C' },
  { label: 'Warm Cream', hex: '#FCF9EC' },
];

function YouTubePreviewBox({ url, emptyMsg }: { url: string; emptyMsg: string }) {
  const id = parseYouTubeId(url);
  if (id) {
    return (
      <div className="w-full aspect-video rounded-md border border-outline-variant bg-primary text-on-primary flex flex-col items-center justify-center gap-2 p-4 text-center overflow-hidden">
        <div className="w-12 h-12 rounded-full bg-secondary text-on-secondary flex items-center justify-center">
          <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
            play_arrow
          </span>
        </div>
        <span className="font-title text-title-md text-on-primary">Unlisted YouTube Linked</span>
        <span className="font-label text-label-sm text-primary-container tabular-nums">Video ID: {id}</span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm hover:bg-tertiary-container"
        >
          Open Unlisted Video ↗
        </a>
      </div>
    );
  }

  return (
    <div className="w-full aspect-video rounded-md border border-outline-variant bg-primary text-on-primary flex flex-col items-center justify-center p-4 text-center overflow-hidden">
      <span className="material-symbols-outlined text-[28px] mb-1" aria-hidden="true">
        smart_display
      </span>
      <p className="font-body text-body-md text-primary-container">{emptyMsg}</p>
    </div>
  );
}

export function AdminDashboardView() {
  const {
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
    authUser,
    isCloudAdmin,
    cloudInitialized,
    cloudSyncBusy,
    cloudSyncError,
    signInOwnerWithGoogle,
    signOutGoogle,
    publishLocalStateToCloud,
    loadAllCommentsForAdmin,
    unlockOwner,
    lockOwner,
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
    addEntry,
    updateEntryMedia,
    updateEntryPosterFraming,
    updateEntryState,
    removeEntry,
    addEntryBranch,
    updateEntryBranch,
    removeEntryBranch,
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
  } = useFolio();

  const [adminSessionVerified, setAdminSessionVerified] = useState(false);
  const isLocked = !(isCloudAdmin || (isOwnerUnlocked && adminSessionVerified));
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const [cloudPublishStatus, setCloudPublishStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const [activeTab, setActiveTab] = useState<'make-new' | 'update-media' | 'design-studio' | 'visitor-responses'>(
    'make-new',
  );

  // Make New Media form state
  const [newTitle, setNewTitle] = useState('');
  const [newSection, setNewSection] = useState<SectionId>('uni');
  const [newPeriod, setNewPeriod] = useState('');
  const [newState, setNewState] = useState<EntryState>('Completed');
  const [newPosterUrl, setNewPosterUrl] = useState(DEFAULT_POSTER_FALLBACK);
  const [newPosterFraming, setNewPosterFraming] = useState<PosterFraming>(DEFAULT_CARD_POSTER_FRAMING);
  const [newCertificateUrl, setNewCertificateUrl] = useState('');
  const [newGalleryImages, setNewGalleryImages] = useState<string[]>([]);
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newResources, setNewResources] = useState<FolioResourceLink[]>([]);
  const [newDescription, setNewDescription] = useState('');
  const [newRating, setNewRating] = useState<number>(4.5);
  const [newRateNote, setNewRateNote] = useState('');
  const [newSkillsNeeded, setNewSkillsNeeded] = useState<string[]>([]);
  const [newSkillsLearned, setNewSkillsLearned] = useState<string[]>([]);
  const [syncNewSkillsToProfile, setSyncNewSkillsToProfile] = useState(false);
  const [showNewProblemSolution, setShowNewProblemSolution] = useState(false);
  const [newProblem, setNewProblem] = useState('');
  const [newSolution, setNewSolution] = useState('');
  const [newBranches, setNewBranches] = useState<BranchDraft[]>([]);
  const [newToastVisible, setNewToastVisible] = useState(false);

  // Update Media state
  const [inventorySectionFilter, setInventorySectionFilter] = useState<string>('all');
  const [inventoryVideoFilter, setInventoryVideoFilter] = useState<string>('all');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPeriod, setEditPeriod] = useState('');
  const [editSection, setEditSection] = useState<SectionId>('uni');
  const [editState, setEditState] = useState<EntryState>('Completed');
  const [editPosterUrl, setEditPosterUrl] = useState('');
  const [editPosterFraming, setEditPosterFraming] = useState<PosterFraming>(DEFAULT_CARD_POSTER_FRAMING);
  const [editCertificateUrl, setEditCertificateUrl] = useState('');
  const [editGalleryImages, setEditGalleryImages] = useState<string[]>([]);
  const [editYoutubeUrl, setEditYoutubeUrl] = useState('');
  const [editResources, setEditResources] = useState<FolioResourceLink[]>([]);
  const [editDescription, setEditDescription] = useState('');
  const [editRating, setEditRating] = useState<number>(4.5);
  const [editRateNote, setEditRateNote] = useState('');
  const [editSkillsNeeded, setEditSkillsNeeded] = useState<string[]>([]);
  const [editSkillsLearned, setEditSkillsLearned] = useState<string[]>([]);
  const [syncEditSkillsToProfile, setSyncEditSkillsToProfile] = useState(false);
  const [showEditProblemSolution, setShowEditProblemSolution] = useState(false);
  const [editProblem, setEditProblem] = useState('');
  const [editSolution, setEditSolution] = useState('');
  const [updateToastVisible, setUpdateToastVisible] = useState(false);
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(null);

  // Branch Update Editor state (inside Update Media)
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [branchDraft, setBranchDraft] = useState<BranchDraft>(createEmptyBranchDraft);
  const [branchToast, setBranchToast] = useState<string | null>(null);

  // Appearance, Hero Image & Custom Section state
  const [heroUrlDraft, setHeroUrlDraft] = useState(heroImage);
  const [heroToast, setHeroToast] = useState<string | null>(null);
  const [sectionTitleInput, setSectionTitleInput] = useState('');
  const [sectionSubtitleInput, setSectionSubtitleInput] = useState('');
  const [sectionColorInput, setSectionColorInput] = useState('#0F766E');
  const [sectionLayoutInput, setSectionLayoutInput] = useState<'grid' | 'horizontal'>('grid');
  const [sectionStickerInput, setSectionStickerInput] = useState<BuiltinSectionId>('personal');
  const [sectionCustomStickerUrl, setSectionCustomStickerUrl] = useState<string | undefined>(undefined);
  const [sectionCustomStickerLabel, setSectionCustomStickerLabel] = useState<string | undefined>(undefined);
  const [editingStickerSectionId, setEditingStickerSectionId] = useState<string | null>(null);
  const [sectionToast, setSectionToast] = useState<string | null>(null);
  const [swState, setSwState] = useState(getSwUpdateState);

  React.useEffect(() => {
    return subscribeSwUpdateState(setSwState);
  }, []);

  React.useEffect(() => {
    if (!isLocked && activeTab === 'visitor-responses' && isCloudAdmin) {
      void loadAllCommentsForAdmin();
    }
  }, [isLocked, activeTab, isCloudAdmin, loadAllCommentsForAdmin]);

  // Summary Skills Editor state
  const [skillInput, setSkillInput] = useState('');
  const [editingSkillIdx, setEditingSkillIdx] = useState<number | null>(null);
  const [editingSkillValue, setEditingSkillValue] = useState('');
  const [skillToast, setSkillToast] = useState<string | null>(null);

  // Job Title & Contact Profile Editor state
  const [jobTitleDraft, setJobTitleDraft] = useState(profile.jobTitle);
  const [phoneDraft, setPhoneDraft] = useState(profile.phone);
  const [emailDraft, setEmailDraft] = useState(profile.email);
  const [aboutMeDraft, setAboutMeDraft] = useState(profile.aboutMe);
  const [profileToast, setProfileToast] = useState<string | null>(null);

  // Messages inbox state
  const [messagesFilter, setMessagesFilter] = useState<'all' | 'unread'>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Local Laptop Backup & Restore state
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const backupUploadInputRef = useRef<HTMLInputElement | null>(null);

  const newTitleRef = useRef<HTMLInputElement | null>(null);
  const makeNewSectionRef = useRef<HTMLElement | null>(null);
  const updateEditorRef = useRef<HTMLDivElement | null>(null);

  const stats = useMemo(() => {
    const total = entries.length;
    const withPosters = entries.filter((e) => Boolean(e.poster)).length;
    const withVideos = entries.filter((e) => Boolean(parseYouTubeId(e.youtubeUrl))).length;
    return {
      total,
      withPosters,
      withVideos,
      missingVideos: total - withVideos,
    };
  }, [entries]);

  const filteredInventory = useMemo(() => {
    return entries.filter((item) => {
      if (inventorySectionFilter !== 'all' && item.section !== inventorySectionFilter) return false;
      const hasVid = Boolean(parseYouTubeId(item.youtubeUrl));
      if (inventoryVideoFilter === 'has-video' && !hasVid) return false;
      if (inventoryVideoFilter === 'no-video' && hasVid) return false;
      return true;
    });
  }, [entries, inventorySectionFilter, inventoryVideoFilter]);

  const editingEntry = useMemo(
    () => entries.find((e) => e.id === editingEntryId) || null,
    [entries, editingEntryId],
  );

  const allMessages = useMemo(() => {
    const list: { entry: FolioEntry; comment: FolioComment; idx: number; key: string }[] = [];
    entries.forEach((entry) => {
      (entry.comments || []).forEach((comment, idx) => {
        list.push({
          entry,
          comment,
          idx,
          key: `${entry.id}-${idx}`,
        });
      });
    });
    return list;
  }, [entries]);

  const unreadCount = useMemo(
    () => allMessages.filter((m) => m.comment.unread !== false).length,
    [allMessages],
  );

  const visibleMessages = useMemo(() => {
    if (messagesFilter === 'unread') {
      return allMessages.filter((m) => m.comment.unread !== false);
    }
    return allMessages;
  }, [allMessages, messagesFilter]);

  const handleLock = () => {
    setAdminSessionVerified(false);
    lockOwner();
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === OWNER_PIN) {
      unlockOwner(pinInput);
      setAdminSessionVerified(true);
      setPinError(false);
      setPinInput('');
    } else {
      setPinError(true);
    }
  };

  const handleFileToDataUrl = async (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void,
    maxDimension = 1200,
  ) => {
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, maxDimension, 0.84);
      onLoaded(dataUrl);
    } catch {
      // Ignore unreadable file
    }
  };

  const handleMakeNewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const stagedBranches = newBranches
      .filter((b) => hasBranchDraftContent(b))
      .map((b, idx) => ({
        id: `branch-${Date.now()}-${idx}`,
        ...draftToBranchPayload(b, `Branch ${idx + 1}`),
      }));

    addEntry(
      {
        title: newTitle,
        section: newSection,
        period: newPeriod,
        state: newState,
        poster: newPosterUrl,
        posterFraming: newPosterFraming,
        certificateImage: newCertificateUrl,
        galleryImages: newGalleryImages,
        branches: stagedBranches,
        youtubeUrl: newYoutubeUrl,
        resources: newResources,
        describe: newDescription,
        problem: newProblem,
        solution: newSolution,
        skillsNeeded: newSkillsNeeded,
        skillsLearned: newSkillsLearned,
        rating: newRating,
        rateNote: newRateNote,
      },
      'Owner Media Dashboard',
    );
    if (syncNewSkillsToProfile) {
      [...newSkillsNeeded, ...newSkillsLearned].forEach((s) => addSkill(s));
    }
    setNewTitle('');
    setNewPeriod('');
    setNewState('Completed');
    setNewPosterUrl(DEFAULT_POSTER_FALLBACK);
    setNewPosterFraming(DEFAULT_CARD_POSTER_FRAMING);
    setNewCertificateUrl('');
    setNewGalleryImages([]);
    setNewYoutubeUrl('');
    setNewResources([]);
    setNewDescription('');
    setNewRating(4.5);
    setNewRateNote('');
    setNewSkillsNeeded([]);
    setNewSkillsLearned([]);
    setNewProblem('');
    setNewSolution('');
    setShowNewProblemSolution(false);
    setNewBranches([]);
    setNewToastVisible(true);
    setTimeout(() => setNewToastVisible(false), 2600);
  };

  const openUpdateEditor = (item: FolioEntry) => {
    setConfirmDeleteEntryId(null);
    setEditingEntryId(item.id);
    setEditTitle(item.title || '');
    setEditPeriod(item.period || '');
    setEditSection(item.section || 'uni');
    setEditState(item.state || 'Completed');
    setEditPosterUrl(item.poster || DEFAULT_POSTER_FALLBACK);
    setEditPosterFraming(item.posterFraming || DEFAULT_CARD_POSTER_FRAMING);
    setEditCertificateUrl(item.certificateImage || '');
    setEditGalleryImages(item.galleryImages || []);
    setEditYoutubeUrl(item.youtubeUrl || '');
    setEditResources(item.resources || []);
    setEditDescription(item.describe || '');
    setEditRating(item.rating ?? 4.5);
    setEditRateNote(item.rateNote || '');
    setEditSkillsNeeded(item.skillsNeeded || []);
    setEditSkillsLearned(item.skillsLearned || []);
    setEditProblem(item.problem || '');
    setEditSolution(item.solution || '');
    setShowEditProblemSolution(false);
    setEditingBranchId(null);
    setBranchDraft(createEmptyBranchDraft());
    requestAnimationFrame(() => {
      updateEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntryId) return;
    updateEntryMedia(editingEntryId, {
      title: editTitle,
      period: editPeriod,
      section: editSection,
      state: editState,
      poster: editPosterUrl,
      posterFraming: editPosterFraming,
      certificateImage: editCertificateUrl,
      galleryImages: editGalleryImages,
      youtubeUrl: editYoutubeUrl,
      resources: editResources,
      describe: editDescription,
      problem: editProblem,
      solution: editSolution,
      skillsNeeded: editSkillsNeeded,
      skillsLearned: editSkillsLearned,
      rating: editRating,
      rateNote: editRateNote,
    });
    if (syncEditSkillsToProfile) {
      [...editSkillsNeeded, ...editSkillsLearned].forEach((s) => addSkill(s));
    }
    setUpdateToastVisible(true);
    setTimeout(() => setUpdateToastVisible(false), 2600);
  };

  const handleSaveBranchToEntry = () => {
    if (!editingEntryId || !hasBranchDraftContent(branchDraft)) {
      return;
    }
    const payload = draftToBranchPayload(branchDraft, 'Milestone Update');
    if (editingBranchId) {
      updateEntryBranch(editingEntryId, editingBranchId, payload);
      setEditingBranchId(null);
      setBranchToast('Saved branch stage, pictures, links & details.');
    } else {
      addEntryBranch(editingEntryId, payload);
      setBranchToast('Added new branch update with stage, pictures & links.');
    }
    setBranchDraft(createEmptyBranchDraft());
    setTimeout(() => setBranchToast(null), 2600);
  };

  const showSkillToast = (msg: string) => {
    setSkillToast(msg);
    setTimeout(() => setSkillToast(null), 2400);
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillInput.trim()) return;
    const added = addSkill(skillInput);
    if (added) {
      showSkillToast(`Added skill "${skillInput.trim()}".`);
      setSkillInput('');
    } else {
      showSkillToast('Skill already exists or is empty.');
    }
  };

  const handleSaveSkillEdit = (idx: number) => {
    if (!editingSkillValue.trim()) return;
    updateSkill(idx, editingSkillValue);
    setEditingSkillIdx(null);
    setEditingSkillValue('');
    showSkillToast('Updated summary skill.');
  };

  const handleDownloadBackup = () => {
    const backup = exportPortfolioBackup();
    downloadPortfolioBackup(backup);
    setBackupStatus({
      ok: true,
      text: `Saved backup file to your laptop (${backup.entries.length} entries, skills, photos & settings).`,
    });
  };

  const handleUploadBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await readJsonBackupFile(file);
      const res = importPortfolioBackup(parsed);
      setBackupStatus({ ok: res.ok, text: res.message });
      if (res.ok && parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;
        if (typeof obj.heroImage === 'string' && obj.heroImage.trim()) {
          setHeroUrlDraft(obj.heroImage.trim());
        }
        if (obj.profile && typeof obj.profile === 'object') {
          const p = obj.profile as Record<string, unknown>;
          if (typeof p.jobTitle === 'string') setJobTitleDraft(p.jobTitle);
          if (typeof p.phone === 'string') setPhoneDraft(p.phone);
          if (typeof p.email === 'string') setEmailDraft(p.email);
          if (typeof p.aboutMe === 'string') setAboutMeDraft(p.aboutMe);
        }
        setEditingEntryId(null);
      }
    } catch (err) {
      setBackupStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to upload backup file.',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Shared Top Bar */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-page-margin py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px] sm:text-[20px]" aria-hidden="true">
                auto_stories
              </span>
            </div>
            <div className="min-w-0">
              <span className="font-headline text-title-md sm:text-headline-md text-on-surface block truncate">
                MENATALLA ZAKY
              </span>
              <span className="font-label text-label-sm text-on-surface-variant block truncate">
                <span className="sm:hidden">Owner Admin</span>
                <span className="hidden sm:inline">Owner Admin · Posters &amp; Unlisted Videos</span>
              </span>
            </div>
            <div className="hidden sm:flex items-center pl-3 ml-1 border-l border-outline-variant shrink-0">
              <div className="w-10 h-10 rounded overflow-hidden border border-outline-variant bg-surface-card">
                <PixelSprite companionKey="personal" compact className="w-full h-full" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm whitespace-nowrap">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {isLocked ? 'lock' : 'verified_user'}
              </span>
              <span>{isLocked ? 'Locked' : 'Owner Access Active'}</span>
            </span>

            {!isLocked && (
              <button
                type="button"
                onClick={handleLock}
                aria-label="Lock Admin"
                className="inline-flex items-center justify-center gap-2 w-9 h-9 sm:w-auto sm:h-auto sm:px-4 sm:py-2 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container hover:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary whitespace-nowrap transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                  lock
                </span>
                <span className="hidden sm:inline font-label text-label-lg">Lock Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveView('portfolio')}
              className="inline-flex items-center justify-center gap-1 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded bg-primary text-on-primary hover:bg-secondary whitespace-nowrap transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] sm:text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              <span className="font-label text-label-sm sm:text-label-lg">
                <span className="sm:hidden">Portfolio</span>
                <span className="hidden sm:inline">Back to Portfolio</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-page-margin py-5 sm:py-8 flex flex-col gap-6 sm:gap-8">
        {/* Page Heading + Summary Metrics (only shown after owner unlocks) */}
        {!isLocked && (
          <section aria-label="Admin Overview" className="flex flex-col gap-4 sm:gap-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-primary pb-3 sm:pb-4">
              <div>
                <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                  Owner-Only Media Studio
                </span>
                <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
                  Poster &amp; Unlisted Video Dashboard
                </h1>
                <p className="font-body text-body-md text-on-surface-variant mt-1 text-pretty">
                  Add new project posters, update existing cards with unlisted YouTube links, edit your summary skills,
                  and reply to visitor messages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('make-new');
                  requestAnimationFrame(() => {
                    makeNewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    newTitleRef.current?.focus();
                  });
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-secondary text-on-secondary hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary whitespace-nowrap transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add_photo_alternate
                </span>
                <span className="font-label text-label-lg">New Poster &amp; Video</span>
              </button>
            </div>

            {/* 4 Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-3 sm:p-4 rounded-md border border-outline-variant bg-surface-card flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Total Diary Entries</span>
                <span className="font-headline text-headline-md sm:text-headline-lg text-on-surface tabular-nums">
                  {stats.total}
                </span>
              </div>
              <div className="p-3 sm:p-4 rounded-md border border-outline-variant bg-surface-card flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Posters Attached</span>
                <span className="font-headline text-headline-md sm:text-headline-lg text-secondary tabular-nums">
                  {stats.withPosters}
                </span>
              </div>
              <div className="p-3 sm:p-4 rounded-md border border-outline-variant bg-tertiary-container flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-tertiary-container">Unlisted YouTube Linked</span>
                <span className="font-headline text-headline-md sm:text-headline-lg text-on-tertiary-container tabular-nums">
                  {stats.withVideos}
                </span>
              </div>
              <div className="p-3 sm:p-4 rounded-md border border-outline-variant bg-surface-card flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Awaiting Video Link</span>
                <span className="font-headline text-headline-md sm:text-headline-lg text-on-surface tabular-nums">
                  {stats.missingVideos}
                </span>
              </div>
            </div>

            {/* Firebase Cloud Sync Banner (Cross-device Computer <-> Android Phone) */}
            <div className="p-4 sm:p-5 rounded-lg border border-secondary/40 bg-secondary-container/40 flex flex-col gap-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-secondary uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {isCloudAdmin ? 'cloud_done' : 'cloud_off'}
                    </span>
                    <span>Firebase Cloud Sync (Computer &amp; Phone)</span>
                  </span>
                  <h2 className="font-title text-title-md text-on-surface">
                    {isCloudAdmin
                      ? cloudInitialized
                        ? 'Live Cloud Sync Active — Changes Appear on Your Phone Automatically'
                        : 'Ready to Publish Your Portfolio to Firebase Cloud'
                      : 'Sign in with Google to Sync Changes to Your Android Phone'}
                  </h2>
                  <p className="font-body text-xs sm:text-body-md text-on-surface-variant text-pretty">
                    {isCloudAdmin
                      ? cloudInitialized
                        ? `Signed in as ${authUser?.email}. Every media card, custom section, sticker, and theme update saves to Firestore in real time.`
                        : 'Tap "Publish Local Portfolio to Cloud" once to upload your current entries, sections, and settings into Firestore so your phone sees them immediately.'
                      : 'You are currently unlocked with a local PIN only. Sign in with your owner Google account (menazaki012@gmail.com) so new media syncs across all devices.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {isCloudAdmin ? (
                    <button
                      type="button"
                      disabled={cloudSyncBusy}
                      onClick={async () => {
                        const res = await publishLocalStateToCloud();
                        setCloudPublishStatus({ ok: res.ok, text: res.message });
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        cloud_upload
                      </span>
                      <span>
                        {cloudSyncBusy
                          ? 'Syncing to Cloud...'
                          : cloudInitialized
                            ? 'Push Local Edits to Cloud'
                            : 'Publish Local Portfolio to Cloud'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={googleSigningIn}
                      onClick={async () => {
                        setGoogleAuthError(null);
                        setGoogleSigningIn(true);
                        try {
                          await signInOwnerWithGoogle();
                        } catch (err) {
                          setGoogleAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
                        } finally {
                          setGoogleSigningIn(false);
                        }
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        login
                      </span>
                      <span>{googleSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
                    </button>
                  )}
                </div>
              </div>

              {(cloudPublishStatus || cloudSyncError || googleAuthError) && (
                <div
                  className={`p-3 rounded font-label text-label-sm flex items-center gap-2 ${
                    cloudPublishStatus?.ok
                      ? 'bg-tertiary-container text-on-tertiary-container'
                      : 'border border-error bg-surface text-error'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {cloudPublishStatus?.ok ? 'check_circle' : 'error'}
                  </span>
                  <span>{cloudPublishStatus?.text || cloudSyncError || googleAuthError}</span>
                </div>
              )}
            </div>

            {/* Save & Upload Local Backup Card */}
            <div className="p-4 sm:p-5 rounded-lg border border-outline-variant bg-surface-card flex flex-col gap-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-secondary uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      save
                    </span>
                    <span>Save &amp; Restore on Your Laptop</span>
                  </span>
                  <h2 className="font-title text-title-md text-on-surface">
                    Download Backup File (.json) or Upload Previous Edits
                  </h2>
                  <p className="font-body text-xs sm:text-body-md text-on-surface-variant text-pretty">
                    Edits only stay inside the current browser and URL. Save a backup file to your laptop anytime, then
                    upload it here or on your deployed website to restore all media, images, skills, and settings.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Save to Laptop (.json)</span>
                  </button>

                  <input
                    ref={backupUploadInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleUploadBackupFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => backupUploadInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container hover:border-secondary font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      upload_file
                    </span>
                    <span>Upload from Laptop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (swState.updateAvailable) {
                        void applyAppUpdate();
                      } else {
                        void checkForAppUpdate();
                      }
                    }}
                    disabled={swState.checking}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container hover:border-secondary font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      {swState.updateAvailable ? 'system_update' : 'refresh'}
                    </span>
                    <span>
                      {swState.checking
                        ? 'Checking...'
                        : swState.updateAvailable
                          ? 'Apply App Update'
                          : 'Check App Updates'}
                    </span>
                  </button>
                </div>
              </div>

              {swState.statusMessage && (
                <div className="p-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-sm flex items-center justify-between gap-2">
                  <span>{swState.statusMessage}</span>
                  {swState.updateAvailable && (
                    <button
                      type="button"
                      onClick={() => void applyAppUpdate()}
                      className="px-3 py-1 rounded bg-primary text-on-primary font-label text-label-sm"
                    >
                      Reload App
                    </button>
                  )}
                </div>
              )}

              {storageQuotaExceeded && (
                <div className="p-3 rounded border border-error bg-surface text-error font-label text-label-sm flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                    warning
                  </span>
                  <span>
                    Browser storage limit (~5 MB) was reached because of large embedded images. Click &ldquo;Save to
                    Laptop (.json)&rdquo; right now so your latest edits are safely kept on your computer.
                  </span>
                </div>
              )}

              {backupStatus && (
                <div
                  className={`p-3 rounded font-label text-label-sm flex items-center gap-2 ${
                    backupStatus.ok
                      ? 'bg-tertiary-container text-on-tertiary-container'
                      : 'border border-error bg-surface text-error'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {backupStatus.ok ? 'check_circle' : 'error'}
                  </span>
                  <span>{backupStatus.text}</span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Locked Gate */}
        {isLocked ? (
          <section className="p-6 sm:p-8 rounded-lg border border-outline-variant bg-surface-card max-w-lg mx-auto w-full flex flex-col gap-4 text-center">
            <div className="w-12 h-12 rounded-full bg-tertiary-container text-on-tertiary-container mx-auto flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                lock
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">Owner Access Locked</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Sign in with your owner Google account so changes sync live across your laptop and Android phone.
            </p>

            <button
              type="button"
              disabled={googleSigningIn}
              onClick={async () => {
                setGoogleAuthError(null);
                setGoogleSigningIn(true);
                try {
                  await signInOwnerWithGoogle();
                } catch (err) {
                  setGoogleAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
                } finally {
                  setGoogleSigningIn(false);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-lg transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                cloud_sync
              </span>
              <span>{googleSigningIn ? 'Signing in...' : 'Sign in with Google (Owner Cloud Sync)'}</span>
            </button>

            {authUser && !isCloudAdmin && (
              <div className="p-3 rounded border border-error/40 bg-surface text-error font-label text-label-sm flex flex-col gap-1.5">
                <span>
                  Signed in as {authUser.email || 'another account'}. Please sign in with menazaki012@gmail.com to
                  manage portfolio entries.
                </span>
                <button type="button" onClick={() => void signOutGoogle()} className="underline self-center">
                  Sign out and switch account
                </button>
              </div>
            )}
            {googleAuthError && <p className="font-label text-label-sm text-error">{googleAuthError}</p>}

            <div className="flex items-center gap-3 text-xs text-on-surface-variant pt-1">
              <span className="flex-1 h-px bg-outline-variant" />
              <span className="font-label uppercase tracking-wider">Or Local PIN Only</span>
              <span className="flex-1 h-px bg-outline-variant" />
            </div>

            <form onSubmit={handleUnlock} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="password"
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter owner PIN"
                className="flex-1 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container font-label text-label-lg whitespace-nowrap"
              >
                Unlock
              </button>
            </form>
            {pinError && <p className="font-label text-label-sm text-error">Incorrect PIN. Please try again.</p>}
          </section>
        ) : (
          <section className="flex flex-col gap-6">
            {/* 4 Horizontal Section Tabs */}
            <div
              role="tablist"
              aria-label="Media Studio Sections"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 p-1 sm:p-1.5 rounded-lg border border-outline-variant bg-surface-container"
            >
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'make-new'}
                onClick={() => setActiveTab('make-new')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-md font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors ${
                  activeTab === 'make-new'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card text-on-surface hover:bg-tertiary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[20px]" aria-hidden="true">
                  add_photo_alternate
                </span>
                <span>Make New Media</span>
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'update-media'}
                onClick={() => setActiveTab('update-media')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-md font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors ${
                  activeTab === 'update-media'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card text-on-surface hover:bg-tertiary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[20px]" aria-hidden="true">
                  edit_square
                </span>
                <span>Update Media</span>
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'design-studio'}
                onClick={() => setActiveTab('design-studio')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-md font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors ${
                  activeTab === 'design-studio'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card text-on-surface hover:bg-tertiary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[20px]" aria-hidden="true">
                  palette
                </span>
                <span>Theme, Hero &amp; Sections</span>
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'visitor-responses'}
                onClick={() => setActiveTab('visitor-responses')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-md font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors ${
                  activeTab === 'visitor-responses'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card text-on-surface hover:bg-tertiary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[20px]" aria-hidden="true">
                  forum
                </span>
                <span>Visitor Responses</span>
                {unreadCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-[11px] tabular-nums ${
                      activeTab === 'visitor-responses'
                        ? 'bg-tertiary text-on-tertiary'
                        : 'bg-secondary text-on-secondary'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* SECTION 1: MAKE NEW MEDIA */}
            {activeTab === 'make-new' && (
              <section
                ref={makeNewSectionRef}
                role="tabpanel"
                className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant">
                  <div>
                    <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                      Section 01
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface">Make New Media</h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm">
                    Create New Entry
                  </span>
                </div>

                <form onSubmit={handleMakeNewSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-6 flex flex-col gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label htmlFor="new-title" className="font-label text-label-lg text-on-surface block mb-1">
                          Entry Title
                        </label>
                        <input
                          ref={newTitleRef}
                          id="new-title"
                          type="text"
                          required
                          value={newTitle}
                          onChange={(e) => setNewTitle(e.target.value)}
                          placeholder="e.g. Solar Telemetry Node"
                          className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                        />
                      </div>
                      <div>
                        <label htmlFor="new-section" className="font-label text-label-lg text-on-surface block mb-1">
                          Section
                        </label>
                        <select
                          id="new-section"
                          value={newSection}
                          onChange={(e) => setNewSection(e.target.value as SectionId)}
                          className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2"
                        >
                          <option value="uni">Uni Projects</option>
                          <option value="personal">Personal Projects</option>
                          <option value="competitions">Competitions</option>
                          <option value="classEvents">Class Event &amp; Experience</option>
                          <option value="motorbike">Motorbike</option>
                          <option value="archery">Archery</option>
                          {customSections.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                              {sec.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="new-period" className="font-label text-label-lg text-on-surface block mb-1">
                          Period
                        </label>
                        <input
                          id="new-period"
                          type="text"
                          value={newPeriod}
                          onChange={(e) => setNewPeriod(e.target.value)}
                          placeholder="Dec 2026"
                          className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="new-stage" className="font-label text-label-lg text-on-surface block mb-1">
                          Stage / Status
                        </label>
                        <select
                          id="new-stage"
                          value={newState}
                          onChange={(e) => setNewState(e.target.value as EntryState)}
                          className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                        >
                          {ENTRY_STATE_OPTIONS.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label htmlFor="new-poster-url" className="font-label text-label-lg text-on-surface">
                          Poster Image
                        </label>
                        <span className="font-label text-[11px] text-secondary">Main Dashboard Cover</span>
                      </div>
                      <input
                        id="new-poster-url"
                        type="text"
                        value={newPosterUrl}
                        onChange={(e) => setNewPosterUrl(e.target.value)}
                        placeholder="Poster image URL (https://...)"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 mb-2"
                      />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleFileToDataUrl(e.target.files?.[0], (dataUrl) => setNewPosterUrl(dataUrl))
                        }
                        className="block w-full text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-tertiary file:text-on-tertiary file:font-label file:text-label-sm hover:file:bg-tertiary-container mb-2"
                      />
                      <PosterZoomEditor
                        src={newPosterUrl}
                        alt="New poster preview"
                        fallbackLabel="Poster preview"
                        framing={newPosterFraming}
                        onChange={setNewPosterFraming}
                        heightClass="h-40"
                      />
                    </div>

                    <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="new-certificate-url" className="font-label text-label-lg text-on-surface">
                          Certificate Image <span className="text-on-surface-variant font-normal">(Optional)</span>
                        </label>
                        <span className="font-label text-[11px] text-secondary">Shown on Right in Details</span>
                      </div>
                      <input
                        id="new-certificate-url"
                        type="text"
                        value={newCertificateUrl}
                        onChange={(e) => setNewCertificateUrl(e.target.value)}
                        placeholder="Paste certificate image URL or upload below..."
                        className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleFileToDataUrl(e.target.files?.[0], (dataUrl) => setNewCertificateUrl(dataUrl), 1400)
                          }
                          className="block flex-1 min-w-[200px] text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-primary file:text-on-primary file:font-label file:text-label-sm hover:file:bg-secondary"
                        />
                        {newCertificateUrl && (
                          <button
                            type="button"
                            onClick={() => setNewCertificateUrl('')}
                            className="font-label text-label-sm text-error hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {newCertificateUrl && (
                        <div className="rounded-md border border-outline-variant bg-surface-card overflow-hidden p-1.5">
                          <ResilientImage
                            src={newCertificateUrl}
                            alt="Certificate preview"
                            fallbackLabel="Certificate preview"
                            className="w-full h-36 object-contain"
                          />
                        </div>
                      )}
                    </div>

                    <GalleryImagesEditor
                      idPrefix="new"
                      images={newGalleryImages}
                      onChange={setNewGalleryImages}
                    />

                    <div>
                      <label
                        htmlFor="new-description-input"
                        className="font-label text-label-lg text-on-surface block mb-1"
                      >
                        Description / Experience Note
                      </label>
                      <textarea
                        id="new-description-input"
                        rows={4}
                        value={newDescription}
                        onChange={(e) => setNewDescription(e.target.value)}
                        placeholder="Write your experience, lessons learned, or context..."
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                      />
                    </div>

                    <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            star
                          </span>
                          <span>My Rating &amp; Rate Note (Shown on Card)</span>
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant">Click stars or ±0.5</span>
                      </div>
                      <StarRatingInput id="new-rating-input" value={newRating} onChange={setNewRating} />
                      <div>
                        <label htmlFor="new-rate-note" className="font-label text-label-sm text-on-surface block mb-1">
                          Rate Note / Short Card Summary <span className="text-on-surface-variant font-normal">(Optional)</span>
                        </label>
                        <input
                          id="new-rate-note"
                          type="text"
                          value={newRateNote}
                          onChange={(e) => setNewRateNote(e.target.value)}
                          placeholder="e.g. Clean sensor fusion loop and strong field stability."
                          className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            school
                          </span>
                          <span>Skills Needed &amp; Skills Learnt (Shown on Card)</span>
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant">Optional</span>
                      </div>

                      <SkillTagBoxInput
                        id="new-skills-needed"
                        label="Skills Needed"
                        value={newSkillsNeeded}
                        onChange={setNewSkillsNeeded}
                        suggestions={neededSkillsPool}
                        onSaveSuggestion={addNeededSkills}
                        onDeleteSuggestion={removeNeededSkill}
                        placeholder="Type a skill & press Enter or + Add"
                        tone="needed"
                      />

                      <SkillTagBoxInput
                        id="new-skills-learned"
                        label="Skills Learnt"
                        value={newSkillsLearned}
                        onChange={setNewSkillsLearned}
                        suggestions={learnedSkillsPool}
                        onSaveSuggestion={addLearnedSkills}
                        onDeleteSuggestion={removeLearnedSkill}
                        placeholder="Type a skill & press Enter or + Add"
                        tone="learned"
                      />

                      <label className="flex items-center gap-2 pt-1 border-t border-outline-variant cursor-pointer">
                        <input
                          type="checkbox"
                          checked={syncNewSkillsToProfile}
                          onChange={(e) => setSyncNewSkillsToProfile(e.target.checked)}
                          className="w-4 h-4 accent-secondary rounded"
                        />
                        <span className="font-label text-[11px] text-on-surface-variant">
                          Also add these skills to my Profile Core Skills box
                        </span>
                      </label>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      <button
                        type="button"
                        aria-expanded={showNewProblemSolution}
                        onClick={() => setShowNewProblemSolution((prev) => !prev)}
                        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-tertiary-container text-on-surface font-label text-label-sm transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                            {showNewProblemSolution ? 'expand_less' : 'add_circle'}
                          </span>
                          <span>
                            {showNewProblemSolution
                              ? 'Hide Problem & Solution'
                              : newProblem.trim() || newSolution.trim()
                                ? 'Edit Problem & Solution (Added)'
                                : '+ Add Problem & Solution (Optional)'}
                          </span>
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant">
                          {showNewProblemSolution ? 'Click to collapse' : 'Optional'}
                        </span>
                      </button>

                      {showNewProblemSolution && (
                        <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-secondary">
                              Engineering Problem &amp; Solution (Shown in Details Only if Written)
                            </span>
                            {(newProblem || newSolution) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setNewProblem('');
                                  setNewSolution('');
                                }}
                                className="font-label text-label-sm text-error hover:underline"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <div>
                            <label htmlFor="new-problem-input" className="font-label text-label-sm text-on-surface block mb-1">
                              Problem
                            </label>
                            <textarea
                              id="new-problem-input"
                              rows={2}
                              value={newProblem}
                              onChange={(e) => setNewProblem(e.target.value)}
                              placeholder="What challenge or constraint were you solving?"
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-solution-input" className="font-label text-label-sm text-on-surface block mb-1">
                              Solution
                            </label>
                            <textarea
                              id="new-solution-input"
                              rows={2}
                              value={newSolution}
                              onChange={(e) => setNewSolution(e.target.value)}
                              placeholder="How did you solve or build it?"
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-6 flex flex-col gap-4">
                    <div>
                      <label htmlFor="new-youtube-url" className="font-label text-label-lg text-on-surface block mb-1">
                        Unlisted YouTube Video URL
                      </label>
                      <input
                        id="new-youtube-url"
                        type="url"
                        value={newYoutubeUrl}
                        onChange={(e) => setNewYoutubeUrl(e.target.value)}
                        placeholder="https://youtu.be/your-unlisted-video-id"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 mb-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                      />
                      <YouTubePreviewBox url={newYoutubeUrl} emptyMsg="Paste an unlisted YouTube link to preview" />
                    </div>

                    <ResourceLinksEditor
                      idPrefix="new"
                      resources={newResources}
                      onResourcesChange={setNewResources}
                    />

                    <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-label text-label-lg text-on-surface flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                              alt_route
                            </span>
                            <span>Branches (Optional)</span>
                          </span>
                          <p className="font-body text-xs text-on-surface-variant">
                            {newBranches.length === 0
                              ? 'Currently creating only the main entry. Click Add Branch to attach follow-up branches.'
                              : `${newBranches.length} branch${newBranches.length === 1 ? '' : 'es'} added to this entry.`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNewBranches((prev) => [...prev, createEmptyBranchDraft()])}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm whitespace-nowrap transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            add
                          </span>
                          <span>{newBranches.length === 0 ? 'Add Branch' : 'Add Another Branch'}</span>
                        </button>
                      </div>

                      {newBranches.length > 0 && (
                        <div className="flex flex-col gap-3 pt-2 border-t border-outline-variant">
                          {newBranches.map((branchItem, idx) => (
                            <div
                              key={`new-branch-card-${idx}`}
                              className="p-3 rounded-md border border-outline-variant bg-surface-card flex flex-col gap-3"
                            >
                              <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                                <span className="font-label text-label-sm text-secondary uppercase tracking-wider tabular-nums">
                                  Branch {idx + 1} · {branchItem.state}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNewBranches((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                                  }
                                  className="font-label text-label-sm text-error hover:underline"
                                >
                                  Remove Branch
                                </button>
                              </div>
                              <BranchFieldsEditor
                                idPrefix={`init-branch-${idx}`}
                                draft={branchItem}
                                onChange={(nextDraft) =>
                                  setNewBranches((prev) =>
                                    prev.map((curr, itemIdx) => (itemIdx === idx ? nextDraft : curr)),
                                  )
                                }
                                compact
                              />
                            </div>
                          ))}

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setNewBranches((prev) => [...prev, createEmptyBranchDraft()])}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface-card hover:bg-tertiary-container text-on-surface font-label text-label-sm whitespace-nowrap transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                                add
                              </span>
                              <span>+ Add Another Branch</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {newToastVisible && (
                      <div className="p-3 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          check_circle
                        </span>
                        <span>Created new poster, certificate &amp; entry.</span>
                      </div>
                    )}

                    <div className="flex items-center justify-end pt-2">
                      <button
                        type="submit"
                        className="w-full sm:w-auto px-6 py-2.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                      >
                        Create New Media
                      </button>
                    </div>
                  </div>
                </form>
              </section>
            )}

            {/* SECTION 2: UPDATE MEDIA */}
            {activeTab === 'update-media' && (
              <section
                role="tabpanel"
                className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                  <div>
                    <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                      Section 02
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface">Update Media</h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Click Update Media on any card to open its poster, unlisted YouTube, and experience editor.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Filter inventory by section"
                      value={inventorySectionFilter}
                      onChange={(e) => setInventorySectionFilter(e.target.value)}
                      className="rounded border border-outline-variant bg-surface text-on-surface font-label text-label-sm py-1.5 pl-3 pr-8"
                    >
                      <option value="all">All Sections</option>
                      <option value="uni">Uni Projects</option>
                      <option value="personal">Personal Projects</option>
                      <option value="competitions">Competitions</option>
                      <option value="classEvents">Class Event &amp; Experience</option>
                      <option value="motorbike">Motorbike</option>
                      <option value="archery">Archery</option>
                      {customSections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.title}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter inventory by video status"
                      value={inventoryVideoFilter}
                      onChange={(e) => setInventoryVideoFilter(e.target.value)}
                      className="rounded border border-outline-variant bg-surface text-on-surface font-label text-label-sm py-1.5 pl-3 pr-8"
                    >
                      <option value="all">All Media</option>
                      <option value="has-video">Has Unlisted Video</option>
                      <option value="no-video">Missing Video</option>
                    </select>
                  </div>
                </div>

                {/* Hidden-by-default Update Media Editor */}
                {editingEntry && (
                  <div
                    ref={updateEditorRef}
                    className="rounded-lg border-2 border-secondary bg-surface p-4 sm:p-5 flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                      <div className="min-w-0">
                        <span className="font-label text-label-sm text-secondary block">Updating Existing Entry</span>
                        <h3 className="font-headline text-headline-md text-on-surface truncate">
                          {editingEntry.categoryLabel}: {editingEntry.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {confirmDeleteEntryId === editingEntry.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                removeEntry(editingEntry.id);
                                setEditingEntryId(null);
                                setConfirmDeleteEntryId(null);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-error text-on-error hover:opacity-90 font-label text-label-sm"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEntryId(null)}
                              className="px-2.5 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEntryId(editingEntry.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-error/40 bg-surface-card text-error hover:bg-error/10 font-label text-label-sm transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              delete
                            </span>
                            <span>Delete Media</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteEntryId(null);
                            setEditingEntryId(null);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container font-label text-label-sm"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            close
                          </span>
                          <span>Close</span>
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleUpdateSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      <div className="lg:col-span-6 flex flex-col gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="sm:col-span-2">
                            <label
                              htmlFor="edit-title-input"
                              className="font-label text-label-lg text-on-surface block mb-1"
                            >
                              Entry Name / Title
                            </label>
                            <input
                              id="edit-title-input"
                              type="text"
                              required
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              placeholder="Enter card title"
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="edit-section-select"
                              className="font-label text-label-lg text-on-surface block mb-1"
                            >
                              Section
                            </label>
                            <select
                              id="edit-section-select"
                              value={editSection}
                              onChange={(e) => setEditSection(e.target.value as SectionId)}
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            >
                              <option value="uni">Uni Projects</option>
                              <option value="personal">Personal Projects</option>
                              <option value="competitions">Competitions</option>
                              <option value="classEvents">Class Event &amp; Experience</option>
                              <option value="motorbike">Motorbike</option>
                              <option value="archery">Archery</option>
                              {customSections.map((sec) => (
                                <option key={sec.id} value={sec.id}>
                                  {sec.title}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor="edit-stage-select"
                              className="font-label text-label-lg text-on-surface block mb-1"
                            >
                              Stage / Status
                            </label>
                            <select
                              id="edit-stage-select"
                              value={editState}
                              onChange={(e) => setEditState(e.target.value as EntryState)}
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            >
                              {ENTRY_STATE_OPTIONS.map((stage) => (
                                <option key={stage} value={stage}>
                                  {stage}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label
                              htmlFor="edit-period-input"
                              className="font-label text-label-lg text-on-surface block mb-1"
                            >
                              Period / Date
                            </label>
                            <input
                              id="edit-period-input"
                              type="text"
                              value={editPeriod}
                              onChange={(e) => setEditPeriod(e.target.value)}
                              placeholder="Dec 2026"
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <label htmlFor="poster-url-input" className="font-label text-label-lg text-on-surface">
                              Poster Image
                            </label>
                            <span className="font-label text-[11px] text-secondary">Main Dashboard Cover</span>
                          </div>
                          <input
                            id="poster-url-input"
                            type="text"
                            value={editPosterUrl}
                            onChange={(e) => setEditPosterUrl(e.target.value)}
                            className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 mb-2"
                          />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleFileToDataUrl(e.target.files?.[0], (dataUrl) => setEditPosterUrl(dataUrl))
                            }
                            className="block w-full text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-tertiary file:text-on-tertiary file:font-label file:text-label-sm"
                          />
                        </div>
                        <PosterZoomEditor
                          src={editPosterUrl}
                          alt="Live poster preview"
                          fallbackLabel={editingEntry.title}
                          framing={editPosterFraming}
                          onChange={(nextFraming) => {
                            setEditPosterFraming(nextFraming);
                            updateEntryPosterFraming(editingEntry.id, nextFraming);
                          }}
                          heightClass="h-40"
                        />

                        <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="certificate-url-input"
                              className="font-label text-label-lg text-on-surface"
                            >
                              Certificate Image <span className="text-on-surface-variant font-normal">(Optional)</span>
                            </label>
                            <span className="font-label text-[11px] text-secondary">Right Side in Details</span>
                          </div>
                          <input
                            id="certificate-url-input"
                            type="text"
                            value={editCertificateUrl}
                            onChange={(e) => setEditCertificateUrl(e.target.value)}
                            placeholder="Paste certificate image URL or upload below..."
                            className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handleFileToDataUrl(
                                  e.target.files?.[0],
                                  (dataUrl) => setEditCertificateUrl(dataUrl),
                                  1400,
                                )
                              }
                              className="block flex-1 min-w-[200px] text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-primary file:text-on-primary file:font-label file:text-label-sm"
                            />
                            {editCertificateUrl && (
                              <button
                                type="button"
                                onClick={() => setEditCertificateUrl('')}
                                className="font-label text-label-sm text-error hover:underline"
                              >
                                Remove Certificate
                              </button>
                            )}
                          </div>
                          {editCertificateUrl && (
                            <div className="rounded-md border border-outline-variant bg-surface-card overflow-hidden p-1.5">
                              <ResilientImage
                                src={editCertificateUrl}
                                alt="Live certificate preview"
                                fallbackLabel={`${editingEntry.title} certificate`}
                                className="w-full h-36 object-contain"
                              />
                            </div>
                          )}
                        </div>

                        <GalleryImagesEditor
                          idPrefix="edit"
                          images={editGalleryImages}
                          onChange={setEditGalleryImages}
                        />
                      </div>

                      <div className="lg:col-span-6 flex flex-col gap-3">
                        <div>
                          <label
                            htmlFor="youtube-url-input"
                            className="font-label text-label-lg text-on-surface block mb-1"
                          >
                            Unlisted YouTube Video URL
                          </label>
                          <input
                            id="youtube-url-input"
                            type="url"
                            value={editYoutubeUrl}
                            onChange={(e) => setEditYoutubeUrl(e.target.value)}
                            placeholder="https://youtu.be/..."
                            className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 mb-2"
                          />
                          <YouTubePreviewBox
                            url={editYoutubeUrl}
                            emptyMsg="Paste an unlisted YouTube link to preview"
                          />
                        </div>

                        <ResourceLinksEditor
                          idPrefix="edit"
                          resources={editResources}
                          onResourcesChange={setEditResources}
                        />
                        <div>
                          <label
                            htmlFor="media-description-input"
                            className="font-label text-label-lg text-on-surface block mb-1"
                          >
                            Description / Experience Note
                          </label>
                          <textarea
                            id="media-description-input"
                            rows={3}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                          />
                        </div>

                        <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                                star
                              </span>
                              <span>My Rating &amp; Rate Note (Shown on Card)</span>
                            </span>
                            <span className="font-label text-[11px] text-on-surface-variant">Click stars or ±0.5</span>
                          </div>
                          <StarRatingInput id="edit-rating-input" value={editRating} onChange={setEditRating} />
                          <div>
                            <label htmlFor="edit-rate-note" className="font-label text-label-sm text-on-surface block mb-1">
                              Rate Note / Short Card Summary{' '}
                              <span className="text-on-surface-variant font-normal">(Optional)</span>
                            </label>
                            <input
                              id="edit-rate-note"
                              type="text"
                              value={editRateNote}
                              onChange={(e) => setEditRateNote(e.target.value)}
                              placeholder="e.g. Clean sensor fusion loop and strong field stability."
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            />
                          </div>
                        </div>

                        <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                                school
                              </span>
                              <span>Skills Needed &amp; Skills Learnt (Shown on Card)</span>
                            </span>
                            <span className="font-label text-[11px] text-on-surface-variant">Optional</span>
                          </div>

                          <SkillTagBoxInput
                            id="edit-skills-needed"
                            label="Skills Needed"
                            value={editSkillsNeeded}
                            onChange={setEditSkillsNeeded}
                            suggestions={neededSkillsPool}
                            onSaveSuggestion={addNeededSkills}
                            onDeleteSuggestion={removeNeededSkill}
                            placeholder="Type a skill & press Enter or + Add"
                            tone="needed"
                          />

                          <SkillTagBoxInput
                            id="edit-skills-learned"
                            label="Skills Learnt"
                            value={editSkillsLearned}
                            onChange={setEditSkillsLearned}
                            suggestions={learnedSkillsPool}
                            onSaveSuggestion={addLearnedSkills}
                            onDeleteSuggestion={removeLearnedSkill}
                            placeholder="Type a skill & press Enter or + Add"
                            tone="learned"
                          />

                          <label className="flex items-center gap-2 pt-1 border-t border-outline-variant cursor-pointer">
                            <input
                              type="checkbox"
                              checked={syncEditSkillsToProfile}
                              onChange={(e) => setSyncEditSkillsToProfile(e.target.checked)}
                              className="w-4 h-4 accent-secondary rounded"
                            />
                            <span className="font-label text-[11px] text-on-surface-variant">
                              Also add these skills to my Profile Core Skills box
                            </span>
                          </label>
                        </div>

                        <div className="flex flex-col gap-2.5">
                          <button
                            type="button"
                            aria-expanded={showEditProblemSolution}
                            onClick={() => setShowEditProblemSolution((prev) => !prev)}
                            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-tertiary-container text-on-surface font-label text-label-sm transition-colors"
                          >
                            <span className="flex items-center gap-2">
                              <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                                {showEditProblemSolution ? 'expand_less' : 'add_circle'}
                              </span>
                              <span>
                                {showEditProblemSolution
                                  ? 'Hide Problem & Solution'
                                  : editProblem.trim() || editSolution.trim()
                                    ? 'Edit Problem & Solution (Added)'
                                    : '+ Add Problem & Solution (Optional)'}
                              </span>
                            </span>
                            <span className="font-label text-[11px] text-on-surface-variant">
                              {showEditProblemSolution ? 'Click to collapse' : 'Optional'}
                            </span>
                          </button>

                          {showEditProblemSolution && (
                            <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-label text-label-sm text-secondary">
                                  Problem &amp; Solution (Shown in Details Only if Written)
                                </span>
                                {(editProblem || editSolution) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditProblem('');
                                      setEditSolution('');
                                    }}
                                    className="font-label text-label-sm text-error hover:underline"
                                  >
                                    Clear Both
                                  </button>
                                )}
                              </div>
                              <div>
                                <label
                                  htmlFor="edit-problem-input"
                                  className="font-label text-label-sm text-on-surface block mb-1"
                                >
                                  Problem
                                </label>
                                <textarea
                                  id="edit-problem-input"
                                  rows={2}
                                  value={editProblem}
                                  onChange={(e) => setEditProblem(e.target.value)}
                                  placeholder="What challenge or constraint were you solving?"
                                  className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor="edit-solution-input"
                                  className="font-label text-label-sm text-on-surface block mb-1"
                                >
                                  Solution
                                </label>
                                <textarea
                                  id="edit-solution-input"
                                  rows={2}
                                  value={editSolution}
                                  onChange={(e) => setEditSolution(e.target.value)}
                                  placeholder="How did you solve or build it?"
                                  className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {updateToastVisible && (
                          <div className="p-3 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                              check_circle
                            </span>
                            <span>Updated poster, unlisted video &amp; experience note.</span>
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="submit"
                            className="w-full sm:w-auto px-6 py-2.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                          >
                            Save Main Entry
                          </button>
                        </div>
                      </div>
                    </form>

                    {/* Event Branches & Milestone Updates Editor */}
                    <div className="mt-2 pt-4 border-t border-outline-variant flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-label text-label-sm text-secondary uppercase tracking-wider flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              alt_route
                            </span>
                            <span>Event Branches &amp; Updates</span>
                          </span>
                          <p className="font-body text-xs text-on-surface-variant">
                            Viewers see the main event first, then scroll down to read each branch update on the left
                            with its new certificate image on the right.
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container font-label text-label-sm text-on-surface tabular-nums">
                          {(editingEntry.branches || []).length} Branch{(editingEntry.branches || []).length === 1 ? '' : 'es'}
                        </span>
                      </div>

                      {(editingEntry.branches || []).length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {(editingEntry.branches || []).map((branch) => {
                            const branchImgCount = branch.galleryImages?.length || 0;
                            const branchResCount = branch.resources?.length || 0;
                            const branchStage: EntryState = branch.state || 'Completed';
                            const isEditingThis = editingBranchId === branch.id;
                            return (
                              <div
                                key={branch.id}
                                className={`p-3 rounded-md border bg-surface-card flex items-start justify-between gap-3 ${
                                  isEditingThis ? 'border-secondary ring-1 ring-secondary' : 'border-outline-variant'
                                }`}
                              >
                                <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-label text-[11px] px-2 py-0.5 rounded bg-tertiary text-on-tertiary">
                                      {branch.dateLabel}
                                    </span>
                                    <select
                                      aria-label={`Change stage for branch ${branch.branchTitle}`}
                                      value={branchStage}
                                      onChange={(e) => {
                                        const nextStage = e.target.value as EntryState;
                                        updateEntryBranch(editingEntry.id, branch.id, { state: nextStage });
                                        if (isEditingThis) {
                                          setBranchDraft((prev) => ({ ...prev, state: nextStage }));
                                        }
                                      }}
                                      className={`rounded-full px-2 py-0.5 font-label text-[11px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-secondary ${getStateBadgeClass(branchStage)}`}
                                    >
                                      {ENTRY_STATE_OPTIONS.map((stage) => (
                                        <option key={stage} value={stage} className="bg-surface-card text-on-surface">
                                          {stage}
                                        </option>
                                      ))}
                                    </select>
                                    <h4 className="font-title text-sm text-on-surface truncate">{branch.branchTitle}</h4>
                                  </div>
                                  <p className="font-body text-xs text-on-surface-variant line-clamp-2">
                                    {branch.notes || 'No notes added.'}
                                  </p>
                                  {(branchImgCount > 0 ||
                                    branchResCount > 0 ||
                                    typeof branch.rating === 'number' ||
                                    (branch.skillsLearned && branch.skillsLearned.length > 0)) && (
                                    <span className="font-label text-[11px] text-secondary">
                                      {[
                                        branchImgCount > 0
                                          ? `${branchImgCount} photo${branchImgCount === 1 ? '' : 's'}`
                                          : '',
                                        branchResCount > 0
                                          ? `${branchResCount} link${branchResCount === 1 ? '' : 's'}`
                                          : '',
                                        typeof branch.rating === 'number' ? `${branch.rating.toFixed(1)}★` : '',
                                        branch.skillsLearned && branch.skillsLearned.length > 0
                                          ? `${branch.skillsLearned.length} skills`
                                          : '',
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                  )}
                                </div>
                                {branch.certificateImage && (
                                  <ResilientImage
                                    src={branch.certificateImage}
                                    alt={`${branch.branchTitle} certificate`}
                                    fallbackLabel={branch.branchTitle}
                                    className="w-16 h-12 rounded object-contain bg-surface-container border border-outline-variant shrink-0"
                                  />
                                )}
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingBranchId(branch.id);
                                      setBranchDraft(branchToDraft(branch));
                                    }}
                                    className="px-2 py-0.5 rounded bg-tertiary-container text-on-tertiary-container hover:bg-secondary hover:text-on-secondary font-label text-[11px] transition-colors"
                                  >
                                    {isEditingThis ? 'Editing...' : 'Edit'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (editingBranchId === branch.id) {
                                        setEditingBranchId(null);
                                        setBranchDraft(createEmptyBranchDraft());
                                      }
                                      removeEntryBranch(editingEntry.id, branch.id);
                                    }}
                                    aria-label={`Remove branch ${branch.branchTitle}`}
                                    className="p-1 rounded text-error hover:bg-surface-container"
                                  >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                      delete
                                    </span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="p-3.5 rounded-md border border-outline-variant bg-surface-card flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                          <span className="font-label text-label-sm text-secondary">
                            {editingBranchId ? 'Editing Selected Branch' : '+ Add New Update Branch'}
                          </span>
                          {editingBranchId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBranchId(null);
                                setBranchDraft(createEmptyBranchDraft());
                              }}
                              className="font-label text-label-sm text-error hover:underline"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                        <BranchFieldsEditor
                          idPrefix="edit-branch"
                          draft={branchDraft}
                          onChange={setBranchDraft}
                          compact
                        />

                        {branchToast && (
                          <span className="font-label text-label-sm text-secondary">{branchToast}</span>
                        )}

                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={handleSaveBranchToEntry}
                            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm whitespace-nowrap transition-colors"
                          >
                            {editingBranchId ? 'Save Branch Changes' : '+ Add Branch Update'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto folio-scroll-y pr-1">
                  {filteredInventory.map((item) => {
                    const hasVid = Boolean(parseYouTubeId(item.youtubeUrl));
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-md border border-outline-variant bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:border-secondary transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-20 h-14 rounded overflow-hidden shrink-0 border border-outline-variant bg-surface-container">
                            <ResilientImage
                              src={item.poster}
                              alt={`${item.title} poster`}
                              fallbackLabel={item.title}
                              style={getPosterImageStyle(item.posterFraming)}
                              className={getPosterImageClass(item.posterFraming, 'h-14')}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-label text-label-sm text-secondary">{item.categoryLabel}</span>
                              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                                {item.period}
                              </span>
                            </div>
                            <h3 className="font-title text-title-md text-on-surface truncate">{item.title}</h3>
                            <p className="font-body text-body-md text-on-surface-variant truncate">
                              {item.describe || 'No experience description yet.'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                          <select
                            aria-label={`Change stage for ${item.title}`}
                            value={item.state}
                            onChange={(e) => {
                              const nextStage = e.target.value as EntryState;
                              updateEntryState(item.id, nextStage);
                              if (editingEntryId === item.id) {
                                setEditState(nextStage);
                              }
                            }}
                            className={`rounded-full px-2.5 py-1 font-label text-label-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-secondary ${getStateBadgeClass(item.state)}`}
                          >
                            {ENTRY_STATE_OPTIONS.map((stage) => (
                              <option key={stage} value={stage} className="bg-surface-card text-on-surface">
                                {stage}
                              </option>
                            ))}
                          </select>
                          {Boolean(item.certificateImage) && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm bg-secondary-container text-on-secondary-container">
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                workspace_premium
                              </span>
                              <span>Certificate</span>
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm ${
                              hasVid
                                ? 'bg-tertiary text-on-tertiary'
                                : 'bg-surface-container text-on-surface-variant'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              {hasVid ? 'smart_display' : 'videocam_off'}
                            </span>
                            <span>{hasVid ? 'Unlisted YT' : 'No Video'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => openUpdateEditor(item)}
                            className="px-3 py-1.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm whitespace-nowrap transition-colors"
                          >
                            Update Media
                          </button>
                          {confirmDeleteEntryId === item.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  removeEntry(item.id);
                                  if (editingEntryId === item.id) {
                                    setEditingEntryId(null);
                                  }
                                  setConfirmDeleteEntryId(null);
                                }}
                                className="px-2.5 py-1.5 rounded bg-error text-on-error hover:opacity-90 font-label text-label-sm whitespace-nowrap"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteEntryId(null)}
                                className="px-2 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-sm"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEntryId(item.id)}
                              aria-label={`Delete ${item.title}`}
                              title="Delete media"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-error/35 bg-surface-card text-error hover:bg-error/10 font-label text-label-sm whitespace-nowrap transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                delete
                              </span>
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* SECTION 3: THEME, FRONT HERO IMAGE & CUSTOM SECTIONS */}
            {activeTab === 'design-studio' && (
              <section
                role="tabpanel"
                className="flex flex-col gap-6"
              >
                {/* Theme + Hero Image Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Site Theme Switcher */}
                  <div className="lg:col-span-5 rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-4">
                    <div className="pb-3 border-b border-outline-variant">
                      <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                        Site Theme
                      </span>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Day Editorial vs. Night Galaxy
                      </h2>
                      <p className="font-body text-body-md text-on-surface-variant">
                        Switch your portfolio between warm daylight bands and deep space night mode with unique galaxies
                        per section, moving stars, and a cosmic Spotlight cursor.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setSiteTheme('day')}
                        aria-pressed={siteTheme === 'day'}
                        className={`p-4 rounded-lg border text-left flex flex-col gap-2 transition-colors ${
                          siteTheme === 'day'
                            ? 'border-secondary ring-2 ring-secondary/40 bg-tertiary-container text-on-tertiary-container'
                            : 'border-outline-variant bg-surface text-on-surface hover:border-secondary'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="material-symbols-outlined text-[22px] text-secondary" aria-hidden="true">
                            light_mode
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-3 h-3 rounded-full bg-[#FCF9EC] border border-[#00105B]/30" />
                            <span className="w-3 h-3 rounded-full bg-[#00105B]" />
                            <span className="w-3 h-3 rounded-full bg-[#C9B5E0]" />
                          </span>
                        </div>
                        <span className="font-title text-title-md block">Day Editorial</span>
                        <span className="font-body text-body-md opacity-80">
                          Warm Cream, Midnight Navy, Lavender &amp; Cobalt scroll bands.
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSiteTheme('night')}
                        aria-pressed={siteTheme === 'night'}
                        className={`p-4 rounded-lg border text-left flex flex-col gap-2 transition-colors ${
                          siteTheme === 'night'
                            ? 'border-secondary ring-2 ring-secondary/40 bg-[#070B24] text-white'
                            : 'border-outline-variant bg-surface text-on-surface hover:border-secondary'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="material-symbols-outlined text-[22px] text-[#FDE68A]" aria-hidden="true">
                            nights_stay
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-3 h-3 rounded-full bg-[#05081A] border border-white/40" />
                            <span className="w-3 h-3 rounded-full bg-[#A78BFA]" />
                            <span className="w-3 h-3 rounded-full bg-[#7DD3FC]" />
                          </span>
                        </div>
                        <span className="font-title text-title-md block">Night Galaxy</span>
                        <span className="font-body text-body-md opacity-85">
                          Moving space stars, unique galaxy per section &amp; Spotlight Cursor.
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Front Hero Banner Image Editor */}
                  <div className="lg:col-span-7 rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant">
                      <div>
                        <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                          Front Hero Banner
                        </span>
                        <h2 className="font-headline text-headline-md text-on-surface">
                          Change the Image in Front
                        </h2>
                      </div>
                      {heroImage !== HERO_BANNER_IMAGE && (
                        <button
                          type="button"
                          onClick={() => {
                            resetHeroImage();
                            setHeroUrlDraft(HERO_BANNER_IMAGE);
                            setHeroToast('Restored default front hero image.');
                            setTimeout(() => setHeroToast(null), 2400);
                          }}
                          className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container font-label text-label-sm"
                        >
                          Reset Default
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                      <div className="sm:col-span-7 flex flex-col gap-3">
                        <input
                          type="text"
                          aria-label="Front hero image URL"
                          value={heroUrlDraft}
                          onChange={(e) => setHeroUrlDraft(e.target.value)}
                          placeholder="Paste image URL (https://...)"
                          className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary"
                        />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            void handleFileToDataUrl(
                              e.target.files?.[0],
                              (dataUrl) => {
                                setHeroUrlDraft(dataUrl);
                                setHeroImage(dataUrl);
                                setHeroToast('Updated Engineering Workbench photo.');
                                setTimeout(() => setHeroToast(null), 2400);
                              },
                              1600,
                            )
                          }
                          className="block w-full text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-tertiary file:text-on-tertiary file:font-label file:text-label-sm hover:file:bg-tertiary-container"
                        />
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setHeroImage(heroUrlDraft);
                              setHeroToast('Updated front hero image.');
                              setTimeout(() => setHeroToast(null), 2400);
                            }}
                            className="px-4 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm whitespace-nowrap transition-colors"
                          >
                            Apply Front Image
                          </button>
                          {heroToast && (
                            <span className="font-label text-label-sm text-secondary">{heroToast}</span>
                          )}
                        </div>
                      </div>
                      <div className="sm:col-span-5 flex flex-col gap-3">
                        <div className="rounded-md border border-outline-variant overflow-hidden h-40 relative flex items-center justify-center px-3 py-2 bg-[#070B24]/90">
                          <HeroAtmosphereBackdrop isNight={siteTheme === 'night'} />
                          <div
                            className={`relative z-10 w-full h-full flex items-center gap-2 ${
                              heroFraming.fit === 'cover'
                                ? 'justify-center'
                                : heroFraming.showHeroText
                                  ? 'justify-between'
                                  : heroFraming.align === 'left'
                                    ? 'justify-start'
                                    : heroFraming.align === 'right'
                                      ? 'justify-end'
                                      : 'justify-center'
                            }`}
                          >
                            {heroFraming.fit === 'contain' ? (
                              <>
                                <div
                                  className={`h-full max-w-[65%] inline-flex items-center justify-center overflow-hidden rounded-lg border ${
                                    siteTheme === 'night' ? 'border-white/25' : 'border-white/85'
                                  } ${
                                    heroFraming.showHeroText && heroFraming.align !== 'left' ? 'order-2' : 'order-1'
                                  }`}
                                >
                                  <ResilientImage
                                    src={heroUrlDraft || heroImage}
                                    alt="Front hero image preview"
                                    fallbackLabel="Front Hero Preview"
                                    style={{
                                      transformOrigin: `${heroFraming.posX}% ${heroFraming.posY}%`,
                                      transform: `scale(${Math.max(1, heroFraming.zoom)})`,
                                    }}
                                    className="h-full w-auto max-w-full object-contain block"
                                  />
                                </div>
                                {heroFraming.showHeroText && (
                                  <div
                                    className={`flex-1 min-w-0 flex flex-col gap-0.5 ${
                                      heroFraming.align === 'left' ? 'order-2' : 'order-1'
                                    }`}
                                  >
                                    <span
                                      className={`font-display text-xs font-bold truncate ${
                                        siteTheme === 'night' ? 'text-white' : 'text-[#00105B]'
                                      }`}
                                    >
                                      {heroFraming.heroTitle || 'MENATALLA ZAKY'}
                                    </span>
                                    <span
                                      className={`font-body text-[10px] line-clamp-2 ${
                                        siteTheme === 'night' ? 'text-[#DCE8FF]' : 'text-[#1E3A6D]'
                                      }`}
                                    >
                                      {heroFraming.heroSubtitle}
                                    </span>
                                  </div>
                                )}
                              </>
                            ) : (
                              <ResilientImage
                                src={heroUrlDraft || heroImage}
                                alt="Front hero image preview"
                                fallbackLabel="Front Hero Preview"
                                style={{
                                  objectFit: 'cover',
                                  objectPosition: `${heroFraming.posX}% ${heroFraming.posY}%`,
                                  transformOrigin: `${heroFraming.posX}% ${heroFraming.posY}%`,
                                  transform: `scale(${Math.max(1, heroFraming.zoom)})`,
                                }}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 p-2.5 rounded border border-outline-variant bg-surface">
                          <label className="flex flex-col gap-0.5 font-label text-[11px]">
                            <span>Height: {heroFraming.heightPx}px</span>
                            <input
                              type="range"
                              min={240}
                              max={700}
                              step={10}
                              value={heroFraming.heightPx}
                              onChange={(e) => updateHeroFraming({ heightPx: Number(e.target.value) })}
                              className="w-full accent-secondary"
                            />
                          </label>
                          <label className="flex flex-col gap-0.5 font-label text-[11px]">
                            <span>Focus Zoom: {Math.round(Math.max(1, heroFraming.zoom) * 100)}%</span>
                            <input
                              type="range"
                              min={100}
                              max={280}
                              step={5}
                              value={Math.round(Math.max(1, heroFraming.zoom) * 100)}
                              onChange={(e) => updateHeroFraming({ zoom: Number(e.target.value) / 100 })}
                              className="w-full accent-secondary"
                            />
                          </label>
                          <label className="flex flex-col gap-0.5 font-label text-[11px]">
                            <span>Focus X: {heroFraming.posX}%</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={heroFraming.posX}
                              onChange={(e) => updateHeroFraming({ posX: Number(e.target.value) })}
                              className="w-full accent-secondary"
                            />
                          </label>
                          <label className="flex flex-col gap-0.5 font-label text-[11px]">
                            <span>Focus Y: {heroFraming.posY}%</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={heroFraming.posY}
                              onChange={(e) => updateHeroFraming({ posY: Number(e.target.value) })}
                              className="w-full accent-secondary"
                            />
                          </label>

                          <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="inline-flex rounded border border-outline-variant overflow-hidden">
                              <button
                                type="button"
                                onClick={() => updateHeroFraming({ fit: 'contain' })}
                                className={`px-2 py-0.5 font-label text-[11px] ${
                                  heroFraming.fit === 'contain'
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-card text-on-surface'
                                }`}
                              >
                                Fit &amp; Focus
                              </button>
                              <button
                                type="button"
                                onClick={() => updateHeroFraming({ fit: 'cover' })}
                                className={`px-2 py-0.5 font-label text-[11px] ${
                                  heroFraming.fit === 'cover'
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-card text-on-surface'
                                }`}
                              >
                                Fill Width
                              </button>
                            </div>

                            <div className="inline-flex rounded border border-outline-variant overflow-hidden">
                              {(['left', 'center', 'right'] as const).map((pos) => (
                                <button
                                  key={pos}
                                  type="button"
                                  onClick={() => updateHeroFraming({ align: pos })}
                                  className={`px-2 py-0.5 font-label text-[11px] capitalize ${
                                    heroFraming.align === pos
                                      ? 'bg-primary text-on-primary'
                                      : 'bg-surface-card text-on-surface'
                                  }`}
                                >
                                  {pos}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="col-span-2 pt-1.5 border-t border-outline-variant flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-1.5 cursor-pointer font-label text-[11px] text-on-surface">
                                <input
                                  type="checkbox"
                                  checked={heroFraming.showHeroText}
                                  onChange={(e) => updateHeroFraming({ showHeroText: e.target.checked })}
                                  className="w-3.5 h-3.5 accent-secondary rounded"
                                />
                                <span>Big Front Text Beside Image</span>
                              </label>
                              <button
                                type="button"
                                onClick={resetHeroFraming}
                                className="font-label text-[11px] text-secondary hover:underline"
                              >
                                Reset framing
                              </button>
                            </div>

                            {heroFraming.showHeroText && (
                              <div className="grid grid-cols-1 gap-1.5 pt-0.5">
                                <input
                                  type="text"
                                  aria-label="Big front headline"
                                  value={heroFraming.heroTitle}
                                  onChange={(e) => updateHeroFraming({ heroTitle: e.target.value })}
                                  placeholder="Big front headline..."
                                  className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-xs px-2 py-1 focus:outline-none focus:border-secondary"
                                />
                                <input
                                  type="text"
                                  aria-label="Front subtitle"
                                  value={heroFraming.heroSubtitle}
                                  onChange={(e) => updateHeroFraming({ heroSubtitle: e.target.value })}
                                  placeholder="Subtitle beside image..."
                                  className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-xs px-2 py-1 focus:outline-none focus:border-secondary"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Built-In Section Color Customizer (Motorbike, Archery & More) */}
                <div className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                    <div>
                      <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                        Built-In Section Colors
                      </span>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Motorbike, Archery &amp; Section Colors
                      </h2>
                      <p className="font-body text-body-md text-on-surface-variant">
                        Customize the scroll-linked band colors for Motorbike, Archery, and your main portfolio sections.
                      </p>
                    </div>
                    {Object.keys(sectionColors).length > 0 && (
                      <button
                        type="button"
                        onClick={resetSectionColors}
                        className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container font-label text-label-sm"
                      >
                        Reset Default Colors
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(
                      [
                        { id: 'uni', label: 'Uni Projects' },
                        { id: 'personal', label: 'Personal Projects' },
                        { id: 'competitions', label: 'Competitions' },
                        { id: 'classEvents', label: 'Class Event & Experience' },
                        { id: 'motorbike', label: 'Motorbike' },
                        { id: 'archery', label: 'Archery' },
                      ] as { id: BuiltinSectionId; label: string }[]
                    ).map((item) => {
                      const activeHex = sectionColors[item.id] || DEFAULT_BUILTIN_SECTION_COLORS[item.id];
                      const preview = buildBandPaletteFromHex(activeHex, siteTheme === 'night');
                      return (
                        <div
                          key={item.id}
                          className="p-3 rounded-md border flex flex-col gap-2.5"
                          style={{
                            backgroundColor: preview.bg,
                            color: preview.ink,
                            borderColor: preview.border,
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-title text-sm font-semibold truncate">{item.label}</span>
                            <input
                              type="color"
                              aria-label={`Choose color for ${item.label} section`}
                              value={activeHex}
                              onChange={(e) => updateSectionColor(item.id, e.target.value)}
                              className="w-8 h-8 rounded border border-white/50 bg-transparent cursor-pointer shrink-0"
                            />
                          </div>
                          <span className="font-mono text-[11px] uppercase opacity-90">{activeHex}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Add New Section + Color Picker */}
                <div className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant">
                    <div>
                      <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                        Section Builder
                      </span>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Add New Section &amp; Choose Color
                      </h2>
                      <p className="font-body text-body-md text-on-surface-variant">
                        Create new portfolio bands with custom background colors—the scroll-linked color transitions
                        adapt automatically.
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums">
                      {customSections.length} custom {customSections.length === 1 ? 'section' : 'sections'}
                    </span>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!sectionTitleInput.trim()) return;
                      const created = addCustomSection({
                        title: sectionTitleInput,
                        subtitle: sectionSubtitleInput,
                        colorHex: sectionColorInput,
                        layout: sectionLayoutInput,
                        stickerKey: sectionStickerInput,
                        customStickerDataUrl: sectionCustomStickerUrl,
                        customStickerLabel: sectionCustomStickerLabel,
                      });
                      setSectionTitleInput('');
                      setSectionSubtitleInput('');
                      setSectionCustomStickerUrl(undefined);
                      setSectionCustomStickerLabel(undefined);
                      setSectionToast(`Added section "${created.title}". You can now add cards to it in Make New Media!`);
                      setTimeout(() => setSectionToast(null), 3200);
                    }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
                  >
                    <div className="lg:col-span-7 flex flex-col gap-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="custom-sec-title" className="font-label text-label-lg text-on-surface block mb-1">
                            Section Title
                          </label>
                          <input
                            id="custom-sec-title"
                            type="text"
                            required
                            value={sectionTitleInput}
                            onChange={(e) => setSectionTitleInput(e.target.value)}
                            placeholder="e.g. Robotics Lab, Photography..."
                            className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2"
                          />
                        </div>
                        <div>
                          <label htmlFor="custom-sec-subtitle" className="font-label text-label-lg text-on-surface block mb-1">
                            Subtitle / Kicker
                          </label>
                          <input
                            id="custom-sec-subtitle"
                            type="text"
                            value={sectionSubtitleInput}
                            onChange={(e) => setSectionSubtitleInput(e.target.value)}
                            placeholder="e.g. 05 · Creative Experiments"
                            className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2"
                          />
                        </div>
                        <div>
                          <label htmlFor="custom-sec-layout" className="font-label text-label-lg text-on-surface block mb-1">
                            Card Layout
                          </label>
                          <select
                            id="custom-sec-layout"
                            value={sectionLayoutInput}
                            onChange={(e) => setSectionLayoutInput(e.target.value as 'grid' | 'horizontal')}
                            className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2"
                          >
                            <option value="grid">2-Column Grid</option>
                            <option value="horizontal">Horizontal Scroll Row</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="custom-sec-sticker" className="font-label text-label-lg text-on-surface block mb-1">
                            Fallback Companion Sticker
                          </label>
                          <select
                            id="custom-sec-sticker"
                            value={sectionStickerInput}
                            onChange={(e) => {
                              setSectionStickerInput(e.target.value as BuiltinSectionId);
                              setSectionCustomStickerUrl(undefined);
                              setSectionCustomStickerLabel(undefined);
                            }}
                            className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2"
                          >
                            {Object.entries(PIXEL_ART_COMPANIONS).map(([key, info]) => (
                              <option key={key} value={key}>
                                {info.caption}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <SectionStickerCreator
                        sectionTitle={sectionTitleInput}
                        sectionColorHex={sectionColorInput}
                        stickerKey={sectionStickerInput}
                        customStickerDataUrl={sectionCustomStickerUrl}
                        customStickerLabel={sectionCustomStickerLabel}
                        onChange={(next) => {
                          setSectionStickerInput(next.stickerKey);
                          setSectionCustomStickerUrl(next.customStickerDataUrl);
                          setSectionCustomStickerLabel(next.customStickerLabel);
                        }}
                      />
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-3">
                      <label className="font-label text-label-lg text-on-surface block">
                        Section Color
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        {SECTION_COLOR_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            title={`${sw.label} (${sw.hex})`}
                            aria-label={`Choose ${sw.label}`}
                            onClick={() => setSectionColorInput(sw.hex)}
                            className={`w-7 h-7 rounded-full border transition-transform ${
                              sectionColorInput.toUpperCase() === sw.hex.toUpperCase()
                                ? 'scale-110 ring-2 ring-secondary border-white'
                                : 'border-outline-variant hover:scale-105'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                        <label className="inline-flex items-center gap-2 pl-2 font-label text-label-sm text-on-surface-variant cursor-pointer">
                          <input
                            type="color"
                            aria-label="Custom section color picker"
                            value={sectionColorInput}
                            onChange={(e) => setSectionColorInput(e.target.value)}
                            className="w-8 h-8 rounded border border-outline-variant bg-transparent cursor-pointer"
                          />
                          <span className="font-mono uppercase">{sectionColorInput}</span>
                        </label>
                      </div>

                      {/* Live Section Color Contrast Preview */}
                      {(() => {
                        const preview = buildBandPaletteFromHex(sectionColorInput, siteTheme === 'night');
                        return (
                          <div
                            className="p-3 rounded-md border flex items-center justify-between gap-2"
                            style={{ backgroundColor: preview.bg, color: preview.ink, borderColor: preview.border }}
                          >
                            <div>
                              <span className="font-label text-label-sm uppercase block" style={{ color: preview.kicker }}>
                                {sectionSubtitleInput || 'Custom Section'}
                              </span>
                              <span className="font-headline text-title-md">
                                {sectionTitleInput || 'Section Preview'}
                              </span>
                            </div>
                            <span
                              className="px-2.5 py-0.5 rounded-full font-label text-label-sm"
                              style={{ backgroundColor: preview.pillBg, color: preview.pillInk }}
                            >
                              Preview
                            </span>
                          </div>
                        );
                      })()}

                      <button
                        type="submit"
                        className="w-full px-5 py-2.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                      >
                        + Add New Section
                      </button>
                    </div>
                  </form>

                  {sectionToast && (
                    <div className="p-3 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{sectionToast}</span>
                    </div>
                  )}

                  {customSections.length > 0 && (
                    <div className="pt-3 border-t border-outline-variant grid grid-cols-1 md:grid-cols-2 gap-3">
                      {customSections.map((sec) => {
                        const companion = PIXEL_ART_COMPANIONS[sec.stickerKey] || PIXEL_ART_COMPANIONS.personal;
                        const isEditingSticker = editingStickerSectionId === sec.id;
                        return (
                          <div
                            key={sec.id}
                            className="p-3.5 rounded-md border border-outline-variant bg-surface flex flex-col gap-3"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-11 h-11 rounded border border-outline-variant bg-surface-card p-0.5 shrink-0">
                                  <PixelSprite
                                    companionKey={sec.stickerKey}
                                    customSrc={sec.customStickerDataUrl}
                                    customLabel={sec.customStickerLabel || sec.title}
                                    className="w-full h-full"
                                    compact
                                  />
                                </div>
                                <input
                                  type="color"
                                  aria-label={`Change color for ${sec.title}`}
                                  value={sec.colorHex}
                                  onChange={(e) => updateCustomSection(sec.id, { colorHex: e.target.value })}
                                  className="w-8 h-8 rounded border border-outline-variant bg-transparent cursor-pointer shrink-0"
                                />
                                <div className="min-w-0">
                                  <h3 className="font-title text-title-md text-on-surface truncate">{sec.title}</h3>
                                  <span className="font-label text-label-sm text-on-surface-variant block truncate">
                                    {sec.subtitle} · {sec.layout === 'horizontal' ? 'Horizontal' : 'Grid'}
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void downloadStickerImage(
                                      sec.customStickerDataUrl || companion.src,
                                      `${sec.title}-sticker`,
                                      LOCAL_STICKER_FALLBACKS[sec.stickerKey],
                                    )
                                  }
                                  title="Download section sticker"
                                  aria-label={`Download sticker for ${sec.title}`}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container font-label text-label-sm"
                                >
                                  <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                                    download
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingStickerSectionId(isEditingSticker ? null : sec.id)
                                  }
                                  className="px-2.5 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container font-label text-label-sm"
                                >
                                  {isEditingSticker ? 'Done' : 'Sticker'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeCustomSection(sec.id)}
                                  aria-label={`Remove ${sec.title}`}
                                  className="px-2.5 py-1.5 rounded border border-outline-variant text-error hover:bg-error/10 font-label text-label-sm"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>

                            {isEditingSticker && (
                              <SectionStickerCreator
                                sectionTitle={sec.title}
                                sectionColorHex={sec.colorHex}
                                stickerKey={sec.stickerKey}
                                customStickerDataUrl={sec.customStickerDataUrl}
                                customStickerLabel={sec.customStickerLabel}
                                compact
                                onChange={(next) =>
                                  updateCustomSection(sec.id, {
                                    stickerKey: next.stickerKey,
                                    customStickerDataUrl: next.customStickerDataUrl,
                                    customStickerLabel: next.customStickerLabel,
                                  })
                                }
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

            {/* UNIFIED OWNER PROFILE, WORKBENCH PHOTO & SUMMARY SKILLS EDITOR */}
            <section
              id="owner-profile-editor"
              aria-label="Owner Profile, Workbench Photo and Summary Skills"
              className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                <div>
                  <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                    Edit Profile
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Profile, Workbench Photo &amp; Summary Skills
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Update your photo for the Engineering Workbench banner, job title, About Me text, contact info, and
                    profile skills.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums whitespace-nowrap">
                  {skills.length} skills
                </span>
              </div>

              {/* Photo of Myself for Engineering Workbench */}
              <div className="p-4 rounded-md border border-outline-variant bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <ResilientImage
                    src={heroImage}
                    alt="Engineering Workbench preview"
                    fallbackLabel="Engineering Workbench"
                    className="w-24 h-16 rounded object-cover border border-outline-variant shrink-0 bg-primary"
                  />
                  <div className="min-w-0">
                    <h3 className="font-title text-title-md text-on-surface">
                      Photo of Myself (Engineering Workbench)
                    </h3>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Upload a photo from your phone or computer for the main banner at the top of your portfolio.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary hover:bg-primary cursor-pointer font-label text-label-sm whitespace-nowrap transition-colors">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      photo_camera
                    </span>
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        void handleFileToDataUrl(
                          e.target.files?.[0],
                          (dataUrl) => {
                            setHeroUrlDraft(dataUrl);
                            setHeroImage(dataUrl);
                            setProfileToast('Updated Engineering Workbench photo.');
                            setTimeout(() => setProfileToast(null), 2600);
                          },
                          1600,
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {heroImage !== HERO_BANNER_IMAGE && (
                    <button
                      type="button"
                      onClick={() => {
                        resetHeroImage();
                        setHeroUrlDraft(HERO_BANNER_IMAGE);
                        setProfileToast('Restored default workbench banner.');
                        setTimeout(() => setProfileToast(null), 2600);
                      }}
                      className="px-3 py-2 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container font-label text-label-sm whitespace-nowrap"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateProfile({
                    jobTitle: jobTitleDraft,
                    phone: phoneDraft,
                    email: emailDraft,
                    aboutMe: aboutMeDraft,
                  });
                  setProfileToast('Saved job title, About Me & contact details.');
                  setTimeout(() => setProfileToast(null), 2600);
                }}
                className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
              >
                <div>
                  <label htmlFor="profile-job-title" className="font-label text-label-lg text-on-surface block mb-1">
                    Job Title
                  </label>
                  <input
                    id="profile-job-title"
                    type="text"
                    required
                    value={jobTitleDraft}
                    onChange={(e) => setJobTitleDraft(e.target.value)}
                    placeholder="e.g. Robotics & Firmware Engineer"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  />
                </div>
                <div>
                  <label htmlFor="profile-phone" className="font-label text-label-lg text-on-surface block mb-1">
                    Phone Number
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    placeholder="+20 100 000 0000"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  />
                </div>
                <div>
                  <label htmlFor="profile-email" className="font-label text-label-lg text-on-surface block mb-1">
                    Email Address
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    required
                    value={emailDraft}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    placeholder="menazaki012@gmail.com"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  />
                </div>

                <div className="md:col-span-3">
                  <label htmlFor="profile-about-me" className="font-label text-label-lg text-on-surface block mb-1">
                    About Me Text
                  </label>
                  <textarea
                    id="profile-about-me"
                    rows={3}
                    required
                    value={aboutMeDraft}
                    onChange={(e) => setAboutMeDraft(e.target.value)}
                    placeholder="Write a short introduction about yourself and your work..."
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  />
                </div>

                <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                  {profileToast ? (
                    <div className="p-2.5 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{profileToast}</span>
                    </div>
                  ) : (
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Leave phone blank if you ever want to hide it from visitors.
                    </span>
                  )}
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                  >
                    Save Profile &amp; About Me
                  </button>
                </div>
              </form>

              {/* Profile Summary Skills Editor */}
              <div className="pt-5 border-t border-outline-variant flex flex-col gap-4">
                <div>
                  <h3 className="font-title text-title-md text-on-surface">Profile Summary Skills</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Add, rename, or remove the skills displayed in your portfolio profile summary.
                  </p>
                </div>

                <form onSubmit={handleAddSkill} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    placeholder="Add a skill (e.g. Embedded Linux, KiCad, SolidWorks)..."
                    className="flex-1 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add
                    </span>
                    <span>Add Skill</span>
                  </button>
                </form>

                {skillToast && (
                  <div className="p-3 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      check_circle
                    </span>
                    <span>{skillToast}</span>
                  </div>
                )}

                {skills.length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-variant">
                    No skills configured yet. Add your first skill above.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {skills.map((skill, idx) => {
                      const isEditing = editingSkillIdx === idx;
                      if (isEditing) {
                        return (
                          <form
                            key={`${skill}-${idx}`}
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSaveSkillEdit(idx);
                            }}
                            className="inline-flex items-center gap-1.5 p-1 rounded border-2 border-secondary bg-surface"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingSkillValue}
                              onChange={(e) => setEditingSkillValue(e.target.value)}
                              className="w-36 rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-sm px-2 py-1 focus:outline-none focus:border-secondary"
                            />
                            <button
                              type="submit"
                              aria-label="Save skill"
                              className="px-2 py-1 rounded bg-primary text-on-primary font-label text-label-sm"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSkillIdx(null)}
                              aria-label="Cancel editing skill"
                              className="px-2 py-1 rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-sm"
                            >
                              Cancel
                            </button>
                          </form>
                        );
                      }

                      return (
                        <div
                          key={`${skill}-${idx}`}
                          className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSkillIdx(idx);
                              setEditingSkillValue(skill);
                            }}
                            title="Click to rename skill"
                            className="font-label text-label-sm text-on-surface hover:text-secondary transition-colors"
                          >
                            {skill}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSkillIdx(idx);
                              setEditingSkillValue(skill);
                            }}
                            aria-label={`Edit ${skill}`}
                            className="inline-flex items-center justify-center w-6 h-6 rounded text-on-surface-variant hover:bg-tertiary-container hover:text-on-surface transition-colors"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              removeSkill(idx);
                              showSkillToast(`Removed skill "${skill}".`);
                            }}
                            aria-label={`Remove ${skill}`}
                            className="inline-flex items-center justify-center w-6 h-6 rounded text-on-surface-variant hover:bg-error/10 hover:text-error transition-colors"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              close
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
              </section>
            )}

            {/* SECTION 4: VISITOR RESPONSES & MESSAGES INBOX (Dedicated Tab Beside Theme) */}
            {activeTab === 'visitor-responses' && (
              <section
                role="tabpanel"
                aria-label="Visitor Responses and Messages"
                className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                  <div className="flex flex-wrap items-center gap-3">
                    <div>
                      <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                        Section 04
                      </span>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Visitor Responses &amp; Messages
                      </h2>
                      <p className="font-body text-body-md text-on-surface-variant">
                        Incoming Cusdis opinions and replies on your posters, videos, and diary entries.
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums whitespace-nowrap">
                      {unreadCount} unread
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Filter visitor messages"
                      value={messagesFilter}
                      onChange={(e) => setMessagesFilter(e.target.value as 'all' | 'unread')}
                      className="rounded border border-outline-variant bg-surface text-on-surface font-label text-label-sm py-1.5 pl-3 pr-8"
                    >
                      <option value="all">All Messages</option>
                      <option value="unread">Unread Only</option>
                    </select>
                    <button
                      type="button"
                      onClick={markAllCommentsRead}
                      className="px-3.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container font-label text-label-sm whitespace-nowrap transition-colors"
                    >
                      Mark all read
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleMessages.length === 0 ? (
                    <p className="font-body text-body-md text-on-surface-variant col-span-full">
                      No visitor messages matching this filter.
                    </p>
                  ) : (
                    visibleMessages.map(({ entry, comment, idx, key }) => {
                      const isUnread = comment.unread !== false;
                      return (
                        <article
                          key={key}
                          className={`p-4 rounded-md border flex flex-col gap-3 ${
                            isUnread ? 'border-secondary bg-tertiary-container' : 'border-outline-variant bg-surface'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-title text-title-md text-on-surface">{comment.author}</span>
                                {isUnread && (
                                  <span className="px-2 py-0.5 rounded-full bg-secondary text-on-secondary font-label text-label-sm">
                                    New
                                  </span>
                                )}
                              </div>
                              <span className="font-label text-label-sm text-on-surface-variant">
                                On: {entry.title} · {comment.date}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => markCommentRead(entry.id, idx)}
                              className="font-label text-label-sm text-secondary hover:underline shrink-0"
                            >
                              {isUnread ? 'Mark read' : 'Read'}
                            </button>
                          </div>

                          <p className="font-body text-body-md text-on-surface">{comment.text}</p>

                          {comment.ownerReply ? (
                            <div className="p-2.5 rounded bg-surface-card border border-outline-variant">
                              <span className="font-label text-label-sm text-secondary block">Your reply:</span>
                              <p className="font-body text-body-md text-on-surface-variant">{comment.ownerReply}</p>
                            </div>
                          ) : (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                const draft = replyDrafts[key] || '';
                                if (!draft.trim()) return;
                                replyToComment(entry.id, idx, draft);
                                setReplyDrafts((prev) => ({ ...prev, [key]: '' }));
                              }}
                              className="flex items-center gap-2 pt-1"
                            >
                              <input
                                type="text"
                                required
                                value={replyDrafts[key] || ''}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                placeholder="Write a reply..."
                                className="flex-1 rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-1.5"
                              />
                              <button
                                type="submit"
                                className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm whitespace-nowrap transition-colors"
                              >
                                Reply
                              </button>
                            </form>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
