import React, { useState } from 'react';
import type { FolioResourceLink, ResourceLinkKind } from '../types/folio';

interface ResourceLinksEditorProps {
  idPrefix: string;
  githubUrl: string;
  onGithubUrlChange: (url: string) => void;
  resources: FolioResourceLink[];
  onResourcesChange: (next: FolioResourceLink[]) => void;
}

const KIND_OPTIONS: { value: ResourceLinkKind; label: string; icon: string }[] = [
  { value: 'link', label: 'Link', icon: 'link' },
  { value: 'docs', label: 'Docs / PDF', icon: 'description' },
  { value: 'demo', label: 'Live Demo', icon: 'open_in_new' },
  { value: 'dataset', label: 'Dataset / Files', icon: 'folder_zip' },
  { value: 'github', label: 'GitHub', icon: 'code' },
  { value: 'video', label: 'Video / Slides', icon: 'slideshow' },
];

export function getResourceIcon(kind?: ResourceLinkKind): string {
  const found = KIND_OPTIONS.find((k) => k.value === kind);
  return found ? found.icon : 'link';
}

export function ResourceLinksEditor({
  idPrefix,
  githubUrl,
  onGithubUrlChange,
  resources,
  onResourcesChange,
}: ResourceLinksEditorProps) {
  const [draftLabel, setDraftLabel] = useState('');
  const [draftUrl, setDraftUrl] = useState('');
  const [draftKind, setDraftKind] = useState<ResourceLinkKind>('link');

  const handleAddResource = () => {
    const cleanUrl = draftUrl.trim();
    if (!cleanUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    const cleanLabel =
      draftLabel.trim() ||
      (() => {
        try {
          return new URL(normalizedUrl).hostname.replace(/^www\./, '');
        } catch {
          return 'External Resource';
        }
      })();

    onResourcesChange([
      ...resources,
      {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: cleanLabel,
        url: normalizedUrl,
        kind: draftKind,
      },
    ]);
    setDraftLabel('');
    setDraftUrl('');
    setDraftKind('link');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddResource();
    }
  };

  return (
    <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            link
          </span>
          <span>GitHub, Resources &amp; Links</span>
        </span>
        <span className="font-label text-[11px] text-on-surface-variant">Optional</span>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-github`} className="font-label text-label-sm text-on-surface block mb-1">
          GitHub Repository URL
        </label>
        <input
          id={`${idPrefix}-github`}
          type="url"
          value={githubUrl}
          onChange={(e) => onGithubUrlChange(e.target.value)}
          placeholder="https://github.com/username/repository"
          className="w-full rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
        />
      </div>

      <div className="flex flex-col gap-2 pt-1 border-t border-outline-variant">
        <span className="font-label text-label-sm text-on-surface">
          Additional Resources &amp; Links <span className="text-on-surface-variant font-normal">({resources.length})</span>
        </span>

        {resources.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {resources.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-outline-variant bg-surface-card"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-secondary shrink-0" aria-hidden="true">
                    {getResourceIcon(item.kind)}
                  </span>
                  <div className="min-w-0">
                    <span className="font-label text-label-sm text-on-surface block truncate">{item.label}</span>
                    <span className="font-body text-[11px] text-on-surface-variant block truncate">{item.url}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onResourcesChange(resources.filter((r) => r.id !== item.id))}
                  aria-label={`Remove ${item.label}`}
                  className="text-error font-label text-label-sm hover:underline shrink-0 px-1.5 py-0.5"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
          <select
            aria-label="Resource link type"
            value={draftKind}
            onChange={(e) => setDraftKind(e.target.value as ResourceLinkKind)}
            className="sm:col-span-3 rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-sm px-2.5 py-2"
          >
            {KIND_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Title (e.g. Datasheet, CAD, Slides)"
            className="sm:col-span-4 rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-2.5 py-1.5"
          />
          <input
            type="url"
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="https://..."
            className="sm:col-span-3 rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-2.5 py-1.5"
          />
          <button
            type="button"
            onClick={handleAddResource}
            disabled={!draftUrl.trim()}
            className="sm:col-span-2 px-3 py-2 rounded bg-tertiary text-on-tertiary hover:bg-tertiary-container disabled:opacity-45 font-label text-label-sm whitespace-nowrap transition-colors"
          >
            + Add Link
          </button>
        </div>
      </div>
    </div>
  );
}
