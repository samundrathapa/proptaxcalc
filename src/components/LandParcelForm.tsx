import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import {
  getAvailableWards,
  getGroupsForWard,
  getSubgroupsForWardAndGroup,
} from '../services/landCalculator';
import type {
  AreaEntryMethod,
  LandParcelInput,
  LandParcelYearResult,
  Language,
  MasterData,
} from '../types/property';
import {
  formatAreaRopani,
  formatAreaSqft,
  formatInteger,
  formatNPR,
} from '../utils/numberFormatter';
import { SearchableSelect } from './SearchableSelect';

const MAX_LAND_PARCELS = 5;

interface LandParcelFormProps {
  parcels: LandParcelInput[];
  finalResults: LandParcelYearResult[];
  masterData: MasterData;
  language: Language;
  nepaliDigits: boolean;
  onChange: (next: LandParcelInput[]) => void;
  onOpenRateSettings: () => void;
}

export const LandParcelForm: React.FC<LandParcelFormProps> = ({
  parcels,
  finalResults,
  masterData,
  language,
  nepaliDigits,
  onChange,
  onOpenRateSettings,
}) => {
  const wards = getAvailableWards(masterData.landRates);
  const wardOptions = wards.map((w) => ({
    value: String(w),
    label: language === 'ne' ? `वडा नं. ${formatInteger(w, nepaliDigits)}` : `Ward ${w}`,
    searchText: `${w} ward वडा`,
  }));

  const isMasterEmpty = masterData.landRates.length === 0;

  const updateParcel = (id: string, patch: Partial<LandParcelInput>) => {
    onChange(parcels.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleWardChange = (id: string, value: string) => {
    const ward = value ? Number(value) : null;
    updateParcel(id, { ward, group: '', subgroupId: null });
  };

  const handleGroupChange = (id: string, group: string) => {
    updateParcel(id, { group, subgroupId: null });
  };

  const handleSubgroupChange = (id: string, value: string) => {
    const subgroupId = value ? Number(value) : null;
    updateParcel(id, { subgroupId });
  };

  const handleMethodSwitch = (id: string, method: AreaEntryMethod) => {
    if (method === 'rapd') {
      updateParcel(id, { areaMethod: 'rapd', squareFeet: '' });
    } else {
      updateParcel(id, {
        areaMethod: 'sqft',
        ropani: '',
        aana: '',
        paisa: '',
        daam: '',
      });
    }
  };

  const addParcel = () => {
    if (parcels.length >= MAX_LAND_PARCELS) return;
    onChange([
      ...parcels,
      {
        id: `land-${Date.now()}-${parcels.length + 1}`,
        plotNumber: '',
        ward: null,
        group: '',
        subgroupId: null,
        areaMethod: 'rapd',
        ropani: '',
        aana: '',
        paisa: '',
        daam: '',
        squareFeet: '',
      },
    ]);
  };

  const removeParcel = (id: string) => {
    if (parcels.length <= 1) {
      // Reset single remaining row to blank
      onChange([
        {
          id: 'land-1',
          plotNumber: '',
          ward: null,
          group: '',
          subgroupId: null,
          areaMethod: 'rapd',
          ropani: '',
          aana: '',
          paisa: '',
          daam: '',
          squareFeet: '',
        },
      ]);
      return;
    }
    onChange(parcels.filter((p) => p.id !== id));
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {language === 'ne' ? '२. जग्गाको विवरण' : '2. Land Parcel Details'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {language === 'ne'
              ? `अधिकतम ${formatInteger(MAX_LAND_PARCELS, nepaliDigits)} वटा कित्ता थप्न सकिन्छ · १ रोपनी = ५,४७६ वर्ग फिट`
              : `Up to ${MAX_LAND_PARCELS} land parcels · 1 Ropani = 5,476 sq.ft`}
          </p>
        </div>

        <button
          type="button"
          onClick={addParcel}
          disabled={parcels.length >= MAX_LAND_PARCELS}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-teal-50 dark:bg-teal-950/40 px-3 py-2 text-xs font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{language === 'ne' ? 'कित्ता थप्नुहोस्' : 'Add Parcel'}</span>
        </button>
      </div>

      {isMasterEmpty && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-semibold">
                {language === 'ne'
                  ? 'जग्गाको आधिकारिक दररेट मास्टर डाटा लोड गरिएको छैन'
                  : 'Official Land Rate Master Data Not Loaded'}
              </p>
              <p className="mt-0.5 text-amber-800/90 dark:text-amber-300/90">
                {language === 'ne'
                  ? 'गलत वा काल्पनिक दररेट प्रयोग गरिएको छैन। कृपया दर सेटिङबाट ललितपुरको आधिकारिक JSON मास्टर डाटा आयात गर्नुहोस्।'
                  : 'No sample or imaginary rates are pre-loaded. Please open Rate Settings to import the official Lalitpur land rate JSON master data.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenRateSettings}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 px-3 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{language === 'ne' ? 'JSON आयात गर्नुहोस्' : 'Import Master JSON'}</span>
          </button>
        </div>
      )}

      {/* Parcel Cards (responsive across mobile, tablet, and desktop cleanly without clipping cascading dropdowns) */}
      <div className="space-y-4">
        {parcels.map((parcel, idx) => {
          const res = finalResults[idx];
          const groups = getGroupsForWard(masterData.landRates, parcel.ward);
          const groupOptions = groups.map((g) => ({ value: g, label: g }));
          const subgroups = getSubgroupsForWardAndGroup(
            masterData.landRates,
            parcel.ward,
            parcel.group
          );
          const subgroupOptions = subgroups.map((s) => ({
            value: String(s.id),
            label: s.subgroup,
            sublabel: `#${s.id}`,
            searchText: `${s.id} ${s.group} ${s.subgroup}`,
          }));

          const isEmpty = res?.isEmpty ?? true;
          const isComplete = res?.isComplete ?? true;

          return (
            <div
              key={parcel.id}
              className={`rounded-lg border p-3.5 sm:p-4 transition-colors ${
                !isEmpty && !isComplete
                  ? 'border-red-300 dark:border-red-800 bg-red-50/30 dark:bg-red-950/15'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
              }`}
            >
              {/* Parcel row header */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {language === 'ne'
                      ? `कित्ता #${formatInteger(idx + 1, nepaliDigits)}`
                      : `Parcel #${idx + 1}`}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  {isEmpty ? (
                    <span className="text-slate-500 dark:text-slate-400">
                      {language === 'ne' ? 'खाली (गणनामा ०)' : 'Empty (counts as 0)'}
                    </span>
                  ) : isComplete ? (
                    <span className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{language === 'ne' ? 'मान्य' : 'Valid'}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>{language === 'ne' ? 'अपूर्ण' : 'Incomplete'}</span>
                    </span>
                  )}
                  {res?.usedFallback2083 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>
                          {language === 'ne'
                            ? res.fallbackWarningNe
                            : res.fallbackWarningEn}
                        </span>
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeParcel(parcel.id)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400 transition-colors"
                  aria-label={language === 'ne' ? 'कित्ता हटाउनुहोस्' : 'Remove parcel'}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{parcels.length <= 1 ? (language === 'ne' ? 'खाली गर्नुहोस्' : 'Clear') : (language === 'ne' ? 'हटाउनुहोस्' : 'Remove')}</span>
                </button>
              </div>

              {/* Dependent dropdowns & plot number */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'कित्ता नं. (ऐच्छिक)' : 'Plot No. (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={parcel.plotNumber}
                    onChange={(e) => updateParcel(parcel.id, { plotNumber: e.target.value })}
                    placeholder={language === 'ne' ? 'उदा. १२४' : 'e.g. 124'}
                    className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'वडा नम्बर' : 'Ward No.'}
                  </label>
                  <SearchableSelect
                    options={wardOptions}
                    value={parcel.ward !== null ? String(parcel.ward) : ''}
                    onChange={(val) => handleWardChange(parcel.id, val)}
                    placeholder={language === 'ne' ? 'वडा छान्नुहोस्' : 'Select ward'}
                    searchPlaceholder={language === 'ne' ? 'वडा खोज्नुहोस्...' : 'Search ward...'}
                    emptyText={
                      isMasterEmpty
                        ? language === 'ne'
                          ? 'पहिले मास्टर डाटा लोड गर्नुहोस्'
                          : 'Import master data first'
                        : language === 'ne'
                        ? 'वडा भेटिएन'
                        : 'No ward found'
                    }
                    disabled={isMasterEmpty}
                    hasError={!isEmpty && parcel.ward === null}
                    allowClear
                    compact
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'जग्गा समूह' : 'Land Group'}
                  </label>
                  <SearchableSelect
                    options={groupOptions}
                    value={parcel.group}
                    onChange={(val) => handleGroupChange(parcel.id, val)}
                    placeholder={language === 'ne' ? 'समूह छान्नुहोस्' : 'Select group'}
                    searchPlaceholder={language === 'ne' ? 'समूह खोज्नुहोस्...' : 'Search group...'}
                    disabled={isMasterEmpty || parcel.ward === null}
                    hasError={!isEmpty && parcel.ward !== null && !parcel.group}
                    allowClear
                    compact
                  />
                </div>

                <div className="md:col-span-5">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'उपसमूह / दर विवरण' : 'Subgroup / Rate Description'}
                  </label>
                  <SearchableSelect
                    options={subgroupOptions}
                    value={parcel.subgroupId !== null ? String(parcel.subgroupId) : ''}
                    onChange={(val) => handleSubgroupChange(parcel.id, val)}
                    placeholder={
                      language === 'ne' ? 'उपसमूह छान्नुहोस्' : 'Select subgroup'
                    }
                    searchPlaceholder={
                      language === 'ne' ? 'उपसमूह खोज्नुहोस्...' : 'Search subgroup...'
                    }
                    disabled={isMasterEmpty || !parcel.group}
                    hasError={!isEmpty && Boolean(parcel.group) && parcel.subgroupId === null}
                    allowClear
                    compact
                  />
                </div>
              </div>

              {/* Area entry + Read-only calculations */}
              <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {language === 'ne' ? 'क्षेत्रफल प्रविष्टि विधि' : 'Area Entry Method'}
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch(parcel.id, 'rapd')}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        parcel.areaMethod === 'rapd'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {language === 'ne' ? 'रो–आ–पै–दा' : 'R-A-P-D'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch(parcel.id, 'sqft')}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        parcel.areaMethod === 'sqft'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {language === 'ne' ? 'वर्ग फिट' : 'Sq.Ft'}
                    </button>
                  </div>
                </div>

                {parcel.areaMethod === 'rapd' ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:col-span-4">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        {language === 'ne' ? 'रोपनी' : 'Ropani'}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={parcel.ropani}
                        onChange={(e) => updateParcel(parcel.id, { ropani: e.target.value })}
                        placeholder="0"
                        className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        {language === 'ne' ? 'आना (<१६)' : 'Aana (<16)'}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={parcel.aana}
                        onChange={(e) => updateParcel(parcel.id, { aana: e.target.value })}
                        placeholder="0"
                        className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        {language === 'ne' ? 'पैसा (<४)' : 'Paisa (<4)'}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={parcel.paisa}
                        onChange={(e) => updateParcel(parcel.id, { paisa: e.target.value })}
                        placeholder="0"
                        className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        {language === 'ne' ? 'दाम (<४)' : 'Daam (<4)'}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={parcel.daam}
                        onChange={(e) => updateParcel(parcel.id, { daam: e.target.value })}
                        placeholder="0"
                        className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="lg:col-span-4">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {language === 'ne' ? 'क्षेत्रफल (वर्ग फिट)' : 'Area (Square Feet)'}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={parcel.squareFeet}
                      onChange={(e) => updateParcel(parcel.id, { squareFeet: e.target.value })}
                      placeholder="0.00"
                      className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                )}

                {/* Read-only calculated outputs */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:col-span-6">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {language === 'ne' ? 'कुल रोपनी / वर्ग फिट' : 'Total Ropani / Sq.Ft'}
                    </label>
                    <div className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                      {formatAreaRopani(res?.areaRopani ?? 0, nepaliDigits)}
                      <span className="ml-1 text-[10px] text-slate-500 dark:text-slate-400">
                        ({formatAreaSqft(res?.areaSqft ?? 0, nepaliDigits)})
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {language === 'ne' ? 'अन्तिम आ.व. दररेट' : 'Final FY Rate'}
                    </label>
                    <div className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/70 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                      {res?.rate !== null && res?.rate !== undefined
                        ? formatNPR(res.rate, nepaliDigits)
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {language === 'ne' ? 'जग्गाको मूल्याङ्कन' : 'Land Valuation'}
                    </label>
                    <div className="min-h-[36px] rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 px-2.5 py-1.5 text-right font-mono text-xs font-semibold tabular-nums text-teal-900 dark:text-teal-200">
                      {isEmpty
                        ? formatNPR(0, nepaliDigits)
                        : isComplete
                        ? formatNPR(res?.valuation ?? 0, nepaliDigits)
                        : language === 'ne'
                        ? 'अपूर्ण'
                        : 'Incomplete'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Validation messages */}
              {res && res.issues.length > 0 && (
                <div className="mt-2.5 space-y-1">
                  {res.issues.map((issue) => (
                    <p
                      key={issue.id}
                      className="flex items-start gap-1.5 text-[11px] text-red-700 dark:text-red-400"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{language === 'ne' ? issue.messageNe : issue.messageEn}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
