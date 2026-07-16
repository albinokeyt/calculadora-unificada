export interface Material {
  id: string;
  name: string;
  width: number; // in meters (e.g., 1.37)
  costML: number; // in $ (BCV)
  costM2: number; // in $ (BCV)
  printTime: number; // in hours per ML (e.g., 0.20)
}

export interface AccessoryRates {
  inksML: number;
  inksM2: number;
  plotterPrintML: number;
  plotterPrintM2: number;
  plotterCutML: number;
  plotterCutM2: number;
  bladeML: number;
  bladeM2: number;
  laminateML: number;
  laminateM2: number;
}

export interface QuoteInput {
  materialId: string;
  customMaterialCostML?: number; // Optional custom cost override
  widthCm: number;
  heightCm: number;
  quantity: number;
  spacingMm: number;
  hasCut: boolean;
  hasLaminate: boolean;
  quoteType: 'ML' | 'M2';
  rotateOptimized: boolean;
}

export interface CostBreakdown {
  material: number;
  inks: number;
  plotterPrint: number;
  plotterCut: number;
  blade: number;
  laminate: number;
  labor: number;
  totalProduction: number;
  marginAmount: number;
  subtotal: number;
  taxAmount: number;
  totalFinal: number;
  unitPriceFinal: number;
}

export interface LayoutDetails {
  cols: number;
  rows: number;
  fitQty: number;
  linearMetersItems: number;
  linearMetersReal: number;
  bleedMeters: number;
  totalAreaM2: number;
  itemAreaM2: number;
  printingHoursTotal: number;
}

export interface SavedQuote {
  id: string;
  clientName: string;
  projectName: string;
  date: string;
  input: QuoteInput;
  breakdown: CostBreakdown;
  layout: LayoutDetails;
  notes?: string;
}

// Master Data: Initial Material Tabulator
export const INITIAL_MATERIALS: Material[] = [
  {
    id: 'blanco',
    name: 'Blanco Brillante / Mate',
    width: 1.37,
    costML: 3.55,
    costM2: 2.59,
    printTime: 0.20,
  },
  {
    id: 'clear',
    name: 'Clear Brillante / Mate',
    width: 1.37,
    costML: 3.74,
    costM2: 2.73,
    printTime: 0.40,
  },
  {
    id: 'holografico',
    name: 'Holográfico / Tornasol',
    width: 1.27,
    costML: 6.40, // Base/average of 6.36 - 6.43
    costM2: 5.04, // Base/average of 5.01 - 5.06
    printTime: 0.25,
  },
  {
    id: 'microperforado',
    name: 'Microperforado',
    width: 1.37,
    costML: 6.26,
    costM2: 4.57,
    printTime: 0.20,
  },
  {
    id: 'imantado',
    name: 'Imantado',
    width: 1.27,
    costML: 23.66,
    costM2: 18.63,
    printTime: 0.50,
  },
  {
    id: 'banner',
    name: 'Banner 13 Onz',
    width: 1.37,
    costML: 2.99,
    costM2: 2.18,
    printTime: 0.16,
  },
];

// Master Data: Accessories & Operational Costs (Fixed baseline)
export const BASE_ACCESSORY_RATES: AccessoryRates = {
  inksML: 1.25,
  inksM2: 0.67,
  plotterPrintML: 2.64,
  plotterPrintM2: 1.93,
  plotterCutML: 1.10,
  plotterCutM2: 0.80,
  bladeML: 0.32,
  bladeM2: 0.17,
  laminateML: 12.32,
  laminateM2: 6.91,
};
