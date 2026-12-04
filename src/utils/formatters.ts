export const ALL_MAJORS_ID = 'all';
export const ALL_MAJORS_LABEL = 'همه رشته‌ها';

const envBotUsername = (
  import.meta as { env?: Record<string, string | undefined> }
).env?.VITE_TELEGRAM_BOT_USERNAME?.trim();

export const TELEGRAM_BOT_USERNAME = (envBotUsername || 'RamaBookBot').replace(/^@/, '');

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/**
 * Converts Latin digits in a string or number to Persian numerals.
 */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

/**
 * Formats a textbook price into Persian Toman format or "رایگان / معاوضه".
 */
export function formatTomanPrice(price: number | null | undefined, isFreeOrExchange = false): string {
  if (isFreeOrExchange || price === null || price === undefined || price <= 0) {
    return 'رایگان / معاوضه';
  }
  const formatted = Math.round(price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return `${toPersianDigits(formatted)} تومان`;
}

/**
 * Builds canonical Telegram deep links using the single configurable TELEGRAM_BOT_USERNAME constant.
 */
export function getTelegramBotUrl(
  action: 'new' | 'book' | 'req',
  id?: string,
  botUsername: string = TELEGRAM_BOT_USERNAME
): string {
  const cleanUsername = botUsername.trim().replace(/^@/, '') || 'RamaBookBot';
  const baseUrl = `https://t.me/${cleanUsername}`;

  if (action === 'new') {
    return `${baseUrl}?start=new`;
  }

  const safeId = encodeURIComponent(String(id ?? '').trim());
  return `${baseUrl}?start=${action}_${safeId}`;
}
