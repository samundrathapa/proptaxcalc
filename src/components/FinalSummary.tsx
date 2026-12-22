import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Printer,
  RotateCcw,
  Save,
} from 'lucide-react';
import type {
  CalculationSummary,
  Language,
  ValidationIssue,
} from '../types/property';
import { getFiscalYearLabel } from '../utils/fiscalYear';
import {
  formatAreaRopani,
  formatAreaSqft,
  formatInteger,
  formatNPR,
} from '../utils/numberFormatter';

interface FinalSummaryProps {
  summary: CalculationSummary;
  validationIssues: ValidationIssue[];
  language: Language;
  nepaliDigits: boolean;
  onSave: () => void;
  onPrint: () => void;
  onExportJson: () => void;
  onReset: () => void;
}

export const FinalSummary: React.FC<FinalSummaryProps> = ({
  summary,
  validationIssues,
  language,
  nepaliDigits,
  onSave,
  onPrint,
  onExportJson,
  onReset,
}) => {
  const errorIssues = validationIssues.filter((i) => i.severity === 'error');
  const finalFyLabel = getFiscalYearLabel(summary.finalFiscalYear, nepaliDigits);

  const metrics = [
    {
      labelNe: 'कुल जग्गा क्षेत्रफल',
      labelEn: 'Total Land Area',
      value: `${formatAreaRopani(summary.totalLandAreaRopani, nepaliDigits)} ${language === 'ne' ? 'रोपनी' : 'Ropani'} (${formatAreaSqft(summary.totalLandAreaSqft, nepaliDigits)} ${language === 'ne' ? 'व.फि.' : 'sq.ft'})`,
    },
    {
      labelNe: 'कुल संरचना क्षेत्रफल',
      labelEn: 'Total Building Area',
      value: `${formatAreaSqft(summary.totalBuildingAreaSqft, nepaliDigits)} ${language === 'ne' ? 'वर्ग फिट' : 'sq.ft'}`,
    },
    {
      labelNe: 'जग्गा कित्ता / संरचना संख्या',
      labelEn: 'Parcels / Structures',
      value: `${formatInteger(summary.landParcelCount, nepaliDigits)} / ${formatInteger(summary.buildingCount, nepaliDigits)}`,
    },
    {
      labelNe: `जग्गा मूल्याङ्कन (${finalFyLabel})`,
      labelEn: `Land Valuation (${finalFyLabel})`,
      value: formatNPR(summary.finalLandValuation, nepaliDigits),
    },
    {
      labelNe: `कुल संरचना मूल्य (${finalFyLabel})`,
      labelEn: `Gross Building Val. (${finalFyLabel})`,
      value: formatNPR(summary.finalGrossBuildingValuation, nepaliDigits),
    },
    {
      labelNe: `सञ्चित ह्रासकट्टी (${finalFyLabel})`,
      labelEn: `Cum. Depreciation (${finalFyLabel})`,
      value: formatNPR(summary.finalCumulativeDepreciation, nepaliDigits),
    },
    {
      labelNe: `खुद संरचना मूल्य (${finalFyLabel})`,
      labelEn: `Net Building Val. (${finalFyLabel})`,
      value: formatNPR(summary.finalNetBuildingValuation, nepaliDigits),
    },
    {
      labelNe: `जम्मा सम्पत्ति मूल्य (${finalFyLabel})`,
      labelEn: `Total Property Val. (${finalFyLabel})`,
      value: formatNPR(summary.finalTotalPropertyValuation, nepaliDigits),
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {language === 'ne'
              ? '५. अन्तिम गणना सारांश तथा कार्यहरू'
              : '5. Final Calculation Summary & Actions'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {language === 'ne'
              ? 'सबै त्रुटि समाधान भएपछि मात्र अन्तिम रिपोर्ट प्रमाणीकरण र सेभ गर्न सकिन्छ'
              : 'Final report confirmation is enabled once all required validations pass'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          {summary.isComplete ? (
            <span className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>{language === 'ne' ? 'गणना पूर्ण र प्रमाणित' : 'Complete & Ready'}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400">
              <AlertCircle className="h-4 w-4" />
              <span>{language === 'ne' ? 'अपूर्ण गणना (Incomplete)' : 'Incomplete Calculation'}</span>
            </span>
          )}
        </div>
      </div>

      {/* Warning / Errors */}
      {summary.hasFallback2083Warning && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="font-medium">
            {language === 'ne'
              ? '२०८२/८३ को दर अस्थायी रूपमा प्रयोग गरिएको (आ.व. २०८३/८४ को लागि)'
              : 'FY 2082/83 rate temporarily used for FY 2083/84'}
          </span>
        </div>
      )}

      {errorIssues.length > 0 && (
        <div className="mt-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 p-3.5">
          <p className="mb-1.5 text-xs font-semibold text-red-800 dark:text-red-300">
            {language === 'ne'
              ? `निम्न ${formatInteger(errorIssues.length, nepaliDigits)} वटा त्रुटि सुधार गर्नुहोस्:`
              : `Please resolve the following ${errorIssues.length} validation issue(s):`}
          </p>
          <ul className="space-y-1 text-xs text-red-700 dark:text-red-300 list-disc list-inside">
            {errorIssues.slice(0, 8).map((err) => (
              <li key={err.id}>{language === 'ne' ? err.messageNe : err.messageEn}</li>
            ))}
            {errorIssues.length > 8 && (
              <li>
                {language === 'ne'
                  ? `...र थप ${formatInteger(errorIssues.length - 8, nepaliDigits)} वटा`
                  : `...and ${errorIssues.length - 8} more`}
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Detailed metrics grid */}
      <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m, idx) => (
          <div key={idx} className="border-b border-slate-100 dark:border-slate-800 pb-2">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {language === 'ne' ? m.labelNe : m.labelEn}
            </p>
            <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-slate-900 dark:text-slate-100">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Prominent payable totals */}
      <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-[#0f2942] dark:bg-slate-950 border border-[#0f2942] dark:border-slate-800 p-4 sm:p-5 text-white sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-300">
            {language === 'ne' ? 'जम्मा ऐतिहासिक सम्पत्ति कर' : 'Total Historical Property Tax'}
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
            {formatNPR(summary.totalTax, nepaliDigits)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-300">
            {language === 'ne' ? 'जम्मा जरिवाना' : 'Total Penalty'}
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
            {formatNPR(summary.totalPenalty, nepaliDigits)}
          </p>
        </div>
        <div>
          <p className="text-xs text-teal-200 font-medium">
            {language === 'ne' ? 'कुल तिर्नुपर्ने रकम' : 'Grand Total Payable'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
            {summary.isComplete
              ? formatNPR(summary.grandTotalPayable, nepaliDigits)
              : language === 'ne'
              ? 'अपूर्ण (Incomplete)'
              : 'Incomplete'}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:border-red-300 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{language === 'ne' ? 'रिसेट गर्नुहोस्' : 'Reset'}</span>
        </button>

        <button
          type="button"
          onClick={onExportJson}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>{language === 'ne' ? 'JSON निर्यात' : 'Export JSON'}</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={!summary.isComplete}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2942] hover:bg-[#163a5c] dark:bg-slate-700 dark:hover:bg-slate-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="h-4 w-4" />
          <span>{language === 'ne' ? 'गणना सेभ गर्नुहोस्' : 'Save Calculation'}</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          disabled={!summary.isComplete}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="h-4 w-4" />
          <span>{language === 'ne' ? 'प्रिन्ट / PDF फारम' : 'Print / Save PDF'}</span>
        </button>
      </div>
    </section>
  );
};
