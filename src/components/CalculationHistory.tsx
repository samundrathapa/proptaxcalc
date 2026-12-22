import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  FolderOpen,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Language, SavedCalculationRecord } from '../types/property';
import { getFiscalYearLabel } from '../utils/fiscalYear';
import { normalizeSearchText } from '../utils/nepaliNumber';
import { formatDateTime, formatNPR } from '../utils/numberFormatter';
import { ConfirmDialog } from './ConfirmDialog';
import { Pagination } from './Pagination';

const PAGE_SIZE = 20;

interface CalculationHistoryProps {
  open: boolean;
  onClose: () => void;
  records: SavedCalculationRecord[];
  language: Language;
  nepaliDigits: boolean;
  onOpenRecord: (record: SavedCalculationRecord) => void;
  onDuplicateRecord: (record: SavedCalculationRecord) => void;
  onDeleteRecord: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onResetAllData: () => void;
}

export const CalculationHistory: React.FC<CalculationHistoryProps> = ({
  open,
  onClose,
  records,
  language,
  nepaliDigits,
  onOpenRecord,
  onDuplicateRecord,
  onDeleteRecord,
  onExportBackup,
  onImportBackup,
  onResetAllData,
}) => {
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SavedCalculationRecord | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState(1);

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return records;
    return records.filter((rec) => {
      const hay = normalizeSearchText(
        `${rec.taxpayer.ownerName} ${rec.taxpayer.taxpayerNumber} ${rec.taxpayer.address}`
      );
      return hay.includes(q);
    });
  }, [records, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, historyPage), totalPages);
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  useEffect(() => {
    setHistoryPage(1);
  }, [query]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        onImportBackup(text);
      } catch (err) {
        setBackupError(err instanceof Error ? err.message : 'Invalid backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 sm:p-4 no-print"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <div
          className="flex h-[88vh] max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 shrink-0">
            <div>
              <h2 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                {language === 'ne' ? 'सेभ गरिएका गणनाहरू' : 'Saved Calculations'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {language === 'ne'
                  ? 'प्रत्येक सेभ गरिएको गणनाले आफ्नो दररेट स्न्यापशट सुरक्षित राख्छ'
                  : 'Each saved calculation preserves its applied rate snapshot'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Search & Backup actions */}
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-5 py-3 shrink-0">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  language === 'ne'
                    ? 'नाम, करदाता नं. वा ठेगानाले खोज्नुहोस्...'
                    : 'Search by owner name, taxpayer number, or address...'
                }
                className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{language === 'ne' ? 'ब्याकअप डाउनलोड (JSON)' : 'Export Backup'}</span>
              </button>

              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                <Upload className="h-3.5 w-3.5" />
                <span>{language === 'ne' ? 'ब्याकअप पुनर्स्थापना' : 'Restore Backup'}</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>

              <button
                type="button"
                onClick={() => setConfirmResetAll(true)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{language === 'ne' ? 'सबै स्थानीय डाटा मेटाउनुहोस्' : 'Reset All Data'}</span>
              </button>
            </div>

            {backupError && (
              <p className="text-xs text-red-700 dark:text-red-400">{backupError}</p>
            )}
          </div>

          {/* Records list */}
          <div className="flex-1 overflow-y-auto ledger-scroll p-5">
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                {records.length === 0
                  ? language === 'ne'
                    ? 'अहिलेसम्म कुनै गणना सेभ गरिएको छैन।'
                    : 'No saved calculations yet.'
                  : language === 'ne'
                  ? 'खोजसँग मेल खाने कुनै गणना भेटिएन।'
                  : 'No calculations match your search.'}
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedRecords.map((rec) => {
                  const startLabel = getFiscalYearLabel(rec.taxpayer.startFiscalYear, nepaliDigits);
                  const endLabel = getFiscalYearLabel(rec.taxpayer.endFiscalYear, nepaliDigits);
                  return (
                    <div
                      key={rec.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {rec.taxpayer.ownerName ||
                              (language === 'ne' ? 'नाम उल्लेख नभएको' : 'Unnamed Taxpayer')}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {rec.taxpayer.taxpayerNumber || '—'} ·{' '}
                            {startLabel}–{endLabel} ·{' '}
                            {formatDateTime(rec.savedAt, nepaliDigits)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-sm font-semibold tabular-nums text-[#0f2942] dark:text-teal-300">
                            {formatNPR(rec.summarySnapshot.grandTotalPayable, nepaliDigits)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {language === 'ne' ? 'कुल तिर्नुपर्ने' : 'Grand Total'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/80 dark:border-slate-800 pt-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenRecord(rec);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-[#0f2942] dark:bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-[#163a5c] dark:hover:bg-teal-700"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          <span>{language === 'ne' ? 'खोल्नुहोस्' : 'Open'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateRecord(rec)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>{language === 'ne' ? 'नक्कल' : 'Duplicate'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rec)}
                          className="ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{language === 'ne' ? 'हटाउनुहोस्' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {filtered.length > 0 && (
            <Pagination
              currentPage={safePage}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              language={language}
              nepaliDigits={nepaliDigits}
              onPageChange={setHistoryPage}
              className="shrink-0"
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={language === 'ne' ? 'गणना हटाउने?' : 'Delete Calculation?'}
        description={
          language === 'ne'
            ? 'यो सेभ गरिएको गणना स्थायी रूपमा हटाइनेछ।'
            : 'This saved calculation record will be permanently deleted from local storage.'
        }
        confirmLabel={language === 'ne' ? 'हटाउनुहोस्' : 'Delete'}
        cancelLabel={language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
        destructive
        onConfirm={() => {
          if (deleteTarget) onDeleteRecord(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={confirmResetAll}
        title={language === 'ne' ? 'सबै स्थानीय डाटा मेटाउने?' : 'Reset All Local Data?'}
        description={
          language === 'ne'
            ? 'यसले हालको मस्यौदा, सेभ गरिएका सबै गणनाहरू, र कस्टमाइज गरिएका दररेट सेटिङहरू मेटाउनेछ।'
            : 'This will permanently erase the current draft, all saved calculations, preferences, and custom rate settings.'
        }
        confirmLabel={language === 'ne' ? 'सबै मेटाउनुहोस्' : 'Erase Everything'}
        cancelLabel={language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
        destructive
        onConfirm={() => {
          onResetAllData();
          setConfirmResetAll(false);
          onClose();
        }}
        onCancel={() => setConfirmResetAll(false)}
      />
    </>
  );
};
