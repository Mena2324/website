import React, { useMemo, useRef, useState } from 'react';
import { OWNER_PIN, useFolio } from '../context/FolioContext';
import { DEFAULT_POSTER_FALLBACK, parseYouTubeId } from '../data/initialEntries';
import type { FolioComment, FolioEntry, SectionId } from '../types/folio';
import { PixelSprite } from './PixelSprite';
import { ResilientImage } from './ResilientImage';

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
    isOwnerUnlocked,
    unlockOwner,
    lockOwner,
    setActiveView,
    addEntry,
    updateEntryMedia,
    markCommentRead,
    markAllCommentsRead,
    replyToComment,
    addSkill,
    updateSkill,
    removeSkill,
  } = useFolio();

  const isLocked = !isOwnerUnlocked;
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [activeTab, setActiveTab] = useState<'make-new' | 'update-media'>('make-new');

  // Make New Media form state
  const [newTitle, setNewTitle] = useState('');
  const [newSection, setNewSection] = useState<SectionId>('uni');
  const [newPeriod, setNewPeriod] = useState('');
  const [newPosterUrl, setNewPosterUrl] = useState(DEFAULT_POSTER_FALLBACK);
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newToastVisible, setNewToastVisible] = useState(false);

  // Update Media state
  const [inventorySectionFilter, setInventorySectionFilter] = useState<string>('all');
  const [inventoryVideoFilter, setInventoryVideoFilter] = useState<string>('all');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editPosterUrl, setEditPosterUrl] = useState('');
  const [editYoutubeUrl, setEditYoutubeUrl] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [updateToastVisible, setUpdateToastVisible] = useState(false);

  // Summary Skills Editor state
  const [skillInput, setSkillInput] = useState('');
  const [editingSkillIdx, setEditingSkillIdx] = useState<number | null>(null);
  const [editingSkillValue, setEditingSkillValue] = useState('');
  const [skillToast, setSkillToast] = useState<string | null>(null);

  // Messages inbox state
  const [messagesFilter, setMessagesFilter] = useState<'all' | 'unread'>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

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
    lockOwner();
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === OWNER_PIN) {
      unlockOwner(pinInput);
      setPinError(false);
      setPinInput('');
    } else {
      setPinError(true);
    }
  };

  const handleFileToDataUrl = (file: File | undefined, onLoaded: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMakeNewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addEntry(
      {
        title: newTitle,
        section: newSection,
        period: newPeriod,
        poster: newPosterUrl,
        youtubeUrl: newYoutubeUrl,
        describe: newDescription,
        rateNote: 'Added via Owner Media Dashboard.',
      },
      'Owner Media Dashboard',
    );
    setNewTitle('');
    setNewPeriod('');
    setNewPosterUrl(DEFAULT_POSTER_FALLBACK);
    setNewYoutubeUrl('');
    setNewDescription('');
    setNewToastVisible(true);
    setTimeout(() => setNewToastVisible(false), 2600);
  };

  const openUpdateEditor = (item: FolioEntry) => {
    setEditingEntryId(item.id);
    setEditPosterUrl(item.poster || DEFAULT_POSTER_FALLBACK);
    setEditYoutubeUrl(item.youtubeUrl || '');
    setEditDescription(item.describe || '');
    requestAnimationFrame(() => {
      updateEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntryId) return;
    updateEntryMedia(editingEntryId, {
      poster: editPosterUrl,
      youtubeUrl: editYoutubeUrl,
      describe: editDescription,
    });
    setUpdateToastVisible(true);
    setTimeout(() => setUpdateToastVisible(false), 2600);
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
        {/* Page Heading + Summary Metrics */}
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
        </section>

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
              Enter your owner PIN to add or update posters, skills, and unlisted YouTube videos.
            </p>
            <form onSubmit={handleUnlock} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-2">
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
                className="px-5 py-2 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-lg whitespace-nowrap"
              >
                Unlock
              </button>
            </form>
            {pinError && <p className="font-label text-label-sm text-error">Incorrect PIN. Please try again.</p>}
          </section>
        ) : (
          <section className="flex flex-col gap-6">
            {/* 2 Horizontal Section Tabs */}
            <div
              role="tablist"
              aria-label="Media Studio Sections"
              className="grid grid-cols-2 gap-2 sm:gap-3 p-1 sm:p-1.5 rounded-lg border border-outline-variant bg-surface-container"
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
                          <option value="motorbike">Motorbike</option>
                          <option value="archery">Archery</option>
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
                    </div>

                    <div>
                      <label htmlFor="new-poster-url" className="font-label text-label-lg text-on-surface block mb-1">
                        Poster / Certificate Image
                      </label>
                      <input
                        id="new-poster-url"
                        type="text"
                        value={newPosterUrl}
                        onChange={(e) => setNewPosterUrl(e.target.value)}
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
                      <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                        <ResilientImage
                          src={newPosterUrl}
                          alt="New poster preview"
                          fallbackLabel="Poster preview"
                          className="w-full h-40 object-cover"
                        />
                      </div>
                    </div>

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

                    {newToastVisible && (
                      <div className="p-3 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          check_circle
                        </span>
                        <span>Created new poster, unlisted video &amp; experience entry.</span>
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
                      <option value="motorbike">Motorbike</option>
                      <option value="archery">Archery</option>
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
                      <button
                        type="button"
                        onClick={() => setEditingEntryId(null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container font-label text-label-sm shrink-0"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          close
                        </span>
                        <span>Close</span>
                      </button>
                    </div>

                    <form onSubmit={handleUpdateSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      <div className="lg:col-span-6 flex flex-col gap-3">
                        <div>
                          <label
                            htmlFor="poster-url-input"
                            className="font-label text-label-lg text-on-surface block mb-1"
                          >
                            Poster / Certificate Image
                          </label>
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
                        <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                          <ResilientImage
                            src={editPosterUrl}
                            alt="Live poster preview"
                            fallbackLabel={editingEntry.title}
                            className="w-full h-44 object-cover"
                          />
                        </div>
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
                            Save Update
                          </button>
                        </div>
                      </div>
                    </form>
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
                          <ResilientImage
                            src={item.poster}
                            alt={`${item.title} poster`}
                            fallbackLabel={item.title}
                            className="w-20 h-14 rounded object-cover shrink-0 border border-outline-variant"
                          />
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

                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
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
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* SUMMARY SKILLS EDITOR */}
            <section
              aria-label="Summary Skills Editor"
              className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                <div className="flex items-center gap-3">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-surface">Summary Skills</h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Add, rename, or remove the skill buttons displayed in your Portfolio Summary card.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums whitespace-nowrap">
                    {skills.length} skills
                  </span>
                </div>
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
            </section>

            {/* Full-Width Row: Visitor Responses & Cusdis Messages Inbox */}
            <section className="rounded-lg border border-outline-variant bg-surface-card p-4 sm:p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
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
          </section>
        )}
      </main>
    </div>
  );
}
