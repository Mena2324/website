import React, { useState } from 'react';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';

interface GalleryImagesEditorProps {
  idPrefix: string;
  images: string[];
  onChange: (next: string[]) => void;
}

export function GalleryImagesEditor({ idPrefix, images, onChange }: GalleryImagesEditorProps) {
  const [urlDraft, setUrlDraft] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleAddUrl = () => {
    const clean = urlDraft.trim();
    if (!clean) return;
    if (!images.includes(clean)) {
      onChange([...images, clean]);
    }
    setUrlDraft('');
  };

  const handleFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    e.target.value = '';
    setIsUploading(true);
    try {
      const encoded = await Promise.all(
        files.map(async (file) => {
          try {
            return await resizeImageFileToDataUrl(file, 1200, 0.82);
          } catch {
            return '';
          }
        }),
      );
      const valid = encoded.filter((item) => Boolean(item) && !images.includes(item));
      if (valid.length > 0) {
        onChange([...images, ...valid]);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [picked] = next.splice(index, 1);
    next.splice(target, 0, picked);
    onChange(next);
  };

  return (
    <div className="p-3.5 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            photo_library
          </span>
          <span>More Pictures / Photo Gallery ({images.length})</span>
        </span>
        <span className="font-label text-[11px] text-on-surface-variant">Optional · Multi-upload</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id={`${idPrefix}-gallery-url`}
          type="text"
          value={urlDraft}
          onChange={(e) => setUrlDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddUrl();
            }
          }}
          placeholder="Paste extra image URL (https://...)"
          className="flex-1 rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-1.5 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={!urlDraft.trim()}
          className="px-3 py-1.5 rounded bg-tertiary text-on-tertiary hover:bg-tertiary-container disabled:opacity-45 font-label text-label-sm whitespace-nowrap transition-colors"
        >
          + Add Photo URL
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-secondary cursor-pointer font-label text-label-sm transition-colors">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add_a_photo
          </span>
          <span>{isUploading ? 'Processing photos...' : 'Upload More Pictures'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesUpload}
            className="sr-only"
          />
        </label>
        {images.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="font-label text-label-sm text-error hover:underline"
          >
            Clear All ({images.length})
          </button>
        )}
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
          {images.map((src, idx) => (
            <div
              key={`${idPrefix}-img-${idx}`}
              className="rounded border border-outline-variant bg-surface-card overflow-hidden flex flex-col"
            >
              <ResilientImage
                src={src}
                alt={`Extra gallery photo ${idx + 1}`}
                fallbackLabel={`Photo ${idx + 1}`}
                className="w-full h-24 object-cover"
              />
              <div className="px-1.5 py-1 bg-surface-container-low border-t border-outline-variant flex items-center justify-between gap-1">
                <div className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move photo ${idx + 1} left`}
                    className="p-0.5 rounded hover:bg-tertiary-container disabled:opacity-30 text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      chevron_left
                    </span>
                  </button>
                  <span className="font-label text-[10px] text-on-surface-variant tabular-nums">#{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    disabled={idx === images.length - 1}
                    aria-label={`Move photo ${idx + 1} right`}
                    className="p-0.5 rounded hover:bg-tertiary-container disabled:opacity-30 text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      chevron_right
                    </span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  aria-label={`Remove photo ${idx + 1}`}
                  className="font-label text-[11px] text-error hover:underline px-1"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
