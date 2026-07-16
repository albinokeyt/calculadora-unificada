import React, { useState } from 'react';
import { Settings, RefreshCw, AlertCircle, HelpCircle } from 'lucide-react';
import { SystemSettings } from '../types/digital';

interface SystemSettingsPanelProps {
  settings: SystemSettings;
  onChangeSettings: (settings: SystemSettings) => void;
  onResetSettings: () => void;
}

export default function SystemSettingsPanel({
  settings,
  onChangeSettings,
  onResetSettings
}: SystemSettingsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleUpdate = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    onChangeSettings({
      ...settings,
      [key]: value
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-150 shadow-xs p-6">
      <div 
        className="flex items-center justify-between cursor-pointer select-none"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">Ver Parámetros Fijos y Ajustes Mecánicos</h3>
            <p className="text-xs text-slate-500">Ajuste técnico, velocidad real (85 ppm), factor diferencial cambiario (1.32) y tarifas</p>
          </div>
        </div>
        <button 
          className="text-xs font-medium text-indigo-650 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
          onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        >
          {isOpen ? 'Ocultar Parámetros' : 'Ver Parámetros'}
        </button>
      </div>

      {isOpen && (
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Rate Variables */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tarifas Bases</h4>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Costo de Tiempo (Base Hora)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={settings.baseTimeRate}
                  onChange={(e) => handleUpdate('baseTimeRate', parseFloat(e.target.value) || 0)}
                  className="w-full text-center font-bold font-mono pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Costo Desgaste Base (Clic Móvil)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  step="0.001"
                  value={settings.baseMachineWear}
                  onChange={(e) => handleUpdate('baseMachineWear', parseFloat(e.target.value) || 0)}
                  className="w-full text-center font-bold font-mono pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Adjustment Constants */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Constantes de Ajuste</h4>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Diferencial Cambiario Obligatorio (+32%)</label>
              <input
                type="number"
                step="0.01"
                value={settings.exchangeDifferential}
                onChange={(e) => handleUpdate('exchangeDifferential', parseFloat(e.target.value) || 0)}
                className="w-full text-center font-bold font-mono px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Costo Pre-impresión Fijo (Orden)</label>
              <input
                type="number"
                step="0.001"
                value={settings.prePrintConstant}
                onChange={(e) => handleUpdate('prePrintConstant', parseFloat(e.target.value) || 0)}
                className="w-full text-center font-bold font-mono px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <span className="text-[10px] text-slate-400">Por defecto: 3.443 (Valor de set-up por producción)</span>
            </div>
          </div>

          {/* Technical Calculations Toggle */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Algoritmo de Tiempo de Impresión</h4>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1">
                Método de Cálculo
                <span className="group relative text-slate-400 cursor-pointer">
                  <HelpCircle className="w-3 h-3" />
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] rounded p-2 w-48 hidden group-hover:block z-10">
                    Cambia entre usar el factor directo de formato o la velocidad de paso física (85 ppm).
                  </span>
                </span>
              </label>
              <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  className={`text-xs font-medium py-1.5 px-2 rounded-md transition-colors cursor-pointer ${!settings.useSpeedFormulaForTime ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  onClick={() => handleUpdate('useSpeedFormulaForTime', false)}
                >
                  Factor Fijo
                </button>
                <button
                  type="button"
                  className={`text-xs font-medium py-1.5 px-2 rounded-md transition-colors cursor-pointer ${settings.useSpeedFormulaForTime ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  onClick={() => handleUpdate('useSpeedFormulaForTime', true)}
                >
                  Velocidad (85 ppm)
                </button>
              </div>
            </div>

            {settings.useSpeedFormulaForTime && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Velocidad Carta Mecánica (ppm)</label>
                <input
                  type="number"
                  value={settings.speedPpmLetter}
                  onChange={(e) => handleUpdate('speedPpmLetter', parseInt(e.target.value) || 0)}
                  className="w-full text-center font-bold font-mono px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onResetSettings}
                className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Restablecer Valores Originales
              </button>
            </div>
          </div>
          
          <div className="col-span-full bg-slate-50 text-slate-605 text-[11px] p-3 rounded-xl border border-dashed border-slate-200/80 flex gap-2">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              Toda modificación de estos parámetros altera automáticamente el cálculo dinámico de la cotización abajo expuesta. El <strong>Factor Cambiario (1.32)</strong> añade el 32% obligatorio especificado en el manual de rentabilidad sobre el sustrato, el desgaste de máquina y la utilidad.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
