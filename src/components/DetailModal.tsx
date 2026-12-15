import React, { useEffect, useState } from 'react';
import { useFolio } from '../context/FolioContext';
import { getStateBadgeClass, parseYouTubeId } from '../data/initialEntries';
import type { FolioEntry } from '../types/folio';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';
import { getResourceIcon } from './ResourceLinksEditor';
import { StarRating } from './StarRating';

interface DetailModalProps {
  entry: FolioEntry | null;
  onClose: () => void;
  onOpenOwnerEdit: (entryId: string) => void;
}

export function DetailModal({ entry, onClose, onOpenOwnerEdit }: DetailModalProps) {
  const { isOwnerUnlocked, addComment, addEntryBranch, removeEntryBranch } = useFolio();
  const [mediaTab, setMediaTab] = useState<'certificate' | 'poster' | 'photos' | 'video'>('poster');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentBody, setCommentBody] = useState('');

  // Quick inline branch composer when owner is unlocked
  const [showBranchComposer, setShowBranchComposer] = useState(false);
  const [branchTitle, setBranchTitle] = useState('');
  const [branchDate, setBranchDate] = useState('');
  const [branchNotes, setBranchNotes] = useState('');
  const [branchCertUrl, setBranchCertUrl] = useState('');
  const [branchYtUrl, setBranchYtUrl] = useState('');

  useEffect(() => {
    if (entry) {
      setMediaTab(entry.certificateImage ? 'certificate' : 'poster');
      setActivePhotoIdx(0);
      setCommentAuthor('');
      setCommentBody('');
      setShowBranchComposer(false);
      setBranchTitle('');
      setBranchDate('');
      setBranchNotes('');
      setBranchCertUrl('');
      setBranchYtUrl('');
    }
  }, [entry?.id, entry?.certificateImage]);

  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  const ytId = parseYouTubeId(entry.youtubeUrl);
  const hasCertificate = Boolean(entry.certificateImage);
  const galleryImages = entry.galleryImages || [];
  const hasGallery = galleryImages.length > 0;
  const resources = entry.resources || [];
  const githubHref = entry.githubUrl?.trim()
    ? /^https?:\/\//i.test(entry.githubUrl.trim())
      ? entry.githubUrl.trim()
      : `https://${entry.githubUrl.trim()}`
    : '';
  const hasResources = Boolean(githubHref) || resources.length > 0;
  const branches = entry.branches || [];

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentAuthor.trim() || !commentBody.trim()) return;
    addComment(entry.id, commentAuthor, commentBody);
    setCommentAuthor('');
    setCommentBody('');
  };

  const handleAddBranchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchTitle.trim() && !branchNotes.trim() && !branchCertUrl.trim()) return;
    addEntryBranch(entry.id, {
      branchTitle: branchTitle.trim() || 'Milestone Update',
      dateLabel: branchDate.trim() || 'Update',
      notes: branchNotes.trim(),
      certificateImage: branchCertUrl.trim(),
      youtubeUrl: branchYtUrl.trim(),
    });
    setBranchTitle('');
    setBranchDate('');
    setBranchNotes('');
    setBranchCertUrl('');
    setBranchYtUrl('');
    setShowBranchComposer(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/45 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-5xl rounded-lg border border-outline-variant bg-surface-card text-on-surface shadow-2xl overflow-hidden">
        <div className="p-6 lg:p-8 flex flex-col gap-6 max-h-[88vh] overflow-y-auto folio-scroll-y">
          {/* Modal Header */}
          <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                {entry.categoryLabel}
              </span>
              <h2 id="detail-modal-title" className="font-headline text-headline-lg text-on-surface text-balance">
                {entry.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container hover:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          {/* Period / State / My Rate Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-md bg-surface-container-low border border-outline-variant">
            <div>
              <span className="font-label text-label-sm text-on-surface-variant block">Period</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">{entry.period}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-on-surface-variant block">State</span>
              <span
                className={`inline-flex mt-0.5 px-3 py-0.5 rounded-full font-label text-label-sm ${getStateBadgeClass(entry.state)}`}
              >
                {entry.state}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-on-surface-variant block">My Rate &amp; Note</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <StarRating rating={entry.rating} />
                <span className="font-label text-label-lg text-on-surface tabular-nums">
                  {entry.rating.toFixed(1)} / 5
                </span>
              </div>
              {entry.rateNote && (
                <p className="font-body text-body-md text-on-surface-variant mt-1">{entry.rateNote}</p>
              )}
            </div>
          </div>

          {/* Two-Column Event Overview: LEFT = Text (Describe / Problem / Solution), RIGHT = Certificate / Poster / Unlisted Video */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Text Column: Describe, optional Skills Needed / Learnt, and optional Problem / Solution */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="p-4 rounded-md bg-surface border border-outline-variant">
                <h3 className="font-title text-title-md text-on-surface mb-1">Describe</h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">{entry.describe}</p>
              </div>
              {((entry.skillsNeeded && entry.skillsNeeded.length > 0) ||
                (entry.skillsLearned && entry.skillsLearned.length > 0)) && (
                <div
                  className={`grid grid-cols-1 gap-3 ${
                    entry.skillsNeeded?.length && entry.skillsLearned?.length ? 'sm:grid-cols-2' : ''
                  }`}
                >
                  {entry.skillsNeeded && entry.skillsNeeded.length > 0 && (
                    <div className="p-3.5 rounded-md bg-surface border border-outline-variant flex flex-col gap-2">
                      <h3 className="font-title text-title-md text-on-surface flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                          construction
                        </span>
                        <span>Skills Needed</span>
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {entry.skillsNeeded.map((skill) => (
                          <span
                            key={`needed-${skill}`}
                            className="px-2.5 py-0.5 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-sm"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {entry.skillsLearned && entry.skillsLearned.length > 0 && (
                    <div className="p-3.5 rounded-md bg-secondary-container/55 border border-outline-variant flex flex-col gap-2">
                      <h3 className="font-title text-title-md text-on-surface flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                          school
                        </span>
                        <span>Skills Learnt</span>
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {entry.skillsLearned.map((skill) => (
                          <span
                            key={`learned-${skill}`}
                            className="px-2.5 py-0.5 rounded bg-tertiary text-on-tertiary font-label text-label-sm"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {hasResources && (
                <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                  <h3 className="font-title text-title-md text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      link
                    </span>
                    <span>GitHub &amp; Resources</span>
                  </h3>
                  <div className="flex flex-col gap-2">
                    {githubHref && (
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded border border-outline-variant bg-primary text-on-primary hover:bg-secondary transition-colors"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-[19px] shrink-0" aria-hidden="true">
                            code
                          </span>
                          <div className="min-w-0">
                            <span className="font-label text-label-lg block">GitHub Repository</span>
                            <span className="font-body text-[11px] text-primary-container block truncate">
                              {githubHref}
                            </span>
                          </div>
                        </div>
                        <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                          open_in_new
                        </span>
                      </a>
                    )}
                    {resources.map((res) => (
                      <a
                        key={res.id}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-secondary hover:bg-tertiary-container transition-colors"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span
                            className="material-symbols-outlined text-[18px] text-secondary shrink-0"
                            aria-hidden="true"
                          >
                            {getResourceIcon(res.kind)}
                          </span>
                          <div className="min-w-0">
                            <span className="font-label text-label-sm text-on-surface block truncate">
                              {res.label}
                            </span>
                            <span className="font-body text-[11px] text-on-surface-variant block truncate">
                              {res.url}
                            </span>
                          </div>
                        </div>
                        <span
                          className="material-symbols-outlined text-[16px] text-secondary shrink-0"
                          aria-hidden="true"
                        >
                          open_in_new
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {Boolean(entry.problem?.trim()) && (
                <div className="p-4 rounded-md bg-surface border border-outline-variant">
                  <h3 className="font-title text-title-md text-error mb-1 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      report_problem
                    </span>
                    <span>Problem</span>
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant text-pretty">{entry.problem}</p>
                </div>
              )}
              {Boolean(entry.solution?.trim()) && (
                <div className="p-4 rounded-md bg-tertiary-container border border-outline-variant">
                  <h3 className="font-title text-title-md text-on-tertiary-container mb-1 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Solution</span>
                  </h3>
                  <p className="font-body text-body-md text-on-tertiary-container text-pretty">{entry.solution}</p>
                </div>
              )}
            </div>

            {/* Right Media Column: Certificate (default if present), Poster, More Photos, Unlisted Video */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {hasCertificate ? 'Certificate, Media & Video' : 'Poster, Photos & Video'}
                </span>
                <div className="inline-flex flex-wrap rounded border border-outline-variant bg-surface p-0.5">
                  {hasCertificate && (
                    <button
                      type="button"
                      onClick={() => setMediaTab('certificate')}
                      className={`px-2.5 py-1 rounded-sm font-label text-label-sm whitespace-nowrap transition-colors ${
                        mediaTab === 'certificate'
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface hover:bg-tertiary-container'
                      }`}
                    >
                      Certificate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMediaTab('poster')}
                    className={`px-2.5 py-1 rounded-sm font-label text-label-sm whitespace-nowrap transition-colors ${
                      mediaTab === 'poster'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface hover:bg-tertiary-container'
                    }`}
                  >
                    Poster
                  </button>
                  {hasGallery && (
                    <button
                      type="button"
                      onClick={() => setMediaTab('photos')}
                      className={`px-2.5 py-1 rounded-sm font-label text-label-sm whitespace-nowrap transition-colors ${
                        mediaTab === 'photos'
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface hover:bg-tertiary-container'
                      }`}
                    >
                      Photos ({galleryImages.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMediaTab('video')}
                    className={`px-2.5 py-1 rounded-sm font-label text-label-sm whitespace-nowrap transition-colors ${
                      mediaTab === 'video'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface hover:bg-tertiary-container'
                    }`}
                  >
                    Unlisted Video
                  </button>
                </div>
              </div>

              {mediaTab === 'certificate' && hasCertificate ? (
                <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                  <div className="p-2 bg-surface-container flex items-center justify-center">
                    <ResilientImage
                      src={entry.certificateImage || ''}
                      alt={`${entry.title} certificate`}
                      fallbackLabel={`${entry.title} Certificate`}
                      className="w-full max-h-80 object-contain rounded"
                    />
                  </div>
                  <div className="p-3 bg-surface-container-low flex items-center justify-between gap-2 border-t border-outline-variant">
                    <span className="font-label text-label-sm text-on-surface-variant flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                        workspace_premium
                      </span>
                      <span>Event Certificate</span>
                    </span>
                    {isOwnerUnlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenOwnerEdit(entry.id);
                        }}
                        className="font-label text-label-sm text-secondary hover:underline"
                      >
                        Edit media
                      </button>
                    )}
                  </div>
                </div>
              ) : mediaTab === 'photos' && hasGallery ? (
                <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                  <div className="relative p-2 bg-surface-container flex items-center justify-center">
                    <ResilientImage
                      src={galleryImages[Math.min(activePhotoIdx, galleryImages.length - 1)]}
                      alt={`${entry.title} photo ${Math.min(activePhotoIdx, galleryImages.length - 1) + 1}`}
                      fallbackLabel={`${entry.title} Photo`}
                      className="w-full max-h-80 object-contain rounded"
                    />
                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActivePhotoIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
                          }
                          aria-label="Previous photo"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface-card/90 border border-outline-variant text-on-surface hover:bg-tertiary-container flex items-center justify-center shadow"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            chevron_left
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActivePhotoIdx((prev) => (prev + 1) % galleryImages.length)}
                          aria-label="Next photo"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface-card/90 border border-outline-variant text-on-surface hover:bg-tertiary-container flex items-center justify-center shadow"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            chevron_right
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                  <div className="p-3 bg-surface-container-low flex items-center justify-between gap-2 border-t border-outline-variant">
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      Photo {Math.min(activePhotoIdx, galleryImages.length - 1) + 1} of {galleryImages.length}
                    </span>
                    {isOwnerUnlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenOwnerEdit(entry.id);
                        }}
                        className="font-label text-label-sm text-secondary hover:underline"
                      >
                        Add / Edit photos
                      </button>
                    )}
                  </div>
                </div>
              ) : mediaTab === 'poster' || (!hasCertificate && mediaTab === 'certificate') ? (
                <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                  <ResilientImage
                    src={entry.poster}
                    alt={`${entry.title} poster`}
                    fallbackLabel={entry.title}
                    className="w-full h-64 object-cover"
                  />
                  <div className="p-3 bg-surface-container-low flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Dashboard Cover Poster
                    </span>
                    {isOwnerUnlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenOwnerEdit(entry.id);
                        }}
                        className="font-label text-label-sm text-secondary hover:underline"
                      >
                        Edit / Add Media
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                  <div className="w-full aspect-video bg-primary text-on-primary flex flex-col items-center justify-center text-center">
                    {ytId ? (
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                        title={`${entry.title} unlisted video`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div className="p-4 flex flex-col items-center justify-center">
                        <span className="material-symbols-outlined text-[32px] mb-2" aria-hidden="true">
                          videocam_off
                        </span>
                        <p className="font-body text-body-md">No unlisted YouTube video attached yet.</p>
                      </div>
                    )}
                  </div>
                  <div className="p-3 bg-surface-container-low flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-on-surface-variant">Unlisted YouTube Embed</span>
                    {ytId && (
                      <a
                        href={entry.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-label text-label-sm text-secondary hover:underline"
                      >
                        Open on YouTube
                      </a>
                    )}
                  </div>
                </div>
              )}

              {hasGallery && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-[11px] text-on-surface-variant">
                    More Pictures ({galleryImages.length})
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {galleryImages.map((imgSrc, idx) => {
                      const isSelected = mediaTab === 'photos' && activePhotoIdx === idx;
                      return (
                        <button
                          key={`thumb-${idx}`}
                          type="button"
                          onClick={() => {
                            setActivePhotoIdx(idx);
                            setMediaTab('photos');
                          }}
                          className={`rounded overflow-hidden border transition-all ${
                            isSelected
                              ? 'border-secondary ring-2 ring-secondary'
                              : 'border-outline-variant hover:border-secondary'
                          }`}
                        >
                          <ResilientImage
                            src={imgSrc}
                            alt={`${entry.title} extra picture ${idx + 1}`}
                            fallbackLabel={`Photo ${idx + 1}`}
                            className="w-full h-14 object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Scroll-Down Timeline: Event Branches & Milestone Updates (Text on Left, New Certificate on Right) */}
          {(branches.length > 0 || isOwnerUnlocked) && (
            <section
              aria-label="Updates and Branches"
              className="pt-5 border-t border-outline-variant flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-label text-label-sm text-secondary uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      alt_route
                    </span>
                    <span>Timeline Branches</span>
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface">
                    Updates &amp; Follow-Up Certificates
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
                    {branches.length} Update{branches.length === 1 ? '' : 's'}
                  </span>
                  {isOwnerUnlocked && (
                    <button
                      type="button"
                      onClick={() => setShowBranchComposer((prev) => !prev)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {showBranchComposer ? 'close' : 'add'}
                      </span>
                      <span>{showBranchComposer ? 'Cancel' : 'Add Branch Update'}</span>
                    </button>
                  )}
                </div>
              </div>

              {isOwnerUnlocked && showBranchComposer && (
                <form
                  onSubmit={handleAddBranchSubmit}
                  className="p-4 rounded-md border-2 border-secondary bg-surface grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
                >
                  <div className="lg:col-span-7 flex flex-col gap-2.5">
                    <span className="font-label text-label-sm text-secondary">Update Text (Left Side)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={branchTitle}
                        onChange={(e) => setBranchTitle(e.target.value)}
                        placeholder="Branch title (e.g. National Finals)"
                        className="rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-1.5"
                      />
                      <input
                        type="text"
                        value={branchDate}
                        onChange={(e) => setBranchDate(e.target.value)}
                        placeholder="Date / Stage (e.g. Jan 2027)"
                        className="rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-1.5"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={branchNotes}
                      onChange={(e) => setBranchNotes(e.target.value)}
                      placeholder="Describe what happened in this update..."
                      className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-1.5"
                    />
                    <input
                      type="url"
                      value={branchYtUrl}
                      onChange={(e) => setBranchYtUrl(e.target.value)}
                      placeholder="Optional unlisted YouTube video URL"
                      className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-1.5"
                    />
                  </div>

                  <div className="lg:col-span-5 flex flex-col gap-2.5">
                    <span className="font-label text-label-sm text-secondary">
                      New Certificate Image (Right Side)
                    </span>
                    <input
                      type="text"
                      value={branchCertUrl}
                      onChange={(e) => setBranchCertUrl(e.target.value)}
                      placeholder="Paste certificate image URL or upload below"
                      className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-1.5"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await resizeImageFileToDataUrl(file, 1400, 0.85);
                          setBranchCertUrl(dataUrl);
                        } catch {
                          // Ignore unreadable file
                        }
                      }}
                      className="block w-full text-xs text-on-surface-variant file:mr-2.5 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-primary file:text-on-primary file:font-label file:text-label-sm"
                    />
                    {branchCertUrl && (
                      <div className="rounded border border-outline-variant bg-surface-container p-1.5">
                        <ResilientImage
                          src={branchCertUrl}
                          alt="Branch certificate preview"
                          fallbackLabel="New Certificate"
                          className="w-full h-28 object-contain"
                        />
                      </div>
                    )}
                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm whitespace-nowrap"
                      >
                        Save Branch Update
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {branches.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  No follow-up branches added yet. Click &ldquo;Add Branch Update&rdquo; above to attach a timeline
                  update and a new certificate image.
                </p>
              ) : (
                <div className="border-l-2 border-secondary/45 pl-5 ml-2 flex flex-col gap-5">
                  {branches.map((branch, idx) => {
                    const branchYt = parseYouTubeId(branch.youtubeUrl);
                    return (
                      <article key={branch.id} className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[29px] top-5 w-4 h-4 rounded-full bg-secondary border-2 border-surface-card shadow"
                        />
                        <div className="rounded-md border border-outline-variant bg-surface p-4 lg:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                          {/* LEFT: Update Text */}
                          <div className="lg:col-span-7 flex flex-col gap-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums">
                                  Branch {idx + 1} · {branch.dateLabel}
                                </span>
                                <h4 className="font-title text-title-md text-on-surface">{branch.branchTitle}</h4>
                              </div>
                              {isOwnerUnlocked && (
                                <button
                                  type="button"
                                  onClick={() => removeEntryBranch(entry.id, branch.id)}
                                  className="font-label text-label-sm text-error hover:underline"
                                >
                                  Remove
                                </button>
                              )}
                            </div>

                            {branch.notes && (
                              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                                {branch.notes}
                              </p>
                            )}

                            {branchYt && (
                              <div className="pt-1">
                                <a
                                  href={branch.youtubeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm transition-colors"
                                >
                                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                    smart_display
                                  </span>
                                  <span>Watch Update Video ↗</span>
                                </a>
                              </div>
                            )}
                          </div>

                          {/* RIGHT: New Certificate Image */}
                          <div className="lg:col-span-5">
                            {branch.certificateImage ? (
                              <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                                <div className="p-2 flex items-center justify-center">
                                  <ResilientImage
                                    src={branch.certificateImage}
                                    alt={`${branch.branchTitle} certificate`}
                                    fallbackLabel={branch.branchTitle}
                                    className="w-full max-h-60 object-contain rounded"
                                  />
                                </div>
                                <div className="px-3 py-2 bg-surface-container-low border-t border-outline-variant flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                                  <span
                                    className="material-symbols-outlined text-[15px] text-secondary"
                                    aria-hidden="true"
                                  >
                                    workspace_premium
                                  </span>
                                  <span>New Certificate · {branch.dateLabel}</span>
                                </div>
                              </div>
                            ) : branchYt ? (
                              <div className="w-full aspect-video rounded-md overflow-hidden border border-outline-variant bg-primary">
                                <iframe
                                  className="w-full h-full"
                                  src={`https://www.youtube-nocookie.com/embed/${branchYt}`}
                                  title={`${branch.branchTitle} update video`}
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              </div>
                            ) : (
                              <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low p-4 text-center font-label text-label-sm text-on-surface-variant">
                                Milestone update logged (no new certificate image attached)
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Bottom: Give me your opinion (Cusdis Comments) */}
          <section aria-label="Cusdis Comments" className="pt-4 border-t border-outline-variant flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-headline text-headline-md text-on-surface">Give me your opinion:</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">
                Cusdis Comments
              </span>
            </div>

            <div className="p-4 rounded-md border border-outline-variant bg-surface flex flex-col gap-4">
              <div className="flex flex-col gap-3">
                {!entry.comments || entry.comments.length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-variant">
                    No opinions yet. Be the first to leave a note via Cusdis.
                  </p>
                ) : (
                  entry.comments.map((c, idx) => (
                    <div
                      key={c.id || `${c.author}-${idx}`}
                      className="p-3 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-title-md text-on-surface">{c.author}</span>
                        <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{c.date}</span>
                      </div>
                      <p className="font-body text-body-md text-on-surface-variant">{c.text}</p>
                      {c.ownerReply && (
                        <div className="p-2.5 rounded bg-surface-card border border-outline-variant">
                          <span className="font-label text-label-sm text-secondary block">Owner reply:</span>
                          <p className="font-body text-body-md text-on-surface">{c.ownerReply}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleSubmitComment}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-3 border-t border-outline-variant"
              >
                <input
                  type="text"
                  required
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="Your name"
                  className="sm:col-span-3 rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                />
                <input
                  type="text"
                  required
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Share your opinion on this build or diary entry..."
                  className="sm:col-span-7 rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 px-4 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                >
                  Post opinion
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
