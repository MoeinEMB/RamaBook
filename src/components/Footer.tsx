import { Github } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-14 border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-center leading-relaxed sm:text-right">
          پروژه اوپن‌سورس رامابوک — کاری از انجمن علمی مدیریت، دانشکده علوم اجتماعی دانشگاه بین‌المللی امام خمینی (ره)
        </p>
        <a
          href="https://github.com/ramabook/ramabook"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>مخزن گیت‌هاب</span>
        </a>
      </div>
    </footer>
  );
}
