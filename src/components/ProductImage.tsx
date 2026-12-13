import { useState } from 'react';
import { Cable, PlugZap, Smartphone } from 'lucide-react';
import type { ProductCategory } from '../types/pos';

interface ProductImageProps {
  src: string;
  alt: string;
  category: ProductCategory;
  className?: string;
}

export function ProductImage({ src, alt, category, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const FallbackIcon =
      category === 'cases' ? Smartphone : category === 'chargers' ? PlugZap : Cable;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 border border-slate-200/80 ${className}`}
        aria-label={alt}
      >
        <FallbackIcon className="w-6 h-6 text-slate-400" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-slate-100 ${className}`}
    />
  );
}
