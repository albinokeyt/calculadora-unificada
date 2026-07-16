export interface PaperType {
  id: string;
  name: string;
  pricePerPliego: number;
}

export type SheetFormatLabel = '1/4 de Pliego' | 'Carta (Corte Final)' | '1/2 Carta' | '1/4 Carta';

export interface SheetFormat {
  id: string;
  name: SheetFormatLabel;
  width: number; // in cm
  height: number; // in cm
  usefulWidth: number; // in cm
  usefulHeight: number; // in cm
  factorTiempo: number;
  tarifeClic: number;
  divisorPapel: number;
  blockedR1: boolean;
}

export type CoverageId = 'full-color' | 'color-sencillo' | 'full-negro' | 'negro-sencillo';

export interface PrintJobParams {
  units: number;
  pieceWidth: number; // in cm
  pieceHeight: number; // in cm
  sheetFormatId: string;
  paperTypeId: string;
  isDoubleSided: boolean; // Tiro y Retiro (true = 2 faces, false = 1 face)
  customPaperPrice?: number; // For manual paper measurement adjustment
  customDivisor?: number;
  coverageId: CoverageId; // Required coverage level selector
  utilityMode?: 'auto' | 'manual';
  manualUtilityPercent?: number;
  hasBleed?: boolean;
}

export interface TalonarioParams {
  cantidadTalonarios: number; // U_ped
  cantidadJuegos: number; // H_tal
  configJuego: 'original-only' | 'original-1-copia' | 'original-2-copias' | 'original-3-copias' | 'custom';
  hojasPorJuego: number; // C_juego
  pieceSize: 'carta' | 'media-carta' | 'un-cuarto-carta' | 'oficio' | 'medio-oficio' | 'custom';
  pieceWidth: number;
  pieceHeight: number;
  paperTypeId: string;
  factorCaras: 1 | 2;
  coverageId: CoverageId;
  utilityMode?: 'auto' | 'manual';
  manualUtilityPercent?: number;
  hasBleed?: boolean;
}

export interface EstimationResultRow {
  label: string;
  cost: number;
}

export interface EstimationResultColumn {
  title: string;
  yield: number; // R
  hojasFisicas: number;
  io: number;
  colIndex: number;
  rows: {
    tiempo: number;
    clic: number;
    tarjetaMaquina: number;
    papel: number;
    preImpresion: number;
    totals: number;
    utilidad: number;
    iva: number;
    precioTotal: number;
  };
}

export interface QuoteEstimation {
  isCorteFinal: boolean;
  columns: EstimationResultColumn[];
}

export interface SystemSettings {
  baseTimeRate: number; // 20.66
  speedPpmLetter: number; // 85 ppm
  baseMachineWear: number; // 0.08
  prePrintConstant: number; // 0.166 or 3.443
  exchangeDifferential: number; // 1.32
  ivaRate: number; // 0.16
  useSpeedFormulaForTime: boolean; // true to use real speed formulas, false to use factors directly
}
