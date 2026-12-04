import { Calendar, Send } from 'lucide-react';
import type { BookRequest } from '../types/book';
import { getTelegramBotUrl } from '../utils/formatters';

interface RequestListItemProps {
  request: BookRequest;
}

export function RequestListItem({ request }: RequestListItemProps) {
  const telegramUrl = getTelegramBotUrl('req', request.id);

  return (
    <article className="flex flex-col gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 transition-colors hover:border-slate-300 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[15px] font-bold leading-snug text-slate-900">
            {request.title}
          </h3>
          <span className="inline-flex shrink-0 items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
            {request.major}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>{request.courseOrProfessor}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{request.postedAt}</span>
          </span>
        </div>
      </div>

      <a
        href={telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2 text-xs font-semibold text-blue-800 transition-colors hover:border-blue-300 hover:bg-blue-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:w-auto sm:text-[13px] whitespace-nowrap"
      >
        <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>من این کتاب را دارم</span>
      </a>
    </article>
  );
}
