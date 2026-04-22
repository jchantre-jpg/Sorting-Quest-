import { useState } from 'react';
import { motion } from 'framer-motion';
import { readCSVFile, saveImportedData, getImportedData, clearImportedData } from '../../utils/importData';

interface ImportDataScreenProps {
  onBack: () => void;
}

export default function ImportDataScreen({ onBack }: ImportDataScreenProps) {
  const [importedData, setImportedData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      await readCSVFile(file);
      const data = getImportedData();
      setImportedData(data);
    } catch (error) {
      console.error('Error reading file:', error);
      alert('Error al leer el archivo. Intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (importedData.length === 0) {
      alert('No hay datos para guardar');
      return;
    }

    setIsLoading(true);
    try {
      await saveImportedData();
      alert(`✅ ${importedData.length} estudiantes guardados correctamente`);
      setImportedData([]);
      clearImportedData();
    } catch (error) {
      console.error('Error saving data:', error);
      alert(`Error al guardar los datos: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setImportedData([]);
    clearImportedData();
  };

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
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
          Importar Datos de Evaluaciones en Papel
        </h2>

        <div className="bg-black/20 rounded-lg p-6 mb-6">
          <h3 className="text-xl font-bold text-white mb-4">Formato del archivo CSV:</h3>
          <p className="text-white/80 mb-2">El archivo debe tener las siguientes columnas:</p>
          <ul className="list-disc list-inside text-white/70 space-y-1 text-sm">
            <li><strong>ID:</strong> Identificador del estudiante</li>
            <li><strong>Nombre:</strong> Nombre completo</li>
            <li><strong>Edad:</strong> Edad en años</li>
            <li><strong>Tiempo Estudio (1-5):</strong> Escala de tiempo de estudio</li>
            <li><strong>Método (1-7):</strong> Método de estudio utilizado</li>
            <li><strong>P1-P30:</strong> Respuestas a las 30 preguntas (formato: "1a", "2b", etc.)</li>
            <li><strong>IMI1_Interés/Disfrute, IMI1_Esfuerzo/Importancia, IMI1_Presión/Tensión:</strong> Escalas IMI (1-5)</li>
            <li><strong>Total Correctas:</strong> Número de respuestas correctas</li>
            <li><strong>IMI Académico (%):</strong> Porcentaje académico IMI</li>
            <li><strong>Promedio IMI Global:</strong> Promedio general de IMI</li>
          </ul>
        </div>

        <div className="mb-6">
          <input
            type="file"
            id="csv-file-input"
            accept=".csv,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />
          <motion.label
            htmlFor="csv-file-input"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="block w-full px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold text-center cursor-pointer transition-colors"
          >
            📁 Seleccionar archivo CSV
          </motion.label>
        </div>

        {isLoading && (
          <div className="text-center text-white/70 mb-4">Procesando archivo...</div>
        )}

        {importedData.length > 0 && (
          <div className="bg-black/20 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-bold text-white mb-4">📊 Datos Importados</h3>
            <p className="text-white/80 mb-4">
              <strong>{importedData.length}</strong> estudiantes encontrados
            </p>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {importedData.map((student, idx) => (
                <div key={idx} className="bg-white/10 rounded p-2 text-sm text-white/70">
                  <span>{idx + 1}. {student.nombre || 'Sin nombre'}</span>
                  <span className="ml-4">
                    Edad: {student.edad || 'N/A'} | Correctas: {student.totalCorrectas || 0} | IMI: {student.promedioIMI?.toFixed(2) || 'N/A'}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSave}
                className="flex-1 px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold"
              >
                Guardar Datos
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleCancel}
                className="flex-1 px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold"
              >
                Cancelar
              </motion.button>
            </div>
          </div>
        )}

        <div className="text-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold transition-colors"
          >
            Volver al Panel
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

