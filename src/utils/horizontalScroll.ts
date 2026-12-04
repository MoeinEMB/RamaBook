export interface HorizontalBounds {
  containerLeft: number;
  containerRight: number;
  firstItemLeft: number;
  firstItemRight: number;
  lastItemLeft: number;
  lastItemRight: number;
  threshold?: number;
}

export interface ScrollEdgeState {
  canScrollLeft: boolean;
  canScrollRight: boolean;
  isOverflowing: boolean;
}

/**
 * Determines whether content overflows to the visual left or right of a scroll
 * container using bounding rects, avoiding browser-specific RTL scrollLeft sign
 * differences across Chromium, Safari, and Firefox.
 */
export function getHorizontalScrollEdges(bounds: HorizontalBounds): ScrollEdgeState {
  const threshold = bounds.threshold ?? 4;
  const contentMinLeft = Math.min(bounds.firstItemLeft, bounds.lastItemLeft);
  const contentMaxRight = Math.max(bounds.firstItemRight, bounds.lastItemRight);

  const canScrollLeft = contentMinLeft < bounds.containerLeft - threshold;
  const canScrollRight = contentMaxRight > bounds.containerRight + threshold;

  return {
    canScrollLeft,
    canScrollRight,
    isOverflowing: canScrollLeft || canScrollRight,
  };
}

/**
 * Computes the next scrollLeft value during a pointer drag gesture.
 * Dragging rightward (deltaX > 0) pulls hidden left-side items into view
 * (decreases scrollLeft); dragging leftward (deltaX < 0) pulls hidden right-side
 * items into view (increases scrollLeft). Works identically in LTR and modern RTL.
 */
export function computeDragScrollLeft(
  startScrollLeft: number,
  startClientX: number,
  currentClientX: number
): number {
  const deltaX = currentClientX - startClientX;
  return startScrollLeft - deltaX;
}
