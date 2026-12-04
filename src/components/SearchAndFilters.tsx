import { Search, X } from 'lucide-react';
import type { Major } from '../types/book';
import { ALL_MAJORS_ID, ALL_MAJORS_LABEL } from '../utils/formatters';

interface SearchAndFiltersProps {
  query: string;
  onQueryChange: (nextQuery: string) => void;
  majors: Major[];
  selectedMajorId: string;
  onSelectMajor: (majorId: string) => void;
  isLoadingMajors: boolean;
}

export function SearchAndFilters({
  query,
  onQueryChange,
  majors,
  selectedMajorId,
  onSelectMajor,
  isLoadingMajors,
}: SearchAndFiltersProps) {
  const normalizedMajors = majors.filter(
    (major) => major.id !== ALL_MAJORS_ID && major.name !== ALL_MAJORS_LABEL
  );

  return (
    <section aria-label="جستجو و فیلتر رشته" className="space-y-3.5">
      <div className="relative">
        <label htmlFor="book-search-input" className="sr-only">
          جستجو بر اساس عنوان کتاب، نویسنده یا نام درس
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
        />
        <input
          id="book-search-input"
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="جستجوی عنوان کتاب، نویسنده یا نام درس..."
          className="h-12 w-full rounded-xl border border-slate-200 bg-white pr-11 pl-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
        />
        {query.trim().length > 0 && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="پاک کردن متن جستجو"
            className="absolute left-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="فیلتر رشته‌های دانشکده"
        className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
      >
        <button
          type="button"
          onClick={() => onSelectMajor(ALL_MAJORS_ID)}
          aria-pressed={selectedMajorId === ALL_MAJORS_ID}
          className={`inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 sm:text-[13px] cursor-pointer ${
            selectedMajorId === ALL_MAJORS_ID
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          {ALL_MAJORS_LABEL}
        </button>

        {isLoadingMajors
          ? Array.from({ length: 5 }).map((_, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="h-10 w-24 shrink-0 animate-pulse rounded-lg border border-slate-200/70 bg-white"
              />
            ))
          : normalizedMajors.map((major) => {
              const isActive = selectedMajorId === major.id;
              return (
                <button
                  key={major.id}
                  type="button"
                  onClick={() => onSelectMajor(major.id)}
                  aria-pressed={isActive}
                  className={`inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 sm:text-[13px] cursor-pointer ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {major.name}
                </button>
              );
            })}
      </div>
    </section>
  );
}
