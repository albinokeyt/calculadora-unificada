import React, { useState, useEffect, useMemo } from 'react';
import { 
  Layers, 
  Calculator, 
  Settings, 
  Sliders, 
  History, 
  FileText, 
  Printer, 
  Plus, 
  Trash2, 
  RotateCw, 
  Grid, 
  Coins, 
  ShieldAlert,
  ChevronDown,
  RefreshCw,
  Award
} from 'lucide-react';
import { 
  Material, 
  QuoteInput, 
  CostBreakdown, 
  LayoutDetails, 
  INITIAL_MATERIALS, 
  BASE_ACCESSORY_RATES, 
  SavedQuote 
} from '../types/vinil';
import { 
  calculateLayout, 
  calculateQuote, 
  evaluateRotationOption 
} from '../utils/vinilCalculator';

// Default system configs
const DEFAULT_LABOR_RATE = 20.66;
const DEFAULT_MARGIN_PCT = 30;
const DEFAULT_TAX_PCT = 16;

export default function VinilCalculator({ liveBcv = 36.5, liveParalelo = 42.0 }: { liveBcv?: number; liveParalelo?: number }) {
  // Exchange rate selection state
  const [rateType, setRateType] = useState<'bcv' | 'paralelo' | 'manual'>('bcv');
  const [customRate, setCustomRate] = useState<string>('');

  const activeExchangeRate = useMemo(() => {
    if (rateType === 'bcv') return liveBcv || 36.5;
    if (rateType === 'paralelo') return liveParalelo || 42.0;
    const parsed = parseFloat(customRate);
    return isNaN(parsed) || parsed <= 0 ? (liveBcv || 36.5) : parsed;
  }, [rateType, liveBcv, liveParalelo, customRate]);

  // --- Persistent Storage Hook For State ---
  const [materials, setMaterials] = useState<Material[]>(() => {
    const saved = localStorage.getItem('cotizador_materials');
    return saved ? JSON.parse(saved) : INITIAL_MATERIALS;
  });

  const [laborRate, setLaborRate] = useState<number>(() => {
    const saved = localStorage.getItem('cotizador_labor_rate');
    return saved ? parseFloat(saved) : DEFAULT_LABOR_RATE;
  });

  const [marginPct, setMarginPct] = useState<number>(() => {
    const saved = localStorage.getItem('cotizador_margin_pct');
    return saved ? parseFloat(saved) : DEFAULT_MARGIN_PCT;
  });

  const [taxPct, setTaxPct] = useState<number>(() => {
    const saved = localStorage.getItem('cotizador_tax_pct');
    return saved ? parseFloat(saved) : DEFAULT_TAX_PCT;
  });

  const [savedQuotes, setSavedQuotes] = useState<SavedQuote[]>(() => {
    const saved = localStorage.getItem('cotizador_saved_quotes');
    return saved ? JSON.parse(saved) : [];
  });

  // Save admin settings to LocalStorage on change
  useEffect(() => {
    localStorage.setItem('cotizador_materials', JSON.stringify(materials));
  }, [materials]);

  useEffect(() => {
    localStorage.setItem('cotizador_labor_rate', laborRate.toString());
  }, [laborRate]);

  useEffect(() => {
    localStorage.setItem('cotizador_margin_pct', marginPct.toString());
  }, [marginPct]);

  useEffect(() => {
    localStorage.setItem('cotizador_tax_pct', taxPct.toString());
  }, [taxPct]);

  useEffect(() => {
    localStorage.setItem('cotizador_saved_quotes', JSON.stringify(savedQuotes));
  }, [savedQuotes]);

  // --- Active State Controllers ---
  const [activeTab, setActiveTab] = useState<'calculator' | 'materials' | 'history'>('calculator');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('blanco');
  
  // Custom prices override
  const [customMaterialCostML, setCustomMaterialCostML] = useState<string>('');

  // Primary Inputs State
  const [widthCm, setWidthCm] = useState<number>(0);
  const [heightCm, setHeightCm] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(0);
  const [spacingMm, setSpacingMm] = useState<number>(5);
  const [hasCut, setHasCut] = useState<boolean>(false);
  const [hasLaminate, setHasLaminate] = useState<boolean>(false);
  const [quoteType, setQuoteType] = useState<'ML' | 'M2'>('ML');
  const [rotateOptimized, setRotateOptimized] = useState<boolean>(false);

  // Client Details
  const [clientName, setClientName] = useState<string>('');
  const [projectName, setProjectName] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Editing Material Temp State
  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null);
  const [editedName, setEditedName] = useState<string>('');
  const [editedWidth, setEditedWidth] = useState<number>(1.37);
  const [editedCostML, setEditedCostML] = useState<number>(3.55);
  const [editedCostM2, setEditedCostM2] = useState<number>(2.59);
  const [editedPrintTime, setEditedPrintTime] = useState<number>(0.20);

  // Print overlay state
  const [printQuoteId, setPrintQuoteId] = useState<string | null>(null);
  const [showTechDetails, setShowTechDetails] = useState<boolean>(false);

  // Set selected material object
  const activeMaterial = useMemo(() => {
    const raw = materials.find(m => m.id === selectedMaterialId) || materials[0];
    const costOverrideNum = parseFloat(customMaterialCostML);
    if (!isNaN(costOverrideNum) && costOverrideNum > 0) {
      return {
        ...raw,
        costML: costOverrideNum,
        costM2: costOverrideNum / raw.width
      };
    }
    return raw;
  }, [materials, selectedMaterialId, customMaterialCostML]);

  // Build the Quote Input configuration
  const quoteInput: QuoteInput = useMemo(() => ({
    materialId: selectedMaterialId,
    customMaterialCostML: parseFloat(customMaterialCostML) || undefined,
    widthCm,
    heightCm,
    quantity,
    spacingMm,
    hasCut,
    hasLaminate,
    quoteType,
    rotateOptimized,
  }), [selectedMaterialId, customMaterialCostML, widthCm, heightCm, quantity, spacingMm, hasCut, hasLaminate, quoteType, rotateOptimized]);

  // Compute Layout Details & Cost Breakdowns
  const layoutDetails = useMemo(() => {
    return calculateLayout(activeMaterial, quoteInput);
  }, [activeMaterial, quoteInput]);

  const costBreakdown = useMemo(() => {
    return calculateQuote(activeMaterial, quoteInput, layoutDetails, laborRate, marginPct, taxPct);
  }, [activeMaterial, quoteInput, layoutDetails, laborRate, marginPct, taxPct]);

  // Compute rotation advisor logic
  const rotationStats = useMemo(() => {
    return evaluateRotationOption(activeMaterial, quoteInput, laborRate, marginPct, taxPct);
  }, [activeMaterial, quoteInput, laborRate, marginPct, taxPct]);

  // Apply rotation savings immediately
  const handleApplyOptimalRotation = () => {
    setRotateOptimized(rotationStats.isRotBetter);
  };

  // Switch Selected Material Preset Cost Overrides Helper
  useEffect(() => {
    setCustomMaterialCostML('');
  }, [selectedMaterialId]);

  // --- Functions ---
  const handleSaveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !projectName.trim()) {
      alert('Por favor ingresa el Nombre del Cliente y del Proyecto.');
      return;
    }

    const newSavedQuote: SavedQuote = {
      id: 'quote_' + Date.now().toString(),
      clientName: clientName.trim(),
      projectName: projectName.trim(),
      date: new Date().toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }),
      input: { ...quoteInput },
      layout: { ...layoutDetails },
      breakdown: { ...costBreakdown },
      notes: notes.trim() !== '' ? notes.trim() : undefined
    };

    setSavedQuotes(prev => [newSavedQuote, ...prev]);
    setClientName('');
    setProjectName('');
    setNotes('');
    alert('¡Cotización guardada exitosamente en el historial!');
  };

  const handleDeleteSavedQuote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedQuotes(prev => prev.filter(q => q.id !== id));
    if (printQuoteId === id) {
      setPrintQuoteId(null);
    }
  };

  const handleApplySavedQuote = (quote: SavedQuote) => {
    setSelectedMaterialId(quote.input.materialId);
    if (quote.input.customMaterialCostML) {
      setCustomMaterialCostML(quote.input.customMaterialCostML.toString());
    } else {
      setCustomMaterialCostML('');
    }
    setWidthCm(quote.input.widthCm);
    setHeightCm(quote.input.heightCm);
    setQuantity(quote.input.quantity);
    setSpacingMm(quote.input.spacingMm);
    setHasCut(quote.input.hasCut);
    setHasLaminate(quote.input.hasLaminate);
    setQuoteType(quote.input.quoteType);
    setRotateOptimized(quote.input.rotateOptimized);
    
    setClientName(quote.clientName);
    setProjectName(quote.projectName);
    setNotes(quote.notes || '');

    setActiveTab('calculator');
  };

  // Material Management Actions
  const handleEditMaterial = (m: Material) => {
    setEditingMaterialId(m.id);
    setEditedName(m.name);
    setEditedWidth(m.width);
    setEditedCostML(m.costML);
    setEditedCostM2(m.costM2);
    setEditedPrintTime(m.printTime);
  };

  const handleSaveMaterial = (id: string) => {
    setMaterials(prev => prev.map(m => {
      if (m.id === id) {
        return {
          id,
          name: editedName,
          width: editedWidth,
          costML: editedCostML,
          costM2: editedCostM2,
          printTime: editedPrintTime
        };
      }
      return m;
    }));
    setEditingMaterialId(null);
  };

  const handleResetMaterials = () => {
    setMaterials(INITIAL_MATERIALS);
    setEditingMaterialId(null);
  };

  const handleOptimizeToHalfMeter = () => {
    if (layoutDetails.cols === 0 || quantity <= 0) return;

    const currentMeters = layoutDetails.linearMetersReal;
    const targetMeters = Math.max(0.5, Math.ceil(currentMeters * 2) / 2);
    
    let finalTarget = targetMeters;
    if (Math.abs(targetMeters - currentMeters) < 0.005) {
      finalTarget = currentMeters + 0.5;
    }

    const itemH = rotateOptimized ? (widthCm / 100) : (heightCm / 100);
    const spacingM = spacingMm / 1000;

    const availableSpace = finalTarget - 0.05;
    const maxRows = Math.floor(((availableSpace + spacingM) / (itemH + spacingM)) + 0.001);
    
    if (maxRows > 0) {
      const finalQty = maxRows * layoutDetails.cols;
      if (finalQty > quantity) {
        setQuantity(finalQty);
      }
    }
  };

  // Print trigger
  const handlePrintQuote = (id: string) => {
    setPrintQuoteId(id);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // Find print target detail
  const printedDetails = useMemo(() => {
    if (!printQuoteId) return null;
    return savedQuotes.find(q => q.id === printQuoteId);
  }, [printQuoteId, savedQuotes]);

  const getMaterialName = (id: string) => {
    return materials.find(m => m.id === id)?.name || id;
  };

  const formatBCV = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val) + ' (BCV)';
  };

  const formatRawUSD = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  const formatBs = (val: number) => {
    return 'Bs. ' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const svgScaleInfo = useMemo(() => {
    const W_roll = quoteInput.quoteType === 'ML' ? activeMaterial.width : 1.0;
    const spacing = quoteInput.spacingMm / 1000;
    const itemW = quoteInput.rotateOptimized ? (quoteInput.heightCm / 100) : (quoteInput.widthCm / 100);
    const itemH = quoteInput.rotateOptimized ? (quoteInput.widthCm / 100) : (quoteInput.heightCm / 100);
    
    const svgWidth = 600;
    const factor = svgWidth / W_roll;
    
    const rowsCount = layoutDetails.rows || 1;
    const coreHeightM = (rowsCount * itemH) + (rowsCount > 1 ? (rowsCount - 1) * spacing : 0);
    const bleedM = layoutDetails.bleedMeters;
    const totalHeightM = coreHeightM + bleedM + 0.08;
    
    const svgHeight = Math.max(180, Math.min(600, totalHeightM * factor));
    
    return {
      svgWidth,
      svgHeight,
      factor,
      itemW,
      itemH,
      spacing,
      bleedM,
      coreHeightM,
      rollWidthM: W_roll
    };
  }, [activeMaterial, quoteInput, layoutDetails]);

  return (
    <div className="w-full">
      
      {/* LOCAL CONTROLLERS BAR (NO PRINT) */}
      <div className="no-print bg-slate-900 border-b border-slate-950 px-5 py-3 flex flex-col md:flex-row justify-between items-center gap-3 rounded-t-2xl">
        <div className="flex flex-wrap items-center justify-between md:justify-start gap-3 w-full md:w-auto">
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 bg-blue-600 rounded flex items-center justify-center font-bold text-white shadow-md">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-white flex items-center gap-2">
                Calculadora de Ploteo y Viniles <span className="text-[10px] text-slate-400">Gran Formato</span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 border border-slate-805 px-3 py-1 rounded-lg text-xs">
            <span className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Cobro Bs:</span>
            <select
              value={rateType}
              onChange={(e) => setRateType(e.target.value as any)}
              className="bg-transparent border-0 text-slate-200 text-xs px-1 py-0 rounded outline-none cursor-pointer font-semibold"
            >
              <option value="bcv" className="bg-slate-900">BCV (Bs. {(liveBcv || 36.5).toFixed(2)})</option>
              <option value="paralelo" className="bg-slate-900">Paralelo (Bs. {(liveParalelo || 42.0).toFixed(2)})</option>
              <option value="manual" className="bg-slate-900">Manual</option>
            </select>
            {rateType === 'manual' && (
              <input
                type="number"
                step="0.01"
                placeholder="Bs/$"
                value={customRate}
                onChange={(e) => setCustomRate(e.target.value)}
                className="w-14 px-1 py-0.2 border border-slate-700 rounded text-center font-mono text-[10px] text-white outline-none bg-slate-900 font-bold"
              />
            )}
          </div>
        </div>
        
        <nav className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-0.5 rounded-lg select-none">
          <button
            onClick={() => setActiveTab('calculator')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeTab === 'calculator' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calculator className="h-3 w-3" />
            Cotizador
          </button>
          <button
            onClick={() => setActiveTab('materials')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeTab === 'materials' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Grid className="h-3 w-3" />
            Sustratos
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer relative ${
              activeTab === 'history' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="h-3 w-3" />
            Historial
            {savedQuotes.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[8px] h-3.5 w-3.5 rounded-full flex items-center justify-center font-bold font-mono">
                {savedQuotes.length}
              </span>
            )}
          </button>
        </nav>
      </div>

      {/* BASE PREVIEW INVOICE PRINT ELEMENT (PRINT ONLY) */}
      {printedDetails && (
        <div className="print-only hidden p-8 bg-white text-slate-900 font-sans border-0 shadow-none">
          <div className="flex justify-between items-start border-b-2 border-indigo-650 pb-5">
            <div>
              <h2 className="text-3xl font-bold font-display text-slate-800 tracking-tight">Presupuesto Gráfico</h2>
              <p className="text-sm text-indigo-600 font-mono mt-1">Nº {printedDetails.id.replace('quote_', '')}</p>
              <div className="mt-3 text-xs text-slate-500 space-y-0.5">
                <p><strong>Fecha:</strong> {printedDetails.date}</p>
                <p><strong>Validez:</strong> 15 días continuos</p>
              </div>
            </div>
            
            <div className="text-right">
              <h3 className="text-lg font-bold text-slate-800">Imprenta & CotiExpress SA</h3>
              <p className="text-xs text-slate-550 mt-1">Calculadora de Ploteo de Vinilo</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 my-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div>
              <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400 mb-2">Cliente y Proyecto</h4>
              <p className="text-sm"><strong>Cliente:</strong> {printedDetails.clientName}</p>
              <p className="text-sm mt-1"><strong>Proyecto:</strong> {printedDetails.projectName}</p>
              {printedDetails.notes && <p className="text-xs mt-2 text-slate-600 italic"><strong>Notas:</strong> {printedDetails.notes}</p>}
            </div>

            <div>
              <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400 mb-2">Especificaciones de Pieza</h4>
              <p className="text-sm"><strong>Material:</strong> {getMaterialName(printedDetails.input.materialId)}</p>
              <p className="text-sm mt-0.5"><strong>Dimensiones:</strong> {printedDetails.input.widthCm} x {printedDetails.input.heightCm} cm</p>
              <p className="text-sm mt-0.5"><strong>Cantidad:</strong> {printedDetails.input.quantity} uds</p>
              <p className="text-sm mt-0.5">
                <strong>Configuración:</strong> {printedDetails.input.hasCut ? 'Con Corte de Contorno' : 'Sin Corte'} / {printedDetails.input.hasLaminate ? 'Laminado' : 'Sin Laminar'}
              </p>
            </div>
          </div>

          <table className="w-full text-left my-6 border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 text-xs font-bold text-slate-500 uppercase">
                <th className="py-2.5">Detalle del Proceso de Estimación</th>
                <th className="py-2.5 text-center">Distribución</th>
                <th className="py-2.5 text-right">Métrica Estimada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              <tr>
                <td className="py-3">
                  <strong>Paso 1: Distribución en Ancho de Rollo</strong>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Ancho rollo {materials.find(m => m.id === printedDetails.input.materialId)?.width || 1.37}m. Distancia entre stickers: {printedDetails.input.spacingMm}mm.
                  </div>
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  {printedDetails.layout.cols} col x {printedDetails.layout.rows} fil
                </td>
                <td className="py-3 text-right">
                  {printedDetails.layout.fitQty} etiquetas caben
                </td>
              </tr>
              <tr>
                <td className="py-3">
                  <strong>Paso 2: Consumo Físico de Material</strong>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Sustrato lineal de piezas más 5cm de Sangrado Técnico de arrastre de rodillos.
                  </div>
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  {printedDetails.layout.linearMetersItems.toFixed(3)}m + 0.05m
                </td>
                <td className="py-3 text-right font-semibold">
                  {printedDetails.layout.linearMetersReal.toFixed(2)} ML
                </td>
              </tr>
              <tr>
                <td className="py-3">
                  <strong>Paso 3: Labor y Tiempos de Impresión</strong>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Tasa de labor fija asignada de {formatRawUSD(laborRate)}/h.
                  </div>
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  {printedDetails.input.quoteType === 'ML' ? (
                    <>{printedDetails.layout.linearMetersReal.toFixed(2)}m x {(materials.find(m => m.id === printedDetails.input.materialId)?.printTime || 0.20)}h</>
                  ) : (
                    <>{printedDetails.layout.itemAreaM2.toFixed(3)}m² x {((materials.find(m => m.id === printedDetails.input.materialId)?.printTime || 0.20) / (materials.find(m => m.id === printedDetails.input.materialId)?.width || 1.37)).toFixed(3)}h</>
                  )}
                </td>
                <td className="py-3 text-right">
                  {printedDetails.layout.printingHoursTotal.toFixed(3)} horas plotter
                </td>
              </tr>
              <tr>
                <td className="py-3">
                  <strong>Paso 4: Costo Unitario de Producción</strong>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Total costos directos de consumibles (Material + Tintas + Depreciación plotter + Corte + Laminado + Labor).
                  </div>
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  Suma componentes
                </td>
                <td className="py-3 text-right">
                  {formatRawUSD(printedDetails.breakdown.totalProduction)}
                </td>
              </tr>
              <tr className="bg-slate-50">
                <td className="py-3 font-semibold">
                  Paso 5: Margen de Utilidad Aplicado
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  {marginPct}% sobre costo prod.
                </td>
                <td className="py-3 text-right">
                  {formatRawUSD(printedDetails.breakdown.marginAmount)}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="flex justify-end mt-10">
            <div className="w-80 border-t-2 border-slate-800 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Costo Producción Base:</span>
                <span className="font-mono">{formatRawUSD(printedDetails.breakdown.totalProduction)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Subtotal con Margen ({marginPct}%):</span>
                <span className="font-mono">{formatRawUSD(printedDetails.breakdown.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Impuesto IVA ({taxPct}%):</span>
                <span className="font-mono">{formatRawUSD(printedDetails.breakdown.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
                <span>Total Cliente final:</span>
                <div className="flex flex-col items-end">
                  <span className="font-mono text-lg text-indigo-650">{formatRawUSD(printedDetails.breakdown.totalFinal)}</span>
                  <span className="font-mono text-xs text-slate-500 font-bold">{formatBs(printedDetails.breakdown.totalFinal * activeExchangeRate)}</span>
                </div>
              </div>
              <div className="flex justify-between text-xs text-slate-500 border-t border-dashed border-slate-200 pt-2">
                <span>Precio Unitario Promedio:</span>
                <div className="flex flex-col items-end">
                  <span className="font-mono font-semibold">{formatRawUSD(printedDetails.breakdown.unitPriceFinal)} / unidad</span>
                  <span className="font-mono text-[10px] text-slate-400">{formatBs(printedDetails.breakdown.unitPriceFinal * activeExchangeRate)} / unidad</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN LAYOUT WRAPPER (NO-PRINT ENHANCED) */}
      <div className="no-print mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* TAB 1: CALCULATOR */}
        {activeTab === 'calculator' && (
          <>
            {/* LEFT COLUMN: CONTROL & INPUTS (lg:col-span-5) */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              
              {/* PRIMARY CALCULATION CARD */}
              <div id="card_inputs" className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden text-slate-800">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-650"></div>
                
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-blue-500" />
                  1. PARÁMETROS DE COTIZACIÓN
                </h2>

                <div className="space-y-4">
                  
                  {/* QUOTE TYPE SELECTOR */}
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-2">
                      Optimización (Cálculo)
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setQuoteType('M2')}
                        className={`flex-1 py-2 text-xs font-semibold rounded cursor-pointer transition ${
                          quoteType === 'M2' ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-655 hover:bg-slate-200'
                        }`}
                      >
                        Metro Cuadrado
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuoteType('ML')}
                        className={`flex-1 py-2 text-xs font-semibold rounded cursor-pointer transition ${
                          quoteType === 'ML' ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-655 hover:bg-slate-200'
                        }`}
                      >
                        Metro Lineal
                      </button>
                    </div>
                  </div>

                  {/* MATERIAL SELECTOR */}
                  <div>
                    <label htmlFor="select_material" className="block text-xs font-medium text-slate-500 mb-1">
                      Tipo de Sustrato / Material
                    </label>
                    <div className="relative">
                      <select
                        id="select_material"
                        value={selectedMaterialId}
                        onChange={(e) => setSelectedMaterialId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-750 rounded-lg px-3.5 py-2 text-sm focus:ring-1 focus:ring-blue-500 focus:outline-none appearance-none font-medium cursor-pointer"
                      >
                        {materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.width} m) — {formatBCV(quoteType === 'ML' ? m.costML : m.costM2)} / {quoteType}
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
                        <ChevronDown className="h-4 w-4" />
                      </div>
                    </div>
                  </div>

                  {/* ADVANCED MATERIAL COST OVERRIDE */}
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-2">
                    <label htmlFor="custom_cost" className="block text-xs font-semibold text-slate-500 flex justify-between items-center">
                      <span>¿Modificar Costo del Material?</span>
                      <span className="text-[10px] text-blue-600 italic">Precios cambiantes (BCV)</span>
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-grow">
                        <input
                          id="custom_cost"
                          type="number"
                          step="0.01"
                          placeholder={`Por defecto: $${(materials.find(m => m.id === selectedMaterialId)?.costML || 3.55).toFixed(2)} ML`}
                          value={customMaterialCostML}
                          onChange={(e) => setCustomMaterialCostML(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-center focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                        />
                        <span className="absolute right-2.5 top-1.5 text-[10px] text-slate-400">/ ML</span>
                      </div>
                      {customMaterialCostML !== '' && (
                        <button
                          type="button"
                          onClick={() => setCustomMaterialCostML('')}
                          className="px-2 bg-slate-200 hover:bg-slate-350 text-slate-600 rounded-lg text-[10px] transition cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* PIECE SIZE CONTROLS */}
                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="width_input" className="block text-xs font-medium text-slate-500 mb-1">
                        Ancho pieza (cm)
                      </label>
                      <input
                        id="width_input"
                        type="number"
                        min="0"
                        step="0.1"
                        value={widthCm === 0 ? '' : widthCm}
                        onChange={(e) => setWidthCm(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full bg-slate-50 border border-slate-205 text-slate-750 rounded-lg px-2.5 py-2 text-sm font-mono text-center focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="height_input" className="block text-xs font-medium text-slate-500 mb-1">
                        Alto pieza (cm)
                      </label>
                      <input
                        id="height_input"
                        type="number"
                        min="0"
                        step="0.1"
                        value={heightCm === 0 ? '' : heightCm}
                        onChange={(e) => setHeightCm(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full bg-slate-50 border border-slate-205 text-slate-750 rounded-lg px-2.5 py-2 text-sm font-mono text-center focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* QUANTITY CHANGER */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label htmlFor="quantity_input" className="text-xs font-medium text-slate-500">
                        Cantidad de Unidades
                      </label>
                      <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                        {quantity} uds
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id="quantity_slider"
                        type="range"
                        min="0"
                        max="1000"
                        value={quantity}
                        onChange={(e) => setQuantity(parseInt(e.target.value))}
                        className="flex-grow h-1 bg-slate-200 transition rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                      <input
                        id="quantity_input"
                        type="number"
                        min="0"
                        value={quantity === 0 ? '' : quantity}
                        onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-18 bg-slate-50 border border-slate-200 text-slate-755 rounded-lg py-1.5 text-center text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                    {/* Preset Buttons */}
                    <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
                      {[10, 50, 100, 250, 500, 1000].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setQuantity(v)}
                          className={`text-[10px] px-2.5 py-1 rounded-md border font-semibold cursor-pointer transition shrink-0 ${
                            quantity === v 
                              ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-sm' 
                              : 'bg-slate-50 text-slate-500 border-slate-200/80 hover:bg-slate-100'
                          }`}
                        >
                          {v} uds
                        </button>
                      ))}
                    </div>

                    {/* Botón de Optimización */}
                    {layoutDetails.cols > 0 && quantity > 0 && (
                      <button
                        type="button"
                        onClick={handleOptimizeToHalfMeter}
                        className="w-full mt-2.5 flex items-center justify-center gap-1.5 py-1.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-lg shadow-sm transition hover:shadow-md cursor-pointer"
                      >
                        Completar Impresión a {(Math.max(0.5, Math.ceil(layoutDetails.linearMetersReal * 2) / 2) * 100).toFixed(0)} cm
                      </button>
                    )}
                  </div>

                  {/* SPACING */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label htmlFor="spacing_input" className="text-xs font-medium text-slate-500">
                        Espaciado entre stickers
                      </label>
                      <span className="text-xs font-mono text-slate-500">{(spacingMm / 10).toFixed(1)} cm</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        id="spacing_input"
                        value={spacingMm}
                        onChange={(e) => setSpacingMm(parseInt(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-750 rounded-lg p-2 text-sm focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer font-medium"
                      >
                        <option value={0}>Sin espaciado (Pegados)</option>
                        <option value={2}>2 mm (Compacto)</option>
                        <option value={5}>5 mm (Estándar recomendado)</option>
                        <option value={10}>10 mm (Fácil depilado)</option>
                        <option value={15}>15 mm (Holgado)</option>
                      </select>
                    </div>
                  </div>

                  {/* PROCESS CHECKBOX CONFIGURATION ITEMS */}
                  <div className="border-t border-slate-200 pt-4 space-y-3">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">PROCESOS CONEXOS</h3>
                    
                    <div className="space-y-2.5">
                      {/* Checkbox Corte */}
                      <label className={`flex items-start gap-3 p-2.5 rounded-xl border transition select-none cursor-pointer ${
                        hasCut ? 'bg-blue-50 border-blue-250 text-slate-800' : 'bg-slate-50/50 border-slate-200 hover:border-slate-350 text-slate-700'
                      }`}>
                        <input
                          id="checkbox_cut"
                          type="checkbox"
                          checked={hasCut}
                          onChange={(e) => setHasCut(e.target.checked)}
                          className="mt-1 h-4 w-4 text-blue-600 bg-white rounded border-slate-300 focus:ring-blue-500"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold">Corte de Contorno</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-mono border border-amber-200 font-bold leading-none">Plotter Corte</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Acabado con ploteo de contorno ({quoteType === 'ML' ? '+$1.10/ML' : '+$0.80/m²'})
                          </p>
                        </div>
                      </label>

                      {/* Checkbox Laminado */}
                      <label className={`flex items-start gap-3 p-2.5 rounded-xl border transition select-none cursor-pointer ${
                        hasLaminate ? 'bg-blue-50 border-blue-250 text-slate-800' : 'bg-slate-50/50 border-slate-200 hover:border-slate-350 text-slate-700'
                      }`}>
                        <input
                          id="checkbox_laminate"
                          type="checkbox"
                          checked={hasLaminate}
                          onChange={(e) => setHasLaminate(e.target.checked)}
                          className="mt-1 h-4 w-4 text-blue-600 bg-white rounded border-slate-300 focus:ring-blue-500"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold">Laminado Protector</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-mono border border-emerald-250 font-bold leading-none">Fórmula Completa</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Amortización de film y prensa ({quoteType === 'ML' ? '+$12.32/ML' : '+$6.91/m²'})
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* ROTATE TOGGLE */}
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-slate-700">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <RotateCw className="h-4 w-4 text-blue-500" />
                        <span className="text-xs font-bold text-slate-700">Rotación de Piezas</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={rotateOptimized} 
                          onChange={(e) => setRotateOptimized(e.target.checked)} 
                          className="sr-only peer" 
                        />
                        <div className="w-9 h-5 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-slate-400 after:border-slate-350 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Invierte las dimensiones para optimizar el encaje transversal.
                    </p>
                  </div>

                </div>
              </div>

              {/* SAVE TO HISTORY CARD FORM */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-500" />
                  GUARDAR EN HISTORIAL
                </h2>
                <form onSubmit={handleSaveQuote} className="space-y-3">
                  <div>
                    <label htmlFor="client_name" className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Nombre del Cliente</label>
                    <input
                      id="client_name"
                      type="text"
                      required
                      placeholder="e.g. Carlos Liendo"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-750 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="project_name" className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Nombre del Proyecto</label>
                    <input
                      id="project_name"
                      type="text"
                      required
                      placeholder="e.g. Etiquetas Adhesivas Tornasol"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-750 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="project_notes" className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Notas Internas (Opcional)</label>
                    <textarea
                      id="project_notes"
                      rows={2}
                      placeholder="Especificaciones o plazos de entrega..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-750 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition flex items-center justify-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    Salvar Cotización
                  </button>
                </form>
              </div>

              {/* QUICK SYSTEM CONFS */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3.5 flex items-center gap-2">
                  <Settings className="h-4 w-4 text-slate-500" />
                  MÁRGENES Y LOGÍSTICA BASE
                </h2>
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                      <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-tight">MANO DE OBRA</span>
                      <div className="flex gap-1 justify-center items-center mt-1">
                        <span className="text-[10px] text-slate-400">$</span>
                        <input
                          id="labor_rate_config"
                          type="number"
                          step="0.01"
                          value={laborRate}
                          onChange={(e) => setLaborRate(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-12 text-center bg-transparent border-0 text-slate-700 placeholder-slate-400 text-xs font-mono focus:ring-0 focus:outline-none font-bold"
                        />
                        <span className="text-[10px] text-slate-400">/h</span>
                      </div>
                    </div>
                    <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                      <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-tight">MARGEN %</span>
                      <div className="flex gap-1 justify-center items-center mt-1">
                        <input
                          id="margin_pct_config"
                          type="number"
                          step="1"
                          value={marginPct}
                          onChange={(e) => setMarginPct(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-12 text-center bg-transparent border-0 text-slate-700 placeholder-slate-400 text-xs font-mono focus:ring-0 focus:outline-none font-bold"
                        />
                        <span className="text-xs text-slate-400">%</span>
                      </div>
                    </div>
                    <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                      <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-tight">IMPUESTO (IVA)</span>
                      <div className="flex gap-1 justify-center items-center mt-1">
                        <input
                          id="tax_pct_config"
                          type="number"
                          step="1"
                          value={taxPct}
                          onChange={(e) => setTaxPct(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-12 text-center bg-transparent border-0 text-slate-700 placeholder-slate-400 text-xs font-mono focus:ring-0 focus:outline-none font-bold"
                        />
                        <span className="text-xs text-slate-400">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: PREVIEW & EXCELLENT CALC DETAILS (lg:col-span-7) */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              
              {/* WARNING PIECE OVERFLOWS ROLL WIDTH */}
              {layoutDetails.cols === 0 && (
                <div id="alert_warning" className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex gap-3 text-rose-800 shadow-sm">
                  <ShieldAlert className="h-6 w-6 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-xs uppercase tracking-wider text-rose-700">La pieza supera el ancho del pliego</h3>
                    <p className="text-[11px] mt-0.5 text-rose-650">
                      El ancho de la pieza ({widthCm} cm) con el espaciado supera el ancho utilizable ({svgScaleInfo.rollWidthM} metros). 
                      Por favor, reduce el tamaño o rota la orientación de la pieza.
                    </p>
                  </div>
                </div>
              )}

              {/* DYNAMIC ROTATION RECOMMENDATION CARD */}
              {rotationStats.isRotBetter && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex justify-between items-center gap-3 shadow-sm text-blue-900">
                  <div className="flex gap-2.5 items-start">
                    <span className="text-blue-600 text-sm">💡</span>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-tight text-blue-800">Sugerencia de Rotación Óptima</h4>
                      <p className="text-[10px] text-blue-750 mt-0.5">
                        Al girar la pieza 90º, ahorras <strong>{rotationStats.metersSaved.toFixed(3)} ML</strong> de material y reduces el precio final de venta en <strong>{formatRawUSD(rotationStats.costSaved)}</strong>.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyOptimalRotation}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-[10px] font-bold text-white transition cursor-pointer flex items-center gap-1.5 flex-shrink-0"
                  >
                    <RotateCw className="h-3 w-3" />
                    Girar Piezas
                  </button>
                </div>
              )}

              {/* DYNAMIC SVG PREVIEW: PLOTTER LAYOUT COMPONENT */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm text-slate-800">
                <div className="flex justify-between items-center mb-3 border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    <Grid className="h-4 w-4 text-blue-500" />
                    SIMULADOR GRÁFICO DE CORTE Y PLOTEO (ESCALADO)
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                    <span className="text-[10px] font-mono text-slate-450">Papelera del Rollo</span>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-150 flex justify-center items-center overflow-x-auto relative">
                  <div className="w-full max-w-[620px] bg-slate-150 border-4 border-slate-350 rounded-lg p-2 filter drop-shadow flex flex-col items-center">
                    <div className="w-full h-4 bg-gradient-to-r from-slate-200 via-slate-350 to-slate-200 rounded-t border-b border-slate-250 flex justify-between px-4 items-center select-none">
                      <span className="text-[8px] text-slate-500 font-mono">TENSION_ROLLER</span>
                      <span className="text-[8px] text-slate-550 font-mono font-semibold">FEED REEL</span>
                    </div>

                    {layoutDetails.cols > 0 && layoutDetails.rows > 0 ? (
                      <svg 
                        width="100%" 
                        viewBox={`0 0 ${svgScaleInfo.svgWidth} ${svgScaleInfo.svgHeight}`}
                        className="bg-transparent"
                      >
                        <rect 
                          x={0} 
                          y={0} 
                          width={svgScaleInfo.svgWidth} 
                          height={svgScaleInfo.svgHeight} 
                          fill="#f8fafc" 
                          stroke="#e2e8f0"
                          strokeWidth={2}
                        />

                        <line x1={0} y1={0} x2={0} y2={svgScaleInfo.svgHeight} stroke="#cbd5e1" strokeWidth={4} />
                        <line x1={svgScaleInfo.svgWidth} y1={0} x2={svgScaleInfo.svgWidth} y2={svgScaleInfo.svgHeight} stroke="#cbd5e1" strokeWidth={4} />

                        {Array.from({ length: layoutDetails.rows }).map((_, rIdx) => {
                          const itemWidthPx = svgScaleInfo.itemW * svgScaleInfo.factor;
                          const itemHeightPx = svgScaleInfo.itemH * svgScaleInfo.factor;
                          const spacingPx = svgScaleInfo.spacing * svgScaleInfo.factor;
                          const yPos = rIdx * (itemHeightPx + spacingPx);

                          return Array.from({ length: layoutDetails.cols }).map((_, cIdx) => {
                            const xPos = cIdx * (itemWidthPx + spacingPx);
                            const stickerIndex = rIdx * layoutDetails.cols + cIdx;
                            if (stickerIndex >= quantity) return null;

                            return (
                              <g key={`stick_${rIdx}_${cIdx}`} className="group cursor-help">
                                <rect
                                  x={xPos + 2}
                                  y={yPos + 2}
                                  width={itemWidthPx - 4}
                                  height={itemHeightPx - 4}
                                  rx={Math.max(2, itemWidthPx * 0.05)}
                                  ry={Math.max(2, itemHeightPx * 0.05)}
                                  fill={hasCut ? "url(#stickerGradCut)" : "url(#stickerGradStd)"}
                                  stroke={hasCut ? "#f59e0b" : "#4f46e5"}
                                  strokeWidth={1.5}
                                  strokeDasharray={hasCut ? "2,2" : "0"}
                                />
                                {hasCut && (
                                  <line 
                                    x1={xPos + itemWidthPx / 2} 
                                    y1={yPos + 2} 
                                    x2={xPos + itemWidthPx / 2} 
                                    y2={yPos + itemHeightPx - 2} 
                                    stroke="#f59e0b" 
                                    strokeWidth={0.5} 
                                    opacity={0.3} 
                                  />
                                )}
                                {rIdx === 0 && cIdx === 0 && itemWidthPx > 42 && (
                                  <text
                                    x={xPos + itemWidthPx / 2}
                                    y={yPos + itemHeightPx / 2 + 3}
                                    fill="white"
                                    fontSize="8"
                                    fontWeight="bold"
                                    fontFamily="JetBrains Mono"
                                    textAnchor="middle"
                                    className="pointer-events-none select-none"
                                  >
                                    {heightCm}h
                                  </text>
                                )}
                                {rIdx === 0 && cIdx === 0 && itemWidthPx > 42 && (
                                  <text
                                    x={xPos + itemWidthPx / 2}
                                    y={yPos + itemHeightPx / 2 - 5}
                                    fill="#a5b4fc"
                                    fontSize="8"
                                    fontWeight="bold"
                                    fontFamily="JetBrains Mono"
                                    textAnchor="middle"
                                    className="pointer-events-none select-none"
                                  >
                                    {widthCm}w
                                  </text>
                                )}
                              </g>
                            );
                          });
                        })}

                        {layoutDetails.bleedMeters > 0 && (
                          <g>
                            <rect
                              x={0}
                              y={(layoutDetails.linearMetersItems) * svgScaleInfo.factor}
                              width={svgScaleInfo.svgWidth}
                              height={layoutDetails.bleedMeters * svgScaleInfo.factor}
                              fill="url(#bleedPattern)"
                              stroke="#e11d48"
                              strokeWidth={0.5}
                              opacity={0.7}
                            />
                            <text
                              x={svgScaleInfo.svgWidth / 2}
                              y={(layoutDetails.linearMetersItems + 0.035) * svgScaleInfo.factor}
                              fill="#fda4af"
                              fontSize="10"
                              fontWeight="600"
                              textAnchor="middle"
                              className="select-none pointer-events-none"
                            >
                              ⚙️ SANGRADO TÉCNICO DE ARRASTRE (+5 cm)
                            </text>
                          </g>
                        )}

                        <defs>
                          <pattern id="bleedPattern" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                            <line x1="0" y1="0" x2="0" y2="10" stroke="#f43f5e" strokeWidth="2" />
                          </pattern>
                          <linearGradient id="stickerGradStd" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.85" />
                            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.95" />
                          </linearGradient>
                          <linearGradient id="stickerGradCut" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.85" />
                            <stop offset="100%" stopColor="#d97706" stopOpacity="0.95" />
                          </linearGradient>
                        </defs>
                      </svg>
                    ) : (
                      <div className="h-44 w-full flex flex-col justify-center items-center text-slate-500 text-xs">
                        <span>Ajustando coordenadas de ploteo real...</span>
                      </div>
                    )}

                    <div className="w-full bg-slate-50 p-2.5 text-center rounded-b border-t border-slate-200 text-[10px] text-slate-550 space-y-1">
                      <div className="flex justify-between px-3 font-medium">
                        <span>Ancho Máximo: <strong>{(svgScaleInfo.rollWidthM * 100).toFixed(0)} cm</strong></span>
                        <span className="text-blue-600">Formato: <strong>{quoteInput.rotateOptimized ? 'Rotado 90º' : 'Estándar'}</strong></span>
                        <span>Largo Pliego: <strong>{(layoutDetails.linearMetersReal * 100).toFixed(0)} cm</strong></span>
                      </div>
                      
                      {layoutDetails.cols > 0 && (
                        <div className="border-t border-slate-150 pt-1 text-[9px] text-slate-400 font-medium">
                          En el ancho de {svgScaleInfo.rollWidthM}m caben <strong>{layoutDetails.cols} piezas</strong> con {spacingMm}mm de espaciado. Total filas: <strong>{layoutDetails.rows}</strong>.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* RESUMEN COMERCIAL & DETALLADO DE COSTOS */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-slate-850">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-150 pb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <Coins className="h-4 w-4 text-emerald-600" />
                    RESUMEN DE COTIZACIÓN COMERCIAL
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono font-bold">
                    Unidades: {quantity} uds • Cobro: {quoteType === 'ML' ? 'Por Metro Lineal' : 'Por Área M²'}
                  </span>
                </h3>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-600 h-full">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase mb-1">Componentes de Producción</span>
                      <div className="flex justify-between border-b border-slate-200/60 pb-1">
                        <span>Sustrato ({activeMaterial.name}):</span>
                        <span className="text-slate-800 font-bold">{formatRawUSD(costBreakdown.material)}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-200/60 pb-1">
                        <span>Tintas Ecosolventes:</span>
                        <span className="text-slate-800 font-bold">{formatRawUSD(costBreakdown.inks)}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-200/60 pb-1">
                        <span>Depreciación Plotter Impresión:</span>
                        <span className="text-slate-800 font-bold">{formatRawUSD(costBreakdown.plotterPrint)}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-200/60 pb-1">
                        <span>Labor Técnica Plotter:</span>
                        <span className="text-slate-800 font-bold">{formatRawUSD(costBreakdown.labor)}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-650 h-full">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase mb-1">Acabados y Adicionales</span>
                      <div className="flex justify-between border-b border-slate-200/60 pb-1">
                        <span>Corte de Contorno:</span>
                        <span className={hasCut ? "text-amber-700 font-bold" : "text-slate-400 italic"}>
                          {hasCut ? formatRawUSD(costBreakdown.plotterCut + costBreakdown.blade) : "No asignado"}
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-200/60 pb-1">
                        <span>Laminado Protector:</span>
                        <span className={hasLaminate ? "text-emerald-700 font-bold" : "text-slate-400 italic"}>
                          {hasLaminate ? formatRawUSD(costBreakdown.laminate) : "No asignado"}
                        </span>
                      </div>
                      <div className="pt-2.5 flex justify-between text-slate-900 font-bold border-t border-slate-200/85 text-[11.5px]">
                        <span>Costo Producción Bruto:</span>
                        <span className="text-blue-600 font-bold">{formatRawUSD(costBreakdown.totalProduction)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Main Dynamic Checkout Board */}
                  <div className="bg-slate-900 border border-slate-950 rounded-xl p-4.5 shadow flex flex-col md:flex-row justify-between items-center gap-4 text-white">
                    <div className="space-y-1 text-center md:text-left">
                      <span className="text-[9px] bg-blue-600 text-white font-extrabold px-2.5 py-0.5 rounded-full border border-blue-500 uppercase tracking-wider">
                        PRESUPUESTO FINAL DE VENTA
                      </span>
                      <div className="text-3xl font-black text-white font-mono leading-none tracking-tight pt-1">
                        {formatRawUSD(costBreakdown.totalFinal)}
                      </div>
                      <div className="text-sm font-bold text-slate-300 font-mono">
                        {formatBs(costBreakdown.totalFinal * activeExchangeRate)}
                      </div>
                      <div className="text-[10.5px] text-slate-350 font-mono">
                        Costo unitario aproximado: <strong className="text-slate-100">{formatRawUSD(costBreakdown.unitPriceFinal)}</strong> ({formatBs(costBreakdown.unitPriceFinal * activeExchangeRate)}) / ud
                      </div>
                    </div>

                    <div className="w-full md:w-52 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-4 space-y-1 font-mono text-[10px] text-slate-350">
                      <div className="flex justify-between">
                        <span>Costo Base:</span>
                        <span>{formatRawUSD(costBreakdown.totalProduction)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Utilidad ({marginPct}%):</span>
                        <span className="text-emerald-400 font-bold">+{formatRawUSD(costBreakdown.marginAmount)}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-800/80 pt-1">
                        <span>Subtotal:</span>
                        <span>{formatRawUSD(costBreakdown.subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Impuesto IVA ({taxPct}%):</span>
                        <span>{formatRawUSD(costBreakdown.taxAmount)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* COLLAPSIBLE DETAILED GEOMETRICAL MEMORY */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <button
                  type="button"
                  onClick={() => setShowTechDetails(!showTechDetails)}
                  className="w-full px-5 py-3 bg-slate-50/50 hover:bg-slate-100/60 transition duration-150 text-slate-650 hover:text-slate-850 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer focus:outline-none"
                >
                  <span className="flex items-center gap-1.5 uppercase font-bold tracking-wider text-slate-500 font-sans text-[10.5px]">
                    <Settings className="h-4 w-4 text-slate-500" />
                    {showTechDetails ? 'Ocultar Memoria de Cálculo Técnica' : 'Ver Memoria de Cálculo Técnica'}
                  </span>
                  <ChevronDown className={`h-4.5 w-4.5 text-slate-400 transition-transform duration-200 ${showTechDetails ? 'rotate-180' : ''}`} />
                </button>

                {showTechDetails && (
                  <div className="p-5 border-t border-slate-150 bg-white space-y-4.5 font-sans text-xs transition-all">
                    <div className="flex gap-3">
                      <div className="h-5 w-5 rounded-full bg-blue-50 font-bold text-blue-600 border border-blue-200 flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                        1
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-700 uppercase tracking-tight text-[11px]">Paso 1: Configuración de Distribución Geométrica</h4>
                        <p className="text-slate-450 mt-0.5 leading-relaxed">
                          Se distribuyen las piezas de {widthCm}x{heightCm}cm (más {spacingMm}mm de separación) en el ancho útil del rollo de <strong>{activeMaterial.width.toFixed(2)}m</strong>.
                        </p>
                        <div className="mt-2 grid grid-cols-3 gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200/80 font-mono text-[9px] text-center">
                          <div>
                            <span className="block text-slate-400 uppercase font-semibold text-[8px]">Columnas</span>
                            <span className="text-slate-750 font-bold">{layoutDetails.cols} uds</span>
                          </div>
                          <div>
                            <span className="block text-slate-400 uppercase font-semibold text-[8px]">Filas</span>
                            <span className="text-slate-750 font-bold">{layoutDetails.rows} filas</span>
                          </div>
                          <div>
                            <span className="block text-slate-400 uppercase font-semibold text-[8px]">Capacidad Pliego</span>
                            <span className="text-slate-750 font-bold">{layoutDetails.fitQty} uds</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 border-t border-slate-100 pt-3.5">
                      <div className="h-5 w-5 rounded-full bg-blue-50 font-bold text-blue-600 border border-blue-200 flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                        2
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-700 uppercase tracking-tight text-[11px]">Paso 2: Consumo Técnico de Material</h4>
                        <p className="text-slate-450 mt-0.5 leading-relaxed">
                          Metraje lineal de las piezas de impresión ordinarias ({layoutDetails.linearMetersItems.toFixed(3)} m) adicionando el <strong>sangrado técnico de arrastre indispensable (+5cm o 0.05m)</strong> del plotter.
                        </p>
                        <div className="mt-2 p-2 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center font-mono text-[9px] text-slate-600">
                          <span>Sustrato Neto: <strong>{layoutDetails.linearMetersItems.toFixed(3)}m</strong> + Arrastre: <strong>0.050m</strong></span>
                          <span className="text-blue-600 font-bold">Total: {layoutDetails.linearMetersReal.toFixed(3)} ML</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 border-t border-slate-100 pt-3.5">
                      <div className="h-5 w-5 rounded-full bg-blue-50 font-bold text-blue-600 border border-blue-200 flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                        3
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-700 uppercase tracking-tight text-[11px]">Paso 3: Tiempos de Estimación y Taller</h4>
                        <p className="text-slate-450 mt-0.5 leading-relaxed">
                          Tiempo total asignado por paso de plotter a velocidad real de {quoteType === 'ML' ? `${activeMaterial.printTime} h/ML` : `${(activeMaterial.printTime / activeMaterial.width).toFixed(3)} h/m²`}.
                        </p>
                        <div className="mt-2 p-2 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center font-mono text-[9px] text-slate-600">
                          {quoteType === 'ML' ? (
                            <span>Cálculo: {layoutDetails.linearMetersReal.toFixed(2)} ML x {activeMaterial.printTime} h/ML</span>
                          ) : (
                            <span>Cálculo: {layoutDetails.itemAreaM2.toFixed(3)} m² x {(activeMaterial.printTime / activeMaterial.width).toFixed(3)} h/m²</span>
                          )}
                          <span className="text-slate-800 font-bold">Tiempo: {layoutDetails.printingHoursTotal.toFixed(3)} horas</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </>
        )}

        {/* TAB 2: EDIT SYSTEM MATERIALS */}
        {activeTab === 'materials' && (
          <div className="col-span-12 space-y-6">
            
            {/* INSTRUCTION CARD */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-slate-800">
              <div>
                <h2 className="text-base font-bold font-display text-slate-950">Tabulador de Costos Base del Taller</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Revisa y ajusta los valores predefinidos recomendados en tu manual operativo. Estos ajustes afectarán los cálculos del cotizador al instante.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetMaterials}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-2 transition cursor-pointer"
              >
                <RefreshCw className="h-4.5 w-4.5" />
                Restaurar Originales
              </button>
            </div>

            {/* MATERIAL SHEET DATA TABLE */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">Catálogo Operativo de Sustratos</span>
                <span className="text-[10px] text-slate-400 font-mono font-semibold">Unidad monetaria: USD ($)</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-sans text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px]">
                    <tr className="border-b border-slate-200">
                      <th className="px-6 py-3">Tipo de Vinil / Sustrato</th>
                      <th className="px-6 py-3">Ancho (m)</th>
                      <th className="px-6 py-3">Costo ML (BCV)</th>
                      <th className="px-6 py-3">Costo m² (BCV)</th>
                      <th className="px-6 py-3">Tiempo de Impresión (h/ML)</th>
                      <th className="px-6 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {materials.map((m) => {
                      const isEditing = editingMaterialId === m.id;

                      return (
                        <tr key={m.id} className="hover:bg-slate-50/50 transition">
                          <td className="px-6 py-4 font-semibold text-slate-700">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editedName}
                                onChange={(e) => setEditedName(e.target.value)}
                                className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            ) : (
                              m.name
                            )}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-600">
                            {isEditing ? (
                              <input
                                type="number"
                                step="0.01"
                                value={editedWidth}
                                onChange={(e) => setEditedWidth(parseFloat(e.target.value) || 1.37)}
                                className="w-16 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-center"
                              />
                            ) : (
                              `${m.width} m`
                            )}
                          </td>
                          <td className="px-6 py-4 text-slate-600 font-mono">
                            {isEditing ? (
                              <div className="flex gap-1 items-center">
                                <span className="text-slate-400">$</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={editedCostML}
                                  onChange={(e) => setEditedCostML(parseFloat(e.target.value) || 0)}
                                  className="w-16 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-center"
                                />
                              </div>
                            ) : (
                              `$${m.costML.toFixed(2)}`
                            )}
                          </td>
                          <td className="px-6 py-4 text-slate-600 font-mono">
                            {isEditing ? (
                              <div className="flex gap-1 items-center">
                                <span className="text-slate-400">$</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={editedCostM2}
                                  onChange={(e) => setEditedCostM2(parseFloat(e.target.value) || 0)}
                                  className="w-16 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-center"
                                />
                              </div>
                            ) : (
                              `$${m.costM2.toFixed(2)}`
                            )}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-600">
                            {isEditing ? (
                              <div className="flex gap-1 items-center">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={editedPrintTime}
                                  onChange={(e) => setEditedPrintTime(parseFloat(e.target.value) || 0)}
                                  className="w-16 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-center"
                                />
                                <span className="text-slate-400">h</span>
                              </div>
                            ) : (
                              `${m.printTime.toFixed(2)} h`
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {isEditing ? (
                              <div className="flex gap-1.5 justify-end">
                                <button
                                  onClick={() => handleSaveMaterial(m.id)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded hover:shadow transition cursor-pointer animate-fadeIn"
                                >
                                  Guardar
                                </button>
                                <button
                                  onClick={() => setEditingMaterialId(null)}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 rounded transition cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleEditMaterial(m)}
                                className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 font-bold rounded transition cursor-pointer"
                              >
                                Configurar
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FIXED ACCESSORIES TABLE INFORMATIONAL BLOCK */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-slate-800">
              <div>
                <h3 className="text-xs font-bold font-display text-slate-550 uppercase tracking-wider flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-blue-500" />
                  TABULADOR DE ACCESORIOS Y COSTOS OPERATIVOS FIJOS
                </h3>
                <p className="text-xs text-slate-450 mt-1">
                  Amortización de vida útil basada en rendimiento real de consumibles (3,000 ML o 4,110 m²) según manual del taller.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl text-center space-y-1">
                  <span className="block text-slate-500 text-[10px] uppercase font-bold tracking-tight">Tintas Ecosolventes</span>
                  <div className="font-mono text-slate-800 text-xs font-bold leading-relaxed mt-1">
                    $1.25 / ML <span className="block text-[10px] text-slate-400 font-normal font-sans">o $0.67 / m²</span>
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl text-center space-y-1">
                  <span className="block text-slate-500 text-[10px] uppercase font-bold tracking-tight">Plotter de Impresión</span>
                  <div className="font-mono text-slate-800 text-xs font-bold leading-relaxed mt-1">
                    $2.64 / ML <span className="block text-[10px] text-slate-400 font-normal font-sans">o $1.93 / m²</span>
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl text-center space-y-1">
                  <span className="block text-slate-500 text-[10px] uppercase font-bold tracking-tight">Plotter de Corte</span>
                  <div className="font-mono text-amber-700 text-xs font-bold leading-relaxed mt-1">
                    $1.10 / ML <span className="block text-[10px] text-slate-400 font-normal font-sans">o $0.80 / m²</span>
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl text-center space-y-1">
                  <span className="block text-slate-500 text-[10px] uppercase font-bold tracking-tight">Desgaste de Cuchilla</span>
                  <div className="font-mono text-amber-700 text-xs font-bold leading-relaxed mt-1">
                    $0.32 / ML <span className="block text-[10px] text-slate-400 font-normal font-sans">o $0.17 / m²</span>
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl text-center space-y-1 col-span-1">
                  <span className="block text-slate-500 text-[10px] uppercase font-bold tracking-tight">Laminado (Mat. + Máq.)</span>
                  <div className="font-mono text-emerald-700 text-xs font-bold leading-relaxed mt-1">
                    $12.32 / ML <span className="block text-[10px] text-slate-400 font-normal font-sans">o $6.91 / m²</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: SAVED QUOTES HISTORY */}
        {activeTab === 'history' && (
          <div className="col-span-12 space-y-4 text-slate-800">
            
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold font-display text-slate-950">Historial de Presupuestos Resguardados</h2>
                <p className="text-xs text-slate-550 mt-1">Cotizaciones guardadas mediante persistencia local de navegador.</p>
              </div>
              <span className="text-xs bg-slate-50 border border-slate-200 px-3 py-1 text-slate-600 rounded-lg font-mono font-semibold">
                Total guardados: <strong>{savedQuotes.length}</strong>
              </span>
            </div>

            {savedQuotes.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl py-12 text-center text-slate-500 shadow-sm">
                <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3 animate-bounce" />
                <p className="text-sm">Aún no has guardado ninguna cotización en el historial.</p>
                <p className="text-xs mt-1 text-slate-400">Completa el formulario de cliente en la página del cotizador para cargarlas aquí.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedQuotes.map((q) => (
                  <div 
                    key={q.id} 
                    className="bg-white border border-slate-200 hover:border-slate-350 rounded-2xl p-5 shadow-sm flex flex-col justify-between transition group relative text-slate-850"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="text-[10px] bg-slate-100 text-slate-500 px-2.5 py-0.5 rounded font-mono font-semibold border border-slate-200">
                            {q.date}
                          </span>
                          <h3 className="font-bold text-slate-900 font-display mt-2 group-hover:text-blue-600 transition">
                            {q.projectName}
                          </h3>
                          <p className="text-xs text-slate-500 font-medium">Cliente: {q.clientName}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold text-slate-800 block font-mono">
                            {formatRawUSD(q.breakdown.totalFinal)}
                          </span>
                          <span className="text-[10px] text-slate-550 block font-mono font-bold">
                            {formatBs(q.breakdown.totalFinal * activeExchangeRate)}
                          </span>
                          <span className="text-[9px] text-blue-600 block font-mono font-bold mt-0.5">
                            {formatRawUSD(q.breakdown.unitPriceFinal)} / ud
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 mt-3">
                        <span className="bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-[10px] text-slate-550 font-mono">
                          {getMaterialName(q.input.materialId)}
                        </span>
                        <span className="bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-[10px] text-slate-550 font-mono">
                          {q.input.widthCm}x{q.input.heightCm} cm
                        </span>
                        <span className="bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-[10px] text-slate-550 font-mono">
                          {q.input.quantity} uds
                        </span>
                        {q.input.hasCut && (
                          <span className="bg-amber-50 text-amber-700 font-mono border border-amber-200 px-1.5 py-0.5 rounded text-[9px] font-bold">
                            Corte
                          </span>
                        )}
                        {q.input.hasLaminate && (
                          <span className="bg-emerald-50 text-emerald-700 font-mono border border-emerald-250 px-1.5 py-0.5 rounded text-[9px] font-bold">
                            Lami
                          </span>
                        )}
                        <span className="bg-blue-50 text-blue-700 font-mono border border-blue-200 px-1.5 py-0.5 rounded text-[9px] font-bold">
                          Cobro: {q.input.quoteType}
                        </span>
                      </div>

                      <p className="text-[10px] text-slate-500 font-mono mt-3">
                        Largo Real: <strong>{q.layout.linearMetersReal.toFixed(2)} ML</strong> (incluye {q.layout.bleedMeters*100}cm sangrado) | Horas Plotter: <strong>{q.layout.printingHoursTotal.toFixed(2)} Hrs</strong>
                      </p>

                      {q.notes && (
                        <p className="text-[11px] mt-2 text-slate-500 italic bg-slate-50 p-2 rounded-lg border border-slate-150">
                          &ldquo;{q.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex gap-2.5 mt-4 pt-3.5 border-t border-slate-150 justify-end">
                      <button
                        onClick={(e) => handleDeleteSavedQuote(q.id, e)}
                        className="p-1.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg border border-slate-200 transition cursor-pointer"
                        title="Borrar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handlePrintQuote(q.id)}
                        className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition cursor-pointer flex items-center justify-center gap-1"
                        title="Imprimir PDF"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleApplySavedQuote(q)}
                        className="py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 rounded-lg text-xs font-semibold cursor-pointer border border-slate-200 transition flex items-center gap-1"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Cargar Parámetros
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}

          </div>
        )}

      </div>
      
    </div>
  );
}
