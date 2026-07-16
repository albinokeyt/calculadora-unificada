import { Material, QuoteInput, CostBreakdown, LayoutDetails, BASE_ACCESSORY_RATES } from '../types/vinil';

/**
 * Calculates the grid layout and returns details on space layout and density.
 */
export function calculateLayout(
  material: Material,
  input: QuoteInput
): LayoutDetails {
  const rollWidthM = input.quoteType === 'ML' ? material.width : 1.0;
  const spacingM = input.spacingMm / 1000;
  
  // Dimensions in meters
  const itemW = input.widthCm / 100;
  const itemH = input.heightCm / 100;

  // Determine orientation
  const activeW = input.rotateOptimized ? itemH : itemW;
  const activeH = input.rotateOptimized ? itemW : itemH;

  if (activeW + spacingM <= 0) {
    return {
      cols: 0,
      rows: 0,
      fitQty: 0,
      linearMetersItems: 0,
      linearMetersReal: 0,
      bleedMeters: 0,
      totalAreaM2: 0,
      itemAreaM2: 0,
      printingHoursTotal: 0
    };
  }
  let cols = Math.floor((rollWidthM + spacingM) / (activeW + spacingM));
  if (cols < 1) {
    cols = 0;
  }

  const rows = cols > 0 ? Math.ceil(input.quantity / cols) : 0;

  // Linear meters of the items in the grid
  const linearMetersItems = rows > 0 ? rows * activeH + (rows - 1) * spacingM : 0;

  // Technical bleed
  const bleedMeters = linearMetersItems > 0 ? 0.05 : 0;
  const linearMetersReal = linearMetersItems > 0 ? linearMetersItems + bleedMeters : 0;

  // Areas
  const totalAreaM2 = linearMetersReal * rollWidthM;
  const itemAreaM2 = input.quantity * itemW * itemH;

  // Printing speed & times
  const printingHoursTotal = input.quoteType === 'ML'
    ? linearMetersReal * material.printTime
    : itemAreaM2 * (material.printTime / material.width);

  return {
    cols,
    rows,
    fitQty: cols * rows,
    linearMetersItems,
    linearMetersReal,
    bleedMeters,
    totalAreaM2,
    itemAreaM2,
    printingHoursTotal,
  };
}

/**
 * Calculates complete pricing direct & margins
 */
export function calculateQuote(
  material: Material,
  input: QuoteInput,
  layout: LayoutDetails,
  laborRate: number,
  marginPct: number,
  taxPct: number
): CostBreakdown {
  const isML = input.quoteType === 'ML';
  const customCostML = input.customMaterialCostML;
  
  let costRate = isML ? material.costML : material.costM2;
  if (customCostML && customCostML > 0) {
    if (isML) {
      costRate = customCostML;
    } else {
      costRate = customCostML / material.width;
    }
  }

  const multiplier = isML ? layout.linearMetersReal : layout.itemAreaM2;

  const inksUnitCost = isML ? BASE_ACCESSORY_RATES.inksML : BASE_ACCESSORY_RATES.inksM2;
  const plotterPrintUnitCost = isML ? BASE_ACCESSORY_RATES.plotterPrintML : BASE_ACCESSORY_RATES.plotterPrintM2;
  
  const plotterCutUnitCost = isML ? BASE_ACCESSORY_RATES.plotterCutML : BASE_ACCESSORY_RATES.plotterCutM2;
  const bladeUnitCost = isML ? BASE_ACCESSORY_RATES.bladeML : BASE_ACCESSORY_RATES.bladeM2;
  const laminateUnitCost = isML ? BASE_ACCESSORY_RATES.laminateML : BASE_ACCESSORY_RATES.laminateM2;

  const materialCost = multiplier * costRate;
  const inksCost = multiplier * inksUnitCost;
  const plotterPrintCost = multiplier * plotterPrintUnitCost;
  
  const plotterCutCost = input.hasCut ? multiplier * plotterCutUnitCost : 0;
  const bladeCost = input.hasCut ? multiplier * bladeUnitCost : 0;
  const laminateCost = input.hasLaminate ? multiplier * laminateUnitCost : 0;

  const laborCost = layout.printingHoursTotal * laborRate;

  const totalProduction = 
    materialCost + 
    inksCost + 
    plotterPrintCost + 
    plotterCutCost + 
    bladeCost + 
    laminateCost + 
    laborCost;

  const marginMultiplier = 1 + (marginPct / 100);
  const subtotal = totalProduction * marginMultiplier;
  const marginAmount = subtotal - totalProduction;
  const taxAmount = subtotal * (taxPct / 100);
  const totalFinal = subtotal + taxAmount;

  const unitPriceFinal = input.quantity > 0 ? totalFinal / input.quantity : 0;

  return {
    material: materialCost,
    inks: inksCost,
    plotterPrint: plotterPrintCost,
    plotterCut: plotterCutCost,
    blade: bladeCost,
    laminate: laminateCost,
    labor: laborCost,
    totalProduction,
    marginAmount,
    subtotal,
    taxAmount,
    totalFinal,
    unitPriceFinal,
  };
}

/**
 * Calculates how many saved linear meters and cost the rotation offers.
 */
export function evaluateRotationOption(
  material: Material,
  input: QuoteInput,
  laborRate: number,
  marginPct: number,
  taxPct: number
) {
  const stdLayout = calculateLayout(material, { ...input, rotateOptimized: false });
  const rotLayout = calculateLayout(material, { ...input, rotateOptimized: true });

  const stdQuote = calculateQuote(material, { ...input, rotateOptimized: false }, stdLayout, laborRate, marginPct, taxPct);
  const rotQuote = calculateQuote(material, { ...input, rotateOptimized: true }, rotLayout, laborRate, marginPct, taxPct);

  return {
    std: { layout: stdLayout, quote: stdQuote },
    rot: { layout: rotLayout, quote: rotQuote },
    isRotBetter: rotLayout.cols > 0 && (rotLayout.linearMetersReal < stdLayout.linearMetersReal || stdLayout.cols === 0),
    metersSaved: Math.max(0, stdLayout.linearMetersReal - rotLayout.linearMetersReal),
    costSaved: Math.max(0, stdQuote.totalFinal - rotQuote.totalFinal),
  };
}
