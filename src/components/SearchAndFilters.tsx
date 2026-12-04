import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { Major } from '../types/book';
import { ALL_MAJORS_ID, ALL_MAJORS_LABEL } from '../utils/formatters';
import {
  computeDragScrollLeft,
  getHorizontalScrollEdges,
  type ScrollEdgeState,
} from '../utils/horizontalScroll';

interface SearchAndFiltersProps {
  query: string;
  onQueryChange: (nextQuery: string) => void;
  majors: Major[];
  selectedMajorId: string;
  onSelectMajor: (majorId: string) => void;
  isLoadingMajors: boolean;
}

const DRAG_THRESHOLD_PX = 6;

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

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasMountedRef = useRef(false);

  const dragStateRef = useRef({
    isPointerDown: false,
    isDragging: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
  });
  const suppressClickRef = useRef(false);

  const [isDragging, setIsDragging] = useState(false);
  const [edgeState, setEdgeState] = useState<ScrollEdgeState>({
    canScrollLeft: false,
    canScrollRight: false,
    isOverflowing: false,
  });

  const updateScrollEdges = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const firstChild = container.firstElementChild;
    const lastChild = container.lastElementChild;
    if (!firstChild || !lastChild) {
      setEdgeState({
        canScrollLeft: false,
        canScrollRight: false,
        isOverflowing: false,
      });
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const firstRect = firstChild.getBoundingClientRect();
    const lastRect = lastChild.getBoundingClientRect();

    const nextState = getHorizontalScrollEdges({
      containerLeft: containerRect.left,
      containerRight: containerRect.right,
      firstItemLeft: firstRect.left,
      firstItemRight: firstRect.right,
      lastItemLeft: lastRect.left,
      lastItemRight: lastRect.right,
    });

    setEdgeState((prev) =>
      prev.canScrollLeft === nextState.canScrollLeft &&
      prev.canScrollRight === nextState.canScrollRight &&
      prev.isOverflowing === nextState.isOverflowing
        ? prev
        : nextState
    );
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    updateScrollEdges();
    const rafId = window.requestAnimationFrame(updateScrollEdges);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollEdges);
      observer.observe(container);
    }
    window.addEventListener('resize', updateScrollEdges);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', updateScrollEdges);
    };
  }, [normalizedMajors.length, isLoadingMajors, updateScrollEdges]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    const container = scrollContainerRef.current;
    const activeButton = itemRefs.current[selectedMajorId];
    if (!container || !activeButton) return;

    if (container.scrollWidth > container.clientWidth + 2) {
      activeButton.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [selectedMajorId]);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.button !== 0) {
      return;
    }

    const container = scrollContainerRef.current;
    if (!container || container.scrollWidth <= container.clientWidth + 2) {
      return;
    }

    dragStateRef.current = {
      isPointerDown: true,
      isDragging: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: container.scrollLeft,
    };
    suppressClickRef.current = false;
  }, []);

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.isPointerDown) return;

    const container = scrollContainerRef.current;
    if (!container) return;

    const deltaX = event.clientX - drag.startX;
    if (!drag.isDragging && Math.abs(deltaX) > DRAG_THRESHOLD_PX) {
      drag.isDragging = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      try {
        container.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable in headless/emulated environments.
      }
    }

    if (drag.isDragging) {
      event.preventDefault();
      container.scrollLeft = computeDragScrollLeft(
        drag.startScrollLeft,
        drag.startX,
        event.clientX
      );
      updateScrollEdges();
    }
  }, [updateScrollEdges]);

  const finishDrag = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.isPointerDown) return;

    const wasDragging = drag.isDragging;
    drag.isPointerDown = false;
    drag.isDragging = false;

    const container = scrollContainerRef.current;
    if (wasDragging) {
      setIsDragging(false);
      if (container && container.hasPointerCapture?.(event.pointerId)) {
        try {
          container.releasePointerCapture(event.pointerId);
        } catch {
          // Ignore release failures.
        }
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  }, []);

  const handleClickCapture = useCallback((event: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    }
  }, []);

  const handleScrollBy = useCallback((direction: 'left' | 'right') => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const step = Math.max(180, Math.round(container.clientWidth * 0.65));
    container.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  }, []);

  return (
    <section aria-label="جستجو و فیلتر رشته" className="min-w-0 space-y-3.5">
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

      <div className="relative -mx-4 sm:mx-0">
        {edgeState.canScrollRight && (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-[#F7F8FA] via-[#F7F8FA]/90 to-transparent pr-1.5 pl-6 sm:pr-0">
            <button
              type="button"
              onClick={() => handleScrollBy('right')}
              aria-label="جابه‌جایی فهرست رشته‌ها به راست"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-600 shadow-xs transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div
          ref={scrollContainerRef}
          role="group"
          aria-label="فیلتر رشته‌های دانشکده"
          data-testid="majors-scroll-container"
          onScroll={updateScrollEdges}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onClickCapture={handleClickCapture}
          className={`no-scrollbar touch-scroll-x flex w-full flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 select-none sm:px-0 ${
            edgeState.isOverflowing
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : ''
          }`}
        >
          <button
            ref={(el) => {
              itemRefs.current[ALL_MAJORS_ID] = el;
            }}
            type="button"
            draggable={false}
            onClick={() => onSelectMajor(ALL_MAJORS_ID)}
            aria-pressed={selectedMajorId === ALL_MAJORS_ID}
            className={`inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 sm:text-[13px] cursor-pointer ${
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
                  className="h-[42px] w-24 shrink-0 animate-pulse rounded-lg border border-slate-200/70 bg-white"
                />
              ))
            : normalizedMajors.map((major) => {
                const isActive = selectedMajorId === major.id;
                return (
                  <button
                    key={major.id}
                    ref={(el) => {
                      itemRefs.current[major.id] = el;
                    }}
                    type="button"
                    draggable={false}
                    onClick={() => onSelectMajor(major.id)}
                    aria-pressed={isActive}
                    className={`inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 sm:text-[13px] cursor-pointer ${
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

        {edgeState.canScrollLeft && (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-[#F7F8FA] via-[#F7F8FA]/90 to-transparent pr-6 pl-1.5 sm:pl-0">
            <button
              type="button"
              onClick={() => handleScrollBy('left')}
              aria-label="جابه‌جایی فهرست رشته‌ها به چپ"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-600 shadow-xs transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

