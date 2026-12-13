import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { safeUrl, withBase } from '../utils/media';

interface ResilientImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel = 'Holy Heart Christian Academy',
  priority = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = safeUrl(src);

  if (!validSrc || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#f6f0ed] to-[#efe3df] text-[#880a27]/70 p-4 text-center">
        <ImageOff className="w-6 h-6 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide text-[#6f6869]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={withBase(validSrc)}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
