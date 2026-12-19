import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface FoodImageProps {
  src?: string;
  alt: string;
  className?: string;
  accentTone?: string;
}

export function FoodImage({ src, alt, className = 'w-full h-full object-cover', accentTone }: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br ${
          accentTone || 'from-orange-50 via-amber-50 to-stone-100'
        } text-stone-700 px-4 text-center`}
      >
        <UtensilsCrossed className="w-7 h-7 text-[#ea580c]" strokeWidth={1.75} />
        <span className="text-xs font-medium text-stone-700 line-clamp-2">{alt}</span>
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
