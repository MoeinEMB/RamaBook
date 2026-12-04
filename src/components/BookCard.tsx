import type { BookCondition, BookListing } from '../types/book';
import { formatTomanPrice } from '../utils/formatters';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: BookListing;
  onSelect: (book: BookListing) => void;
}

const CONDITION_STYLES: Record<BookCondition, string> = {
  'نو': 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  'در حد نو': 'bg-blue-50 text-blue-800 border-blue-200/80',
  'خط‌خورده': 'bg-amber-50 text-amber-800 border-amber-200/80',
};

export function BookCard({ book, onSelect }: BookCardProps) {
  const formattedPrice = formatTomanPrice(book.price, book.isFreeOrExchange);

  return (
    <button
      type="button"
      onClick={() => onSelect(book)}
      className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white text-right transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
    >
      <div className="aspect-[5/4] w-full overflow-hidden border-b border-slate-100 bg-slate-100">
        <BookCover
          title={book.title}
          author={book.author}
          major={book.major}
          coverImage={book.coverImage}
          coverTone={book.coverTone}
          size="card"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[15px] font-bold leading-snug text-slate-900 line-clamp-2 group-hover:text-blue-700 transition-colors">
          {book.title}
        </h3>

        <p className="mt-1 text-xs text-slate-500 line-clamp-1">{book.author}</p>

        <div className="mt-3 mb-4 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
            {book.major}
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
              CONDITION_STYLES[book.condition] ??
              'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            {book.condition}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <span
            className={`text-sm font-bold tabular-nums ${
              book.isFreeOrExchange ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {formattedPrice}
          </span>
          <span className="text-[11px] text-slate-400 whitespace-nowrap">{book.postedAt}</span>
        </div>
      </div>
    </button>
  );
}
