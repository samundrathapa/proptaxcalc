import { useMemo } from 'react';
import { runPropertyCalculation } from '../services/calculationEngine';
import type {
  BuildingInput,
  FullCalculationResult,
  LandParcelInput,
  MasterData,
  TaxConfig,
  TaxpayerInfo,
} from '../types/property';

export function usePropertyCalculation(
  taxpayer: TaxpayerInfo,
  landParcels: LandParcelInput[],
  buildings: BuildingInput[],
  masterData: MasterData,
  taxConfig: TaxConfig
): FullCalculationResult {
  return useMemo(
    () =>
      runPropertyCalculation(
        taxpayer,
        landParcels,
        buildings,
        masterData,
        taxConfig
      ),
    [taxpayer, landParcels, buildings, masterData, taxConfig]
  );
}
