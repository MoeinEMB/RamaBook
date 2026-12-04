import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TELEGRAM_BOT_USERNAME,
  formatTomanPrice,
  getTelegramBotUrl,
  toPersianDigits,
} from './formatters';

test('toPersianDigits converts ASCII digits to Persian numerals', () => {
  assert.equal(toPersianDigits(1405), '۱۴۰۵');
  assert.equal(toPersianDigits('12 کتاب'), '۱۲ کتاب');
});

test('formatTomanPrice formats prices with Persian separators and free fallback', () => {
  assert.equal(formatTomanPrice(185000, false), '۱۸۵٬۰۰۰ تومان');
  assert.equal(formatTomanPrice(1250000, false), '۱٬۲۵۰٬۰۰۰ تومان');
  assert.equal(formatTomanPrice(null, true), 'رایگان / معاوضه');
  assert.equal(formatTomanPrice(0, false), 'رایگان / معاوضه');
});

test('getTelegramBotUrl uses configurable TELEGRAM_BOT_USERNAME constant', () => {
  assert.equal(TELEGRAM_BOT_USERNAME, 'RamaBookBot');
  assert.equal(getTelegramBotUrl('new'), 'https://t.me/RamaBookBot?start=new');
  assert.equal(getTelegramBotUrl('book', '101'), 'https://t.me/RamaBookBot?start=book_101');
  assert.equal(getTelegramBotUrl('req', '205'), 'https://t.me/RamaBookBot?start=req_205');
  assert.equal(
    getTelegramBotUrl('new', undefined, '@CustomFacultyBot'),
    'https://t.me/CustomFacultyBot?start=new'
  );
});
