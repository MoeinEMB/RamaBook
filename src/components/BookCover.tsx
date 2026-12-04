import { useState } from 'react';
import { BookMarked } from 'lucide-react';
import type { CoverTone } from '../types/book';

interface BookCoverProps {
  title: string;
  author: string;
  major: string;
  coverImage: string | null;
  coverTone?: CoverTone;
  size?: 'card' | 'modal';
}

const TONE_STYLES: Record<
  CoverTone,
  {
    surface: string;
    spine: string;
    accent: string;
    text: string;
    subtext: string;
  }
> = {
  navy: {
    surface: 'from-[#1E293B] to-[#0F172A]',
    spine: 'bg-[#090F1A]/50 border-white/10',
    accent: 'text-sky-200/80',
    text: 'text-white',
    subtext: 'text-slate-300',
  },
  teal: {
    surface: 'from-[#134E4A] to-[#0F3D3A]',
    spine: 'bg-[#082A27]/50 border-white/10',
    accent: 'text-teal-200/80',
    text: 'text-white',
    subtext: 'text-teal-100/80',
  },
  slate: {
    surface: 'from-[#334155] to-[#1E293B]',
    spine: 'bg-[#0F172A]/45 border-white/10',
    accent: 'text-slate-300',
    text: 'text-white',
    subtext: 'text-slate-300/90',
  },
  terracotta: {
    surface: 'from-[#7C2D12] to-[#57200D]',
    spine: 'bg-[#3B1306]/50 border-white/10',
    accent: 'text-orange-200/85',
    text: 'text-white',
    subtext: 'text-orange-100/80',
  },
  olive: {
    surface: 'from-[#3F4E3A] to-[#2C3728]',
    spine: 'bg-[#1D251A]/50 border-white/10',
    accent: 'text-stone-200/80',
    text: 'text-white',
    subtext: 'text-stone-200/85',
  },
  burgundy: {
    surface: 'from-[#581C2F] to-[#3E1321]',
    spine: 'bg-[#290B15]/50 border-white/10',
    accent: 'text-rose-200/80',
    text: 'text-white',
    subtext: 'text-rose-100/80',
  },
};

export function BookCover({
  title,
  author,
  major,
  coverImage,
  coverTone = 'slate',
  size = 'card',
}: BookCoverProps) {
  const [imageError, setImageError] = useState(false);
  const showPhoto = Boolean(coverImage && !imageError);
  const palette = TONE_STYLES[coverTone] ?? TONE_STYLES.slate;

  if (showPhoto) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-100">
        <img
          src={coverImage ?? ''}
          alt={`تصویر جلد کتاب ${title}`}
          referrerPolicy="no-referrer"
          loading={size === 'card' ? 'lazy' : 'eager'}
          onError={() => setImageError(true)}
          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center bg-[#ECEFF3] p-5 sm:p-6"
    >
      <div
        className={`relative flex h-full w-full max-w-[190px] flex-col justify-between overflow-hidden rounded-sm bg-gradient-to-br ${palette.surface} p-4 shadow-md`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 w-3 border-l ${palette.spine}`}
        />
        <div className="pr-2.5 flex items-center justify-between gap-2">
          <span className={`text-[10px] font-medium truncate ${palette.accent}`}>
            {major}
          </span>
          <BookMarked className={`h-3.5 w-3.5 shrink-0 ${palette.accent}`} aria-hidden="true" />
        </div>

        <div className="pr-2.5 my-auto py-2">
          <p
            className={`font-bold leading-relaxed line-clamp-3 ${palette.text} ${
              size === 'modal' ? 'text-base' : 'text-sm'
            }`}
          >
            {title}
          </p>
        </div>

        <div className="pr-2.5 border-t border-white/15 pt-2">
          <p className={`text-[11px] truncate ${palette.subtext}`}>{author}</p>
        </div>
      </div>
    </div>
  );
}
