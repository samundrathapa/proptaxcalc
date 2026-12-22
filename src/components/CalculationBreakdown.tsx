import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Language, YearlyCalculationRow } from '../types/property';
import {
  formatAreaRopani,
  formatAreaSqft,
  formatInteger,
  formatNPR,
  formatPercent,
} from '../utils/numberFormatter';

interface CalculationBreakdownProps {
  row: YearlyCalculationRow;
  language: Language;
  nepaliDigits: boolean;
}

export const CalculationBreakdown: React.FC<CalculationBreakdownProps> = ({
  row,
  language,
  nepaliDigits,
}) => {
  const activeParcels = row.landParcels.filter((p) => !p.isEmpty);
  const activeBuildings = row.buildings.filter((b) => !b.isEmpty);

  return (
    <div className="space-y-4 bg-slate-50 dark:bg-slate-950/60 p-4 text-xs">
      {row.hasFallback2083Warning && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="font-medium">
            {language === 'ne'
              ? '२०८२/८३ को दर अस्थायी रूपमा प्रयोग गरिएको'
              : 'FY 2082/83 rate temporarily used for FY 2083/84'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Land Parcel Breakdown */}
        <div>
          <h4 className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            {language === 'ne' ? 'जग्गा कित्तागत विवरण' : 'Land Parcel Breakdown'}
          </h4>
          {activeParcels.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">
              {language === 'ne' ? 'कुनै सक्रिय जग्गा कित्ता छैन।' : 'No active land parcels.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-2.5 py-2 font-medium">#</th>
                    <th className="px-2.5 py-2 font-medium">
                      {language === 'ne' ? 'वडा / उपसमूह' : 'Ward / Subgroup'}
                    </th>
                    <th className="px-2.5 py-2 text-right font-medium">
                      {language === 'ne' ? 'रोपनी' : 'Ropani'}
                    </th>
                    <th className="px-2.5 py-2 text-right font-medium">
                      {language === 'ne' ? 'लागू दर' : 'Applied Rate'}
                    </th>
                    <th className="px-2.5 py-2 text-right font-medium">
                      {language === 'ne' ? 'मूल्याङ्कन' : 'Valuation'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeParcels.map((lp) => (
                    <tr key={lp.parcelId}>
                      <td className="px-2.5 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {formatInteger(lp.serial, nepaliDigits)}
                      </td>
                      <td className="px-2.5 py-2 text-slate-800 dark:text-slate-200">
                        <div className="font-medium">
                          {lp.ward !== null
                            ? language === 'ne'
                              ? `वडा ${formatInteger(lp.ward, nepaliDigits)}`
                              : `Ward ${lp.ward}`
                            : '—'}
                          {lp.plotNumber ? ` · ${lp.plotNumber}` : ''}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                          {lp.subgroup || lp.group || '—'}
                        </div>
                        {lp.usedFallback2083 && (
                          <div className="text-[10px] text-amber-700 dark:text-amber-400">
                            {language === 'ne'
                              ? '२०८२/८३ को दर अस्थायी रूपमा प्रयोग गरिएको'
                              : 'Temp. FY 2082/83 rate'}
                          </div>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatAreaRopani(lp.areaRopani, nepaliDigits)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {lp.rate !== null ? formatNPR(lp.rate, nepaliDigits, false) : '—'}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                        {lp.isComplete
                          ? formatNPR(lp.valuation, nepaliDigits, false)
                          : language === 'ne'
                          ? 'अपूर्ण'
                          : 'Incomplete'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Building Breakdown */}
        <div>
          <h4 className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            {language === 'ne'
              ? 'संरचना तथा ह्रासकट्टी विवरण'
              : 'Building & Depreciation Breakdown'}
          </h4>
          {activeBuildings.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">
              {language === 'ne' ? 'कुनै सक्रिय संरचना छैन।' : 'No active building structures.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-2.5 py-2 font-medium">
                      {language === 'ne' ? 'संरचना' : 'Structure'}
                    </th>
                    <th className="px-2.5 py-2 text-right font-medium">
                      {language === 'ne' ? 'उमेर' : 'Age'}
                    </th>
                    <th className="px-2.5 py-2 text-right font-medium">
                      {language === 'ne' ? 'दर' : 'Rate'}
                    </th>
                    <th className="px-2.5 py-2 text-right font-medium">
                      {language === 'ne' ? 'ह्रास (वर्ष/संचित)' : 'Dep (Yr/Cum)'}
                    </th>
                    <th className="px-2.5 py-2 text-right font-medium">
                      {language === 'ne' ? 'खुद मूल्य' : 'Net Value'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeBuildings.map((b) => (
                    <tr key={b.buildingId}>
                      <td className="px-2.5 py-2 text-slate-800 dark:text-slate-200">
                        <div className="font-medium truncate max-w-[160px]" title={b.appliedCategoryName}>
                          #{formatInteger(b.serial, nepaliDigits)} {b.appliedCategoryName || '—'}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {formatAreaSqft(b.areaSqft, nepaliDigits)} {language === 'ne' ? 'वर्ग फिट' : 'sq.ft'} ·{' '}
                          {formatPercent(b.depreciationRate, nepaliDigits)}
                        </div>
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {b.beforeConstruction
                          ? language === 'ne'
                            ? 'पूर्व'
                            : 'Pre'
                          : `${formatInteger(b.eligibleAge, nepaliDigits)}/${formatInteger(b.maxYears, nepaliDigits)}`}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatNPR(b.applicableRate, nepaliDigits, false)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        <div>{formatNPR(b.annualDepreciation, nepaliDigits, false)}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {formatNPR(b.cumulativeDepreciation, nepaliDigits, false)}
                        </div>
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                        {b.isComplete
                          ? formatNPR(b.netValue, nepaliDigits, false)
                          : language === 'ne'
                          ? 'अपूर्ण'
                          : 'Incomplete'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Tax Slab Breakdown + Penalty */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {language === 'ne'
              ? `कर स्ल्याब गणना विवरण — ${row.taxDetail.regimeLabelNe}`
              : `Tax Slab Breakdown — ${row.taxDetail.regimeLabelEn}`}
          </h4>
          {row.taxDetail.usedOldRegimeFloor && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
              {language === 'ne'
                ? 'पुरानो कर प्रणाली (A) को रकम बढी भएकोले सोही न्यूनतम कर लागू गरियो'
                : 'Regime A floor applied because transition formula yielded less'}
            </span>
          )}
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left text-[11px]">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2 font-medium">
                  {language === 'ne' ? 'कर स्ल्याब / विवरण' : 'Slab / Component'}
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  {language === 'ne' ? 'करयोग्य रकम' : 'Taxable Amount'}
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  {language === 'ne' ? 'दर' : 'Rate'}
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  {language === 'ne' ? 'रकम (रु.)' : 'Amount (NPR)'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {row.taxDetail.slabs.map((slab, i) => (
                <tr key={i}>
                  <td className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                    {language === 'ne' ? slab.labelNe : slab.labelEn}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {slab.isFixed ? '—' : formatNPR(slab.taxableAmount, nepaliDigits, false)}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {slab.isFixed
                      ? language === 'ne'
                        ? 'स्थिर'
                        : 'Fixed'
                      : formatPercent(slab.rate, nepaliDigits)}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatNPR(slab.taxAmount, nepaliDigits, false)}
                  </td>
                </tr>
              ))}
              {row.taxDetail.oldRegimeComparisonTax !== undefined && (
                <tr className="bg-slate-50/70 dark:bg-slate-800/30">
                  <td colSpan={3} className="px-3 py-1.5 text-slate-600 dark:text-slate-400">
                    {language === 'ne'
                      ? 'प्रणाली A तुलनात्मक कर (न्यूनतम सीमा जाँच)'
                      : 'Regime A comparison tax (minimum floor check)'}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {formatNPR(row.taxDetail.oldRegimeComparisonTax, nepaliDigits, false)}
                  </td>
                </tr>
              )}
              <tr className="bg-slate-50 dark:bg-slate-800/40 font-medium">
                <td colSpan={3} className="px-3 py-1.5 text-slate-800 dark:text-slate-200">
                  {language === 'ne' ? 'लागू वार्षिक कर' : 'Applied Annual Tax'}
                </td>
                <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatNPR(row.annualTax, nepaliDigits, false)}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                  {language === 'ne' ? 'जरिवाना' : 'Penalty'}
                </td>
                <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {formatPercent(row.taxDetail.penaltyRate, nepaliDigits)}
                </td>
                <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatNPR(row.penalty, nepaliDigits, false)}
                </td>
              </tr>
              <tr className="bg-teal-50/70 dark:bg-teal-950/30 font-semibold">
                <td colSpan={3} className="px-3 py-2 text-teal-900 dark:text-teal-200">
                  {language === 'ne' ? 'सो वर्षको कुल तिर्नुपर्ने रकम' : 'Annual Total Payable'}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums text-teal-900 dark:text-teal-200">
                  {formatNPR(row.annualPayable, nepaliDigits)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
