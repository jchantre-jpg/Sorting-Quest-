// Utility functions for sorting algorithms (for validation and reference)

export function bubbleSort(arr: number[]): { array: number[]; steps: number } {
  const array = [...arr];
  let steps = 0;
  const n = array.length;

  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      steps++;
      if (array[j] > array[j + 1]) {
        [array[j], array[j + 1]] = [array[j + 1], array[j]];
      }
    }
  }

  return { array, steps };
}

export function insertionSort(arr: number[]): { array: number[]; steps: number } {
  const array = [...arr];
  let steps = 0;

  for (let i = 1; i < array.length; i++) {
    const key = array[i];
    let j = i - 1;
    steps++;

    while (j >= 0 && array[j] > key) {
      array[j + 1] = array[j];
      j--;
      steps++;
    }
    array[j + 1] = key;
  }

  return { array, steps };
}

export function selectionSort(arr: number[]): { array: number[]; steps: number } {
  const array = [...arr];
  let steps = 0;
  const n = array.length;

  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    steps++;

    for (let j = i + 1; j < n; j++) {
      steps++;
      if (array[j] < array[minIdx]) {
        minIdx = j;
      }
    }

    if (minIdx !== i) {
      [array[i], array[minIdx]] = [array[minIdx], array[i]];
    }
  }

  return { array, steps };
}

export function quickSort(arr: number[]): { array: number[]; steps: number } {
  const array = [...arr];
  let steps = 0;

  function partition(low: number, high: number): number {
    const pivot = array[high];
    let i = low - 1;

    for (let j = low; j < high; j++) {
      steps++;
      if (array[j] < pivot) {
        i++;
        [array[i], array[j]] = [array[j], array[i]];
      }
    }

    [array[i + 1], array[high]] = [array[high], array[i + 1]];
    return i + 1;
  }

  function sort(low: number, high: number) {
    if (low < high) {
      const pi = partition(low, high);
      sort(low, pi - 1);
      sort(pi + 1, high);
    }
  }

  sort(0, array.length - 1);
  return { array, steps };
}

export function mergeSort(arr: number[]): { array: number[]; steps: number } {
  const array = [...arr];
  let steps = 0;

  function merge(left: number[], right: number[]): number[] {
    const result: number[] = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      steps++;
      if (left[i] <= right[j]) {
        result.push(left[i]);
        i++;
      } else {
        result.push(right[j]);
        j++;
      }
    }

    return result.concat(left.slice(i)).concat(right.slice(j));
  }

  function sort(arr: number[]): number[] {
    if (arr.length <= 1) return arr;

    const mid = Math.floor(arr.length / 2);
    const left = sort(arr.slice(0, mid));
    const right = sort(arr.slice(mid));

    return merge(left, right);
  }

  return { array: sort(array), steps };
}

export function shellSort(arr: number[]): { array: number[]; steps: number } {
  const array = [...arr];
  let steps = 0;
  const n = array.length;

  // Shell sequence: n/2, n/4, n/8, ..., 1
  for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
    for (let i = gap; i < n; i++) {
      const temp = array[i];
      let j = i;
      steps++;

      while (j >= gap && array[j - gap] > temp) {
        array[j] = array[j - gap];
        j -= gap;
        steps++;
      }

      array[j] = temp;
    }
  }

  return { array, steps };
}

export function isSorted(arr: number[]): boolean {
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] > arr[i + 1]) return false;
  }
  return true;
}

export function generateRandomArray(size: number, min: number = 1, max: number = 100): number[] {
  const arr: number[] = [];
  for (let i = 0; i < size; i++) {
    arr.push(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  return arr;
}

export function getDifficultySize(difficulty: 'easy' | 'normal' | 'hard' | 'expert'): number {
  switch (difficulty) {
    case 'easy': return Math.floor(Math.random() * 4) + 5; // 5-8
    case 'normal': return Math.floor(Math.random() * 5) + 8; // 8-12
    case 'hard': return Math.floor(Math.random() * 5) + 12; // 12-16
    case 'expert': return Math.floor(Math.random() * 5) + 16; // 16-20
  }
}

