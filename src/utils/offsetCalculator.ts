import { OffsetMachine, OffsetPaper, OffsetJobParams, OffsetCostBreakdown, OffsetSettings } from '../types/offset';

/**
 * Calculates the geometry fit of final pieces on a machine sheet, taking gripper (pinzas) margins into account.
 */
export function calculateOffsetFit(
  pieceW: number,
  pieceH: number,
  machineW: number,
  machineH: number
) {
  if (pieceW <= 0 || pieceH <= 0 || machineW <= 0 || machineH <= 0) {
    return { cols: 0, rows: 0, fitQty: 0, isRotated: false };
  }

  // gripper / color bar printable margin (approx 1.5 cm on width and 1.5 cm on height)
  const usefulW = machineW - 1.5;
  const usefulH = machineH - 1.5;

  // Option 1: Standard layout (no rotation)
  const colsStd = Math.floor(usefulW / pieceW);
  const rowsStd = Math.floor(usefulH / pieceH);
  const qtyStd = Math.max(0, colsStd * rowsStd);

  // Option 2: Rotated layout
  const colsRot = Math.floor(usefulW / pieceH);
  const rowsRot = Math.floor(usefulH / pieceW);
  const qtyRot = Math.max(0, colsRot * rowsRot);

  if (qtyRot > qtyStd) {
    return { cols: colsRot, rows: rowsRot, fitQty: qtyRot, isRotated: true };
  }
  return { cols: colsStd, rows: rowsStd, fitQty: qtyStd, isRotated: false };
}

/**
 * Main calculation logic for Offset printing orders.
 */
export function calculateOffsetQuote(
  params: OffsetJobParams,
  machine: OffsetMachine,
  paper: OffsetPaper,
  settings: OffsetSettings
): OffsetCostBreakdown {
  const {
    units,
    pieceWidth,
    pieceHeight,
    frontColors,
    backColors,
    hasCut,
    hasFold,
    hasStaple,
    hasUv,
    hasTroquel,
    troquelSize,
    customTroquelMoldCost
  } = params;

  // 1. Geometry Yield (R)
  const { cols, rows, fitQty } = calculateOffsetFit(pieceWidth, pieceHeight, machine.maxW, machine.maxH);

  if (fitQty <= 0 || units <= 0) {
    return {
      paperCost: 0,
      platesCost: 0,
      printTimeCost: 0,
      troquelCost: 0,
      finishingCost: 0,
      totalProduction: 0,
      marginAmount: 0,
      subtotal: 0,
      taxAmount: 0,
      totalFinal: 0,
      unitPriceFinal: 0,
      totalPlates: 0,
      wastedSheets: 0,
      netSheets: 0,
      totalPliegos: 0,
      printHours: 0,
      cols: 0,
      rows: 0,
      fitQty: 0
    };
  }

  // 2. Net Machine Sheets (Hojas de máquina netas)
  const netSheets = Math.ceil(units / fitQty);

  // 3. CTP Plates count (1 plate per color/ink)
  const totalPlates = frontColors + backColors;

  // 4. Waste sheets (Merma de papel de puesta a punto / calibración)
  const wastedSheets = totalPlates * machine.wastedSheetsPerColor;

  // 5. Total machine sheets (Net + Waste)
  const totalSheets = netSheets + wastedSheets;

  // 6. Commercial Pliegos (Convert machine sheets to commercial pliegos based on cut division divisor)
  const totalPliegos = Math.ceil(totalSheets / machine.divisor);

  // 7. Costs calculations
  // A. Paper Cost
  const paperPrice = params.customPaperPrice !== undefined ? params.customPaperPrice : paper.pricePerPliego;
  const paperCost = totalPliegos * paperPrice;

  // B. Plates Cost (CTP)
  const platesCost = totalPlates * settings.plateCost;

  // C. Printing Time Cost
  const setupTime = totalPlates * machine.setupTimePerColor;
  const runTime = totalSheets / machine.speedPph;
  const printHours = setupTime + runTime;
  const printTimeCost = printHours * settings.laborRate;

  // D. Troquelado Cost
  let troquelCost = 0;
  if (hasTroquel) {
    // Millar rate depending on size
    const ratePerMillar = troquelSize === '1/2' ? 27.00 : 20.00;
    // Calculated over final machine sheets (which are fed into the troqueladora)
    const troquelHits = netSheets; 
    const hitsCost = Math.max(1, Math.ceil(troquelHits / 1000)) * ratePerMillar;
    const moldCost = customTroquelMoldCost || 50.00; // default mold cost to $50 if not specified
    troquelCost = hitsCost + moldCost;
  }

  // E. Finishing Cost (Doblado, Guillotina, Alzado, etc. estimated via labor time)
  let finishingHours = 0;
  if (hasCut) finishingHours += 0.25 + (units * 0.0001); // 15 mins base + 0.1 hr per 1000 units
  if (hasFold) finishingHours += 0.3 + (units * 0.0002); // 18 mins base + 0.2 hr per 1000 units
  if (hasStaple) finishingHours += 0.4 + (units * 0.0004); // 24 mins base + 0.4 hr per 1000 units
  if (hasUv) finishingHours += 0.3 + (units * 0.0003); // 18 mins base + 0.3 hr per 1000 units
  
  const finishingCost = finishingHours * settings.laborRate;

  // 8. Totals Accumulation (Formula: Production Cost + 30% Utility + 16% IVA)
  const totalProduction = paperCost + platesCost + printTimeCost + troquelCost + finishingCost;
  
  const marginAmount = totalProduction * (settings.marginPct / 100);
  const subtotal = totalProduction + marginAmount;
  const taxAmount = subtotal * (settings.taxPct / 100);
  const totalFinal = subtotal + taxAmount;
  const unitPriceFinal = totalFinal / units;

  return {
    paperCost,
    platesCost,
    printTimeCost,
    troquelCost,
    finishingCost,
    totalProduction,
    marginAmount,
    subtotal,
    taxAmount,
    totalFinal,
    unitPriceFinal,
    totalPlates,
    wastedSheets,
    netSheets,
    totalPliegos,
    printHours,
    cols,
    rows,
    fitQty
  };
}
