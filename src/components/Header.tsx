import { BookOpen, Plus } from 'lucide-react';

interface HeaderProps {
  onOpenSubmitModal: () => void;
  onResetHome: () => void;
}

export function Header({ onOpenSubmitModal, onResetHome }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onResetHome}
          className="group flex min-h-[44px] items-center gap-2.5 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-lg"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white transition-colors group-hover:bg-blue-700"
          >
            <BookOpen className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg whitespace-nowrap">
              رامابوک
            </span>
            <span className="text-[11px] font-normal text-slate-500 whitespace-nowrap">
              دانشکده علوم اجتماعی
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSubmitModal}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:px-4 sm:text-sm whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>ثبت کتاب / درخواست</span>
        </button>
      </div>
    </header>
  );
}
