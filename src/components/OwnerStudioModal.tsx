import React, { useEffect, useState } from 'react';
import { useFolio } from '../context/FolioContext';
import { DEFAULT_POSTER_FALLBACK } from '../data/initialEntries';
import type { EntryState, SectionId } from '../types/folio';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';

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
  const { entries, customSections, isOwnerUnlocked, unlockOwner, lockOwner, addEntry, updateEntryMedia } = useFolio();

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [targetCard, setTargetCard] = useState<string>('__new__');
  const [newTitle, setNewTitle] = useState('');
  const [newSection, setNewSection] = useState<SectionId>('uni');
  const [newPeriod, setNewPeriod] = useState('');
  const [newState, setNewState] = useState<EntryState>('Completed');
  const [posterUrl, setPosterUrl] = useState(DEFAULT_POSTER_FALLBACK);
  const [youtubeUrl, setYoutubeUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPinError(false);
    const nextTarget = preselectId || '__new__';
    setTargetCard(nextTarget);
    if (nextTarget !== '__new__') {
      const found = entries.find((e) => e.id === nextTarget);
      if (found) {
        setPosterUrl(found.poster);
        setYoutubeUrl(found.youtubeUrl || '');
      }
    } else {
      setPosterUrl(DEFAULT_POSTER_FALLBACK);
      setYoutubeUrl('');
      setNewTitle('');
      setNewPeriod('');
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
    if (nextVal === '__new__') {
      setPosterUrl(DEFAULT_POSTER_FALLBACK);
      setYoutubeUrl('');
    } else {
      const found = entries.find((e) => e.id === nextVal);
      setPosterUrl(found ? found.poster : DEFAULT_POSTER_FALLBACK);
      setYoutubeUrl(found ? found.youtubeUrl || '' : '');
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
          youtubeUrl,
          describe: 'Poster and unlisted YouTube demonstration added by owner.',
        },
        'Owner Media Access',
      );
    } else {
      updateEntryMedia(targetCard, { poster: posterUrl, youtubeUrl });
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
              <div className="p-4 rounded-md bg-tertiary-container text-on-tertiary-container">
                <p className="font-body text-body-md">
                  Enter your owner PIN to unlock poster uploads and unlisted YouTube video links.
                </p>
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
                  className="px-5 py-2 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-lg whitespace-nowrap transition-colors"
                >
                  Unlock
                </button>
              </form>
              {pinError && <p className="font-label text-label-sm text-error">Incorrect PIN. Please try again.</p>}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2 p-3 rounded bg-secondary-container text-on-secondary-container">
                <span className="font-label text-label-sm flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    verified_user
                  </span>
                  Owner session active
                </span>
                <button
                  type="button"
                  onClick={lockOwner}
                  className="font-label text-label-sm text-secondary hover:underline"
                >
                  Lock access
                </button>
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
                      value={newState}
                      onChange={(e) => setNewState(e.target.value as EntryState)}
                      className="rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2"
                    >
                      <option value="Completed">Completed</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Awarded">Awarded</option>
                      <option value="Logged">Logged</option>
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="owner-poster-url" className="font-label text-label-lg text-on-surface block mb-1">
                    Poster / Certificate Image URL or Upload
                  </label>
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
                    className="block w-full text-body-md text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-tertiary file:text-on-tertiary file:font-label file:text-label-sm hover:file:bg-tertiary-container"
                  />
                </div>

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
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg whitespace-nowrap transition-colors"
                  >
                    Save Poster &amp; Video
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
