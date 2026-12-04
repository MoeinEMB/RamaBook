import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDragScrollLeft, getHorizontalScrollEdges } from './horizontalScroll';

test('getHorizontalScrollEdges detects RTL start edge (only left overflow)', () => {
  const state = getHorizontalScrollEdges({
    containerLeft: 0,
    containerRight: 390,
    firstItemLeft: 290,
    firstItemRight: 374,
    lastItemLeft: -420,
    lastItemRight: -310,
  });

  assert.equal(state.canScrollLeft, true);
  assert.equal(state.canScrollRight, false);
  assert.equal(state.isOverflowing, true);
});

test('getHorizontalScrollEdges detects RTL middle position (both edges overflow)', () => {
  const state = getHorizontalScrollEdges({
    containerLeft: 0,
    containerRight: 390,
    firstItemLeft: 460,
    firstItemRight: 550,
    lastItemLeft: -220,
    lastItemRight: -110,
  });

  assert.equal(state.canScrollLeft, true);
  assert.equal(state.canScrollRight, true);
  assert.equal(state.isOverflowing, true);
});

test('getHorizontalScrollEdges detects RTL end edge (only right overflow)', () => {
  const state = getHorizontalScrollEdges({
    containerLeft: 0,
    containerRight: 390,
    firstItemLeft: 700,
    firstItemRight: 790,
    lastItemLeft: 16,
    lastItemRight: 120,
  });

  assert.equal(state.canScrollLeft, false);
  assert.equal(state.canScrollRight, true);
  assert.equal(state.isOverflowing, true);
});

test('getHorizontalScrollEdges reports no overflow when all items fit on desktop', () => {
  const state = getHorizontalScrollEdges({
    containerLeft: 100,
    containerRight: 1200,
    firstItemLeft: 1080,
    firstItemRight: 1200,
    lastItemLeft: 320,
    lastItemRight: 430,
  });

  assert.equal(state.canScrollLeft, false);
  assert.equal(state.canScrollRight, false);
  assert.equal(state.isOverflowing, false);
});

test('computeDragScrollLeft moves viewport left when dragging right and right when dragging left', () => {
  // Starting at RTL origin (0), dragging finger/pointer right (+120px) scrolls toward negative (left items)
  assert.equal(computeDragScrollLeft(0, 150, 270), -120);
  // Starting at -200, dragging left (-80px) scrolls back toward 0 (right items)
  assert.equal(computeDragScrollLeft(-200, 250, 170), -120);
});
