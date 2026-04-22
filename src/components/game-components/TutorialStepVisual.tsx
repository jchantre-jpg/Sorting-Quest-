import { motion } from 'framer-motion';

interface TutorialStepVisualProps {
  levelId: number;
  stepIndex: number;
}

export default function TutorialStepVisual({ levelId, stepIndex }: TutorialStepVisualProps) {
  // Bubble Sort visuals
  if (levelId === 1) {
    switch (stepIndex) {
      case 0: // Compara elementos adyacentes
        return (
          <div className="ml-12 mt-3 flex justify-center gap-3 p-4 rounded-xl w-full overflow-x-hidden bg-slate-800/40">
            {[16, 26, 31, 42, 30, 26, 24, 9].map((val, i) => {
              const isHighlighted = i === 3 || i === 4;
              return (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className={`w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                    isHighlighted
                      ? 'bg-gradient-to-br from-cyan-300 to-cyan-600 ring-2 ring-cyan-400'
                      : 'bg-gradient-to-br from-cyan-400 to-blue-600 opacity-60'
                  }`}
                >
                  {val}
                </motion.div>
              );
            })}
          </div>
        );
      case 1: // Intercambio
        return (
          <div className="ml-12 mt-3 flex justify-center gap-3 p-4 rounded-xl w-full overflow-x-hidden bg-slate-800/40">
            {[16, 26, 31, 30, 42, 26, 24, 9].map((val, i) => {
              const isSelected = i === 3 || i === 4;
              return (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: isSelected ? [1, 1.2, 1] : 1 }}
                  transition={{ delay: i * 0.1 }}
                  className={`w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                    isSelected
                      ? 'bg-gradient-to-br from-blue-400 to-blue-600 ring-4 ring-blue-300'
                      : 'bg-gradient-to-br from-blue-400 to-blue-600 opacity-50'
                  }`}
                >
                  {val}
                </motion.div>
              );
            })}
          </div>
        );
      case 2: // Pregunta al final de pasada
        return (
          <div className="ml-12 mt-3 p-4 bg-cyan-500/20 border-2 border-cyan-400/60 rounded-xl">
            <p className="text-white text-center font-semibold mb-2">
              ¿Necesitamos otra pasada para ordenar completamente la lista?
            </p>
            <div className="flex justify-center gap-4">
              <button className="px-6 py-2 bg-green-500 text-white rounded-lg font-bold">✔ Sí</button>
              <button className="px-6 py-2 bg-red-500 text-white rounded-lg font-bold">✖ No</button>
            </div>
          </div>
        );
      case 3: // Resultado final
        return (
          <div className="ml-12 mt-3 flex justify-center gap-3 p-4 rounded-xl w-full overflow-x-hidden bg-slate-800/40">
            {[9, 16, 24, 26, 26, 30, 31, 42].map((val, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.1 }}
                className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg bg-gradient-to-br from-cyan-300 to-cyan-600 ring-2 ring-cyan-400"
              >
                {val}
              </motion.div>
            ))}
          </div>
        );
    }
  }

  // Insertion Sort visuals
  if (levelId === 2) {
    switch (stepIndex) {
      case 0: // Toma carta verde
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full cards-level-table">
            <p className="text-purple-200 text-sm mb-2 text-center">Mano Desordenada</p>
            <div className="flex justify-center gap-3">
              {[5, 2, 4, 6, 1, 3].map((val, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: i === 0 ? 1.1 : 1, rotate: 0 }}
                  className={`w-20 h-28 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg card-level2 ${
                    i === 0 ? 'card-level2-current ring-4 ring-yellow-400' : 'opacity-60'
                  }`}
                >
                  {val}
                </motion.div>
              ))}
            </div>
          </div>
        );
      case 1: // Arrastrar a zona ordenada
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl cards-level-table">
            <div className="flex justify-between items-center gap-4">
              <div>
                <p className="text-purple-200 text-sm mb-2">Mano Desordenada</p>
                <div className="flex gap-2">
                  {[2, 4, 6, 1, 3].map((val, i) => (
                    <div key={i} className="w-16 h-22 rounded-lg card-level2 opacity-50 flex items-center justify-center text-white font-bold">
                      {val}
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-yellow-400 text-2xl">→</div>
              <div>
                <p className="text-purple-200 text-sm mb-2">Zona Ordenada</p>
                <div className="w-20 h-28 rounded-lg card-level2-current ring-4 ring-yellow-400 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                  5
                </div>
              </div>
            </div>
          </div>
        );
      case 2: // Colocar en posición correcta
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full cards-level-table">
            <p className="text-purple-200 text-sm mb-2 text-center">Zona Ordenada</p>
            <div className="flex justify-center gap-3">
              {[2, 5].map((val, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0, x: -50 }}
                  animate={{ scale: 1, x: 0 }}
                  className="w-20 h-28 card-level2-sorted rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg"
                >
                  {val}
                </motion.div>
              ))}
            </div>
          </div>
        );
      case 3: // Resultado final
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full cards-level-table">
            <p className="text-purple-200 text-sm mb-2 text-center">Zona Ordenada</p>
            <div className="flex justify-center gap-3">
              {[1, 2, 3, 4, 5, 6].map((val, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="w-20 h-28 card-level2-sorted rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg"
                >
                  {val}
                </motion.div>
              ))}
            </div>
          </div>
        );
    }
  }

  // Selection Sort visuals
  if (levelId === 3) {
    switch (stepIndex) {
      case 0: // Busca el mínimo
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full bg-amber-950/50">
            <p className="text-amber-200 text-sm mb-2 text-center">Gemas por Ordenar</p>
            <div className="flex justify-center gap-4">
              {[64, 25, 12, 22, 11].map((val, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="treasure-gem treasure-gem-unsorted w-20 h-20 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg"
                >
                  {val}
                </motion.div>
              ))}
            </div>
          </div>
        );
      case 1: // Seleccionar mínimo
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full bg-amber-950/50">
            <div className="flex justify-center gap-4">
              {[64, 25, 12, 22, 11].map((val, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: val === 11 ? 1.1 : 1 }}
                  className={`w-20 h-20 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg treasure-gem ${
                    val === 11 ? 'treasure-gem-selected' : 'treasure-gem-unsorted'
                  }`}
                >
                  {val}
                </motion.div>
              ))}
            </div>
          </div>
        );
      case 2: // Intercambio con posición azul
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full bg-amber-950/50">
            <div className="flex justify-center gap-4">
              {[11, 25, 12, 22, 64].map((val, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className={`w-20 h-20 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg treasure-gem ${
                    i === 0 ? 'treasure-gem-target' : 'treasure-gem-unsorted'
                  }`}
                >
                  {val}
                </motion.div>
              ))}
            </div>
          </div>
        );
      case 3: // Resultado final
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl bg-amber-950/50">
            <div className="space-y-2">
              <p className="text-amber-200 text-sm text-center">Cofre Ordenado</p>
              <div className="flex gap-2 justify-center">
                {[11, 12].map((val, i) => (
                  <div key={i} className="treasure-gem treasure-gem-sorted w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold">
                    {val}
                  </div>
                ))}
              </div>
              <p className="text-amber-200 text-sm text-center mt-2">Gemas por Ordenar</p>
              <div className="flex gap-2 justify-center">
                {[22, 25, 64].map((val, i) => (
                  <div key={i} className="treasure-gem treasure-gem-unsorted w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold">
                    {val}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
    }
  }

  // Quick Sort visuals
  if (levelId === 4) {
    switch (stepIndex) {
      case 0: // Elegir pivote
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full battle-left-zone">
            <p className="text-slate-300 text-sm mb-3 text-center">Elige tu Pivote (vara de poder)</p>
            <div className="flex justify-center gap-3">
              {[31, 42, 44, 8, 36, 15].map((val, i) => (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.1 }}
                  className="battle-pivot-option w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg"
                >
                  {val}
                </motion.button>
              ))}
            </div>
          </div>
        );
      case 1: // Zona azul (menores)
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl battle-level-instruction">
            <div className="grid grid-cols-3 gap-4">
              <div className="battle-left-zone rounded-xl p-4">
                <p className="text-slate-300 text-center text-sm mb-2">MENOR QUE 42</p>
                <div className="flex justify-center">
                  <div className="battle-warrior-left w-16 h-16 rounded-full flex items-center justify-center text-white font-bold">
                    31
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <div className="battle-warrior-pivot w-24 h-24 rounded-full flex items-center justify-center text-white font-bold text-3xl">
                  42
                </div>
              </div>
              <div className="battle-right-zone rounded-xl p-4">
                <p className="text-amber-300 text-center text-sm">MAYOR QUE 42</p>
              </div>
            </div>
          </div>
        );
      case 2: // Zona roja (mayores)
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl battle-level-instruction">
            <div className="grid grid-cols-3 gap-4">
              <div className="battle-left-zone rounded-xl p-4">
                <p className="text-slate-300 text-center text-sm mb-2">MENOR QUE 42</p>
                <div className="flex justify-center gap-2">
                  <div className="battle-warrior-left w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    31
                  </div>
                  <div className="battle-warrior-left w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    8
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <div className="battle-warrior-pivot w-24 h-24 rounded-full flex items-center justify-center text-white font-bold text-3xl">
                  42
                </div>
              </div>
              <div className="battle-right-zone rounded-xl p-4">
                <p className="text-amber-300 text-center text-sm mb-2">MAYOR QUE 42</p>
                <div className="flex justify-center">
                  <div className="battle-warrior-right w-16 h-16 rounded-full flex items-center justify-center text-white font-bold">
                    44
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 3: // Partición completa (ilustración)
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl battle-level-instruction">
            <p className="text-slate-200 text-sm mb-3 text-center">
              Cuando todos los menores estén a la izquierda y los mayores/iguales a la derecha,
              la partición de este grupo estará completa.
            </p>
            <div className="flex justify-center gap-4">
              <div className="battle-left-zone rounded-xl p-4">
                <p className="text-slate-300 text-center text-sm mb-2">MENOR QUE 42</p>
                <div className="flex justify-center gap-2">
                  {[8, 31].map((val, i) => (
                    <div key={i} className="battle-warrior-left w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm">
                      {val}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-center">
                <div className="battle-warrior-pivot w-24 h-24 rounded-full flex items-center justify-center text-white font-bold text-3xl">
                  42
                </div>
              </div>
              <div className="battle-right-zone rounded-xl p-4">
                <p className="text-amber-300 text-center text-sm mb-2">MAYOR O IGUAL QUE 42</p>
                <div className="flex justify-center gap-2">
                  {[44, 36, 15].map((val, i) => (
                    <div key={i} className="battle-warrior-right w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm">
                      {val}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      case 4: // Repetición automática
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl battle-level-instruction">
            <p className="text-slate-200 text-sm mb-2 text-center">Grupo izquierdo</p>
            <div className="flex justify-center gap-2">
              <div className="battle-warrior-left w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm">
                8
              </div>
              <div className="battle-warrior-left w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm">
                31
              </div>
            </div>
            <p className="text-slate-200 text-sm mt-2 text-center">Pivote</p>
            <div className="flex justify-center">
              <div className="battle-warrior-pivot w-16 h-16 rounded-full flex items-center justify-center text-white font-bold">
                42
              </div>
            </div>
          </div>
        );
    }
  }

  // Merge Sort visuals
  if (levelId === 5) {
    switch (stepIndex) {
      case 0: // Seleccionar dos bloques adyacentes
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full tower-platform">
            <p className="text-cyan-200 text-sm mb-2 text-center">Selecciona dos bloques ADYACENTES del mismo tamaño</p>
            <div className="flex justify-center gap-4 flex-wrap">
              {[38, 27, 43, 3, 9, 82, 10].map((val, i) => {
                const isSelected = i === 0 || i === 1;
                return (
                  <motion.div
                    key={i}
                    initial={{ scale: 0 }}
                    animate={{ scale: isSelected ? 1.1 : 1 }}
                    className={`min-w-[80px] p-4 rounded-lg flex flex-col items-center justify-center text-white font-bold shadow-lg tower-block ${
                      isSelected ? 'tower-block-selected ring-4 ring-cyan-400' : 'opacity-60'
                    }`}
                  >
                    <span className="text-lg">{val}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      case 1: // Clic en segundo bloque para fusionar
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl tower-platform">
            <p className="text-cyan-200 text-sm mb-3 text-center">Haz clic en el segundo bloque para comenzar la fusión</p>
            <div className="flex justify-center gap-4 flex-wrap">
              {[38, 27, 43, 3, 9, 82, 10].map((val, i) => {
                const isClickable = i === 1;
                return (
                  <motion.div
                    key={i}
                    whileHover={isClickable ? { scale: 1.2 } : {}}
                    className={`min-w-[80px] p-4 rounded-lg flex flex-col items-center justify-center text-white font-bold shadow-lg tower-block ${
                      isClickable
                        ? 'tower-block-selected ring-4 ring-cyan-400 cursor-pointer'
                        : i === 0
                        ? 'ring-4 ring-cyan-300'
                        : 'opacity-30'
                    }`}
                  >
                    <span className="text-lg">{val}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      case 2: // Elegir menor valor
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl tower-platform">
            <div className="text-center mb-3">
              <div className="flex justify-center gap-4 mb-4">
                <div className="tower-block-left w-20 h-20 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg">
                  27
                </div>
                <span className="text-cyan-300 text-2xl self-center">vs</span>
                <div className="tower-block-right w-20 h-20 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg">
                  38
                </div>
              </div>
              <p className="text-cyan-200 text-sm mb-2">Elige el MENOR valor disponible</p>
              <div className="flex justify-center gap-3">
                <button className="tower-block-selected w-20 h-20 rounded-lg flex items-center justify-center text-white font-bold text-xl ring-4 ring-cyan-400 shadow-lg">
                  27
                </button>
                <button className="tower-block w-20 h-20 rounded-lg flex items-center justify-center text-white font-bold text-xl opacity-50">
                  38
                </button>
              </div>
            </div>
          </div>
        );
      case 3: // Repetir hasta fusionar todos
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl tower-platform">
            <p className="text-cyan-200 text-sm mb-3 text-center">Repite eligiendo el menor hasta fusionar todos los valores</p>
            <div className="flex justify-center gap-2">
              <div className="tower-block w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg ring-2 ring-cyan-400">
                27
              </div>
              <div className="tower-block w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg ring-2 ring-cyan-400">
                38
              </div>
            </div>
          </div>
        );
      case 4: // Resultado final
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl tower-platform">
            <div className="flex justify-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="tower-block min-w-[200px] p-4 rounded-lg flex flex-wrap gap-2 items-center justify-center text-white font-bold shadow-lg"
              >
                {[3, 9, 10, 27, 38, 43, 82].map((val, i) => (
                  <span key={i} className="text-lg">{val}</span>
                ))}
              </motion.div>
            </div>
            <p className="text-cyan-200 text-xs text-center mt-2">Un solo bloque ordenado - ¡Torre completada!</p>
          </div>
        );
    }
  }

  // Shell Sort visuals
  if (levelId === 6) {
    switch (stepIndex) {
      case 0: // Observa el gap
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full space-level-panel">
            <p className="text-purple-200 text-center mb-2">Gap Actual: 4</p>
            <div className="flex justify-center gap-2 mb-4">
              {[4, 2, 1].map((gap, i) => (
                <div
                  key={i}
                  className={`px-3 py-1 rounded-lg font-bold ${
                    i === 0 ? 'space-gap-active' : 'space-gap-pending'
                  }`}
                >
                  {gap}
                </div>
              ))}
            </div>
          </div>
        );
      case 1: // Fragmento resaltado
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full space-level-panel">
            <p className="text-purple-200 text-sm mb-3 text-center">Fragmentos de datos</p>
            <div className="flex justify-center gap-3">
              {[12, 34, 54, 2, 3, 1, 8, 23].map((val, i) => {
                const isHole = i === 4;
                return (
                  <div
                    key={i}
                    className={`w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                      isHole ? 'space-card-hole' : 'space-card'
                    }`}
                  >
                    {isHole ? 3 : val}
                  </div>
                );
              })}
            </div>
          </div>
        );
      case 2: // Comparar con elemento a gap posiciones
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full space-level-panel">
            <p className="text-purple-200 text-sm mb-3 text-center">Compara con el fragmento a gap posiciones a la izquierda</p>
            <div className="flex justify-center gap-3">
              {[12, 34, 54, 2, 3, 1, 8, 23].map((val, i) => {
                const isHole = i === 4;
                const isComparator = i === 0;
                return (
                  <div
                    key={i}
                    className={`w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                      isHole ? 'space-card-hole' : isComparator ? 'space-card-compare' : 'space-card'
                    }`}
                  >
                    {val}
                  </div>
                );
              })}
            </div>
            <p className="text-purple-300/80 text-xs text-center mt-2">Posición 4 vs Posición 0 (gap = 4)</p>
          </div>
        );
      case 3: // Mover a la izquierda
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full space-level-panel">
            <p className="text-purple-200 text-sm mb-3 text-center">12 &gt; 3 → Presiona "Mover a la izquierda"</p>
            <div className="flex justify-center gap-4 mb-3">
              <button className="space-btn-shift px-4 py-3 rounded-lg font-semibold">
                ← Mover a la izquierda
              </button>
            </div>
            <div className="flex justify-center gap-3">
              {[12, 34, 54, 2, 3, 1, 8, 23].map((val, i) => {
                const isHole = i === 4;
                const isComparator = i === 0;
                return (
                  <div
                    key={i}
                    className={`w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                      isHole ? 'space-card-hole' : isComparator ? 'space-card-compare' : 'space-card'
                    }`}
                  >
                    {val}
                  </div>
                );
              })}
            </div>
          </div>
        );
      case 4: // Colocar fragmento
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full space-level-panel">
            <div className="flex justify-center gap-4 mb-3">
              <button className="space-btn-place px-4 py-3 rounded-lg font-semibold">
                Siguiente comparación
              </button>
            </div>
            <div className="flex justify-center gap-3">
              {[3, 12, 34, 54, 2, 1, 8, 23].map((val, i) => (
                <div
                  key={i}
                  className="space-card w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg"
                >
                  {val}
                </div>
              ))}
            </div>
          </div>
        );
      case 5: // Gap se reduce
        return (
          <div className="ml-12 mt-3 p-4 rounded-xl w-full space-level-panel">
            <p className="text-purple-200 text-sm mb-3 text-center">Cuando termines con gap = 4, el gap se reduce</p>
            <div className="flex justify-center gap-2 mb-4">
              {[4, 2, 1].map((gap, i) => (
                <div
                  key={i}
                  className={`px-4 py-2 rounded-lg font-bold ${
                    i === 0 ? 'space-gap-done' : i === 1 ? 'space-gap-active' : 'space-gap-pending'
                  }`}
                >
                  Gap: {gap}
                </div>
              ))}
            </div>
            <p className="text-purple-300/80 text-xs text-center">Gap completado → Siguiente gap</p>
          </div>
        );
    }
  }

  return null;
}

