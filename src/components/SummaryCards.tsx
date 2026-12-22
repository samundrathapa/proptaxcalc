import React from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import type { CalculationSummary, Language } from '../types/property';
import { getFiscalYearLabel } from '../utils/fiscalYear';
import { formatNPR } from '../utils/numberFormatter';

interface SummaryCardsProps {
  summary: CalculationSummary;
  language: Language;
  nepaliDigits: boolean;
  startFiscalYear: number;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  language,
  nepaliDigits,
  startFiscalYear,
}) => {
  const finalLabel = getFiscalYearLabel(summary.finalFiscalYear, nepaliDigits);
  const startLabel = getFiscalYearLabel(startFiscalYear, nepaliDigits);
  const incomplete = !summary.isComplete;

  const valuationCards = [
    {
      id: 'land',
      titleNe: 'जम्मा जग्गा मूल्य',
      titleEn: 'Total Land Valuation',
      value: summary.finalLandValuation,
      sub: `${finalLabel}`,
    },
    {
      id: 'gross-building',
      titleNe: 'जम्मा संरचना मूल्य',
      titleEn: 'Gross Building Valuation',
      value: summary.finalGrossBuildingValuation,
      sub: `${finalLabel}`,
    },
    {
      id: 'depreciation',
      titleNe: 'जम्मा ह्रासकट्टी',
      titleEn: 'Cumulative Depreciation',
      value: summary.finalCumulativeDepreciation,
      sub: `${finalLabel}`,
    },
    {
      id: 'net-property',
      titleNe: 'खुद सम्पत्ति मूल्य',
      titleEn: 'Net Property Valuation',
      value: summary.finalTotalPropertyValuation,
      sub: `${finalLabel}`,
      highlight: true,
    },
  ];

  const cumulativeCards = [
    {
      id: 'total-tax',
      titleNe: 'जम्मा कर',
      titleEn: 'Total Property Tax',
      value: summary.totalTax,
      sub: `${startLabel} – ${finalLabel}`,
    },
    {
      id: 'total-penalty',
      titleNe: 'जम्मा जरिवाना',
      titleEn: 'Total Penalty',
      value: summary.totalPenalty,
      sub: `${startLabel} – ${finalLabel}`,
    },
    {
      id: 'grand-total',
      titleNe: 'कुल तिर्नुपर्ने रकम',
      titleEn: 'Grand Total Payable',
      value: summary.grandTotalPayable,
      sub: `${startLabel} – ${finalLabel}`,
      primary: true,
    },
  ];

  return (
    <section aria-label={language === 'ne' ? 'गणना सारांश' : 'Calculation Summary'} className="space-y-2">
      {/* Valuation group label + status */}
      <div className="m-0 flex flex-wrap items-center justify-between gap-2 text-xs leading-tight text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {language === 'ne'
              ? `अन्तिम आ.व. (${finalLabel}) मूल्याङ्कन र संचयी कर/जरिवाना (${startLabel}–${finalLabel})`
              : `Final FY (${finalLabel}) Valuation & Cumulative Tax/Penalty (${startLabel}–${finalLabel})`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {summary.hasFallback2083Warning && (
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                {language === 'ne'
                  ? '२०८२/८३ को दर अस्थायी रूपमा प्रयोग गरिएको'
                  : 'FY 2082/83 rate temporarily used'}
              </span>
            </span>
          )}
          {incomplete && (
            <span className="inline-flex items-center gap-1.5 font-medium text-red-700 dark:text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{language === 'ne' ? 'अपूर्ण गणना (Incomplete)' : 'Incomplete Calculation'}</span>
            </span>
          )}
        </div>
      </div>

      {/* Row 1: Final FY Valuation (4 cards) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {valuationCards.map((card) => (
          <div
            key={card.id}
            className={`rounded-xl border p-4 transition-colors ${
              card.highlight
                ? 'border-teal-300 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/25'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
                {language === 'ne' ? card.titleNe : card.titleEn}
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-500 whitespace-nowrap shrink-0">
                {language === 'ne' ? `आ.व. ${card.sub}` : `FY ${card.sub}`}
              </span>
            </div>
            <p className="mt-2 font-mono text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums truncate">
              {formatNPR(card.value, nepaliDigits)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {language === 'ne' ? card.titleEn : card.titleNe}
            </p>
          </div>
        ))}
      </div>

      {/* Row 2: Cumulative Tax, Penalty & Grand Total (3 cards) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cumulativeCards.map((card) => (
          <div
            key={card.id}
            className={`rounded-xl border p-4 transition-colors ${
              card.primary
                ? 'border-[#0f2942] dark:border-teal-600 bg-[#0f2942] dark:bg-slate-900 text-white'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <p
                className={`text-xs font-medium truncate ${
                  card.primary
                    ? 'text-teal-200'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {language === 'ne' ? card.titleNe : card.titleEn}
              </p>
              <span
                className={`text-[11px] whitespace-nowrap shrink-0 ${
                  card.primary ? 'text-slate-300' : 'text-slate-500 dark:text-slate-500'
                }`}
              >
                {language === 'ne' ? `संचयी · ${card.sub}` : `Cum. · ${card.sub}`}
              </span>
            </div>
            <p
              className={`mt-2 font-mono text-xl sm:text-2xl font-bold tracking-tight tabular-nums truncate ${
                card.primary
                  ? incomplete
                    ? 'text-amber-300'
                    : 'text-white'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {card.primary && incomplete
                ? language === 'ne'
                  ? 'अपूर्ण'
                  : 'Incomplete'
                : formatNPR(card.value, nepaliDigits)}
            </p>
            <p
              className={`mt-0.5 text-[11px] truncate ${
                card.primary
                  ? 'text-slate-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {card.primary && incomplete
                ? language === 'ne'
                  ? `आंशिक योग: ${formatNPR(card.value, nepaliDigits)}`
                  : `Partial sum: ${formatNPR(card.value, nepaliDigits)}`
                : language === 'ne'
                ? card.titleEn
                : card.titleNe}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
