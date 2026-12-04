import { useEffect } from 'react';
import { ExternalLink, Send, X } from 'lucide-react';
import { getTelegramBotUrl } from '../utils/formatters';

interface SubmitBotModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SubmitBotModal({ isOpen, onClose }: SubmitBotModalProps) {
  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const botUrl = getTelegramBotUrl('new');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-bot-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative w-full overflow-hidden rounded-t-3xl bg-white shadow-xl sm:max-w-md sm:rounded-2xl">
        <div
          aria-hidden="true"
          className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden"
        />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id="submit-bot-title" className="text-base font-bold text-slate-900">
            ثبت کتاب یا درخواست در رامابوک
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره ثبت آگهی"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <p className="text-sm leading-relaxed text-slate-600">
            برای حفظ سادگی و جلوگیری از ساخت حساب کاربری اضافی، ثبت آگهی فروش کتاب و درخواست کتاب
            مستقیماً از طریق ربات تلگرام رامابوک انجام می‌شود.
          </p>

          <ol className="space-y-2.5 border-y border-slate-100 py-4 text-xs leading-relaxed text-slate-700">
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-700">
                ۱
              </span>
              <span>روی دکمه زیر بزنید تا ربات تلگرام رامابوک باز شود.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-700">
                ۲
              </span>
              <span>نوع آگهی (فروش کتاب یا درخواست کتاب) و مشخصات آن را در کمتر از یک دقیقه ارسال کنید.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-700">
                ۳
              </span>
              <span>آگهی شما بلافاصله در فهرست دانشکده علوم اجتماعی نمایش داده می‌شود و خریداران از طریق ربات به شما متصل می‌شوند.</span>
            </li>
          </ol>

          <div className="flex flex-col gap-2 pt-1">
            <a
              href={botUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>ورود به ربات تلگرام رامابوک</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] w-full rounded-xl px-4 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              بستن
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
