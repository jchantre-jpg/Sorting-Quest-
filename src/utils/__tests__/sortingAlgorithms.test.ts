import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  bubbleSort,
  insertionSort,
  selectionSort,
  quickSort,
  mergeSort,
  shellSort,
  isSorted,
  generateRandomArray,
  getDifficultySize,
} from '../sortingAlgorithms';

describe('sortingAlgorithms - Bubble Sort', () => {
  it('ordena un arreglo desordenado', () => {
    const input = [3, 1, 4, 1, 5, 9, 2, 6];
    const { array, steps } = bubbleSort(input);
    expect(isSorted(array)).toBe(true);
    expect(array).toEqual([1, 1, 2, 3, 4, 5, 6, 9]);
    expect(steps).toBeGreaterThan(0);
  });

  it('no modifica el arreglo original', () => {
    const input = [5, 2, 8, 1];
    bubbleSort(input);
    expect(input).toEqual([5, 2, 8, 1]);
  });

  it('maneja arreglo vacío', () => {
    const { array, steps } = bubbleSort([]);
    expect(array).toEqual([]);
    expect(steps).toBe(0);
  });

  it('maneja arreglo de un elemento', () => {
    const { array, steps } = bubbleSort([42]);
    expect(array).toEqual([42]);
    expect(steps).toBe(0);
  });

  it('arreglo ya ordenado devuelve el mismo orden', () => {
    const input = [1, 2, 3, 4, 5];
    const { array } = bubbleSort(input);
    expect(array).toEqual([1, 2, 3, 4, 5]);
    expect(isSorted(array)).toBe(true);
  });

  it('arreglo con todos los elementos iguales', () => {
    const input = [7, 7, 7, 7];
    const { array } = bubbleSort(input);
    expect(array).toEqual([7, 7, 7, 7]);
    expect(isSorted(array)).toBe(true);
  });
});

describe('sortingAlgorithms - Insertion Sort', () => {
  it('ordena un arreglo desordenado', () => {
    const input = [3, 1, 4, 1, 5];
    const { array } = insertionSort(input);
    expect(isSorted(array)).toBe(true);
    expect(array).toEqual([1, 1, 3, 4, 5]);
  });

  it('no modifica el arreglo original', () => {
    const input = [5, 2, 8];
    insertionSort(input);
    expect(input).toEqual([5, 2, 8]);
  });

  it('maneja arreglo vacío', () => {
    const { array, steps } = insertionSort([]);
    expect(array).toEqual([]);
    expect(steps).toBe(0);
  });

  it('maneja arreglo de un elemento', () => {
    const { array } = insertionSort([99]);
    expect(array).toEqual([99]);
  });
});

describe('sortingAlgorithms - Selection Sort', () => {
  it('ordena un arreglo desordenado', () => {
    const input = [64, 25, 12, 22, 11];
    const { array } = selectionSort(input);
    expect(isSorted(array)).toBe(true);
    expect(array).toEqual([11, 12, 22, 25, 64]);
  });

  it('no modifica el arreglo original', () => {
    const input = [5, 2, 8];
    selectionSort(input);
    expect(input).toEqual([5, 2, 8]);
  });

  it('maneja arreglo vacío', () => {
    const { array } = selectionSort([]);
    expect(array).toEqual([]);
  });

  it('maneja arreglo de un elemento', () => {
    const { array } = selectionSort([1]);
    expect(array).toEqual([1]);
  });
});

describe('sortingAlgorithms - Quick Sort', () => {
  it('ordena un arreglo desordenado', () => {
    const input = [3, 6, 8, 10, 1, 2, 1];
    const { array } = quickSort(input);
    expect(isSorted(array)).toBe(true);
    expect(array).toEqual([1, 1, 2, 3, 6, 8, 10]);
  });

  it('no modifica el arreglo original', () => {
    const input = [5, 2, 8, 1];
    quickSort(input);
    expect(input).toEqual([5, 2, 8, 1]);
  });

  it('maneja arreglo vacío', () => {
    const { array } = quickSort([]);
    expect(array).toEqual([]);
  });

  it('maneja arreglo de un elemento', () => {
    const { array } = quickSort([50]);
    expect(array).toEqual([50]);
  });
});

describe('sortingAlgorithms - Merge Sort', () => {
  it('ordena un arreglo desordenado', () => {
    const input = [38, 27, 43, 3, 9, 82, 10];
    const { array } = mergeSort(input);
    expect(isSorted(array)).toBe(true);
    expect(array).toEqual([3, 9, 10, 27, 38, 43, 82]);
  });

  it('no modifica el arreglo original', () => {
    const input = [5, 2, 8];
    mergeSort(input);
    expect(input).toEqual([5, 2, 8]);
  });

  it('maneja arreglo vacío', () => {
    const { array } = mergeSort([]);
    expect(array).toEqual([]);
  });

  it('maneja arreglo de un elemento', () => {
    const { array } = mergeSort([33]);
    expect(array).toEqual([33]);
  });
});

describe('sortingAlgorithms - Shell Sort', () => {
  it('ordena un arreglo desordenado', () => {
    const input = [12, 34, 54, 2, 3];
    const { array } = shellSort(input);
    expect(isSorted(array)).toBe(true);
    expect(array).toEqual([2, 3, 12, 34, 54]);
  });

  it('no modifica el arreglo original', () => {
    const input = [5, 2, 8, 1];
    shellSort(input);
    expect(input).toEqual([5, 2, 8, 1]);
  });

  it('maneja arreglo vacío', () => {
    const { array } = shellSort([]);
    expect(array).toEqual([]);
  });

  it('maneja arreglo de un elemento', () => {
    const { array } = shellSort([17]);
    expect(array).toEqual([17]);
  });
});

describe('sortingAlgorithms - isSorted', () => {
  it('devuelve true para arreglo ordenado', () => {
    expect(isSorted([1, 2, 3, 4, 5])).toBe(true);
    expect(isSorted([1])).toBe(true);
    expect(isSorted([])).toBe(true);
  });

  it('devuelve false para arreglo desordenado', () => {
    expect(isSorted([1, 3, 2])).toBe(false);
    expect(isSorted([5, 4, 3, 2, 1])).toBe(false);
  });

  it('devuelve true para arreglo con todos los elementos iguales', () => {
    expect(isSorted([5, 5, 5, 5])).toBe(true);
  });

  it('devuelve true para arreglo de dos elementos ordenados', () => {
    expect(isSorted([1, 2])).toBe(true);
  });

  it('devuelve false para arreglo de dos elementos desordenados', () => {
    expect(isSorted([2, 1])).toBe(false);
  });
});

describe('sortingAlgorithms - generateRandomArray', () => {
  it('genera arreglo del tamaño solicitado', () => {
    const arr = generateRandomArray(10);
    expect(arr).toHaveLength(10);
  });

  it('genera números dentro del rango por defecto', () => {
    const arr = generateRandomArray(100);
    arr.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(100);
    });
  });

  it('respeta min y max personalizados', () => {
    const arr = generateRandomArray(50, 10, 20);
    expect(arr).toHaveLength(50);
    arr.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(10);
      expect(n).toBeLessThanOrEqual(20);
    });
  });

  it('size 0 devuelve arreglo vacío', () => {
    const arr = generateRandomArray(0);
    expect(arr).toEqual([]);
    expect(arr).toHaveLength(0);
  });

  it('min igual a max devuelve arreglo de ese único valor', () => {
    const arr = generateRandomArray(5, 42, 42);
    expect(arr).toEqual([42, 42, 42, 42, 42]);
  });
});

describe('sortingAlgorithms - getDifficultySize', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('easy devuelve tamaño en rango 5-8', () => {
    for (let i = 0; i < 20; i++) {
      vi.mocked(Math.random).mockReturnValue(i / 20);
      const size = getDifficultySize('easy');
      expect(size).toBeGreaterThanOrEqual(5);
      expect(size).toBeLessThanOrEqual(8);
    }
  });

  it('normal devuelve tamaño en rango 8-12', () => {
    for (let i = 0; i < 20; i++) {
      vi.mocked(Math.random).mockReturnValue(i / 20);
      const size = getDifficultySize('normal');
      expect(size).toBeGreaterThanOrEqual(8);
      expect(size).toBeLessThanOrEqual(12);
    }
  });

  it('hard devuelve tamaño en rango 12-16', () => {
    for (let i = 0; i < 20; i++) {
      vi.mocked(Math.random).mockReturnValue(i / 20);
      const size = getDifficultySize('hard');
      expect(size).toBeGreaterThanOrEqual(12);
      expect(size).toBeLessThanOrEqual(16);
    }
  });

  it('expert devuelve tamaño en rango 16-20', () => {
    for (let i = 0; i < 20; i++) {
      vi.mocked(Math.random).mockReturnValue(i / 20);
      const size = getDifficultySize('expert');
      expect(size).toBeGreaterThanOrEqual(16);
      expect(size).toBeLessThanOrEqual(20);
    }
  });
});

describe('sortingAlgorithms - consistencia entre algoritmos', () => {
  it('todos los algoritmos producen el mismo orden para el mismo input', () => {
    const input = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5];
    const expected = [...input].sort((a, b) => a - b);

    expect(bubbleSort(input).array).toEqual(expected);
    expect(insertionSort(input).array).toEqual(expected);
    expect(selectionSort(input).array).toEqual(expected);
    expect(quickSort(input).array).toEqual(expected);
    expect(mergeSort(input).array).toEqual(expected);
    expect(shellSort(input).array).toEqual(expected);
  });
});

describe('sortingAlgorithms - casos borde y arreglos pequeños', () => {
  it('arreglo de dos elementos desordenado se ordena correctamente', () => {
    const input = [2, 1];
    expect(bubbleSort(input).array).toEqual([1, 2]);
    expect(insertionSort(input).array).toEqual([1, 2]);
    expect(quickSort(input).array).toEqual([1, 2]);
  });

  it('arreglo de dos elementos ya ordenado no cambia', () => {
    const input = [1, 2];
    expect(bubbleSort(input).array).toEqual([1, 2]);
    expect(mergeSort(input).array).toEqual([1, 2]);
  });

  it('ordena arreglo grande (100 elementos)', () => {
    const input = generateRandomArray(100);
    const sortedBubble = bubbleSort(input).array;
    const sortedQuick = quickSort(input).array;
    expect(isSorted(sortedBubble)).toBe(true);
    expect(isSorted(sortedQuick)).toBe(true);
    expect(sortedBubble).toEqual(sortedQuick);
  });

  it('steps es mayor que 0 cuando arreglo desordenado tiene más de un elemento', () => {
    const input = [3, 1, 2];
    expect(bubbleSort(input).steps).toBeGreaterThan(0);
    expect(insertionSort(input).steps).toBeGreaterThan(0);
    expect(selectionSort(input).steps).toBeGreaterThan(0);
  });
});
