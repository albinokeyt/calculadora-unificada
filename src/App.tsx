import React, { useState, useEffect } from 'react';
import { Printer, Calculator, ChevronRight, LayoutGrid, Layers, FileText, ArrowLeft, Layers2, TrendingUp, RefreshCw } from 'lucide-react';
import DigitalCalculator from './components/DigitalCalculator';
import VinilCalculator from './components/VinilCalculator';
import OffsetCalculator from './components/OffsetCalculator';

export default function App() {
  const [currentApp, setCurrentApp] = useState<'menu' | 'digital' | 'vinil' | 'offset'>('menu');
  const [rates, setRates] = useState<{ bcv: number; paralelo: number; loading: boolean }>({
    bcv: 36.5,
    paralelo: 42.0,
    loading: true
  });

  const fetchRates = () => {
    setRates(prev => ({ ...prev, loading: true }));
    fetch('https://ve.dolarapi.com/v1/dolar')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const bcvVal = data.find((r: any) => r.slug === 'bcv')?.valor || 36.5;
          const paraleloVal = data.find((r: any) => r.slug === 'enparalelovzla' || r.slug === 'paralelo')?.valor || 42.0;
          setRates({ bcv: bcvVal, paralelo: paraleloVal, loading: false });
        } else {
          setRates(prev => ({ ...prev, loading: false }));
        }
      })
      .catch(err => {
        console.error("Error cargando tasas cambiarias:", err);
        setRates(prev => ({ ...prev, loading: false }));
      });
  };

  useEffect(() => {
    fetchRates();
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* GLOBAL HEADER BAR */}
      <header className="no-print bg-slate-950 border-b border-slate-800 px-6 py-4 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {currentApp !== 'menu' && (
              <button
                type="button"
                onClick={() => setCurrentApp('menu')}
                className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-800 transition cursor-pointer flex items-center justify-center shadow-sm"
                title="Volver al menú principal"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 bg-indigo-650 rounded-xl flex items-center justify-center font-bold text-white shadow-lg border border-indigo-500/20">
                <Layers2 className="h-5 w-5 text-indigo-100" />
              </div>
              <div>
                <h1 className="text-base font-extrabold tracking-tight text-white flex items-center gap-2 font-display">
                  CARIOPRINT <span className="text-slate-500 font-semibold text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 uppercase tracking-widest">Portal Único</span>
                </h1>
                <p className="text-[10px] text-slate-400 leading-none mt-1 font-medium uppercase tracking-wider">Sistema de Costos y Cotizaciones</p>
              </div>
            </div>
          </div>

          {/* DYNAMIC EXCHANGE RATES WIDGET */}
          <div className="flex items-center gap-3 bg-slate-900/60 border border-slate-800/80 rounded-xl px-3 py-1.5 text-xs w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2 font-mono">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
              <span className="text-slate-400 font-semibold text-[10px] uppercase">Tasas del Día:</span>
              <span className="text-slate-200">BCV: <strong className="text-white font-extrabold font-mono">Bs. {rates.bcv.toFixed(2)}</strong></span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-200">Paralelo: <strong className="text-white font-extrabold font-mono">Bs. {rates.paralelo.toFixed(2)}</strong></span>
            </div>
            <button
              onClick={fetchRates}
              className={`p-1 hover:bg-slate-800 rounded transition cursor-pointer text-slate-400 hover:text-white ${rates.loading ? 'animate-spin' : ''}`}
              title="Actualizar tasas"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </header>

      {/* CORE DISPLAY ROUTER */}
      <div className="flex-grow flex flex-col justify-start relative">
        
        {currentApp === 'menu' ? (
          /* MAIN WELCOME SCREEN MENU */
          <div className="max-w-4xl w-full mx-auto px-6 py-12 md:py-20 flex-grow flex flex-col justify-center items-center gap-8 md:gap-12 animate-fadeIn">
            
            <div className="text-center space-y-3 max-w-xl">
              <h2 className="text-3xl md:text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-indigo-200 font-display">
                ¿Qué deseas cotizar hoy?
              </h2>
              <p className="text-sm text-slate-450 leading-relaxed">
                Selecciona la herramienta especializada para calcular mermas y obtener precios finales según el tipo de sustrato y el formato de ploteo.
              </p>
            </div>

            {/* Selector Cards Container */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
              
              {/* CARD A: DIGITAL & TALONARIOS */}
              <button
                type="button"
                onClick={() => setCurrentApp('digital')}
                className="group text-left bg-gradient-to-b from-slate-950/60 to-slate-950/20 border border-slate-800/80 hover:border-indigo-500/50 rounded-3xl p-6 shadow-md hover:shadow-indigo-500/5 transition-all duration-300 transform hover:-translate-y-1 flex flex-col justify-between h-72 cursor-pointer relative overflow-hidden"
              >
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors"></div>
                
                <div className="p-4 bg-indigo-950/50 text-indigo-400 rounded-2xl border border-indigo-500/20 w-fit group-hover:scale-110 transition-transform duration-300">
                  <Printer className="h-6 w-6" />
                </div>

                <div className="space-y-2 mt-4 relative z-10">
                  <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest font-mono">Imprenta Tradicional</span>
                  <h3 className="text-lg font-bold text-white font-display flex items-center gap-2 group-hover:text-indigo-300 transition">
                    Carioprint Digital
                    <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-indigo-400 transition transform group-hover:translate-x-1" />
                  </h3>
                  <p className="text-xs text-slate-400 leading-normal font-medium">
                    Diseñado para tarjetas, volantes estándar, dípticos y Blocks/Talonarios autocopiantes. Optimización geométrica basada en formato 1/4 pliego.
                  </p>
                </div>
              </button>

              {/* CARD B: VINIL & PLOTEO */}
              <button
                type="button"
                onClick={() => setCurrentApp('vinil')}
                className="group text-left bg-gradient-to-b from-slate-950/60 to-slate-950/20 border border-slate-800/80 hover:border-blue-500/50 rounded-3xl p-6 shadow-md hover:shadow-blue-500/5 transition-all duration-300 transform hover:-translate-y-1 flex flex-col justify-between h-72 cursor-pointer relative overflow-hidden"
              >
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors"></div>
                
                <div className="p-4 bg-blue-950/50 text-blue-400 rounded-2xl border border-blue-500/20 w-fit group-hover:scale-110 transition-transform duration-300">
                  <Calculator className="h-6 w-6" />
                </div>

                <div className="space-y-2 mt-4 relative z-10">
                  <span className="text-[9px] font-bold text-blue-400 uppercase tracking-widest font-mono">Bobinas y Gran Formato</span>
                  <h3 className="text-lg font-bold text-white font-display flex items-center gap-2 group-hover:text-blue-300 transition">
                    Ploteo de Viniles
                    <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-blue-400 transition transform group-hover:translate-x-1" />
                  </h3>
                  <p className="text-xs text-slate-400 leading-normal font-medium">
                    Calculadora por metro lineal o m². Incluye laminado protector, corte de contorno, simulador gráfico de bobina SVG e historial de cotizaciones.
                  </p>
                </div>
              </button>

              {/* CARD C: OFFSET IMPRENTA */}
              <button
                type="button"
                onClick={() => setCurrentApp('offset')}
                className="group text-left bg-gradient-to-b from-slate-950/60 to-slate-950/20 border border-slate-800/80 hover:border-emerald-500/50 rounded-3xl p-6 shadow-md hover:shadow-emerald-500/5 transition-all duration-300 transform hover:-translate-y-1 flex flex-col justify-between h-72 cursor-pointer relative overflow-hidden"
              >
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors"></div>
                
                <div className="p-4 bg-emerald-950/50 text-emerald-450 rounded-2xl border border-emerald-500/20 w-fit group-hover:scale-110 transition-transform duration-300">
                  <Layers className="h-6 w-6" />
                </div>

                <div className="space-y-2 mt-4 relative z-10">
                  <span className="text-[9px] font-bold text-emerald-450 uppercase tracking-widest font-mono">Tirajes Voluminosos</span>
                  <h3 className="text-lg font-bold text-white font-display flex items-center gap-2 group-hover:text-emerald-300 transition">
                    Imprenta Offset
                    <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-450 transition transform group-hover:translate-x-1" />
                  </h3>
                  <p className="text-xs text-slate-400 leading-normal font-medium">
                    Diseñado para KORD 64 y GTO 52/46. Costo real de producción + 30%, planchas CTP variables, montaje y mermas técnicas de puesta a punto.
                  </p>
                </div>
              </button>

            </div>

            {/* Micro Info bar */}
            <div className="text-[10px] text-slate-550 flex items-center gap-4 border-t border-slate-800/60 pt-6 w-full max-w-xl justify-center select-none font-medium">
              <span className="flex items-center gap-1"><LayoutGrid className="w-3.5 h-3.5" /> 3 Módulos Integrados</span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Fórmulas Sin Sesgo de IA</span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Exportación a Impresión PDF</span>
            </div>

          </div>
        ) : (
          /* WORKSPACE VIEW: LOAD SPECIFIC CALCULATOR */
          <div className="max-w-7xl w-full mx-auto p-4 md:p-6 animate-fadeIn">
            
            {/* Nav Back Header inside Workspace */}
            <div className="no-print mb-4 flex justify-between items-center select-none">
              <button
                type="button"
                onClick={() => setCurrentApp('menu')}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl shadow-xs transition hover:bg-slate-850"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver al Menú Principal
              </button>
              
              <span className="text-xs font-mono font-bold text-slate-500">
                Módulo: {currentApp === 'digital' ? 'Imprenta Carioprint' : currentApp === 'vinil' ? 'Ploteo de Viniles' : 'Imprenta Offset'}
              </span>
            </div>

            {/* Render app component */}
            <div className="bg-slate-50 text-slate-800 rounded-3xl overflow-hidden shadow-2xl border border-slate-200/50">
              {currentApp === 'digital' ? (
                <DigitalCalculator liveBcv={rates.bcv} liveParalelo={rates.paralelo} />
              ) : currentApp === 'vinil' ? (
                <VinilCalculator liveBcv={rates.bcv} liveParalelo={rates.paralelo} />
              ) : (
                <OffsetCalculator liveBcv={rates.bcv} liveParalelo={rates.paralelo} />
              )}
            </div>
            
          </div>
        )}

      </div>
    </div>
  );
}
