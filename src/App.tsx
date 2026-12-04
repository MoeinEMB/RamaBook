import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BookOpen, MessageSquareText, RefreshCw } from 'lucide-react';
import { getListings, getMajors } from './lib/api';
import type { ActiveTab, BookListing, BookRequest, Major } from './types/book';
import { ALL_MAJORS_ID, toPersianDigits } from './utils/formatters';
import { Header } from './components/Header';
import { SearchAndFilters } from './components/SearchAndFilters';
import { BookCard } from './components/BookCard';
import { RequestListItem } from './components/RequestListItem';
import { BookDetailModal } from './components/BookDetailModal';
import { SubmitBotModal } from './components/SubmitBotModal';
import { EmptyState } from './components/EmptyState';
import { Footer } from './components/Footer';

const SEARCH_DEBOUNCE_MS = 280;

export default function App() {
  const [books, setBooks] = useState<BookListing[]>([]);
  const [requests, setRequests] = useState<BookRequest[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);

  const [isLoadingMajors, setIsLoadingMajors] = useState(true);
  const [majorsFailed, setMajorsFailed] = useState(false);

  const [isLoadingListings, setIsLoadingListings] = useState(true);
  const [listingsError, setListingsError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('books');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedMajorId, setSelectedMajorId] = useState(ALL_MAJORS_ID);

  const [majorsRetryTick, setMajorsRetryTick] = useState(0);
  const [listingsRetryTick, setListingsRetryTick] = useState(0);

  const [selectedBook, setSelectedBook] = useState<BookListing | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingMajors(true);
    setMajorsFailed(false);

    getMajors({ signal: controller.signal })
      .then((data) => {
        setMajors(data);
        setMajorsFailed(false);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setMajorsFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingMajors(false);
        }
      });

    return () => controller.abort();
  }, [majorsRetryTick]);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingListings(true);
    setListingsError(null);

    const majorParam = selectedMajorId === ALL_MAJORS_ID ? undefined : selectedMajorId;
    const searchParam = debouncedQuery || undefined;

    Promise.all([
      getListings({
        type: 'sale',
        majorId: majorParam,
        search: searchParam,
        signal: controller.signal,
      }),
      getListings({
        type: 'request',
        majorId: majorParam,
        search: searchParam,
        signal: controller.signal,
      }),
    ])
      .then(([saleListings, requestListings]) => {
        setBooks(saleListings);
        setRequests(requestListings);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setListingsError(
          error instanceof Error
            ? error.message
            : 'امکان دریافت فهرست کتاب‌ها وجود نداشت. لطفاً دوباره تلاش کنید.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingListings(false);
        }
      });

    return () => controller.abort();
  }, [selectedMajorId, debouncedQuery, listingsRetryTick]);

  const hasActiveFilters = query.trim().length > 0 || selectedMajorId !== ALL_MAJORS_ID;

  const handleRetry = useCallback(() => {
    if (majorsFailed || majors.length === 0) {
      setMajorsRetryTick((tick) => tick + 1);
    }
    setListingsRetryTick((tick) => tick + 1);
  }, [majorsFailed, majors.length]);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setSelectedMajorId(ALL_MAJORS_ID);
  }, []);

  const handleResetHome = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setSelectedMajorId(ALL_MAJORS_ID);
    setActiveTab('books');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showCounts = !isLoadingListings && !listingsError;

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-slate-900">
      <Header
        onOpenSubmitModal={() => setIsSubmitModalOpen(true)}
        onResetHome={handleResetHome}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-8 sm:px-6 sm:pt-7 lg:px-8">
        <div className="mb-4 flex flex-col gap-1 sm:mb-6">
          <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-2xl [text-wrap:balance]">
            تبادل کتاب دانشکده علوم اجتماعی
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            دانشگاه بین‌المللی امام خمینی (ره) · خرید، فروش و معاوضه مستقیم کتاب‌های درسی بین دانشجویان
          </p>
        </div>

        <SearchAndFilters
          query={query}
          onQueryChange={setQuery}
          majors={majors}
          selectedMajorId={selectedMajorId}
          onSelectMajor={setSelectedMajorId}
          isLoadingMajors={isLoadingMajors}
        />

        <div className="mt-6 border-b border-slate-200/90">
          <div
            role="tablist"
            aria-label="بخش‌های تبادل کتاب"
            className="flex items-center gap-6"
          >
            <button
              type="button"
              role="tab"
              id="tab-books"
              aria-selected={activeTab === 'books'}
              aria-controls="panel-books"
              onClick={() => setActiveTab('books')}
              className={`relative inline-flex min-h-[46px] items-center gap-2 pb-3 pt-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-t-md cursor-pointer ${
                activeTab === 'books'
                  ? 'text-blue-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>کتاب‌های برای فروش</span>
              {showCounts && (
                <span
                  className={`text-xs font-medium tabular-nums ${
                    activeTab === 'books' ? 'text-blue-700' : 'text-slate-400'
                  }`}
                >
                  ({toPersianDigits(books.length)})
                </span>
              )}
              {activeTab === 'books' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-blue-700"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              id="tab-requests"
              aria-selected={activeTab === 'requests'}
              aria-controls="panel-requests"
              onClick={() => setActiveTab('requests')}
              className={`relative inline-flex min-h-[46px] items-center gap-2 pb-3 pt-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-t-md cursor-pointer ${
                activeTab === 'requests'
                  ? 'text-blue-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>درخواست‌های کتاب</span>
              {showCounts && (
                <span
                  className={`text-xs font-medium tabular-nums ${
                    activeTab === 'requests' ? 'text-blue-700' : 'text-slate-400'
                  }`}
                >
                  ({toPersianDigits(requests.length)})
                </span>
              )}
              {activeTab === 'requests' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-blue-700"
                />
              )}
            </button>
          </div>
        </div>

        <section className="mt-6" aria-live="polite">
          {isLoadingListings ? (
            activeTab === 'books' ? (
              <div
                aria-label="در حال بارگذاری کتاب‌ها"
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
              >
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
                  >
                    <div className="aspect-[5/4] animate-pulse bg-slate-100" />
                    <div className="space-y-3 p-4">
                      <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                      <div className="flex gap-2 pt-1">
                        <div className="h-5 w-16 animate-pulse rounded bg-slate-100" />
                        <div className="h-5 w-14 animate-pulse rounded bg-slate-100" />
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                        <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                        <div className="h-3 w-14 animate-pulse rounded bg-slate-100" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                aria-label="در حال بارگذاری درخواست‌های کتاب"
                className="space-y-3"
              >
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                  >
                    <div className="space-y-2.5 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-56 animate-pulse rounded bg-slate-100" />
                        <div className="h-5 w-16 animate-pulse rounded bg-slate-100" />
                      </div>
                      <div className="h-3 w-44 animate-pulse rounded bg-slate-100" />
                    </div>
                    <div className="h-11 w-full animate-pulse rounded-lg bg-slate-100 sm:w-36" />
                  </div>
                ))}
              </div>
            )
          ) : listingsError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center rounded-2xl border border-rose-200/90 bg-white px-6 py-12 text-center"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-3.5 text-base font-bold text-slate-900">
                خطا در دریافت اطلاعات
              </h2>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
                {listingsError}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:text-sm cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>تلاش مجدد</span>
              </button>
            </div>
          ) : activeTab === 'books' ? (
            <div
              id="panel-books"
              role="tabpanel"
              aria-labelledby="tab-books"
            >
              {books.length === 0 ? (
                <EmptyState
                  activeTab="books"
                  hasFilters={hasActiveFilters}
                  onResetFilters={handleResetFilters}
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {books.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      onSelect={(item) => setSelectedBook(item)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div
              id="panel-requests"
              role="tabpanel"
              aria-labelledby="tab-requests"
            >
              {requests.length === 0 ? (
                <EmptyState
                  activeTab="requests"
                  hasFilters={hasActiveFilters}
                  onResetFilters={handleResetFilters}
                />
              ) : (
                <div className="space-y-3">
                  {requests.map((request) => (
                    <RequestListItem key={request.id} request={request} />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <Footer />

      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
      />

      <SubmitBotModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
      />
    </div>
  );
}
