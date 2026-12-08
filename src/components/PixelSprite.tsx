import { useEffect, useState } from 'react';
import archStickerFallback from '../assets/images/pixel_archery_sticker_1796710432654.jpg';
import motoStickerFallback from '../assets/images/pixel_moto_sticker_1796710267611.jpg';
import solderStickerFallback from '../assets/images/pixel_solder_sticker_1796710267190.jpg';
import trophyStickerFallback from '../assets/images/pixel_trophy_sticker_1796710267714.jpg';
import uniStickerFallback from '../assets/images/pixel_uni_sticker_1796710266368.jpg';
import { PIXEL_ART_COMPANIONS } from '../data/initialEntries';
import type { BuiltinSectionId } from '../types/folio';

const LOCAL_STICKER_FALLBACKS: Record<BuiltinSectionId, string> = {
  uni: uniStickerFallback,
  personal: solderStickerFallback,
  competitions: trophyStickerFallback,
  motorbike: motoStickerFallback,
  archery: archStickerFallback,
};

interface PixelSpriteProps {
  companionKey: BuiltinSectionId;
  className?: string;
  compact?: boolean;
}

function PixelFallbackArt({ companionKey, frame }: { companionKey: BuiltinSectionId; frame: 0 | 1 }) {
  const shiftY = frame === 1 ? -1 : 0;

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="w-full h-full bg-[#FCF9EC]"
      aria-hidden="true"
    >
      <rect x="3" y="14" width="10" height="1" fill="#C9C7BB" />
      {companionKey === 'uni' && (
        <g transform={`translate(0, ${shiftY})`}>
          <rect x="2" y="11" width="12" height="1" fill="#00105B" />
          <rect x="6" y="3" width="4" height="4" fill="#6D4C41" />
          <rect x="7" y="4" width="2" height="2" fill="#F5CBA7" />
          <rect x="5" y="7" width="6" height="4" fill="#8D6E63" />
          <rect x="10" y="9" width="3" height="2" fill={frame === 0 ? '#005A9C' : '#C9B5E0'} />
        </g>
      )}
      {companionKey === 'personal' && (
        <g transform={`translate(0, ${shiftY})`}>
          <rect x="2" y="11" width="12" height="1" fill="#00105B" />
          <rect x="6" y="3" width="4" height="4" fill="#6D4C41" />
          <rect x="7" y="4" width="2" height="2" fill="#F5CBA7" />
          <rect x="5" y="7" width="6" height="4" fill="#C9B5E0" />
          <rect x="12" y={frame === 0 ? '8' : '7'} width="1" height="1" fill="#F59E0B" />
        </g>
      )}
      {companionKey === 'competitions' && (
        <g transform={`translate(0, ${shiftY})`}>
          <rect x="6" y="3" width="4" height="4" fill="#6D4C41" />
          <rect x="7" y="4" width="2" height="2" fill="#F5CBA7" />
          <rect x="5" y="7" width="6" height="5" fill="#005A9C" />
          <rect x="11" y={frame === 0 ? '5' : '4'} width="3" height="2" fill="#F59E0B" />
        </g>
      )}
      {companionKey === 'motorbike' && (
        <g transform={`translate(${frame === 0 ? 0 : 1}, ${shiftY})`}>
          <rect x="3" y="11" width="3" height="3" fill="#111827" />
          <rect x="10" y="11" width="3" height="3" fill="#111827" />
          <rect x="4" y="9" width="7" height="2" fill="#BA1A1A" />
          <rect x="6" y="4" width="3" height="3" fill="#00105B" />
        </g>
      )}
      {companionKey === 'archery' && (
        <g transform={`translate(0, ${shiftY})`}>
          <rect x="5" y="3" width="4" height="4" fill="#6D4C41" />
          <rect x="5" y="7" width="4" height="3" fill="#FFFFFF" />
          <rect x="11" y="4" width="1" height="7" fill="#005A9C" />
          <rect x={frame === 0 ? '8' : '12'} y="7" width="4" height="1" fill="#BA1A1A" />
        </g>
      )}
    </svg>
  );
}

export function PixelSprite({ companionKey, className = '', compact = false }: PixelSpriteProps) {
  const companion = PIXEL_ART_COMPANIONS[companionKey];
  const localFallback = LOCAL_STICKER_FALLBACKS[companionKey];
  const [stage, setStage] = useState<'remote' | 'local' | 'svg'>('remote');
  const [frame, setFrame] = useState<0 | 1>(0);

  useEffect(() => {
    setStage('remote');
  }, [companion.src, companionKey]);

  useEffect(() => {
    if (stage !== 'svg') return;
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, 425);
    return () => window.clearInterval(timer);
  }, [stage]);

  const activeSrc = stage === 'remote' ? companion.src : localFallback;

  return (
    <div
      className={`relative overflow-hidden select-none bg-[#FCF9EC] ${compact ? '' : 'rounded'} ${className}`}
      title={companion.caption}
    >
      {stage === 'svg' ? (
        <PixelFallbackArt companionKey={companionKey} frame={frame} />
      ) : (
        <img
          src={activeSrc}
          alt={companion.alt}
          referrerPolicy="no-referrer"
          onError={() => {
            setStage((prev) => (prev === 'remote' ? 'local' : 'svg'));
          }}
          className="pixel-sprite-sheet"
        />
      )}
    </div>
  );
}
