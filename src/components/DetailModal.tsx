import React, { useEffect, useState } from 'react';
import { useFolio } from '../context/FolioContext';
import { getStateBadgeClass, parseYouTubeId } from '../data/initialEntries';
import type { FolioEntry } from '../types/folio';
import { ResilientImage } from './ResilientImage';
import { StarRating } from './StarRating';

interface DetailModalProps {
  entry: FolioEntry | null;
  onClose: () => void;
  onOpenOwnerEdit: (entryId: string) => void;
}

export function DetailModal({ entry, onClose, onOpenOwnerEdit }: DetailModalProps) {
  const { isOwnerUnlocked, addComment } = useFolio();
  const [mediaTab, setMediaTab] = useState<'poster' | 'video'>('poster');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentBody, setCommentBody] = useState('');

  useEffect(() => {
    if (entry) {
      setMediaTab('poster');
      setCommentAuthor('');
      setCommentBody('');
    }
  }, [entry?.id]);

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

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentAuthor.trim() || !commentBody.trim()) return;
    addComment(entry.id, commentAuthor, commentBody);
    setCommentAuthor('');
    setCommentBody('');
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
      <div className="w-full max-w-4xl rounded-lg border border-outline-variant bg-surface-card text-on-surface shadow-2xl overflow-hidden">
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
              <p className="font-body text-body-md text-on-surface-variant mt-1">{entry.rateNote}</p>
            </div>
          </div>

          {/* Two-Column Body: Left = Pictures/Certificate & Unlisted Video, Right = Describe / Problem / Solution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Media Column */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">
                  Pictures / Certificate &amp; Video
                </span>
                <div className="inline-flex rounded border border-outline-variant bg-surface p-0.5">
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

              {mediaTab === 'poster' ? (
                <div className="rounded-md border border-outline-variant bg-surface-container overflow-hidden">
                  <ResilientImage
                    src={entry.poster}
                    alt={`${entry.title} poster or certificate`}
                    fallbackLabel={entry.title}
                    className="w-full h-64 object-cover"
                  />
                  <div className="p-3 bg-surface-container-low flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Certificate or pic of work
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
            </div>

            {/* Right Text Column: Describe, Problem, Solution */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="p-4 rounded-md bg-surface border border-outline-variant">
                <h3 className="font-title text-title-md text-on-surface mb-1">Describe</h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">{entry.describe}</p>
              </div>
              <div className="p-4 rounded-md bg-surface border border-outline-variant">
                <h3 className="font-title text-title-md text-error mb-1 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    report_problem
                  </span>
                  <span>Problem</span>
                </h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">{entry.problem}</p>
              </div>
              <div className="p-4 rounded-md bg-tertiary-container border border-outline-variant">
                <h3 className="font-title text-title-md text-on-tertiary-container mb-1 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check_circle
                  </span>
                  <span>Solution</span>
                </h3>
                <p className="font-body text-body-md text-on-tertiary-container text-pretty">{entry.solution}</p>
              </div>
            </div>
          </div>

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
