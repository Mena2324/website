interface StarRatingProps {
  rating: number;
}

export function StarRating({ rating }: StarRatingProps) {
  return (
    <span className="inline-flex items-center text-secondary" aria-hidden="true">
      {Array.from({ length: 5 }, (_, idx) => {
        const diff = rating - idx;
        const isFull = diff >= 0.85;
        const isHalf = !isFull && diff >= 0.35;
        return (
          <span
            key={idx}
            className="material-symbols-outlined text-[16px]"
            style={{ fontVariationSettings: `'FILL' ${isFull || isHalf ? 1 : 0}` }}
          >
            {isHalf ? 'star_half' : 'star'}
          </span>
        );
      })}
    </span>
  );
}

interface StarRatingInputProps {
  id?: string;
  value: number;
  onChange: (nextRating: number) => void;
}

export function StarRatingInput({ id, value, onChange }: StarRatingInputProps) {
  const safeValue = Math.min(5, Math.max(0.5, Math.round(value * 2) / 2));

  const handleStarClick = (starNumber: number) => {
    if (safeValue === starNumber) {
      onChange(Math.max(0.5, starNumber - 0.5));
    } else {
      onChange(starNumber);
    }
  };

  return (
    <div id={id} className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex items-center gap-0.5" role="group" aria-label="Select rating from 0.5 to 5 stars">
        {[1, 2, 3, 4, 5].map((starNumber) => {
          const diff = safeValue - (starNumber - 1);
          const isFull = diff >= 0.85;
          const isHalf = !isFull && diff >= 0.35;
          return (
            <button
              key={starNumber}
              type="button"
              onClick={() => handleStarClick(starNumber)}
              aria-label={`Rate ${starNumber} star${starNumber === 1 ? '' : 's'} (click again for ${starNumber - 0.5})`}
              title={`Click for ${starNumber}.0 (click again for ${(starNumber - 0.5).toFixed(1)})`}
              className="p-0.5 rounded hover:bg-tertiary-container text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-transform active:scale-95"
            >
              <span
                className="material-symbols-outlined text-[24px] leading-none block"
                style={{ fontVariationSettings: `'FILL' ${isFull || isHalf ? 1 : 0}` }}
              >
                {isHalf ? 'star_half' : 'star'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(0.5, Math.round((safeValue - 0.5) * 2) / 2))}
          disabled={safeValue <= 0.5}
          aria-label="Decrease rating by 0.5"
          className="px-2 py-0.5 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container disabled:opacity-40 font-label text-label-sm"
        >
          -0.5
        </button>
        <span className="px-2.5 py-0.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums min-w-[60px] text-center">
          {safeValue.toFixed(1)} / 5
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(5, Math.round((safeValue + 0.5) * 2) / 2))}
          disabled={safeValue >= 5}
          aria-label="Increase rating by 0.5"
          className="px-2 py-0.5 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container disabled:opacity-40 font-label text-label-sm"
        >
          +0.5
        </button>
      </div>
    </div>
  );
}
