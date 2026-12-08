interface StarRatingProps {
  rating: number;
}

export function StarRating({ rating }: StarRatingProps) {
  const full = Math.floor(rating);
  return (
    <span className="inline-flex items-center text-secondary" aria-hidden="true">
      {Array.from({ length: 5 }, (_, idx) => {
        const filled = idx < full;
        return (
          <span
            key={idx}
            className="material-symbols-outlined text-[16px]"
            style={{ fontVariationSettings: `'FILL' ${filled ? 1 : 0}` }}
          >
            star
          </span>
        );
      })}
    </span>
  );
}
