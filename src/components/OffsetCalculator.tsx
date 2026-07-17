import React, { useState, useMemo, useEffect } from 'react';
import { 
  Sliders, 
  Settings, 
  Printer, 
  Layers, 
  Coins, 
  Info, 
  TrendingUp, 
  RefreshCw, 
  ChevronDown, 
  ArrowLeftRight, 
  Cpu, 
  HelpCircle,
  Plus,
  Trash2
} from 'lucide-react';
import { 
  OffsetMachine, 
  OffsetPaper, 
  OffsetJobParams, 
  OffsetCostBreakdown, 
  OffsetSettings, 
  INITIAL_OFFSET_MACHINES, 
  INITIAL_OFFSET_PAPERS 
} from '../types/offset';
import { calculateOffsetFit, calculateOffsetQuote } from '../utils/offsetCalculator';

export default function OffsetCalculator({ liveBcv = 36.5, liveParalelo = 42.0 }: { liveBcv?: number; liveParalelo?: number }) {
  // --- Persistent Storage Hooks / State ---
  const [machines, setMachines] = useState<OffsetMachine[]>(INITIAL_OFFSET_MACHINES);
  const [papers, setPapers] = useState<OffsetPaper[]>(INITIAL_OFFSET_PAPERS);
  
  const [rateType, setRateType] = useState<'bcv' | 'paralelo' | 'manual'>('bcv');
  const [customRate, setCustomRate] = useState<string>('');

  const activeExchangeRate = useMemo(() => {
    if (rateType === 'bcv') return liveBcv || 36.5;
    if (rateType === 'paralelo') return liveParalelo || 42.0;
    const parsed = parseFloat(customRate);
    return isNaN(parsed) || parsed <= 0 ? (liveBcv || 36.5) : parsed;
  }, [rateType, liveBcv, liveParalelo, customRate]);

  // Main Job Inputs
  const [params, setParams] = useState<OffsetJobParams>({
    units: 0,
    pieceWidth: 0,
    pieceHeight: 0,
    machineId: 'gto-52',
    paperId: 'bond-75',
    customPaperPrice: undefined,
    frontColors: 1,
    backColors: 0,
    hasCut: false,
    hasFold: false,
    hasStaple: false,
    hasUv: false,
    hasTroquel: false,
    troquelSize: '1/4',
    customTroquelMoldCost: undefined
  });

  // Settings
  const [settings, setSettings] = useState<OffsetSettings>({
    plateCost: 14.00,
    laborRate: 20.66,
    marginPct: 30,
    taxPct: 16,
    exchangeRate: 1.32 // protection markup index
  });

  const [showSettingsPanel, setShowSettingsPanel] = useState<boolean>(false);
  const [isPrintActive, setIsPrintActive] = useState<boolean>(false);

  // Selected Entities
  const selectedMachine = useMemo(() => {
    return machines.find(m => m.id === params.machineId) || machines[0];
  }, [machines, params.machineId]);

  const selectedPaper = useMemo(() => {
    return papers.find(p => p.id === params.paperId) || papers[0];
  }, [papers, params.paperId]);

  // Calculations
  const fitDetails = useMemo(() => {
    return calculateOffsetFit(params.pieceWidth, params.pieceHeight, selectedMachine.maxW, selectedMachine.maxH);
  }, [params.pieceWidth, params.pieceHeight, selectedMachine]);

  const breakdown: OffsetCostBreakdown = useMemo(() => {
    return calculateOffsetQuote(params, selectedMachine, selectedPaper, settings);
  }, [params, selectedMachine, selectedPaper, settings]);

  const isOutOfArea = useMemo(() => {
    if (params.pieceWidth <= 0 || params.pieceHeight <= 0) return false;
    const usefulW = selectedMachine.maxW - 1.5;
    const usefulH = selectedMachine.maxH - 1.5;

    const fitsNormal = params.pieceWidth <= usefulW && params.pieceHeight <= usefulH;
    const fitsRotated = params.pieceHeight <= usefulW && params.pieceWidth <= usefulH;
    return !fitsNormal && !fitsRotated;
  }, [params.pieceWidth, params.pieceHeight, selectedMachine]);

  const handlePrint = () => {
    setIsPrintActive(true);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const formatBs = (val: number) => {
    return 'Bs. ' + (val * activeExchangeRate).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
    <div className="w-full">
      
      {/* LOCAL CONTROLLERS BAR (NO PRINT) */}
      <div className="no-print bg-slate-900 border-b border-slate-950 px-5 py-3 flex flex-col md:flex-row justify-between items-center gap-3 rounded-t-2xl">
        <div className="flex flex-wrap items-center justify-between md:justify-start gap-3 w-full md:w-auto">
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 bg-indigo-600 rounded flex items-center justify-center font-bold text-white shadow-md">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-white flex items-center gap-2">
                Calculadora de Imprenta Offset <span className="text-[10px] text-slate-400">GTO & KORD</span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 border border-slate-805 px-3 py-1 rounded-lg text-xs">
            <span className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Tasa Cobro Bs:</span>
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
      </div>

      {/* PRINT-ONLY TEMPLATE OVERLAY */}
      {isPrintActive && (
        <div className="print-only hidden p-8 bg-white text-slate-900 font-sans border-0 shadow-none">
          <div className="flex justify-between items-start border-b-2 border-indigo-650 pb-5">
            <div>
              <h2 className="text-3xl font-bold font-display text-slate-800 tracking-tight">Presupuesto Imprenta Offset</h2>
              <p className="text-sm text-indigo-650 font-mono mt-1">Estimación Técnica del Trabajo</p>
              <div className="mt-3 text-xs text-slate-500 space-y-0.5">
                <p><strong>Fecha:</strong> {new Date().toLocaleDateString('es-ES')}</p>
                <p><strong>Fórmula:</strong> Costos Directos + 30% Margen</p>
              </div>
            </div>
            <div className="text-right">
              <h3 className="text-lg font-bold text-slate-800">Carioprint Offset</h3>
              <p className="text-xs text-slate-550 mt-1">Control de Puestas a Punto y Mermas</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 my-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400 mb-2">Especificaciones de Tirada</h4>
              <p className="text-sm"><strong>Máquina:</strong> {selectedMachine.name}</p>
              <p className="text-sm mt-1"><strong>Papel Comercial:</strong> {selectedPaper.name}</p>
              <p className="text-sm mt-1"><strong>Dimensiones:</strong> {params.pieceWidth} x {params.pieceHeight} cm</p>
              <p className="text-sm mt-1"><strong>Cantidad Pedida:</strong> {params.units} unidades</p>
            </div>
            <div>
              <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400 mb-2">Tintas y Montaje</h4>
              <p className="text-sm"><strong>Colores Frente/Tiro:</strong> {params.frontColors} tintas</p>
              <p className="text-sm mt-0.5"><strong>Colores Reverso/Retiro:</strong> {params.backColors} tintas</p>
              <p className="text-sm mt-0.5"><strong>Planchas CTP requeridas:</strong> {breakdown.totalPlates} unidades</p>
              <p className="text-sm mt-0.5"><strong>Piezas por Pliego de máquina:</strong> {breakdown.fitQty} uds</p>
            </div>
          </div>

          <table className="w-full text-left my-6 border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 text-xs font-bold text-slate-500 uppercase">
                <th className="py-2.5">Detalle del Proceso de Estimación</th>
                <th className="py-2.5 text-center">Fórmula / Proporción</th>
                <th className="py-2.5 text-right">Métrica / Costo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              <tr>
                <td className="py-3">
                  <strong>Papel Comercial (Pliegos Enteros)</strong>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Hojas máquina netas: {breakdown.netSheets} + Merma por puesta a punto: {breakdown.wastedSheets} (50 hojas/color).
                  </div>
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  {breakdown.netSheets + breakdown.wastedSheets} hojas / Divisor {selectedMachine.divisor}
                </td>
                <td className="py-3 text-right">
                  <strong>{breakdown.totalPliegos} pliegos</strong> / $ {formatCurrency(breakdown.paperCost)}
                </td>
              </tr>
              <tr>
                <td className="py-3">
                  <strong>Planchas CTP (Matrices de Metal)</strong>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Preparación independiente a una tasa de $ {formatCurrency(settings.plateCost)} por plancha.
                  </div>
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  {breakdown.totalPlates} planchas x $ {formatCurrency(settings.plateCost)}
                </td>
                <td className="py-3 text-right">
                  $ {formatCurrency(breakdown.platesCost)}
                </td>
              </tr>
              <tr>
                <td className="py-3">
                  <strong>Tiempo de Imprenta (Montaje + Tiraje)</strong>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Puesta a punto: {selectedMachine.setupTimePerColor * 60} mins/color. Velocidad: {selectedMachine.speedPph} pliegos/hora.
                  </div>
                </td>
                <td className="py-3 text-center font-mono text-xs text-slate-500">
                  {breakdown.printHours.toFixed(2)} horas x $ {formatCurrency(settings.laborRate)}/h
                </td>
                <td className="py-3 text-right">
                  $ {formatCurrency(breakdown.printTimeCost)}
                </td>
              </tr>
              {params.hasTroquel && (
                <tr>
                  <td className="py-3">
                    <strong>Troquelado (Heidelberg 1/4 Pliego)</strong>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Troqueladora con tasa de $ {params.troquelSize === '1/2' ? '27' : '20'} por millar. Molde de troquel: $ {formatCurrency(params.customTroquelMoldCost || 50)}.
                    </div>
                  </td>
                  <td className="py-3 text-center font-mono text-xs text-slate-500">
                    Corte de contornos físicos
                  </td>
                  <td className="py-3 text-right font-semibold">
                    $ {formatCurrency(breakdown.troquelCost)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="flex justify-end mt-10">
            <div className="w-96 border-t-2 border-slate-800 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-500 font-mono">
                <span>Costo Producción Directo:</span>
                <span>$ {formatCurrency(breakdown.totalProduction)}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-mono">
                <span>Utilidad / Margen ({settings.marginPct}%):</span>
                <span>+ $ {formatCurrency(breakdown.marginAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-mono">
                <span>Subtotal Neto:</span>
                <span>$ {formatCurrency(breakdown.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-mono">
                <span>Impuesto IVA ({settings.taxPct}%):</span>
                <span>$ {formatCurrency(breakdown.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-350 pt-2.5 text-base font-bold text-slate-900 font-mono">
                <span>Total en Dólares (USD):</span>
                <span className="text-lg text-indigo-700">$ {formatCurrency(breakdown.totalFinal)}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-slate-200 pt-2 text-base font-black text-slate-900 font-mono">
                <span>Total en Bolívares (Bs):</span>
                <span className="text-lg text-emerald-700">{formatBs(breakdown.totalFinal)}</span>
              </div>
              <div className="text-[10px] text-slate-400 text-right mt-1 font-medium font-sans">
                Tasa cambiaria aplicada: Bs. {activeExchangeRate.toFixed(2)} por Dólar.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN LAYOUT WRAPPER (NO-PRINT ENHANCED) */}
      <div className="no-print mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
        
        {/* LEFT COLUMN: PARAMETERS & INPUTS (lg:col-span-5) */}
        <div className="lg:col-span-5 flex flex-col gap-5 text-slate-800">
          
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600"></div>
            
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-4 flex items-center gap-2">
              <Sliders className="h-4 w-4" />
              1. PARÁMETROS DEL TRABAJO OFFSET
            </h2>

            <div className="space-y-4">
              
              {/* MACHINE SELECTOR */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Prensa / Máquina de Impresión
                </label>
                <select
                  value={params.machineId}
                  onChange={(e) => setParams(prev => ({ ...prev, machineId: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-755 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none font-medium cursor-pointer"
                >
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — Max {m.maxW}x{m.maxH} cm
                    </option>
                  ))}
                </select>
              </div>

              {/* PAPER SELECTOR & CUSTOM PRICE */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Papel Comercial (Pliego en Bruto)
                </label>
                <select
                  value={params.paperId}
                  onChange={(e) => setParams(prev => ({ ...prev, paperId: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-755 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none font-medium cursor-pointer"
                >
                  {papers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${p.pricePerPliego.toFixed(2)} ppl)
                    </option>
                  ))}
                </select>

                <div className="mt-2 grid grid-cols-2 gap-2 bg-slate-50 p-2.5 border border-slate-150 rounded-xl text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase tracking-tight mb-1">Precio Pliego ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder={`Def: $${selectedPaper.pricePerPliego.toFixed(2)}`}
                      value={params.customPaperPrice === undefined ? '' : params.customPaperPrice}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setParams(prev => ({ ...prev, customPaperPrice: isNaN(val) ? undefined : val }));
                      }}
                      className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-center font-mono font-bold"
                    />
                  </div>
                  <div className="flex flex-col justify-center items-center text-center">
                    <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-tight">Divisor Fijo</span>
                    <span className="font-mono font-extrabold text-slate-600 mt-1">/ {selectedMachine.divisor} de Pliego</span>
                  </div>
                </div>
              </div>

              {/* QUANTITY SLIDER & INPUT */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                    Cantidad de Unidades Finales
                  </label>
                  <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-150">
                    {params.units} uds
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="10000"
                    step="100"
                    value={params.units}
                    onChange={(e) => setParams(prev => ({ ...prev, units: parseInt(e.target.value) || 0 }))}
                    className="flex-grow h-1 bg-slate-200 transition rounded-lg appearance-none cursor-pointer accent-indigo-650"
                  />
                  <input
                    type="number"
                    min="0"
                    value={params.units === 0 ? '' : params.units}
                    onChange={(e) => setParams(prev => ({ ...prev, units: Math.max(0, parseInt(e.target.value) || 0) }))}
                    className="w-18 bg-slate-50 border border-slate-200 text-slate-755 rounded-lg py-1.5 text-center text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex gap-1 mt-2 overflow-x-auto pb-1 select-none">
                  {[500, 1000, 2000, 5000, 10000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setParams(prev => ({ ...prev, units: v }))}
                      className={`text-[9px] px-2 py-1 rounded border font-bold cursor-pointer transition shrink-0 ${
                        params.units === v 
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm' 
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {v} uds
                    </button>
                  ))}
                </div>
              </div>

              {/* PIECE SIZE INPUTS */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Ancho pieza (cm)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="0.0"
                    value={params.pieceWidth === 0 ? '' : params.pieceWidth}
                    onChange={(e) => setParams(prev => ({ ...prev, pieceWidth: Math.max(0, parseFloat(e.target.value) || 0) }))}
                    className="w-full bg-slate-50 border border-slate-205 text-slate-755 rounded-lg px-2.5 py-1.5 text-xs font-mono text-center focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Alto pieza (cm)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="0.0"
                    value={params.pieceHeight === 0 ? '' : params.pieceHeight}
                    onChange={(e) => setParams(prev => ({ ...prev, pieceHeight: Math.max(0, parseFloat(e.target.value) || 0) }))}
                    className="w-full bg-slate-50 border border-slate-205 text-slate-755 rounded-lg px-2.5 py-1.5 text-xs font-mono text-center focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* COLORS/INKS CONFIGURATION */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-3">
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Tiraje de Tintas (CMYK / Pantones)</h4>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase tracking-tight mb-1 text-center">Colores Frente (Tiro)</label>
                    <select
                      value={params.frontColors}
                      onChange={(e) => setParams(prev => ({ ...prev, frontColors: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-white border border-slate-200 text-slate-700 rounded p-1 text-xs text-center font-bold outline-none"
                    >
                      <option value={1}>1 tinta (K / B&N)</option>
                      <option value={2}>2 tintas</option>
                      <option value={4}>4 tintas (CMYK / Full Color)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase tracking-tight mb-1 text-center">Colores Reverso (Retiro)</label>
                    <select
                      value={params.backColors}
                      onChange={(e) => setParams(prev => ({ ...prev, backColors: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-white border border-slate-200 text-slate-700 rounded p-1 text-xs text-center font-bold outline-none"
                    >
                      <option value={0}>0 (Solo Tiro)</option>
                      <option value={1}>1 color</option>
                      <option value={2}>2 colores</option>
                      <option value={4}>4 colores (Doble CMYK)</option>
                    </select>
                  </div>
                </div>
                <div className="text-[9px] text-slate-400 text-center leading-none">
                  Cada color en tiro/retiro añade una plancha CTP adicional de $ {formatCurrency(settings.plateCost)}.
                </div>
              </div>

              {/* POST PRESS PROCESS CHECKBOXES */}
              <div className="border-t border-slate-200 pt-4 space-y-2">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">ACABADOS Y POST-PRENSA</h3>
                
                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-lg cursor-pointer border border-slate-200 text-[11px] font-bold">
                    <input
                      type="checkbox"
                      checked={params.hasCut}
                      onChange={(e) => setParams(prev => ({ ...prev, hasCut: e.target.checked }))}
                      className="h-3.5 w-3.5 text-indigo-650 bg-white rounded border-slate-350 focus:ring-indigo-500"
                    />
                    Corte (Guillotina)
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-lg cursor-pointer border border-slate-200 text-[11px] font-bold">
                    <input
                      type="checkbox"
                      checked={params.hasFold}
                      onChange={(e) => setParams(prev => ({ ...prev, hasFold: e.target.checked }))}
                      className="h-3.5 w-3.5 text-indigo-650 bg-white rounded border-slate-350 focus:ring-indigo-500"
                    />
                    Doblado (Plegador)
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-lg cursor-pointer border border-slate-200 text-[11px] font-bold">
                    <input
                      type="checkbox"
                      checked={params.hasStaple}
                      onChange={(e) => setParams(prev => ({ ...prev, hasStaple: e.target.checked }))}
                      className="h-3.5 w-3.5 text-indigo-650 bg-white rounded border-slate-350 focus:ring-indigo-500"
                    />
                    Alzado / Engrapado
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-lg cursor-pointer border border-slate-200 text-[11px] font-bold">
                    <input
                      type="checkbox"
                      checked={params.hasUv}
                      onChange={(e) => setParams(prev => ({ ...prev, hasUv: e.target.checked }))}
                      className="h-3.5 w-3.5 text-indigo-650 bg-white rounded border-slate-350 focus:ring-indigo-500"
                    />
                    Barnizado UV
                  </label>
                </div>

                {/* Troquelado Sub-options Panel */}
                <div className="mt-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs select-none">
                    <input
                      type="checkbox"
                      checked={params.hasTroquel}
                      onChange={(e) => setParams(prev => ({ ...prev, hasTroquel: e.target.checked }))}
                      className="h-4 w-4 text-indigo-600 bg-white rounded border-slate-300 focus:ring-indigo-500"
                    />
                    <div>
                      <span>Troquelado (Heidelberg 1/4)</span>
                      <p className="text-[9px] text-slate-400 font-normal">Golpe de cuchilla industrial</p>
                    </div>
                  </label>

                  {params.hasTroquel && (
                    <div className="grid grid-cols-2 gap-3.5 pt-2 border-t border-slate-200/60 animate-fadeIn">
                      <div>
                        <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-tight mb-1">Medidas del pliego</label>
                        <select
                          value={params.troquelSize}
                          onChange={(e) => setParams(prev => ({ ...prev, troquelSize: e.target.value as any }))}
                          className="w-full bg-white border border-slate-250 text-slate-700 rounded p-1 text-xs font-bold"
                        >
                          <option value="1/4">Hasta 1/4 Pliego ($20/mil)</option>
                          <option value="1/2">Hasta 1/2 Pliego ($27/mil)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-tight mb-1">Costo Físico del Troquel ($)</label>
                        <input
                          type="number"
                          placeholder="e.g. $50.00"
                          value={params.customTroquelMoldCost === undefined ? '' : params.customTroquelMoldCost}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setParams(prev => ({ ...prev, customTroquelMoldCost: isNaN(val) ? undefined : val }));
                          }}
                          className="w-full px-2 py-1 bg-white border border-slate-250 rounded font-mono text-xs font-bold text-center"
                        />
                      </div>
                    </div>
                  )}
                </div>

              </div>

            </div>
          </div>

          {/* ADMIN SETTINGS TOGGLE */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <button
              onClick={() => setShowSettingsPanel(!showSettingsPanel)}
              className="w-full px-5 py-3 bg-slate-50/50 hover:bg-slate-100/60 transition text-slate-650 hover:text-slate-850 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer outline-none"
            >
              <span className="flex items-center gap-1.5 uppercase font-bold tracking-wider text-slate-500 font-sans text-[10.5px]">
                <Settings className="h-4 w-4 text-slate-500" />
                {showSettingsPanel ? 'Ocultar Parámetros Base del Taller' : 'Ver Parámetros Base del Taller'}
              </span>
              <ChevronDown className={`h-4.5 w-4.5 text-slate-400 transition-transform duration-200 ${showSettingsPanel ? 'rotate-180' : ''}`} />
            </button>

            {showSettingsPanel && (
              <div className="p-5 border-t border-slate-150 bg-white space-y-4 font-sans text-xs">
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                    <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-tight">MANO DE OBRA / H</span>
                    <div className="flex gap-1 justify-center items-center mt-1">
                      <span className="text-[10px] text-slate-450">$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={settings.laborRate}
                        onChange={(e) => setSettings(prev => ({ ...prev, laborRate: Math.max(0, parseFloat(e.target.value) || 0) }))}
                        className="w-14 text-center bg-transparent border-0 text-slate-700 text-xs font-mono focus:ring-0 focus:outline-none font-bold"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                    <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-tight">MARGEN COMERCIAL %</span>
                    <div className="flex gap-1 justify-center items-center mt-1">
                      <input
                        type="number"
                        step="1"
                        value={settings.marginPct}
                        onChange={(e) => setSettings(prev => ({ ...prev, marginPct: Math.max(0, parseFloat(e.target.value) || 0) }))}
                        className="w-12 text-center bg-transparent border-0 text-slate-700 text-xs font-mono focus:ring-0 focus:outline-none font-bold"
                      />
                      <span className="text-xs text-slate-400">%</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                    <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-tight">COSTO PLANCHA CTP</span>
                    <div className="flex gap-1 justify-center items-center mt-1">
                      <span className="text-[10px] text-slate-450">$</span>
                      <input
                        type="number"
                        step="0.10"
                        value={settings.plateCost}
                        onChange={(e) => setSettings(prev => ({ ...prev, plateCost: Math.max(0, parseFloat(e.target.value) || 0) }))}
                        className="w-14 text-center bg-transparent border-0 text-slate-700 text-xs font-mono focus:ring-0 focus:outline-none font-bold"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                    <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-tight">IMPUESTO IVA %</span>
                    <div className="flex gap-1 justify-center items-center mt-1">
                      <input
                        type="number"
                        step="1"
                        value={settings.taxPct}
                        onChange={(e) => setSettings(prev => ({ ...prev, taxPct: Math.max(0, parseFloat(e.target.value) || 0) }))}
                        className="w-12 text-center bg-transparent border-0 text-slate-700 text-xs font-mono focus:ring-0 focus:outline-none font-bold"
                      />
                      <span className="text-xs text-slate-400">%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: PREVIEW & TECHNICAL COST BREAKDOWN (lg:col-span-7) */}
        <div className="lg:col-span-7 flex flex-col gap-5 text-slate-800">
          
          {/* WARNING PIECE OVERFLOWS MACHINE SIZE */}
          {isOutOfArea && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex gap-3 text-rose-800 shadow-sm animate-fadeIn">
              <Info className="h-6 w-6 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-rose-700">La pieza supera el pliego de máquina</h3>
                <p className="text-[11px] mt-0.5 text-rose-650">
                  Las dimensiones de tu pieza ({params.pieceWidth} x {params.pieceHeight} cm) superan el área máxima útil utilizable de la prensa {selectedMachine.name} ({selectedMachine.maxW - 1.5} x {selectedMachine.maxH - 1.5} cm).
                  Intenta cambiar a una prensa de formato más grande (ej: KORD 64) o rotar el tamaño.
                </p>
              </div>
            </div>
          )}

          {/* MAIN DYNAMIC RECEIPT BOARD */}
          {params.units === 0 || params.pieceWidth === 0 || params.pieceHeight === 0 ? (
            <div className="bg-slate-900 text-white rounded-2xl shadow-xl overflow-hidden border border-slate-800 p-8 text-center flex flex-col items-center justify-center min-h-[350px]">
              <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-full mb-4 border border-indigo-500/20">
                <Printer className="w-8 h-8 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-slate-150">Esperando Parámetros del Trabajo Offset</h3>
              <p className="text-xs text-slate-450 mt-2 max-w-sm leading-relaxed mx-auto">
                Por favor, introduzca la cantidad de unidades, las dimensiones de la pieza final y el papel comercial en el configurador para generar la cotización.
              </p>
            </div>
          ) : (
            <>
              {/* FINAL GRAND TICKET */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-150 pb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-750">
                    <Coins className="h-4 w-4 text-indigo-650" />
                    RESUMEN DE COTIZACIÓN COMERCIAL
                  </span>
                  <span className="text-[10px] text-slate-450 font-mono font-bold">
                    Tiraje: {params.units} uds • {selectedMachine.name}
                  </span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  
                  {/* Detailed Direct Cost Items */}
                  <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-600">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase mb-1">Componentes de Imprenta</span>
                    <div className="flex justify-between border-b border-slate-200/50 pb-1">
                      <span>Papel Pliego ({breakdown.totalPliegos} pliegos):</span>
                      <span className="text-slate-850 font-bold">{formatRawUSD(breakdown.paperCost)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200/50 pb-1">
                      <span>Planchas CTP ({breakdown.totalPlates} planchas):</span>
                      <span className="text-slate-850 font-bold">{formatRawUSD(breakdown.platesCost)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200/50 pb-1">
                      <span>Tiempo Máquina ({breakdown.printHours.toFixed(2)} h):</span>
                      <span className="text-slate-850 font-bold">{formatRawUSD(breakdown.printTimeCost)}</span>
                    </div>
                    {params.hasTroquel && (
                      <div className="flex justify-between border-b border-slate-200/50 pb-1">
                        <span>Troquelado (Golpes + Molde):</span>
                        <span className="text-indigo-700 font-bold">{formatRawUSD(breakdown.troquelCost)}</span>
                      </div>
                    )}
                    {breakdown.finishingCost > 0 && (
                      <div className="flex justify-between border-b border-slate-200/50 pb-1">
                        <span>Acabados Post-prensa:</span>
                        <span className="text-slate-850 font-bold">{formatRawUSD(breakdown.finishingCost)}</span>
                      </div>
                    )}
                    <div className="pt-2 flex justify-between text-slate-900 font-bold border-t border-slate-200/80 text-[11.5px]">
                      <span>Costo de Producción:</span>
                      <span className="text-indigo-650">{formatRawUSD(breakdown.totalProduction)}</span>
                    </div>
                  </div>

                  {/* Main Grand Total board */}
                  <div className="bg-slate-900 border border-slate-950 rounded-xl p-4.5 shadow flex flex-col justify-between text-white text-center md:text-left">
                    <div className="space-y-1">
                      <span className="text-[9.5px] bg-indigo-650 text-white font-extrabold px-2.5 py-0.5 rounded-full border border-indigo-500/20 uppercase tracking-wider">
                        PRESUPUESTO FINAL DE VENTA
                      </span>
                      <div className="text-3xl font-black text-white font-mono leading-none tracking-tight pt-1.5">
                        {formatRawUSD(breakdown.totalFinal)}
                      </div>
                      <div className="text-sm font-bold text-emerald-400 font-mono">
                        {formatBs(breakdown.totalFinal)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono leading-none pt-1">
                        Costo unitario: <strong className="text-slate-100">{formatRawUSD(breakdown.unitPriceFinal)}</strong> ({formatBs(breakdown.unitPriceFinal)}) / ud
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-2.5 mt-3 space-y-1 font-mono text-[9px] text-slate-400">
                      <div className="flex justify-between">
                        <span>Costo Base:</span>
                        <span>{formatRawUSD(breakdown.totalProduction)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Utilidad / Margen ({settings.marginPct}%):</span>
                        <span className="text-indigo-400 font-bold">+{formatRawUSD(breakdown.marginAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Impuesto IVA ({settings.taxPct}%):</span>
                        <span>+{formatRawUSD(breakdown.taxAmount)}</span>
                      </div>
                    </div>
                  </div>

                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handlePrint}
                    className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow hover:shadow-indigo-500/10 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Printer className="h-4 w-4" />
                    Imprimir Comprobante PDF
                  </button>
                </div>
              </div>

              {/* TECHNICAL MEMORY OF THE RUN */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3.5">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-indigo-500" />
                  MEMORIA TÉCNICA DEL TALLER (PUESTA A PUNTO)
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                  
                  {/* Step 1: Geometry Fit */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <span className="text-[9.5px] font-bold text-indigo-650 uppercase tracking-wide block">1. Distribución en Pliego</span>
                    <p className="text-slate-500 text-[11px] leading-relaxed">
                      Se aprovecha el pliego de máquina de <strong>{selectedMachine.maxW}x{selectedMachine.maxH} cm</strong> (útil: {selectedMachine.maxW - 1.5}x{selectedMachine.maxH - 1.5} cm).
                    </p>
                    <div className="flex justify-between font-mono text-[10.5px] text-slate-650 font-bold pt-1 border-t border-slate-200/50">
                      <span>Rendimiento:</span>
                      <span className="text-slate-800">{fitQty} piezas/hoja ({fitDetails.cols}x{fitDetails.rows})</span>
                    </div>
                  </div>

                  {/* Step 2: Paper wasted */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <span className="text-[9.5px] font-bold text-indigo-650 uppercase tracking-wide block">2. Mermas y Papel comercial</span>
                    <p className="text-slate-500 text-[11px] leading-relaxed">
                      Hojas netas de tiraje: <strong>{breakdown.netSheets}</strong>. Merma técnica: <strong>{breakdown.wastedSheets} hojas</strong> (50 por plancha).
                    </p>
                    <div className="flex justify-between font-mono text-[10.5px] text-slate-650 font-bold pt-1 border-t border-slate-200/50">
                      <span>Total Pliegos:</span>
                      <span className="text-slate-800">{breakdown.totalPliegos} pliegos enteros</span>
                    </div>
                  </div>

                  {/* Step 3: Plates CTP */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <span className="text-[9.5px] font-bold text-indigo-650 uppercase tracking-wide block">3. Matrices y planchas (CTP)</span>
                    <p className="text-slate-500 text-[11px] leading-relaxed">
                      Cada color de impresión por cara requiere una plancha.
                    </p>
                    <div className="flex justify-between font-mono text-[10.5px] text-slate-650 font-bold pt-1 border-t border-slate-200/50">
                      <span>Planchas requeridas:</span>
                      <span className="text-slate-800">{breakdown.totalPlates} planchas CTP</span>
                    </div>
                  </div>

                  {/* Step 4: Machine run time */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <span className="text-[9.5px] font-bold text-indigo-650 uppercase tracking-wide block">4. Tiempos de Tirada</span>
                    <p className="text-slate-500 text-[11px] leading-relaxed">
                      Puesta a punto: {breakdown.totalPlates * (selectedMachine.setupTimePerColor * 60)} mins. Impresión: {((breakdown.netSheets + breakdown.wastedSheets) / selectedMachine.speedPph * 60).toFixed(0)} mins.
                    </p>
                    <div className="flex justify-between font-mono text-[10.5px] text-slate-650 font-bold pt-1 border-t border-slate-200/50">
                      <span>Horas de máquina:</span>
                      <span className="text-slate-800">{breakdown.printHours.toFixed(2)} horas</span>
                    </div>
                  </div>

                </div>
              </div>
            </>
          )}

        </div>

      </div>

    </div>
  );
}
