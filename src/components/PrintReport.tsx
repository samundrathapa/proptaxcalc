import React from 'react';
import type { FullCalculationResult, TaxpayerInfo } from '../types/property';
import { getFiscalYearLabel } from '../utils/fiscalYear';
import {
  formatAreaRopani,
  formatAreaSqft,
  formatInteger,
  formatNPR,
  formatPercent,
} from '../utils/numberFormatter';

interface PrintReportProps {
  taxpayer: TaxpayerInfo;
  result: FullCalculationResult;
  nepaliDigits: boolean;
}

export const PrintReport: React.FC<PrintReportProps> = ({
  taxpayer,
  result,
  nepaliDigits,
}) => {
  const activeLand = result.finalLandParcels.filter((p) => !p.isEmpty);
  const activeBuildings = result.finalBuildings.filter((b) => !b.isEmpty);
  const startLabel = getFiscalYearLabel(taxpayer.startFiscalYear, nepaliDigits);
  const endLabel = getFiscalYearLabel(taxpayer.endFiscalYear, nepaliDigits);

  return (
    <div className="print-only bg-white text-black font-[var(--font-devanagari)]">
      {/* Header */}
      <div className="border-b-2 border-black pb-3 text-center">
        <p className="text-xs font-medium">ललितपुर महानगरपालिका · राजस्व प्रशासन</p>
        <h1 className="mt-1 text-lg font-bold">
          सम्पत्ति मूल्याङ्कन तथा वर्षगत सम्पत्ति कर गणना फारम
        </h1>
        <p className="text-[11px] text-neutral-700">
          Property Valuation &amp; Fiscal Year-wise Property Tax Calculation Sheet
        </p>
      </div>

      {/* Taxpayer info */}
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 border border-black/40 p-3 text-[11px] print-break-avoid">
        <div>
          <span className="font-semibold">करदाता / घरधनीको नाम: </span>
          <span>{taxpayer.ownerName || '—'}</span>
        </div>
        <div>
          <span className="font-semibold">करदाता नं. / सन्दर्भ नं.: </span>
          <span className="font-mono">{taxpayer.taxpayerNumber || '—'}</span>
        </div>
        <div>
          <span className="font-semibold">सम्पत्तिको ठेगाना: </span>
          <span>{taxpayer.address || '—'}</span>
        </div>
        <div>
          <span className="font-semibold">गणना आर्थिक वर्ष अवधि: </span>
          <span className="font-mono">
            {startLabel} – {endLabel}
          </span>
        </div>
      </div>

      {result.summary.hasFallback2083Warning && (
        <div className="mt-3 border border-black bg-neutral-100 px-3 py-1.5 text-[10px] font-semibold">
          चेतावनी: आ.व. २०८३/८४ को आधिकारिक दररेट उपलब्ध नभएकोले २०८२/८३ को दर अस्थायी रूपमा प्रयोग गरिएको।
        </div>
      )}

      {/* Land Parcels */}
      <div className="mt-4 print-break-avoid">
        <h2 className="mb-1.5 text-xs font-bold">१. जग्गाको विवरण (अन्तिम आ.व. {endLabel})</h2>
        <table className="w-full border-collapse border border-black text-[10px]">
          <thead>
            <tr className="bg-neutral-100">
              <th className="border border-black px-2 py-1 text-center">क्र.सं.</th>
              <th className="border border-black px-2 py-1 text-left">कित्ता नं.</th>
              <th className="border border-black px-2 py-1 text-center">वडा</th>
              <th className="border border-black px-2 py-1 text-left">समूह / उपसमूह</th>
              <th className="border border-black px-2 py-1 text-right">क्षेत्रफल (रोपनी)</th>
              <th className="border border-black px-2 py-1 text-right">वर्ग फिट</th>
              <th className="border border-black px-2 py-1 text-right">दररेट</th>
              <th className="border border-black px-2 py-1 text-right">मूल्याङ्कन (रु.)</th>
            </tr>
          </thead>
          <tbody>
            {activeLand.length === 0 ? (
              <tr>
                <td colSpan={8} className="border border-black px-2 py-2 text-center">
                  कुनै जग्गा कित्ता प्रविष्ट गरिएको छैन।
                </td>
              </tr>
            ) : (
              activeLand.map((p) => (
                <tr key={p.parcelId}>
                  <td className="border border-black px-2 py-1 text-center font-mono">
                    {formatInteger(p.serial, nepaliDigits)}
                  </td>
                  <td className="border border-black px-2 py-1 font-mono">{p.plotNumber || '—'}</td>
                  <td className="border border-black px-2 py-1 text-center font-mono">
                    {p.ward !== null ? formatInteger(p.ward, nepaliDigits) : '—'}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {p.group} — {p.subgroup}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {formatAreaRopani(p.areaRopani, nepaliDigits)}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {formatAreaSqft(p.areaSqft, nepaliDigits)}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {p.rate !== null ? formatNPR(p.rate, nepaliDigits, false) : '—'}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono font-semibold">
                    {formatNPR(p.valuation, nepaliDigits, false)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Buildings */}
      <div className="mt-4 print-break-avoid">
        <h2 className="mb-1.5 text-xs font-bold">२. घर / संरचनाको विवरण (अन्तिम आ.व. {endLabel})</h2>
        <table className="w-full border-collapse border border-black text-[10px]">
          <thead>
            <tr className="bg-neutral-100">
              <th className="border border-black px-2 py-1 text-center">क्र.सं.</th>
              <th className="border border-black px-2 py-1 text-center">निर्माण आ.व.</th>
              <th className="border border-black px-2 py-1 text-left">संरचनाको प्रकार</th>
              <th className="border border-black px-2 py-1 text-right">क्षेत्रफल (व.फि.)</th>
              <th className="border border-black px-2 py-1 text-right">लागू दर</th>
              <th className="border border-black px-2 py-1 text-right">ह्रास दर</th>
              <th className="border border-black px-2 py-1 text-right">कुल मूल्य</th>
              <th className="border border-black px-2 py-1 text-right">संचित ह्रास</th>
              <th className="border border-black px-2 py-1 text-right">खुद मूल्य</th>
            </tr>
          </thead>
          <tbody>
            {activeBuildings.length === 0 ? (
              <tr>
                <td colSpan={9} className="border border-black px-2 py-2 text-center">
                  कुनै संरचना प्रविष्ट गरिएको छैन।
                </td>
              </tr>
            ) : (
              activeBuildings.map((b) => (
                <tr key={b.buildingId}>
                  <td className="border border-black px-2 py-1 text-center font-mono">
                    {formatInteger(b.serial, nepaliDigits)}
                  </td>
                  <td className="border border-black px-2 py-1 text-center font-mono">
                    {b.constructionYear !== null
                      ? getFiscalYearLabel(b.constructionYear, nepaliDigits)
                      : '—'}
                  </td>
                  <td className="border border-black px-2 py-1">{b.appliedCategoryName}</td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {formatAreaSqft(b.areaSqft, nepaliDigits)}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {formatNPR(b.applicableRate, nepaliDigits, false)}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {formatPercent(b.depreciationRate, nepaliDigits)}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {formatNPR(b.grossValue, nepaliDigits, false)}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono">
                    {formatNPR(b.cumulativeDepreciation, nepaliDigits, false)}
                  </td>
                  <td className="border border-black px-2 py-1 text-right font-mono font-semibold">
                    {formatNPR(b.netValue, nepaliDigits, false)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Yearly Table */}
      <div className="mt-4">
        <h2 className="mb-1.5 text-xs font-bold">३. वर्षगत मूल्याङ्कन, कर तथा जरिवाना तालिका</h2>
        <table className="w-full border-collapse border border-black text-[9.5px]">
          <thead>
            <tr className="bg-neutral-100">
              <th className="border border-black px-1.5 py-1 text-center">क्र.सं.</th>
              <th className="border border-black px-1.5 py-1 text-center">आ.व.</th>
              <th className="border border-black px-1.5 py-1 text-right">जग्गा मूल्य</th>
              <th className="border border-black px-1.5 py-1 text-right">कुल संरचना</th>
              <th className="border border-black px-1.5 py-1 text-right">वर्षको ह्रास</th>
              <th className="border border-black px-1.5 py-1 text-right">सञ्चित ह्रास</th>
              <th className="border border-black px-1.5 py-1 text-right">खुद संरचना</th>
              <th className="border border-black px-1.5 py-1 text-right">जम्मा मूल्याङ्कन</th>
              <th className="border border-black px-1.5 py-1 text-center">प्रणाली</th>
              <th className="border border-black px-1.5 py-1 text-right">वार्षिक कर</th>
              <th className="border border-black px-1.5 py-1 text-right">जरिवाना</th>
              <th className="border border-black px-1.5 py-1 text-right">जम्मा रकम</th>
            </tr>
          </thead>
          <tbody>
            {result.yearlyResults.map((row) => (
              <tr key={row.fiscalYear}>
                <td className="border border-black px-1.5 py-1 text-center font-mono">
                  {formatInteger(row.serial, nepaliDigits)}
                </td>
                <td className="border border-black px-1.5 py-1 text-center font-mono whitespace-nowrap">
                  {getFiscalYearLabel(row.fiscalYear, nepaliDigits)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.landValuation, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.grossBuildingValuation, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.annualDepreciation, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.cumulativeDepreciation, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.netBuildingValuation, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.totalPropertyValuation, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-center font-mono">
                  {row.taxDetail.regimeId}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.annualTax, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono">
                  {formatNPR(row.penalty, nepaliDigits, false)}
                </td>
                <td className="border border-black px-1.5 py-1 text-right font-mono font-semibold">
                  {formatNPR(row.annualPayable, nepaliDigits, false)}
                </td>
              </tr>
            ))}
            <tr className="bg-neutral-100 font-bold">
              <td colSpan={9} className="border border-black px-2 py-1.5 text-right">
                कुल तिर्नुपर्ने रकम योग
              </td>
              <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                {formatNPR(result.summary.totalTax, nepaliDigits, false)}
              </td>
              <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                {formatNPR(result.summary.totalPenalty, nepaliDigits, false)}
              </td>
              <td className="border border-black px-1.5 py-1.5 text-right font-mono">
                {formatNPR(result.summary.grandTotalPayable, nepaliDigits)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Signatures */}
      <div className="mt-10 grid grid-cols-2 gap-12 text-[11px] print-break-avoid">
        <div className="pt-8 border-t border-black text-center">
          <p className="font-semibold">तयार गर्ने (Prepared By)</p>
          <p className="text-neutral-600 mt-0.5">नाम / पद / मिति</p>
        </div>
        <div className="pt-8 border-t border-black text-center">
          <p className="font-semibold">प्रमाणित गर्ने (Verified By)</p>
          <p className="text-neutral-600 mt-0.5">नाम / पद / मिति</p>
        </div>
      </div>
    </div>
  );
};
