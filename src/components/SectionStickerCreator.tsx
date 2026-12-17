import React, { useEffect, useRef, useState } from 'react';
import { PIXEL_ART_COMPANIONS } from '../data/initialEntries';
import type { BuiltinSectionId } from '../types/folio';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import { LOCAL_STICKER_FALLBACKS, PixelSprite } from './PixelSprite';

export async function downloadStickerImage(src: string, fileName: string, fallbackSrc?: string): Promise<void> {
  const safeName =
    fileName
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '') || 'section-sticker';

  const triggerDownload = (href: string, ext = 'png') => {
    const a = document.createElement('a');
    a.href = href;
    a.download = `${safeName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (src.startsWith('data:')) {
    const mimeMatch = src.match(/^data:image\/([a-z0-9+.-]+)/i);
    const ext = mimeMatch ? mimeMatch[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg') : 'png';
    triggerDownload(src, ext);
    return;
  }

  const candidateUrls = fallbackSrc ? [src, fallbackSrc] : [src];
  for (const candidate of candidateUrls) {
    try {
      const response = await fetch(candidate);
      if (!response.ok) continue;
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const ext = blob.type.includes('jpeg')
        ? 'jpg'
        : blob.type.includes('svg')
          ? 'svg'
          : blob.type.includes('webp')
            ? 'webp'
            : 'png';
      triggerDownload(url, ext);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      return;
    } catch {
      // Try next fallback URL (e.g. bundled asset if remote blocks CORS)
    }
  }

  if (fallbackSrc) {
    triggerDownload(fallbackSrc, 'jpg');
  }
}

type SpriteTemplateKey =
  | 'robot'
  | 'rocket'
  | 'drone'
  | 'microscope'
  | 'camera'
  | 'terminal'
  | 'palette'
  | 'music'
  | 'book'
  | 'plant'
  | 'circuit'
  | 'star';

type StickerFrameStyle = 'pixel-card' | 'badge' | 'sparkles';

interface SpriteTemplateDef {
  id: SpriteTemplateKey;
  label: string;
  keywords: string[];
  defaultPrimary: string;
  defaultAccent: string;
  defaultBg: string;
  rows: string[]; // 16 rows of 16 chars: '.' = transparent, '1' = primary, '2' = accent, '3' = highlight/cream, '4' = dark outline
}

const SPRITE_TEMPLATES: SpriteTemplateDef[] = [
  {
    id: 'robot',
    label: 'Lab Robot',
    keywords: ['robot', 'robotics', 'ai', 'bot', 'mechatronics', 'lab', 'automation'],
    defaultPrimary: '#005A9C',
    defaultAccent: '#C9B5E0',
    defaultBg: '#FCF9EC',
    rows: [
      '.......22.......',
      '.......11.......',
      '....44444444....',
      '...4111111114...',
      '...4133113314...',
      '...4123112314...',
      '...4111111114...',
      '...4144444414...',
      '....44444444....',
      '..441122221144..',
      '.43411233211434.',
      '.4.4112222114.4.',
      '...4111111114...',
      '....444..444....',
      '...4114..4114...',
      '...4444..4444...',
    ],
  },
  {
    id: 'rocket',
    label: 'Space Rocket',
    keywords: ['space', 'rocket', 'astro', 'galaxy', 'aerospace', 'launch', 'flight'],
    defaultPrimary: '#00105B',
    defaultAccent: '#F59E0B',
    defaultBg: '#FCF9EC',
    rows: [
      '.......44.......',
      '......4224......',
      '.....422224.....',
      '.....411114.....',
      '....41133114....',
      '....41333314....',
      '....41133114....',
      '....41111114....',
      '...4111111114...',
      '..424111111424..',
      '.42241111114224.',
      '.424.441144.424.',
      '.44...4224...44.',
      '.....423324.....',
      '......4224......',
      '.......44.......',
    ],
  },
  {
    id: 'drone',
    label: 'Quadcopter',
    keywords: ['drone', 'uav', 'quad', 'flying', 'aerial', 'propeller'],
    defaultPrimary: '#0F5E4D',
    defaultAccent: '#7DD3FC',
    defaultBg: '#FCF9EC',
    rows: [
      '.2222......2222.',
      '..44........44..',
      '...414....414...',
      '....414..414....',
      '.....444444.....',
      '....41122114....',
      '....41233214....',
      '....41122114....',
      '.....444444.....',
      '....414..414....',
      '...414....414...',
      '..44........44..',
      '.2222......2222.',
      '....44....44....',
      '...4........4...',
      '................',
    ],
  },
  {
    id: 'microscope',
    label: 'Science Lab',
    keywords: ['science', 'bio', 'chem', 'lab', 'microscope', 'research', 'physics'],
    defaultPrimary: '#005A9C',
    defaultAccent: '#A78BFA',
    defaultBg: '#FCF9EC',
    rows: [
      '........44......',
      '.......4224.....',
      '......42114.....',
      '.....41114......',
      '....411144......',
      '....4114.44.....',
      '.....44...44....',
      '..........414...',
      '....4444..414...',
      '...422224.414...',
      '..........414...',
      '...4444444114...',
      '..41111111114...',
      '..44444444444...',
      '................',
      '................',
    ],
  },
  {
    id: 'camera',
    label: 'Photo Camera',
    keywords: ['photo', 'photography', 'camera', 'film', 'video', 'media', 'vlog'],
    defaultPrimary: '#1E293B',
    defaultAccent: '#C9B5E0',
    defaultBg: '#FCF9EC',
    rows: [
      '................',
      '.....444444.....',
      '....41111114....',
      '..444444444444..',
      '.41111111112214.',
      '.41114444112214.',
      '.41142222411114.',
      '.41423332241114.',
      '.41423322241114.',
      '.41422222241114.',
      '.41142222411114.',
      '.41114444111114.',
      '.41111111111114.',
      '..444444444444..',
      '................',
      '................',
    ],
  },
  {
    id: 'terminal',
    label: 'Code Bench',
    keywords: ['code', 'coding', 'software', 'dev', 'linux', 'terminal', 'web', 'cli'],
    defaultPrimary: '#00105B',
    defaultAccent: '#14B8A6',
    defaultBg: '#FCF9EC',
    rows: [
      '................',
      '.44444444444444.',
      '.42233222222224.',
      '.44444444444444.',
      '.41111111111114.',
      '.41241111111114.',
      '.41124111111114.',
      '.41241122222114.',
      '.41111111111114.',
      '.41333322111114.',
      '.41111111111114.',
      '.41111111111114.',
      '.44444444444444.',
      '......4114......',
      '....44411444....',
      '....44444444....',
    ],
  },
  {
    id: 'palette',
    label: 'Art Studio',
    keywords: ['art', 'design', 'paint', 'draw', 'creative', 'sketch', 'illustration'],
    defaultPrimary: '#9D174D',
    defaultAccent: '#F59E0B',
    defaultBg: '#FCF9EC',
    rows: [
      '....4444444.....',
      '..44333333344...',
      '.4332233113334..',
      '.4322231113234..',
      '.4333333332224..',
      '.4311333333334..',
      '.4311334433334..',
      '.433334..43224..',
      '..43334..4324...',
      '...433344334....',
      '....4433334.....',
      '......4444......',
      '.........424....',
      '........424.....',
      '.......414......',
      '......44........',
    ],
  },
  {
    id: 'music',
    label: 'Music & Sound',
    keywords: ['music', 'audio', 'guitar', 'sound', 'piano', 'song', 'band'],
    defaultPrimary: '#5B21B6',
    defaultAccent: '#F472B6',
    defaultBg: '#FCF9EC',
    rows: [
      '.......4444444..',
      '......41111114..',
      '......41222214..',
      '......41111114..',
      '......41444414..',
      '......414..414..',
      '......414..414..',
      '......414..414..',
      '...444414..414..',
      '..4222214.4224..',
      '..423221442324..',
      '..422224.42224..',
      '...4444...444...',
      '................',
      '................',
      '................',
    ],
  },
  {
    id: 'book',
    label: 'Reading Notes',
    keywords: ['book', 'reading', 'notes', 'study', 'journal', 'writing', 'blog'],
    defaultPrimary: '#9A3412',
    defaultAccent: '#FCD34D',
    defaultBg: '#FCF9EC',
    rows: [
      '................',
      '..44444..44444..',
      '.43333144133334.',
      '.43113144132234.',
      '.43333144133334.',
      '.43113144131134.',
      '.43333144133334.',
      '.43113144131134.',
      '.43333144133334.',
      '.43113144131134.',
      '.43333144133334.',
      '.41111144111114.',
      '..444444444444..',
      '................',
      '................',
      '................',
    ],
  },
  {
    id: 'plant',
    label: 'Botany Sprout',
    keywords: ['plant', 'garden', 'eco', 'green', 'nature', 'farm', 'hydroponic'],
    defaultPrimary: '#0F5E4D',
    defaultAccent: '#86EFAC',
    defaultBg: '#FCF9EC',
    rows: [
      '................',
      '..444......444..',
      '.42224....42224.',
      '.421224..422124.',
      '..41114..41114..',
      '...4444114444...',
      '......4114......',
      '......4114......',
      '....44444444....',
      '...4333333334...',
      '...4444444444...',
      '....41111114....',
      '....41211214....',
      '.....411114.....',
      '.....444444.....',
      '................',
    ],
  },
  {
    id: 'circuit',
    label: 'PCB & Chip',
    keywords: ['pcb', 'chip', 'fpga', 'hardware', 'electronics', 'embedded', 'circuit'],
    defaultPrimary: '#0F766E',
    defaultAccent: '#FBBF24',
    defaultBg: '#FCF9EC',
    rows: [
      '....2..2..2.....',
      '....4..4..4.....',
      '...444444444....',
      '.2411111111142..',
      '..41444444414...',
      '.2414222224142..',
      '..41423332414...',
      '.2414231324142..',
      '..41423332414...',
      '.2414222224142..',
      '..41444444414...',
      '.2411111111142..',
      '...444444444....',
      '....4..4..4.....',
      '....2..2..2.....',
      '................',
    ],
  },
  {
    id: 'star',
    label: 'Sparkle Star',
    keywords: ['star', 'favorite', 'highlight', 'award', 'special', 'club', 'hobby'],
    defaultPrimary: '#005A9C',
    defaultAccent: '#FBBF24',
    defaultBg: '#FCF9EC',
    rows: [
      '.......44.......',
      '......4224......',
      '......4224......',
      '.....423324.....',
      '.44442333324444.',
      '4222233333322224',
      '.42233311333224.',
      '..422333333224..',
      '...4223333224...',
      '...4223333224...',
      '..42224..42224..',
      '..4224....4224..',
      '.4224......4224.',
      '.444........444.',
      '................',
      '................',
    ],
  },
];

function createEmptyGrid(): string[][] {
  return Array.from({ length: 16 }, () => Array.from({ length: 16 }, () => ''));
}

function templateToGrid(
  tpl: SpriteTemplateDef,
  primary: string,
  accent: string,
  highlight = '#FCF9EC',
  outline = '#111827',
): string[][] {
  return tpl.rows.map((row) =>
    row.split('').map((ch) => {
      if (ch === '1') return primary;
      if (ch === '2') return accent;
      if (ch === '3') return highlight;
      if (ch === '4') return outline;
      return '';
    }),
  );
}

function renderGridToStickerDataUrl(
  grid: string[][],
  bgHex: string,
  accentHex: string,
  frameStyle: StickerFrameStyle,
): string {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  if (frameStyle === 'badge') {
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.roundRect(10, 10, size - 20, size - 20, 44);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = accentHex;
    ctx.stroke();
  } else {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = accentHex;
    ctx.fillRect(8, 8, size - 16, 6);
    ctx.fillRect(8, size - 14, size - 16, 6);
    ctx.fillRect(8, 8, 6, size - 16);
    ctx.fillRect(size - 14, 8, 6, size - 16);
  }

  if (frameStyle === 'sparkles') {
    ctx.fillStyle = accentHex;
    const drawSparkle = (cx: number, cy: number) => {
      ctx.fillRect(cx - 3, cy - 9, 6, 18);
      ctx.fillRect(cx - 9, cy - 3, 18, 6);
    };
    drawSparkle(36, 36);
    drawSparkle(size - 36, 40);
    drawSparkle(38, size - 38);
  }

  const padding = 32;
  const pixelSize = Math.floor((size - padding * 2) / 16);
  const offset = Math.floor((size - pixelSize * 16) / 2);

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const color = grid[y]?.[x];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(offset + x * pixelSize, offset + y * pixelSize, pixelSize, pixelSize);
    }
  }

  return canvas.toDataURL('image/png');
}

function matchTemplateByIdea(idea: string): SpriteTemplateDef {
  const clean = idea.trim().toLowerCase();
  if (clean) {
    const matched = SPRITE_TEMPLATES.find((tpl) =>
      tpl.keywords.some((kw) => clean.includes(kw)) || tpl.label.toLowerCase().includes(clean),
    );
    if (matched) return matched;
  }
  const idx = Math.abs(
    clean.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0),
  ) % SPRITE_TEMPLATES.length;
  return SPRITE_TEMPLATES[idx];
}

interface SectionStickerCreatorProps {
  sectionTitle: string;
  sectionColorHex: string;
  stickerKey: BuiltinSectionId;
  customStickerDataUrl?: string;
  customStickerLabel?: string;
  onChange: (next: {
    stickerKey: BuiltinSectionId;
    customStickerDataUrl?: string;
    customStickerLabel?: string;
  }) => void;
  compact?: boolean;
}

export function SectionStickerCreator({
  sectionTitle,
  sectionColorHex,
  stickerKey,
  customStickerDataUrl,
  customStickerLabel,
  onChange,
  compact = false,
}: SectionStickerCreatorProps) {
  const [mode, setMode] = useState<'generate' | 'draw' | 'library'>(
    customStickerDataUrl ? 'generate' : 'generate',
  );
  const [ideaInput, setIdeaInput] = useState(customStickerLabel || '');
  const [selectedTemplateId, setSelectedTemplateId] = useState<SpriteTemplateKey>('robot');
  const [frameStyle, setFrameStyle] = useState<StickerFrameStyle>('pixel-card');
  const [primaryColor, setPrimaryColor] = useState<string>(sectionColorHex || '#005A9C');
  const [accentColor, setAccentColor] = useState<string>('#F59E0B');
  const [bgColor, setBgColor] = useState<string>('#FCF9EC');

  const [pixelGrid, setPixelGrid] = useState<string[][]>(() =>
    templateToGrid(SPRITE_TEMPLATES[0], sectionColorHex || '#005A9C', '#F59E0B'),
  );
  const [brushColor, setBrushColor] = useState<string>(sectionColorHex || '#005A9C');
  const [eraserOn, setEraserOn] = useState(false);
  const [mirrorDraw, setMirrorDraw] = useState(false);
  const isPaintingRef = useRef(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (sectionColorHex) {
      setPrimaryColor(sectionColorHex);
      setBrushColor(sectionColorHex);
    }
  }, [sectionColorHex]);

  const activeCaption = customStickerDataUrl
    ? customStickerLabel || sectionTitle || 'Custom Sticker'
    : PIXEL_ART_COMPANIONS[stickerKey]?.caption || 'Section Sticker';

  const applyGeneratedTemplate = (
    tpl: SpriteTemplateDef,
    style: StickerFrameStyle = frameStyle,
    pCol = primaryColor,
    aCol = accentColor,
    bCol = bgColor,
    labelOverride?: string,
  ) => {
    const nextGrid = templateToGrid(tpl, pCol, aCol);
    setPixelGrid(nextGrid);
    const dataUrl = renderGridToStickerDataUrl(nextGrid, bCol, aCol, style);
    onChange({
      stickerKey,
      customStickerDataUrl: dataUrl,
      customStickerLabel: labelOverride?.trim() || ideaInput.trim() || sectionTitle.trim() || tpl.label,
    });
  };

  const handleGenerateFromIdea = () => {
    const tpl = matchTemplateByIdea(ideaInput || sectionTitle);
    setSelectedTemplateId(tpl.id);
    applyGeneratedTemplate(tpl, frameStyle, primaryColor, accentColor, bgColor);
  };

  const handleRandomGenerate = () => {
    const randomTpl = SPRITE_TEMPLATES[Math.floor(Math.random() * SPRITE_TEMPLATES.length)];
    const accents = ['#F59E0B', '#C9B5E0', '#7DD3FC', '#F472B6', '#14B8A6', '#FB7185'];
    const bgs = ['#FCF9EC', '#EEF2FF', '#F3E8FF', '#ECFEFF', '#FFF7ED'];
    const styles: StickerFrameStyle[] = ['pixel-card', 'badge', 'sparkles'];
    const nextAccent = accents[Math.floor(Math.random() * accents.length)];
    const nextBg = bgs[Math.floor(Math.random() * bgs.length)];
    const nextStyle = styles[Math.floor(Math.random() * styles.length)];

    setSelectedTemplateId(randomTpl.id);
    setAccentColor(nextAccent);
    setBgColor(nextBg);
    setFrameStyle(nextStyle);
    applyGeneratedTemplate(randomTpl, nextStyle, primaryColor, nextAccent, nextBg, randomTpl.label);
  };

  const paintCell = (row: number, col: number) => {
    setPixelGrid((prev) => {
      const next = prev.map((r) => [...r]);
      const val = eraserOn ? '' : brushColor;
      next[row][col] = val;
      if (mirrorDraw) {
        next[row][15 - col] = val;
      }
      const dataUrl = renderGridToStickerDataUrl(next, bgColor, accentColor, frameStyle);
      onChange({
        stickerKey,
        customStickerDataUrl: dataUrl,
        customStickerLabel: ideaInput.trim() || sectionTitle.trim() || 'Pixel Drawing',
      });
      return next;
    });
  };

  const handleUploadSticker = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 320, 0.9);
      onChange({
        stickerKey,
        customStickerDataUrl: dataUrl,
        customStickerLabel: ideaInput.trim() || sectionTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
      });
    } catch {
      // Ignore unreadable file
    }
  };

  const handleDownloadCurrent = () => {
    if (customStickerDataUrl) {
      void downloadStickerImage(customStickerDataUrl, activeCaption);
    } else {
      const companion = PIXEL_ART_COMPANIONS[stickerKey] || PIXEL_ART_COMPANIONS.personal;
      const fallback = LOCAL_STICKER_FALLBACKS[stickerKey] || LOCAL_STICKER_FALLBACKS.personal;
      void downloadStickerImage(companion.src, companion.caption, fallback);
    }
  };

  const drawSwatches = [primaryColor, accentColor, '#111827', '#FCF9EC', '#005A9C', '#BA1A1A', '#146C2E', '#F59E0B'];

  return (
    <div className="p-3.5 rounded-lg border border-outline-variant bg-surface-container-low flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-14 h-14 rounded-md border border-outline-variant bg-surface-card p-1 shrink-0">
            <PixelSprite
              companionKey={stickerKey}
              customSrc={customStickerDataUrl}
              customLabel={activeCaption}
              className="w-full h-full"
              compact
            />
          </div>
          <div className="min-w-0">
            <span className="font-label text-[11px] uppercase tracking-wider text-secondary block">
              Section Sticker Studio
            </span>
            <p className="font-title text-sm text-on-surface truncate">{activeCaption}</p>
            <span className="font-body text-[11px] text-on-surface-variant block">
              {customStickerDataUrl ? 'Custom generated / uploaded sticker' : 'Built-in animated companion'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadCurrent}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-[11px] whitespace-nowrap transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              download
            </span>
            <span>Download Sticker</span>
          </button>

          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadSticker}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container font-label text-[11px] whitespace-nowrap transition-colors"
          >
            <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
              upload
            </span>
            <span>Upload Image</span>
          </button>

          {customStickerDataUrl && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  stickerKey,
                  customStickerDataUrl: undefined,
                  customStickerLabel: undefined,
                })
              }
              className="px-2 py-1.5 rounded font-label text-[11px] text-error hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-md border border-outline-variant bg-surface-container">
        <button
          type="button"
          onClick={() => setMode('generate')}
          className={`py-1.5 px-2 rounded font-label text-[11px] transition-colors flex items-center justify-center gap-1 ${
            mode === 'generate' ? 'bg-primary text-on-primary' : 'bg-surface-card text-on-surface hover:bg-tertiary-container'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>Generate</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('draw')}
          className={`py-1.5 px-2 rounded font-label text-[11px] transition-colors flex items-center justify-center gap-1 ${
            mode === 'draw' ? 'bg-primary text-on-primary' : 'bg-surface-card text-on-surface hover:bg-tertiary-container'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            draw
          </span>
          <span>Pixel Draw</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('library')}
          className={`py-1.5 px-2 rounded font-label text-[11px] transition-colors flex items-center justify-center gap-1 ${
            mode === 'library' ? 'bg-primary text-on-primary' : 'bg-surface-card text-on-surface hover:bg-tertiary-container'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            collections
          </span>
          <span>Download Pack</span>
        </button>
      </div>

      {/* MODE 1: GENERATE CUSTOM PIXEL STICKER */}
      {mode === 'generate' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={ideaInput}
              onChange={(e) => setIdeaInput(e.target.value)}
              placeholder="Sticker idea / label (e.g. Robotics, Rocket, Camera...)"
              className="flex-1 min-w-[180px] rounded border border-outline-variant bg-surface-card text-on-surface font-body text-xs px-3 py-2 focus:outline-none focus:border-secondary"
            />
            <button
              type="button"
              onClick={handleGenerateFromIdea}
              className="inline-flex items-center gap-1 px-3 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-[11px] whitespace-nowrap transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                auto_fix_high
              </span>
              <span>Generate Sticker</span>
            </button>
            <button
              type="button"
              onClick={handleRandomGenerate}
              title="Randomize sticker icon, colors & style"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container font-label text-[11px] whitespace-nowrap transition-colors"
            >
              <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                casino
              </span>
              <span>Random</span>
            </button>
          </div>

          {/* 12 Pixel Templates Grid */}
          <div className={`grid ${compact ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-4 sm:grid-cols-6'} gap-1.5`}>
            {SPRITE_TEMPLATES.map((tpl) => {
              const previewUrl = renderGridToStickerDataUrl(
                templateToGrid(tpl, primaryColor, accentColor),
                bgColor,
                accentColor,
                frameStyle,
              );
              const isSelected = selectedTemplateId === tpl.id && Boolean(customStickerDataUrl);
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedTemplateId(tpl.id);
                    applyGeneratedTemplate(tpl, frameStyle, primaryColor, accentColor, bgColor);
                  }}
                  title={`Use ${tpl.label} sticker`}
                  className={`p-1.5 rounded border flex flex-col items-center gap-1 transition-colors ${
                    isSelected
                      ? 'border-secondary ring-1 ring-secondary bg-tertiary-container'
                      : 'border-outline-variant bg-surface-card hover:border-secondary'
                  }`}
                >
                  <img src={previewUrl} alt={tpl.label} className="w-9 h-9 object-contain rounded-sm" />
                  <span className="font-label text-[10px] text-on-surface truncate w-full text-center">
                    {tpl.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Frame Style & Colors */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="inline-flex rounded border border-outline-variant bg-surface-card p-0.5">
              {(
                [
                  { id: 'pixel-card', label: 'Square Frame' },
                  { id: 'badge', label: 'Rounded Badge' },
                  { id: 'sparkles', label: 'Sparkles' },
                ] as { id: StickerFrameStyle; label: string }[]
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setFrameStyle(st.id);
                    const tpl = SPRITE_TEMPLATES.find((t) => t.id === selectedTemplateId) || SPRITE_TEMPLATES[0];
                    applyGeneratedTemplate(tpl, st.id, primaryColor, accentColor, bgColor);
                  }}
                  className={`px-2 py-0.5 rounded-sm font-label text-[11px] transition-colors ${
                    frameStyle === st.id ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-tertiary-container'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 font-label text-[11px] text-on-surface-variant">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <span>Main</span>
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => {
                    const next = e.target.value;
                    setPrimaryColor(next);
                    const tpl = SPRITE_TEMPLATES.find((t) => t.id === selectedTemplateId) || SPRITE_TEMPLATES[0];
                    applyGeneratedTemplate(tpl, frameStyle, next, accentColor, bgColor);
                  }}
                  className="w-6 h-6 rounded border border-outline-variant bg-transparent cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <span>Accent</span>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => {
                    const next = e.target.value;
                    setAccentColor(next);
                    const tpl = SPRITE_TEMPLATES.find((t) => t.id === selectedTemplateId) || SPRITE_TEMPLATES[0];
                    applyGeneratedTemplate(tpl, frameStyle, primaryColor, next, bgColor);
                  }}
                  className="w-6 h-6 rounded border border-outline-variant bg-transparent cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <span>Card</span>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => {
                    const next = e.target.value;
                    setBgColor(next);
                    const tpl = SPRITE_TEMPLATES.find((t) => t.id === selectedTemplateId) || SPRITE_TEMPLATES[0];
                    applyGeneratedTemplate(tpl, frameStyle, primaryColor, accentColor, next);
                  }}
                  className="w-6 h-6 rounded border border-outline-variant bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: INTERACTIVE 16x16 PIXEL DRAW PAD */}
      {mode === 'draw' && (
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div
            onPointerUp={() => {
              isPaintingRef.current = false;
            }}
            onPointerLeave={() => {
              isPaintingRef.current = false;
            }}
            className="grid grid-cols-16 border border-outline-variant rounded overflow-hidden select-none touch-none bg-surface-card shrink-0"
            style={{ width: 208, height: 208 }}
          >
            {pixelGrid.map((rowArr, r) =>
              rowArr.map((cellColor, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  aria-label={`Pixel ${r + 1},${c + 1}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    isPaintingRef.current = true;
                    paintCell(r, c);
                  }}
                  onPointerEnter={() => {
                    if (isPaintingRef.current) {
                      paintCell(r, c);
                    }
                  }}
                  className="w-full h-full border-[0.5px] border-outline-variant/25"
                  style={{ backgroundColor: cellColor || bgColor }}
                />
              )),
            )}
          </div>

          <div className="flex-1 flex flex-col gap-2.5 w-full">
            <span className="font-label text-[11px] text-secondary">Click or drag pixels to paint your sticker</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {drawSwatches.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Brush color ${hex}`}
                  onClick={() => {
                    setBrushColor(hex);
                    setEraserOn(false);
                  }}
                  className={`w-6 h-6 rounded-full border transition-transform ${
                    !eraserOn && brushColor.toLowerCase() === hex.toLowerCase()
                      ? 'scale-110 ring-2 ring-secondary border-white'
                      : 'border-outline-variant'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                aria-label="Custom pixel brush color"
                value={brushColor}
                onChange={(e) => {
                  setBrushColor(e.target.value);
                  setEraserOn(false);
                }}
                className="w-6 h-6 rounded border border-outline-variant bg-transparent cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEraserOn((prev) => !prev)}
                className={`px-2.5 py-1 rounded border font-label text-[11px] ${
                  eraserOn
                    ? 'border-secondary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-card text-on-surface'
                }`}
              >
                {eraserOn ? 'Eraser On' : 'Eraser'}
              </button>
              <button
                type="button"
                onClick={() => setMirrorDraw((prev) => !prev)}
                className={`px-2.5 py-1 rounded border font-label text-[11px] ${
                  mirrorDraw
                    ? 'border-secondary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-card text-on-surface'
                }`}
              >
                Mirror X {mirrorDraw ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const empty = createEmptyGrid();
                  setPixelGrid(empty);
                  const blankUrl = renderGridToStickerDataUrl(empty, bgColor, accentColor, frameStyle);
                  onChange({
                    stickerKey,
                    customStickerDataUrl: blankUrl,
                    customStickerLabel: ideaInput.trim() || sectionTitle.trim() || 'Pixel Drawing',
                  });
                }}
                className="px-2.5 py-1 rounded border border-error/40 bg-surface-card text-error hover:bg-error/10 font-label text-[11px]"
              >
                Clear Canvas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: BUILT-IN STICKER GALLERY + DOWNLOAD STICKERS */}
      {mode === 'library' && (
        <div className="flex flex-col gap-3">
          <div>
            <span className="font-label text-[11px] text-secondary block mb-1.5">
              Animated Pixel Companions (Use or Download)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {(Object.entries(PIXEL_ART_COMPANIONS) as [BuiltinSectionId, (typeof PIXEL_ART_COMPANIONS)[BuiltinSectionId]][]).map(
                ([key, info]) => {
                  const isActive = !customStickerDataUrl && stickerKey === key;
                  return (
                    <div
                      key={key}
                      className={`p-2 rounded border flex flex-col items-center gap-1.5 ${
                        isActive
                          ? 'border-secondary ring-1 ring-secondary bg-tertiary-container'
                          : 'border-outline-variant bg-surface-card'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            stickerKey: key,
                            customStickerDataUrl: undefined,
                            customStickerLabel: undefined,
                          })
                        }
                        className="flex flex-col items-center gap-1 w-full"
                      >
                        <PixelSprite companionKey={key} className="w-12 h-12 border border-outline-variant" compact />
                        <span className="font-label text-[11px] text-on-surface truncate w-full text-center">
                          {info.caption}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void downloadStickerImage(info.src, info.caption, LOCAL_STICKER_FALLBACKS[key])}
                        className="w-full inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded bg-surface-container hover:bg-secondary hover:text-on-secondary text-on-surface font-label text-[10px] transition-colors"
                      >
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          download
                        </span>
                        <span>Download</span>
                      </button>
                    </div>
                  );
                },
              )}
            </div>
          </div>

          <div>
            <span className="font-label text-[11px] text-secondary block mb-1.5">
              Downloadable Pixel Sticker Pack
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {SPRITE_TEMPLATES.map((tpl) => {
                const pngUrl = renderGridToStickerDataUrl(
                  templateToGrid(tpl, primaryColor, accentColor),
                  bgColor,
                  accentColor,
                  frameStyle,
                );
                return (
                  <div
                    key={`pack-${tpl.id}`}
                    className="p-1.5 rounded border border-outline-variant bg-surface-card flex flex-col items-center gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTemplateId(tpl.id);
                        applyGeneratedTemplate(tpl, frameStyle, primaryColor, accentColor, bgColor, tpl.label);
                      }}
                      title={`Use ${tpl.label}`}
                      className="flex flex-col items-center gap-1 w-full"
                    >
                      <img src={pngUrl} alt={tpl.label} className="w-10 h-10 object-contain rounded-sm" />
                      <span className="font-label text-[10px] text-on-surface truncate w-full text-center">
                        {tpl.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void downloadStickerImage(pngUrl, `${tpl.label}-sticker`)}
                      className="w-full inline-flex items-center justify-center gap-1 py-0.5 px-1 rounded bg-surface-container hover:bg-secondary hover:text-on-secondary text-on-surface font-label text-[10px] transition-colors"
                    >
                      <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                        download
                      </span>
                      <span>PNG</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
