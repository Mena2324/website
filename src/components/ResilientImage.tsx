import { useEffect, useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  style?: React.CSSProperties;
}

export function ResilientImage({ src, alt, className = '', fallbackLabel, style }: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        style={style}
        className={`flex flex-col items-center justify-center gap-2 bg-surface-container text-on-surface-variant p-4 text-center ${className}`}
      >
        <span className="material-symbols-outlined text-[28px] text-secondary" aria-hidden="true">
          image
        </span>
        <span className="font-label text-label-sm text-on-surface-variant line-clamp-2 max-w-[220px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      style={style}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
