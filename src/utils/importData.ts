import { saveImportedStudent, getAllImportedStudents } from './syncStorage';
import type { ImportedStudent } from '../types';

let importedData: any[] = [];

export function initImportModule(): void {
  console.log('Módulo de importación inicializado');
}

interface CSVStudent {
  id?: string;
  nombre?: string;
  edad?: number;
  tiempoEstudio?: string;
  metodo?: string;
  respuestas?: Record<string, string>;
  imiScores?: Record<string, { interest?: number; effort?: number; pressure?: number }>;
  totalCorrectas?: number;
  imiAcademico?: number;
  promedioIMI?: number;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current);
  return result;
}

function parseCSV(content: string): void {
  const lines = content.split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  importedData = [];
  
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;
    
    const student: CSVStudent = {};
    
    headers.forEach((header, index) => {
      const value = values[index] ? values[index].trim() : '';
      
      if (header.toLowerCase().includes('id')) {
        student.id = value;
      } else if (header.toLowerCase().includes('nombre')) {
        student.nombre = value;
      } else if (header.toLowerCase().includes('edad')) {
        student.edad = parseInt(value) || 0;
      } else if (header.toLowerCase().includes('tiempo')) {
        student.tiempoEstudio = value;
      } else if (header.toLowerCase().includes('método') || header.toLowerCase().includes('metodo')) {
        student.metodo = value;
      } else if (header.match(/^P\d+$/)) {
        if (!student.respuestas) student.respuestas = {};
        student.respuestas[header] = value;
      } else if (header.includes('IMI') && header.includes('Interés')) {
        if (!student.imiScores) student.imiScores = {};
        const questionNum = header.match(/IMI(\d+)/)?.[1] || '1';
        if (!student.imiScores[`q${questionNum}`]) {
          student.imiScores[`q${questionNum}`] = {};
        }
        student.imiScores[`q${questionNum}`].interest = parseFloat(value) || 0;
      } else if (header.includes('IMI') && header.includes('Esfuerzo')) {
        if (!student.imiScores) student.imiScores = {};
        const questionNum = header.match(/IMI(\d+)/)?.[1] || '1';
        if (!student.imiScores[`q${questionNum}`]) {
          student.imiScores[`q${questionNum}`] = {};
        }
        student.imiScores[`q${questionNum}`].effort = parseFloat(value) || 0;
      } else if (header.includes('IMI') && header.includes('Presión')) {
        if (!student.imiScores) student.imiScores = {};
        const questionNum = header.match(/IMI(\d+)/)?.[1] || '1';
        if (!student.imiScores[`q${questionNum}`]) {
          student.imiScores[`q${questionNum}`] = {};
        }
        student.imiScores[`q${questionNum}`].pressure = parseFloat(value) || 0;
      } else if (header.toLowerCase().includes('correctas')) {
        student.totalCorrectas = parseInt(value) || 0;
      } else if (header.toLowerCase().includes('académico')) {
        student.imiAcademico = parseFloat(value) || 0;
      } else if (header.toLowerCase().includes('promedio')) {
        student.promedioIMI = parseFloat(value) || 0;
      }
    });
    
    if (student.nombre) {
      importedData.push(student);
    }
  }
}

export function readCSVFile(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const content = e.target?.result as string;
      parseCSV(content);
      resolve();
    };
    
    reader.onerror = (error) => {
      console.error('Error leyendo archivo:', error);
      reject(new Error('Error al leer el archivo'));
    };
    
    reader.readAsText(file, 'UTF-8');
  });
}

export async function saveImportedData(): Promise<void> {
  if (importedData.length === 0) {
    throw new Error('No hay datos para guardar');
  }
  
  console.log('Guardando', importedData.length, 'estudiantes...');
  
  try {
    for (const student of importedData) {
      const importedStudent: Omit<ImportedStudent, 'id'> = {
        studentId: student.id || '',
        name: student.nombre || '',
        age: student.edad || 0,
        studyTime: student.tiempoEstudio || '',
        studyMethod: student.metodo || '',
        answers: student.respuestas || {},
        totalCorrect: student.totalCorrectas || 0,
        imiScores: student.imiScores ? {
          interest: (Object.values(student.imiScores)[0] as any)?.interest || 0,
          effort: (Object.values(student.imiScores)[0] as any)?.effort || 0,
          pressure: (Object.values(student.imiScores)[0] as any)?.pressure || 0
        } : undefined,
        timestamp: new Date().toISOString()
      };
      
      await saveImportedStudent(importedStudent);
    }
    
    console.log('Todos los estudiantes guardados');
    importedData = [];
  } catch (error) {
    console.error('Error guardando datos:', error);
    throw error;
  }
}

export function getImportedData(): any[] {
  return [...importedData];
}

export function clearImportedData(): void {
  importedData = [];
}

export { getAllImportedStudents };

