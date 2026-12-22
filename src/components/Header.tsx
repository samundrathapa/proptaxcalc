import React from 'react';
import {
  FilePlus2,
  History,
  Landmark,
  Moon,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { Language, ThemeMode } from '../types/property';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  language: Language;
  theme: ThemeMode;
  savedCount: number;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onNewCalculation: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  language,
  theme,
  savedCount,
  onToggleLanguage,
  onToggleTheme,
  onOpenSettings,
  onOpenHistory,
  onNewCalculation,
}) => {
  return (
    <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-[#0f2942] text-white no-print">
      <div className="w-full px-2 sm:px-3">
        <div className="flex flex-col gap-2 py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          {/* Brand identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600/20 border border-teal-400/30 text-teal-300">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="m-0 text-base sm:text-lg font-semibold leading-snug tracking-tight text-white truncate">
                सम्पत्ति मूल्याङ्कन तथा कर गणना प्रणाली
              </h1>
              <p className="m-0 text-xs leading-tight text-slate-300 truncate">
                Property Valuation &amp; Tax Calculator · Lalitpur
              </p>
            </div>
          </div>

          {/* Municipal controls */}
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton language={language} />

            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
              title={language === 'ne' ? 'Switch to English' : 'नेपाली भाषामा बदल्नुहोस्'}
            >
              <span>{language === 'ne' ? 'EN' : 'नेपाली'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 p-2 text-white transition-colors shrink-0"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4 text-slate-200" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{language === 'ne' ? 'दर सेटिङ' : 'Rates'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <History className="h-3.5 w-3.5" />
              <span>
                {language === 'ne' ? 'सेभ गरिएका' : 'Saved'}
                {savedCount > 0 ? ` (${savedCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={onNewCalculation}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>{language === 'ne' ? 'नयाँ गणना' : 'New Calculation'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
