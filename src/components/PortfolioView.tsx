import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_BUILTIN_SECTION_COLORS, DEFAULT_HERO_FRAMING, useFolio } from '../context/FolioContext';
import {
  ENTRY_STATE_OPTIONS,
  getStateBadgeClass,
  HERO_BANNER_IMAGE,
  parseYouTubeId,
  PIXEL_ART_COMPANIONS,
} from '../data/initialEntries';
import type { BandTheme, BuiltinSectionId, FilterSection, FolioEntry, PosterFraming } from '../types/folio';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import {
  BAND_PALETTES,
  buildBandPaletteFromHex,
  interpolatePalettes,
  lerpHex,
  NIGHT_BAND_PALETTES,
  type BandPalette,
} from '../utils/scrollColor';
import { DetailModal } from './DetailModal';
import { HeroAtmosphereBackdrop } from './HeroAtmosphereBackdrop';
import { OwnerStudioModal } from './OwnerStudioModal';
import { PixelSprite } from './PixelSprite';
import {
  clampPosterZoom,
  DEFAULT_CARD_POSTER_FRAMING,
  getPosterImageClass,
  getPosterImageStyle,
} from './PosterZoomEditor';
import {
  applyAppUpdate,
  checkForAppUpdate,
  getSwUpdateState,
  subscribeSwUpdateState,
} from '../pwa/swUpdates';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';
import { StarRating } from './StarRating';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(7, 11, 36, ${alpha})`;
  const num = parseInt(clean, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function ProjectCard({
  item,
  isHorizontal,
  onSelect,
}: {
  item: FolioEntry;
  isHorizontal?: boolean;
  onSelect: (id: string) => void;
}) {
  const { isOwnerUnlocked, updateEntryPosterFraming } = useFolio();
  const [visitorFraming, setVisitorFraming] = useState<PosterFraming | null>(null);
  const hasYt = Boolean(parseYouTubeId(item.youtubeUrl));
  const extraPhotoCount = item.galleryImages?.length || 0;
  const resourceCount = item.resources?.length || 0;
  const savedFraming = item.posterFraming || DEFAULT_CARD_POSTER_FRAMING;
  const effectiveFraming = !isOwnerUnlocked && visitorFraming ? visitorFraming : savedFraming;
  const currentZoom = effectiveFraming.zoom ?? 1;
  const githubHref = item.githubUrl?.trim()
    ? /^https?:\/\//i.test(item.githubUrl.trim())
      ? item.githubUrl.trim()
      : `https://${item.githubUrl.trim()}`
    : '';

  const applyCardZoom = (nextZoom: number) => {
    const clamped = clampPosterZoom(nextZoom);
    if (isOwnerUnlocked) {
      setVisitorFraming(null);
      updateEntryPosterFraming(item.id, { zoom: clamped });
    } else {
      setVisitorFraming({ ...effectiveFraming, zoom: clamped });
    }
  };

  const resetCardZoom = () => {
    if (isOwnerUnlocked) {
      setVisitorFraming(null);
      updateEntryPosterFraming(item.id, DEFAULT_CARD_POSTER_FRAMING);
    } else if (visitorFraming) {
      setVisitorFraming(null);
    } else if (currentZoom !== 1 || effectiveFraming.fit !== 'cover') {
      setVisitorFraming(DEFAULT_CARD_POSTER_FRAMING);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(item.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item.id);
        }
      }}
      className={`${
        isHorizontal ? 'min-w-[320px] w-[360px] shrink-0 snap-start' : 'h-full'
      } bg-surface-card border border-outline-variant hover:border-secondary rounded-md overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors`}
    >
      <div className="relative h-40 bg-surface-container overflow-hidden">
        <ResilientImage
          src={item.poster}
          alt={`${item.title} poster`}
          fallbackLabel={item.title}
          style={getPosterImageStyle(effectiveFraming)}
          className={getPosterImageClass(effectiveFraming, 'h-40')}
        />
        <div
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          className="absolute bottom-2 right-2 z-10 inline-flex items-center rounded-full bg-surface-card/95 border border-outline-variant shadow-sm overflow-hidden"
        >
          <button
            type="button"
            onClick={() => applyCardZoom(currentZoom - 0.15)}
            disabled={currentZoom <= 0.5}
            aria-label={`Zoom out picture for ${item.title}`}
            title="Zoom out picture"
            className="px-1.5 py-1 text-on-surface hover:bg-tertiary-container disabled:opacity-40 transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              zoom_out
            </span>
          </button>
          <button
            type="button"
            onClick={resetCardZoom}
            title={isOwnerUnlocked ? 'Reset saved zoom to 100%' : 'Reset card zoom'}
            className="px-1.5 py-0.5 font-label text-[10px] text-secondary tabular-nums border-x border-outline-variant hover:bg-tertiary-container transition-colors"
          >
            {Math.round(currentZoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => applyCardZoom(currentZoom + 0.15)}
            disabled={currentZoom >= 2.5}
            aria-label={`Zoom in picture for ${item.title}`}
            title="Zoom in picture"
            className="px-1.5 py-1 text-on-surface hover:bg-tertiary-container disabled:opacity-40 transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              zoom_in
            </span>
          </button>
        </div>
        {(Boolean(item.certificateImage) || extraPhotoCount > 0 || (item.branches && item.branches.length > 0)) && (
          <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
            {Boolean(item.certificateImage) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary text-on-tertiary font-label text-[11px] shadow">
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  workspace_premium
                </span>
                <span>Certificate</span>
              </span>
            )}
            {extraPhotoCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-card/95 text-on-surface border border-outline-variant font-label text-[11px] shadow">
                <span className="material-symbols-outlined text-[13px] text-secondary" aria-hidden="true">
                  photo_library
                </span>
                <span>+{extraPhotoCount} Photos</span>
              </span>
            )}
            {item.branches && item.branches.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-card/95 text-on-surface border border-outline-variant font-label text-[11px] shadow">
                <span className="material-symbols-outlined text-[13px] text-secondary" aria-hidden="true">
                  alt_route
                </span>
                <span>
                  {item.branches.length} Update{item.branches.length === 1 ? '' : 's'}
                </span>
              </span>
            )}
          </div>
        )}
        {hasYt && (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-label text-label-sm">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              smart_display
            </span>
            <span>Video</span>
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-title text-title-md text-on-surface">{item.title}</h3>
              <p className="font-label text-label-sm text-on-surface-variant tabular-nums">{item.period}</p>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 ${getStateBadgeClass(item.state)}`}
            >
              {item.state}
            </span>
          </div>
          {item.rateNote && (
            <p className="font-body text-body-md text-on-surface-variant text-pretty">{item.rateNote}</p>
          )}
          {((item.skillsNeeded && item.skillsNeeded.length > 0) ||
            (item.skillsLearned && item.skillsLearned.length > 0)) && (
            <div className="p-2.5 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1.5">
              {item.skillsNeeded && item.skillsNeeded.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-label text-[10px] uppercase tracking-wider text-secondary mr-0.5">
                    Needed:
                  </span>
                  {item.skillsNeeded.map((skill) => (
                    <span
                      key={`${item.id}-need-${skill}`}
                      className="px-2 py-0.5 rounded bg-surface-card text-on-surface border border-outline-variant font-label text-[11px]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
              {item.skillsLearned && item.skillsLearned.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-label text-[10px] uppercase tracking-wider text-secondary mr-0.5">
                    Learnt:
                  </span>
                  {item.skillsLearned.map((skill) => (
                    <span
                      key={`${item.id}-learn-${skill}`}
                      className="px-2 py-0.5 rounded bg-tertiary text-on-tertiary font-label text-[11px]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          {(githubHref || resourceCount > 0) && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {githubHref && (
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-[11px] transition-colors"
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    code
                  </span>
                  <span>GitHub ↗</span>
                </a>
              )}
              {resourceCount > 0 && (
                <span className="inline-flex items-center gap-1 font-label text-[11px] text-on-surface-variant">
                  <span className="material-symbols-outlined text-[14px] text-secondary" aria-hidden="true">
                    link
                  </span>
                  <span>
                    {resourceCount} Resource{resourceCount === 1 ? '' : 's'}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-outline-variant flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-secondary">
            <StarRating rating={item.rating} />
            <span className="font-label text-label-sm text-on-surface ml-1 tabular-nums">
              {item.rating.toFixed(1)}/5
            </span>
          </div>
          <span className="font-label text-label-sm text-secondary whitespace-nowrap">Open modal →</span>
        </div>
      </div>
    </article>
  );
}

export function PortfolioView() {
  const {
    entries,
    skills,
    siteTheme,
    setSiteTheme,
    heroImage,
    setHeroImage,
    resetHeroImage,
    heroFraming,
    updateHeroFraming,
    resetHeroFraming,
    customSections,
    sectionColors,
    profile,
    isOwnerUnlocked,
    setActiveView,
  } = useFolio();

  const [sectionFilter, setSectionFilter] = useState<FilterSection>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [periodFilter, setPeriodFilter] = useState<string>('all');
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [adjustingHero, setAdjustingHero] = useState<boolean>(false);

  const [activeDetailId, setActiveDetailId] = useState<string | null>(null);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerPreselectId, setOwnerPreselectId] = useState<string | null>(null);
  const [swState, setSwState] = useState(getSwUpdateState);

  useEffect(() => {
    return subscribeSwUpdateState(setSwState);
  }, []);

  const [activeBand, setActiveBand] = useState<{ theme: BandTheme; title: string }>({
    theme: 'cream',
    title: 'Overview · Warm Cream',
  });
  const [scrollPalette, setScrollPalette] = useState<BandPalette>(
    siteTheme === 'night' ? NIGHT_BAND_PALETTES.cream : BAND_PALETTES.cream,
  );
  const [scrollPct, setScrollPct] = useState<number>(12);
  const [heroImgDrift, setHeroImgDrift] = useState<number>(0);

  const headerRef = useRef<HTMLElement | null>(null);
  const logoTapTimestampsRef = useRef<number[]>([]);
  const heroDragRef = useRef<{
    startX: number;
    startY: number;
    startPosX: number;
    startPosY: number;
    width: number;
    height: number;
  } | null>(null);

  const handleSecretLogoTap = () => {
    const now = Date.now();
    const recent = logoTapTimestampsRef.current.filter((t) => now - t < 1500);
    recent.push(now);
    logoTapTimestampsRef.current = recent;
    if (recent.length >= 3) {
      logoTapTimestampsRef.current = [];
      setOwnerPreselectId(null);
      setOwnerModalOpen(true);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('owner') === '1') {
      setOwnerPreselectId(null);
      setOwnerModalOpen(true);
      params.delete('owner');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setOwnerPreselectId(null);
        setOwnerModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (sectionFilter !== 'all') {
        if (sectionFilter === 'experience' && item.section !== 'motorbike' && item.section !== 'archery') {
          return false;
        }
        if (sectionFilter !== 'experience' && item.section !== sectionFilter) {
          return false;
        }
      }
      if (stateFilter !== 'all' && item.state !== stateFilter) return false;
      if (periodFilter !== 'all' && !item.period.includes(periodFilter)) return false;
      if (item.rating < ratingFilter) return false;
      if (
        q &&
        !`${item.title} ${item.rateNote} ${item.describe} ${item.githubUrl || ''} ${(item.resources || [])
          .map((r) => r.label)
          .join(' ')} ${(item.skillsNeeded || []).join(' ')} ${(item.skillsLearned || []).join(' ')}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, sectionFilter, stateFilter, periodFilter, ratingFilter, searchQuery]);

  const buckets = useMemo(() => {
    return {
      uni: filteredEntries.filter((e) => e.section === 'uni'),
      personal: filteredEntries.filter((e) => e.section === 'personal'),
      competitions: filteredEntries.filter((e) => e.section === 'competitions'),
      classEvents: filteredEntries.filter((e) => e.section === 'classEvents'),
      motorbike: filteredEntries.filter((e) => e.section === 'motorbike'),
      archery: filteredEntries.filter((e) => e.section === 'archery'),
    };
  }, [filteredEntries]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const isNight = siteTheme === 'night';
    const basePalettes = isNight ? NIGHT_BAND_PALETTES : BAND_PALETTES;

    const getPaletteForEl = (el: HTMLElement): BandPalette => {
      const customHex = el.getAttribute('data-band-hex');
      if (customHex) {
        return buildBandPaletteFromHex(customHex, isNight);
      }
      const theme = (el.getAttribute('data-band-theme') as BandTheme) || 'cream';
      return basePalettes[theme] || basePalettes.cream;
    };

    const computeScrollLinkedState = () => {
      const y = window.scrollY;
      if (!prefersReducedMotion) {
        setHeroImgDrift(Math.min(24, Math.round(y * 0.08)));
      }

      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(8, Math.round((y / maxScroll) * 100)));
      setScrollPct(pct);

      const bandEls = Array.from(document.querySelectorAll<HTMLElement>('[data-band-theme]'));
      if (bandEls.length === 0) return;

      const viewportFocalY = y + window.innerHeight * 0.42;

      const bands = bandEls.map((el) => {
        const rect = el.getBoundingClientRect();
        const top = rect.top + y;
        const height = rect.height;
        const theme = (el.getAttribute('data-band-theme') as BandTheme) || 'cream';
        const title = el.getAttribute('data-band-title') || 'Portfolio & Engineering Diary';
        const palette = getPaletteForEl(el);
        return { top, bottom: top + height, height, theme, title, palette };
      });

      let currentIdx = 0;
      for (let i = 0; i < bands.length; i++) {
        if (viewportFocalY >= bands[i].top) {
          currentIdx = i;
        }
      }
      const active = bands[currentIdx];
      setActiveBand((prev) =>
        prev.theme === active.theme && prev.title === active.title
          ? prev
          : { theme: active.theme, title: active.title },
      );

      if (prefersReducedMotion || bands.length === 1) {
        setScrollPalette(active.palette);
        return;
      }

      let palette: BandPalette = bands[0].palette;
      if (viewportFocalY <= bands[0].bottom - Math.min(220, bands[0].height * 0.35)) {
        palette = bands[0].palette;
      } else {
        let matched = false;
        for (let i = 0; i < bands.length - 1; i++) {
          const curr = bands[i];
          const next = bands[i + 1];
          const transitionStart = curr.bottom - Math.min(240, curr.height * 0.35);
          const transitionEnd = next.top + Math.min(240, next.height * 0.35);

          if (viewportFocalY >= transitionStart && viewportFocalY <= transitionEnd) {
            const span = Math.max(1, transitionEnd - transitionStart);
            const t = (viewportFocalY - transitionStart) / span;
            palette = interpolatePalettes(curr.palette, next.palette, t);
            matched = true;
            break;
          }
          if (viewportFocalY > transitionEnd && i + 1 === bands.length - 1) {
            palette = next.palette;
            matched = true;
            break;
          }
          if (
            viewportFocalY > transitionEnd &&
            viewportFocalY < next.bottom - Math.min(240, next.height * 0.35)
          ) {
            palette = next.palette;
            matched = true;
            break;
          }
        }
        if (!matched) {
          palette = bands[bands.length - 1].palette;
        }
      }
      setScrollPalette(palette);
    };

    const onScrollOrResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(computeScrollLinkedState);
    };

    computeScrollLinkedState();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [sectionFilter, filteredEntries.length, siteTheme, customSections, sectionColors]);

  const scrollToSection = (id: string) => {
    if (sectionFilter !== 'all') {
      setSectionFilter('all');
    }
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      const offset = headerRef.current ? headerRef.current.offsetHeight + 8 : 72;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
      window.scrollTo({ top, behavior: 'smooth' });
    });
  };

  const activeEntry = useMemo(
    () => entries.find((e) => e.id === activeDetailId) || null,
    [entries, activeDetailId],
  );

  const sectionButtons: { id: FilterSection; label: string }[] = [
    { id: 'all', label: 'All Sections' },
    { id: 'uni', label: 'Uni Projects' },
    { id: 'personal', label: 'Personal Projects' },
    { id: 'competitions', label: 'Competitions' },
    { id: 'classEvents', label: 'Class Event & Experience' },
    { id: 'motorbike', label: 'Motorbike' },
    { id: 'archery', label: 'Archery' },
    ...customSections.map((sec) => ({ id: sec.id as FilterSection, label: sec.title })),
  ];

  const isNight = siteTheme === 'night';
  const headerBgTint = isNight
    ? 'rgba(7, 11, 36, 0.80)'
    : lerpHex('#FCF9EC', scrollPalette.bg, 0.08);
  const pageBackground = isNight ? hexToRgba(scrollPalette.bg, 0.42) : scrollPalette.bg;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: pageBackground, color: scrollPalette.ink }}
    >
      {/* Top Brand Header */}
      <header
        ref={headerRef}
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{ backgroundColor: headerBgTint, borderColor: scrollPalette.accent }}
      >
        <div className="max-w-7xl mx-auto px-page-margin md:pl-24 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex items-center gap-3 shrink-0">
              <div
                onClick={handleSecretLogoTap}
                className="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center shrink-0 cursor-default select-none"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  auto_stories
                </span>
              </div>
              <div>
                <span className="font-headline text-headline-md text-on-surface block whitespace-nowrap">
                  MENATALLA ZAKY
                </span>
                <span className="font-label text-label-sm text-on-surface-variant block whitespace-nowrap">
                  {isNight ? `${activeBand.title} · Night Galaxy` : activeBand.title}
                </span>
              </div>
            </div>

            {/* Pixel Art Motion Stage on the right of the logo section */}
            <div
              className="flex items-center gap-1.5 sm:pl-3 sm:ml-1 sm:border-l border-outline-variant shrink-0"
              aria-label="Animated pixel companions"
            >
              {(
                [
                  { key: 'uni', target: 'uni-projects', label: 'Uni Study Mode' },
                  { key: 'personal', target: 'personal-projects', label: 'Soldering Bench' },
                  { key: 'competitions', target: 'competitions', label: 'Award Stage' },
                  { key: 'classEvents', target: 'class-events-section', label: 'Class Event & Experience' },
                  { key: 'motorbike', target: 'motorbike-section', label: 'Keeway Cruiser' },
                  { key: 'archery', target: 'archery-section', label: 'Recurve Range' },
                ] as { key: BuiltinSectionId; target: string; label: string }[]
              ).map((sprite, idx) => {
                const isActive =
                  (activeBand.theme === 'navy' &&
                    sprite.key === 'uni' &&
                    !activeBand.title.startsWith('Class Event') &&
                    !activeBand.title.startsWith('Motorbike') &&
                    !activeBand.title.startsWith('Archery')) ||
                  (activeBand.theme === 'lavender' && sprite.key === 'personal') ||
                  (activeBand.theme === 'cobalt' && sprite.key === 'competitions') ||
                  (activeBand.title.startsWith('Class Event') && sprite.key === 'classEvents') ||
                  (activeBand.title.startsWith('Motorbike') && sprite.key === 'motorbike') ||
                  (activeBand.title.startsWith('Archery') && sprite.key === 'archery') ||
                  (activeBand.theme === 'cream' && sprite.key === 'uni' && idx === 0);
                return (
                  <button
                    key={sprite.key}
                    type="button"
                    onClick={() => scrollToSection(sprite.target)}
                    title={`${sprite.label} — Jump to section`}
                    aria-label={`${sprite.label} — Jump to section`}
                    className={`inline-flex w-8 h-8 sm:w-10 sm:h-10 rounded overflow-hidden border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                      isActive
                        ? 'border-secondary ring-1 ring-secondary/50 bg-tertiary-container'
                        : 'border-outline-variant bg-surface-card hover:border-secondary'
                    }`}
                  >
                    <PixelSprite companionKey={sprite.key} compact className="w-full h-full" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scroll-linked color progress bar */}
        <div className="w-full h-1.5 bg-surface-container">
          <div
            className="h-full"
            style={{
              width: `${scrollPct}%`,
              background: isNight
                ? `linear-gradient(90deg, #A78BFA, #7DD3FC)`
                : `linear-gradient(90deg, ${BAND_PALETTES.cream.accent}, ${scrollPalette.accent})`,
            }}
          />
        </div>
      </header>

      {/* Responsive Action Dock: Left rail on website (md+), bottom bar on phone (< md) */}
      <nav
        aria-label="Portfolio utility buttons"
        className="fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] flex items-center justify-around gap-1.5 md:bottom-auto md:inset-x-auto md:left-3 md:top-1/2 md:-translate-y-1/2 md:w-[74px] md:flex-col md:justify-center md:rounded-xl md:border md:p-2 md:gap-2 md:shadow-xl md:max-h-[calc(100vh-6rem)] md:overflow-y-auto"
        style={{ backgroundColor: headerBgTint, borderColor: scrollPalette.accent }}
      >
        <button
          type="button"
          onClick={() => setSiteTheme(isNight ? 'day' : 'night')}
          aria-label={isNight ? 'Switch to Day Editorial theme' : 'Switch to Night Galaxy theme'}
          title={isNight ? 'Night Galaxy (switch to Day Theme)' : 'Day Theme (switch to Night Galaxy)'}
          className="flex-1 md:flex-none md:w-full min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container hover:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors"
        >
          <span
            className={`material-symbols-outlined text-[19px] ${isNight ? 'text-[#FDE68A]' : 'text-secondary'}`}
            aria-hidden="true"
          >
            {isNight ? 'nights_stay' : 'light_mode'}
          </span>
          <span className="font-label text-[10px] leading-tight whitespace-nowrap">
            {isNight ? 'Galaxy' : 'Day'}
          </span>
        </button>

        <PWAInstallButton dockMode />

        {isOwnerUnlocked && (
          <>
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              title="Admin Dashboard"
              aria-label="Admin Dashboard"
              className="flex-1 md:flex-none md:w-full min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                dashboard
              </span>
              <span className="font-label text-[10px] leading-tight whitespace-nowrap">Admin</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOwnerPreselectId(null);
                setOwnerModalOpen(true);
              }}
              title="Owner Media Access"
              aria-label="Owner Media Access"
              className="flex-1 md:flex-none md:w-full min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container hover:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors"
            >
              <span className="material-symbols-outlined text-[19px] text-secondary" aria-hidden="true">
                video_library
              </span>
              <span className="font-label text-[10px] leading-tight whitespace-nowrap">Media</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOwnerPreselectId(null);
                setOwnerModalOpen(true);
              }}
              title="Owner Unlocked (Click to manage or lock)"
              aria-label="Owner Unlocked (Click to manage or lock)"
              className="flex-1 md:flex-none md:w-full min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg bg-tertiary-container text-on-tertiary-container hover:ring-1 hover:ring-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                lock_open
              </span>
              <span className="font-label text-[10px] leading-tight whitespace-nowrap">Unlocked</span>
            </button>
          </>
        )}
      </nav>

      <main className="flex-1 w-full flex flex-col">
        {/* BAND 0: FULL-WIDTH HERO IMAGE + FLOATING SUMMARY + FILTER BAR */}
        <div
          id="band-hero"
          data-band-theme="cream"
          data-galaxy-type="grand-spiral"
          data-band-title={isNight ? 'Overview · Grand Spiral' : 'Overview · Warm Cream'}
          className="w-full text-on-surface pb-10 lg:pb-14"
        >
          {/* Top Hero Picture (Engineering Workbench) */}
          {(() => {
            const isFitFocus = heroFraming.fit === 'contain';
            const heroFocusZoom = Math.max(1, heroFraming.zoom);

            const startHeroDrag = (e: React.PointerEvent<HTMLElement>) => {
              if (!adjustingHero || !isOwnerUnlocked) return;
              if ((e.target as HTMLElement).closest('[data-hero-controls="true"]')) return;
              const rect = e.currentTarget.getBoundingClientRect();
              e.currentTarget.setPointerCapture(e.pointerId);
              heroDragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                startPosX: heroFraming.posX,
                startPosY: heroFraming.posY,
                width: Math.max(1, rect.width),
                height: Math.max(1, rect.height),
              };
            };

            const moveHeroDrag = (e: React.PointerEvent<HTMLElement>) => {
              if (!heroDragRef.current || !adjustingHero) return;
              const dx = e.clientX - heroDragRef.current.startX;
              const dy = e.clientY - heroDragRef.current.startY;
              const nextX = heroDragRef.current.startPosX - (dx / heroDragRef.current.width) * 100;
              const nextY = heroDragRef.current.startPosY - (dy / heroDragRef.current.height) * 100;
              updateHeroFraming({
                posX: Math.round(Math.min(100, Math.max(0, nextX))),
                posY: Math.round(Math.min(100, Math.max(0, nextY))),
              });
            };

            const endHeroDrag = (e: React.PointerEvent<HTMLElement>) => {
              if (heroDragRef.current) {
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {
                  // Ignore if not captured
                }
                heroDragRef.current = null;
              }
            };

            const cancelHeroDrag = () => {
              heroDragRef.current = null;
            };

            const hasHeroCustomization =
              heroImage !== HERO_BANNER_IMAGE ||
              heroFraming.heightPx !== DEFAULT_HERO_FRAMING.heightPx ||
              heroFraming.zoom !== DEFAULT_HERO_FRAMING.zoom ||
              heroFraming.posX !== DEFAULT_HERO_FRAMING.posX ||
              heroFraming.posY !== DEFAULT_HERO_FRAMING.posY ||
              heroFraming.fit !== DEFAULT_HERO_FRAMING.fit ||
              heroFraming.align !== DEFAULT_HERO_FRAMING.align ||
              heroFraming.showHeroText !== DEFAULT_HERO_FRAMING.showHeroText ||
              heroFraming.heroTitle !== DEFAULT_HERO_FRAMING.heroTitle ||
              heroFraming.heroSubtitle !== DEFAULT_HERO_FRAMING.heroSubtitle;

            const justifyHeroClass = heroFraming.showHeroText
              ? 'justify-between'
              : heroFraming.align === 'left'
                ? 'justify-start'
                : heroFraming.align === 'right'
                  ? 'justify-end'
                  : 'justify-center';

            const photoOrderClass = heroFraming.showHeroText
              ? heroFraming.align === 'left'
                ? 'lg:order-1'
                : 'lg:order-2'
              : '';

            const textOrderClass = heroFraming.align === 'left' ? 'lg:order-2' : 'lg:order-1';

            return (
              <section
                aria-label="Picture of Me and My Works"
                style={
                  isFitFocus
                    ? { minHeight: `${Math.max(320, heroFraming.heightPx + 112)}px` }
                    : { height: `${heroFraming.heightPx}px` }
                }
                onPointerDown={!isFitFocus ? startHeroDrag : undefined}
                onPointerMove={!isFitFocus ? moveHeroDrag : undefined}
                onPointerUp={!isFitFocus ? endHeroDrag : undefined}
                onPointerCancel={!isFitFocus ? cancelHeroDrag : undefined}
                className={`w-full relative overflow-hidden ${
                  !isFitFocus && adjustingHero ? 'cursor-grab active:cursor-grabbing touch-none select-none' : ''
                }`}
              >
                <HeroAtmosphereBackdrop isNight={isNight} />

                {isFitFocus ? (
                  <div
                    className={`relative z-10 max-w-7xl mx-auto px-page-margin md:pl-24 ${
                      isOwnerUnlocked ? 'pt-16 lg:pt-16' : 'pt-8 lg:pt-10'
                    } pb-24 lg:pb-28 flex flex-col lg:flex-row items-center gap-8 lg:gap-12 ${justifyHeroClass}`}
                  >
                    <div
                      onPointerDown={startHeroDrag}
                      onPointerMove={moveHeroDrag}
                      onPointerUp={endHeroDrag}
                      onPointerCancel={cancelHeroDrag}
                      style={{ transform: `translateY(${heroImgDrift}px)` }}
                      className={`relative inline-flex items-center justify-center overflow-hidden rounded-2xl transition-transform duration-150 ease-out ${photoOrderClass} ${
                        heroFraming.showHeroText ? 'max-w-full lg:max-w-[54%]' : 'max-w-full'
                      } ${
                        isNight
                          ? 'border border-white/25 shadow-[0_24px_65px_rgba(0,0,0,0.65),0_0_48px_rgba(125,211,252,0.24)]'
                          : 'border-2 border-white/90 shadow-[0_24px_55px_rgba(0,48,135,0.16),0_0_44px_rgba(255,255,255,0.75)]'
                      } ${
                        adjustingHero
                          ? 'cursor-grab active:cursor-grabbing touch-none select-none ring-2 ring-secondary ring-offset-2 ring-offset-transparent'
                          : ''
                      }`}
                    >
                      <ResilientImage
                        src={heroImage}
                        alt="Me working at my engineering desk with robotics prototypes and notebooks"
                        fallbackLabel="MENATALLA ZAKY Engineering Workbench"
                        style={{
                          maxHeight: `${heroFraming.heightPx}px`,
                          width: 'auto',
                          height: 'auto',
                          transformOrigin: `${heroFraming.posX}% ${heroFraming.posY}%`,
                          transform: `scale(${heroFocusZoom})`,
                        }}
                        className="block max-w-full object-contain transition-transform duration-150 ease-out pointer-events-none select-none"
                      />
                    </div>

                    {heroFraming.showHeroText && (
                      <div className={`flex-1 min-w-0 flex flex-col gap-3 text-left ${textOrderClass}`}>
                        {profile.jobTitle && (
                          <span
                            className={`font-label text-label-sm uppercase tracking-[0.16em] ${
                              isNight ? 'text-[#93C5FD]' : 'text-[#004785]'
                            }`}
                          >
                            {profile.jobTitle}
                          </span>
                        )}
                        <h2
                          className={`font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-balance ${
                            isNight
                              ? 'text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.6)]'
                              : 'text-[#00105B] drop-shadow-[0_2px_14px_rgba(255,255,255,0.92)]'
                          }`}
                        >
                          {heroFraming.heroTitle || 'MENATALLA ZAKY'}
                        </h2>
                        {heroFraming.heroSubtitle && (
                          <p
                            className={`font-body text-base sm:text-lg lg:text-xl max-w-xl leading-relaxed text-pretty ${
                              isNight ? 'text-[#DCE8FF]' : 'text-[#1E3A6D]'
                            }`}
                          >
                            {heroFraming.heroSubtitle}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <ResilientImage
                      src={heroImage}
                      alt="Me working at my engineering desk with robotics prototypes and notebooks"
                      fallbackLabel="MENATALLA ZAKY Engineering Workbench"
                      style={{
                        objectFit: 'cover',
                        objectPosition: `${heroFraming.posX}% ${heroFraming.posY}%`,
                        transformOrigin: `${heroFraming.posX}% ${heroFraming.posY}%`,
                        transform: `translateY(${heroImgDrift}px) scale(${heroFocusZoom})`,
                      }}
                      className="w-full h-full object-cover transition-transform duration-150 ease-out pointer-events-none select-none relative z-0"
                    />
                    {heroFraming.showHeroText && (
                      <div
                        className={`pointer-events-none absolute inset-0 z-10 flex items-center pb-16 lg:pb-24 ${
                          heroFraming.align === 'left'
                            ? 'justify-end bg-gradient-to-l from-[#070B24]/80 via-[#070B24]/35 to-transparent'
                            : 'justify-start bg-gradient-to-r from-[#070B24]/80 via-[#070B24]/35 to-transparent'
                        }`}
                      >
                        <div className="max-w-7xl w-full mx-auto px-page-margin md:pl-24 flex flex-col gap-2">
                          <div
                            className={`max-w-xl flex flex-col gap-2 ${
                              heroFraming.align === 'left' ? 'ml-auto text-right items-end' : 'text-left items-start'
                            }`}
                          >
                            {profile.jobTitle && (
                              <span className="font-label text-label-sm uppercase tracking-[0.16em] text-[#93C5FD]">
                                {profile.jobTitle}
                              </span>
                            )}
                            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)] text-balance">
                              {heroFraming.heroTitle || 'MENATALLA ZAKY'}
                            </h2>
                            {heroFraming.heroSubtitle && (
                              <p className="font-body text-base sm:text-lg text-[#E6EEFF] leading-relaxed text-pretty">
                                {heroFraming.heroSubtitle}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {isOwnerUnlocked && (
                  <div
                    data-hero-controls="true"
                    className="absolute top-4 right-4 z-30 flex flex-col items-end gap-2 max-w-[calc(100%-2rem)]"
                  >
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-card/95 backdrop-blur-md text-on-surface hover:border-secondary hover:bg-tertiary-container shadow-lg cursor-pointer font-label text-label-sm transition-colors">
                        <span className="material-symbols-outlined text-[17px] text-secondary" aria-hidden="true">
                          photo_camera
                        </span>
                        <span>Upload Photo of Me</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const dataUrl = await resizeImageFileToDataUrl(file, 1600, 0.85);
                              setHeroImage(dataUrl);
                              setAdjustingHero(true);
                            } catch {
                              // Ignore unreadable file
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setAdjustingHero((prev) => !prev)}
                        aria-pressed={adjustingHero}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border shadow-lg font-label text-label-sm transition-colors backdrop-blur-md ${
                          adjustingHero
                            ? 'border-secondary bg-primary text-on-primary'
                            : 'border-outline-variant bg-surface-card/95 text-on-surface hover:border-secondary hover:bg-tertiary-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                          open_with
                        </span>
                        <span>{adjustingHero ? 'Done Adjusting' : 'Size & Move'}</span>
                      </button>

                      {hasHeroCustomization && (
                        <button
                          type="button"
                          onClick={() => {
                            resetHeroImage();
                            resetHeroFraming();
                          }}
                          title="Restore default banner & framing"
                          aria-label="Restore default banner & framing"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-outline-variant bg-surface-card/95 backdrop-blur-md text-on-surface hover:border-secondary hover:bg-tertiary-container shadow-lg font-label text-label-sm transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            restore
                          </span>
                          <span>Reset</span>
                        </button>
                      )}
                    </div>

                    {adjustingHero && (
                      <div className="w-80 sm:w-[340px] max-h-[75vh] overflow-y-auto p-3.5 rounded-xl border border-outline-variant bg-surface-card/95 backdrop-blur-md text-on-surface shadow-2xl flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-outline-variant">
                          <span className="font-label text-label-sm text-secondary flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              drag_pan
                            </span>
                            <span>Drag photo or slide</span>
                          </span>
                          <div className="inline-flex rounded border border-outline-variant overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateHeroFraming({ fit: 'contain' })}
                              className={`px-2 py-0.5 font-label text-[11px] ${
                                heroFraming.fit === 'contain'
                                  ? 'bg-primary text-on-primary'
                                  : 'bg-surface text-on-surface'
                              }`}
                            >
                              Fit &amp; Focus
                            </button>
                            <button
                              type="button"
                              onClick={() => updateHeroFraming({ fit: 'cover' })}
                              className={`px-2 py-0.5 font-label text-[11px] ${
                                heroFraming.fit === 'cover'
                                  ? 'bg-primary text-on-primary'
                                  : 'bg-surface text-on-surface'
                              }`}
                            >
                              Fill Width
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-[11px] text-on-surface-variant">Photo Placement</span>
                          <div className="inline-flex rounded border border-outline-variant overflow-hidden">
                            {(['left', 'center', 'right'] as const).map((pos) => (
                              <button
                                key={pos}
                                type="button"
                                onClick={() => updateHeroFraming({ align: pos })}
                                className={`px-2.5 py-0.5 font-label text-[11px] capitalize ${
                                  heroFraming.align === pos
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface text-on-surface'
                                }`}
                              >
                                {pos}
                              </button>
                            ))}
                          </div>
                        </div>

                        <label className="flex flex-col gap-1 font-label text-label-sm">
                          <span className="flex justify-between">
                            <span>Photo Height</span>
                            <span className="tabular-nums text-secondary">{heroFraming.heightPx}px</span>
                          </span>
                          <input
                            type="range"
                            min={240}
                            max={700}
                            step={10}
                            value={heroFraming.heightPx}
                            onChange={(e) => updateHeroFraming({ heightPx: Number(e.target.value) })}
                            className="w-full accent-secondary"
                          />
                        </label>

                        <label className="flex flex-col gap-1 font-label text-label-sm">
                          <span className="flex justify-between">
                            <span>Focus Zoom (Inspect Part)</span>
                            <span className="tabular-nums text-secondary">{Math.round(heroFocusZoom * 100)}%</span>
                          </span>
                          <input
                            type="range"
                            min={100}
                            max={280}
                            step={5}
                            value={Math.round(heroFocusZoom * 100)}
                            onChange={(e) => updateHeroFraming({ zoom: Number(e.target.value) / 100 })}
                            className="w-full accent-secondary"
                          />
                        </label>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="flex flex-col gap-1 font-label text-[11px]">
                            <span className="flex justify-between">
                              <span>Focus Left/Right</span>
                              <span className="tabular-nums text-secondary">{heroFraming.posX}%</span>
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={heroFraming.posX}
                              onChange={(e) => updateHeroFraming({ posX: Number(e.target.value) })}
                              className="w-full accent-secondary"
                            />
                          </label>
                          <label className="flex flex-col gap-1 font-label text-[11px]">
                            <span className="flex justify-between">
                              <span>Focus Up/Down</span>
                              <span className="tabular-nums text-secondary">{heroFraming.posY}%</span>
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={heroFraming.posY}
                              onChange={(e) => updateHeroFraming({ posY: Number(e.target.value) })}
                              className="w-full accent-secondary"
                            />
                          </label>
                        </div>

                        <div className="pt-2 border-t border-outline-variant flex flex-col gap-2">
                          <label className="flex items-center justify-between gap-2 cursor-pointer">
                            <span className="font-label text-label-sm text-on-surface">
                              Big Front Text Beside Image
                            </span>
                            <input
                              type="checkbox"
                              checked={heroFraming.showHeroText}
                              onChange={(e) => updateHeroFraming({ showHeroText: e.target.checked })}
                              className="w-4 h-4 accent-secondary rounded"
                            />
                          </label>

                          {heroFraming.showHeroText && (
                            <div className="flex flex-col gap-2 pt-1">
                              <input
                                type="text"
                                aria-label="Big front headline"
                                value={heroFraming.heroTitle}
                                onChange={(e) => updateHeroFraming({ heroTitle: e.target.value })}
                                placeholder="Big front headline..."
                                className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-xs px-2.5 py-1.5 focus:outline-none focus:border-secondary"
                              />
                              <input
                                type="text"
                                aria-label="Front subtitle"
                                value={heroFraming.heroSubtitle}
                                onChange={(e) => updateHeroFraming({ heroSubtitle: e.target.value })}
                                placeholder="Subtitle beside image..."
                                className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-xs px-2.5 py-1.5 focus:outline-none focus:border-secondary"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })()}

          {/* Summary Card */}
          <div className="max-w-7xl mx-auto px-page-margin md:pl-24 flex flex-col gap-8">
            <section
              id="hero-summary-card"
              aria-label="Introduction and University Details"
              className="relative z-10 -mt-16 lg:-mt-24 rounded-lg border border-outline-variant bg-surface-card p-6 lg:p-8 shadow-xl"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm">
                      Class of 2026
                    </span>
                    <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                      Portfolio &amp; Engineering Diary
                    </span>
                  </div>

                  <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
                    Picture of Me &amp; My Works
                  </h1>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-title text-title-md text-secondary flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        work
                      </span>
                      <span>{profile.jobTitle}</span>
                    </p>
                    {isOwnerUnlocked && (
                      <button
                        type="button"
                        onClick={() => setActiveView('admin')}
                        className="inline-flex items-center gap-1 font-label text-label-sm text-secondary hover:underline"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          edit
                        </span>
                        <span>Edit profile</span>
                      </button>
                    )}
                  </div>

                  <p className="font-body text-body-md text-on-surface-variant text-pretty whitespace-pre-line">
                    {profile.aboutMe}
                  </p>

                  {/* Profile Summary Skills */}
                  <div className="pt-2 flex flex-col gap-2">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                      Core Skills
                    </span>

                    {skills.length === 0 ? (
                      <p className="font-body text-body-md text-on-surface-variant">
                        No skills listed yet. Add skills from your Profile editor in the Admin Dashboard.
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2" aria-label="Profile skills">
                        {skills.map((skill) => (
                          <span
                            key={skill}
                            className="px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap bg-surface-container-low text-on-surface border-outline-variant"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    {profile.email && (
                      <a
                        href={`mailto:${profile.email}`}
                        className="inline-flex items-center gap-1.5 font-label text-label-lg text-secondary hover:underline"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          mail
                        </span>
                        <span>{profile.email}</span>
                      </a>
                    )}
                    {profile.phone && (
                      <a
                        href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 font-label text-label-lg text-secondary hover:underline tabular-nums"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          call
                        </span>
                        <span>{profile.phone}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => scrollToSection('uni-projects')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                    >
                      <span>Explore Works</span>
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_downward
                      </span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 lg:pt-0 lg:border-l lg:border-outline-variant lg:pl-6">
                  <div className="p-3.5 rounded bg-surface-container-low border border-outline-variant">
                    <span className="font-label text-label-sm text-on-surface-variant block">Focus</span>
                    <span className="font-title text-title-md text-on-surface">Robotics &amp; Firmware</span>
                  </div>
                  <div className="p-3.5 rounded bg-surface-container-low border border-outline-variant">
                    <span className="font-label text-label-sm text-on-surface-variant block">Diary Entries</span>
                    <span className="font-title text-title-md text-on-surface tabular-nums">
                      {entries.length} Logged Works
                    </span>
                  </div>
                  <div className="sm:col-span-2 p-3.5 rounded bg-tertiary-container border border-outline-variant flex items-center justify-between gap-3">
                    <div>
                      <span className="font-label text-label-sm text-on-tertiary-container block">
                        University &amp; Lab
                      </span>
                      <span className="font-title text-title-md text-on-tertiary-container">
                        Faculty of Engineering · Mechatronics Lab
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => scrollToSection('filters-bar')}
                      aria-label="Scroll to filters"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-card text-secondary hover:bg-secondary hover:text-on-secondary transition-colors shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_downward
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* FILTER BAR */}
            <section
              id="filters-bar"
              aria-label="Filter projects and diary entries"
              className="p-5 rounded-md border border-outline-variant bg-surface-card flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filter">
                  {sectionButtons.map((btn) => {
                    const active = sectionFilter === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSectionFilter(btn.id)}
                        className={`px-4 py-1.5 rounded-full font-label text-label-lg whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container'
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Filter by state"
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    className="rounded border border-outline-variant bg-surface text-on-surface font-label text-label-lg py-1.5 pl-3 pr-8 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  >
                    <option value="all">All Stages</option>
                    {ENTRY_STATE_OPTIONS.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by period"
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value)}
                    className="rounded border border-outline-variant bg-surface text-on-surface font-label text-label-lg py-1.5 pl-3 pr-8 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  >
                    <option value="all">All Periods</option>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                  </select>

                  <select
                    aria-label="Filter by minimum star rating"
                    value={ratingFilter}
                    onChange={(e) => setRatingFilter(parseFloat(e.target.value || '0'))}
                    className="rounded border border-outline-variant bg-surface text-on-surface font-label text-label-lg py-1.5 pl-3 pr-8 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                  >
                    <option value={0}>All Ratings</option>
                    <option value={4.5}>4.5+ Stars</option>
                    <option value={4.0}>4.0+ Stars</option>
                  </select>

                  <div className="relative">
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search title or note..."
                      className="rounded border border-outline-variant bg-surface text-on-surface placeholder:text-on-surface-variant font-body text-body-md pl-9 pr-3 py-1.5 w-48 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Smooth Scroll-Linked Spacer */}
        {sectionFilter === 'all' && <div aria-hidden="true" className="w-full h-12" />}

        {/* BAND 1: UNI PROJECTS (Midnight Navy Theme) */}
        {(sectionFilter === 'all' || sectionFilter === 'uni') && (
          <section
            id="uni-projects"
            data-band-theme="navy"
            data-band-hex={sectionColors.uni}
            data-galaxy-type="barred-spiral"
            data-band-title={isNight ? 'Uni Projects · Barred Spiral' : 'Uni Projects · Midnight Navy'}
            className="w-full py-14 lg:py-20 min-h-[70vh] flex flex-col justify-center"
            style={{ color: scrollPalette.ink }}
          >
            <div className="max-w-7xl mx-auto px-page-margin md:pl-24 w-full flex flex-col gap-6">
              <div
                className="flex items-center justify-between gap-4 border-b-2 pb-3"
                style={{ borderColor: scrollPalette.border }}
              >
                <div>
                  <span
                    className="font-label text-label-sm uppercase tracking-wider block"
                    style={{ color: scrollPalette.kicker }}
                  >
                    01 · Academic Builds
                  </span>
                  <h2 className="font-headline text-headline-lg" style={{ color: scrollPalette.ink }}>
                    Uni Projects
                  </h2>
                </div>
                <span
                  className="px-3 py-1 rounded-full font-label text-label-sm tabular-nums"
                  style={{ backgroundColor: scrollPalette.pillBg, color: scrollPalette.pillInk }}
                >
                  {buckets.uni.length} {buckets.uni.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div className="flex flex-col lg:flex-row items-start gap-6">
                <div className="flex-1 min-w-0 w-full folio-left-scroll folio-scroll-y max-h-[560px] overflow-y-auto pl-4 pr-1 py-2">
                  {buckets.uni.length === 0 ? (
                    <div className="p-8 rounded-md border border-tertiary/40 bg-primary text-primary-container text-center">
                      No university projects match your current filters.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                      {buckets.uni.map((item) => (
                        <ProjectCard key={item.id} item={item} onSelect={setActiveDetailId} />
                      ))}
                    </div>
                  )}
                </div>

                <aside className="w-40 shrink-0 rounded-lg border border-tertiary bg-primary p-2 flex flex-col gap-1.5 self-end lg:self-start">
                  <PixelSprite
                    companionKey="uni"
                    className="w-full aspect-square border border-tertiary/40 bg-surface"
                  />
                  <span className="font-label text-label-sm text-tertiary text-center block">
                    {PIXEL_ART_COMPANIONS.uni.caption}
                  </span>
                </aside>
              </div>
            </div>
          </section>
        )}

        {/* Smooth Scroll-Linked Spacer */}
        {sectionFilter === 'all' && <div aria-hidden="true" className="w-full h-12" />}

        {/* BAND 2: PERSONAL PROJECTS (Soft Lavender Theme) */}
        {(sectionFilter === 'all' || sectionFilter === 'personal') && (
          <section
            id="personal-projects"
            data-band-theme="lavender"
            data-band-hex={sectionColors.personal}
            data-galaxy-type="ring"
            data-band-title={isNight ? "Personal Projects · Hoag's Ring" : 'Personal Projects · Soft Lavender'}
            className="w-full py-14 lg:py-20 min-h-[70vh] flex flex-col justify-center"
            style={{ color: scrollPalette.ink }}
          >
            <div className="max-w-7xl mx-auto px-page-margin md:pl-24 w-full flex flex-col gap-6">
              <div
                className="flex items-center justify-between gap-4 border-b-2 pb-3"
                style={{ borderColor: scrollPalette.border }}
              >
                <div>
                  <span
                    className="font-label text-label-sm uppercase tracking-wider block"
                    style={{ color: scrollPalette.kicker }}
                  >
                    02 · Independent Making
                  </span>
                  <h2 className="font-headline text-headline-lg" style={{ color: scrollPalette.ink }}>
                    Personal Projects
                  </h2>
                </div>
                <span
                  className="px-3 py-1 rounded-full font-label text-label-sm tabular-nums"
                  style={{ backgroundColor: scrollPalette.pillBg, color: scrollPalette.pillInk }}
                >
                  {buckets.personal.length} {buckets.personal.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div className="flex flex-col lg:flex-row items-start gap-6">
                <div className="flex-1 min-w-0 w-full folio-left-scroll folio-scroll-y max-h-[500px] overflow-y-auto pl-4 pr-1 py-2">
                  {buckets.personal.length === 0 ? (
                    <div className="p-8 rounded-md border border-primary/30 bg-tertiary-container text-on-tertiary-container text-center">
                      No personal projects match your current filters.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                      {buckets.personal.map((item) => (
                        <ProjectCard key={item.id} item={item} onSelect={setActiveDetailId} />
                      ))}
                    </div>
                  )}
                </div>

                <aside className="w-40 shrink-0 rounded-lg border border-primary bg-tertiary p-2 flex flex-col gap-1.5 self-end lg:self-start">
                  <PixelSprite
                    companionKey="personal"
                    className="w-full aspect-square border border-primary/30 bg-surface"
                  />
                  <span className="font-label text-label-sm text-on-tertiary text-center block">
                    {PIXEL_ART_COMPANIONS.personal.caption}
                  </span>
                </aside>
              </div>
            </div>
          </section>
        )}

        {/* Smooth Scroll-Linked Spacer */}
        {sectionFilter === 'all' && <div aria-hidden="true" className="w-full h-12" />}

        {/* BAND 3: COMPETITIONS (Cobalt Blue Theme) */}
        {(sectionFilter === 'all' || sectionFilter === 'competitions') && (
          <section
            id="competitions"
            data-band-theme="cobalt"
            data-band-hex={sectionColors.competitions}
            data-galaxy-type="sombrero"
            data-band-title={isNight ? 'Competitions · Sombrero Galaxy' : 'Competitions · Cobalt Blue'}
            className="w-full py-14 lg:py-20 min-h-[70vh] flex flex-col justify-center"
            style={{ color: scrollPalette.ink }}
          >
            <div className="max-w-7xl mx-auto px-page-margin md:pl-24 w-full flex flex-col gap-6">
              <div
                className="flex items-center justify-between gap-4 border-b-2 pb-3"
                style={{ borderColor: scrollPalette.border }}
              >
                <div>
                  <span
                    className="font-label text-label-sm uppercase tracking-wider block"
                    style={{ color: scrollPalette.kicker }}
                  >
                    03 · Arenas &amp; Hackathons
                  </span>
                  <h2 className="font-headline text-headline-lg" style={{ color: scrollPalette.ink }}>
                    Competitions
                  </h2>
                </div>
                <span
                  className="px-3 py-1 rounded-full font-label text-label-sm tabular-nums"
                  style={{ backgroundColor: scrollPalette.pillBg, color: scrollPalette.pillInk }}
                >
                  {buckets.competitions.length} {buckets.competitions.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div className="flex flex-col lg:flex-row items-start gap-6">
                <div className="flex-1 min-w-0 w-full folio-left-scroll folio-scroll-y max-h-[460px] overflow-y-auto pl-4 pr-1 py-2">
                  {buckets.competitions.length === 0 ? (
                    <div className="p-8 rounded-md border border-surface/40 bg-secondary text-secondary-container text-center">
                      No competition entries match your current filters.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                      {buckets.competitions.map((item) => (
                        <ProjectCard key={item.id} item={item} onSelect={setActiveDetailId} />
                      ))}
                    </div>
                  )}
                </div>

                <aside className="w-40 shrink-0 rounded-lg border border-surface bg-secondary p-2 flex flex-col gap-1.5 self-end lg:self-start">
                  <PixelSprite
                    companionKey="competitions"
                    className="w-full aspect-square border border-surface/40 bg-surface"
                  />
                  <span className="font-label text-label-sm text-on-secondary text-center block">
                    {PIXEL_ART_COMPANIONS.competitions.caption}
                  </span>
                </aside>
              </div>
            </div>
          </section>
        )}

        {/* Smooth Scroll-Linked Spacer */}
        {sectionFilter === 'all' && <div aria-hidden="true" className="w-full h-12" />}

        {/* BAND 4: CLASS EVENT & EXPERIENCE (Custom Color Band — Academic Indigo Default) */}
        {(sectionFilter === 'all' || sectionFilter === 'classEvents') && (() => {
          const classEventsHex = sectionColors.classEvents || DEFAULT_BUILTIN_SECTION_COLORS.classEvents;
          const classEventsPalette = buildBandPaletteFromHex(classEventsHex, isNight);
          return (
            <section
              id="class-events-section"
              data-band-theme="navy"
              data-band-hex={classEventsHex}
              data-galaxy-type="sombrero"
              data-band-title={
                isNight ? 'Class Event & Experience · Celestial Seminar' : 'Class Event & Experience · Academic Indigo'
              }
              className="w-full py-14 lg:py-20 min-h-[65vh] flex flex-col justify-center"
              style={{ color: scrollPalette.ink }}
            >
              <div className="max-w-7xl mx-auto px-page-margin md:pl-24 w-full flex flex-col gap-6">
                <div
                  className="flex items-center justify-between gap-4 border-b-2 pb-3"
                  style={{ borderColor: scrollPalette.border }}
                >
                  <div>
                    <span
                      className="font-label text-label-sm uppercase tracking-wider block"
                      style={{ color: scrollPalette.kicker }}
                    >
                      04 · Seminars, Workshops &amp; Moments
                    </span>
                    <h2 className="font-headline text-headline-lg" style={{ color: scrollPalette.ink }}>
                      Class Event &amp; Experience
                    </h2>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full font-label text-label-sm tabular-nums"
                    style={{ backgroundColor: scrollPalette.pillBg, color: scrollPalette.pillInk }}
                  >
                    {buckets.classEvents.length} {buckets.classEvents.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                <div className="flex flex-col lg:flex-row items-start gap-6">
                  <div className="flex-1 min-w-0 w-full folio-left-scroll folio-scroll-y max-h-[520px] overflow-y-auto pl-4 pr-1 py-2">
                    {buckets.classEvents.length === 0 ? (
                      <div className="p-8 rounded-md border border-outline-variant bg-surface-card text-on-surface-variant text-center">
                        No class event or experience entries match your current filters.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                        {buckets.classEvents.map((item) => (
                          <ProjectCard key={item.id} item={item} onSelect={setActiveDetailId} />
                        ))}
                      </div>
                    )}
                  </div>

                  <aside
                    className="w-40 shrink-0 rounded-lg border p-2 flex flex-col gap-1.5 self-end lg:self-start"
                    style={{
                      borderColor: classEventsPalette.border,
                      backgroundColor: isNight ? 'rgba(11, 16, 46, 0.85)' : classEventsPalette.bg,
                    }}
                  >
                    <PixelSprite
                      companionKey="classEvents"
                      className="w-full aspect-square border border-outline-variant bg-surface-card"
                    />
                    <span
                      className="font-label text-label-sm text-center block"
                      style={{ color: isNight ? '#E0E7FF' : classEventsPalette.ink }}
                    >
                      {PIXEL_ART_COMPANIONS.classEvents.caption}
                    </span>
                  </aside>
                </div>
              </div>
            </section>
          );
        })()}

        {/* Smooth Scroll-Linked Spacer */}
        {sectionFilter === 'all' && <div aria-hidden="true" className="w-full h-12" />}

        {/* BAND 5: MOTORBIKE (Custom Color Band — Cruiser Crimson Default) */}
        {(sectionFilter === 'all' || sectionFilter === 'experience' || sectionFilter === 'motorbike') && (() => {
          const motorbikeHex = sectionColors.motorbike || DEFAULT_BUILTIN_SECTION_COLORS.motorbike;
          const motorbikePalette = buildBandPaletteFromHex(motorbikeHex, isNight);
          return (
            <section
              id="motorbike-section"
              data-band-theme="navy"
              data-band-hex={motorbikeHex}
              data-galaxy-type="interacting"
              data-band-title={isNight ? 'Motorbike · Twin Galaxies' : 'Motorbike · Cruiser Crimson'}
              className="w-full py-14 lg:py-20 min-h-[65vh] flex flex-col justify-center"
              style={{ color: scrollPalette.ink }}
            >
              <div className="max-w-7xl mx-auto px-page-margin md:pl-24 w-full flex flex-col gap-6">
                <div
                  className="flex items-center justify-between gap-4 border-b-2 pb-3"
                  style={{ borderColor: scrollPalette.border }}
                >
                  <div>
                    <span
                      className="font-label text-label-sm uppercase tracking-wider block"
                      style={{ color: scrollPalette.kicker }}
                    >
                      05 · On Two Wheels
                    </span>
                    <h2 className="font-headline text-headline-lg" style={{ color: scrollPalette.ink }}>
                      Motorbike
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden sm:inline font-label text-label-sm" style={{ color: scrollPalette.kicker }}>
                      Scroll horizontally →
                    </span>
                    <span
                      className="px-3 py-1 rounded-full font-label text-label-sm tabular-nums"
                      style={{ backgroundColor: scrollPalette.pillBg, color: scrollPalette.pillInk }}
                    >
                      {buckets.motorbike.length} {buckets.motorbike.length === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row items-start gap-6">
                  <div className="flex-1 min-w-0 w-full folio-scroll-x flex gap-6 overflow-x-auto pb-4 snap-x">
                    {buckets.motorbike.length === 0 ? (
                      <div className="w-full p-8 rounded-md border border-outline-variant bg-surface-card text-on-surface-variant text-center">
                        No motorbike logs match your current filters.
                      </div>
                    ) : (
                      buckets.motorbike.map((item) => (
                        <ProjectCard key={item.id} item={item} isHorizontal onSelect={setActiveDetailId} />
                      ))
                    )}
                  </div>
                  <aside
                    className="w-40 shrink-0 rounded-lg border p-2 flex flex-col gap-1.5 self-end lg:self-start"
                    style={{
                      borderColor: motorbikePalette.border,
                      backgroundColor: isNight ? 'rgba(11, 16, 46, 0.85)' : motorbikePalette.bg,
                    }}
                  >
                    <PixelSprite
                      companionKey="motorbike"
                      className="w-full aspect-square border border-outline-variant bg-surface-card"
                    />
                    <span
                      className="font-label text-label-sm text-center block"
                      style={{ color: isNight ? '#E0E7FF' : motorbikePalette.ink }}
                    >
                      {PIXEL_ART_COMPANIONS.motorbike.caption}
                    </span>
                  </aside>
                </div>
              </div>
            </section>
          );
        })()}

        {/* Smooth Scroll-Linked Spacer */}
        {(sectionFilter === 'all' || sectionFilter === 'experience') && (
          <div aria-hidden="true" className="w-full h-12" />
        )}

        {/* BAND 5: ARCHERY (Custom Color Band — Forest Emerald Default) */}
        {(sectionFilter === 'all' || sectionFilter === 'experience' || sectionFilter === 'archery') && (() => {
          const archeryHex = sectionColors.archery || DEFAULT_BUILTIN_SECTION_COLORS.archery;
          const archeryPalette = buildBandPaletteFromHex(archeryHex, isNight);
          return (
            <section
              id="archery-section"
              data-band-theme="navy"
              data-band-hex={archeryHex}
              data-galaxy-type="pinwheel"
              data-band-title={isNight ? 'Archery · Pinwheel Galaxy' : 'Archery · Recurve Emerald'}
              className="w-full py-14 lg:py-20 min-h-[65vh] flex flex-col justify-center"
              style={{ color: scrollPalette.ink }}
            >
              <div className="max-w-7xl mx-auto px-page-margin md:pl-24 w-full flex flex-col gap-6">
                <div
                  className="flex items-center justify-between gap-4 border-b-2 pb-3"
                  style={{ borderColor: scrollPalette.border }}
                >
                  <div>
                    <span
                      className="font-label text-label-sm uppercase tracking-wider block"
                      style={{ color: scrollPalette.kicker }}
                    >
                      06 · Recurve Range
                    </span>
                    <h2 className="font-headline text-headline-lg" style={{ color: scrollPalette.ink }}>
                      Archery
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden sm:inline font-label text-label-sm" style={{ color: scrollPalette.kicker }}>
                      Scroll horizontally →
                    </span>
                    <span
                      className="px-3 py-1 rounded-full font-label text-label-sm tabular-nums"
                      style={{ backgroundColor: scrollPalette.pillBg, color: scrollPalette.pillInk }}
                    >
                      {buckets.archery.length} {buckets.archery.length === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row items-start gap-6">
                  <div className="flex-1 min-w-0 w-full folio-scroll-x flex gap-6 overflow-x-auto pb-4 snap-x">
                    {buckets.archery.length === 0 ? (
                      <div className="w-full p-8 rounded-md border border-outline-variant bg-surface-card text-on-surface-variant text-center">
                        No archery logs match your current filters.
                      </div>
                    ) : (
                      buckets.archery.map((item) => (
                        <ProjectCard key={item.id} item={item} isHorizontal onSelect={setActiveDetailId} />
                      ))
                    )}
                  </div>
                  <aside
                    className="w-40 shrink-0 rounded-lg border p-2 flex flex-col gap-1.5 self-end lg:self-start"
                    style={{
                      borderColor: archeryPalette.border,
                      backgroundColor: isNight ? 'rgba(11, 16, 46, 0.85)' : archeryPalette.bg,
                    }}
                  >
                    <PixelSprite
                      companionKey="archery"
                      className="w-full aspect-square border border-outline-variant bg-surface-card"
                    />
                    <span
                      className="font-label text-label-sm text-center block"
                      style={{ color: isNight ? '#E0E7FF' : archeryPalette.ink }}
                    >
                      {PIXEL_ART_COMPANIONS.archery.caption}
                    </span>
                  </aside>
                </div>
              </div>
            </section>
          );
        })()}

        {/* DYNAMIC CUSTOM SECTIONS */}
        {customSections.map((sec, idx) => {
          if (sectionFilter !== 'all' && sectionFilter !== sec.id) return null;
          const secEntries = filteredEntries.filter((e) => e.section === sec.id);
          const secPalette = buildBandPaletteFromHex(sec.colorHex, isNight);
          const stickerInfo = PIXEL_ART_COMPANIONS[sec.stickerKey] || PIXEL_ART_COMPANIONS.personal;
          const customGalaxies = ['pinwheel', 'grand-spiral', 'ring', 'barred-spiral', 'sombrero', 'interacting'] as const;
          const galaxyType = customGalaxies[idx % customGalaxies.length];

          return (
            <div key={sec.id}>
              {sectionFilter === 'all' && <div aria-hidden="true" className="w-full h-12" />}
              <section
                id={`custom-section-${sec.id}`}
                data-band-theme="navy"
                data-band-hex={sec.colorHex}
                data-galaxy-type={galaxyType}
                data-band-title={`${sec.title}`}
                className="w-full py-14 lg:py-20 min-h-[65vh] flex flex-col justify-center"
                style={{ color: scrollPalette.ink }}
              >
                <div className="max-w-7xl mx-auto px-page-margin md:pl-24 w-full flex flex-col gap-6">
                  <div
                    className="flex items-center justify-between gap-4 border-b-2 pb-3"
                    style={{ borderColor: scrollPalette.border }}
                  >
                    <div>
                      <span
                        className="font-label text-label-sm uppercase tracking-wider block"
                        style={{ color: scrollPalette.kicker }}
                      >
                        {sec.subtitle}
                      </span>
                      <h2 className="font-headline text-headline-lg" style={{ color: scrollPalette.ink }}>
                        {sec.title}
                      </h2>
                    </div>
                    <span
                      className="px-3 py-1 rounded-full font-label text-label-sm tabular-nums"
                      style={{ backgroundColor: scrollPalette.pillBg, color: scrollPalette.pillInk }}
                    >
                      {secEntries.length} {secEntries.length === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>

                  <div className="flex flex-col lg:flex-row items-start gap-6">
                    {sec.layout === 'horizontal' ? (
                      <div className="flex-1 min-w-0 w-full folio-scroll-x flex gap-6 overflow-x-auto pb-4 snap-x">
                        {secEntries.length === 0 ? (
                          <div className="w-full p-8 rounded-md border border-outline-variant bg-surface-card text-on-surface-variant text-center">
                            No entries in {sec.title} yet. Add one from the Admin Dashboard!
                          </div>
                        ) : (
                          secEntries.map((item) => (
                            <ProjectCard key={item.id} item={item} isHorizontal onSelect={setActiveDetailId} />
                          ))
                        )}
                      </div>
                    ) : (
                      <div className="flex-1 min-w-0 w-full folio-left-scroll folio-scroll-y max-h-[560px] overflow-y-auto pl-4 pr-1 py-2">
                        {secEntries.length === 0 ? (
                          <div className="p-8 rounded-md border border-outline-variant bg-surface-card text-on-surface-variant text-center">
                            No entries in {sec.title} yet. Add one from the Admin Dashboard!
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                            {secEntries.map((item) => (
                              <ProjectCard key={item.id} item={item} onSelect={setActiveDetailId} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <aside
                      className="w-40 shrink-0 rounded-lg border p-2 flex flex-col gap-1.5 self-end lg:self-start"
                      style={{
                        borderColor: secPalette.border,
                        backgroundColor: isNight ? 'rgba(11, 16, 46, 0.85)' : secPalette.bg,
                      }}
                    >
                      <PixelSprite
                        companionKey={sec.stickerKey}
                        customSrc={sec.customStickerDataUrl}
                        customLabel={sec.customStickerLabel || sec.title}
                        className="w-full aspect-square border border-outline-variant bg-surface"
                      />
                      <span
                        className="font-label text-label-sm text-center block"
                        style={{ color: isNight ? '#E0E7FF' : secPalette.ink }}
                      >
                        {sec.customStickerDataUrl ? sec.customStickerLabel || sec.title : stickerInfo.caption}
                      </span>
                    </aside>
                  </div>
                </div>
              </section>
            </div>
          );
        })}
      </main>

      {/* Friendly Personal Footer */}
      <footer className="border-t border-outline-variant bg-surface-container-low mt-8">
        <div className="max-w-7xl mx-auto px-page-margin md:pl-24 pt-8 pb-24 md:pb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="font-body text-body-md text-on-surface text-pretty">
            Thanks so much for stopping by my little corner of the internet — I hope something here sparks an idea or
            brings a smile to your day!
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-label text-label-sm text-secondary">
              Wishing you a wonderful week ahead — feel free to leave a friendly note anytime.
            </p>
            {swState.statusMessage && (
              <span className="font-label text-label-sm text-primary">
                {swState.statusMessage}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                if (swState.updateAvailable) {
                  void applyAppUpdate();
                } else {
                  void checkForAppUpdate();
                }
              }}
              disabled={swState.checking}
              title={
                swState.updateAvailable
                  ? 'Apply ready app update'
                  : 'Check for latest Android & web app updates'
              }
              aria-label={
                swState.updateAvailable ? 'Update App Now' : 'Check Updates'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-outline-variant bg-surface text-on-surface-variant hover:text-on-surface hover:border-secondary font-label text-label-sm opacity-80 hover:opacity-100 transition-all disabled:opacity-50"
            >
              <span
                className={`material-symbols-outlined text-[15px] ${swState.checking ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                {swState.updateAvailable ? 'system_update' : 'refresh'}
              </span>
              <span>
                {swState.checking
                  ? 'Checking...'
                  : swState.updateAvailable
                    ? 'Update Ready'
                    : 'Check Updates'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              title={isOwnerUnlocked ? 'Open Admin Window' : 'Owner Sign In / Admin Window'}
              aria-label={isOwnerUnlocked ? 'Open Admin Window' : 'Owner Sign In / Admin Window'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-outline-variant bg-surface text-on-surface-variant hover:text-on-surface hover:border-secondary font-label text-label-sm opacity-75 hover:opacity-100 transition-all"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {isOwnerUnlocked ? 'dashboard' : 'lock'}
              </span>
              <span>{isOwnerUnlocked ? 'Admin Window' : 'Owner'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Card Detail Modal */}
      <DetailModal
        entry={activeEntry}
        onClose={() => setActiveDetailId(null)}
        onOpenOwnerEdit={(entryId) => {
          setOwnerPreselectId(entryId);
          setOwnerModalOpen(true);
        }}
      />

      {/* Owner Media Access Modal */}
      <OwnerStudioModal
        isOpen={ownerModalOpen}
        preselectId={ownerPreselectId}
        onClose={() => setOwnerModalOpen(false)}
        onOpenFullDashboard={() => setActiveView('admin')}
      />
    </div>
  );
}
