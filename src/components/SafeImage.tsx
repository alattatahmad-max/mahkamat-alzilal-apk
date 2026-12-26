import React, { useState } from 'react';
import { Scale } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#37327C] via-[#203563] to-[#13294B] text-[#38BDF8]/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Scale className="h-10 w-10 mb-2 opacity-60" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-xs text-[#CE9FFD]/70 px-4 text-center">{fallbackLabel}</span>
        )}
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
};
