import React, { useEffect, useState } from 'react';
import { useFolio } from '../context/FolioContext';
import { DEFAULT_POSTER_FALLBACK, ENTRY_STATE_OPTIONS } from '../data/initialEntries';
import type { EntryState, FolioResourceLink, PosterFraming, SectionId } from '../types/folio';
import { downloadPortfolioBackup, readJsonBackupFile } from '../utils/backupFile';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import {
  type BranchDraft,
  BranchFieldsEditor,
  createEmptyBranchDraft,
  draftToBranchPayload,
  hasBranchDraftContent,
} from './BranchFieldsEditor';
import { GalleryImagesEditor } from './GalleryImagesEditor';
import { DEFAULT_CARD_POSTER_FRAMING, PosterZoomEditor } from './PosterZoomEditor';
import { ResourceLinksEditor } from './ResourceLinksEditor';
import { SkillTagBoxInput } from './SkillTagBoxInput';
import { StarRatingInput } from './StarRating';

interface OwnerStudioModalProps {
  isOpen: boolean;
  preselectId: string | null;
  onClose: () => void;
  onOpenFullDashboard: () => void;
}

export function OwnerStudioModal({
  isOpen,
  preselectId,
  onClose,
  onOpenFullDashboard,
}: OwnerStudioModalProps) {
  const {
    entries,
    neededSkillsPool,
    learnedSkillsPool,
    customSections,
    isOwnerUnlocked,
    authUser,
    isCloudAdmin,
    signInOwnerWithGoogle,
    signOutGoogle,
    unlockOwner,
    lockOwner,
    addEntry,
    updateEntryMedia,
    removeEntry,
    addEntryBranch,
    addSkill,
    addNeededSkills,
    removeNeededSkill,
    addLearnedSkills,
    removeLearnedSkill,
    exportPortfolioBackup,
    importPortfolioBackup,
    storageQuotaExceeded,
  } = useFolio();

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const [targetCard, setTargetCard] = useState<string>('__new__');
  const [editMode, setEditMode] = useState<'main' | 'branch'>('main');
  const [newTitle, setNewTitle] = useState('');
  const [newSection, setNewSection] = useState<SectionId>('uni');
  const [newPeriod, setNewPeriod] = useState('');
  const [newState, setNewState] = useState<EntryState>('Completed');
  const [posterUrl, setPosterUrl] = useState(DEFAULT_POSTER_FALLBACK);
  const [posterFraming, setPosterFraming] = useState<PosterFraming>(DEFAULT_CARD_POSTER_FRAMING);
  const [certificateUrl, setCertificateUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [resources, setResources] = useState<FolioResourceLink[]>([]);
  const [newDescribe, setNewDescribe] = useState('');
  const [entryRating, setEntryRating] = useState<number>(4.5);
  const [entryRateNote, setEntryRateNote] = useState('');
  const [skillsNeeded, setSkillsNeeded] = useState<string[]>([]);
  const [skillsLearned, setSkillsLearned] = useState<string[]>([]);
  const [syncToProfileSkills, setSyncToProfileSkills] = useState(false);
  const [showProblemSolution, setShowProblemSolution] = useState(false);
  const [newProblem, setNewProblem] = useState('');
  const [newSolution, setNewSolution] = useState('');
  const [branchDraft, setBranchDraft] = useState<BranchDraft>(createEmptyBranchDraft);
  const [newEntryBranches, setNewEntryBranches] = useState<BranchDraft[]>([]);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setPinError(false);
    setConfirmDeleteTarget(false);
    const nextTarget = preselectId || '__new__';
    setTargetCard(nextTarget);
    setEditMode('main');
    setShowProblemSolution(false);
    setBranchDraft(createEmptyBranchDraft());
    setNewEntryBranches([]);
    if (nextTarget !== '__new__') {
      const found = entries.find((e) => e.id === nextTarget);
      if (found) {
        setNewTitle(found.title || '');
        setNewPeriod(found.period || '');
        setNewSection(found.section || 'uni');
        setNewState(found.state || 'Completed');
        setPosterUrl(found.poster);
        setPosterFraming(found.posterFraming || DEFAULT_CARD_POSTER_FRAMING);
        setCertificateUrl(found.certificateImage || '');
        setGalleryImages(found.galleryImages || []);
        setYoutubeUrl(found.youtubeUrl || '');
        setResources(found.resources || []);
        setNewDescribe(found.describe || '');
        setEntryRating(found.rating ?? 4.5);
        setEntryRateNote(found.rateNote || '');
        setSkillsNeeded(found.skillsNeeded || []);
        setSkillsLearned(found.skillsLearned || []);
        setNewProblem(found.problem || '');
        setNewSolution(found.solution || '');
      }
    } else {
      setNewState('Completed');
      setPosterUrl(DEFAULT_POSTER_FALLBACK);
      setPosterFraming(DEFAULT_CARD_POSTER_FRAMING);
      setCertificateUrl('');
      setGalleryImages([]);
      setYoutubeUrl('');
      setResources([]);
      setNewTitle('');
      setNewPeriod('');
      setNewDescribe('');
      setEntryRating(4.5);
      setEntryRateNote('');
      setSkillsNeeded([]);
      setSkillsLearned([]);
      setNewProblem('');
      setNewSolution('');
    }
  }, [isOpen, preselectId, entries]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTargetChange = (nextVal: string) => {
    setTargetCard(nextVal);
    setConfirmDeleteTarget(false);
    setShowProblemSolution(false);
    setNewEntryBranches([]);
    if (nextVal === '__new__') {
      setEditMode('main');
      setNewState('Completed');
      setPosterUrl(DEFAULT_POSTER_FALLBACK);
      setPosterFraming(DEFAULT_CARD_POSTER_FRAMING);
      setCertificateUrl('');
      setGalleryImages([]);
      setYoutubeUrl('');
      setResources([]);
      setNewDescribe('');
      setEntryRating(4.5);
      setEntryRateNote('');
      setSkillsNeeded([]);
      setSkillsLearned([]);
      setNewProblem('');
      setNewSolution('');
    } else {
      const found = entries.find((e) => e.id === nextVal);
      setNewTitle(found ? found.title || '' : '');
      setNewPeriod(found ? found.period || '' : '');
      setNewSection(found ? found.section || 'uni' : 'uni');
      setNewState(found ? found.state || 'Completed' : 'Completed');
      setPosterUrl(found ? found.poster : DEFAULT_POSTER_FALLBACK);
      setPosterFraming(found?.posterFraming || DEFAULT_CARD_POSTER_FRAMING);
      setCertificateUrl(found ? found.certificateImage || '' : '');
      setGalleryImages(found ? found.galleryImages || [] : []);
      setYoutubeUrl(found ? found.youtubeUrl || '' : '');
      setResources(found ? found.resources || [] : []);
      setNewDescribe(found ? found.describe || '' : '');
      setEntryRating(found ? found.rating ?? 4.5 : 4.5);
      setEntryRateNote(found ? found.rateNote || '' : '');
      setSkillsNeeded(found ? found.skillsNeeded || [] : []);
      setSkillsLearned(found ? found.skillsLearned || [] : []);
      setNewProblem(found ? found.problem || '' : '');
      setNewSolution(found ? found.solution || '' : '');
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockOwner(pinInput)) {
      setPinError(false);
      setPinInput('');
    } else {
      setPinError(true);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 1200, 0.84);
      setPosterUrl(dataUrl);
    } catch {
      // Ignore unreadable file
    }
  };

  const handleCertificateFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 1400, 0.85);
      setCertificateUrl(dataUrl);
    } catch {
      // Ignore unreadable file
    }
  };

  const handleSaveMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetCard === '__new__') {
      addEntry(
        {
          title: newTitle,
          section: newSection,
          period: newPeriod,
          state: newState,
          poster: posterUrl,
          posterFraming,
          certificateImage: certificateUrl,
          galleryImages,
          branches: newEntryBranches
            .filter((b) => hasBranchDraftContent(b))
            .map((b, idx) => ({
              id: `branch-${Date.now()}-${idx}`,
              ...draftToBranchPayload(b, `Branch ${idx + 1}`),
            })),
          youtubeUrl,
          resources,
          describe: newDescribe.trim() || 'Poster and unlisted YouTube demonstration added by owner.',
          problem: newProblem,
          solution: newSolution,
          skillsNeeded,
          skillsLearned,
          rating: entryRating,
          rateNote: entryRateNote,
        },
        'Owner Media Access',
      );
      if (syncToProfileSkills) {
        [...skillsNeeded, ...skillsLearned].forEach((s) => addSkill(s));
      }
    } else if (editMode === 'branch') {
      addEntryBranch(targetCard, draftToBranchPayload(branchDraft, 'Milestone Update'));
    } else {
      updateEntryMedia(targetCard, {
        title: newTitle,
        period: newPeriod,
        section: newSection,
        state: newState,
        poster: posterUrl,
        posterFraming,
        certificateImage: certificateUrl,
        galleryImages,
        youtubeUrl,
        resources,
        describe: newDescribe,
        problem: newProblem,
        solution: newSolution,
        skillsNeeded,
        skillsLearned,
        rating: entryRating,
        rateNote: entryRateNote,
      });
      if (syncToProfileSkills) {
        [...skillsNeeded, ...skillsLearned].forEach((s) => addSkill(s));
      }
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/45 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg rounded-lg border border-outline-variant bg-surface-card text-on-surface shadow-2xl max-h-[90vh] overflow-y-auto folio-scroll-y">
        <div className="p-6 flex flex-col gap-5">
          <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant">
            <div>
              <h2 id="owner-modal-title" className="font-headline text-headline-md text-on-surface">
                Owner Media Access
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Restricted to updating &amp; adding posters and unlisted YouTube videos.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          {!isOwnerUnlocked ? (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-md bg-tertiary-container text-on-tertiary-container flex flex-col gap-3">
                <p className="font-body text-body-md">
                  Sign in with your owner Google account so edits sync live across your computer and Android phone.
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-lg transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    cloud_sync
                  </span>
                  <span>{googleSigningIn ? 'Signing in...' : 'Sign in with Google (Cloud Sync)'}</span>
                </button>
                {authUser && !isCloudAdmin && (
                  <div className="flex items-center justify-between gap-2 text-xs text-error">
                    <span>Signed in as {authUser.email || 'another account'}. Use menazaki012@gmail.com for owner sync.</span>
                    <button type="button" onClick={() => void signOutGoogle()} className="underline shrink-0">
                      Sign out
                    </button>
                  </div>
                )}
                {googleAuthError && <p className="font-label text-label-sm text-error">{googleAuthError}</p>}
              </div>

              <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                <span className="flex-1 h-px bg-outline-variant" />
                <span className="font-label uppercase tracking-wider">Or Local PIN Only</span>
                <span className="flex-1 h-px bg-outline-variant" />
              </div>

              <form onSubmit={handleUnlock} className="flex items-center gap-3">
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
                  className="px-5 py-2 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container font-label text-label-lg whitespace-nowrap transition-colors"
                >
                  Unlock
                </button>
              </form>
              {pinError && <p className="font-label text-label-sm text-error">Incorrect PIN. Please try again.</p>}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded bg-secondary-container text-on-secondary-container">
                <span className="font-label text-label-sm flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isCloudAdmin ? 'cloud_done' : 'verified_user'}
                  </span>
                  {isCloudAdmin ? 'Cloud Sync active (all devices)' : 'Local session active (sign in for phone sync)'}
                </span>
                <div className="flex items-center gap-3">
                  {!isCloudAdmin && (
                    <button
                      type="button"
                      onClick={() => void signInOwnerWithGoogle()}
                      className="px-2.5 py-1 rounded border border-secondary bg-surface text-secondary hover:bg-tertiary-container font-label text-label-sm transition-colors"
                    >
                      Connect Google Sync
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFullDashboard();
                    }}
                    className="px-2.5 py-1 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm transition-colors"
                  >
                    Open Admin Window →
                  </button>
                  <button
                    type="button"
                    onClick={lockOwner}
                    className="font-label text-label-sm text-secondary hover:underline"
                  >
                    Lock
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-on-surface">
                    Laptop Backup (.json)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const snapshot = exportPortfolioBackup();
                        downloadPortfolioBackup(snapshot);
                        setBackupNotice({
                          ok: true,
                          text: `Downloaded backup (${snapshot.entries.length} entries).`,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        download
                      </span>
                      <span>Save Backup</span>
                    </button>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant bg-surface-card hover:bg-tertiary-container font-label text-label-sm text-on-surface cursor-pointer transition-colors">
                      <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                        upload_file
                      </span>
                      <span>Upload Backup</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const parsed = await readJsonBackupFile(file);
                            const res = importPortfolioBackup(parsed);
                            setBackupNotice({ ok: res.ok, text: res.message });
                          } catch (err) {
                            setBackupNotice({
                              ok: false,
                              text: err instanceof Error ? err.message : 'Invalid backup file.',
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
                {storageQuotaExceeded && (
                  <p className="font-label text-[11px] text-error">
                    Browser storage is full—save a backup file to your laptop so changes are not lost.
                  </p>
                )}
                {backupNotice && (
                  <p className={`font-label text-[11px] ${backupNotice.ok ? 'text-secondary' : 'text-error'}`}>
                    {backupNotice.text}
                  </p>
                )}
              </div>

              <form onSubmit={handleSaveMedia} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="owner-target-card" className="font-label text-label-lg text-on-surface block mb-1">
                    Target Card (or add new poster/video)
                  </label>
                  <select
                    id="owner-target-card"
                    value={targetCard}
                    onChange={(e) => handleTargetChange(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  >
                    <option value="__new__">+ Add New Poster &amp; Unlisted Video Entry</option>
                    {entries.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.categoryLabel}: {item.title}
                      </option>
                    ))}
                  </select>
                </div>

                {targetCard === '__new__' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded bg-surface-container-low border border-outline-variant">
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Entry title"
                      className="rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                    />
                    <select
                      value={newSection}
                      onChange={(e) => setNewSection(e.target.value as SectionId)}
                      className="rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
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
                    <input
                      type="text"
                      value={newPeriod}
                      onChange={(e) => setNewPeriod(e.target.value)}
                      placeholder="Period (e.g. Dec 2026)"
                      className="rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                    />
                    <select
                      aria-label="Entry stage"
                      value={newState}
                      onChange={(e) => setNewState(e.target.value as EntryState)}
                      className="rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                    >
                      {ENTRY_STATE_OPTIONS.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {targetCard !== '__new__' && (
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-md border border-outline-variant bg-surface-container">
                    <button
                      type="button"
                      onClick={() => setEditMode('main')}
                      className={`py-1.5 px-2 rounded font-label text-label-sm transition-colors ${
                        editMode === 'main' ? 'bg-primary text-on-primary' : 'bg-surface-card text-on-surface'
                      }`}
                    >
                      Edit Main Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditMode('branch')}
                      className={`py-1.5 px-2 rounded font-label text-label-sm transition-colors ${
                        editMode === 'branch' ? 'bg-primary text-on-primary' : 'bg-surface-card text-on-surface'
                      }`}
                    >
                      + Add Branch Update
                    </button>
                  </div>
                )}

                {targetCard !== '__new__' && editMode === 'branch' ? (
                  <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low">
                    <BranchFieldsEditor
                      idPrefix="owner-branch"
                      draft={branchDraft}
                      onChange={setBranchDraft}
                      compact
                    />
                  </div>
                ) : (
                  <>
                    {targetCard !== '__new__' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label htmlFor="owner-edit-title" className="font-label text-label-lg text-on-surface block mb-1">
                            Entry Name / Title
                          </label>
                          <input
                            id="owner-edit-title"
                            type="text"
                            required
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            placeholder="Entry title"
                            className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                          />
                        </div>
                        <div>
                          <label htmlFor="owner-edit-section" className="font-label text-label-lg text-on-surface block mb-1">
                            Section
                          </label>
                          <select
                            id="owner-edit-section"
                            value={newSection}
                            onChange={(e) => setNewSection(e.target.value as SectionId)}
                            className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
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
                          <label htmlFor="owner-edit-stage" className="font-label text-label-lg text-on-surface block mb-1">
                            Stage / Status
                          </label>
                          <select
                            id="owner-edit-stage"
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
                        <div className="sm:col-span-2">
                          <label htmlFor="owner-edit-period" className="font-label text-label-lg text-on-surface block mb-1">
                            Period / Date
                          </label>
                          <input
                            id="owner-edit-period"
                            type="text"
                            value={newPeriod}
                            onChange={(e) => setNewPeriod(e.target.value)}
                            placeholder="Dec 2026"
                            className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                          />
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label htmlFor="owner-poster-url" className="font-label text-label-lg text-on-surface">
                          Poster Image
                        </label>
                        <span className="font-label text-[11px] text-secondary">Main Dashboard Cover</span>
                      </div>
                      <input
                        id="owner-poster-url"
                        type="text"
                        value={posterUrl}
                        onChange={(e) => setPosterUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 mb-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                      />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="block w-full text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-tertiary file:text-on-tertiary file:font-label file:text-label-sm hover:file:bg-tertiary-container mb-2"
                      />
                      <PosterZoomEditor
                        src={posterUrl}
                        alt="Card poster preview"
                        fallbackLabel={newTitle || 'Poster preview'}
                        framing={posterFraming}
                        onChange={setPosterFraming}
                        heightClass="h-40"
                      />
                    </div>

                    <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="owner-certificate-url" className="font-label text-label-lg text-on-surface">
                          Certificate Image <span className="font-normal text-on-surface-variant">(Optional)</span>
                        </label>
                        <span className="font-label text-[11px] text-secondary">Right Side in Details</span>
                      </div>
                      <input
                        id="owner-certificate-url"
                        type="text"
                        value={certificateUrl}
                        onChange={(e) => setCertificateUrl(e.target.value)}
                        placeholder="Certificate URL or upload below..."
                        className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCertificateFileChange}
                          className="block flex-1 min-w-[200px] text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-primary file:text-on-primary file:font-label file:text-label-sm hover:file:bg-secondary"
                        />
                        {certificateUrl && (
                          <button
                            type="button"
                            onClick={() => setCertificateUrl('')}
                            className="font-label text-label-sm text-error hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <GalleryImagesEditor
                      idPrefix="owner"
                      images={galleryImages}
                      onChange={setGalleryImages}
                    />

                    <div>
                      <label htmlFor="owner-youtube-url" className="font-label text-label-lg text-on-surface block mb-1">
                        Unlisted YouTube Video URL
                      </label>
                      <input
                        id="owner-youtube-url"
                        type="url"
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        placeholder="https://youtu.be/your-unlisted-id"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                      />
                      <span className="font-label text-label-sm text-on-surface-variant mt-1 block">
                        Supports standard, youtu.be, and Shorts unlisted links.
                      </span>
                    </div>

                    <ResourceLinksEditor
                      idPrefix="owner"
                      resources={resources}
                      onResourcesChange={setResources}
                    />

                    <div>
                      <label htmlFor="owner-describe-input" className="font-label text-label-lg text-on-surface block mb-1">
                        Description / Experience Note <span className="font-normal text-on-surface-variant">(Optional)</span>
                      </label>
                      <textarea
                        id="owner-describe-input"
                        rows={3}
                        value={newDescribe}
                        onChange={(e) => setNewDescribe(e.target.value)}
                        placeholder="Write your experience, lessons learned, or project overview..."
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                      />
                    </div>

                    <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            star
                          </span>
                          <span>My Rating &amp; Rate Note (Shown on Card)</span>
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant">Click stars or ±0.5</span>
                      </div>
                      <StarRatingInput id="owner-rating-input" value={entryRating} onChange={setEntryRating} />
                      <div>
                        <label htmlFor="owner-rate-note" className="font-label text-label-sm text-on-surface block mb-1">
                          Rate Note / Short Summary{' '}
                          <span className="font-normal text-on-surface-variant">(Optional)</span>
                        </label>
                        <input
                          id="owner-rate-note"
                          type="text"
                          value={entryRateNote}
                          onChange={(e) => setEntryRateNote(e.target.value)}
                          placeholder="Short takeaway shown on card & modal..."
                          className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            school
                          </span>
                          <span>Skills Needed &amp; Learnt (Shown on Card)</span>
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant">Optional</span>
                      </div>
                      <SkillTagBoxInput
                        id="owner-skills-needed"
                        label="Skills Needed"
                        value={skillsNeeded}
                        onChange={setSkillsNeeded}
                        suggestions={neededSkillsPool}
                        onSaveSuggestion={addNeededSkills}
                        onDeleteSuggestion={removeNeededSkill}
                        placeholder="Type a skill & press Enter or + Add"
                        tone="needed"
                      />
                      <SkillTagBoxInput
                        id="owner-skills-learned"
                        label="Skills Learnt"
                        value={skillsLearned}
                        onChange={setSkillsLearned}
                        suggestions={learnedSkillsPool}
                        onSaveSuggestion={addLearnedSkills}
                        onDeleteSuggestion={removeLearnedSkill}
                        placeholder="Type a skill & press Enter or + Add"
                        tone="learned"
                      />
                      <label className="flex items-center gap-2 pt-1 border-t border-outline-variant cursor-pointer">
                        <input
                          type="checkbox"
                          checked={syncToProfileSkills}
                          onChange={(e) => setSyncToProfileSkills(e.target.checked)}
                          className="w-4 h-4 accent-secondary rounded"
                        />
                        <span className="font-label text-[11px] text-on-surface-variant">
                          Also add these skills to Profile Core Skills box
                        </span>
                      </label>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      <button
                        type="button"
                        aria-expanded={showProblemSolution}
                        onClick={() => setShowProblemSolution((prev) => !prev)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-tertiary-container text-on-surface font-label text-label-sm transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                            {showProblemSolution ? 'expand_less' : 'add_circle'}
                          </span>
                          <span>
                            {showProblemSolution
                              ? 'Hide Problem & Solution'
                              : newProblem.trim() || newSolution.trim()
                                ? 'Edit Problem & Solution (Added)'
                                : '+ Add Problem & Solution (Optional)'}
                          </span>
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant">
                          {showProblemSolution ? 'Collapse' : 'Optional'}
                        </span>
                      </button>

                      {showProblemSolution && (
                        <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-secondary">
                              Problem &amp; Solution (Shown Only If Written)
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
                            <label htmlFor="owner-problem-input" className="font-label text-label-sm text-on-surface block mb-1">
                              Problem
                            </label>
                            <textarea
                              id="owner-problem-input"
                              rows={2}
                              value={newProblem}
                              onChange={(e) => setNewProblem(e.target.value)}
                              placeholder="What challenge or constraint were you solving?"
                              className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                            />
                          </div>
                          <div>
                            <label htmlFor="owner-solution-input" className="font-label text-label-sm text-on-surface block mb-1">
                              Solution
                            </label>
                            <textarea
                              id="owner-solution-input"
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
                    {targetCard === '__new__' && (
                      <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-label text-label-sm text-on-surface flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                                alt_route
                              </span>
                              <span>Branches (Optional)</span>
                            </span>
                            <span className="font-body text-[11px] text-on-surface-variant block">
                              {newEntryBranches.length === 0
                                ? 'Main entry only unless you add a branch.'
                                : `${newEntryBranches.length} branch${newEntryBranches.length === 1 ? '' : 'es'} added`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setNewEntryBranches((prev) => [...prev, createEmptyBranchDraft()])}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm whitespace-nowrap transition-colors"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              add
                            </span>
                            <span>{newEntryBranches.length === 0 ? 'Add Branch' : 'Add Another Branch'}</span>
                          </button>
                        </div>

                        {newEntryBranches.map((branchItem, idx) => (
                          <div
                            key={`owner-new-branch-${idx}`}
                            className="p-3 rounded border border-outline-variant bg-surface-card flex flex-col gap-2.5"
                          >
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-outline-variant">
                              <span className="font-label text-label-sm text-secondary tabular-nums">
                                Branch {idx + 1} · {branchItem.state}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setNewEntryBranches((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                                }
                                className="font-label text-[11px] text-error hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                            <BranchFieldsEditor
                              idPrefix={`owner-new-branch-${idx}`}
                              draft={branchItem}
                              onChange={(nextDraft) =>
                                setNewEntryBranches((prev) =>
                                  prev.map((curr, itemIdx) => (itemIdx === idx ? nextDraft : curr)),
                                )
                              }
                              compact
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFullDashboard();
                    }}
                    className="font-label text-label-lg text-secondary hover:underline"
                  >
                    Open Full Admin Dashboard →
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    {targetCard !== '__new__' && (
                      confirmDeleteTarget ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              removeEntry(targetCard);
                              setConfirmDeleteTarget(false);
                              onClose();
                            }}
                            className="px-3.5 py-2.5 rounded bg-error text-on-error hover:opacity-90 font-label text-label-sm whitespace-nowrap"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTarget(false)}
                            className="px-3 py-2.5 rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTarget(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded border border-error/40 bg-surface-card text-error hover:bg-error/10 font-label text-label-sm whitespace-nowrap transition-colors"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            delete
                          </span>
                          <span>Delete Media</span>
                        </button>
                      )
                    )}
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                    >
                      {targetCard !== '__new__' && editMode === 'branch' ? 'Add Branch Update' : 'Save Media'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
