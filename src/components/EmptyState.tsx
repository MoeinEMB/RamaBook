import { BookX, RotateCcw, Send } from 'lucide-react';
import type { ActiveTab } from '../types/book';
import { getTelegramBotUrl } from '../utils/formatters';

interface EmptyStateProps {
  activeTab: ActiveTab;
  hasFilters: boolean;
  onResetFilters: () => void;
}

export function EmptyState({ activeTab, hasFilters, onResetFilters }: EmptyStateProps) {
  const botUrl = getTelegramBotUrl('new');

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 bg-white px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <BookX className="h-6 w-6" aria-hidden="true" />
      </div>

      <h3 className="mt-4 text-base font-bold text-slate-900">
        {activeTab === 'books'
          ? 'کتابی با این مشخصات پیدا نشد'
          : 'درخواستی با این مشخصات ثبت نشده است'}
      </h3>

      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
        {hasFilters
          ? 'عبارت جستجو یا فیلتر رشته را تغییر دهید، یا همین حالا درخواست کتاب مورد نظرتان را در ربات تلگرام ثبت کنید تا سایر دانشجویان دانشکده آن را ببینند.'
          : 'هم‌اکنون موردی در این بخش ثبت نشده است. می‌توانید اولین آگهی یا درخواست را از طریق ربات تلگرام ارسال کنید.'}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <a
          href={botUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:text-sm"
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>ثبت درخواست کتاب در تلگرام</span>
        </a>

        {hasFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:text-sm cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>حذف فیلترها</span>
          </button>
        )}
      </div>
    </div>
  );
}
