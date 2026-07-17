import React from 'react';
import { Sparkles, Printer, FileSpreadsheet, Scale, Layers, Coins } from 'lucide-react';
import { QuoteEstimation, SheetFormat, PaperType } from '../types/digital';

interface QuoteTableProps {
  estimation: QuoteEstimation;
  selectedFormat: SheetFormat;
  selectedPaper: PaperType;
  units: number;
  exchangeRate: number;
}

export default function QuoteTable({
  estimation,
  selectedFormat,
  selectedPaper,
  units,
  exchangeRate
}: QuoteTableProps) {
  const { isCorteFinal, columns } = estimation;

  // Format currency helper to match financial reports style
  const formatCurrency = (val: number) => {
    return val.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Determine the best (most cost-effective) column
  const bestColIndex = React.useMemo(() => {
    if (columns.length <= 1) return 0;
    const col0Valid = columns[0].rows.precioTotal > 0;
    const col1Valid = columns[1].rows.precioTotal > 0;
    
    if (col0Valid && col1Valid) {
      return columns[0].rows.precioTotal <= columns[1].rows.precioTotal ? 0 : 1;
    } else if (col0Valid) {
      return 0;
    } else if (col1Valid) {
      return 1;
    }
    return 0;
  }, [columns]);

  // Helper to convert sheet format counts to standard 1/4 pliego equivalents
  const getDivisorAndCuartos = React.useCallback((col: any) => {
    let div = selectedFormat.divisorPapel;
    if (col.title.includes('Talonarios') || col.title.includes('Talonario')) {
      div = selectedFormat.id === 'format-1-4-pliego' || selectedFormat.name.includes('1/4') ? 4 : 8;
    }
    const ratio = div / 4;
    const cuartos = Math.ceil(col.hojasFisicas / ratio);
    return { divisor: div, cuartos };
  }, [selectedFormat]);

  return (
    <div className="bg-slate-900 text-white rounded-2xl shadow-xl overflow-hidden border border-slate-800">
      {/* Elegantly styled header mirroring the PrintLogic Pro dark card style */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 px-6 py-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1 rounded-full">
            {isCorteFinal ? 'Modo: Corte Final Estricto' : 'Modo: Optimización de Montaje'}
          </span>
          <h3 className="text-base font-bold text-slate-100 mt-2 flex items-center gap-2">
            <Coins className="w-5 h-5 text-indigo-400 shrink-0" />
            Presupuesto Neto de Fabricación
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Volumen: <span className="text-slate-200 font-semibold">{units}</span> unidades • Sustrato: <span className="text-slate-200 font-semibold">{selectedPaper.name}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Papel Base útil</p>
          <span className="text-xs font-mono font-bold bg-slate-800/80 px-2.5 py-1 rounded border border-slate-700 mt-1 inline-block">
            {selectedFormat.name} ({selectedFormat.width}x{selectedFormat.height} cm)
          </span>
        </div>
      </div>

      {/* Grid containing comparison rows */}
      <div className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="text-left pb-4 font-semibold text-xs uppercase tracking-wider">Ítem de Costo</th>
                {columns.map((col, index) => {
                  const isBest = !isCorteFinal && index === bestColIndex;
                  return (
                    <th 
                      key={col.title} 
                      className={`text-right pb-4 px-4 font-semibold text-xs tracking-wider uppercase transition-colors duration-200 ${
                        isBest ? 'text-emerald-400 font-bold' : 'text-slate-300'
                      }`}
                    >
                      <div className="flex flex-col items-end">
                        <span className="block">{col.title}</span>
                        {isBest && (
                          <span className="inline-flex items-center gap-1 text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-2.5 py-0.5 rounded-full mt-1.5 border border-emerald-500/20">
                            <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                            Más Óptimo
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {/* Row 1: Costo por tiempo de impresión */}
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3.5 pr-4 text-slate-300 text-xs">Costo por tiempo de impresión</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${idx === bestColIndex && !isCorteFinal ? 'bg-emerald-950/10 text-emerald-300' : 'text-slate-200'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.tiempo)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.tiempo * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 2: Costo de impresión (Clic) */}
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3.5 pr-4 text-slate-300 text-xs">Costo de impresión (Clic)</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${idx === bestColIndex && !isCorteFinal ? 'bg-emerald-950/10 text-emerald-300' : 'text-slate-200'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.clic)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.clic * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 3: Costo de la máquina */}
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3.5 pr-4 text-slate-300 text-xs">Costo de la máquina</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${idx === bestColIndex && !isCorteFinal ? 'bg-emerald-950/10 text-emerald-300' : 'text-slate-200'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.tarjetaMaquina)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.tarjetaMaquina * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 4: Costo de Papel */}
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3.5 pr-4 text-slate-300 text-xs">Costo de Papel</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${idx === bestColIndex && !isCorteFinal ? 'bg-emerald-950/10 text-emerald-300' : 'text-slate-200'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.papel)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.papel * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 5: Pre-impresión */}
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3.5 pr-4 text-slate-300 text-xs">Pre-impresión</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${idx === bestColIndex && !isCorteFinal ? 'bg-emerald-950/10 text-emerald-300' : 'text-slate-200'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.preImpresion)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.preImpresion * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 6: Totales (Costo Producción) */}
              <tr className="bg-slate-850/50 text-slate-100 font-bold">
                <td className="py-4 pr-4 text-xs tracking-wide">Totales (Costo Producción)</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-4 px-4 text-right font-mono text-sm ${idx === bestColIndex && !isCorteFinal ? 'text-emerald-400 bg-emerald-950/20' : 'text-white'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.totals)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.totals * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 7: Utilidad Comercial */}
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3.5 pr-4 text-slate-300 text-xs">Utilidad Comercial</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${idx === bestColIndex && !isCorteFinal ? 'bg-emerald-950/10 text-emerald-300' : 'text-slate-200'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.utilidad)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.utilidad * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 8: IVA (16%) */}
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3.5 pr-4 text-slate-300 text-xs">IVA (16%)</td>
                {columns.map((col, idx) => (
                  <td key={col.title} className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${idx === bestColIndex && !isCorteFinal ? 'bg-emerald-950/10 text-emerald-300' : 'text-slate-200'}`}>
                    <div className="flex flex-col items-end">
                      <span>$ {formatCurrency(col.rows.iva)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">Bs. {formatCurrency(col.rows.iva * exchangeRate)}</span>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 9: PRECIO TOTAL + IVA */}
              <tr className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/25 border-t-2 border-slate-700">
                <td className="py-5 pr-4 font-extrabold text-[12.5px] uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                  PRECIO TOTAL + IVA
                </td>
                {columns.map((col, idx) => {
                  const isBest = idx === bestColIndex && !isCorteFinal;
                  return (
                    <td 
                      key={col.title} 
                      className={`py-5 px-4 text-right font-mono text-xl font-extrabold transition-all duration-300 ${
                        isBest ? 'text-emerald-400 bg-emerald-500/10 font-black' : 'text-white'
                      }`}
                    >
                      <div className="flex flex-col items-end justify-center">
                        <span>${formatCurrency(col.rows.precioTotal)}</span>
                        <span className="text-xs text-slate-400 font-bold mt-1">Bs. {formatCurrency(col.rows.precioTotal * exchangeRate)}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Technical context block */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5 p-3 bg-slate-950/40 rounded-xl border border-slate-800/60 shadow-inner">
            <Printer className="w-4 h-4 text-indigo-400 shrink-0" />
            <div>
              <p className="font-semibold text-slate-300">Sustrato Físico</p>
              <p className="font-mono mt-0.5 text-slate-400 leading-none">
                {columns[bestColIndex].hojasFisicas} hojas ({selectedFormat.name})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-3 bg-indigo-950/30 rounded-xl border border-indigo-500/10 shadow-inner">
            <Layers className="w-4 h-4 text-indigo-400 shrink-0" />
            <div>
              <p className="font-semibold text-indigo-300">Hojas 1/4 de Pliego</p>
              <p className="font-mono mt-0.5 text-indigo-200 leading-none font-bold">
                {getDivisorAndCuartos(columns[bestColIndex]).cuartos} unids (33x48 cm)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-3 bg-slate-950/40 rounded-xl border border-slate-800/60 shadow-inner">
            <Scale className="w-4 h-4 text-indigo-400 shrink-0" />
            <div>
              <p className="font-semibold text-slate-300">Formato Entrada</p>
              <p className="font-mono mt-0.5 text-slate-400 leading-none">
                {selectedFormat.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-3 bg-slate-950/40 rounded-xl border border-slate-800/60 shadow-inner">
            <FileSpreadsheet className="w-4 h-4 text-indigo-400 shrink-0" />
            <div>
              <p className="font-semibold text-slate-300">Costo Papel Base</p>
              <p className="font-mono mt-0.5 text-emerald-400 leading-none font-bold">
                ${(selectedPaper.pricePerPliego / selectedFormat.divisorPapel).toFixed(4)} c/u
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
