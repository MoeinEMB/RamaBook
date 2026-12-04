import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  Send,
  X,
} from 'lucide-react';
import type { BookCondition, BookListing } from '../types/book';
import { formatTomanPrice, getTelegramBotUrl } from '../utils/formatters';
import { reportListing } from '../lib/api';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: BookListing | null;
  onClose: () => void;
}

const REPORT_REASONS = [
  'کتاب قبلاً فروخته شده است',
  'قیمت نادرست یا نامتعارف است',
  'اطلاعات کتاب یا درس اشتباه است',
  'آگهی تکراری یا نامرتبط با دانشکده',
];

const CONDITION_BADGE: Record<BookCondition, string> = {
  'نو': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'در حد نو': 'bg-blue-50 text-blue-800 border-blue-200',
  'خط‌خورده': 'bg-amber-50 text-amber-800 border-amber-200',
};

export function BookDetailModal({ book, onClose }: BookDetailModalProps) {
  const [showReportForm, setShowReportForm] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const reportSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowReportForm(false);
    setSelectedReason('');
    setIsSubmittingReport(false);
    setReportError(null);
    setReportSubmitted(false);
  }, [book?.id]);

  useEffect(() => {
    if (showReportForm && reportSectionRef.current) {
      reportSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [showReportForm]);

  useEffect(() => {
    if (!book) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [book, onClose]);

  if (!book) return null;

  const formattedPrice = formatTomanPrice(book.price, book.isFreeOrExchange);
  const telegramUrl = getTelegramBotUrl('book', book.id);

  async function handleSubmitReport() {
    if (!book) return;
    if (!selectedReason) {
      setReportError('لطفاً یکی از دلایل زیر را انتخاب کنید.');
      return;
    }

    setIsSubmittingReport(true);
    setReportError(null);

    try {
      await reportListing(book.id, selectedReason);
      setReportSubmitted(true);
      setShowReportForm(false);
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : 'خطایی در ثبت گزارش رخ داد. دوباره تلاش کنید.'
      );
    } finally {
      setIsSubmittingReport(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:max-h-[88vh] sm:max-w-2xl sm:rounded-2xl">
        <div
          aria-hidden="true"
          className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden"
        />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 sm:px-6">
          <span className="text-xs font-medium text-slate-500">جزئیات کتاب</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات کتاب"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:gap-6">
            <div className="sm:col-span-5">
              <div className="mx-auto aspect-[3/4] max-w-[230px] overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 sm:max-w-none">
                <BookCover
                  title={book.title}
                  author={book.author}
                  major={book.major}
                  coverImage={book.coverImage}
                  coverTone={book.coverTone}
                  size="modal"
                />
              </div>
            </div>

            <div className="flex flex-col sm:col-span-7">
              <h2
                id="book-detail-title"
                className="text-lg font-bold leading-snug text-slate-900 sm:text-xl"
              >
                {book.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{book.author}</p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                  {book.major}
                </span>
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${
                    CONDITION_BADGE[book.condition] ??
                    'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  وضعیت: {book.condition}
                </span>
              </div>

              <div className="mt-4 border-y border-slate-100 py-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-slate-500">قیمت پیشنهادی</span>
                  <span
                    className={`text-lg font-bold tabular-nums ${
                      book.isFreeOrExchange ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {formattedPrice}
                  </span>
                </div>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs sm:text-[13px]">
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-slate-500">درس مرتبط</dt>
                  <dd className="text-left font-medium text-slate-900">{book.courseName}</dd>
                </div>
                {book.publisher && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-slate-500">ناشر / چاپ</dt>
                    <dd className="text-left font-medium text-slate-900">
                      {book.publisher}
                      {book.edition ? ` · ${book.edition}` : ''}
                    </dd>
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-slate-500">زمان ثبت</dt>
                  <dd className="text-left font-medium text-slate-900">{book.postedAt}</dd>
                </div>
              </dl>

              <div className="mt-5">
                <h3 className="text-xs font-semibold text-slate-700">توضیحات فروشنده</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {book.description}
                </p>
              </div>
            </div>
          </div>

          {reportSubmitted && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                گزارش شما با موفقیت ثبت شد. تیم انجمن علمی مدیریت در دانشکده علوم اجتماعی این آگهی را بررسی می‌کند.
              </span>
            </div>
          )}

          {showReportForm && !reportSubmitted && (
            <div
              ref={reportSectionRef}
              className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
            >
              <p className="text-xs font-semibold text-slate-800">
                دلیل گزارش این آگهی را انتخاب کنید:
              </p>

              <div className="mt-3 space-y-2" role="radiogroup" aria-label="دلیل گزارش آگهی">
                {REPORT_REASONS.map((reason) => {
                  const checked = selectedReason === reason;
                  return (
                    <label
                      key={reason}
                      className={`flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                        checked
                          ? 'border-blue-600 bg-white text-slate-900'
                          : 'border-slate-200 bg-white/70 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={reason}
                        checked={checked}
                        onChange={() => {
                          setSelectedReason(reason);
                          setReportError(null);
                        }}
                        className="h-4 w-4 accent-blue-700"
                      />
                      <span>{reason}</span>
                    </label>
                  );
                })}
              </div>

              {reportError && (
                <p role="alert" className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{reportError}</span>
                </p>
              )}

              <div className="mt-3.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowReportForm(false);
                    setReportError(null);
                  }}
                  className="min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  disabled={isSubmittingReport}
                  onClick={handleSubmitReport}
                  className="min-h-[40px] rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                >
                  {isSubmittingReport ? 'در حال ارسال...' : 'ثبت گزارش'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>درخواست خرید در تلگرام</span>
            </a>

            {!reportSubmitted && (
              <button
                type="button"
                onClick={() => setShowReportForm((prev) => !prev)}
                aria-expanded={showReportForm}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>گزارش آگهی نامعتبر</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
