import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Language } from '../types/property';
import { formatInteger } from '../utils/numberFormatter';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  language: Language;
  nepaliDigits: boolean;
  onPageChange: (page: number) => void;
  className?: string;
}

function getPageItems(current: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) items.push('ellipsis');
  for (let p = start; p <= end; p++) {
    items.push(p);
  }
  if (end < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);
  return items;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize = 20,
  language,
  nepaliDigits,
  onPageChange,
  className = '',
}) => {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);
  const pages = getPageItems(safePage, totalPages);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 px-4 py-2.5 text-xs ${className}`}
    >
      <div className="text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
        {language === 'ne' ? (
          <>
            देखाइँदै:{' '}
            <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
              {formatInteger(startIdx, nepaliDigits)}–{formatInteger(endIdx, nepaliDigits)}
            </span>{' '}
            / जम्मा{' '}
            <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
              {formatInteger(totalItems, nepaliDigits)}
            </span>
          </>
        ) : (
          <>
            Showing{' '}
            <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
              {formatInteger(startIdx, nepaliDigits)}–{formatInteger(endIdx, nepaliDigits)}
            </span>{' '}
            of{' '}
            <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
              {formatInteger(totalItems, nepaliDigits)}
            </span>
          </>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          className="flex items-center gap-1"
          aria-label={language === 'ne' ? 'पृष्ठ नेभिगेसन' : 'Pagination'}
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
            aria-label={language === 'ne' ? 'अघिल्लो पृष्ठ' : 'Previous page'}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {language === 'ne' ? 'अघिल्लो' : 'Prev'}
            </span>
          </button>

          <div className="flex items-center gap-1">
            {pages.map((item, idx) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1 text-slate-400 dark:text-slate-500 select-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === safePage ? 'page' : undefined}
                  className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-md px-2 font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                    item === safePage
                      ? 'bg-[#0f2942] dark:bg-teal-600 text-white border border-[#0f2942] dark:border-teal-600'
                      : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {formatInteger(item, nepaliDigits)}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
            aria-label={language === 'ne' ? 'अर्को पृष्ठ' : 'Next page'}
          >
            <span className="hidden sm:inline">
              {language === 'ne' ? 'अर्को' : 'Next'}
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      )}
    </div>
  );
};
