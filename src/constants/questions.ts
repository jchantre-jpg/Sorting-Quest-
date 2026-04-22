// Test Questions - Updated with new questions and IMI scale
export interface Question {
  category: string;
  question: string;
  options: Array<{ value: string; text: string }>;
  correct: string;
}

export const ALL_QUESTIONS: Question[] = [
  // A. Merge Sort (5 preguntas)
  {
    category: 'Merge Sort',
    question: 'Dado el siguiente fragmento: MergeSort divide un arreglo hasta unidades de tamaño 1 y luego realiza merges. ¿Cuál es la altura del árbol de recursión para un arreglo de tamaño n (asumiendo n potencia de 2)?',
    options: [
      { value: 'a', text: 'a) n' },
      { value: 'b', text: 'b) log₂ n' },
      { value: 'c', text: 'c) n log n' },
      { value: 'd', text: 'd) √n' }
    ],
    correct: 'b'
  },
  {
    category: 'Merge Sort',
    question: '¿Cuál es la complejidad espacial adicional típica (auxiliar) de una implementación clásica de Merge Sort que usa arreglos temporales?',
    options: [
      { value: 'a', text: 'a) O(1)' },
      { value: 'b', text: 'b) O(log n)' },
      { value: 'c', text: 'c) O(n)' },
      { value: 'd', text: 'd) O(n log n)' }
    ],
    correct: 'c'
  },
  {
    category: 'Merge Sort',
    question: 'Si Merge Sort se ejecuta en un arreglo ya ordenado ¿qué cambia en su complejidad temporal?',
    options: [
      { value: 'a', text: 'a) Baja a O(n)' },
      { value: 'b', text: 'b) Permanece O(n log n)' },
      { value: 'c', text: 'c) Sube a O(n²)' },
      { value: 'd', text: 'd) Depende de la estabilidad' }
    ],
    correct: 'b'
  },
  {
    category: 'Merge Sort',
    question: 'Al fusionar dos subarreglos de tamaños p y q, ¿cuál es el coste (número de comparaciones) en el peor caso para producir el arreglo combinado?',
    options: [
      { value: 'a', text: 'a) p + q − 1' },
      { value: 'b', text: 'b) p × q' },
      { value: 'c', text: 'c) max(p,q)' },
      { value: 'd', text: 'd) log(p+q)' }
    ],
    correct: 'a'
  },
  {
    category: 'Merge Sort',
    question: '¿Cuál de las siguientes modificaciones podría reducir la sobrecarga práctica de Merge Sort en arreglos pequeños?',
    options: [
      { value: 'a', text: 'a) Usar Insertion Sort para subarreglos de tamaño ≤ k.' },
      { value: 'b', text: 'b) Reemplazar merge por quickselect.' },
      { value: 'c', text: 'c) Hacer merges en orden inverso.' },
      { value: 'd', text: 'd) Eliminar llamadas recursivas y usar solo iteración.' }
    ],
    correct: 'a'
  },
  // B. Shell Sort (5 preguntas)
  {
    category: 'Shell Sort',
    question: '¿Qué característica de la secuencia de saltos favorece que Shell Sort tenga mejor comportamiento promedio?',
    options: [
      { value: 'a', text: 'a) Gaps que sean siempre pares.' },
      { value: 'b', text: 'b) Saltos que disminuyan de forma no trivial' },
      { value: 'c', text: 'c) Saltos constantes.' },
      { value: 'd', text: 'd) Saltos que aumenten durante la ejecución.' }
    ],
    correct: 'b'
  },
  {
    category: 'Shell Sort',
    question: 'En Shell Sort, si se usa la secuencia de salto = n/2, n/4, ..., 1, el algoritmo al final se comporta como:',
    options: [
      { value: 'a', text: 'a) Un insertion sort sobre todo el arreglo.' },
      { value: 'b', text: 'b) Un selection sort sobre subarreglos.' },
      { value: 'c', text: 'c) Un merge sort sobre subarreglos.' },
      { value: 'd', text: 'd) Un quicksort con pivote fijo.' }
    ],
    correct: 'a'
  },
  {
    category: 'Shell Sort',
    question: '¿Para qué tipo de entradas Shell Sort suele ofrecer ventaja respecto a Insertion Sort?',
    options: [
      { value: 'a', text: 'a) Arreglos completamente aleatorios pequeños.' },
      { value: 'b', text: 'b) Arreglos muy grandes casi ordenados.' },
      { value: 'c', text: 'c) Arreglos con elementos únicos y ya ordenados.' },
      { value: 'd', text: 'd) Arreglos ordenados en orden inverso donde sólo queda 1 elemento fuera de lugar.' }
    ],
    correct: 'b'
  },
  {
    category: 'Shell Sort',
    question: 'Si la secuencia de saltos es mala (p. ej. iguales entre sí) ¿qué comportamiento es más probable?',
    options: [
      { value: 'a', text: 'a) Se degrada a comportamiento similar a O(n²).' },
      { value: 'b', text: 'b) Se vuelve estable con menor número de comparaciones.' },
      { value: 'c', text: 'c) Se vuelve inestable pero más rápida.' },
      { value: 'd', text: 'd) Reduce uso de memoria drásticamente.' }
    ],
    correct: 'a'
  },
  {
    category: 'Shell Sort',
    question: 'Cuál es un efecto esperado y útil al aplicar Shell Sort en contextos reales?',
    options: [
      { value: 'a', text: 'a) Mostrar cómo se reduce la distancia de desplazamiento de elementos mediante ejemplos visuales de sublistas.' },
      { value: 'b', text: 'b) Evitar visualizaciones y centrarse en fórmulas matemáticas.' },
      { value: 'c', text: 'c) Enseñar sólo el caso límite teórico sin implementar.' },
      { value: 'd', text: 'd) Cambiar automáticamente a Selection Sort en la mitad.' }
    ],
    correct: 'a'
  },
  // C. QuickSort (5 preguntas)
  {
    category: 'QuickSort',
    question: '¿Cuál de las siguientes estrategias de selección de pivote reduce la probabilidad del peor caso en QuickSort?',
    options: [
      { value: 'a', text: 'a) Siempre escoger el primer elemento.' },
      { value: 'b', text: 'b) Escoger aleatoriamente o usar "median-of-three".' },
      { value: 'c', text: 'c) Escoger siempre el elemento más grande.' },
      { value: 'd', text: 'd) No usar pivote — dividir por la mitad fija.' }
    ],
    correct: 'b'
  },
  {
    category: 'QuickSort',
    question: 'En QuickSort, ¿qué propiedad debe tener la partición para que el coste total promedio sea O(n log n)?',
    options: [
      { value: 'a', text: 'a) Particiones balanceadas (constante fracción de n cada vez).' },
      { value: 'b', text: 'b) Particiones siempre de tamaño 1 y n−1.' },
      { value: 'c', text: 'c) Particiones que dependen del número de intercambios.' },
      { value: 'd', text: 'd) Particiones ordenadas previamente.' }
    ],
    correct: 'a'
  },
  {
    category: 'QuickSort',
    question: 'Si implementas QuickSort sin detección de recursión profunda y aplicas siempre pivote en extremo, ¿qué riesgo corres con arreglos grandes y ya ordenados?',
    options: [
      { value: 'a', text: 'a) Desbordamiento de pila / profundidad O(n).' },
      { value: 'b', text: 'b) Que el algoritmo sea estable.' },
      { value: 'c', text: 'c) Disminución de memoria auxiliar.' },
      { value: 'd', text: 'd) Reducción de comparaciones.' }
    ],
    correct: 'a'
  },
  {
    category: 'QuickSort',
    question: '¿Cuál es la ventaja práctica de usar QuickSort sobre Merge Sort en arreglos en memoria (sin restricciones de estabilidad)?',
    options: [
      { value: 'a', text: 'a) Generalmente menor uso de memoria auxiliar y buena constante en tiempo.' },
      { value: 'b', text: 'b) Siempre más estable.' },
      { value: 'c', text: 'c) Menor número de comparaciones en peor caso.' },
      { value: 'd', text: 'd) Mejor comportamiento en arreglos muy pequeños.' }
    ],
    correct: 'a'
  },
  {
    category: 'QuickSort',
    question: '¿Qué técnica permite convertir QuickSort en un algoritmo con límite garantizado de altura de pila (recursión segura)?',
    options: [
      { value: 'a', text: 'a) Siempre recursión en el lado más pequeño primero y usar tail recursion / bucle para el otro lado.' },
      { value: 'b', text: 'b) No usar pivote.' },
      { value: 'c', text: 'c) Ordenar primero con Bubble Sort.' },
      { value: 'd', text: 'd) Usar Merge Sort en subarreglos pares.' }
    ],
    correct: 'a'
  },
  // D. Selection Sort / comparación con Insertion (5 preguntas)
  {
    category: 'Selection Sort',
    question: '¿Por qué Selection Sort realiza el mismo número de comparaciones en el mejor y peor caso?',
    options: [
      { value: 'a', text: 'a) Porque siempre busca el mínimo en la porción no ordenada mediante un escaneo completo.' },
      { value: 'b', text: 'b) Porque detecta orden y corta el bucle.' },
      { value: 'c', text: 'c) Porque depende de swaps aleatorios.' },
      { value: 'd', text: 'd) Porque usa recursividad.' }
    ],
    correct: 'a'
  },
  {
    category: 'Selection Sort',
    question: '¿En qué escenario Insertion Sort supera claramente a Selection Sort?',
    options: [
      { value: 'a', text: 'a) Cuando el arreglo está casi ordenado (muy pocos elementos fuera de lugar).' },
      { value: 'b', text: 'b) Cuando el arreglo es completamente aleatorio y muy grande.' },
      { value: 'c', text: 'c) Cuando se requiere estabilidad.' },
      { value: 'd', text: 'd) Cuando se usa memoria adicional.' }
    ],
    correct: 'a'
  },
  {
    category: 'Selection Sort',
    question: '¿Cuál es una desventaja de Selection Sort respecto a Insertion Sort?',
    options: [
      { value: 'a', text: 'a) No aprovecha orden parcial anterior; mismo número de comparaciones.' },
      { value: 'b', text: 'b) Requiere memoria auxiliar proporcional a n.' },
      { value: 'c', text: 'c) No funciona para tipos primitivos.' },
      { value: 'd', text: 'd) Es inestable siempre.' }
    ],
    correct: 'a'
  },
  {
    category: 'Selection Sort',
    question: 'Si quisieras un algoritmo estable y simple para arreglos pequeños parcialmente ordenados, ¿cuál elegirías?',
    options: [
      { value: 'a', text: 'a) Insertion Sort.' },
      { value: 'b', text: 'b) Selection Sort.' },
      { value: 'c', text: 'c) Heap Sort.' },
      { value: 'd', text: 'd) QuickSort con pivote extremo.' }
    ],
    correct: 'a'
  },
  {
    category: 'Selection Sort',
    question: 'Si en Selection Sort sustituyes el intercambio inmediato por una escritura final (encontrar índice del mínimo y hacer un swap al final), ¿qué mejora principal obtienes?',
    options: [
      { value: 'a', text: 'a) Reduces el número de swaps al mínimo posible.' },
      { value: 'b', text: 'b) Reducir el número de comparaciones.' },
      { value: 'c', text: 'c) Cambiar la complejidad temporal.' },
      { value: 'd', text: 'd) Mejorar la estabilidad.' }
    ],
    correct: 'a'
  },
  // E. Cocktail / Bubble Sort (5 preguntas)
  {
    category: 'Bubble Sort',
    question: '¿Cuál es la diferencia esencial entre Bubble Sort y Cocktail Sort?',
    options: [
      { value: 'a', text: 'a) Cocktail Sort hace pases en ambas direcciones alternadas.' },
      { value: 'b', text: 'b) Cocktail Sort utiliza merges.' },
      { value: 'c', text: 'c) Cocktail Sort es in-place pero no compara.' },
      { value: 'd', text: 'd) Cocktail Sort usa pivotes.' }
    ],
    correct: 'a'
  },
  {
    category: 'Bubble Sort',
    question: 'Si un arreglo está ordenado en orden descendente, ¿por qué Cocktail Sort puede ser más eficiente en práctica que Bubble Sort?',
    options: [
      { value: 'a', text: 'a) Porque detecta mejor elementos que necesitan moverse a ambos extremos en menos pases.' },
      { value: 'b', text: 'b) Porque usa menos memoria.' },
      { value: 'c', text: 'c) Porque disminuye su complejidad teórica.' },
      { value: 'd', text: 'd) Porque evita todas las comparaciones.' }
    ],
    correct: 'a'
  },
  {
    category: 'Bubble Sort',
    question: 'En términos de comparaciones, ¿cómo se comportan Bubble y Cocktail en el peor caso asintótico?',
    options: [
      { value: 'a', text: 'a) Ambos O(n²).' },
      { value: 'b', text: 'b) Cocktail O(n log n), Bubble O(n²).' },
      { value: 'c', text: 'c) Ambos O(n).' },
      { value: 'd', text: 'd) Cocktail O(n²) y Bubble O(n log n).' }
    ],
    correct: 'a'
  },
  {
    category: 'Bubble Sort',
    question: '¿Qué modificación práctica se usa para terminar antes en Bubble/Cocktail si el arreglo ya quedó ordenado?',
    options: [
      { value: 'a', text: 'a) Flag que detecta si hubo swaps en un pase y, si no, termina.' },
      { value: 'b', text: 'b) Reiniciar el arreglo.' },
      { value: 'c', text: 'c) Aplicar Merge Sort automáticamente.' },
      { value: 'd', text: 'd) Aumentar el gap.' }
    ],
    correct: 'a'
  },
  {
    category: 'Bubble Sort',
    question: 'Si quieres demostrar en clase la diferencia entre Bubble y Cocktail con un arreglo de 6 elementos, ¿qué actividad es más instructiva?',
    options: [
      { value: 'a', text: 'a) Pedir a estudiantes que tracen manualmente los elementos en cada pase (visualización paso a paso).' },
      { value: 'b', text: 'b) Mostrar únicamente el código y pasar a la siguiente clase.' },
      { value: 'c', text: 'c) Explicar la complejidad teórica sin ejemplos.' },
      { value: 'd', text: 'd) Hacer sólo un benchmark en n = 10^6.' }
    ],
    correct: 'a'
  },
  // F. Insertion Sort (5 preguntas)
  {
    category: 'Insertion Sort',
    question: '¿Cuál es la complejidad temporal de Insertion Sort en el mejor caso (arreglo ya ordenado)?',
    options: [
      { value: 'a', text: 'a) O(n)' },
      { value: 'b', text: 'b) O(n log n)' },
      { value: 'c', text: 'c) O(n²)' },
      { value: 'd', text: 'd) O(1)' }
    ],
    correct: 'a'
  },
  {
    category: 'Insertion Sort',
    question: '¿Por qué Insertion Sort es especialmente eficiente en arreglos casi ordenados?',
    options: [
      { value: 'a', text: 'a) Porque realiza pocos desplazamientos cuando los elementos están cerca de su posición final.' },
      { value: 'b', text: 'b) Porque usa memoria adicional para ordenar rápidamente.' },
      { value: 'c', text: 'c) Porque siempre hace particiones balanceadas.' },
      { value: 'd', text: 'd) Porque ejecuta merges locales.' }
    ],
    correct: 'a'
  },
  {
    category: 'Insertion Sort',
    question: '¿Qué propiedad tiene Insertion Sort respecto a la estabilidad?',
    options: [
      { value: 'a', text: 'a) Es estable (preserva el orden relativo de elementos iguales).' },
      { value: 'b', text: 'b) Es inestable.' },
      { value: 'c', text: 'c) Depende de la implementación.' },
      { value: 'd', text: 'd) No se aplica.' }
    ],
    correct: 'a'
  },
  {
    category: 'Insertion Sort',
    question: 'Si quieres usar Insertion Sort como optimización práctica dentro de otro algoritmo (p. ej. Merge Sort o QuickSort) ¿cuál sería la razón principal?',
    options: [
      { value: 'a', text: 'a) Reducir la sobrecarga en subarreglos pequeños.' },
      { value: 'b', text: 'b) Cambiar la complejidad asintótica general.' },
      { value: 'c', text: 'c) Aumentar la memoria auxiliar.' },
      { value: 'd', text: 'd) Garantizar estabilidad global.' }
    ],
    correct: 'a'
  },
  {
    category: 'Insertion Sort',
    question: 'En una implementación típica de Insertion Sort, ¿qué operación domina el coste en el peor caso?',
    options: [
      { value: 'a', text: 'a) Desplazar elementos a la derecha (shifts).' },
      { value: 'b', text: 'b) Buscar el mínimo con un escaneo completo.' },
      { value: 'c', text: 'c) Hacer merges.' },
      { value: 'd', text: 'd) Llamadas recursivas.' }
    ],
    correct: 'a'
  }
];

// Función para seleccionar aleatoriamente 6 preguntas (una de cada categoría)
export function selectRandomQuestions(): Question[] {
  const categories = ['Merge Sort', 'Shell Sort', 'QuickSort', 'Selection Sort', 'Bubble Sort', 'Insertion Sort'];
  const selected: Question[] = [];
  
  categories.forEach(category => {
    const categoryQuestions = ALL_QUESTIONS.filter(q => q.category === category);
    if (categoryQuestions.length > 0) {
      const randomIndex = Math.floor(Math.random() * categoryQuestions.length);
      selected.push(categoryQuestions[randomIndex]);
    }
  });
  
  // Mezclar el orden de las preguntas seleccionadas
  return selected.sort(() => Math.random() - 0.5);
}

// Mantener compatibilidad con código existente
export const QUESTIONS = ALL_QUESTIONS;
