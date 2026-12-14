import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  nameFallback: string;
  className?: string;
}

export function ImageWithFallback({
  src,
  alt,
  nameFallback,
  className = '',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE6] text-[#575652] select-none ${className}`}
        aria-label={alt}
      >
        <BookOpen className="w-8 h-8 mb-2 text-[#9F1239]/70" strokeWidth={1.5} />
        <span className="font-display text-lg font-medium text-[#141413]">
          {nameFallback}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
