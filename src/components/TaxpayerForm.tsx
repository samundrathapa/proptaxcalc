import React from 'react';
import { AlertCircle } from 'lucide-react';
import type { Language, TaxpayerInfo, ValidationIssue } from '../types/property';
import { getAllFiscalYears, getFiscalYearLabel } from '../utils/fiscalYear';

interface TaxpayerFormProps {
  taxpayer: TaxpayerInfo;
  onChange: (next: TaxpayerInfo) => void;
  language: Language;
  nepaliDigits: boolean;
  issues: ValidationIssue[];
}

export const TaxpayerForm: React.FC<TaxpayerFormProps> = ({
  taxpayer,
  onChange,
  language,
  nepaliDigits,
  issues,
}) => {
  const fiscalYears = getAllFiscalYears();
  const rangeError = issues.find((i) => i.scope === 'taxpayer' && i.severity === 'error');

  const update = <K extends keyof TaxpayerInfo>(field: K, value: TaxpayerInfo[K]) => {
    onChange({ ...taxpayer, [field]: value });
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {language === 'ne'
              ? '१. करदाता तथा सम्पत्तिको विवरण'
              : '1. Taxpayer & Property Information'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {language === 'ne'
              ? 'करदाताको आधारभूत विवरण र कर गणना आर्थिक वर्ष अवधि (२०५८/५९–२०८३/८४)'
              : 'Basic owner details and fiscal year calculation period (2058/59–2083/84)'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <label
            htmlFor="owner-name"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'करदाता / घरधनीको नाम' : 'Taxpayer / Owner Name'}
          </label>
          <input
            id="owner-name"
            type="text"
            value={taxpayer.ownerName}
            onChange={(e) => update('ownerName', e.target.value)}
            placeholder={language === 'ne' ? 'नाम लेख्नुहोस्' : 'Enter owner name'}
            className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="taxpayer-number"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne'
              ? 'करदाता नं. / कित्ता सन्दर्भ नं.'
              : 'Taxpayer No. / Plot Ref.'}
          </label>
          <input
            id="taxpayer-number"
            type="text"
            value={taxpayer.taxpayerNumber}
            onChange={(e) => update('taxpayerNumber', e.target.value)}
            placeholder={language === 'ne' ? 'उदा. LMP-१२३४ / कि.नं.' : 'e.g. LMP-1234'}
            className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="property-address"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'सम्पत्तिको ठेगाना (ऐच्छिक)' : 'Property Address (Optional)'}
          </label>
          <input
            id="property-address"
            type="text"
            value={taxpayer.address}
            onChange={(e) => update('address', e.target.value)}
            placeholder={language === 'ne' ? 'टोल / वडा, ललितपुर' : 'Street / Ward, Lalitpur'}
            className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="start-fy"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'सुरुआती आर्थिक वर्ष' : 'Starting Fiscal Year'}
          </label>
          <select
            id="start-fy"
            value={taxpayer.startFiscalYear}
            onChange={(e) => update('startFiscalYear', Number(e.target.value))}
            className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
          >
            {fiscalYears.map((fy) => (
              <option key={fy} value={fy}>
                {getFiscalYearLabel(fy, nepaliDigits)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="end-fy"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'अन्तिम आर्थिक वर्ष' : 'Ending Fiscal Year'}
          </label>
          <select
            id="end-fy"
            value={taxpayer.endFiscalYear}
            onChange={(e) => update('endFiscalYear', Number(e.target.value))}
            className={`w-full min-h-[40px] rounded-lg border bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none ${
              rangeError
                ? 'border-red-500 dark:border-red-500'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            {fiscalYears.map((fy) => (
              <option key={fy} value={fy}>
                {getFiscalYearLabel(fy, nepaliDigits)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rangeError && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-800 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{language === 'ne' ? rangeError.messageNe : rangeError.messageEn}</span>
        </div>
      )}
    </section>
  );
};
