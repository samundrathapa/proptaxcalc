import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, Printer, Save, X } from 'lucide-react';
import { BuildingForm } from './components/BuildingForm';
import { CalculationHistory } from './components/CalculationHistory';
import { ConfirmDialog } from './components/ConfirmDialog';
import { FinalSummary } from './components/FinalSummary';
import { Header } from './components/Header';
import { LandParcelForm } from './components/LandParcelForm';
import { PrintReport } from './components/PrintReport';
import { OfflineIndicator } from './components/PWAInstallButton';
import { RateSettings } from './components/RateSettings';
import { SummaryCards } from './components/SummaryCards';
import { TaxpayerForm } from './components/TaxpayerForm';
import { YearlyCalculationTable } from './components/YearlyCalculationTable';
import { cloneMasterData, cloneTaxConfig } from './data/taxRules';
import { usePropertyCalculation } from './hooks/usePropertyCalculation';
import {
  buildLocalBackup,
  clearAllLocalData,
  createDefaultDraft,
  loadCurrentDraft,
  loadDefaultPreferences,
  loadMasterDataBundle,
  loadPreferences,
  loadSavedCalculations,
  parseAndValidateBackup,
  saveCurrentDraft,
  saveMasterDataBundle,
  savePreferences,
  saveSavedCalculations,
  type StoredMasterDataBundle,
} from './services/storageService';
import type {
  AppPreferences,
  CalculationDraft,
  MasterData,
  SavedCalculationRecord,
  TaxConfig,
} from './types/property';
import { formatNPR } from './utils/numberFormatter';

interface ToastState {
  id: number;
  message: string;
}

function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [masterBundle, setMasterBundle] = useState<StoredMasterDataBundle>(() =>
    loadMasterDataBundle()
  );
  const [draft, setDraft] = useState<CalculationDraft>(() => loadCurrentDraft());
  const [savedCalculations, setSavedCalculations] = useState<SavedCalculationRecord[]>(
    () => loadSavedCalculations()
  );

  // Snapshot lock when opening a saved historical record
  const [activeSnapshot, setActiveSnapshot] = useState<{
    recordId: string;
    savedAt: string;
    masterData: MasterData;
    taxConfig: TaxConfig;
  } | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmNewOpen, setConfirmNewOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const effectiveMasterData = activeSnapshot
    ? activeSnapshot.masterData
    : masterBundle.masterData;
  const effectiveTaxConfig = activeSnapshot
    ? activeSnapshot.taxConfig
    : masterBundle.taxConfig;

  const language = preferences.language;
  const nepaliDigits = preferences.language === 'ne' ? preferences.nepaliDigits : false;

  const result = usePropertyCalculation(
    draft.taxpayer,
    draft.landParcels,
    draft.buildings,
    effectiveMasterData,
    effectiveTaxConfig
  );

  // Sync theme and language attributes
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', preferences.theme === 'dark');
    root.setAttribute('lang', preferences.language);
  }, [preferences.theme, preferences.language]);

  // Persist to versioned localStorage automatically
  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    saveMasterDataBundle(masterBundle);
  }, [masterBundle]);

  useEffect(() => {
    saveCurrentDraft(draft);
  }, [draft]);

  useEffect(() => {
    saveSavedCalculations(savedCalculations);
  }, [savedCalculations]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (message: string) => {
    setToast({ id: Date.now(), message });
  };

  const handleToggleLanguage = () => {
    setPreferences((prev) => ({
      ...prev,
      language: prev.language === 'ne' ? 'en' : 'ne',
    }));
  };

  const handleToggleTheme = () => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const handleUpdateMasterData = (next: MasterData) => {
    setActiveSnapshot(null);
    setMasterBundle((prev) => ({
      ...prev,
      version: `custom-${Date.now()}`,
      updatedAt: new Date().toISOString(),
      masterData: next,
    }));
  };

  const handleUpdateTaxConfig = (next: TaxConfig) => {
    setActiveSnapshot(null);
    setMasterBundle((prev) => ({
      ...prev,
      version: `custom-${Date.now()}`,
      updatedAt: new Date().toISOString(),
      taxConfig: next,
    }));
  };

  const handleToggleTaxEditing = (enabled: boolean) => {
    setMasterBundle((prev) => ({
      ...prev,
      taxEditingEnabled: enabled,
    }));
  };

  const handleSaveCalculation = () => {
    if (!result.isComplete) return;
    const now = new Date().toISOString();
    const record: SavedCalculationRecord = {
      id: `calc-${Date.now()}`,
      savedAt: now,
      updatedAt: now,
      taxpayer: { ...draft.taxpayer },
      landParcels: draft.landParcels.map((p) => ({ ...p })),
      buildings: draft.buildings.map((b) => ({ ...b })),
      masterDataSnapshot: cloneMasterData(effectiveMasterData),
      taxConfigSnapshot: cloneTaxConfig(effectiveTaxConfig),
      summarySnapshot: { ...result.summary },
      masterDataVersion: masterBundle.version,
    };
    setSavedCalculations((prev) => [record, ...prev]);
    showToast(
      language === 'ne'
        ? 'गणना सफलतापूर्वक स्थानीय रूपमा सेभ गरियो।'
        : 'Calculation saved locally with rate snapshot.'
    );
  };

  const handleOpenSavedRecord = (record: SavedCalculationRecord) => {
    setDraft({
      id: record.id,
      taxpayer: { ...record.taxpayer },
      landParcels: record.landParcels.map((p) => ({ ...p })),
      buildings: record.buildings.map((b) => ({ ...b })),
      updatedAt: new Date().toISOString(),
    });
    setActiveSnapshot({
      recordId: record.id,
      savedAt: record.savedAt,
      masterData: cloneMasterData(record.masterDataSnapshot),
      taxConfig: cloneTaxConfig(record.taxConfigSnapshot),
    });
    showToast(
      language === 'ne'
        ? 'सेभ गरिएको गणना र दररेट स्न्यापशट खोलियो।'
        : 'Opened saved calculation with preserved rate snapshot.'
    );
  };

  const handleDuplicateRecord = (record: SavedCalculationRecord) => {
    const now = new Date().toISOString();
    const copy: SavedCalculationRecord = {
      ...record,
      id: `calc-${Date.now()}`,
      savedAt: now,
      updatedAt: now,
      taxpayer: {
        ...record.taxpayer,
        ownerName: record.taxpayer.ownerName
          ? `${record.taxpayer.ownerName} (Copy)`
          : 'Copy',
      },
      masterDataSnapshot: cloneMasterData(record.masterDataSnapshot),
      taxConfigSnapshot: cloneTaxConfig(record.taxConfigSnapshot),
      summarySnapshot: { ...record.summarySnapshot },
    };
    setSavedCalculations((prev) => [copy, ...prev]);
    showToast(
      language === 'ne' ? 'गणनाको नक्कल तयार गरियो।' : 'Calculation duplicated.'
    );
  };

  const handleDeleteRecord = (id: string) => {
    setSavedCalculations((prev) => prev.filter((r) => r.id !== id));
    if (activeSnapshot?.recordId === id) {
      setActiveSnapshot(null);
    }
    showToast(
      language === 'ne' ? 'सेभ गरिएको गणना हटाइयो।' : 'Saved calculation deleted.'
    );
  };

  const handleResetDraft = () => {
    setDraft(createDefaultDraft());
    setActiveSnapshot(null);
    setConfirmNewOpen(false);
    setConfirmResetOpen(false);
    showToast(
      language === 'ne' ? 'नयाँ खाली फारम तयार गरियो।' : 'Cleared to a new calculation.'
    );
  };

  const handleExportSingleJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      taxpayer: draft.taxpayer,
      landParcels: draft.landParcels,
      buildings: draft.buildings,
      summary: result.summary,
      yearlyResults: result.yearlyResults,
    };
    const slug = (draft.taxpayer.taxpayerNumber || draft.taxpayer.ownerName || 'property-tax')
      .replace(/[^a-zA-Z0-9\u0900-\u097F_-]+/g, '-')
      .slice(0, 40);
    downloadJsonFile(`${slug}-calculation.json`, payload);
    showToast(
      language === 'ne' ? 'गणना JSON फाइल डाउनलोड भयो।' : 'Calculation JSON exported.'
    );
  };

  const handleExportFullBackup = () => {
    const payload = buildLocalBackup(
      masterBundle,
      draft,
      savedCalculations,
      preferences
    );
    downloadJsonFile(`lalitpur-property-tax-backup-${Date.now()}.json`, payload);
    showToast(
      language === 'ne' ? 'पूर्ण स्थानीय ब्याकअप डाउनलोड भयो।' : 'Full local backup exported.'
    );
  };

  const handleImportFullBackup = (rawJson: string) => {
    const payload = parseAndValidateBackup(rawJson);
    setMasterBundle(payload.masterDataBundle);
    if (payload.currentDraft) setDraft(payload.currentDraft);
    setSavedCalculations(payload.savedCalculations);
    if (payload.preferences) setPreferences(payload.preferences);
    setActiveSnapshot(null);
    showToast(
      language === 'ne'
        ? 'ब्याकअप सफलतापूर्वक पुनर्स्थापना गरियो।'
        : 'Local backup restored successfully.'
    );
  };

  const handleResetAllData = () => {
    clearAllLocalData();
    setMasterBundle(loadMasterDataBundle());
    setDraft(createDefaultDraft());
    setSavedCalculations([]);
    setPreferences(loadDefaultPreferences());
    setActiveSnapshot(null);
    showToast(
      language === 'ne' ? 'सबै स्थानीय डाटा मेटाइयो।' : 'All local data reset.'
    );
  };

  const handlePrint = () => {
    if (!result.isComplete) return;
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
      {/* Screen UI */}
      <div className="no-print pb-24">
        <Header
          language={language}
          theme={preferences.theme}
          savedCount={savedCalculations.length}
          onToggleLanguage={handleToggleLanguage}
          onToggleTheme={handleToggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHistory={() => setHistoryOpen(true)}
          onNewCalculation={() => setConfirmNewOpen(true)}
        />

        <main className="w-full space-y-4 px-2 py-3 sm:px-3">
          {/* Active saved snapshot banner */}
          {activeSnapshot && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/35 px-4 py-3 text-xs text-teal-900 dark:text-teal-200">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <span>
                  {language === 'ne'
                    ? 'सेभ गरिएको गणनाको ऐतिहासिक दररेट स्न्यापशट सक्रिय छ।'
                    : 'Viewing a saved calculation using its preserved historical rate snapshot.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSnapshot(null)}
                className="rounded-lg border border-teal-600/40 bg-white dark:bg-slate-900 px-3 py-1 font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-slate-800 transition-colors"
              >
                {language === 'ne' ? 'हालको दररेट लागू गर्नुहोस्' : 'Use Active Live Rates'}
              </button>
            </div>
          )}

          <SummaryCards
            summary={result.summary}
            language={language}
            nepaliDigits={nepaliDigits}
            startFiscalYear={draft.taxpayer.startFiscalYear}
          />

          <TaxpayerForm
            taxpayer={draft.taxpayer}
            onChange={(taxpayer) =>
              setDraft((prev) => ({
                ...prev,
                taxpayer,
                updatedAt: new Date().toISOString(),
              }))
            }
            language={language}
            nepaliDigits={nepaliDigits}
            issues={result.validationIssues}
          />

          <LandParcelForm
            parcels={draft.landParcels}
            finalResults={result.finalLandParcels}
            masterData={effectiveMasterData}
            language={language}
            nepaliDigits={nepaliDigits}
            onChange={(landParcels) =>
              setDraft((prev) => ({
                ...prev,
                landParcels,
                updatedAt: new Date().toISOString(),
              }))
            }
            onOpenRateSettings={() => setSettingsOpen(true)}
          />

          <BuildingForm
            buildings={draft.buildings}
            finalResults={result.finalBuildings}
            buildingRates={effectiveMasterData.buildingRates}
            language={language}
            nepaliDigits={nepaliDigits}
            onChange={(buildings) =>
              setDraft((prev) => ({
                ...prev,
                buildings,
                updatedAt: new Date().toISOString(),
              }))
            }
          />

          <YearlyCalculationTable
            rows={result.yearlyResults}
            totalTax={result.summary.totalTax}
            totalPenalty={result.summary.totalPenalty}
            grandTotal={result.summary.grandTotalPayable}
            language={language}
            nepaliDigits={nepaliDigits}
            isValidRange={result.isValidRange}
          />

          <FinalSummary
            summary={result.summary}
            validationIssues={result.validationIssues}
            language={language}
            nepaliDigits={nepaliDigits}
            onSave={handleSaveCalculation}
            onPrint={handlePrint}
            onExportJson={handleExportSingleJson}
            onReset={() => setConfirmResetOpen(true)}
          />
        </main>

        {/* Compact sticky bottom payable bar (kept ≤ 15% mobile height) */}
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm no-print">
          <div className="flex w-full items-center justify-between gap-3 px-2 py-2 sm:px-3">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {language === 'ne' ? 'कुल तिर्नुपर्ने रकम' : 'Grand Total Payable'}
              </p>
              <p className="font-mono text-sm sm:text-lg font-bold tabular-nums text-[#0f2942] dark:text-teal-300 truncate">
                {result.isComplete
                  ? formatNPR(result.summary.grandTotalPayable, nepaliDigits)
                  : language === 'ne'
                  ? 'अपूर्ण (Incomplete)'
                  : 'Incomplete'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSaveCalculation}
                disabled={!result.isComplete}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {language === 'ne' ? 'सेभ' : 'Save'}
                </span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={!result.isComplete}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-3.5 py-2 text-xs font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{language === 'ne' ? 'प्रिन्ट / PDF' : 'Print'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* A4 Print Report */}
      <PrintReport
        taxpayer={draft.taxpayer}
        result={result}
        nepaliDigits={nepaliDigits}
      />

      {/* Drawers / Modals */}
      <RateSettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        masterData={masterBundle.masterData}
        taxConfig={masterBundle.taxConfig}
        taxEditingEnabled={masterBundle.taxEditingEnabled}
        language={language}
        nepaliDigits={nepaliDigits}
        onUpdateMasterData={handleUpdateMasterData}
        onUpdateTaxConfig={handleUpdateTaxConfig}
        onToggleTaxEditing={handleToggleTaxEditing}
      />

      <CalculationHistory
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        records={savedCalculations}
        language={language}
        nepaliDigits={nepaliDigits}
        onOpenRecord={handleOpenSavedRecord}
        onDuplicateRecord={handleDuplicateRecord}
        onDeleteRecord={handleDeleteRecord}
        onExportBackup={handleExportFullBackup}
        onImportBackup={handleImportFullBackup}
        onResetAllData={handleResetAllData}
      />

      <ConfirmDialog
        open={confirmNewOpen}
        title={language === 'ne' ? 'नयाँ गणना सुरु गर्ने?' : 'Start New Calculation?'}
        description={
          language === 'ne'
            ? 'हालको फारम खाली गरिनेछ। आवश्यक भए पहिले गणना सेभ गर्नुहोस्।'
            : 'The current form will be cleared to start fresh. Save it first if you want to keep it.'
        }
        confirmLabel={language === 'ne' ? 'नयाँ सुरु गर्नुहोस्' : 'Start New'}
        cancelLabel={language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
        onConfirm={handleResetDraft}
        onCancel={() => setConfirmNewOpen(false)}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title={language === 'ne' ? 'फारम रिसेट गर्ने?' : 'Reset Form?'}
        description={
          language === 'ne'
            ? 'सबै प्रविष्ट गरिएका करदाता, जग्गा र संरचना विवरण खाली हुनेछन्।'
            : 'All entered taxpayer, land parcel, and building details will be cleared.'
        }
        confirmLabel={language === 'ne' ? 'रिसेट गर्नुहोस्' : 'Reset'}
        cancelLabel={language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
        destructive
        onConfirm={handleResetDraft}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {/* Offline status indicator */}
      <OfflineIndicator language={language} />

      {/* Toast */}
      {toast && (
        <div
          key={toast.id}
          className="fixed bottom-16 right-4 z-50 flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg no-print"
          role="status"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 text-slate-400 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
