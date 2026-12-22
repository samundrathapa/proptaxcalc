import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { normalizeSearchText } from '../utils/nepaliNumber';

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  searchText?: string;
}

interface SearchableSelectProps {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  hasError?: boolean;
  ariaLabel?: string;
  allowClear?: boolean;
  compact?: boolean;
}

interface PopoverStyle {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder = 'खोज्नुहोस् / Search...',
  emptyText = 'कुनै विकल्प भेटिएन / No options found',
  disabled = false,
  hasError = false,
  ariaLabel,
  allowClear = false,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [popoverStyle, setPopoverStyle] = useState<PopoverStyle | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return options;
    return options.filter((opt) => {
      const hay = normalizeSearchText(
        `${opt.label} ${opt.sublabel ?? ''} ${opt.searchText ?? ''}`
      );
      return hay.includes(q);
    });
  }, [options, query]);

  const updatePosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const minWidth = 240;
    const width = Math.max(rect.width, minWidth);
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const maxLeft = Math.max(8, viewportW - width - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);

    const spaceBelow = viewportH - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;

    if (openUpward) {
      setPopoverStyle({
        bottom: viewportH - rect.top + 4,
        left,
        width,
        maxHeight: Math.min(240, Math.max(120, spaceAbove - 48)),
      });
    } else {
      setPopoverStyle({
        top: rect.bottom + 4,
        left,
        width,
        maxHeight: Math.min(240, Math.max(120, spaceBelow - 48)),
      });
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setPopoverStyle(null);
      return;
    }
    updatePosition();
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
        setQuery('');
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-full min-w-0">
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-1.5 rounded-lg border text-left transition-colors ${
          compact ? 'px-2 py-1.5 text-xs min-h-[36px]' : 'px-3 py-2 text-sm min-h-[40px]'
        } ${
          disabled
            ? 'cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500'
            : hasError
            ? 'border-red-400 dark:border-red-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-600'
        }`}
      >
        <span
          className={`block truncate ${
            selected
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-400 dark:text-slate-500'
          }`}
          title={selected ? selected.label : placeholder}
        >
          {selected ? selected.label : placeholder}
        </span>
        <span className="flex items-center gap-0.5 shrink-0">
          {allowClear && selected && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Clear selection"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open &&
        !disabled &&
        popoverStyle &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: popoverStyle.top,
              bottom: popoverStyle.bottom,
              left: popoverStyle.left,
              width: popoverStyle.width,
              zIndex: 70,
            }}
            className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl"
          >
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-2.5 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div
              style={{ maxHeight: popoverStyle.maxHeight }}
              className="overflow-y-auto ledger-scroll py-1"
            >
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  {emptyText}
                </div>
              ) : (
                filtered.map((opt) => {
                  const isActive = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelect(opt.value)}
                      className={`flex w-full items-start justify-between gap-2 px-3 py-2 text-left text-xs sm:text-sm transition-colors ${
                        isActive
                          ? 'bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200 font-medium'
                          : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="break-words">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {opt.sublabel}
                          </div>
                        )}
                      </div>
                      {isActive && (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
