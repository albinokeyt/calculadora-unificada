export interface OffsetMachine {
  id: string;
  name: string;
  maxW: number; // in cm
  maxH: number; // in cm
  divisor: number; // division of commercial pliego (e.g. 2 for 1/2 pliego, 4 for 1/4 pliego, 8 for 1/8 pliego)
  speedPph: number; // sheets per hour
  setupTimePerColor: number; // in hours (e.g. 0.25 = 15 mins)
  wastedSheetsPerColor: number; // setup waste paper sheets
}

export interface OffsetPaper {
  id: string;
  name: string;
  pricePerPliego: number; // cost of full pliego in USD
}

export interface OffsetJobParams {
  units: number; // total final units ordered
  pieceWidth: number; // final piece width in cm
  pieceHeight: number; // final piece height in cm
  machineId: string;
  paperId: string;
  customPaperPrice?: number;
  frontColors: number; // 0, 1, 2, 4
  backColors: number; // 0, 1, 2, 4
  hasCut: boolean;
  hasFold: boolean;
  hasStaple: boolean;
  hasUv: boolean;
  hasTroquel: boolean;
  troquelSize: '1/4' | '1/2';
  customTroquelMoldCost?: number; // manual cost from supplier
}

export interface OffsetCostBreakdown {
  paperCost: number;
  platesCost: number;
  printTimeCost: number;
  troquelCost: number;
  finishingCost: number;
  totalProduction: number;
  marginAmount: number;
  subtotal: number;
  taxAmount: number;
  totalFinal: number;
  unitPriceFinal: number;
  totalPlates: number;
  wastedSheets: number;
  netSheets: number;
  totalPliegos: number;
  printHours: number;
  cols: number;
  rows: number;
  fitQty: number;
}

export interface OffsetSettings {
  plateCost: number; // default $14.00
  laborRate: number; // default $20.66
  marginPct: number; // default 30%
  taxPct: number; // default 16%
  exchangeRate: number; // dollar to Bs conversion
}

export const INITIAL_OFFSET_MACHINES: OffsetMachine[] = [
  {
    id: 'kord-64',
    name: 'Heidelberg KORD 64 (1/2 Pliego)',
    maxW: 64,
    maxH: 46,
    divisor: 2,
    speedPph: 5000,
    setupTimePerColor: 0.3, // 18 mins
    wastedSheetsPerColor: 50
  },
  {
    id: 'gto-52',
    name: 'Heidelberg GTO 52 (1/4 Pliego)',
    maxW: 52,
    maxH: 36,
    divisor: 4,
    speedPph: 6000,
    setupTimePerColor: 0.25, // 15 mins
    wastedSheetsPerColor: 50
  },
  {
    id: 'gto-46',
    name: 'Heidelberg GTO 46 (1/4 Pliego)',
    maxW: 46,
    maxH: 32,
    divisor: 4,
    speedPph: 6000,
    setupTimePerColor: 0.25,
    wastedSheetsPerColor: 50
  },
  {
    id: 'octavo',
    name: 'Heidelberg Octavo (1/8 Pliego)',
    maxW: 34,
    maxH: 24,
    divisor: 8,
    speedPph: 4500,
    setupTimePerColor: 0.2, // 12 mins
    wastedSheetsPerColor: 30
  }
];

export const INITIAL_OFFSET_PAPERS: OffsetPaper[] = [
  { id: 'bond-75', name: 'Bond 75g / 20lb (Pliego)', pricePerPliego: 0.18 },
  { id: 'glase-150', name: 'Glase 150g (Pliego)', pricePerPliego: 0.42 },
  { id: 'glase-300', name: 'Glase 300g (Pliego)', pricePerPliego: 0.95 },
  { id: 'propacote-240', name: 'Propacote 240g (Pliego)', pricePerPliego: 0.78 }
];
