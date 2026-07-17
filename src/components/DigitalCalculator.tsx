import React, { useState, useMemo, useEffect } from 'react';
import { 
  Printer, 
  Coins, 
  Sliders, 
  Info, 
  TrendingUp, 
  Plus
} from 'lucide-react';

import { PrintJobParams, TalonarioParams, SystemSettings, PaperType, SheetFormat } from '../types/digital';
import { INITIAL_PAPERS, INITIAL_SHEET_FORMATS } from '../data/digitalPapers';
import { estimatePrintJob, estimateTalonarios, DEFAULT_SETTINGS, getUtilityPercentage } from '../utils/digitalCalculator';

import QuoteTable from './DigitalQuoteTable';
import SystemSettingsPanel from './DigitalSettingsPanel';

const PIECE_PRESETS = [
  { name: 'Tarjeta', width: 9.0, height: 5.5, description: 'Crédito/Presentación (9x5.5 cm)' },
  { name: 'Volante A6', width: 10.5, height: 14.8, description: 'Volante standard (10.5x14.8)' },
  { name: 'Postal', width: 10.0, height: 15.0, description: 'Postal clásica (10x15 cm)' },
  { name: 'Folleto A5', width: 14.8, height: 21.0, description: 'Díptico medio (14.8x21)' },
  { name: 'Folleto A4', width: 21.0, height: 29.7, description: 'Carta de menú / A4 (21x29.7)' },
  { name: 'Separador', width: 5.0, height: 15.0, description: 'Punto de libro estándar (5x15)' },
];

export default function DigitalCalculator({ liveBcv = 36.5, liveParalelo = 42.0 }: { liveBcv?: number; liveParalelo?: number }) {
  // Exchange rate selection state
  const [rateType, setRateType] = useState<'bcv' | 'paralelo' | 'manual'>('bcv');
  const [customRate, setCustomRate] = useState<string>('');

  const activeExchangeRate = useMemo(() => {
    if (rateType === 'bcv') return liveBcv || 36.5;
    if (rateType === 'paralelo') return liveParalelo || 42.0;
    const parsed = parseFloat(customRate);
    return isNaN(parsed) || parsed <= 0 ? (liveBcv || 36.5) : parsed;
  }, [rateType, liveBcv, liveParalelo, customRate]);

  // Active Mode (Standard printing vs. Receipt Books/Talonarios)
  const [activeTab, setActiveTab] = useState<'standard' | 'talonarios'>('standard');

  // Application parameters
  const [params, setParams] = useState<PrintJobParams>({
    units: 0,
    pieceWidth: 0,
    pieceHeight: 0,
    sheetFormatId: 'format-1-4-pliego',
    paperTypeId: 'glasse-300',
    isDoubleSided: false,
    coverageId: 'full-color',
  });

  // Talonarios (Receipt Books) parameters
  const [talonarioParams, setTalonarioParams] = useState<TalonarioParams>({
    cantidadTalonarios: 0, // U_ped
    cantidadJuegos: 0, // H_tal
    configJuego: 'original-1-copia', // C_juego
    hojasPorJuego: 2,
    pieceSize: 'media-carta',
    pieceWidth: 14.00,
    pieceHeight: 21.59,
    paperTypeId: 'bond-20',
    factorCaras: 1,
    coverageId: 'negro-sencillo',
  });

  // Settings
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);

  // Editable paper catalog
  const [papers, setPapers] = useState<PaperType[]>(INITIAL_PAPERS);
  const [newPaperName, setNewPaperName] = useState('');
  const [newPaperPrice, setNewPaperPrice] = useState(0.20);
  const [showAddPaper, setShowAddPaper] = useState(false);

  // Active formats
  const formats = INITIAL_SHEET_FORMATS;

  // Selected format & paper entities
  const selectedFormat = useMemo(() => {
    return formats.find(f => f.id === params.sheetFormatId) || formats[0];
  }, [formats, params.sheetFormatId]);

  const selectedPaper = useMemo(() => {
    return papers.find(p => p.id === params.paperTypeId) || papers[0];
  }, [papers, params.paperTypeId]);

  const selectedTalonarioPaper = useMemo(() => {
    return papers.find(p => p.id === talonarioParams.paperTypeId) || papers[0];
  }, [papers, talonarioParams.paperTypeId]);

  // Sync piece size when sheet format blocks layout or switches
  useEffect(() => {
    if (selectedFormat.blockedR1 && activeTab === 'standard') {
      setParams(prev => ({
        ...prev,
        pieceWidth: selectedFormat.width,
        pieceHeight: selectedFormat.height
      }));
    }
  }, [selectedFormat, activeTab]);

  // Handle resetting settings
  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  // Cost calculator trigger
  const estimationResult = useMemo(() => {
    if (activeTab === 'talonarios') {
      const col = estimateTalonarios(talonarioParams, selectedTalonarioPaper, settings);
      return {
        isCorteFinal: true, // Forces display of single result column elegantly
        columns: [col]
      };
    }
    return estimatePrintJob(params, selectedFormat, selectedPaper, settings);
  }, [activeTab, params, talonarioParams, selectedFormat, selectedPaper, selectedTalonarioPaper, settings]);

  // Best calculation column for real-time visualization of sheet utilization
  const bestColumn = useMemo(() => {
    const cols = estimationResult.columns;
    if (cols.length === 0) return null;
    if (cols.length === 1) return cols[0];
    
    const col0Valid = cols[0].rows.precioTotal > 0;
    const col1Valid = cols[1].rows.precioTotal > 0;
    
    if (col0Valid && col1Valid) {
      return cols[0].rows.precioTotal <= cols[1].rows.precioTotal ? cols[0] : cols[1];
    } else if (col0Valid) {
      return cols[0];
    } else if (col1Valid) {
      return cols[1];
    }
    return cols[0];
  }, [estimationResult]);

  // Add a new paper to local list
  const handleAddPaper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPaperName.trim()) return;

    const newId = `custom-${Date.now()}`;
    const newPaper: PaperType = {
      id: newId,
      name: newPaperName.trim(),
      pricePerPliego: Number(newPaperPrice) || 0.20
    };

    setPapers(prev => [...prev, newPaper]);
    setParams(prev => ({ ...prev, paperTypeId: newId }));
    setNewPaperName('');
    setShowAddPaper(false);
  };

  // Validate dimensions safety margin
  const isOutOfUsefulArea = useMemo(() => {
    if (activeTab === 'talonarios') {
      if (talonarioParams.pieceSize !== 'custom') return false;
      const bleed = talonarioParams.hasBleed !== false ? 0.5 : 0;
      const wPieceWithMargin = talonarioParams.pieceWidth + bleed;
      const hPieceWithMargin = talonarioParams.pieceHeight + bleed;
      const utilW = 32;
      const utilH = 47;
      const fitsNormal = wPieceWithMargin <= utilW && hPieceWithMargin <= utilH;
      const fitsRotated = hPieceWithMargin <= utilW && wPieceWithMargin <= utilH;
      return !fitsNormal && !fitsRotated;
    }

    if (params.pieceWidth <= 0 || params.pieceHeight <= 0) return false;

    const bleed = params.hasBleed !== false ? 0.5 : 0;
    const extra = selectedFormat.blockedR1 ? 0 : bleed;
    const wPieceWithMargin = params.pieceWidth + extra;
    const hPieceWithMargin = params.pieceHeight + extra;

    const utilW = selectedFormat.usefulWidth;
    const utilH = selectedFormat.usefulHeight;

    const fitsNormal = wPieceWithMargin <= utilW && hPieceWithMargin <= utilH;
    const fitsRotated = hPieceWithMargin <= utilW && wPieceWithMargin <= utilH;

    return !fitsNormal && !fitsRotated;
  }, [activeTab, params.pieceWidth, params.pieceHeight, talonarioParams, selectedFormat, params.hasBleed]);

  return (
    <div className="w-full">
      {/* Subhead information bar with pricing scales */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 rounded-t-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-slate-700 flex items-center gap-2">
              <span className="bg-slate-100 text-slate-750 text-[9.5px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border border-slate-200">
                Carioprint
              </span>
              Estimación de Imprenta y Blocks
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Cálculo de mermas, optimización dinámica de montajes en pliegos y cotizaciones en formato cuarto de pliego (33x48 cm) y tamaño carta digital.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/80 px-3.5 py-1.5 rounded-lg text-xs select-none">
              <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-slate-500 font-semibold">Escala de Utilidad:</span>
              <span className="font-mono text-slate-750 font-bold">
                1-20u: <span className="text-indigo-650">100%</span> • 21-50u: <span className="text-indigo-650">70%</span> • 51u+: <span className="text-indigo-650">50%</span>
              </span>
            </div>
            
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg text-xs">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Tasa Cobro Bs:</span>
              <select
                value={rateType}
                onChange={(e) => setRateType(e.target.value as any)}
                className="bg-white border border-slate-200 text-slate-755 text-xs px-2 py-0.5 rounded outline-none cursor-pointer font-medium"
              >
                <option value="bcv">BCV (Bs. {(liveBcv || 36.5).toFixed(2)})</option>
                <option value="paralelo">Paralelo (Bs. {(liveParalelo || 42.0).toFixed(2)})</option>
                <option value="manual">Manual</option>
              </select>
              {rateType === 'manual' && (
                <input
                  type="number"
                  step="0.01"
                  placeholder="Bs/$"
                  value={customRate}
                  onChange={(e) => setCustomRate(e.target.value)}
                  className="w-16 px-1 py-0.5 border border-slate-250 rounded text-center font-mono text-xs outline-none bg-white font-bold"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* LEFT GROUP: PARAMETERS & MEASUREMENTS (COLSPANS: 6) */}
          <div className="lg:col-span-6 flex flex-col space-y-6">
            {/* Formulario de parámetros del pedido */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex-1 flex flex-col justify-between">
              <div className="mb-4 text-slate-800">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Sliders className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-extrabold text-slate-850 text-sm">Configurador de Presupuesto</h2>
                      <p className="text-[10px] text-slate-500 font-medium">Seleccione el modo de cálculo</p>
                    </div>
                  </div>
                </div>

                {/* Sub-mode navigation for General vs Talonarios */}
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/50 mb-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('standard')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold text-center transition-all cursor-pointer ${
                      activeTab === 'standard'
                        ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/10'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    🚀 General
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('talonarios')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      activeTab === 'talonarios'
                        ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/10'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>📙 Talonarios / Blocks</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4 flex-1 flex flex-col justify-between">

                {activeTab === 'standard' ? (
                  <>
                    {/* 1. Unidades del pedido */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 uppercase tracking-wider">
                          Cantidad de Unidades
                        </label>
                        <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 py-0.5 px-2.5 rounded-full border border-indigo-100/50">
                          Margin: {bestColumn ? Math.round(getUtilityPercentage(Math.ceil(params.units / (bestColumn.yield || 1))) * 100) : getUtilityPercentage(params.units) * 100}%
                        </span>
                      </div>
                      <div className="flex gap-4 items-center">
                        <input
                          type="range"
                          min="0"
                          max="5000"
                          value={params.units}
                          onChange={(e) => setParams(prev => ({ ...prev, units: Math.max(0, parseInt(e.target.value) || 0) }))}
                          className="flex-1 accent-indigo-650 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={params.units === 0 ? '' : params.units}
                          onChange={(e) => setParams(prev => ({ ...prev, units: Math.max(0, parseInt(e.target.value) || 0) }))}
                          className="w-20 px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm text-center font-bold font-mono bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                      </div>
                    </div>

                    {/* 2. Formato de Hoja Base */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">
                        Formato de Hoja de Impresión
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {formats.map((fmt) => {
                          const isSelected = params.sheetFormatId === fmt.id;
                          return (
                            <button
                              key={fmt.id}
                              type="button"
                              onClick={() => {
                                setParams(prev => ({ 
                                  ...prev, 
                                  sheetFormatId: fmt.id, 
                                  customDivisor: undefined 
                                }));
                              }}
                              className={`flex flex-col items-center justify-center p-3.5 rounded-lg text-center transition-all cursor-pointer ${
                                isSelected 
                                  ? 'border-2 border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm' 
                                  : 'border border-slate-200 hover:border-slate-300 bg-white text-slate-600'
                              }`}
                            >
                              <span className="font-bold text-xs">{fmt.name}</span>
                              <span className="text-[10px] opacity-80 mt-1 font-mono">
                                {fmt.width} x {fmt.height} cm
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. Dimensiones de la Pieza */}
                    <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between mb-3 border-b border-slate-200/60 pb-2">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-650"></span>
                          Tamaño de Pieza Final
                        </label>
                        {selectedFormat.blockedR1 ? (
                          <span className="text-[10px] text-indigo-700 font-extrabold bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded-md uppercase">
                            Corte Final Directo
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-semibold">
                            Medidas en Centímetros
                          </span>
                        )}
                      </div>
                      
                      {/* Inputs with Orientation Swap */}
                      <div className="flex items-center gap-4 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
                        <div className="flex-1 flex flex-col items-center">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 text-center">
                            Ancho (cm)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            placeholder="0"
                            value={params.pieceWidth === 0 ? '' : params.pieceWidth}
                            onChange={(e) => setParams(prev => ({ ...prev, pieceWidth: Math.max(0, parseFloat(e.target.value) || 0) }))}
                            className="w-full text-center font-extrabold font-mono px-3 py-2 bg-slate-50 border border-slate-250 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800"
                            disabled={selectedFormat.blockedR1}
                          />
                        </div>
                        
                        {!selectedFormat.blockedR1 && (
                          <div className="pt-5 shrink-0">
                            <button
                              type="button"
                              title="Intercambiar ancho y alto"
                              onClick={() => setParams(prev => ({ 
                                ...prev, 
                                pieceWidth: prev.pieceHeight, 
                                pieceHeight: prev.pieceWidth 
                              }))}
                              className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-indigo-650 rounded-xl border border-slate-250 transition-all cursor-pointer flex items-center justify-center hover:scale-105 active:scale-95 shadow-2xs"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                              </svg>
                            </button>
                          </div>
                        )}

                        <div className="flex-1 flex flex-col items-center">
                          <label className="text-[10px] font-bold text-slate-550 uppercase tracking-wider mb-1.5 text-center">
                            Alto (cm)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            placeholder="0"
                            value={params.pieceHeight === 0 ? '' : params.pieceHeight}
                            onChange={(e) => setParams(prev => ({ ...prev, pieceHeight: Math.max(0, parseFloat(e.target.value) || 0) }))}
                            className="w-full text-center font-extrabold font-mono px-3 py-2 bg-slate-50 border border-slate-250 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800"
                            disabled={selectedFormat.blockedR1}
                          />
                        </div>
                      </div>

                      {!selectedFormat.blockedR1 && (
                        <div className="mt-3 bg-indigo-50/30 p-2.5 rounded-lg border border-indigo-100/50">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                              ¿Tiene Margen de Sangrado de Refile?
                            </span>
                            <div className="flex gap-1.5 p-0.5 bg-white rounded-md border border-slate-200">
                              <button
                                type="button"
                                onClick={() => setParams(prev => ({ ...prev, hasBleed: true }))}
                                className={`py-1 px-3 rounded text-[10.5px] font-bold text-center transition-all cursor-pointer ${
                                  params.hasBleed !== false
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-850'
                                }`}
                              >
                                Sí (+0.5 cm)
                              </button>
                              <button
                                type="button"
                                onClick={() => setParams(prev => ({ ...prev, hasBleed: false }))}
                                className={`py-1 px-3 rounded text-[10.5px] font-bold text-center transition-all cursor-pointer ${
                                  params.hasBleed === false
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-850'
                                }`}
                              >
                                No (Al Ras)
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {!selectedFormat.blockedR1 ? (
                        <div className="mt-3 space-y-2">
                          {params.hasBleed !== false ? (
                            <p className="text-[10.5px] text-slate-500 leading-normal font-medium bg-white p-2.5 rounded-lg border border-slate-200">
                              📌 <strong>Cálculo de montaje real (Con Sangrado):</strong> Se toma pieza con sangrado de 0.5 cm. Medida de trabajo: <span className="font-mono font-bold text-indigo-650">{(params.pieceWidth + 0.5).toFixed(1)} x {(params.pieceHeight + 0.5).toFixed(1)} cm</span>.
                            </p>
                          ) : (
                            <p className="text-[10.5px] text-slate-500 leading-normal font-medium bg-white p-2.5 rounded-lg border border-slate-200">
                              📌 <strong>Cálculo de montaje real (Sin Sangrado):</strong> Al ras de la pieza. Medida de trabajo: <span className="font-mono font-bold text-indigo-600">{(params.pieceWidth).toFixed(1)} x {(params.pieceHeight).toFixed(1)} cm</span>.
                            </p>
                          )}
                          {isOutOfUsefulArea && (
                            <div className="bg-red-50 border border-red-150 text-red-700 text-[10.5px] p-2.5 rounded-lg flex items-start gap-1.5 animate-fadeIn">
                              <Info className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                              <span>
                                <strong>Excede dimensiones:</strong> La pieza {params.hasBleed !== false ? 'más el sangrado' : ''} excede el tamaño máximo útil imprimible del formato ({selectedFormat.usefulWidth} x {selectedFormat.usefulHeight} cm).
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[10.5px] text-slate-500 mt-2 bg-white/70 p-2.5 rounded-lg border border-slate-200 italic font-medium leading-normal">
                          💡 En el modo de corte final directo (ej. Carta Digital), la pieza se procesa directamente a tamaño completo de máquina. Se omite el sangrado y se procesa con rendimiento de una pieza por hoja.
                        </p>
                      )}
                    </div>

                    {/* 4. Sustrato y Selección de papel */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                          Papel / Sustrato Base
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAddPaper(!showAddPaper)}
                          className="text-xs text-indigo-655 hover:text-indigo-700 font-bold flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Sustrato a medida
                        </button>
                      </div>

                      {showAddPaper && (
                        <form onSubmit={handleAddPaper} className="bg-slate-50 w-full p-4 rounded-xl border border-slate-200 mb-3 space-y-3 animate-fadeIn">
                          <p className="text-[11px] font-bold text-slate-550 uppercase tracking-wide">Crear Sustrato de Papel</p>
                          <div>
                            <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Nombre comercial</label>
                            <input
                              type="text"
                              required
                              value={newPaperName}
                              onChange={(e) => setNewPaperName(e.target.value)}
                              placeholder="Ej: Bristol 150 Blanco"
                              className="w-full px-3 py-1.5 border border-slate-250 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Precio de Pliego Completo ($)</label>
                            <input
                              type="number"
                              step="0.001"
                              required
                              value={newPaperPrice}
                              onChange={(e) => setNewPaperPrice(parseFloat(e.target.value) || 0.1)}
                              className="w-full px-3 py-1.5 border border-slate-250 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                            />
                          </div>
                          <div className="flex justify-end gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setShowAddPaper(false)}
                              className="text-[10px] font-semibold text-slate-500 px-2 py-1 cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded cursor-pointer hover:bg-indigo-700"
                            >
                              Guardar Papel
                            </button>
                          </div>
                        </form>
                      )}

                      <select
                        value={params.paperTypeId}
                        onChange={(e) => setParams(prev => ({ ...prev, paperTypeId: e.target.value, customPaperPrice: undefined }))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800 font-medium cursor-pointer"
                      >
                        {papers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (${p.pricePerPliego.toFixed(3)} ppl)
                          </option>
                        ))}
                      </select>

                      {/* Manual multiplier override for paper cost per sheet */}
                      <div className="mt-3 grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
                        <div>
                          <label className="block text-[10px] text-slate-500 font-semibold mb-1">Precio Pliego Manual ($)</label>
                          <input
                            type="number"
                            step="0.001"
                            placeholder={selectedPaper.pricePerPliego.toString()}
                            value={params.customPaperPrice || ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setParams(prev => ({ ...prev, customPaperPrice: isNaN(val) ? undefined : val }));
                            }}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-mono focus:ring-1 focus:ring-indigo-500 outline-none text-slate-700 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 font-semibold mb-1">Divisor Manual (/x)</label>
                          <input
                            type="number"
                            step="1"
                            placeholder={selectedFormat.divisorPapel.toString()}
                            value={params.customDivisor || ''}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              setParams(prev => ({ ...prev, customDivisor: isNaN(val) ? undefined : val }));
                            }}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-mono focus:ring-1 focus:ring-indigo-500 outline-none text-slate-700 font-bold"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 5. Impresión / Caras */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">
                        Modo de Impresión / Caras
                      </label>
                      <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200/40">
                        <button
                          type="button"
                          onClick={() => setParams(prev => ({ ...prev, isDoubleSided: false }))}
                          className={`py-2 px-3 rounded-lg text-xs font-bold text-center transition-all cursor-pointer ${
                            !params.isDoubleSided 
                              ? 'bg-white text-slate-800 shadow-sm border border-slate-200/30' 
                              : 'text-slate-500 hover:text-slate-750'
                          }`}
                        >
                          Tiro (1 sola cara)
                        </button>
                        <button
                          type="button"
                          onClick={() => setParams(prev => ({ ...prev, isDoubleSided: true }))}
                          className={`py-2 px-3 rounded-lg text-xs font-bold text-center transition-all cursor-pointer ${
                            params.isDoubleSided 
                              ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/30' 
                              : 'text-slate-500 hover:text-slate-750'
                          }`}
                        >
                          Tiro y Retiro (2 caras)
                        </button>
                      </div>
                    </div>

                    {/* 6. Cobertura de Tinta */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">
                        Cobertura de Tinta (Tarifa Clic Tc)
                      </label>
                      <select
                        value={params.coverageId}
                        onChange={(e) => setParams(prev => ({ ...prev, coverageId: e.target.value as any }))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800 font-semibold cursor-pointer"
                      >
                        <option value="full-color">Full Color</option>
                        <option value="color-sencillo">Color Sencillo</option>
                        <option value="full-negro">Full Negro</option>
                        <option value="negro-sencillo">Negro Sencillo</option>
                      </select>
                      <p className="text-[10.5px] text-slate-500 mt-1.5 leading-normal">
                        La tarifa de Clic se ajusta según la cobertura: <span className="font-mono font-bold text-indigo-650">{selectedFormat.id === 'format-1-4-pliego' ? (params.coverageId === 'full-color' ? '$0.099' : params.coverageId === 'color-sencillo' ? '$0.074' : params.coverageId === 'full-negro' ? '$0.037' : '$0.009') : (params.coverageId === 'full-color' ? '$0.0495' : params.coverageId === 'color-sencillo' ? '$0.037' : params.coverageId === 'full-negro' ? '$0.0185' : '$0.0045')} c/u</span>.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    {/* TALONARIOS MODE FORM */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 uppercase tracking-wider">
                          Cantidad Solicitada (U_ped)
                        </label>
                        <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 py-0.5 px-2.5 rounded-full border border-indigo-100/50">
                          Utilidad: {talonarioParams.cantidadTalonarios <= 25 ? '100%' : talonarioParams.cantidadTalonarios <= 50 ? '70%' : '50%'}
                        </span>
                      </div>
                      <div className="flex gap-4 items-center">
                        <input
                          type="range"
                          min="0"
                          max="200"
                          value={talonarioParams.cantidadTalonarios}
                          onChange={(e) => setTalonarioParams(prev => ({ ...prev, cantidadTalonarios: Math.max(0, parseInt(e.target.value) || 0) }))}
                          className="flex-1 accent-indigo-600 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={talonarioParams.cantidadTalonarios === 0 ? '' : talonarioParams.cantidadTalonarios}
                          onChange={(e) => setTalonarioParams(prev => ({ ...prev, cantidadTalonarios: Math.max(0, parseInt(e.target.value) || 0) }))}
                          className="w-20 px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm text-center font-bold font-mono bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1 italic">
                        Escala volumétrica: 1-20 (100%), 21-50 (70%), 51+ (50%).
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                        Juegos / Blocks por Talonario (H_tal)
                      </label>
                      <div className="grid grid-cols-4 gap-2 mb-2">
                        {[25, 50, 100].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setTalonarioParams(prev => ({ ...prev, cantidadJuegos: num }))}
                            className={`py-1 rounded text-xs font-bold border transition-all cursor-pointer ${
                              talonarioParams.cantidadJuegos === num
                                ? 'bg-indigo-600 text-white border-indigo-650'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {num} juegos
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setTalonarioParams(prev => ({ ...prev, cantidadJuegos: 0 }))}
                          className={`py-1 rounded text-xs font-bold border transition-all cursor-pointer ${
                            talonarioParams.cantidadJuegos === 0 || ![25, 50, 100].includes(talonarioParams.cantidadJuegos)
                              ? 'bg-indigo-600 text-white border-indigo-650'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Manual / 0
                        </button>
                      </div>

                      <div className="flex gap-2 items-center">
                        <input
                          type="range"
                          min="0"
                          max="200"
                          value={talonarioParams.cantidadJuegos}
                          onChange={(e) => setTalonarioParams(prev => ({ ...prev, cantidadJuegos: Math.max(0, parseInt(e.target.value) || 0) }))}
                          className="flex-1 accent-indigo-600 h-1 bg-slate-100 rounded-lg cursor-pointer"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={talonarioParams.cantidadJuegos === 0 ? '' : talonarioParams.cantidadJuegos}
                          onChange={(e) => setTalonarioParams(prev => ({ ...prev, cantidadJuegos: Math.max(0, parseInt(e.target.value) || 0) }))}
                          className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-xs text-center font-bold font-mono bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* Estructura de Juego */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">
                        Estructura del Juego / Composición (C_juego)
                      </label>
                      <select
                        value={talonarioParams.configJuego}
                        onChange={(e) => {
                          const val = e.target.value;
                          let sheets = 1;
                          if (val === 'original-only') sheets = 1;
                          else if (val === 'original-1-copia') sheets = 2;
                          else if (val === 'original-2-copias') sheets = 3;
                          else if (val === 'original-3-copias') sheets = 4;
                          else sheets = talonarioParams.hojasPorJuego;

                          setTalonarioParams(prev => ({
                            ...prev,
                            configJuego: val as any,
                            hojasPorJuego: sheets
                          }));
                        }}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800 font-semibold cursor-pointer"
                      >
                        <option value="original-only">Original únicamente (1 copia física / juego)</option>
                        <option value="original-1-copia">Original + 1 Copia (Factor 2)</option>
                        <option value="original-2-copias">Original + 2 Copias (Factor 3)</option>
                        <option value="original-3-copias">Original + 3 Copias (Factor 4)</option>
                        <option value="custom">Estructura Personalizada de Partes</option>
                      </select>

                      {talonarioParams.configJuego === 'custom' && (
                        <div className="mt-2.5 p-3.5 bg-indigo-50/40 border border-indigo-100/50 rounded-xl space-y-1.5 animate-fadeIn">
                          <label className="block text-[10.5px] font-bold text-slate-600">Número de Hojas totales por juego:</label>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            value={talonarioParams.hojasPorJuego}
                            onChange={(e) => setTalonarioParams(prev => ({ ...prev, hojasPorJuego: Math.max(1, parseInt(e.target.value) || 1) }))}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-250 rounded-lg text-xs font-mono font-bold"
                          />
                        </div>
                      )}

                      <div className="mt-2 text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-100/40 p-2.5 rounded-lg flex items-center justify-between font-medium">
                        <span>Hojas totales por juego (C_juego):</span>
                        <span className="font-mono font-extrabold text-xs">{talonarioParams.hojasPorJuego} Hojas</span>
                      </div>
                    </div>

                    {/* Selector de Formato */}
                    <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200">
                      <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">
                        Formato de Corte de Talonario
                      </label>
                      <div className="grid grid-cols-2 gap-2 mb-3 text-slate-700">
                        {[
                          { id: 'carta', name: 'Carta', dim: '21.59 x 27.94 cm', r: 2 },
                          { id: 'media-carta', name: 'Media Carta', dim: '14.00 x 21.59 cm', r: 4 },
                          { id: 'un-cuarto-carta', name: '1/4 de Carta', dim: '10.80 x 14.00 cm', r: 8 },
                          { id: 'oficio', name: 'Oficio', dim: '22.00 x 32.00 cm', r: 1 },
                          { id: 'medio-oficio', name: 'Medio Oficio', dim: '16.00 x 22.00 cm', r: 2 },
                          { id: 'custom', name: 'A Medida Libre', dim: '-- x -- cm', r: 'Variable' },
                        ].map((sz) => {
                          const isSelected = talonarioParams.pieceSize === sz.id;
                          return (
                            <button
                              key={sz.id}
                              type="button"
                              onClick={() => {
                                let w = 14.00;
                                let h = 21.59;
                                if (sz.id === 'carta') { w = 21.59; h = 27.94; }
                                else if (sz.id === 'media-carta') { w = 14.00; h = 21.59; }
                                else if (sz.id === 'un-cuarto-carta') { w = 10.80; h = 14.00; }
                                else if (sz.id === 'oficio') { w = 22.00; h = 32.00; }
                                else if (sz.id === 'medio-oficio') { w = 16.00; h = 22.00; }
                                setTalonarioParams(prev => ({
                                  ...prev,
                                  pieceSize: sz.id as any,
                                  pieceWidth: w,
                                  pieceHeight: h
                                }));
                              }}
                              className={`flex flex-col items-center justify-center p-2 rounded-lg text-center transition-all cursor-pointer ${
                                isSelected
                                  ? 'border border-indigo-600 bg-indigo-50 text-indigo-700 font-bold shadow-2xs'
                                  : 'border border-slate-200 hover:border-slate-300 bg-white text-slate-600'
                              }`}
                            >
                              <span className="text-[11px] font-bold leading-tight">{sz.name}</span>
                              <span className="text-[9px] opacity-85 mt-0.5 font-mono select-none">{sz.dim}</span>
                              <span className="text-[9px] mt-1 text-slate-400 font-semibold select-none">R1/4 = {sz.r}</span>
                            </button>
                          );
                        })}
                      </div>

                      {talonarioParams.pieceSize === 'custom' && (
                        <div className="grid grid-cols-2 gap-3 bg-white p-3 rounded-lg border border-slate-200 animate-fadeIn">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 mb-1 text-center">ANCHO (CM)</label>
                            <input
                              type="number"
                              step="0.1"
                              value={talonarioParams.pieceWidth || ''}
                              onChange={(e) => setTalonarioParams(prev => ({ ...prev, pieceWidth: Math.max(0.1, parseFloat(e.target.value) || 0) }))}
                              className="w-full text-center font-bold px-2 py-1 bg-slate-50 border border-slate-250 rounded font-mono text-xs outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 mb-1 text-center">ALTO (CM)</label>
                            <input
                              type="number"
                              step="0.1"
                              value={talonarioParams.pieceHeight || ''}
                              onChange={(e) => setTalonarioParams(prev => ({ ...prev, pieceHeight: Math.max(0.1, parseFloat(e.target.value) || 0) }))}
                              className="w-full text-center font-bold px-2 py-1 bg-slate-50 border border-slate-250 rounded font-mono text-xs outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Papel */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                        Sustrato base de original
                      </label>
                      <select
                        value={talonarioParams.paperTypeId}
                        onChange={(e) => setTalonarioParams(prev => ({ ...prev, paperTypeId: e.target.value }))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800 font-bold cursor-pointer"
                      >
                        {papers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (${p.pricePerPliego.toFixed(3)} ppl)
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                        El precio proporcional se calcula como 1/4 del pliego matriz: <strong>${(selectedTalonarioPaper.pricePerPliego / 4).toFixed(3)} base</strong>. Mermas y diferencial fijadas al 32% (factor 1.32).
                      </p>
                    </div>

                    {/* Impresión Caras */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                        Impresión / Caras
                      </label>
                      <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-lg border border-slate-200/40">
                        <button
                          type="button"
                          onClick={() => setTalonarioParams(prev => ({ ...prev, factorCaras: 1 }))}
                          className={`py-1 px-3 rounded text-xs font-bold text-center transition-all cursor-pointer ${
                            talonarioParams.factorCaras === 1
                              ? 'bg-white text-slate-800 shadow-2xs border border-slate-200/10'
                              : 'text-slate-500 hover:text-slate-755'
                          }`}
                        >
                          Tiro (1 Cara)
                        </button>
                        <button
                          type="button"
                          onClick={() => setTalonarioParams(prev => ({ ...prev, factorCaras: 2 }))}
                          className={`py-1 px-3 rounded text-xs font-bold text-center transition-all cursor-pointer ${
                            talonarioParams.factorCaras === 2
                              ? 'bg-white text-indigo-700 shadow-2xs border border-slate-200/10'
                              : 'text-slate-500 hover:text-slate-755'
                          }`}
                        >
                          Tiro y Retiro (2 Caras)
                        </button>
                      </div>
                    </div>

                    {/* Cobertura */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                        Cobertura de Tinta (Tarifa Clic)
                      </label>
                      <select
                        value={talonarioParams.coverageId}
                        onChange={(e) => setTalonarioParams(prev => ({ ...prev, coverageId: e.target.value as any }))}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800 font-bold cursor-pointer"
                      >
                        <option value="full-color">Full Color</option>
                        <option value="color-sencillo">Color Sencillo</option>
                        <option value="full-negro">Full Negro</option>
                        <option value="negro-sencillo">Negro Sencillo</option>
                      </select>
                    </div>
                  </>
                )}

              </div>
            </div>
          </div>

          {/* RIGHT GROUP: RECONFIG PANEL & MAIN CALCULATION TABLE (COLSPANS: 6) */}
          <div className="lg:col-span-6 flex flex-col space-y-6">
            
            {/* System variables and metrics control panel */}
            <SystemSettingsPanel
              settings={settings}
              onChangeSettings={setSettings}
              onResetSettings={handleResetSettings}
            />

            {/* Core comparative output table */}
            {((activeTab === 'standard' && (params.units === 0 || params.pieceWidth === 0 || params.pieceHeight === 0)) ||
              (activeTab === 'talonarios' && (talonarioParams.cantidadTalonarios === 0 || talonarioParams.cantidadJuegos === 0))) ? (
              <div className="bg-slate-900 text-white rounded-2xl shadow-xl overflow-hidden border border-slate-800 p-8 text-center flex flex-col items-center justify-center min-h-[350px]">
                <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-full mb-4 border border-indigo-500/20">
                  <Printer className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-base font-bold text-slate-150">Esperando Parámetros de Impresión</h3>
                <p className="text-xs text-slate-400 mt-2 max-w-sm leading-relaxed mx-auto">
                  Por favor, ingrese la cantidad de unidades y las dimensiones de la pieza final en el panel izquierdo para generar un presupuesto dinámico de diseño optimizado.
                </p>
              </div>
            ) : isOutOfUsefulArea ? (
              <div className="bg-slate-900 text-white rounded-2xl shadow-xl overflow-hidden border border-slate-800 p-8 text-center flex flex-col items-center justify-center min-h-[350px]">
                <div className="p-4 bg-rose-500/10 text-rose-400 rounded-full mb-4 border border-rose-500/20 animate-bounce">
                  <Info className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-rose-400">Dimensiones fuera de área útil</h3>
                <p className="text-xs text-slate-400 mt-2 max-w-sm leading-relaxed mx-auto">
                  {activeTab === 'talonarios' ? (
                    <span>La pieza personalizada de block excede la zona útil de 1/4 de Pliego (32x47 cm) permitida físicamente.</span>
                  ) : (
                    <span>La pieza ingresada supera el área máxima útil establecida para el formato <span className="text-indigo-400 font-semibold">{selectedFormat.name}</span> ({selectedFormat.usefulWidth}x{selectedFormat.usefulHeight} cm).</span>
                  )}
                </p>
              </div>
            ) : (
              <QuoteTable
                estimation={estimationResult}
                selectedFormat={activeTab === 'talonarios' ? { id: 'format-1-4-pliego', name: '1/4 de Pliego', width: 33, height: 48, usefulWidth: 32, usefulHeight: 47, divisorPapel: 4, blockedR1: false } as any : selectedFormat}
                selectedPaper={activeTab === 'talonarios' ? selectedTalonarioPaper : selectedPaper}
                units={activeTab === 'talonarios' ? talonarioParams.cantidadTalonarios : params.units}
                exchangeRate={activeExchangeRate}
              />
            )}

            {/* Presets shortcut section (standard print mode only) */}
            {activeTab === 'standard' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Formatos de Pieza Frecuentes</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {PIECE_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setParams(prev => ({
                          ...prev,
                          pieceWidth: preset.width,
                          pieceHeight: preset.height
                        }));
                      }}
                      className="p-2.5 border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/20 text-center rounded-xl transition cursor-pointer select-none"
                    >
                      <p className="text-xs font-bold text-slate-700">{preset.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{preset.width}x{preset.height} cm</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
