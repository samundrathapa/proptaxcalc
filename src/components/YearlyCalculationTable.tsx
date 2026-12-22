import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import type { Language, YearlyCalculationRow } from '../types/property';
import { getFiscalYearLabel } from '../utils/fiscalYear';
import { formatInteger, formatNPR } from '../utils/numberFormatter';
import { CalculationBreakdown } from './CalculationBreakdown';
import { Pagination } from './Pagination';

const PAGE_SIZE = 20;

interface YearlyCalculationTableProps {
  rows: YearlyCalculationRow[];
  totalTax: number;
  totalPenalty: number;
  grandTotal: number;
  language: Language;
  nepaliDigits: boolean;
  isValidRange: boolean;
}

export const YearlyCalculationTable: React.FC<YearlyCalculationTableProps> = ({
  rows,
  totalTax,
  totalPenalty,
  grandTotal,
  language,
  nepaliDigits,
  isValidRange,
}) => {
  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  }, [rows, safePage]);

  const toggleYear = (fy: number) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(fy)) next.delete(fy);
      else next.add(fy);
      return next;
    });
  };

  const allExpanded = rows.length > 0 && expandedYears.size === rows.length;
  const toggleAll = () => {
    if (allExpanded) {
      setExpandedYears(new Set());
    } else {
      setExpandedYears(new Set(rows.map((r) => r.fiscalYear)));
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-3 py-3 sm:px-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {language === 'ne'
              ? '४. वर्षगत सम्पत्ति मूल्याङ्कन तथा कर गणना तालिका'
              : '4. Fiscal Year-wise Valuation & Tax Ledger'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {language === 'ne'
              ? 'कुनै वर्षमा क्लिक गरी जग्गा, संरचना, ह्रासकट्टी र कर स्ल्याबको विस्तृत विवरण हेर्नुहोस्'
              : 'Click any fiscal year row to inspect parcel rates, building depreciation, and tax slab details'}
          </p>
        </div>

        {rows.length > 0 && (
          <button
            type="button"
            onClick={toggleAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp className="h-3.5 w-3.5" />
                <span>{language === 'ne' ? 'सबै संक्षिप्त' : 'Collapse All'}</span>
              </>
            ) : (
              <>
                <ChevronsUpDown className="h-3.5 w-3.5" />
                <span>{language === 'ne' ? 'सबै विस्तार' : 'Expand All'}</span>
              </>
            )}
          </button>
        )}
      </div>

      {!isValidRange || rows.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {language === 'ne'
            ? 'कृपया मान्य सुरुआती र अन्तिम आर्थिक वर्ष छान्नुहोस्।'
            : 'Please select a valid starting and ending fiscal year range.'}
        </div>
      ) : (
        <>
          {/* Desktop 12-column financial ledger */}
          <div className="hidden xl:block overflow-x-auto ledger-scroll">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <th className="w-10 px-3 py-3 text-center">
                    {language === 'ne' ? 'क्र.सं.' : 'S.N.'}
                  </th>
                  <th className="px-3 py-3 whitespace-nowrap">
                    {language === 'ne' ? 'आर्थिक वर्ष' : 'Fiscal Year'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'जग्गाको मूल्याङ्कन' : 'Land Val.'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'कुल संरचना मूल्य' : 'Gross Bldg.'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'वर्षको ह्रास' : 'Yr. Dep.'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'सञ्चित ह्रास' : 'Cum. Dep.'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'संरचना खुद मूल्य' : 'Net Bldg.'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'जम्मा मूल्याङ्कन' : 'Total Val.'}
                  </th>
                  <th className="px-3 py-3 text-center whitespace-nowrap">
                    {language === 'ne' ? 'कर प्रणाली' : 'Regime'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'वार्षिक कर' : 'Annual Tax'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'जरिवाना' : 'Penalty'}
                  </th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">
                    {language === 'ne' ? 'जम्मा रकम' : 'Payable'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedRows.map((row) => {
                  const isOpen = expandedYears.has(row.fiscalYear);
                  const fyText = getFiscalYearLabel(row.fiscalYear, nepaliDigits);
                  return (
                    <React.Fragment key={row.fiscalYear}>
                      <tr
                        onClick={() => toggleYear(row.fiscalYear)}
                        className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                          isOpen ? 'bg-teal-50/30 dark:bg-teal-950/20' : ''
                        }`}
                      >
                        <td className="px-3 py-2.5 text-center font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            {formatInteger(row.serial, nepaliDigits)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <span>{fyText}</span>
                            {row.hasFallback2083Warning && (
                              <AlertTriangle
                                className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                                aria-label="FY 2082/83 rate temporarily used"
                              />
                            )}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatNPR(row.landValuation, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatNPR(row.grossBuildingValuation, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {formatNPR(row.annualDepreciation, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {formatNPR(row.cumulativeDepreciation, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatNPR(row.netBuildingValuation, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                          {formatNPR(row.totalPropertyValuation, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {row.taxDetail.regimeId}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatNPR(row.annualTax, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatNPR(row.penalty, nepaliDigits, false)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-[#0f2942] dark:text-teal-300">
                          {formatNPR(row.annualPayable, nepaliDigits, false)}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={12} className="p-0 border-t border-slate-200 dark:border-slate-800">
                            <CalculationBreakdown
                              row={row}
                              language={language}
                              nepaliDigits={nepaliDigits}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-semibold text-slate-900 dark:text-slate-100">
                  <td colSpan={9} className="px-3 py-3 text-right text-xs">
                    {language === 'ne'
                      ? 'कुल संचयी योग (मूल्याङ्कन योग गरिएको छैन)'
                      : 'Cumulative Payable Totals (Valuations are not summed)'}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums">
                    {formatNPR(totalTax, nepaliDigits, false)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums">
                    {formatNPR(totalPenalty, nepaliDigits, false)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-sm text-[#0f2942] dark:text-teal-300 tabular-nums">
                    {formatNPR(grandTotal, nepaliDigits)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Mobile & Tablet expandable cards */}
          <div className="xl:hidden divide-y divide-slate-200 dark:divide-slate-800">
            {paginatedRows.map((row) => {
              const isOpen = expandedYears.has(row.fiscalYear);
              const fyText = getFiscalYearLabel(row.fiscalYear, nepaliDigits);
              return (
                <div key={row.fiscalYear}>
                  <button
                    type="button"
                    onClick={() => toggleYear(row.fiscalYear)}
                    className="w-full px-4 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {language === 'ne' ? `आ.व. ${fyText}` : `FY ${fyText}`}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          · {language === 'ne' ? `प्रणाली ${row.taxDetail.regimeId}` : `Regime ${row.taxDetail.regimeId}`}
                        </span>
                        {row.hasFallback2083Warning && (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        )}
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#0f2942] dark:text-teal-300 shrink-0">
                        {formatNPR(row.annualPayable, nepaliDigits)}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 pl-6 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex justify-between gap-2">
                        <span>{language === 'ne' ? 'जग्गा' : 'Land'}</span>
                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatNPR(row.landValuation, nepaliDigits, false)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>{language === 'ne' ? 'खुद संरचना' : 'Net Bldg'}</span>
                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatNPR(row.netBuildingValuation, nepaliDigits, false)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>{language === 'ne' ? 'कर' : 'Tax'}</span>
                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatNPR(row.annualTax, nepaliDigits, false)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>{language === 'ne' ? 'जरिवाना' : 'Penalty'}</span>
                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatNPR(row.penalty, nepaliDigits, false)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-200 dark:border-slate-800">
                      <CalculationBreakdown
                        row={row}
                        language={language}
                        nepaliDigits={nepaliDigits}
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Mobile Total Row */}
            <div className="bg-slate-50 dark:bg-slate-800/70 px-4 py-3.5 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{language === 'ne' ? 'जम्मा कर' : 'Total Tax'}</span>
                <span className="font-mono font-medium tabular-nums">
                  {formatNPR(totalTax, nepaliDigits)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{language === 'ne' ? 'जम्मा जरिवाना' : 'Total Penalty'}</span>
                <span className="font-mono font-medium tabular-nums">
                  {formatNPR(totalPenalty, nepaliDigits)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 text-sm font-semibold text-[#0f2942] dark:text-teal-300">
                <span>{language === 'ne' ? 'कुल तिर्नुपर्ने रकम' : 'Grand Total Payable'}</span>
                <span className="font-mono tabular-nums">
                  {formatNPR(grandTotal, nepaliDigits)}
                </span>
              </div>
            </div>
          </div>

          <Pagination
            currentPage={safePage}
            totalItems={rows.length}
            pageSize={PAGE_SIZE}
            language={language}
            nepaliDigits={nepaliDigits}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </section>
  );
};
