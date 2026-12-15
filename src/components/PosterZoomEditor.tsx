import React, { useRef } from 'react';
import type { PosterFraming } from '../types/folio';
import { ResilientImage } from './ResilientImage';

export const DEFAULT_CARD_POSTER_FRAMING: PosterFraming = {
  zoom: 1,
  posX: 50,
  posY: 50,
  fit: 'cover',
};

export function clampPosterZoom(zoom: number): number {
  return Math.round(Math.min(2.5, Math.max(0.5, zoom)) * 100) / 100;
}

export function getPosterImageClass(framing?: PosterFraming, heightClass = 'h-40'): string {
  const fit = framing?.fit === 'contain' || (framing && framing.zoom < 1) ? 'object-contain' : 'object-cover';
  return `w-full ${heightClass} ${fit} transition-transform duration-150 ease-out`;
}

export function getPosterImageStyle(framing?: PosterFraming): React.CSSProperties {
  if (!framing) return {};
  return {
    objectPosition: `${framing.posX}% ${framing.posY}%`,
    transformOrigin: `${framing.posX}% ${framing.posY}%`,
    transform: `scale(${framing.zoom})`,
  };
}

interface PosterZoomEditorProps {
  src: string;
  alt: string;
  fallbackLabel: string;
  framing: PosterFraming;
  onChange: (next: PosterFraming) => void;
  heightClass?: string;
}

export function PosterZoomEditor({
  src,
  alt,
  fallbackLabel,
  framing,
  onChange,
  heightClass = 'h-40',
}: PosterZoomEditorProps) {
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startPosX: number;
    startPosY: number;
    width: number;
    height: number;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPosX: framing.posX,
      startPosY: framing.posY,
      width: rect.width,
      height: rect.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dxPct = ((e.clientX - drag.startX) / drag.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / drag.height) * 100;
    const nextX = Math.round(Math.min(100, Math.max(0, drag.startPosX - dxPct)));
    const nextY = Math.round(Math.min(100, Math.max(0, drag.startPosY - dyPct)));
    onChange({ ...framing, posX: nextX, posY: nextY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
    }
  };

  const isModified =
    framing.zoom !== 1 || framing.posX !== 50 || framing.posY !== 50 || framing.fit !== 'cover';

  return (
    <div className="rounded-md border border-outline-variant bg-surface-container-low overflow-hidden flex flex-col">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        title="Drag picture to reposition focus"
        className={`relative w-full ${heightClass} bg-surface-container overflow-hidden cursor-grab active:cursor-grabbing touch-none select-none`}
      >
        <ResilientImage
          src={src}
          alt={alt}
          fallbackLabel={fallbackLabel}
          style={getPosterImageStyle(framing)}
          className={`${getPosterImageClass(framing, heightClass)} pointer-events-none select-none`}
        />
        <span className="pointer-events-none absolute bottom-2 left-2 px-2 py-0.5 rounded bg-primary/80 text-on-primary font-label text-[10px]">
          Drag image to move focus
        </span>
      </div>

      <div className="p-2.5 flex flex-col gap-2 border-t border-outline-variant bg-surface-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ ...framing, zoom: clampPosterZoom(framing.zoom - 0.15) })}
              disabled={framing.zoom <= 0.5}
              aria-label="Zoom out card picture"
              title="Zoom out"
              className="inline-flex items-center justify-center w-7 h-7 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container disabled:opacity-40 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                zoom_out
              </span>
            </button>
            <input
              type="range"
              aria-label="Card picture zoom"
              min={50}
              max={250}
              step={5}
              value={Math.round(framing.zoom * 100)}
              onChange={(e) => onChange({ ...framing, zoom: clampPosterZoom(Number(e.target.value) / 100) })}
              className="w-24 sm:w-32 accent-secondary cursor-pointer"
            />
            <button
              type="button"
              onClick={() => onChange({ ...framing, zoom: clampPosterZoom(framing.zoom + 0.15) })}
              disabled={framing.zoom >= 2.5}
              aria-label="Zoom in card picture"
              title="Zoom in"
              className="inline-flex items-center justify-center w-7 h-7 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container disabled:opacity-40 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                zoom_in
              </span>
            </button>
            <span className="font-label text-[11px] text-secondary tabular-nums ml-1">
              {Math.round(framing.zoom * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded border border-outline-variant bg-surface p-0.5">
              <button
                type="button"
                onClick={() => onChange({ ...framing, fit: 'cover' })}
                className={`px-2 py-0.5 rounded-sm font-label text-[11px] transition-colors ${
                  framing.fit === 'cover' ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-tertiary-container'
                }`}
              >
                Fill
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...framing, fit: 'contain' })}
                className={`px-2 py-0.5 rounded-sm font-label text-[11px] transition-colors ${
                  framing.fit === 'contain'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-tertiary-container'
                }`}
              >
                Full Photo
              </button>
            </div>
            {isModified && (
              <button
                type="button"
                onClick={() => onChange(DEFAULT_CARD_POSTER_FRAMING)}
                className="font-label text-[11px] text-error hover:underline px-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
