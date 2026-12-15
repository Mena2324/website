import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFolio } from '../context/FolioContext';
import { ENTRY_STATE_OPTIONS, getStateBadgeClass, parseYouTubeId } from '../data/initialEntries';
import type { EntryState, FolioEntry, FolioMediaBranch } from '../types/folio';
import {
  type BranchDraft,
  BranchFieldsEditor,
  branchToDraft,
  createEmptyBranchDraft,
  draftToBranchPayload,
  hasBranchDraftContent,
} from './BranchFieldsEditor';
import { ResilientImage } from './ResilientImage';
import { getResourceIcon } from './ResourceLinksEditor';
import { StarRating } from './StarRating';

function BranchTimelineCard({
  branch,
  idx,
  isOwnerUnlocked,
  skillSuggestions,
  onUpdate,
  onRemove,
}: {
  branch: FolioMediaBranch;
  idx: number;
  isOwnerUnlocked: boolean;
  skillSuggestions: string[];
  onUpdate: (updates: Partial<Omit<FolioMediaBranch, 'id'>>) => void;
  onRemove: () => void;
}) {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [editDraft, setEditDraft] = useState<BranchDraft>(() => branchToDraft(branch));
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const cardRef = useRef<HTMLDivElement | null>(null);

  const branchYt = parseYouTubeId(branch.youtubeUrl);
  const branchImages = branch.galleryImages || [];
  const branchLinks = branch.resources || [];
  const branchStage: EntryState = branch.state || 'Completed';
  const branchSkillsNeeded = branch.skillsNeeded || [];
  const branchSkillsLearned = branch.skillsLearned || [];
  const hasBranchRating = typeof branch.rating === 'number';
  const primaryVisual = branch.certificateImage || branchImages[Math.min(activeImgIdx, Math.max(branchImages.length - 1, 0))] || '';

  useEffect(() => {
    if (!isEditing) {
      setEditDraft(branchToDraft(branch));
    }
  }, [branch, isEditing]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isEditing || !cardRef.current) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 16,
      ry: nx * 20,
      gx: ((e.clientX - rect.left) / rect.width) * 100,
      gy: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <article className="relative branch-card-perspective">
      <span
        aria-hidden="true"
        className="absolute -left-[29px] top-5 w-4 h-4 rounded-full bg-secondary border-2 border-surface-card shadow"
      />
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          animationDelay: `${(idx % 5) * 0.65}s`,
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-8px) translateZ(18px) scale3d(1.015, 1.015, 1.015)`
            : undefined,
          transition: tilt.active
            ? 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 200ms ease'
            : 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 360ms ease',
        }}
        className={`relative rounded-lg border border-outline-variant bg-surface p-4 lg:p-5 ${
          isEditing
            ? 'shadow-md border-secondary'
            : `branch-card-float ${
                tilt.active
                  ? 'shadow-2xl border-secondary/80'
                  : 'shadow-[0_18px_36px_-14px_rgba(0,16,91,0.32)] hover:border-secondary/80'
              }`
        }`}
      >
        {!isEditing && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-lg transition-opacity duration-200"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.24), transparent 55%)`,
            }}
          />
        )}

        {isEditing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdate(draftToBranchPayload(editDraft, branch.branchTitle));
              setIsEditing(false);
            }}
            className="relative flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
              <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                Editing Branch {idx + 1}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditDraft(branchToDraft(branch));
                  setIsEditing(false);
                }}
                className="font-label text-label-sm text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
            </div>
            <BranchFieldsEditor
              idPrefix={`detail-edit-branch-${branch.id}`}
              draft={editDraft}
              onChange={setEditDraft}
              skillSuggestions={skillSuggestions}
              compact
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setEditDraft(branchToDraft(branch));
                  setIsEditing(false);
                }}
                className="px-3.5 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm transition-colors"
              >
                Save Branch
              </button>
            </div>
          </form>
        ) : (
          <div
            className="relative transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d]"
            style={{ transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
          >
            {/* FRONT FACE */}
            <div
              className={`relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-start [backface-visibility:hidden] [transform-style:preserve-3d] ${
                isFlipped ? 'pointer-events-none' : ''
              }`}
            >
              {/* LEFT: Stage, Title, Rating, Notes, Skills, Problem/Solution & Links */}
              <div
                className="lg:col-span-7 flex flex-col gap-3 transition-transform duration-200"
                style={{ transform: tilt.active ? 'translateZ(14px)' : 'translateZ(0px)' }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums">
                        Branch {idx + 1} · {branch.dateLabel}
                      </span>
                      {isOwnerUnlocked ? (
                        <select
                          aria-label={`Change stage for branch ${branch.branchTitle}`}
                          value={branchStage}
                          onChange={(e) => onUpdate({ state: e.target.value as EntryState })}
                          className={`rounded-full px-2.5 py-0.5 font-label text-label-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-secondary ${getStateBadgeClass(branchStage)}`}
                        >
                          {ENTRY_STATE_OPTIONS.map((stage) => (
                            <option key={stage} value={stage} className="bg-surface-card text-on-surface">
                              {stage}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${getStateBadgeClass(branchStage)}`}
                        >
                          {branchStage}
                        </span>
                      )}
                    </div>
                    <h4 className="font-title text-title-md text-on-surface">{branch.branchTitle}</h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsFlipped(true)}
                      aria-label={`Rotate ${branch.branchTitle} in 3D`}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-secondary/40 bg-secondary-container text-on-secondary-container hover:bg-secondary hover:text-on-secondary font-label text-label-sm transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        3d_rotation
                      </span>
                      <span>Rotate 3D</span>
                    </button>

                    {isOwnerUnlocked && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
                            setIsFlipped(false);
                            setIsEditing(true);
                          }}
                          className="px-2 py-0.5 rounded bg-tertiary-container text-on-tertiary-container hover:bg-secondary hover:text-on-secondary font-label text-label-sm transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={onRemove}
                          className="font-label text-label-sm text-error hover:underline"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {(hasBranchRating || Boolean(branch.rateNote)) && (
                  <div className="p-2.5 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                    {hasBranchRating && (
                      <div className="flex items-center gap-1.5">
                        <StarRating rating={branch.rating || 4.5} />
                        <span className="font-label text-label-sm text-on-surface tabular-nums">
                          {(branch.rating || 4.5).toFixed(1)} / 5
                        </span>
                      </div>
                    )}
                    {branch.rateNote && (
                      <p className="font-body text-xs text-on-surface-variant">{branch.rateNote}</p>
                    )}
                  </div>
                )}

                {branch.notes && (
                  <p className="font-body text-body-md text-on-surface-variant text-pretty">{branch.notes}</p>
                )}

                {(branchSkillsNeeded.length > 0 || branchSkillsLearned.length > 0) && (
                  <div className="p-2.5 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1.5">
                    {branchSkillsNeeded.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-label text-[10px] uppercase tracking-wider text-secondary mr-0.5">
                          Needed:
                        </span>
                        {branchSkillsNeeded.map((skill) => (
                          <span
                            key={`b-need-${branch.id}-${skill}`}
                            className="px-2 py-0.5 rounded bg-surface-card text-on-surface border border-outline-variant font-label text-[11px]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                    {branchSkillsLearned.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-label text-[10px] uppercase tracking-wider text-secondary mr-0.5">
                          Learnt:
                        </span>
                        {branchSkillsLearned.map((skill) => (
                          <span
                            key={`b-learn-${branch.id}-${skill}`}
                            className="px-2 py-0.5 rounded bg-tertiary text-on-tertiary font-label text-[11px]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {(Boolean(branch.problem?.trim()) || Boolean(branch.solution?.trim())) && (
                  <div className="grid grid-cols-1 gap-2">
                    {Boolean(branch.problem?.trim()) && (
                      <div className="p-2.5 rounded border border-outline-variant bg-surface-container-low">
                        <span className="font-label text-[11px] text-error block mb-0.5">Problem</span>
                        <p className="font-body text-xs text-on-surface-variant">{branch.problem}</p>
                      </div>
                    )}
                    {Boolean(branch.solution?.trim()) && (
                      <div className="p-2.5 rounded border border-outline-variant bg-tertiary-container">
                        <span className="font-label text-[11px] text-on-tertiary-container block mb-0.5">
                          Solution
                        </span>
                        <p className="font-body text-xs text-on-tertiary-container">{branch.solution}</p>
                      </div>
                    )}
                  </div>
                )}

                {branchYt && (
                  <div className="pt-0.5">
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

                {branchLinks.length > 0 && (
                  <div className="pt-1 flex flex-col gap-1.5">
                    <span className="font-label text-[11px] uppercase tracking-wider text-secondary">
                      Branch Links &amp; Resources
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {branchLinks.map((res) => (
                        <a
                          key={res.id}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2.5 px-3 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-secondary hover:bg-tertiary-container transition-colors"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span
                              className="material-symbols-outlined text-[17px] text-secondary shrink-0"
                              aria-hidden="true"
                            >
                              {getResourceIcon(res.kind)}
                            </span>
                            <div className="min-w-0">
                              <span className="font-label text-label-sm text-on-surface block truncate">{res.label}</span>
                              <span className="font-body text-[11px] text-on-surface-variant block truncate">
                                {res.url}
                              </span>
                            </div>
                          </div>
                          <span
                            className="material-symbols-outlined text-[15px] text-secondary shrink-0"
                            aria-hidden="true"
                          >
                            open_in_new
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT: Branch Certificate, Own Pictures & Video (lifted in 3D Z-space on hover) */}
              <div
                className="lg:col-span-5 flex flex-col gap-3 transition-transform duration-200"
                style={{ transform: tilt.active ? 'translateZ(26px)' : 'translateZ(0px)' }}
              >
                {branch.certificateImage && (
                  <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden shadow-sm">
                    <div className="p-2 flex items-center justify-center">
                      <ResilientImage
                        src={branch.certificateImage}
                        alt={`${branch.branchTitle} certificate`}
                        fallbackLabel={branch.branchTitle}
                        className="w-full max-h-60 object-contain rounded"
                      />
                    </div>
                    <div className="px-3 py-2 bg-surface-container-low border-t border-outline-variant flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                      <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                        workspace_premium
                      </span>
                      <span>New Certificate · {branch.dateLabel}</span>
                    </div>
                  </div>
                )}

                {branchImages.length > 0 && (
                  <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden shadow-sm">
                    <div className="relative p-2 flex items-center justify-center">
                      <ResilientImage
                        src={branchImages[Math.min(activeImgIdx, branchImages.length - 1)]}
                        alt={`${branch.branchTitle} photo ${Math.min(activeImgIdx, branchImages.length - 1) + 1}`}
                        fallbackLabel={branch.branchTitle}
                        className="w-full max-h-60 object-contain rounded"
                      />
                      {branchImages.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveImgIdx((prev) => (prev - 1 + branchImages.length) % branchImages.length)
                            }
                            aria-label="Previous branch photo"
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-surface-card/90 border border-outline-variant text-on-surface hover:bg-tertiary-container flex items-center justify-center shadow"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              chevron_left
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveImgIdx((prev) => (prev + 1) % branchImages.length)}
                            aria-label="Next branch photo"
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-surface-card/90 border border-outline-variant text-on-surface hover:bg-tertiary-container flex items-center justify-center shadow"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              chevron_right
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                    <div className="px-3 py-1.5 bg-surface-container-low border-t border-outline-variant flex items-center justify-between gap-2 font-label text-label-sm text-on-surface-variant tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                          photo_library
                        </span>
                        <span>
                          Photo {Math.min(activeImgIdx, branchImages.length - 1) + 1} of {branchImages.length}
                        </span>
                      </span>
                    </div>
                    {branchImages.length > 1 && (
                      <div className="p-2 bg-surface grid grid-cols-4 gap-1.5 border-t border-outline-variant">
                        {branchImages.map((imgSrc, imgIdx) => (
                          <button
                            key={`b-thumb-${imgIdx}`}
                            type="button"
                            onClick={() => setActiveImgIdx(imgIdx)}
                            className={`rounded overflow-hidden border transition-all ${
                              activeImgIdx === imgIdx
                                ? 'border-secondary ring-2 ring-secondary'
                                : 'border-outline-variant hover:border-secondary'
                            }`}
                          >
                            <ResilientImage
                              src={imgSrc}
                              alt={`${branch.branchTitle} thumbnail ${imgIdx + 1}`}
                              fallbackLabel={`Photo ${imgIdx + 1}`}
                              className="w-full h-11 object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {branchYt && !branch.certificateImage && branchImages.length === 0 && (
                  <div className="w-full aspect-video rounded-md overflow-hidden border border-outline-variant bg-primary shadow-sm">
                    <iframe
                      className="w-full h-full"
                      src={`https://www.youtube-nocookie.com/embed/${branchYt}`}
                      title={`${branch.branchTitle} update video`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                {!branch.certificateImage && branchImages.length === 0 && !branchYt && (
                  <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low p-4 text-center font-label text-label-sm text-on-surface-variant">
                    Milestone update logged (no pictures attached)
                  </div>
                )}
              </div>
            </div>

            {/* BACK FACE (180-degree 3D showcase) */}
            <div
              aria-hidden={!isFlipped}
              className={`absolute inset-0 rounded-md overflow-y-auto folio-scroll-y [backface-visibility:hidden] [transform:rotateY(180deg)] bg-surface-card p-3 lg:p-4 flex flex-col justify-between gap-3 border border-outline-variant ${
                isFlipped ? '' : 'pointer-events-none'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums">
                    Branch {idx + 1} · {branch.dateLabel}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${getStateBadgeClass(branchStage)}`}>
                    {branchStage}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFlipped(false)}
                  aria-label={`Rotate ${branch.branchTitle} back to details`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    3d_rotation
                  </span>
                  <span>Rotate Back</span>
                </button>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center gap-2.5 min-h-0">
                <h4 className="font-headline text-title-md text-on-surface text-center">
                  {branch.branchTitle}
                </h4>

                {primaryVisual ? (
                  <div className="w-full max-w-md rounded-md border border-outline-variant bg-surface-container p-2 flex flex-col items-center gap-2 shadow-sm">
                    <ResilientImage
                      src={primaryVisual}
                      alt={`${branch.branchTitle} 3D showcase`}
                      fallbackLabel={branch.branchTitle}
                      className="w-full max-h-52 object-contain rounded"
                    />
                    {branchImages.length > 1 && !branch.certificateImage && (
                      <div className="flex items-center gap-1.5">
                        {branchImages.map((_, imgIdx) => (
                          <button
                            key={`back-dot-${imgIdx}`}
                            type="button"
                            onClick={() => setActiveImgIdx(imgIdx)}
                            aria-label={`Show photo ${imgIdx + 1}`}
                            className={`w-2.5 h-2.5 rounded-full transition-colors ${
                              activeImgIdx === imgIdx ? 'bg-secondary' : 'bg-outline-variant hover:bg-secondary/60'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : branchYt ? (
                  <div className="w-full max-w-md aspect-video rounded-md overflow-hidden border border-outline-variant bg-primary shadow-sm">
                    <iframe
                      className="w-full h-full"
                      src={`https://www.youtube-nocookie.com/embed/${branchYt}`}
                      title={`${branch.branchTitle} 3D showcase video`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="w-full max-w-md rounded-md border border-outline-variant bg-surface-container-low p-4 text-center">
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      {branch.notes || 'Milestone update saved in this branch.'}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 border-t border-outline-variant font-label text-label-sm text-on-surface-variant">
                {hasBranchRating && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface tabular-nums">
                    <StarRating rating={branch.rating || 4.5} />
                    <span>{(branch.rating || 4.5).toFixed(1)} / 5</span>
                  </span>
                )}
                {branchLinks.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant">
                    {branchLinks.length} {branchLinks.length === 1 ? 'Link' : 'Links'}
                  </span>
                )}
                {(branchSkillsNeeded.length > 0 || branchSkillsLearned.length > 0) && (
                  <span className="px-2.5 py-0.5 rounded bg-tertiary text-on-tertiary">
                    {branchSkillsNeeded.length + branchSkillsLearned.length} Skills
                  </span>
                )}
                {branchImages.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant">
                    {branchImages.length} {branchImages.length === 1 ? 'Picture' : 'Pictures'}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

interface DetailModalProps {
  entry: FolioEntry | null;
  onClose: () => void;
  onOpenOwnerEdit: (entryId: string) => void;
}

export function DetailModal({ entry, onClose, onOpenOwnerEdit }: DetailModalProps) {
  const { entries, skills, isOwnerUnlocked, addComment, addEntryBranch, updateEntryBranch, removeEntryBranch } =
    useFolio();
  const [mediaTab, setMediaTab] = useState<'certificate' | 'poster' | 'photos' | 'video'>('poster');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentBody, setCommentBody] = useState('');

  // Quick inline branch composer when owner is unlocked
  const [showBranchComposer, setShowBranchComposer] = useState(false);
  const [branchDraft, setBranchDraft] = useState<BranchDraft>(createEmptyBranchDraft);

  const skillSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const combined: string[] = [];
    const pushUnique = (raw: string) => {
      const clean = raw.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(clean);
      }
    };
    skills.forEach(pushUnique);
    entries.forEach((e) => {
      (e.skillsNeeded || []).forEach(pushUnique);
      (e.skillsLearned || []).forEach(pushUnique);
    });
    return combined;
  }, [skills, entries]);

  useEffect(() => {
    if (entry) {
      setMediaTab(entry.certificateImage ? 'certificate' : 'poster');
      setActivePhotoIdx(0);
      setCommentAuthor('');
      setCommentBody('');
      setShowBranchComposer(false);
      setBranchDraft(createEmptyBranchDraft());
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
    if (!hasBranchDraftContent(branchDraft)) {
      return;
    }
    addEntryBranch(entry.id, draftToBranchPayload(branchDraft, 'Milestone Update'));
    setBranchDraft(createEmptyBranchDraft());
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
                  className="p-4 rounded-md border-2 border-secondary bg-surface flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                    <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                      New Branch Update (Stage, Pictures, Links &amp; Details)
                    </span>
                  </div>
                  <BranchFieldsEditor
                    idPrefix="detail-branch"
                    draft={branchDraft}
                    onChange={setBranchDraft}
                    skillSuggestions={skillSuggestions}
                    compact
                  />
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm whitespace-nowrap transition-colors"
                    >
                      Save Branch Update
                    </button>
                  </div>
                </form>
              )}

              {branches.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  No follow-up branches added yet. Click &ldquo;Add Branch Update&rdquo; above to attach a timeline
                  update, stage, pictures, links, or a certificate image.
                </p>
              ) : (
                <div className="border-l-2 border-secondary/45 pl-5 ml-2 flex flex-col gap-6">
                  {branches.map((branch, idx) => (
                    <BranchTimelineCard
                      key={branch.id}
                      branch={branch}
                      idx={idx}
                      isOwnerUnlocked={isOwnerUnlocked}
                      skillSuggestions={skillSuggestions}
                      onUpdate={(updates) => updateEntryBranch(entry.id, branch.id, updates)}
                      onRemove={() => removeEntryBranch(entry.id, branch.id)}
                    />
                  ))}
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
