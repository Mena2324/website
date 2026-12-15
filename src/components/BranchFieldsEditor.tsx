import React, { useState } from 'react';
import { useFolio } from '../context/FolioContext';
import { ENTRY_STATE_OPTIONS } from '../data/initialEntries';
import type { EntryState, FolioMediaBranch, FolioResourceLink } from '../types/folio';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import { GalleryImagesEditor } from './GalleryImagesEditor';
import { ResilientImage } from './ResilientImage';
import { ResourceLinksEditor } from './ResourceLinksEditor';
import { SkillTagBoxInput } from './SkillTagBoxInput';
import { StarRatingInput } from './StarRating';

export interface BranchDraft {
  branchTitle: string;
  dateLabel: string;
  state: EntryState;
  notes: string;
  certificateImage: string;
  galleryImages: string[];
  youtubeUrl: string;
  resources: FolioResourceLink[];
  hasRating: boolean;
  rating: number;
  rateNote: string;
  skillsNeeded: string[];
  skillsLearned: string[];
  problem: string;
  solution: string;
}

export function createEmptyBranchDraft(): BranchDraft {
  return {
    branchTitle: '',
    dateLabel: '',
    state: 'In Progress',
    notes: '',
    certificateImage: '',
    galleryImages: [],
    youtubeUrl: '',
    resources: [],
    hasRating: false,
    rating: 4.5,
    rateNote: '',
    skillsNeeded: [],
    skillsLearned: [],
    problem: '',
    solution: '',
  };
}

export function branchToDraft(branch: FolioMediaBranch): BranchDraft {
  return {
    branchTitle: branch.branchTitle || '',
    dateLabel: branch.dateLabel || '',
    state: branch.state || 'Completed',
    notes: branch.notes || '',
    certificateImage: branch.certificateImage || '',
    galleryImages: branch.galleryImages || [],
    youtubeUrl: branch.youtubeUrl || '',
    resources: branch.resources || [],
    hasRating: typeof branch.rating === 'number',
    rating: typeof branch.rating === 'number' ? branch.rating : 4.5,
    rateNote: branch.rateNote || '',
    skillsNeeded: branch.skillsNeeded || [],
    skillsLearned: branch.skillsLearned || [],
    problem: branch.problem || '',
    solution: branch.solution || '',
  };
}

export function hasBranchDraftContent(draft: BranchDraft): boolean {
  return Boolean(
    draft.branchTitle.trim() ||
      draft.notes.trim() ||
      draft.certificateImage.trim() ||
      draft.youtubeUrl.trim() ||
      draft.galleryImages.length > 0 ||
      draft.resources.length > 0 ||
      draft.hasRating ||
      draft.rateNote.trim() ||
      draft.skillsNeeded.length > 0 ||
      draft.skillsLearned.length > 0 ||
      draft.problem.trim() ||
      draft.solution.trim(),
  );
}

export function draftToBranchPayload(draft: BranchDraft, fallbackTitle = 'Milestone Update'): Omit<FolioMediaBranch, 'id'> {
  return {
    branchTitle: draft.branchTitle.trim() || fallbackTitle,
    dateLabel: draft.dateLabel.trim() || 'Update',
    state: draft.state,
    notes: draft.notes.trim(),
    certificateImage: draft.certificateImage.trim(),
    galleryImages: draft.galleryImages,
    youtubeUrl: draft.youtubeUrl.trim(),
    resources: draft.resources,
    rating: draft.hasRating ? draft.rating : undefined,
    rateNote: draft.rateNote.trim(),
    skillsNeeded: draft.skillsNeeded,
    skillsLearned: draft.skillsLearned,
    problem: draft.problem.trim(),
    solution: draft.solution.trim(),
  };
}

interface BranchFieldsEditorProps {
  idPrefix: string;
  draft: BranchDraft;
  onChange: (next: BranchDraft) => void;
  compact?: boolean;
}

export function BranchFieldsEditor({
  idPrefix,
  draft,
  onChange,
  compact = false,
}: BranchFieldsEditorProps) {
  const {
    neededSkillsPool,
    learnedSkillsPool,
    addNeededSkills,
    removeNeededSkill,
    addLearnedSkills,
    removeLearnedSkill,
  } = useFolio();
  const [showProblemSolution, setShowProblemSolution] = useState(
    Boolean(draft.problem.trim() || draft.solution.trim()),
  );

  const patch = (updates: Partial<BranchDraft>) => {
    onChange({ ...draft, ...updates });
  };

  const handleCertUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 1400, 0.85);
      patch({ certificateImage: dataUrl });
    } catch {
      // Ignore unreadable file
    }
  };

  const inputCls = compact
    ? 'rounded border border-outline-variant bg-surface-card text-on-surface font-body text-xs px-2.5 py-1.5 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary'
    : 'rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* LEFT: Title, Stage, Notes, Video, Rating, Skills, Problem & Solution */}
      <div className="lg:col-span-6 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="sm:col-span-2">
            <label htmlFor={`${idPrefix}-title`} className="font-label text-label-sm text-on-surface block mb-1">
              Branch Title
            </label>
            <input
              id={`${idPrefix}-title`}
              type="text"
              value={draft.branchTitle}
              onChange={(e) => patch({ branchTitle: e.target.value })}
              placeholder="e.g. Finals Round, Hardware Rev 2"
              className={`w-full ${inputCls}`}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-date`} className="font-label text-label-sm text-on-surface block mb-1">
              Date / Phase
            </label>
            <input
              id={`${idPrefix}-date`}
              type="text"
              value={draft.dateLabel}
              onChange={(e) => patch({ dateLabel: e.target.value })}
              placeholder="e.g. Jan 2027"
              className={`w-full ${inputCls}`}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-stage`} className="font-label text-label-sm text-on-surface block mb-1">
              Branch Stage / Status
            </label>
            <select
              id={`${idPrefix}-stage`}
              value={draft.state}
              onChange={(e) => patch({ state: e.target.value as EntryState })}
              className={`w-full ${inputCls}`}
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
          <label htmlFor={`${idPrefix}-notes`} className="font-label text-label-sm text-on-surface block mb-1">
            Branch Notes / Outcome
          </label>
          <textarea
            id={`${idPrefix}-notes`}
            rows={3}
            value={draft.notes}
            onChange={(e) => patch({ notes: e.target.value })}
            placeholder="Describe what happened in this branch update..."
            className={`w-full ${inputCls}`}
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-yt`} className="font-label text-label-sm text-on-surface block mb-1">
            Branch Unlisted YouTube URL <span className="font-normal text-on-surface-variant">(Optional)</span>
          </label>
          <input
            id={`${idPrefix}-yt`}
            type="url"
            value={draft.youtubeUrl}
            onChange={(e) => patch({ youtubeUrl: e.target.value })}
            placeholder="https://youtu.be/..."
            className={`w-full ${inputCls}`}
          />
        </div>

        {/* Own Rating & Rate Note */}
        <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer font-label text-label-sm text-secondary">
              <input
                type="checkbox"
                checked={draft.hasRating}
                onChange={(e) => patch({ hasRating: e.target.checked })}
                className="w-4 h-4 accent-secondary rounded"
              />
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  star
                </span>
                <span>Branch Rating &amp; Note</span>
              </span>
            </label>
            {draft.hasRating && (
              <button
                type="button"
                onClick={() => patch({ hasRating: false, rateNote: '' })}
                className="font-label text-[11px] text-error hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <StarRatingInput
            id={`${idPrefix}-rating`}
            value={draft.rating}
            onChange={(val) => patch({ hasRating: true, rating: val })}
          />

          <input
            id={`${idPrefix}-rate-note`}
            type="text"
            value={draft.rateNote}
            onChange={(e) => patch({ rateNote: e.target.value })}
            placeholder="Optional takeaway / summary note for this branch..."
            className={`w-full ${inputCls}`}
          />
        </div>

        {/* Own Skills Needed & Skills Learnt */}
        <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                school
              </span>
              <span>Branch Skills Needed &amp; Learnt</span>
            </span>
            <span className="font-label text-[11px] text-on-surface-variant">Optional</span>
          </div>
          <SkillTagBoxInput
            id={`${idPrefix}-skills-needed`}
            label="Skills Needed"
            value={draft.skillsNeeded}
            onChange={(next) => patch({ skillsNeeded: next })}
            suggestions={neededSkillsPool}
            onSaveSuggestion={addNeededSkills}
            onDeleteSuggestion={removeNeededSkill}
            placeholder="Add skill & press Enter"
            tone="needed"
          />
          <SkillTagBoxInput
            id={`${idPrefix}-skills-learned`}
            label="Skills Learnt"
            value={draft.skillsLearned}
            onChange={(next) => patch({ skillsLearned: next })}
            suggestions={learnedSkillsPool}
            onSaveSuggestion={addLearnedSkills}
            onDeleteSuggestion={removeLearnedSkill}
            placeholder="Add skill & press Enter"
            tone="learned"
          />
        </div>

        {/* Optional Problem & Solution */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={showProblemSolution}
            onClick={() => setShowProblemSolution((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-tertiary-container text-on-surface font-label text-label-sm transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px] text-secondary" aria-hidden="true">
                {showProblemSolution ? 'expand_less' : 'add_circle'}
              </span>
              <span>
                {showProblemSolution
                  ? 'Hide Branch Problem & Solution'
                  : draft.problem.trim() || draft.solution.trim()
                    ? 'Edit Branch Problem & Solution (Added)'
                    : '+ Add Branch Problem & Solution (Optional)'}
              </span>
            </span>
            <span className="font-label text-[11px] text-on-surface-variant">
              {showProblemSolution ? 'Collapse' : 'Optional'}
            </span>
          </button>

          {showProblemSolution && (
            <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2.5">
              <div>
                <label htmlFor={`${idPrefix}-problem`} className="font-label text-label-sm text-on-surface block mb-1">
                  Problem
                </label>
                <textarea
                  id={`${idPrefix}-problem`}
                  rows={2}
                  value={draft.problem}
                  onChange={(e) => patch({ problem: e.target.value })}
                  placeholder="Challenge faced in this branch..."
                  className={`w-full ${inputCls}`}
                />
              </div>
              <div>
                <label htmlFor={`${idPrefix}-solution`} className="font-label text-label-sm text-on-surface block mb-1">
                  Solution
                </label>
                <textarea
                  id={`${idPrefix}-solution`}
                  rows={2}
                  value={draft.solution}
                  onChange={(e) => patch({ solution: e.target.value })}
                  placeholder="How you solved it in this branch..."
                  className={`w-full ${inputCls}`}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Certificate, Own Pictures Gallery, Own Links & Resources */}
      <div className="lg:col-span-6 flex flex-col gap-3">
        <div className="p-3 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                workspace_premium
              </span>
              <span>Branch Certificate Image (Optional)</span>
            </span>
            {draft.certificateImage && (
              <button
                type="button"
                onClick={() => patch({ certificateImage: '' })}
                className="font-label text-label-sm text-error hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <input
            type="text"
            value={draft.certificateImage}
            onChange={(e) => patch({ certificateImage: e.target.value })}
            placeholder="Paste certificate image URL or upload below"
            className={`w-full ${inputCls}`}
          />
          <input
            type="file"
            accept="image/*"
            onChange={handleCertUpload}
            className="block w-full text-xs text-on-surface-variant file:mr-2.5 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-primary file:text-on-primary file:font-label file:text-label-sm"
          />
          {draft.certificateImage && (
            <div className="rounded border border-outline-variant bg-surface-card p-1.5">
              <ResilientImage
                src={draft.certificateImage}
                alt="Branch certificate preview"
                fallbackLabel="Branch Certificate"
                className="w-full h-28 object-contain"
              />
            </div>
          )}
        </div>

        <GalleryImagesEditor
          idPrefix={idPrefix}
          images={draft.galleryImages}
          onChange={(next) => patch({ galleryImages: next })}
        />

        <ResourceLinksEditor
          idPrefix={idPrefix}
          title="Branch Links & Resources"
          resources={draft.resources}
          onResourcesChange={(next) => patch({ resources: next })}
        />
      </div>
    </div>
  );
}
