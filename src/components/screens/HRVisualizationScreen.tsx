import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { analyzeHRVFromStorage } from '../../utils/hrvAnalysis';
import type { HRVMetrics, HRVInterpretation } from '../../utils/hrvAnalysis';

interface HRVisualizationScreenProps {
  onBack: () => void;
}

export default function HRVisualizationScreen({ onBack }: HRVisualizationScreenProps) {
  const [hrvAnalysis, setHrvAnalysis] = useState<{
    metrics: HRVMetrics;
    interpretation: HRVInterpretation;
    rawData: any[];
    rrIntervals: number[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const analysis = await analyzeHRVFromStorage();
      if (analysis) {
        setHrvAnalysis(analysis);
      }
    } catch (error) {
      console.error('Error loading HRV data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="app-screen-bg flex items-center justify-center">
        <div className="text-white text-xl">Cargando datos...</div>
      </div>
    );
  }

  if (!hrvAnalysis) {
    return (
      <div className="app-screen-bg flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="app-panel rounded-2xl p-8 max-w-2xl w-full text-center"
        >
          <h2 className="text-3xl font-bold text-white mb-4">⚠️ Datos Insuficientes</h2>
          <p className="text-white/80 mb-6">
            No hay suficientes datos fisiológicos para realizar el análisis HRV. Se requieren al menos 10 muestras válidas.
          </p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold"
          >
            Volver a Resultados
          </motion.button>
        </motion.div>
      </div>
    );
  }

  const { metrics, interpretation } = hrvAnalysis;

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-6xl w-full max-h-[90vh] overflow-y-auto"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        <style>{`
          .glass::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        
        <h2 className="text-3xl font-bold text-white mb-6 text-center">
          Análisis de Datos Fisiológicos
        </h2>

        <div className="mb-6">
          <h3 className="text-2xl font-bold text-blue-400 mb-4">📊 Métricas HRV Calculadas</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">MeanRR</h4>
              <p className="text-2xl font-bold text-blue-400">{metrics.meanRR} ms</p>
              <p className="text-white/60 text-sm">Promedio de intervalos RR</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">MeanHR</h4>
              <p className="text-2xl font-bold text-green-400">{metrics.meanHR} bpm</p>
              <p className="text-white/60 text-sm">Frecuencia cardíaca media</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">SDNN</h4>
              <p className="text-2xl font-bold text-purple-400">{metrics.sdnn} ms</p>
              <p className="text-white/60 text-sm">Variabilidad global</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">RMSSD</h4>
              <p className="text-2xl font-bold text-yellow-400">{metrics.rmssd} ms</p>
              <p className="text-white/60 text-sm">Variabilidad a corto plazo</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">pNN50</h4>
              <p className="text-2xl font-bold text-pink-400">{metrics.pnn50}%</p>
              <p className="text-white/60 text-sm">Porcentaje de diferencias &gt; 50ms</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">LF/HF Ratio</h4>
              <p className="text-2xl font-bold text-cyan-400">{metrics.lfHfRatio}</p>
              <p className="text-white/60 text-sm">Balance autonómico</p>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-2xl font-bold text-blue-400 mb-4">🧠 Interpretación de Resultados</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">Estado General</h4>
              <p className="text-white/80">{interpretation.overall}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">Variabilidad (SDNN)</h4>
              <p className="text-white/80">{interpretation.sdnn}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">Relajación (RMSSD)</h4>
              <p className="text-white/80">{interpretation.rmssd}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">Balance Autonómico (LF/HF)</h4>
              <p className="text-white/80">{interpretation.lfHfRatio}</p>
            </div>
          </div>
        </div>

        <div className="text-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold transition-colors"
          >
            Volver a Resultados
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

